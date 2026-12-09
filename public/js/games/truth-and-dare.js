import { TD_CATEGORIES, TD_DIFFICULTIES, TD_PROMPTS } from '../data/td-prompts.js';

const SEEN_TD_KEY = 'cafegames_td_seen_ids';
const WHEEL_COLORS = [
  '#EF4444', '#3B82F6', '#10B981', '#F59E0B', '#8B5CF6',
  '#EC4899', '#06B6D4', '#F97316', '#14B8A6', '#6366F1',
];

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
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

function pickLocalPrompt(type, category, difficulty) {
  let seen = [];
  try {
    seen = JSON.parse(localStorage.getItem(SEEN_TD_KEY) || '[]');
    if (!Array.isArray(seen)) seen = [];
  } catch {
    seen = [];
  }
  const seenSet = new Set(seen);

  let pool = TD_PROMPTS.filter((p) => p.type === type);
  if (category && category !== 'All') {
    const catPool = pool.filter((p) => p.category === category);
    if (catPool.length > 0) pool = catPool;
  }
  if (difficulty) {
    const diffPool = pool.filter((p) => p.difficulty === difficulty);
    if (diffPool.length > 0) pool = diffPool;
  }

  const unseen = pool.filter((p) => !seenSet.has(p.id));
  const finalPool = unseen.length > 0 ? unseen : pool;
  const chosen = finalPool[Math.floor(Math.random() * finalPool.length)];

  if (unseen.length === 0) {
    localStorage.setItem(SEEN_TD_KEY, JSON.stringify([chosen.id]));
  } else {
    seenSet.add(chosen.id);
    localStorage.setItem(SEEN_TD_KEY, JSON.stringify([...seenSet]));
  }
  return chosen;
}

function buildWheelSvg(players) {
  const n = players.length;
  const sliceDeg = 360 / n;
  const cx = 150;
  const cy = 150;
  const r = 140;

  const slices = players
    .map((p, i) => {
      const startDeg = i * sliceDeg - 90;
      const endDeg = (i + 1) * sliceDeg - 90;
      const startRad = (startDeg * Math.PI) / 180;
      const endRad = (endDeg * Math.PI) / 180;
      const x1 = cx + r * Math.cos(startRad);
      const y1 = cy + r * Math.sin(startRad);
      const x2 = cx + r * Math.cos(endRad);
      const y2 = cy + r * Math.sin(endRad);
      const largeArc = sliceDeg > 180 ? 1 : 0;
      const color = WHEEL_COLORS[i % WHEEL_COLORS.length];

      const midDeg = i * sliceDeg + sliceDeg / 2 - 90;
      const midRad = (midDeg * Math.PI) / 180;
      const tx = cx + r * 0.62 * Math.cos(midRad);
      const ty = cy + r * 0.62 * Math.sin(midRad);
      const label = p.name.length > 9 ? `${p.name.slice(0, 8)}…` : p.name;

      return `
        <path d="M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z" fill="${color}" stroke="#ffffff" stroke-width="2.5" />
        <text x="${tx}" y="${ty}" fill="#ffffff" font-size="13" font-weight="700" font-family="sans-serif" text-anchor="middle" dominant-baseline="middle" transform="rotate(${i * sliceDeg + sliceDeg / 2}, ${tx}, ${ty})">${escapeHtml(label)}</text>
      `;
    })
    .join('');

  return `
    <svg class="td-wheel-svg" id="td-wheel-svg" viewBox="0 0 300 300" aria-label="Player spin wheel">
      ${slices}
      <circle cx="${cx}" cy="${cy}" r="20" fill="#ffffff" stroke="#3c2415" stroke-width="4" />
    </svg>
  `;
}

export function createTruthAndDareGame({ onBackToHub }) {
  const stage = document.getElementById('td-stage');
  const roundPill = document.getElementById('td-round-pill');
  const countPill = document.getElementById('td-count-pill');

  let roomCode = null;
  let playerId = null;
  let roomState = null;
  let pollTimer = null;
  let spinTimer = null;
  let lastKey = '';
  let isMounted = false;

  function stopTimers() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
    if (spinTimer) {
      clearTimeout(spinTimer);
      spinTimer = null;
    }
  }

  function startPolling() {
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = setInterval(async () => {
      if (!isMounted || !roomCode || !playerId) return;
      try {
        const next = await mpGetState(roomCode, playerId);
        applyState(next);
      } catch {
        // ignore transient poll errors
      }
    }, 850);
  }

  function updateTopBar() {
    if (!roomState) {
      roundPill.textContent = '3-10 PLAYERS';
      countPill.textContent = 'Party Mode';
      return;
    }
    roundPill.textContent = `ROOM ${roomState.code} • ROUND ${String(roomState.round).padStart(2, '0')}`;
    countPill.textContent = `${roomState.players.length} Players`;
  }

  function applyState(next) {
    roomState = next;
    updateTopBar();

    const key = [
      next.phase,
      next.round,
      next.players.length,
      next.td?.category,
      next.td?.difficulty,
      next.td?.promptMode,
      next.td?.activePlayerId,
      next.td?.choice,
      next.td?.outcome,
    ].join('|');

    if (key === lastKey) return;
    lastKey = key;

    if (next.phase === 'lobby') {
      renderLobby();
    } else if (next.phase === 'spin') {
      renderSpinWheel();
    } else if (next.phase === 'select') {
      renderSelectPhase();
    } else if (next.phase === 'challenge') {
      renderChallengeCard();
    } else if (next.phase === 'done') {
      renderNextPlayer();
    }
  }

  function renderCreateJoin() {
    stopTimers();
    roomCode = null;
    playerId = null;
    roomState = null;
    lastKey = '';
    updateTopBar();

    const savedName = localStorage.getItem('cafegames_player_name') || '';

    stage.innerHTML = `
      <div class="gtp-card">
        <span class="gtp-badge">3–10 Players • Own Phones</span>
        <h2 class="gtp-title">Truth &amp; Dare</h2>
        <p class="gtp-sub">Spin the player wheel to pick whose turn it is, then choose Truth or Dare!</p>

        <div class="gtp-input-group" style="width:100%; text-align:left;">
          <label for="td-nick">Enter Nickname</label>
          <input id="td-nick" type="text" maxlength="16" placeholder="e.g. Maya" value="${escapeHtml(savedName === 'Guest' ? '' : savedName)}" />
        </div>

        <button id="td-create-btn" class="btn-primary-arcade" type="button" style="width:100%;">Create Room</button>

        <div class="gtp-divider"><span>OR JOIN A ROOM</span></div>

        <form id="td-join-form" class="gtp-guess-row" style="width:100%;">
          <input id="td-code-input" type="text" inputmode="numeric" maxlength="4" placeholder="4-digit code" required />
          <button type="submit" class="btn-primary-arcade">Join</button>
        </form>
        <p id="td-lobby-err" class="gtp-wrong-msg hidden"></p>
      </div>
    `;

    const nickInput = document.getElementById('td-nick');
    const errEl = document.getElementById('td-lobby-err');

    document.getElementById('td-create-btn').addEventListener('click', async () => {
      errEl.classList.add('hidden');
      try {
        const res = await mpPost('/api/mp/rooms', {
          name: nickInput.value.trim() || 'Host',
          game: 'truth-and-dare',
          category: 'All',
          difficulty: 'Mild',
          promptMode: 'suggest',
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

    document.getElementById('td-join-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      errEl.classList.add('hidden');
      try {
        const code = document.getElementById('td-code-input').value.trim();
        const res = await mpPost('/api/mp/rooms/join', {
          code,
          name: nickInput.value.trim() || 'Player',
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

  function renderLobby() {
    const isHost = roomState.me?.isHost;
    const canStart = roomState.players.length >= 3;
    const curCat = roomState.td?.category || 'All';
    const curDiff = roomState.td?.difficulty || 'Mild';
    const curMode = roomState.td?.promptMode || 'suggest';

    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">Player Lobby (${roomState.players.length}/10)</span>
        <div class="room-code-big">${roomState.code}</div>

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
              <label for="td-mode-sel">Who Gives Truth / Dare?</label>
              <select id="td-mode-sel">
                <option value="suggest" ${curMode === 'suggest' ? 'selected' : ''}>App Suggests Truth &amp; Dare</option>
                <option value="own" ${curMode === 'own' ? 'selected' : ''}>Players Tell Their Own at the Table</option>
              </select>
            </div>

            ${
              curMode === 'suggest'
                ? `
                <div class="td-settings-row">
                  <div class="gtp-input-group">
                    <label for="td-cat-sel">Category</label>
                    <select id="td-cat-sel">
                      ${TD_CATEGORIES.map((c) => `<option value="${c}" ${c === curCat ? 'selected' : ''}>${c}</option>`).join('')}
                    </select>
                  </div>
                  <div class="gtp-input-group">
                    <label for="td-diff-sel">Difficulty</label>
                    <select id="td-diff-sel">
                      ${TD_DIFFICULTIES.map((d) => `<option value="${d}" ${d === curDiff ? 'selected' : ''}>${d}</option>`).join('')}
                    </select>
                  </div>
                </div>
              `
                : ''
            }
          `
            : `<p class="gtp-sub">Mode: <strong>${curMode === 'own' ? 'Players Tell Their Own' : `${curCat} (${curDiff})`}</strong></p>`
        }

        ${
          isHost
            ? `<button id="td-start-btn" class="btn-primary-arcade" type="button" ${canStart ? '' : 'disabled'}>
                ${canStart ? 'Spin the Wheel!' : `Need ${3 - roomState.players.length} more player(s)`}
               </button>`
            : `<p class="gtp-sub">Waiting for Host to spin the wheel...</p>`
        }
      </div>
    `;

    if (isHost) {
      const modeSel = document.getElementById('td-mode-sel');
      const catSel = document.getElementById('td-cat-sel');
      const diffSel = document.getElementById('td-diff-sel');

      const syncConfig = async () => {
        const res = await mpPost('/api/mp/rooms/action', {
          code: roomCode,
          playerId,
          action: 'td-config',
          promptMode: modeSel.value,
          category: catSel ? catSel.value : curCat,
          difficulty: diffSel ? diffSel.value : curDiff,
        });
        applyState(res.state);
      };

      modeSel.addEventListener('change', syncConfig);
      if (catSel) catSel.addEventListener('change', syncConfig);
      if (diffSel) diffSel.addEventListener('change', syncConfig);

      document.getElementById('td-start-btn').addEventListener('click', async () => {
        const res = await mpPost('/api/mp/rooms/action', {
          code: roomCode,
          playerId,
          action: 'td-start',
        });
        applyState(res.state);
      });
    }
  }

  function renderSpinWheel() {
    if (spinTimer) clearTimeout(spinTimer);
    const activePlayer = roomState.players.find((p) => p.id === roomState.td?.activePlayerId);
    const targetDeg = roomState.td?.spinTargetDeg || 1800;

    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">Spinning the Wheel...</span>
        <h2 id="td-spin-heading" class="gtp-title">Who is next?</h2>

        <div class="td-wheel-wrap">
          <div class="td-wheel-pointer" aria-hidden="true">▼</div>
          ${buildWheelSvg(roomState.players)}
        </div>

        <p id="td-spin-sub" class="gtp-sub">Good luck!</p>
      </div>
    `;

    const wheelEl = document.getElementById('td-wheel-svg');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (wheelEl) {
          wheelEl.style.transform = `rotate(${targetDeg}deg)`;
        }
      });
    });

    spinTimer = setTimeout(async () => {
      const h = document.getElementById('td-spin-heading');
      const s = document.getElementById('td-spin-sub');
      if (h) h.textContent = `${activePlayer?.name || 'Player'} is up!`;
      if (s) s.textContent = 'Loading Truth or Dare choice...';

      if (roomState.me?.isHost || activePlayer?.id === playerId) {
        setTimeout(async () => {
          if (!isMounted || roomState?.phase !== 'spin') return;
          const res = await mpPost('/api/mp/rooms/action', {
            code: roomCode,
            playerId,
            action: 'td-spin-done',
          });
          applyState(res.state);
        }, 900);
      }
    }, 3100);
  }

  function renderSelectPhase() {
    const activePlayer = roomState.players.find((p) => p.id === roomState.td?.activePlayerId);
    const isMyTurn = activePlayer?.id === playerId;

    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">Selected Player</span>
        <div class="td-spotlight-name">${escapeHtml(activePlayer?.name || 'Player')}</div>
        <p class="gtp-sub">
          ${isMyTurn ? "It's YOUR turn! Choose Truth or Dare:" : `Waiting for ${escapeHtml(activePlayer?.name || '')} to choose Truth or Dare...`}
        </p>

        ${
          isMyTurn
            ? `
            <div class="td-choice-row">
              <button id="td-pick-truth" class="td-choice-btn td-truth" type="button">TRUTH</button>
              <button id="td-pick-dare" class="td-choice-btn td-dare" type="button">DARE</button>
            </div>
          `
            : ''
        }
      </div>
    `;

    if (isMyTurn) {
      const chooseType = async (type) => {
        const prompt = pickLocalPrompt(type, roomState.td?.category, roomState.td?.difficulty);
        const res = await mpPost('/api/mp/rooms/action', {
          code: roomCode,
          playerId,
          action: 'td-choose',
          type,
          prompt,
        });
        applyState(res.state);
      };
      document.getElementById('td-pick-truth').addEventListener('click', () => chooseType('truth'));
      document.getElementById('td-pick-dare').addEventListener('click', () => chooseType('dare'));
    }
  }

  function renderChallengeCard() {
    const activePlayer = roomState.players.find((p) => p.id === roomState.td?.activePlayerId);
    const isMyTurn = activePlayer?.id === playerId;
    const prompt = roomState.td?.prompt || {};
    const isDare = prompt.type === 'dare';

    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <div class="td-card-badges">
          <span class="td-type-pill ${isDare ? 'is-dare' : 'is-truth'}">${isDare ? 'DARE' : 'TRUTH'}</span>
          <span class="gtp-badge">${escapeHtml(prompt.category || 'Fun')} • ${escapeHtml(prompt.difficulty || 'Mild')}</span>
        </div>

        <p class="td-for-player">For <strong>${escapeHtml(activePlayer?.name || '')}</strong></p>
        <h2 class="td-prompt-text">${escapeHtml(prompt.text || '')}</h2>

        ${
          isMyTurn
            ? `
            <div class="td-outcome-row">
              <button id="td-complete-btn" class="btn-primary-arcade" type="button">Completed!</button>
              <button id="td-skip-btn" class="btn-wyr-hub" type="button">Skip</button>
            </div>
          `
            : `<p class="gtp-sub">Waiting for ${escapeHtml(activePlayer?.name || '')} to complete or skip...</p>`
        }
      </div>
    `;

    if (isMyTurn) {
      document.getElementById('td-complete-btn').addEventListener('click', async () => {
        const res = await mpPost('/api/mp/rooms/action', {
          code: roomCode,
          playerId,
          action: 'td-outcome',
          outcome: 'completed',
        });
        applyState(res.state);
      });
      document.getElementById('td-skip-btn').addEventListener('click', async () => {
        const res = await mpPost('/api/mp/rooms/action', {
          code: roomCode,
          playerId,
          action: 'td-outcome',
          outcome: 'skip',
        });
        applyState(res.state);
      });
    }
  }

  function renderNextPlayer() {
    const activePlayer = roomState.players.find((p) => p.id === roomState.td?.activePlayerId);
    const wasSkipped = roomState.td?.outcome === 'skipped';

    stage.innerHTML = `
      <div class="gtp-card">
        <span class="gtp-badge">Round ${roomState.round} Complete</span>
        <h2 class="gtp-title">${escapeHtml(activePlayer?.name || 'Player')} ${wasSkipped ? 'Skipped!' : 'Nailed It!'}</h2>
        <p class="gtp-sub">Ready to spin the wheel for the next player?</p>

        <div class="wyr-result-actions">
          <button id="td-next-btn" class="btn-primary-arcade" type="button">Spin Next Player →</button>
          <button id="td-hub-btn" class="btn-wyr-hub" type="button">Leave Room</button>
        </div>
      </div>
    `;

    document.getElementById('td-next-btn').addEventListener('click', async () => {
      const res = await mpPost('/api/mp/rooms/action', {
        code: roomCode,
        playerId,
        action: 'td-next',
      });
      applyState(res.state);
    });
    document.getElementById('td-hub-btn').addEventListener('click', onBackToHub);
  }

  return {
    mount() {
      isMounted = true;
      renderCreateJoin();
    },
    unmount() {
      isMounted = false;
      stopTimers();
    },
  };
}
