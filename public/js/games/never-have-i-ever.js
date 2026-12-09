import { NHIE_STATEMENTS } from '../data/nhie-questions.js';
import { createRoom, joinRoom, fetchRoomState, sendRoomAction } from '../components/room-lobby.js';

const SEEN_NHIE_KEY = 'cafegames_nhie_seen_ids';

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildDeck(count, includeRelationships) {
  let seen = [];
  try {
    seen = JSON.parse(localStorage.getItem(SEEN_NHIE_KEY) || '[]');
    if (!Array.isArray(seen)) seen = [];
  } catch {
    seen = [];
  }
  const seenSet = new Set(seen);
  const eligible = NHIE_STATEMENTS.filter((s) => includeRelationships || s.category !== 'Relationships');
  const unseen = eligible.filter((s) => !seenSet.has(s.id));

  let deck;
  if (unseen.length >= count) {
    deck = shuffle(unseen).slice(0, count);
    deck.forEach((s) => seenSet.add(s.id));
    localStorage.setItem(SEEN_NHIE_KEY, JSON.stringify([...seenSet]));
  } else {
    const first = shuffle(unseen);
    const used = new Set(first.map((s) => s.id));
    const rest = shuffle(eligible.filter((s) => !used.has(s.id))).slice(0, count - first.length);
    deck = [...first, ...rest];
    localStorage.setItem(SEEN_NHIE_KEY, JSON.stringify(rest.map((s) => s.id)));
  }
  return deck;
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function createNeverHaveIEverGame({ onBackToHub }) {
  const stage = document.getElementById('nhie-stage');
  const roundPill = document.getElementById('nhie-round-pill');
  const statsPill = document.getElementById('nhie-stats-pill');

  let roomCode = null;
  let playerId = null;
  let roomState = null;
  let pollTimer = null;
  let lastKey = '';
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

  function updateTopBar() {
    if (!roomState) {
      roundPill.textContent = '2-PLAYER ROOM';
      statsPill.textContent = 'Friendship & Fun';
      return;
    }
    const total = roomState.nhie?.total || 15;
    const stats = roomState.nhie?.stats || { matches: 0, differences: 0 };
    roundPill.textContent = `ROUND ${pad2(roomState.round)} / ${pad2(total)}`;
    statsPill.textContent = `Matches: ${stats.matches} • Diff: ${stats.differences}`;
  }

  function applyState(next) {
    roomState = next;
    updateTopBar();

    const key = [
      next.phase,
      next.round,
      next.me?.nhieChoice,
      next.opponent?.hasAnsweredNhie,
      next.opponent?.nhieChoice,
    ].join('|');

    if (key === lastKey) return;
    lastKey = key;

    if (next.phase === 'lobby') {
      renderWaiting();
    } else if (next.phase === 'play') {
      renderQuestion();
    } else if (next.phase === 'reveal') {
      renderReveal();
    } else if (next.phase === 'results') {
      renderSummary();
    }
  }

  function renderLobby() {
    stopPolling();
    roomCode = null;
    playerId = null;
    roomState = null;
    lastKey = '';
    updateTopBar();

    const savedName = localStorage.getItem('cafegames_player_name') || '';

    stage.innerHTML = `
      <div class="gtp-card">
        <span class="gtp-badge">2 Players • Own Phones</span>
        <h2 class="gtp-title">Never Have I Ever</h2>
        <p class="gtp-sub">Answer privately on your own phone, then reveal both answers together!</p>

        <div class="gtp-input-group" style="width:100%; text-align:left;">
          <label for="nhie-my-name">Your Nickname</label>
          <input id="nhie-my-name" type="text" maxlength="16" placeholder="e.g. Alex" value="${escapeHtml(savedName === 'Guest' ? '' : savedName)}" />
        </div>

        <div class="gtp-input-group" style="width:100%; text-align:left;">
          <label for="nhie-count">Rounds (if creating room)</label>
          <select id="nhie-count">
            <option value="10">10 Rounds</option>
            <option value="15" selected>15 Rounds</option>
            <option value="20">20 Rounds</option>
          </select>
        </div>

        <label class="nhie-toggle-row">
          <input id="nhie-rel-toggle" type="checkbox" checked />
          <span>Include <strong>Relationships</strong> category (optional)</span>
        </label>

        <button id="nhie-create-btn" class="btn-primary-arcade" type="button" style="width:100%;">Create 2P Room</button>

        <div class="gtp-divider"><span>OR JOIN A FRIEND</span></div>

        <form id="nhie-join-form" class="gtp-guess-row" style="width:100%;">
          <input id="nhie-code-input" type="text" inputmode="numeric" maxlength="4" placeholder="4-digit code" required />
          <button type="submit" class="btn-primary-arcade">Join</button>
        </form>
        <p id="nhie-lobby-err" class="gtp-wrong-msg hidden"></p>
      </div>
    `;

    const nameInput = document.getElementById('nhie-my-name');
    const errEl = document.getElementById('nhie-lobby-err');

    document.getElementById('nhie-create-btn').addEventListener('click', async () => {
      errEl.classList.add('hidden');
      try {
        const count = Number(document.getElementById('nhie-count').value) || 15;
        const includeRel = document.getElementById('nhie-rel-toggle').checked;
        const deck = buildDeck(count, includeRel);
        const res = await createRoom({
          name: nameInput.value.trim() || 'Player 1',
          game: 'never-have-i-ever',
          config: { deck },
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

    document.getElementById('nhie-join-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      errEl.classList.add('hidden');
      try {
        const code = document.getElementById('nhie-code-input').value.trim();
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

  function renderWaiting() {
    stage.innerHTML = `
      <div class="gtp-card">
        <span class="gtp-badge">Waiting for Friend</span>
        <h2 class="gtp-title">Share Room Code</h2>
        <div class="room-code-big">${roomState.code}</div>
        <p class="gtp-sub">Ask your friend to open <strong>Never Have I Ever</strong> on their phone and enter code <strong>${roomState.code}</strong>.</p>
      </div>
    `;
  }

  function renderQuestion() {
    const stmt = roomState.nhie?.current;
    const me = roomState.me;
    const opp = roomState.opponent;
    if (!stmt) return;

    const myChoice = me.nhieChoice;

    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">${escapeHtml(stmt.category)}</span>
        <p class="nhie-prefix">Never have I ever...</p>
        <h2 class="nhie-statement">${escapeHtml(stmt.text)}</h2>

        <div class="nhie-player-tag">${escapeHtml(me.name)} (You)</div>

        <div class="nhie-btn-row">
          <button class="nhie-btn nhie-have ${myChoice === 'have' ? 'is-picked' : ''}" data-choice="have" type="button" ${myChoice ? 'disabled' : ''}>
            I HAVE
          </button>
          <button class="nhie-btn nhie-never ${myChoice === 'never' ? 'is-picked' : ''}" data-choice="never" type="button" ${myChoice ? 'disabled' : ''}>
            NEVER HAVE
          </button>
        </div>

        <p class="nhie-status-note">
          ${
            myChoice
              ? `Locked in! Waiting for ${escapeHtml(opp.name)} to answer privately...`
              : `${escapeHtml(opp.name)} ${opp.hasAnsweredNhie ? 'has already answered! Your turn.' : 'is answering on their phone...'}`
          }
        </p>
      </div>
    `;

    if (!myChoice) {
      stage.querySelectorAll('.nhie-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const next = await sendRoomAction({
            code: roomCode,
            playerId,
            action: 'nhie-answer',
            choice: btn.dataset.choice,
          });
          applyState(next);
        });
      });
    }
  }

  function renderReveal() {
    const stmt = roomState.nhie?.current;
    const me = roomState.me;
    const opp = roomState.opponent;
    const isMatch = me.nhieChoice === opp.nhieChoice;
    const isLast = roomState.round >= (roomState.nhie?.total || 15);

    const formatChoice = (c) => (c === 'have' ? 'I HAVE' : 'NEVER HAVE');

    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">${isMatch ? 'Matching Answers!' : 'Surprising Difference!'}</span>
        <p class="nhie-prefix">Never have I ever...</p>
        <h2 class="nhie-statement">${escapeHtml(stmt?.text || '')}</h2>

        <div class="nhie-reveal-grid">
          <div class="nhie-reveal-box ${me.nhieChoice === 'have' ? 'is-have' : 'is-never'}">
            <span class="nhie-reveal-name">${escapeHtml(me.name)} (You)</span>
            <strong class="nhie-reveal-ans">${formatChoice(me.nhieChoice)}</strong>
          </div>
          <div class="nhie-reveal-box ${opp.nhieChoice === 'have' ? 'is-have' : 'is-never'}">
            <span class="nhie-reveal-name">${escapeHtml(opp.name)}</span>
            <strong class="nhie-reveal-ans">${formatChoice(opp.nhieChoice)}</strong>
          </div>
        </div>

        <button id="nhie-next-btn" class="btn-primary-arcade" type="button">
          ${isLast ? 'See Our Summary' : 'Next Statement →'}
        </button>
      </div>
    `;

    document.getElementById('nhie-next-btn').addEventListener('click', async () => {
      const next = await sendRoomAction({ code: roomCode, playerId, action: 'nhie-next' });
      applyState(next);
    });
  }

  function renderSummary() {
    const stats = roomState.nhie?.stats || { matches: 0, differences: 0, funnyMoments: [] };
    const moments = stats.funnyMoments || [];

    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">All ${roomState.nhie?.total || 15} Rounds Complete</span>
        <h2 class="gtp-title">What We Learned!</h2>
        <p class="gtp-sub">No winners or losers—just good cafe conversations.</p>

        <div class="mem-stats-grid gtp-scores-grid">
          <div class="mem-stat-box">
            <span class="mem-stat-label">Matching Answers</span>
            <span class="mem-stat-val">${stats.matches}</span>
          </div>
          <div class="mem-stat-box">
            <span class="mem-stat-label">Surprising Differences</span>
            <span class="mem-stat-val">${stats.differences}</span>
          </div>
        </div>

        <div class="nhie-moments-box">
          <strong>Shared "I Have" Moments (${moments.length})</strong>
          ${
            moments.length > 0
              ? `<ul>${moments.slice(0, 5).map((m) => `<li>${escapeHtml(m)}</li>`).join('')}</ul>`
              : `<p>Neither of you admitted to the same wild thing yet!</p>`
          }
        </div>

        <div class="wyr-result-actions">
          <button id="nhie-again-btn" class="btn-primary-arcade" type="button">New Room</button>
          <button id="nhie-hub-btn" class="btn-wyr-hub" type="button">Back to Hub</button>
        </div>
      </div>
    `;

    document.getElementById('nhie-again-btn').addEventListener('click', renderLobby);
    document.getElementById('nhie-hub-btn').addEventListener('click', onBackToHub);
  }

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
