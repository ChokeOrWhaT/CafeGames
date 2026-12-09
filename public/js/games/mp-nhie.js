import { NHIE_STATEMENTS } from '../data/nhie-questions.js';

const SESSION_KEY = 'cafegames_mp_nhie_session';
const SEEN_KEY = 'cafegames_mp_nhie_seen';
const CATEGORIES = ['All', 'College', 'Friendship', 'Food', 'Funny', 'Travel', 'Relationships'];

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildInbuiltDeck(count, category) {
  let seen = [];
  try {
    seen = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]');
    if (!Array.isArray(seen)) seen = [];
  } catch {
    seen = [];
  }
  const seenSet = new Set(seen);
  const eligible =
    category && category !== 'All'
      ? NHIE_STATEMENTS.filter((s) => s.category === category)
      : NHIE_STATEMENTS;

  const unseen = eligible.filter((s) => !seenSet.has(s.id));
  let deck;
  if (unseen.length >= count) {
    deck = shuffle(unseen).slice(0, count);
    deck.forEach((s) => seenSet.add(s.id));
    localStorage.setItem(SEEN_KEY, JSON.stringify([...seenSet]));
  } else {
    const first = shuffle(unseen);
    const used = new Set(first.map((s) => s.id));
    const pool = shuffle(NHIE_STATEMENTS.filter((s) => !used.has(s.id)));
    const rest = pool.slice(0, count - first.length);
    deck = [...first, ...rest];
    localStorage.setItem(SEEN_KEY, JSON.stringify(rest.map((s) => s.id)));
  }
  return deck;
}

async function mpPost(path, payload) {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

async function mpGetState(code, playerId) {
  const res = await fetch(`/api/mp/rooms/state?code=${encodeURIComponent(code)}&playerId=${encodeURIComponent(playerId)}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Room error');
  return data.state;
}

export function createMpNhieGame({ onBackToHub }) {
  const stage = document.getElementById('mp-nhie-stage');
  const roomPill = document.getElementById('mp-nhie-room-pill');
  const countPill = document.getElementById('mp-nhie-count-pill');

  let roomCode = null;
  let playerId = null;
  let roomState = null;
  let pollTimer = null;
  let lastKey = '';
  let isMounted = false;

  function saveSession(code, pid) {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ code, playerId: pid }));
  }

  function clearSession() {
    localStorage.removeItem(SESSION_KEY);
  }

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
        const next = await mpGetState(roomCode, playerId);
        applyState(next);
      } catch {
        // Temporary network drop — keep polling so player reconnects automatically
      }
    }, 850);
  }

  function updateTopBar() {
    if (!roomState) {
      roomPill.textContent = '3-10 PLAYERS';
      countPill.textContent = 'Social Game';
      return;
    }
    const total = roomState.mpNhie?.totalRounds || 15;
    roomPill.textContent = `ROOM ${roomState.code} • RD ${roomState.round}/${total}`;
    countPill.textContent = `${roomState.players.length} Players`;
  }

  function applyState(next) {
    roomState = next;
    updateTopBar();

    const key = [
      next.phase,
      next.round,
      next.players.length,
      next.mpNhie?.mode,
      next.mpNhie?.category,
      next.mpNhie?.totalRounds,
      next.mpNhie?.authorId,
      next.mpNhie?.myChoice,
      next.mpNhie?.answeredCount,
    ].join('|');

    if (key === lastKey) return;
    lastKey = key;

    if (next.phase === 'lobby') {
      renderLobby();
    } else if (next.phase === 'write') {
      renderWriteStatement();
    } else if (next.phase === 'play') {
      renderStatementCard();
    } else if (next.phase === 'reveal') {
      renderGroupReveal();
    } else if (next.phase === 'results') {
      renderFinalStats();
    }
  }

  async function tryReconnect() {
    try {
      const saved = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
      if (saved && saved.code && saved.playerId) {
        const state = await mpGetState(saved.code, saved.playerId);
        if (state && state.game === 'mp-nhie' && state.me) {
          roomCode = saved.code;
          playerId = saved.playerId;
          startPolling();
          applyState(state);
          return true;
        }
      }
    } catch {
      clearSession();
    }
    return false;
  }

  function renderCreateJoin() {
    stopPolling();
    roomCode = null;
    playerId = null;
    roomState = null;
    lastKey = '';
    updateTopBar();

    const savedName = localStorage.getItem('cafegames_player_name') || '';

    stage.innerHTML = `
      <div class="gtp-card">
        <span class="gtp-badge">3–10 Players • Own Phones</span>
        <h2 class="gtp-title">Never Have I Ever</h2>
        <p class="gtp-sub">Answer together, reveal together, and see who at the table has the wildest stories!</p>

        <div class="gtp-input-group" style="width:100%; text-align:left;">
          <label for="mp-nhie-nick">Enter Nickname</label>
          <input id="mp-nhie-nick" type="text" maxlength="16" placeholder="e.g. Sam" value="${escapeHtml(savedName === 'Guest' ? '' : savedName)}" />
        </div>

        <button id="mp-nhie-create-btn" class="btn-primary-arcade" type="button" style="width:100%;">Create Room</button>

        <div class="gtp-divider"><span>OR JOIN WITH CODE</span></div>

        <form id="mp-nhie-join-form" class="gtp-guess-row" style="width:100%;">
          <input id="mp-nhie-code-input" type="text" inputmode="numeric" maxlength="4" placeholder="4-digit code" required />
          <button type="submit" class="btn-primary-arcade">Join</button>
        </form>
        <p id="mp-nhie-err" class="gtp-wrong-msg hidden"></p>
      </div>
    `;

    const nickInput = document.getElementById('mp-nhie-nick');
    const errEl = document.getElementById('mp-nhie-err');

    document.getElementById('mp-nhie-create-btn').addEventListener('click', async () => {
      errEl.classList.add('hidden');
      try {
        const res = await mpPost('/api/mp/rooms', {
          name: nickInput.value.trim() || 'Host',
          game: 'mp-nhie',
          mode: 'inbuilt',
          category: 'All',
          totalRounds: 15,
        });
        roomCode = res.code;
        playerId = res.playerId;
        saveSession(roomCode, playerId);
        startPolling();
        applyState(res.state);
      } catch (err) {
        errEl.textContent = err.message;
        errEl.classList.remove('hidden');
      }
    });

    document.getElementById('mp-nhie-join-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      errEl.classList.add('hidden');
      try {
        const rawCode = document.getElementById('mp-nhie-code-input').value.trim().toUpperCase().replace(/^CP/, '');
        const res = await mpPost('/api/mp/rooms/join', {
          code: rawCode,
          name: nickInput.value.trim() || 'Player',
        });
        roomCode = res.code;
        playerId = res.playerId;
        saveSession(roomCode, playerId);
        startPolling();
        applyState(res.state);
      } catch (err) {
        errEl.textContent = err.message;
        errEl.classList.remove('hidden');
      }
    });
  }

  function renderLobby() {
    const isHost = roomState.me?.isHost;
    const canStart = roomState.players.length >= 3;
    const mode = roomState.mpNhie?.mode || 'inbuilt';
    const cat = roomState.mpNhie?.category || 'All';
    const rounds = roomState.mpNhie?.totalRounds || 15;

    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">CafePlay Multiplayer Lobby (${roomState.players.length}/10)</span>
        <div class="room-code-big">${roomState.code}</div>
        <p class="gtp-sub">Waiting for players — share code <strong>${roomState.code}</strong> with friends to join.</p>

        <div class="spy-player-list">
          ${roomState.players
            .map(
              (p) => `
            <div class="spy-player-chip ${p.id === playerId ? 'is-me' : ''}">
              <span>${escapeHtml(p.name)}</span>
              ${p.isHost ? '<span class="spy-host-tag">HOST</span>' : ''}
            </div>
          `
            )
            .join('')}
        </div>

        ${
          isHost
            ? `
            <div class="gtp-input-group" style="width:100%; text-align:left;">
              <label for="mp-nhie-mode">Statement Source</label>
              <select id="mp-nhie-mode">
                <option value="inbuilt" ${mode === 'inbuilt' ? 'selected' : ''}>Inbuilt Statements</option>
                <option value="own" ${mode === 'own' ? 'selected' : ''}>Players Ask Their Own</option>
              </select>
            </div>
            <div class="td-settings-row">
              ${
                mode === 'inbuilt'
                  ? `
                  <div class="gtp-input-group">
                    <label for="mp-nhie-cat">Category</label>
                    <select id="mp-nhie-cat">
                      ${CATEGORIES.map((c) => `<option value="${c}" ${c === cat ? 'selected' : ''}>${c}</option>`).join('')}
                    </select>
                  </div>
                `
                  : ''
              }
              <div class="gtp-input-group">
                <label for="mp-nhie-rounds">Rounds</label>
                <select id="mp-nhie-rounds">
                  <option value="10" ${rounds === 10 ? 'selected' : ''}>10 Rounds</option>
                  <option value="15" ${rounds === 15 ? 'selected' : ''}>15 Rounds</option>
                  <option value="20" ${rounds === 20 ? 'selected' : ''}>20 Rounds</option>
                </select>
              </div>
            </div>
            <button id="mp-nhie-start-btn" class="btn-primary-arcade" type="button" ${canStart ? '' : 'disabled'}>
              ${canStart ? 'Start Game (Host)' : `Need ${3 - roomState.players.length} more player(s)`}
            </button>
          `
            : `<p class="gtp-sub">Mode: <strong>${mode === 'own' ? 'Players Write Own' : `${cat} (${rounds} rounds)`}</strong> • Waiting for Host...</p>`
        }
      </div>
    `;

    if (isHost) {
      const modeSel = document.getElementById('mp-nhie-mode');
      const catSel = document.getElementById('mp-nhie-cat');
      const roundsSel = document.getElementById('mp-nhie-rounds');

      const sync = async () => {
        const res = await mpPost('/api/mp/rooms/action', {
          code: roomCode,
          playerId,
          action: 'mp-nhie-config',
          mode: modeSel.value,
          category: catSel ? catSel.value : cat,
          totalRounds: Number(roundsSel.value),
        });
        applyState(res.state);
      };
      modeSel.addEventListener('change', sync);
      if (catSel) catSel.addEventListener('change', sync);
      roundsSel.addEventListener('change', sync);

      document.getElementById('mp-nhie-start-btn').addEventListener('click', async () => {
        const deck = modeSel.value === 'inbuilt' ? buildInbuiltDeck(Number(roundsSel.value), catSel ? catSel.value : 'All') : [];
        const res = await mpPost('/api/mp/rooms/action', {
          code: roomCode,
          playerId,
          action: 'mp-nhie-start',
          deck,
        });
        applyState(res.state);
      });
    }
  }

  function renderWriteStatement() {
    const author = roomState.players.find((p) => p.id === roomState.mpNhie?.authorId);
    const isMeAuthor = author?.id === playerId;

    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">Round ${roomState.round} • Write Statement</span>
        <h2 class="gtp-title">${isMeAuthor ? 'Your Turn to Ask!' : `${escapeHtml(author?.name || 'Player')} is writing...`}</h2>
        ${
          isMeAuthor
            ? `
            <p class="gtp-sub">Finish the sentence: <strong>"Never have I ever..."</strong></p>
            <form id="mp-nhie-write-form" class="gtp-custom-form">
              <input id="mp-nhie-stmt-input" type="text" maxlength="140" placeholder="e.g. Bunked a lecture to eat at a cafe..." required />
              <button type="submit" class="btn-primary-arcade">Send to Everyone</button>
            </form>
          `
            : `<p class="gtp-sub">Waiting for ${escapeHtml(author?.name || '')} to submit a "Never have I ever..." statement.</p>`
        }
      </div>
    `;

    if (isMeAuthor) {
      document.getElementById('mp-nhie-write-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const text = document.getElementById('mp-nhie-stmt-input').value.trim();
        if (!text) return;
        const res = await mpPost('/api/mp/rooms/action', {
          code: roomCode,
          playerId,
          action: 'mp-nhie-submit-stmt',
          text,
        });
        applyState(res.state);
      });
    }
  }

  function renderStatementCard() {
    const stmt = roomState.mpNhie?.current || {};
    const myChoice = roomState.mpNhie?.myChoice;
    const answered = roomState.mpNhie?.answeredCount || 0;
    const totalP = roomState.players.length;

    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">${escapeHtml(stmt.category || 'Fun')} • ${answered}/${totalP} Answered</span>
        <p class="nhie-prefix">Never have I ever...</p>
        <h2 class="nhie-statement">${escapeHtml(stmt.text || '')}</h2>

        <div class="nhie-btn-row">
          <button class="nhie-btn nhie-have ${myChoice === 'have' ? 'is-picked' : ''}" data-choice="have" type="button" ${myChoice ? 'disabled' : ''}>
            I HAVE
          </button>
          <button class="nhie-btn nhie-never ${myChoice === 'never' ? 'is-picked' : ''}" data-choice="never" type="button" ${myChoice ? 'disabled' : ''}>
            NEVER
          </button>
        </div>

        <p class="nhie-status-note">
          ${myChoice ? `Locked in! Waiting for ${totalP - answered} more player(s)...` : 'Your answer stays private until everyone taps!'}
        </p>
      </div>
    `;

    if (!myChoice) {
      stage.querySelectorAll('.nhie-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const res = await mpPost('/api/mp/rooms/action', {
            code: roomCode,
            playerId,
            action: 'mp-nhie-answer',
            choice: btn.dataset.choice,
          });
          applyState(res.state);
        });
      });
    }
  }

  function renderGroupReveal() {
    const stmt = roomState.mpNhie?.current || {};
    const haveCount = roomState.players.filter((p) => p.mpNhieChoice === 'have').length;
    const neverCount = roomState.players.length - haveCount;
    const isLast = roomState.round >= (roomState.mpNhie?.totalRounds || 15);

    const summaryLine =
      haveCount === roomState.players.length
        ? 'EVERYONE has done this!'
        : haveCount === 0
          ? 'Nobody admitted to this one!'
          : `${haveCount} said I HAVE • ${neverCount} said NEVER`;

    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">Group Answer Reveal</span>
        <p class="nhie-prefix">Never have I ever...</p>
        <h2 class="nhie-statement">${escapeHtml(stmt.text || '')}</h2>
        <div class="gtn-earned-pill">${summaryLine}</div>

        <div class="mp-nhie-reveal-list">
          ${roomState.players
            .map((p) => {
              const isHave = p.mpNhieChoice === 'have';
              return `
                <div class="mp-nhie-reveal-row ${isHave ? 'is-have' : 'is-never'}">
                  <span>${escapeHtml(p.name)}</span>
                  <strong>${isHave ? 'I HAVE' : 'NEVER'}</strong>
                </div>
              `;
            })
            .join('')}
        </div>

        <button id="mp-nhie-next-btn" class="btn-primary-arcade" type="button">
          ${isLast ? 'See Final Group Stats' : 'Next Statement →'}
        </button>
      </div>
    `;

    document.getElementById('mp-nhie-next-btn').addEventListener('click', async () => {
      const res = await mpPost('/api/mp/rooms/action', {
        code: roomCode,
        playerId,
        action: 'mp-nhie-next',
      });
      applyState(res.state);
    });
  }

  function renderFinalStats() {
    clearSession();
    const sorted = [...roomState.players].sort((a, b) => (b.mpNhieHaveCount || 0) - (a.mpNhieHaveCount || 0));
    const wildest = sorted[0];
    const history = roomState.mpNhie?.history || [];
    const topMoment = [...history].sort((a, b) => b.haveCount - a.haveCount)[0];

    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">Final Group Statistics</span>
        <h2 class="gtp-title">Wildest at the Table: ${escapeHtml(wildest?.name || '')}!</h2>
        <p class="gtp-sub">Results saved for Room ${roomState.code}.</p>

        <div class="mp-nhie-reveal-list">
          ${sorted
            .map(
              (p) => `
            <div class="spy-vote-row">
              <span>${escapeHtml(p.name)}</span>
              <strong>${p.mpNhieHaveCount || 0} "I Have"s</strong>
            </div>
          `
            )
            .join('')}
        </div>

        ${
          topMoment
            ? `
            <div class="nhie-moments-box">
              <strong>Top Shared Moment (${topMoment.haveCount}/${roomState.players.length} said I HAVE)</strong>
              <p>"Never have I ever ${escapeHtml(topMoment.text)}"</p>
            </div>
          `
            : ''
        }

        <div class="wyr-result-actions">
          <button id="mp-nhie-again-btn" class="btn-primary-arcade" type="button">New Room</button>
          <button id="mp-nhie-hub-btn" class="btn-wyr-hub" type="button">Back to Hub</button>
        </div>
      </div>
    `;

    document.getElementById('mp-nhie-again-btn').addEventListener('click', renderCreateJoin);
    document.getElementById('mp-nhie-hub-btn').addEventListener('click', onBackToHub);
  }

  return {
    async mount() {
      isMounted = true;
      const reconnected = await tryReconnect();
      if (!reconnected) renderCreateJoin();
    },
    unmount() {
      isMounted = false;
      stopPolling();
    },
  };
}
