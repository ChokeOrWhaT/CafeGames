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

export function createDrawAndGuessGame({ getPlayerName }) {
  const stage = document.getElementById('dag-stage');
  const roomPill = document.getElementById('dag-room-pill');
  const roundPill = document.getElementById('dag-round-pill');

  let roomCode = null;
  let playerId = null;
  let roomState = null;
  let pollTimer = null;
  let lastKey = '';
  let brushColor = '#facc15';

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
    }, 750);
  }

  function drawStrokesOnCanvas(canvas, strokes) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0d071c';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const s of strokes || []) {
      if (!s.points || s.points.length < 1) continue;
      ctx.strokeStyle = s.color || '#ffffff';
      ctx.lineWidth = s.size || 4;
      ctx.beginPath();
      ctx.moveTo(s.points[0][0], s.points[0][1]);
      for (let i = 1; i < s.points.length; i += 1) {
        ctx.lineTo(s.points[i][0], s.points[i][1]);
      }
      ctx.stroke();
    }
  }

  function applyState(state) {
    roomState = state;
    if (roomPill) roomPill.textContent = `ROOM ${state.code} • ${state.players.length}P`;
    if (roundPill) roundPill.textContent = `Round ${state.round}/${state.dag?.totalRounds || state.players.length}`;

    const isDraw = state.phase === 'draw';
    const key = JSON.stringify({
      p: state.phase,
      r: state.round,
      pc: state.players.length,
      sw: state.dag?.secretWord,
      wc: state.dag?.wordChoices,
      g: state.dag?.guesses?.length,
      sc: state.dag?.strokes?.length,
      rw: state.dag?.roundWinnerId,
    });

    if (key === lastKey) return;

    // If already in draw phase and only strokes/guesses updated, update canvas & guesses without wiping drawer's active touch
    const wasDraw = lastKey && JSON.parse(lastKey).p === 'draw' && isDraw;
    lastKey = key;

    if (wasDraw) {
      const canvas = document.getElementById('dag-canvas');
      if (canvas && state.dag?.drawerId !== playerId) {
        drawStrokesOnCanvas(canvas, state.dag?.strokes || []);
      }
      const gList = document.getElementById('dag-guesses');
      if (gList) {
        gList.innerHTML = (state.dag?.guesses || []).map((g) => `<div class="dag-guess-item">${escapeHtml(g.name)}: <strong>${escapeHtml(g.text)}</strong></div>`).join('') || '<span style="color:#94a3b8;font-size:0.82rem;">No guesses yet...</span>';
      }
      return;
    }

    if (state.phase === 'lobby') renderLobby();
    else if (state.phase === 'pick-word') renderPickWord();
    else if (state.phase === 'draw') renderDraw();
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
    if (roundPill) roundPill.textContent = 'Sketch Party';

    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">3–10 Players • Sketch Party</span>
        <h2 class="gtp-title">Draw &amp; Guess</h2>
        <p class="gtp-sub">One player draws the secret word on their phone while everyone else races to guess it!</p>
        <div class="room-split-grid">
          <div class="room-box">
            <h3>Host Table Room</h3>
            <p class="room-box-sub">Create a room for 3 to 10 players.</p>
            <button id="dag-create-btn" class="btn-primary-arcade" type="button">Create Room</button>
          </div>
          <div class="room-box">
            <h3>Join Table Room</h3>
            <p class="room-box-sub">Enter the 4-digit room code.</p>
            <form id="dag-join-form" class="room-join-form">
              <input id="dag-code-input" type="text" inputmode="numeric" maxlength="4" placeholder="1234" required />
              <button class="btn-primary-arcade" type="submit">Join</button>
            </form>
            <p id="dag-err" class="room-error-text"></p>
          </div>
        </div>
      </div>
    `;

    document.getElementById('dag-create-btn').addEventListener('click', async () => {
      const data = await mpPost('/api/mp/rooms', { name: getPlayerName(), game: 'draw-and-guess' });
      roomCode = data.code;
      playerId = data.playerId;
      applyState(data.state);
      startPolling();
    });

    document.getElementById('dag-join-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('dag-err');
      errEl.textContent = '';
      try {
        const code = document.getElementById('dag-code-input').value.trim();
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
          ? `<button id="dag-start-btn" class="btn-primary-arcade" type="button" ${enough ? '' : 'disabled'}>${enough ? 'Start Draw & Guess' : `Need ${3 - roomState.players.length} more player(s)`}</button>`
          : '<p class="gtp-sub">Waiting for host to start...</p>'}
      </div>
    `;
    const btn = document.getElementById('dag-start-btn');
    if (btn) {
      btn.addEventListener('click', async () => {
        const res = await mpPost('/api/mp/rooms/action', { code: roomCode, playerId, action: 'dag-start' });
        applyState(res.state);
      });
    }
  }

  function renderPickWord() {
    const dag = roomState.dag;
    const isDrawer = dag.drawerId === playerId;
    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">Round ${roomState.round}</span>
        <h2 class="gtp-title">${isDrawer ? 'Pick a Word to Draw!' : `${escapeHtml(dag.drawerName)} is picking a word...`}</h2>
        ${isDrawer
          ? `<div class="dag-word-choices">${(dag.wordChoices || []).map((w) => `<button class="btn-primary-arcade dag-pick-btn" data-w="${escapeHtml(w)}" type="button">${escapeHtml(w)}</button>`).join('')}</div>`
          : '<p class="gtp-sub">Get ready to guess as soon as they start drawing!</p>'}
      </div>
    `;
    stage.querySelectorAll('.dag-pick-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const res = await mpPost('/api/mp/rooms/action', { code: roomCode, playerId, action: 'dag-pick-word', word: btn.dataset.w });
        applyState(res.state);
      });
    });
  }

  function renderDraw() {
    const dag = roomState.dag;
    const isDrawer = dag.drawerId === playerId;
    const hintStr = isDrawer ? `Draw: ${escapeHtml(dag.secretWord)}` : `Word length: ${dag.wordLength} letters`;

    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">${isDrawer ? 'You are Drawing!' : `${escapeHtml(dag.drawerName)} is Drawing`}</span>
        <h2 class="gtp-title" style="margin-bottom:8px;">${hintStr}</h2>

        <canvas id="dag-canvas" class="dag-canvas" width="320" height="240"></canvas>

        ${isDrawer ? `
          <div class="dag-toolbar">
            ${['#facc15', '#ef4444', '#38bdf8', '#10b981', '#ffffff'].map((c) => `
              <button class="dag-color-dot ${brushColor === c ? 'active' : ''}" data-c="${c}" style="background:${c};" type="button"></button>
            `).join('')}
            <button id="dag-clear-btn" class="btn-ghost-sm" type="button">Clear</button>
            ${roomState.me.isHost ? '<button id="dag-skip-btn" class="btn-ghost-sm" type="button">Skip</button>' : ''}
          </div>
        ` : `
          <form id="dag-guess-form" class="room-join-form" style="max-width:360px;margin:10px auto 0;">
            <input id="dag-guess-input" type="text" maxlength="40" placeholder="Type your guess..." autocomplete="off" required />
            <button class="btn-primary-arcade" type="submit">Guess</button>
          </form>
        `}

        <div id="dag-guesses" class="dag-guesses">
          ${(dag.guesses || []).map((g) => `<div class="dag-guess-item">${escapeHtml(g.name)}: <strong>${escapeHtml(g.text)}</strong></div>`).join('') || '<span style="color:#94a3b8;font-size:0.82rem;">No guesses yet...</span>'}
        </div>
      </div>
    `;

    const canvas = document.getElementById('dag-canvas');
    drawStrokesOnCanvas(canvas, dag.strokes || []);

    if (isDrawer) {
      let drawing = false;
      let curPoints = [];
      const ctx = canvas.getContext('2d');

      function getPos(e) {
        const rect = canvas.getBoundingClientRect();
        return [
          Math.round(((e.clientX - rect.left) / rect.width) * canvas.width),
          Math.round(((e.clientY - rect.top) / rect.height) * canvas.height),
        ];
      }

      canvas.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        drawing = true;
        curPoints = [getPos(e)];
      });

      canvas.addEventListener('pointermove', (e) => {
        if (!drawing) return;
        const pt = getPos(e);
        const prev = curPoints[curPoints.length - 1];
        curPoints.push(pt);
        ctx.strokeStyle = brushColor;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(prev[0], prev[1]);
        ctx.lineTo(pt[0], pt[1]);
        ctx.stroke();
      });

      const finishStroke = async () => {
        if (!drawing) return;
        drawing = false;
        if (curPoints.length > 0) {
          const pts = curPoints;
          curPoints = [];
          await mpPost('/api/mp/rooms/action', {
            code: roomCode,
            playerId,
            action: 'dag-stroke',
            stroke: { color: brushColor, size: 4, points: pts },
          });
        }
      };
      canvas.addEventListener('pointerup', finishStroke);
      canvas.addEventListener('pointerleave', finishStroke);

      stage.querySelectorAll('.dag-color-dot').forEach((b) => {
        b.addEventListener('click', () => {
          brushColor = b.dataset.c;
          stage.querySelectorAll('.dag-color-dot').forEach((x) => x.classList.remove('active'));
          b.classList.add('active');
        });
      });

      document.getElementById('dag-clear-btn').addEventListener('click', async () => {
        const res = await mpPost('/api/mp/rooms/action', { code: roomCode, playerId, action: 'dag-stroke', clear: true });
        drawStrokesOnCanvas(canvas, []);
        applyState(res.state);
      });

      const skipBtn = document.getElementById('dag-skip-btn');
      if (skipBtn) {
        skipBtn.addEventListener('click', async () => {
          const res = await mpPost('/api/mp/rooms/action', { code: roomCode, playerId, action: 'dag-skip' });
          applyState(res.state);
        });
      }
    } else {
      const form = document.getElementById('dag-guess-form');
      const inp = document.getElementById('dag-guess-input');
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const text = inp.value.trim();
        if (!text) return;
        inp.value = '';
        const res = await mpPost('/api/mp/rooms/action', { code: roomCode, playerId, action: 'dag-guess', text });
        applyState(res.state);
      });
    }
  }

  function renderReveal() {
    const dag = roomState.dag;
    const winner = roomState.players.find((p) => p.id === dag.roundWinnerId);
    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">Round ${roomState.round} Over</span>
        <h2 class="gtp-title">${winner ? `🎉 ${escapeHtml(winner.name)} guessed it!` : 'Round Skipped'}</h2>
        <p class="gtp-sub">The word was: <strong style="color:#facc15;">${escapeHtml(dag.secretWord)}</strong></p>
        <div class="spy-players-grid">
          ${roomState.players.map((p) => `<span class="spy-player-chip">${escapeHtml(p.name)}: ${p.dagScore || 0} pts</span>`).join('')}
        </div>
        <button id="dag-next-btn" class="btn-primary-arcade" type="button" style="margin-top:14px;">
          ${roomState.round >= roomState.players.length ? 'Final Scores →' : 'Next Drawer →'}
        </button>
      </div>
    `;
    document.getElementById('dag-next-btn').addEventListener('click', async () => {
      const res = await mpPost('/api/mp/rooms/action', { code: roomCode, playerId, action: 'dag-next' });
      applyState(res.state);
    });
  }

  function renderResults() {
    const sorted = [...roomState.players].sort((a, b) => (b.dagScore || 0) - (a.dagScore || 0));
    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">Final Standings</span>
        <h2 class="gtp-title">🏆 ${escapeHtml(sorted[0]?.name || '')} Wins!</h2>
        <div class="spy-players-grid">
          ${sorted.map((p, i) => `<span class="spy-player-chip">#${i + 1} ${escapeHtml(p.name)} — ${p.dagScore || 0} pts</span>`).join('')}
        </div>
        ${roomState.me.isHost ? '<button id="dag-again-btn" class="btn-primary-arcade" type="button" style="margin-top:16px;">Play Again</button>' : ''}
      </div>
    `;
    const again = document.getElementById('dag-again-btn');
    if (again) {
      again.addEventListener('click', async () => {
        const res = await mpPost('/api/mp/rooms/action', { code: roomCode, playerId, action: 'dag-start' });
        applyState(res.state);
      });
    }
  }

  return {
    mount() { renderHome(); },
    unmount() { stopPolling(); },
  };
}
