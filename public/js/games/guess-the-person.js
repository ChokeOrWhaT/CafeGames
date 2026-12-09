import { GTP_CATEGORIES, GTP_PEOPLE } from '../data/gtp-people.js';
import { createRoom, joinRoom, fetchRoomState, sendRoomAction } from '../components/room-lobby.js';

const SEEN_GTP_KEY = 'cafegames_gtp_seen_ids';
const ROUND_SECONDS = 60;

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getSeenSet() {
  try {
    const parsed = JSON.parse(localStorage.getItem(SEEN_GTP_KEY) || '[]');
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function markSeen(id) {
  if (!id || id.startsWith('custom-')) return;
  const seen = getSeenSet();
  seen.add(id);
  if (seen.size >= GTP_PEOPLE.length) {
    localStorage.setItem(SEEN_GTP_KEY, JSON.stringify([id]));
  } else {
    localStorage.setItem(SEEN_GTP_KEY, JSON.stringify([...seen]));
  }
}

function getSuggestedPeople(category) {
  const seen = getSeenSet();
  const pool = category === 'All' ? GTP_PEOPLE : GTP_PEOPLE.filter((p) => p.category === category);
  const unseen = pool.filter((p) => !seen.has(p.id));
  return shuffle(unseen.length >= 4 ? unseen : pool).slice(0, 4);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function createGuessThePersonGame({ onBackToHub }) {
  const stage = document.getElementById('gtp-stage');
  const turnPill = document.getElementById('gtp-turn-pill');
  const scorePill = document.getElementById('gtp-score-pill');

  let roomCode = null;
  let playerId = null;
  let roomState = null;
  let selectedCategory = 'All';
  let pollTimer = null;
  let countdownTimer = null;
  let lastRenderedKey = '';
  let isMounted = false;

  function stopTimers() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
    if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
  }

  function startPolling() {
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = setInterval(async () => {
      if (!isMounted || !roomCode || !playerId) return;
      try {
        const next = await fetchRoomState({ code: roomCode, playerId });
        applyState(next);
      } catch {
        // ignore transient poll errors
      }
    }, 900);
  }

  function applyState(next) {
    roomState = next;
    updateTopBar();

    const hintsLen = next.target ? next.target.hints.length : 0;
    const renderKey = [
      next.phase,
      next.round,
      next.me?.hasPicked,
      next.opponent?.hasPicked,
      next.me?.done,
      next.opponent?.done,
      next.me?.attempts,
      hintsLen,
    ].join('|');

    if (renderKey === lastRenderedKey) return;
    lastRenderedKey = renderKey;

    if (next.phase === 'lobby') {
      renderWaitingRoom();
    } else if (next.phase === 'pick') {
      renderPickSecret();
    } else if (next.phase === 'play') {
      renderPlayPhase();
    } else if (next.phase === 'results') {
      renderResults();
    }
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

  function renderLobby() {
    stopTimers();
    roomCode = null;
    playerId = null;
    roomState = null;
    lastRenderedKey = '';
    updateTopBar();

    const savedName = localStorage.getItem('cafegames_player_name') || '';

    stage.innerHTML = `
      <div class="gtp-card">
        <span class="gtp-badge">2 Players • Own Phones</span>
        <h2 class="gtp-title">Guess the Person</h2>
        <p class="gtp-sub">Play on your own phones! Create a room and share the 4-digit code with your friend at the table.</p>

        <div class="gtp-input-group" style="width:100%; text-align:left;">
          <label for="gtp-my-name">Your Name</label>
          <input id="gtp-my-name" type="text" maxlength="16" placeholder="e.g. Maya" value="${escapeHtml(savedName === 'Guest' ? '' : savedName)}" />
        </div>

        <button id="gtp-create-btn" class="btn-primary-arcade" type="button" style="width:100%;">Create 2P Room</button>

        <div class="gtp-divider"><span>OR JOIN A FRIEND</span></div>

        <form id="gtp-join-form" class="gtp-guess-row" style="width:100%;">
          <input id="gtp-code-input" type="text" inputmode="numeric" maxlength="4" placeholder="4-digit code" required />
          <button type="submit" class="btn-primary-arcade">Join</button>
        </form>
        <p id="gtp-lobby-err" class="gtp-wrong-msg hidden"></p>
      </div>
    `;

    const nameInput = document.getElementById('gtp-my-name');
    const errEl = document.getElementById('gtp-lobby-err');

    document.getElementById('gtp-create-btn').addEventListener('click', async () => {
      errEl.classList.add('hidden');
      try {
        const res = await createRoom({
          name: nameInput.value.trim() || 'Player 1',
          game: 'guess-the-person',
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

    document.getElementById('gtp-join-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      errEl.classList.add('hidden');
      try {
        const code = document.getElementById('gtp-code-input').value.trim();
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
        <p class="gtp-sub">Ask your friend to open <strong>Guess the Person</strong> on their phone and enter code <strong>${roomState.code}</strong>.</p>
      </div>
    `;
  }

  function renderPickSecret() {
    if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }

    const oppName = roomState.opponent?.name || 'Friend';
    if (roomState.me?.hasPicked) {
      stage.innerHTML = `
        <div class="gtp-card">
          <span class="gtp-badge">Locked In</span>
          <h2 class="gtp-title">Waiting for ${escapeHtml(oppName)}...</h2>
          <p class="gtp-sub">You picked a secret person! As soon as ${escapeHtml(oppName)} picks theirs on their phone, the 60-second round begins.</p>
        </div>
      `;
      return;
    }

    const suggestions = getSuggestedPeople(selectedCategory);
    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">Round ${roomState.round} • Secret Pick</span>
        <h2 class="gtp-title">Pick a Person for ${escapeHtml(oppName)}</h2>
        <p class="gtp-sub">Choose who ${escapeHtml(oppName)} has to guess on their phone!</p>

        <div class="gtp-cat-chips">
          <button class="gtp-cat-chip ${selectedCategory === 'All' ? 'active' : ''}" data-cat="All" type="button">All</button>
          ${GTP_CATEGORIES.map(
            (cat) => `<button class="gtp-cat-chip ${selectedCategory === cat ? 'active' : ''}" data-cat="${cat}" type="button">${cat}</button>`
          ).join('')}
        </div>

        <div class="gtp-suggestions-grid">
          ${suggestions
            .map(
              (p) => `
            <button class="gtp-person-btn" data-id="${p.id}" type="button">
              <strong>${escapeHtml(p.name)}</strong>
              <span>${escapeHtml(p.category)}</span>
            </button>
          `
            )
            .join('')}
        </div>

        <button id="gtp-shuffle-btn" class="btn-ghost-sm" type="button">Shuffle Different People</button>

        <div class="gtp-divider"><span>OR TYPE CUSTOM</span></div>

        <form id="gtp-custom-form" class="gtp-custom-form">
          <input id="gtp-custom-name" type="text" maxlength="32" placeholder="Custom person or character..." required />
          <input id="gtp-custom-hint" type="text" maxlength="80" placeholder="First hint (e.g. I am an Indian actor)" required />
          <button type="submit" class="btn-primary-arcade">Lock Custom Pick</button>
        </form>
      </div>
    `;

    stage.querySelectorAll('.gtp-cat-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedCategory = btn.dataset.cat;
        renderPickSecret();
      });
    });

    stage.querySelectorAll('.gtp-person-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const picked = GTP_PEOPLE.find((p) => p.id === btn.dataset.id);
        if (!picked) return;
        markSeen(picked.id);
        const next = await sendRoomAction({ code: roomCode, playerId, action: 'set-secret', secret: picked });
        applyState(next);
      });
    });

    document.getElementById('gtp-shuffle-btn').addEventListener('click', renderPickSecret);

    document.getElementById('gtp-custom-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('gtp-custom-name').value.trim();
      const hint = document.getElementById('gtp-custom-hint').value.trim();
      if (!name || !hint) return;
      const custom = {
        id: `custom-${Date.now()}`,
        name,
        aliases: [],
        category: selectedCategory === 'All' ? 'Custom' : selectedCategory,
        hints: [hint],
      };
      const next = await sendRoomAction({ code: roomCode, playerId, action: 'set-secret', secret: custom });
      applyState(next);
    });
  }

  function getSecondsLeft() {
    if (!roomState?.playStartedAt) return ROUND_SECONDS;
    const elapsed = Math.floor((Date.now() - roomState.playStartedAt) / 1000);
    return Math.max(0, ROUND_SECONDS - elapsed);
  }

  function renderPlayPhase() {
    if (countdownTimer) clearInterval(countdownTimer);

    const me = roomState.me;
    const opp = roomState.opponent;

    if (me.done) {
      stage.innerHTML = `
        <div class="gtp-card">
          <span class="gtp-badge">${me.won ? 'You Guessed It!' : 'Round Finished'}</span>
          <h2 class="gtp-title">${me.won ? `+${me.pointsEarned} Points!` : '0 Points'}</h2>
          <p class="gtp-reveal">The answer was: <strong>${escapeHtml(roomState.target?.answer || '')}</strong></p>
          <p class="gtp-sub">Waiting for ${escapeHtml(opp.name)} to finish guessing on their phone...</p>
        </div>
      `;
      return;
    }

    const secLeft = getSecondsLeft();
    const hints = roomState.target?.hints || [];
    const potential = Math.max(2, 10 - (me.hintsRequested || 0) * 2);

    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <div class="gtp-turn-tag">${escapeHtml(me.name.toUpperCase())}'S SCREEN • ${escapeHtml(roomState.target?.category || '')}</div>
        <h2 class="gtp-who-title">Who am I?</h2>
        <p id="gtp-timer-text" class="gtp-timer-text ${secLeft <= 10 ? 'is-low' : ''}">You have ${secLeft} seconds left</p>

        <div class="gtp-hints-box">
          <div class="gtp-hints-header">
            <span>Hints from ${escapeHtml(opp.name)}:</span>
            <span class="gtp-pts-chip">Worth: ${potential} pts</span>
          </div>
          <ul class="gtp-hints-list">
            ${hints.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}
          </ul>
          <div class="gtp-hint-actions">
            ${
              roomState.target?.hasMoreHints
                ? `<button id="gtp-req-hint-btn" class="btn-ghost-sm" type="button">Request Hint (-2 pts)</button>`
                : ''
            }
          </div>
        </div>

        <form id="gtp-guess-form" class="gtp-guess-form">
          <label for="gtp-guess-input">Who is it? <span class="gtp-guess-sub">Your guess</span></label>
          <div class="gtp-guess-row">
            <input id="gtp-guess-input" type="text" autocomplete="off" placeholder="Type your answer here..." required />
            <button type="submit" class="btn-primary-arcade">Guess</button>
          </div>
        </form>
        ${me.lastClue === 'WRONG' ? `<p class="gtp-wrong-msg">Not "${escapeHtml(me.lastGuess)}"! Ask a Yes/No question or try again.</p>` : ''}
        <button id="gtp-giveup-btn" class="gtp-giveup-link" type="button">Give Up (0 pts)</button>
      </div>
    `;

    const reqBtn = document.getElementById('gtp-req-hint-btn');
    if (reqBtn) {
      reqBtn.addEventListener('click', async () => {
        const next = await sendRoomAction({ code: roomCode, playerId, action: 'request-hint' });
        applyState(next);
      });
    }

    document.getElementById('gtp-guess-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const val = document.getElementById('gtp-guess-input').value.trim();
      if (!val) return;
      const next = await sendRoomAction({ code: roomCode, playerId, action: 'guess-person', guess: val });
      applyState(next);
    });

    document.getElementById('gtp-giveup-btn').addEventListener('click', async () => {
      const next = await sendRoomAction({ code: roomCode, playerId, action: 'give-up' });
      applyState(next);
    });

    countdownTimer = setInterval(async () => {
      if (!isMounted || !roomState || roomState.phase !== 'play' || roomState.me?.done) return;
      const left = getSecondsLeft();
      const el = document.getElementById('gtp-timer-text');
      if (el) {
        el.textContent = `You have ${left} seconds left`;
        el.classList.toggle('is-low', left <= 10);
      }
      if (left <= 0) {
        clearInterval(countdownTimer);
        countdownTimer = null;
        const next = await sendRoomAction({ code: roomCode, playerId, action: 'give-up' });
        applyState(next);
      }
    }, 500);
  }

  function renderResults() {
    if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
    const me = roomState.me;
    const opp = roomState.opponent;

    stage.innerHTML = `
      <div class="gtp-card">
        <span class="gtp-badge">Round ${roomState.round} Complete</span>
        <h2 class="gtp-title">${me.won ? `You got +${me.pointsEarned} pts!` : 'Round Over'}</h2>
        <p class="gtp-reveal">Your target was: <strong>${escapeHtml(roomState.target?.answer || '')}</strong></p>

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
          <button id="gtp-next-round-btn" class="btn-primary-arcade" type="button">Play Next Round</button>
          <button id="gtp-hub-btn" class="btn-wyr-hub" type="button">Leave Room</button>
        </div>
      </div>
    `;

    document.getElementById('gtp-next-round-btn').addEventListener('click', async () => {
      const next = await sendRoomAction({ code: roomCode, playerId, action: 'next-round' });
      applyState(next);
    });
    document.getElementById('gtp-hub-btn').addEventListener('click', onBackToHub);
  }

  return {
    mount() {
      isMounted = true;
      renderLobby();
    },
    unmount() {
      isMounted = false;
      stopTimers();
    },
  };
}
