import { createRoom, joinRoom, fetchRoomState, sendRoomAction, escapeHtml } from '../components/room-lobby.js';

const ICONS = { rock: '🪨', paper: '📄', scissors: '✂️' };

export function createRockPaperScissorsGame({ getPlayerName }) {
  const stage = document.getElementById('rps-stage');
  const roundPill = document.getElementById('rps-round-pill');
  const scorePill = document.getElementById('rps-score-pill');

  let roomCode = null;
  let playerId = null;
  let roomState = null;
  let pollTimer = null;
  let lastKey = '';

  function stopPolling() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  function startPolling() {
    stopPolling();
    pollTimer = setInterval(async () => {
      if (!roomCode || !playerId) return;
      try {
        const state = await fetchRoomState({ code: roomCode, playerId });
        if (state) applyState(state);
      } catch {
        // ignore transient poll error
      }
    }, 900);
  }

  function applyState(state) {
    roomState = state;
    if (roundPill) roundPill.textContent = `Round ${state.round}`;
    if (scorePill && state.me && state.opponent) {
      scorePill.textContent = `${state.me.score} – ${state.opponent.score}`;
    } else if (scorePill) {
      scorePill.textContent = 'First to 3';
    }

    const key = JSON.stringify({
      p: state.phase,
      r: state.round,
      ms: state.me?.score,
      mc: state.me?.rpsChoice,
      os: state.opponent?.score,
      op: state.opponent?.hasPicked,
      oc: state.opponent?.rpsChoice,
      rps: state.rps,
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
    if (roundPill) roundPill.textContent = '2-PLAYER ROOM';
    if (scorePill) scorePill.textContent = 'First to 3';

    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">2 Players • Dual Phone</span>
        <h2 class="gtp-title">Rock Paper Scissors</h2>
        <p class="gtp-sub">Pick secretly on your own phone—both choices reveal at once. First to 3 wins!</p>
        <div class="room-split-grid">
          <div class="room-box">
            <h3>Create Room</h3>
            <p class="room-box-sub">Get a 4-digit code for your friend.</p>
            <button id="rps-create-btn" class="btn-primary-arcade" type="button">Create Room</button>
          </div>
          <div class="room-box">
            <h3>Join Room</h3>
            <p class="room-box-sub">Enter your friend's 4-digit code.</p>
            <form id="rps-join-form" class="room-join-form">
              <input id="rps-code-input" type="text" inputmode="numeric" maxlength="4" placeholder="1234" required />
              <button class="btn-primary-arcade" type="submit">Join</button>
            </form>
            <p id="rps-err" class="room-error-text"></p>
          </div>
        </div>
      </div>
    `;

    document.getElementById('rps-create-btn').addEventListener('click', async () => {
      const data = await createRoom({ name: getPlayerName(), game: 'rock-paper-scissors' });
      roomCode = data.code;
      playerId = data.playerId;
      applyState(data.state);
      startPolling();
    });

    document.getElementById('rps-join-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('rps-err');
      errEl.textContent = '';
      try {
        const code = document.getElementById('rps-code-input').value.trim();
        const data = await joinRoom({ code, name: getPlayerName() });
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
    stage.innerHTML = `
      <div class="gtp-card">
        <span class="gtp-badge">Waiting for Player 2</span>
        <h2 class="gtp-title">Share Room Code</h2>
        <div class="room-code-big">${escapeHtml(roomCode)}</div>
        <p class="gtp-sub">Ask your friend to open <strong>Rock Paper Scissors</strong> and join code <strong>${escapeHtml(roomCode)}</strong>.</p>
      </div>
    `;
  }

  function renderPlay() {
    const picked = roomState.me?.rpsChoice;
    const oppPicked = roomState.opponent?.hasPicked;
    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">Round ${roomState.round} • First to 3</span>
        <h2 class="gtp-title">${picked ? 'Locked In!' : 'Make Your Move'}</h2>
        <p class="gtp-sub">${escapeHtml(roomState.me.name)} (${roomState.me.score}) vs ${escapeHtml(roomState.opponent.name)} (${roomState.opponent.score})</p>

        <div class="rps-choice-row">
          ${['rock', 'paper', 'scissors'].map((c) => `
            <button class="rps-btn ${picked === c ? 'selected' : ''}" data-c="${c}" type="button" ${picked ? 'disabled' : ''}>
              <span class="rps-emoji">${ICONS[c]}</span>
              <span class="rps-label">${c.toUpperCase()}</span>
            </button>
          `).join('')}
        </div>

        <p class="gtp-sub" style="margin-top:12px;">
          ${oppPicked ? `${escapeHtml(roomState.opponent.name)} has chosen!` : `Waiting for ${escapeHtml(roomState.opponent.name)}...`}
        </p>
      </div>
    `;

    stage.querySelectorAll('.rps-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const state = await sendRoomAction({ code: roomCode, playerId, action: 'rps-pick', choice: btn.dataset.c });
        applyState(state);
      });
    });
  }

  function renderReveal() {
    const rps = roomState.rps || {};
    const myIdx = roomState.meIndex;
    const myChoice = roomState.me.rpsChoice;
    const oppChoice = roomState.opponent.rpsChoice;
    let verdict = "It's a Draw!";
    if ((rps.roundResult === 'p0' && myIdx === 0) || (rps.roundResult === 'p1' && myIdx === 1)) {
      verdict = 'You Won This Round!';
    } else if (rps.roundResult !== 'draw') {
      verdict = `${escapeHtml(roomState.opponent.name)} Won This Round!`;
    }

    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">Round ${roomState.round} Result</span>
        <h2 class="gtp-title">${verdict}</h2>
        <div class="rps-reveal-row">
          <div class="rps-reveal-card">
            <div class="rps-emoji">${ICONS[myChoice] || '❓'}</div>
            <strong>${escapeHtml(roomState.me.name)}</strong>
            <span>${roomState.me.score} / 3</span>
          </div>
          <div class="rps-vs">VS</div>
          <div class="rps-reveal-card">
            <div class="rps-emoji">${ICONS[oppChoice] || '❓'}</div>
            <strong>${escapeHtml(roomState.opponent.name)}</strong>
            <span>${roomState.opponent.score} / 3</span>
          </div>
        </div>
        <button id="rps-next-btn" class="btn-primary-arcade" type="button" style="margin-top:14px;">Next Round →</button>
      </div>
    `;

    document.getElementById('rps-next-btn').addEventListener('click', async () => {
      const state = await sendRoomAction({ code: roomCode, playerId, action: 'rps-next' });
      applyState(state);
    });
  }

  function renderResults() {
    const iWon = roomState.rps?.matchWinner === roomState.meIndex;
    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">Match Over</span>
        <h2 class="gtp-title">${iWon ? '🏆 You Win the Match!' : `🎉 ${escapeHtml(roomState.opponent.name)} Wins!`}</h2>
        <p class="gtp-sub">Final Score: ${escapeHtml(roomState.me.name)} ${roomState.me.score} – ${roomState.opponent.score} ${escapeHtml(roomState.opponent.name)}</p>
        <div class="gtp-btn-row" style="justify-content:center;">
          <button id="rps-rematch-btn" class="btn-primary-arcade" type="button">Play Again</button>
        </div>
      </div>
    `;

    document.getElementById('rps-rematch-btn').addEventListener('click', async () => {
      const state = await sendRoomAction({ code: roomCode, playerId, action: 'rps-rematch' });
      applyState(state);
    });
  }

  return {
    mount() { renderHome(); },
    unmount() { stopPolling(); },
  };
}
