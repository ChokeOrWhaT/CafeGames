function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function mpPost(endpoint, payload) {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

export function createWordAssociationGame({ getPlayerName }) {
  const stage = document.getElementById('wa-stage');
  const roomPill = document.getElementById('wa-room-pill');
  const roundPill = document.getElementById('wa-round-pill');

  let roomCode = null;
  let playerId = null;
  let roomState = null;
  let pollTimer = null;
  let lastKey = '';

  function stopPolling() {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
  }

  function startPolling() {
    stopPolling();
    pollTimer = setInterval(async () => {
      if (!roomCode || !playerId) return;
      try {
        const res = await fetch(`/api/mp/rooms/state?code=${encodeURIComponent(roomCode)}&playerId=${encodeURIComponent(playerId)}`);
        const data = await res.json();
        if (res.ok && data.state) applyState(data.state);
      } catch {
        // ignore
      }
    }, 900);
  }

  function applyState(state) {
    roomState = state;
    if (roomPill) roomPill.textContent = `ROOM ${state.code} • ${state.players.length}P`;
    if (roundPill) roundPill.textContent = `Round ${state.round}/${state.wa?.totalRounds || 5}`;

    const key = JSON.stringify({
      p: state.phase,
      r: state.round,
      wa: state.wa,
      players: state.players.map((x) => [x.id, x.hasSubmittedWa, x.waWord]),
    });
    if (key === lastKey) return;
    lastKey = key;

    if (state.phase === 'lobby') renderLobby();
    else if (state.phase === 'play') renderPlay();
    else if (state.phase === 'reveal') renderReveal();
    else if (state.phase === 'results') renderResults();
  }

  function renderHome() {
    stopPolling();
    roomCode = null;
    playerId = null;
    roomState = null;
    lastKey = '';
    if (roomPill) roomPill.textContent = '3-10 PLAYERS';
    if (roundPill) roundPill.textContent = 'Word Party';

    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">3–10 Players • Party</span>
        <h2 class="gtp-title">Word Association</h2>
        <p class="gtp-sub">See a prompt word and quickly type the FIRST word that pops into your head! See who thinks alike.</p>
        <div class="room-split-grid">
          <div class="room-box">
            <h3>Host Table Room</h3>
            <p class="room-box-sub">Create a room for 3 to 10 friends.</p>
            <button id="wa-create-btn" class="btn-primary-arcade" type="button">Create Room</button>
          </div>
          <div class="room-box">
            <h3>Join Table Room</h3>
            <p class="room-box-sub">Enter the 4-digit room code.</p>
            <form id="wa-join-form" class="room-join-form">
              <input id="wa-code-input" type="text" inputmode="numeric" maxlength="4" placeholder="1234" required />
              <button class="btn-primary-arcade" type="submit">Join</button>
            </form>
            <p id="wa-err" class="room-error-text"></p>
          </div>
        </div>
      </div>
    `;

    document.getElementById('wa-create-btn').addEventListener('click', async () => {
      const data = await mpPost('/api/mp/rooms', { name: getPlayerName(), game: 'word-association' });
      roomCode = data.code;
      playerId = data.playerId;
      applyState(data.state);
      startPolling();
    });

    document.getElementById('wa-join-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('wa-err');
      errEl.textContent = '';
      try {
        const code = document.getElementById('wa-code-input').value.trim();
        const data = await mpPost('/api/mp/rooms/join', { code, name: getPlayerName() });
        roomCode = data.code;
        playerId = data.playerId;
        applyState(data.state);
        startPolling();
      } catch (err) {
        errEl.textContent = err.message || 'Could not join room.';
      }
    });
  }

  function renderLobby() {
    const me = roomState.me;
    const enough = roomState.players.length >= 3;
    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">Lobby • Share Code</span>
        <div class="room-code-big">${escapeHtml(roomCode)}</div>
        <h3 style="margin:10px 0 6px;">Players (${roomState.players.length}/10)</h3>
        <div class="spy-players-grid">
          ${roomState.players.map((p) => `<span class="spy-player-chip">${escapeHtml(p.name)}${p.isHost ? ' 👑' : ''}</span>`).join('')}
        </div>
        ${me.isHost
          ? `<button id="wa-start-btn" class="btn-primary-arcade" type="button" ${enough ? '' : 'disabled'}>${enough ? 'Start Word Association' : `Need ${3 - roomState.players.length} more player(s)`}</button>`
          : '<p class="gtp-sub">Waiting for host to start...</p>'}
      </div>
    `;
    const btn = document.getElementById('wa-start-btn');
    if (btn) {
      btn.addEventListener('click', async () => {
        const res = await mpPost('/api/mp/rooms/action', { code: roomCode, playerId, action: 'wa-start' });
        applyState(res.state);
      });
    }
  }

  function renderPlay() {
    const wa = roomState.wa;
    const submitted = Boolean(wa.myWord);
    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">Round ${roomState.round} of ${wa.totalRounds}</span>
        <p class="gtp-sub" style="margin-bottom:4px;">First word that comes to mind for:</p>
        <div class="wa-prompt-word">${escapeHtml(wa.promptWord)}</div>

        ${submitted
          ? `<div class="typing-result-box"><div style="font-weight:800;color:#10b981;">Submitted: "${escapeHtml(wa.myWord)}"</div><div style="font-size:0.85rem;color:#cbd5e1;margin-top:4px;">${wa.submittedCount}/${roomState.players.length} players ready...</div></div>`
          : `<form id="wa-word-form" class="room-join-form" style="max-width:380px;margin:0 auto;">
              <input id="wa-word-input" type="text" maxlength="28" placeholder="Type one word..." autocomplete="off" required />
              <button class="btn-primary-arcade" type="submit">Send</button>
            </form>`}

        ${roomState.me.isHost && wa.submittedCount > 0 ? '<button id="wa-reveal-btn" class="btn-secondary-arcade" type="button" style="margin-top:12px;">Reveal Now</button>' : ''}
      </div>
    `;

    const form = document.getElementById('wa-word-form');
    if (form) {
      const inp = document.getElementById('wa-word-input');
      setTimeout(() => inp.focus(), 40);
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const word = inp.value.trim();
        if (!word) return;
        const res = await mpPost('/api/mp/rooms/action', { code: roomCode, playerId, action: 'wa-submit', word });
        applyState(res.state);
      });
    }

    const revBtn = document.getElementById('wa-reveal-btn');
    if (revBtn) {
      revBtn.addEventListener('click', async () => {
        const res = await mpPost('/api/mp/rooms/action', { code: roomCode, playerId, action: 'wa-reveal' });
        applyState(res.state);
      });
    }
  }

  function renderReveal() {
    const wa = roomState.wa;
    const freq = {};
    roomState.players.forEach((p) => {
      const k = (p.waWord || '').trim().toLowerCase();
      if (k && k !== '—') freq[k] = (freq[k] || 0) + 1;
    });

    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">Prompt: ${escapeHtml(wa.promptWord)}</span>
        <h2 class="gtp-title">Everyone's Words</h2>
        <div class="wa-words-grid">
          ${roomState.players.map((p) => {
            const k = (p.waWord || '').trim().toLowerCase();
            const isMatch = freq[k] > 1;
            return `
              <div class="wa-word-card ${isMatch ? 'wa-match' : ''}">
                <span class="wa-player">${escapeHtml(p.name)}</span>
                <strong class="wa-answer">${escapeHtml(p.waWord || '—')}</strong>
                ${isMatch ? '<span class="wa-match-tag">✨ Match!</span>' : ''}
              </div>
            `;
          }).join('')}
        </div>
        <button id="wa-next-btn" class="btn-primary-arcade" type="button" style="margin-top:16px;">
          ${roomState.round >= wa.totalRounds ? 'See Final Recap →' : 'Next Prompt →'}
        </button>
      </div>
    `;

    document.getElementById('wa-next-btn').addEventListener('click', async () => {
      const res = await mpPost('/api/mp/rooms/action', { code: roomCode, playerId, action: 'wa-next' });
      applyState(res.state);
    });
  }

  function renderResults() {
    const history = roomState.wa?.history || [];
    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">Party Complete</span>
        <h2 class="gtp-title">Word Association Recap</h2>
        <div class="wa-history-list">
          ${history.map((h) => `
            <div class="wa-hist-row">
              <strong>${escapeHtml(h.prompt)}:</strong>
              <span>${h.words.map((w) => `${escapeHtml(w.name)} (${escapeHtml(w.word)})`).join(' • ')}</span>
            </div>
          `).join('')}
        </div>
        ${roomState.me.isHost ? '<button id="wa-again-btn" class="btn-primary-arcade" type="button" style="margin-top:16px;">Play Again</button>' : ''}
      </div>
    `;
    const again = document.getElementById('wa-again-btn');
    if (again) {
      again.addEventListener('click', async () => {
        const res = await mpPost('/api/mp/rooms/action', { code: roomCode, playerId, action: 'wa-start' });
        applyState(res.state);
      });
    }
  }

  return {
    mount() { renderHome(); },
    unmount() { stopPolling(); },
  };
}
