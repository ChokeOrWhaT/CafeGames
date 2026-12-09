import { createRoom, joinRoom, fetchRoomState, sendRoomAction, escapeHtml } from '../components/room-lobby.js';

export function createTapRaceGame({ getPlayerName }) {
  const stage = document.getElementById('tap-stage');
  const scorePill = document.getElementById('tap-score-pill');

  // --- Local 1-Phone Split-Screen Mode (Default) ---
  const TARGET = 50;
  let p1Score = 0;
  let p2Score = 0;
  let localWinner = null;

  // --- Optional 2-Phone Room Mode ---
  let roomCode = null;
  let playerId = null;
  let roomState = null;
  let pollTimer = null;
  let flushTimer = null;
  let pendingTaps = 0;
  let onlineScore = 0;
  let lastPhase = '';

  function stopTimers() {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
    if (flushTimer) { clearInterval(flushTimer); flushTimer = null; }
  }

  function renderLocalSplitScreen() {
    stopTimers();
    p1Score = 0;
    p2Score = 0;
    localWinner = null;
    if (scorePill) scorePill.textContent = '1 Phone • First to 50';

    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide tap-split-card">
        <div class="tap-zone tap-zone-p2" id="tap-local-p2" role="button" tabindex="0">
          <div class="tap-zone-inner tap-rotated">
            <span class="tap-zone-name">Player 2 (Top)</span>
            <div class="tap-zone-count" id="tap-l-p2-count">0 / 50</div>
            <div class="tap-track"><div id="tap-l-p2-fill" class="tap-fill tap-fill-opp" style="width:0%"></div></div>
            <span class="tap-zone-hint">TAP HERE!</span>
          </div>
        </div>

        <div class="tap-split-divider">
          <span id="tap-l-status">Tap your side to race to 50!</span>
          <div style="display:flex;gap:8px;align-items:center;">
            <button id="tap-l-reset" class="btn-ghost-sm" type="button">Reset</button>
            <button id="tap-2phone-btn" class="btn-ghost-sm" type="button">2 Phones</button>
          </div>
        </div>

        <div class="tap-zone tap-zone-p1" id="tap-local-p1" role="button" tabindex="0">
          <div class="tap-zone-inner">
            <span class="tap-zone-name">Player 1 (Bottom)</span>
            <div class="tap-zone-count" id="tap-l-p1-count">0 / 50</div>
            <div class="tap-track"><div id="tap-l-p1-fill" class="tap-fill tap-fill-me" style="width:0%"></div></div>
            <span class="tap-zone-hint">TAP HERE!</span>
          </div>
        </div>
      </div>
    `;

    const p1Zone = document.getElementById('tap-local-p1');
    const p2Zone = document.getElementById('tap-local-p2');
    const p1Count = document.getElementById('tap-l-p1-count');
    const p2Count = document.getElementById('tap-l-p2-count');
    const p1Fill = document.getElementById('tap-l-p1-fill');
    const p2Fill = document.getElementById('tap-l-p2-fill');
    const statusEl = document.getElementById('tap-l-status');

    function updateLocalUI() {
      p1Count.textContent = `${p1Score} / ${TARGET}`;
      p2Count.textContent = `${p2Score} / ${TARGET}`;
      p1Fill.style.width = `${(p1Score / TARGET) * 100}%`;
      p2Fill.style.width = `${(p2Score / TARGET) * 100}%`;
      if (localWinner === 1) {
        statusEl.innerHTML = '<strong style="color:#34d399;">🏆 Player 1 Wins!</strong>';
      } else if (localWinner === 2) {
        statusEl.innerHTML = '<strong style="color:#fb7185;">🏆 Player 2 Wins!</strong>';
      }
    }

    function hit(who) {
      if (localWinner) return;
      if (who === 1) {
        p1Score = Math.min(TARGET, p1Score + 1);
        if (p1Score >= TARGET) localWinner = 1;
      } else {
        p2Score = Math.min(TARGET, p2Score + 1);
        if (p2Score >= TARGET) localWinner = 2;
      }
      updateLocalUI();
    }

    p1Zone.addEventListener('pointerdown', (e) => { e.preventDefault(); hit(1); });
    p2Zone.addEventListener('pointerdown', (e) => { e.preventDefault(); hit(2); });

    document.getElementById('tap-l-reset').addEventListener('click', renderLocalSplitScreen);
    document.getElementById('tap-2phone-btn').addEventListener('click', renderOnlineHome);
  }

  // --- 2-Phone Room Mode ---
  function startTimers() {
    stopTimers();
    pollTimer = setInterval(async () => {
      if (!roomCode || !playerId) return;
      try {
        const state = await fetchRoomState({ code: roomCode, playerId });
        if (state) applyState(state);
      } catch { /* ignore */ }
    }, 350);

    flushTimer = setInterval(async () => {
      if (pendingTaps <= 0 || !roomCode || !playerId) return;
      const count = pendingTaps;
      pendingTaps = 0;
      try {
        const state = await sendRoomAction({ code: roomCode, playerId, action: 'tap-hit', count });
        if (state) applyState(state);
      } catch { /* ignore */ }
    }, 180);
  }

  function applyState(state) {
    roomState = state;
    if (state.me) {
      onlineScore = Math.max(onlineScore, state.me.score);
      if (state.phase === 'play' && state.me.score === 0 && lastPhase !== 'play') onlineScore = 0;
    }
    if (scorePill && state.me) scorePill.textContent = `${Math.max(onlineScore, state.me.score)} / 50`;

    if (state.phase !== lastPhase) {
      lastPhase = state.phase;
      if (state.phase === 'lobby') renderLobby();
      else if (state.phase === 'play') renderOnlinePlay();
      else if (state.phase === 'results') renderOnlineResults();
      return;
    }
    if (state.phase === 'play') updateOnlineBars();
  }

  function updateOnlineBars() {
    if (!roomState) return;
    const target = roomState.tap?.target || 50;
    const myVal = Math.min(target, Math.max(onlineScore, roomState.me?.score || 0));
    const oppVal = Math.min(target, roomState.opponent?.score || 0);
    const myFill = document.getElementById('tap-my-fill');
    const oppFill = document.getElementById('tap-opp-fill');
    const myLbl = document.getElementById('tap-my-lbl');
    const oppLbl = document.getElementById('tap-opp-lbl');
    if (myFill) myFill.style.width = `${(myVal / target) * 100}%`;
    if (oppFill) oppFill.style.width = `${(oppVal / target) * 100}%`;
    if (myLbl) myLbl.textContent = `${myVal} / ${target}`;
    if (oppLbl) oppLbl.textContent = `${oppVal} / ${target}`;
  }

  function renderOnlineHome() {
    stopTimers();
    roomCode = null;
    playerId = null;
    roomState = null;
    pendingTaps = 0;
    onlineScore = 0;
    lastPhase = '';
    if (scorePill) scorePill.textContent = '2 Phones';

    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">2 Phones • Room Mode</span>
        <h2 class="gtp-title">Tap Race (50 Taps)</h2>
        <p class="gtp-sub">Play on two separate phones, or switch back to instant 1-phone split screen.</p>
        <div class="room-split-grid">
          <div class="room-box">
            <h3>Create Room</h3>
            <p class="room-box-sub">Get a 4-digit code for your opponent.</p>
            <button id="tap-create-btn" class="btn-primary-arcade" type="button">Create Room</button>
          </div>
          <div class="room-box">
            <h3>Join Room</h3>
            <p class="room-box-sub">Enter your opponent's 4-digit code.</p>
            <form id="tap-join-form" class="room-join-form">
              <input id="tap-code-input" type="text" inputmode="numeric" maxlength="4" placeholder="1234" required />
              <button class="btn-primary-arcade" type="submit">Join</button>
            </form>
            <p id="tap-err" class="room-error-text"></p>
          </div>
        </div>
        <button id="tap-back-local" class="btn-ghost-sm" type="button" style="margin-top:14px;">← Back to 1-Phone Split Screen</button>
      </div>
    `;

    document.getElementById('tap-back-local').addEventListener('click', renderLocalSplitScreen);
    document.getElementById('tap-create-btn').addEventListener('click', async () => {
      const data = await createRoom({ name: getPlayerName(), game: 'tap-race' });
      roomCode = data.code;
      playerId = data.playerId;
      applyState(data.state);
      startTimers();
    });
    document.getElementById('tap-join-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('tap-err');
      errEl.textContent = '';
      try {
        const code = document.getElementById('tap-code-input').value.trim();
        const data = await joinRoom({ code, name: getPlayerName() });
        roomCode = data.code;
        playerId = data.playerId;
        applyState(data.state);
        startTimers();
      } catch (err) {
        errEl.textContent = err.message || 'Could not join room.';
      }
    });
  }

  function renderLobby() {
    stage.innerHTML = `
      <div class="gtp-card">
        <span class="gtp-badge">Waiting for Opponent</span>
        <h2 class="gtp-title">Share Room Code</h2>
        <div class="room-code-big">${escapeHtml(roomCode)}</div>
        <p class="gtp-sub">As soon as they join, start tapping!</p>
      </div>
    `;
  }

  function renderOnlinePlay() {
    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">Race to 50!</span>
        <h2 class="gtp-title">TAP FAST!</h2>
        <div class="tap-bars">
          <div class="tap-bar-row">
            <div class="tap-bar-meta"><span>${escapeHtml(roomState.me.name)} (You)</span><span id="tap-my-lbl">0 / 50</span></div>
            <div class="tap-track"><div id="tap-my-fill" class="tap-fill tap-fill-me" style="width:0%"></div></div>
          </div>
          <div class="tap-bar-row">
            <div class="tap-bar-meta"><span>${escapeHtml(roomState.opponent.name)}</span><span id="tap-opp-lbl">0 / 50</span></div>
            <div class="tap-track"><div id="tap-opp-fill" class="tap-fill tap-fill-opp" style="width:0%"></div></div>
          </div>
        </div>
        <button id="tap-big-btn" class="tap-big-btn" type="button">TAP!</button>
      </div>
    `;
    updateOnlineBars();
    const tapBtn = document.getElementById('tap-big-btn');
    tapBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (!roomState || roomState.phase !== 'play') return;
      onlineScore = Math.min(50, onlineScore + 1);
      pendingTaps += 1;
      updateOnlineBars();
      tapBtn.classList.add('hit');
      setTimeout(() => tapBtn.classList.remove('hit'), 60);
    });
  }

  function renderOnlineResults() {
    const iWon = roomState.tap?.winnerIdx === roomState.meIndex;
    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">Finish Line</span>
        <h2 class="gtp-title">${iWon ? '🏆 You Won the Tap Race!' : `⚡ ${escapeHtml(roomState.opponent.name)} Won!`}</h2>
        <p class="gtp-sub">${escapeHtml(roomState.me.name)}: ${roomState.me.score}/50 • ${escapeHtml(roomState.opponent.name)}: ${roomState.opponent.score}/50</p>
        <button id="tap-rematch-btn" class="btn-primary-arcade" type="button" style="margin-top:12px;">Race Again →</button>
      </div>
    `;
    document.getElementById('tap-rematch-btn').addEventListener('click', async () => {
      onlineScore = 0;
      pendingTaps = 0;
      const state = await sendRoomAction({ code: roomCode, playerId, action: 'tap-rematch' });
      applyState(state);
    });
  }

  return {
    mount() { renderLocalSplitScreen(); },
    unmount() { stopTimers(); },
  };
}
