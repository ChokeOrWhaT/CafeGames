import { createRoom, joinRoom, fetchRoomState, sendRoomAction, escapeHtml } from '../components/room-lobby.js';

export function createDotsAndBoxesGame({ getPlayerName }) {
  const stage = document.getElementById('dab-stage');
  const turnPill = document.getElementById('dab-turn-pill');
  const scorePill = document.getElementById('dab-score-pill');

  // --- Local 1-Phone Pass & Play (Default) ---
  let lH = Array(12).fill(null);
  let lV = Array(12).fill(null);
  let lBoxes = Array(9).fill(null);
  let lTurn = 0; // 0 = P1 (Cyan), 1 = P2 (Rose)
  let lScores = [0, 0];

  // --- Optional 2-Phone Room Mode ---
  let roomCode = null;
  let playerId = null;
  let roomState = null;
  let pollTimer = null;
  let lastKey = '';

  function stopPolling() {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
  }

  function resetLocal() {
    lH = Array(12).fill(null);
    lV = Array(12).fill(null);
    lBoxes = Array(9).fill(null);
    lTurn = 0;
    lScores = [0, 0];
  }

  function renderLocal() {
    stopPolling();
    const p0Color = '#38bdf8';
    const p1Color = '#f43f5e';
    const isDone = lBoxes.every((b) => b !== null);

    if (scorePill) scorePill.textContent = `P1 ${lScores[0]} – ${lScores[1]} P2`;
    if (turnPill) {
      turnPill.textContent = isDone
        ? (lScores[0] === lScores[1] ? 'Tie!' : lScores[0] > lScores[1] ? 'P1 Wins!' : 'P2 Wins!')
        : (lTurn === 0 ? 'P1 Turn' : 'P2 Turn');
    }

    let heading = lTurn === 0
      ? '<span style="color:#38bdf8;">Player 1</span> — Tap a Line!'
      : '<span style="color:#f43f5e;">Player 2</span> — Tap a Line!';
    if (isDone) {
      if (lScores[0] === lScores[1]) heading = "🤝 It's a Tie!";
      else if (lScores[0] > lScores[1]) heading = '🏆 Player 1 Wins!';
      else heading = '🏆 Player 2 Wins!';
    }

    let gridHtml = '';
    for (let gr = 0; gr < 7; gr += 1) {
      for (let gc = 0; gc < 7; gc += 1) {
        const isRowEven = gr % 2 === 0;
        const isColEven = gc % 2 === 0;
        if (isRowEven && isColEven) {
          gridHtml += '<div class="dab-dot"></div>';
        } else if (isRowEven && !isColEven) {
          const r = gr / 2;
          const c = (gc - 1) / 2;
          const idx = r * 3 + c;
          const owner = lH[idx];
          const color = owner === 0 ? p0Color : owner === 1 ? p1Color : '';
          gridHtml += `<button class="dab-line dab-h ${owner !== null ? 'taken' : ''}" data-type="h" data-idx="${idx}" type="button"
            style="${color ? `background:${color};box-shadow:0 0 8px ${color};` : ''}" ${isDone || owner !== null ? 'disabled' : ''}></button>`;
        } else if (!isRowEven && isColEven) {
          const r = (gr - 1) / 2;
          const c = gc / 2;
          const idx = r * 4 + c;
          const owner = lV[idx];
          const color = owner === 0 ? p0Color : owner === 1 ? p1Color : '';
          gridHtml += `<button class="dab-line dab-v ${owner !== null ? 'taken' : ''}" data-type="v" data-idx="${idx}" type="button"
            style="${color ? `background:${color};box-shadow:0 0 8px ${color};` : ''}" ${isDone || owner !== null ? 'disabled' : ''}></button>`;
        } else {
          const r = (gr - 1) / 2;
          const c = (gc - 1) / 2;
          const bIdx = r * 3 + c;
          const owner = lBoxes[bIdx];
          const label = owner === 0 ? '1' : owner === 1 ? '2' : '';
          const bg = owner === 0 ? 'rgba(56,189,248,0.28)' : owner === 1 ? 'rgba(244,63,94,0.28)' : 'transparent';
          gridHtml += `<div class="dab-box" style="background:${bg};color:${owner === 0 ? p0Color : p1Color};">${label}</div>`;
        }
      }
    }

    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge" style="border-color:${lTurn === 0 ? p0Color : p1Color};">1 Phone • Pass &amp; Play</span>
        <h2 class="gtp-title">${heading}</h2>
        <p class="gtp-sub"><strong style="color:#38bdf8;">P1: ${lScores[0]}</strong> • <strong style="color:#f43f5e;">P2: ${lScores[1]}</strong> (Complete a box for an extra turn!)</p>

        <div class="dab-board">${gridHtml}</div>

        <div class="gtp-btn-row" style="justify-content:center;margin-top:16px;">
          <button id="dab-l-reset" class="${isDone ? 'btn-primary-arcade' : 'btn-secondary-arcade'}" type="button">${isDone ? 'Play Again →' : 'Reset'}</button>
          <button id="dab-2phone-btn" class="btn-ghost-sm" type="button">Play on 2 Phones</button>
        </div>
      </div>
    `;

    stage.querySelectorAll('.dab-line').forEach((btn) => {
      btn.addEventListener('click', () => {
        const type = btn.dataset.type;
        const idx = Number(btn.dataset.idx);
        const arr = type === 'h' ? lH : lV;
        if (arr[idx] !== null || isDone) return;
        arr[idx] = lTurn;

        let completed = 0;
        for (let r = 0; r < 3; r += 1) {
          for (let c = 0; c < 3; c += 1) {
            const bIdx = r * 3 + c;
            if (lBoxes[bIdx] === null) {
              const top = lH[r * 3 + c] !== null;
              const bot = lH[(r + 1) * 3 + c] !== null;
              const left = lV[r * 4 + c] !== null;
              const right = lV[r * 4 + (c + 1)] !== null;
              if (top && bot && left && right) {
                lBoxes[bIdx] = lTurn;
                lScores[lTurn] += 1;
                completed += 1;
              }
            }
          }
        }
        if (completed === 0) {
          lTurn = 1 - lTurn;
        }
        renderLocal();
      });
    });

    document.getElementById('dab-l-reset').addEventListener('click', () => {
      resetLocal();
      renderLocal();
    });
    document.getElementById('dab-2phone-btn').addEventListener('click', renderOnlineHome);
  }

  // --- Optional 2-Phone Room Mode ---
  function startPolling() {
    stopPolling();
    pollTimer = setInterval(async () => {
      if (!roomCode || !playerId) return;
      try {
        const state = await fetchRoomState({ code: roomCode, playerId });
        if (state) applyState(state);
      } catch { /* ignore */ }
    }, 850);
  }

  function applyState(state) {
    roomState = state;
    if (scorePill && state.me && state.opponent) scorePill.textContent = `${state.me.score} – ${state.opponent.score} Boxes`;
    if (turnPill && state.dab) {
      turnPill.textContent = state.phase === 'results'
        ? 'Game Over'
        : state.dab.turnIdx === state.meIndex ? 'Your Turn' : "Opponent's Turn";
    }
    const key = JSON.stringify({ p: state.phase, r: state.round, dab: state.dab, ms: state.me?.score, os: state.opponent?.score });
    if (key === lastKey) return;
    lastKey = key;
    if (state.phase === 'lobby') renderLobby();
    else renderOnlineBoard();
  }

  function renderOnlineHome() {
    stopPolling();
    roomCode = null;
    playerId = null;
    roomState = null;
    lastKey = '';
    if (turnPill) turnPill.textContent = '2-PHONE ROOM';
    if (scorePill) scorePill.textContent = '3×3 Boxes';

    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">2 Phones • Room Mode</span>
        <h2 class="gtp-title">Dots &amp; Boxes</h2>
        <p class="gtp-sub">Play on two separate phones with a room code.</p>
        <div class="room-split-grid">
          <div class="room-box">
            <h3>Create Room</h3>
            <p class="room-box-sub">Start a match and share the code.</p>
            <button id="dab-create-btn" class="btn-primary-arcade" type="button">Create Room</button>
          </div>
          <div class="room-box">
            <h3>Join Room</h3>
            <p class="room-box-sub">Enter your friend's 4-digit code.</p>
            <form id="dab-join-form" class="room-join-form">
              <input id="dab-code-input" type="text" inputmode="numeric" maxlength="4" placeholder="1234" required />
              <button class="btn-primary-arcade" type="submit">Join</button>
            </form>
            <p id="dab-err" class="room-error-text"></p>
          </div>
        </div>
        <button id="dab-back-local" class="btn-ghost-sm" type="button" style="margin-top:14px;">← Back to 1-Phone Pass &amp; Play</button>
      </div>
    `;

    document.getElementById('dab-back-local').addEventListener('click', () => { resetLocal(); renderLocal(); });
    document.getElementById('dab-create-btn').addEventListener('click', async () => {
      const data = await createRoom({ name: getPlayerName(), game: 'dots-and-boxes' });
      roomCode = data.code;
      playerId = data.playerId;
      applyState(data.state);
      startPolling();
    });
    document.getElementById('dab-join-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('dab-err');
      errEl.textContent = '';
      try {
        const code = document.getElementById('dab-code-input').value.trim();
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
        <p class="gtp-sub">Ask your friend to open <strong>Dots &amp; Boxes</strong> and join code <strong>${escapeHtml(roomCode)}</strong>.</p>
      </div>
    `;
  }

  function renderOnlineBoard() {
    const dab = roomState.dab;
    const myTurn = roomState.phase === 'play' && dab.turnIdx === roomState.meIndex;
    const p0Color = '#38bdf8';
    const p1Color = '#f43f5e';
    const myColor = roomState.meIndex === 0 ? p0Color : p1Color;

    let heading = myTurn ? 'Your Turn — Tap a Dashed Line!' : `Waiting for ${escapeHtml(roomState.opponent.name)}...`;
    if (roomState.phase === 'results') {
      if (dab.isDraw) heading = "It's a Tie!";
      else if (dab.winnerIdx === roomState.meIndex) heading = '🏆 You Won!';
      else heading = `${escapeHtml(roomState.opponent.name)} Won!`;
    }

    let gridHtml = '';
    for (let gr = 0; gr < 7; gr += 1) {
      for (let gc = 0; gc < 7; gc += 1) {
        const isRowEven = gr % 2 === 0;
        const isColEven = gc % 2 === 0;
        if (isRowEven && isColEven) {
          gridHtml += '<div class="dab-dot"></div>';
        } else if (isRowEven && !isColEven) {
          const r = gr / 2;
          const c = (gc - 1) / 2;
          const idx = r * 3 + c;
          const owner = dab.hLines[idx];
          const color = owner === 0 ? p0Color : owner === 1 ? p1Color : '';
          gridHtml += `<button class="dab-line dab-h ${owner !== null ? 'taken' : ''}" data-type="h" data-idx="${idx}" type="button"
            style="${color ? `background:${color};box-shadow:0 0 8px ${color};` : ''}" ${!myTurn || owner !== null ? 'disabled' : ''}></button>`;
        } else if (!isRowEven && isColEven) {
          const r = (gr - 1) / 2;
          const c = gc / 2;
          const idx = r * 4 + c;
          const owner = dab.vLines[idx];
          const color = owner === 0 ? p0Color : owner === 1 ? p1Color : '';
          gridHtml += `<button class="dab-line dab-v ${owner !== null ? 'taken' : ''}" data-type="v" data-idx="${idx}" type="button"
            style="${color ? `background:${color};box-shadow:0 0 8px ${color};` : ''}" ${!myTurn || owner !== null ? 'disabled' : ''}></button>`;
        } else {
          const r = (gr - 1) / 2;
          const c = (gc - 1) / 2;
          const bIdx = r * 3 + c;
          const owner = dab.boxes[bIdx];
          const initial = owner === 0 ? escapeHtml(roomState.meIndex === 0 ? roomState.me.name[0] : roomState.opponent.name[0])
            : owner === 1 ? escapeHtml(roomState.meIndex === 1 ? roomState.me.name[0] : roomState.opponent.name[0]) : '';
          const bg = owner === 0 ? 'rgba(56,189,248,0.28)' : owner === 1 ? 'rgba(244,63,94,0.28)' : 'transparent';
          gridHtml += `<div class="dab-box" style="background:${bg};color:${owner === 0 ? p0Color : p1Color};">${initial}</div>`;
        }
      }
    }

    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge" style="border-color:${myColor};">Round ${roomState.round}</span>
        <h2 class="gtp-title">${heading}</h2>
        <p class="gtp-sub">${escapeHtml(roomState.me.name)}: <strong>${roomState.me.score}</strong> • ${escapeHtml(roomState.opponent.name)}: <strong>${roomState.opponent.score}</strong></p>
        <div class="dab-board">${gridHtml}</div>
        ${roomState.phase === 'results' ? '<button id="dab-rematch-btn" class="btn-primary-arcade" type="button" style="margin-top:16px;">Play Again →</button>' : ''}
      </div>
    `;

    stage.querySelectorAll('.dab-line').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const state = await sendRoomAction({
          code: roomCode,
          playerId,
          action: 'dab-move',
          type: btn.dataset.type,
          index: Number(btn.dataset.idx),
        });
        applyState(state);
      });
    });
    const rematchBtn = document.getElementById('dab-rematch-btn');
    if (rematchBtn) {
      rematchBtn.addEventListener('click', async () => {
        const state = await sendRoomAction({ code: roomCode, playerId, action: 'dab-rematch' });
        applyState(state);
      });
    }
  }

  return {
    mount() { resetLocal(); renderLocal(); },
    unmount() { stopPolling(); },
  };
}
