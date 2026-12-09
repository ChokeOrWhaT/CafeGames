import { createRoom, joinRoom, fetchRoomState, sendRoomAction, escapeHtml } from '../components/room-lobby.js';

const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

export function createTicTacToeGame({ getPlayerName }) {
  const stage = document.getElementById('ttt-stage');
  const turnPill = document.getElementById('ttt-turn-pill');
  const scorePill = document.getElementById('ttt-score-pill');

  // --- Local 1-Phone Pass & Play (Default) ---
  let lBoard = Array(9).fill(null);
  let lTurn = 'X';
  let lRound = 1;
  let lScores = { X: 0, O: 0 };
  let lWinLine = null;
  let lWinner = null;
  let lDraw = false;

  // --- Optional 2-Phone Room Mode ---
  let roomCode = null;
  let playerId = null;
  let roomState = null;
  let pollTimer = null;
  let lastKey = '';

  function stopPolling() {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
  }

  function renderLocal() {
    stopPolling();
    if (scorePill) scorePill.textContent = `X: ${lScores.X} – O: ${lScores.O}`;
    if (turnPill) turnPill.textContent = lWinner ? `${lWinner} Wins!` : lDraw ? 'Draw!' : `${lTurn}'s Turn`;

    let statusText = lTurn === 'X' ? "Player 1's Turn (X)" : "Player 2's Turn (O)";
    if (lWinner) statusText = `🏆 Player ${lWinner === 'X' ? '1 (X)' : '2 (O)'} Wins!`;
    else if (lDraw) statusText = "It's a Draw!";

    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">Round ${lRound} • 1 Phone Pass &amp; Play</span>
        <h2 class="gtp-title">${statusText}</h2>
        <p class="gtp-sub">Player 1 (X): <strong>${lScores.X}</strong> • Player 2 (O): <strong>${lScores.O}</strong></p>

        <div class="ttt-grid">
          ${lBoard.map((cell, idx) => `
            <button class="ttt-cell ${cell === 'X' ? 'ttt-x' : cell === 'O' ? 'ttt-o' : ''} ${(lWinLine || []).includes(idx) ? 'ttt-win' : ''}"
              data-idx="${idx}" type="button" ${lWinner || lDraw || cell !== null ? 'disabled' : ''}>
              ${cell || ''}
            </button>
          `).join('')}
        </div>

        <div class="gtp-btn-row" style="justify-content:center;margin-top:16px;">
          ${(lWinner || lDraw)
            ? '<button id="ttt-l-next" class="btn-primary-arcade" type="button">Play Again →</button>'
            : '<button id="ttt-l-reset" class="btn-secondary-arcade" type="button">Reset Board</button>'}
          <button id="ttt-2phone-btn" class="btn-ghost-sm" type="button">Play on 2 Phones</button>
        </div>
      </div>
    `;

    stage.querySelectorAll('.ttt-cell').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.idx);
        if (lWinner || lDraw || lBoard[idx] !== null) return;
        lBoard[idx] = lTurn;
        const winLine = WIN_LINES.find(([a, b, c]) => lBoard[a] && lBoard[a] === lBoard[b] && lBoard[a] === lBoard[c]) || null;
        if (winLine) {
          lWinLine = winLine;
          lWinner = lTurn;
          lScores[lTurn] += 1;
        } else if (lBoard.every((c) => c !== null)) {
          lDraw = true;
        } else {
          lTurn = lTurn === 'X' ? 'O' : 'X';
        }
        renderLocal();
      });
    });

    const nextBtn = document.getElementById('ttt-l-next');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        lRound += 1;
        lBoard = Array(9).fill(null);
        lWinLine = null;
        lWinner = null;
        lDraw = false;
        lTurn = lRound % 2 === 1 ? 'X' : 'O';
        renderLocal();
      });
    }
    const resetBtn = document.getElementById('ttt-l-reset');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        lBoard = Array(9).fill(null);
        lWinLine = null;
        lWinner = null;
        lDraw = false;
        lTurn = 'X';
        renderLocal();
      });
    }
    document.getElementById('ttt-2phone-btn').addEventListener('click', renderOnlineHome);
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
    }, 800);
  }

  function applyState(state) {
    roomState = state;
    if (scorePill && state.me && state.opponent) scorePill.textContent = `${state.me.score} – ${state.opponent.score}`;
    if (turnPill && state.ttt) {
      const myTurn = state.ttt.turnIdx === state.meIndex;
      turnPill.textContent = state.phase === 'results' ? 'Round Over' : myTurn ? 'Your Turn' : "Opponent's Turn";
    }
    const key = JSON.stringify({ p: state.phase, r: state.round, ttt: state.ttt, ms: state.me?.score, os: state.opponent?.score });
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
    if (scorePill) scorePill.textContent = 'X vs O';

    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">2 Phones • Room Mode</span>
        <h2 class="gtp-title">Tic Tac Toe</h2>
        <p class="gtp-sub">Play on two separate phones with a room code.</p>
        <div class="room-split-grid">
          <div class="room-box">
            <h3>Create Room</h3>
            <p class="room-box-sub">Play as X and invite your friend.</p>
            <button id="ttt-create-btn" class="btn-primary-arcade" type="button">Create Room</button>
          </div>
          <div class="room-box">
            <h3>Join Room</h3>
            <p class="room-box-sub">Play as O with a 4-digit code.</p>
            <form id="ttt-join-form" class="room-join-form">
              <input id="ttt-code-input" type="text" inputmode="numeric" maxlength="4" placeholder="1234" required />
              <button class="btn-primary-arcade" type="submit">Join</button>
            </form>
            <p id="ttt-err" class="room-error-text"></p>
          </div>
        </div>
        <button id="ttt-back-local" class="btn-ghost-sm" type="button" style="margin-top:14px;">← Back to 1-Phone Pass &amp; Play</button>
      </div>
    `;

    document.getElementById('ttt-back-local').addEventListener('click', renderLocal);
    document.getElementById('ttt-create-btn').addEventListener('click', async () => {
      const data = await createRoom({ name: getPlayerName(), game: 'tic-tac-toe' });
      roomCode = data.code;
      playerId = data.playerId;
      applyState(data.state);
      startPolling();
    });
    document.getElementById('ttt-join-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('ttt-err');
      errEl.textContent = '';
      try {
        const code = document.getElementById('ttt-code-input').value.trim();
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
        <p class="gtp-sub">Your friend can join from <strong>Tic Tac Toe</strong> using code <strong>${escapeHtml(roomCode)}</strong>.</p>
      </div>
    `;
  }

  function renderOnlineBoard() {
    const ttt = roomState.ttt;
    const mySym = roomState.meIndex === 0 ? 'X' : 'O';
    const myTurn = roomState.phase === 'play' && ttt.turnIdx === roomState.meIndex;
    const winLine = ttt.winLine || [];

    let statusText = myTurn ? `Your Turn (${mySym})` : `Waiting for ${escapeHtml(roomState.opponent.name)}...`;
    if (roomState.phase === 'results') {
      if (ttt.isDraw) statusText = "It's a Draw!";
      else if (ttt.winnerIdx === roomState.meIndex) statusText = '🏆 You Won!';
      else statusText = `${escapeHtml(roomState.opponent.name)} Won!`;
    }

    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">Round ${roomState.round} • You are ${mySym}</span>
        <h2 class="gtp-title">${statusText}</h2>
        <p class="gtp-sub">${escapeHtml(roomState.me.name)} (${roomState.me.score}) vs ${escapeHtml(roomState.opponent.name)} (${roomState.opponent.score})</p>
        <div class="ttt-grid">
          ${ttt.board.map((cell, idx) => `
            <button class="ttt-cell ${cell === 'X' ? 'ttt-x' : cell === 'O' ? 'ttt-o' : ''} ${winLine.includes(idx) ? 'ttt-win' : ''}"
              data-idx="${idx}" type="button" ${!myTurn || cell !== null ? 'disabled' : ''}>
              ${cell || ''}
            </button>
          `).join('')}
        </div>
        ${roomState.phase === 'results' ? '<button id="ttt-rematch-btn" class="btn-primary-arcade" type="button" style="margin-top:16px;">Play Again →</button>' : ''}
      </div>
    `;

    stage.querySelectorAll('.ttt-cell').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const state = await sendRoomAction({ code: roomCode, playerId, action: 'ttt-move', index: Number(btn.dataset.idx) });
        applyState(state);
      });
    });
    const rematchBtn = document.getElementById('ttt-rematch-btn');
    if (rematchBtn) {
      rematchBtn.addEventListener('click', async () => {
        const state = await sendRoomAction({ code: roomCode, playerId, action: 'ttt-rematch' });
        applyState(state);
      });
    }
  }

  return {
    mount() {
      lBoard = Array(9).fill(null);
      lTurn = 'X';
      lRound = 1;
      lScores = { X: 0, O: 0 };
      lWinLine = null;
      lWinner = null;
      lDraw = false;
      renderLocal();
    },
    unmount() { stopPolling(); },
  };
}
