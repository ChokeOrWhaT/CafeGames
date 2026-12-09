import { createRoom, joinRoom, fetchRoomState, sendRoomAction } from '../components/room-lobby.js';

const RANGES = {
  easy: { label: 'Easy (1–50)', max: 50 },
  medium: { label: 'Medium (1–100)', max: 100 },
  hard: { label: 'Hard (1–500)', max: 500 },
};

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function createGuessTheNumberGame({ onBackToHub }) {
  const stage = document.getElementById('gtn-stage');
  const turnPill = document.getElementById('gtn-turn-pill');
  const scorePill = document.getElementById('gtn-score-pill');

  let roomCode = null;
  let playerId = null;
  let roomState = null;
  let currentInput = '';
  let pollTimer = null;
  let lastRenderedKey = '';
  let isMounted = false;

  function stopPolling() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  function startPolling() {
    stopPolling();
    pollTimer = setInterval(async () => {
      if (!isMounted || !roomCode || !playerId) return;
      try {
        const next = await fetchRoomState({ code: roomCode, playerId });
        applyState(next);
      } catch {
        // ignore transient poll errors
      }
    }, 850);
  }

  function getMax() {
    const diff = roomState?.config?.difficulty || 'medium';
    return (RANGES[diff] || RANGES.medium).max;
  }

  function updateTopBar() {
    if (!roomState) {
      turnPill.textContent = '2-PLAYER ROOM';
      scorePill.textContent = 'Each on Own Phone';
      return;
    }
    const meName = roomState.me?.name || 'You';
    const oppName = roomState.opponent?.name || 'Waiting...';
    turnPill.textContent = `ROOM ${roomState.code} • RD ${roomState.round}`;
    scorePill.textContent = `${meName}: ${roomState.me?.score ?? 0} | ${oppName}: ${roomState.opponent?.score ?? 0}`;
  }

  function applyState(next) {
    roomState = next;
    updateTopBar();

    const key = [
      next.phase,
      next.round,
      next.me?.hasPicked,
      next.opponent?.hasPicked,
      next.me?.done,
      next.opponent?.done,
      next.me?.attempts,
      next.me?.lastGuess,
    ].join('|');

    if (key === lastRenderedKey) return;
    lastRenderedKey = key;

    if (next.phase === 'lobby') {
      renderWaitingRoom();
    } else if (next.phase === 'pick') {
      renderPickSecret();
    } else if (next.phase === 'play') {
      renderGuessing();
    } else if (next.phase === 'results') {
      renderResults();
    }
  }

  function renderLobby() {
    stopPolling();
    roomCode = null;
    playerId = null;
    roomState = null;
    currentInput = '';
    lastRenderedKey = '';
    updateTopBar();

    const savedName = localStorage.getItem('cafegames_player_name') || '';

    stage.innerHTML = `
      <div class="gtp-card">
        <span class="gtp-badge">2 Players • Own Phones</span>
        <h2 class="gtp-title">Guess the Number</h2>
        <p class="gtp-sub">Play simultaneously on your own phones! Pick a secret number for your friend while you crack theirs.</p>

        <div class="gtp-input-group" style="width:100%; text-align:left;">
          <label for="gtn-my-name">Your Name</label>
          <input id="gtn-my-name" type="text" maxlength="16" placeholder="e.g. Alex" value="${escapeHtml(savedName === 'Guest' ? '' : savedName)}" />
        </div>

        <div class="gtp-input-group" style="width:100%; text-align:left;">
          <label for="gtn-diff">Range (if creating room)</label>
          <select id="gtn-diff">
            <option value="easy">Easy: 1 – 50</option>
            <option value="medium" selected>Medium: 1 – 100</option>
            <option value="hard">Hard: 1 – 500</option>
          </select>
        </div>

        <button id="gtn-create-btn" class="btn-primary-arcade" type="button" style="width:100%;">Create 2P Room</button>

        <div class="gtp-divider"><span>OR JOIN A FRIEND</span></div>

        <form id="gtn-join-form" class="gtp-guess-row" style="width:100%;">
          <input id="gtn-code-input" type="text" inputmode="numeric" maxlength="4" placeholder="4-digit code" required />
          <button type="submit" class="btn-primary-arcade">Join</button>
        </form>
        <p id="gtn-lobby-err" class="gtp-wrong-msg hidden"></p>
      </div>
    `;

    const nameInput = document.getElementById('gtn-my-name');
    const errEl = document.getElementById('gtn-lobby-err');

    document.getElementById('gtn-create-btn').addEventListener('click', async () => {
      errEl.classList.add('hidden');
      try {
        const res = await createRoom({
          name: nameInput.value.trim() || 'Player 1',
          game: 'guess-the-number',
          config: { difficulty: document.getElementById('gtn-diff').value },
        });
        roomCode = res.code;
        playerId = res.playerId;
        startPolling();
        applyState(res.state);
      } catch (err) {
        errEl.textContent = err.message;
        errEl.classList.remove('hidden');
      }
    });

    document.getElementById('gtn-join-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      errEl.classList.add('hidden');
      try {
        const code = document.getElementById('gtn-code-input').value.trim();
        const res = await joinRoom({
          code,
          name: nameInput.value.trim() || 'Player 2',
        });
        roomCode = res.code;
        playerId = res.playerId;
        startPolling();
        applyState(res.state);
      } catch (err) {
        errEl.textContent = err.message;
        errEl.classList.remove('hidden');
      }
    });
  }

  function renderWaitingRoom() {
    stage.innerHTML = `
      <div class="gtp-card">
        <span class="gtp-badge">Waiting for Friend</span>
        <h2 class="gtp-title">Share Room Code</h2>
        <div class="room-code-big">${roomState.code}</div>
        <p class="gtp-sub">Ask your friend to open <strong>Guess the Number</strong> on their phone and enter code <strong>${roomState.code}</strong>.</p>
      </div>
    `;
  }

  function renderPickSecret() {
    const oppName = roomState.opponent?.name || 'Friend';
    const max = getMax();

    if (roomState.me?.hasPicked) {
      stage.innerHTML = `
        <div class="gtp-card">
          <span class="gtp-badge">Number Locked</span>
          <h2 class="gtp-title">Waiting for ${escapeHtml(oppName)}...</h2>
          <p class="gtp-sub">Your secret number is set! Once ${escapeHtml(oppName)} picks theirs on their phone, you can both start guessing.</p>
        </div>
      `;
      return;
    }

    stage.innerHTML = `
      <div class="gtp-card">
        <span class="gtp-badge">Round ${roomState.round} • 1 to ${max}</span>
        <h2 class="gtp-title">Pick a Secret Number</h2>
        <p class="gtp-sub">${escapeHtml(oppName)} will try to guess this number on their phone!</p>

        <form id="gtn-secret-form" class="gtn-secret-form">
          <input id="gtn-secret-input" type="number" min="1" max="${max}" inputmode="numeric" placeholder="1 - ${max}" required />
          <div class="gtn-secret-actions">
            <button id="gtn-random-btn" class="btn-ghost-sm" type="button">Pick Random</button>
            <button type="submit" class="btn-primary-arcade">Lock Number</button>
          </div>
        </form>
        <p id="gtn-secret-err" class="gtp-wrong-msg hidden">Enter a whole number between 1 and ${max}.</p>
      </div>
    `;

    document.getElementById('gtn-random-btn').addEventListener('click', async () => {
      const rnd = 1 + Math.floor(Math.random() * max);
      const next = await sendRoomAction({ code: roomCode, playerId, action: 'set-secret', secret: { number: rnd } });
      applyState(next);
    });

    document.getElementById('gtn-secret-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const val = Number(document.getElementById('gtn-secret-input').value);
      if (!Number.isInteger(val) || val < 1 || val > max) {
        document.getElementById('gtn-secret-err').classList.remove('hidden');
        return;
      }
      const next = await sendRoomAction({ code: roomCode, playerId, action: 'set-secret', secret: { number: val } });
      applyState(next);
    });
  }

  function renderGuessing() {
    const me = roomState.me;
    const opp = roomState.opponent;
    const max = getMax();

    if (me.done) {
      stage.innerHTML = `
        <div class="gtp-card">
          <span class="gtp-badge">Number Cracked!</span>
          <h2 class="gtp-title">You got it in ${me.attempts} ${me.attempts === 1 ? 'try' : 'tries'}!</h2>
          <p class="gtp-reveal">Secret number: <strong>${roomState.target?.answer}</strong></p>
          <div class="gtn-earned-pill">+${me.pointsEarned} pts ${me.attempts < 5 ? '(includes +25 under-5 bonus!)' : ''}</div>
          <p class="gtp-sub">Waiting for ${escapeHtml(opp.name)} to finish on their phone...</p>
        </div>
      `;
      return;
    }

    const prevHtml =
      me.lastGuess !== null
        ? `
        <div class="gtn-prev-card">
          <span class="gtn-prev-label">Your previous guess</span>
          <div class="gtn-prev-num">${me.lastGuess}</div>
          <div class="gtn-clue-pill ${me.lastClue.includes('LOW') ? 'is-low' : 'is-high'}">${me.lastClue}</div>
        </div>
      `
        : `
        <div class="gtn-prev-card is-empty">
          <span class="gtn-prev-label">No guesses yet</span>
          <div class="gtn-clue-pill is-neutral">Crack ${escapeHtml(opp.name)}'s number!</div>
        </div>
      `;

    stage.innerHTML = `
      <div class="gtn-arena-card">
        <div class="gtp-turn-tag">${escapeHtml(me.name.toUpperCase())}'S SCREEN</div>
        <h2 class="gtn-find-title">FIND THE SECRET NUMBER?</h2>
        <p class="gtn-range-sub">Between 1 and ${max}</p>

        ${prevHtml}

        <div class="gtn-attempts-pill">Attempts used: <strong>${me.attempts}</strong></div>

        <div class="gtn-display-box">
          <span class="gtn-display-label">Enter your next guess</span>
          <div id="gtn-typed-val" class="gtn-typed-val">${currentInput || '0'}</div>
        </div>

        <div class="gtn-keypad" role="group" aria-label="Number keypad">
          ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<button class="gtn-key" data-key="${d}" type="button">${d}</button>`).join('')}
          <button class="gtn-key gtn-key-back" data-key="back" type="button" aria-label="Backspace">⌫</button>
          <button class="gtn-key" data-key="0" type="button">0</button>
          <button class="gtn-key gtn-key-go" data-key="go" type="button">GO</button>
        </div>
      </div>
    `;

    stage.querySelectorAll('.gtn-key').forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        handleKey(btn.dataset.key);
      });
    });
  }

  function handleKey(key) {
    if (!roomState || roomState.phase !== 'play' || roomState.me?.done) return;
    if (key === 'back') {
      currentInput = currentInput.slice(0, -1);
      updateTypedDisplay();
      return;
    }
    if (key === 'go') {
      submitGuess();
      return;
    }
    if (currentInput.length < 3) {
      if (currentInput === '' && key === '0') return;
      currentInput += key;
      updateTypedDisplay();
    }
  }

  function updateTypedDisplay() {
    const el = document.getElementById('gtn-typed-val');
    if (el) el.textContent = currentInput || '0';
  }

  async function submitGuess() {
    const guess = Number(currentInput);
    const max = getMax();
    if (!Number.isInteger(guess) || guess < 1 || guess > max) {
      const box = stage.querySelector('.gtn-display-box');
      if (box) {
        box.classList.add('is-shake');
        setTimeout(() => box.classList.remove('is-shake'), 300);
      }
      return;
    }
    currentInput = '';
    const next = await sendRoomAction({ code: roomCode, playerId, action: 'guess-number', guess });
    applyState(next);
  }

  function renderResults() {
    const me = roomState.me;
    const opp = roomState.opponent;

    stage.innerHTML = `
      <div class="gtp-card">
        <span class="gtp-badge">Round ${roomState.round} Complete</span>
        <h2 class="gtp-title">${me.attempts <= opp.attempts ? 'Great Mind Reading!' : `${escapeHtml(opp.name)} Was Faster!`}</h2>
        <p class="gtp-reveal">You took <strong>${me.attempts}</strong> tries • ${escapeHtml(opp.name)} took <strong>${opp.attempts}</strong> tries</p>

        <div class="mem-stats-grid gtp-scores-grid">
          <div class="mem-stat-box">
            <span class="mem-stat-label">${escapeHtml(me.name)} (You)</span>
            <span class="mem-stat-val">${me.score}</span>
          </div>
          <div class="mem-stat-box">
            <span class="mem-stat-label">${escapeHtml(opp.name)}</span>
            <span class="mem-stat-val">${opp.score}</span>
          </div>
        </div>

        <div class="wyr-result-actions">
          <button id="gtn-next-round-btn" class="btn-primary-arcade" type="button">Play Next Round</button>
          <button id="gtn-hub-btn" class="btn-wyr-hub" type="button">Leave Room</button>
        </div>
      </div>
    `;

    document.getElementById('gtn-next-round-btn').addEventListener('click', async () => {
      const next = await sendRoomAction({ code: roomCode, playerId, action: 'next-round' });
      applyState(next);
    });
    document.getElementById('gtn-hub-btn').addEventListener('click', onBackToHub);
  }

  window.addEventListener('keydown', (e) => {
    if (!isMounted || !roomState || roomState.phase !== 'play' || roomState.me?.done) return;
    if (e.key >= '0' && e.key <= '9') {
      handleKey(e.key);
    } else if (e.key === 'Backspace') {
      handleKey('back');
    } else if (e.key === 'Enter') {
      e.preventDefault();
      handleKey('go');
    }
  });

  return {
    mount() {
      isMounted = true;
      renderLobby();
    },
    unmount() {
      isMounted = false;
      stopPolling();
    },
  };
}
