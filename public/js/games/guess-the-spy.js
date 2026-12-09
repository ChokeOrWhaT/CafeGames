import { SPY_CATEGORIES } from '../data/spy-locations.js';

const SPY_CAT_NAMES = Object.keys(SPY_CATEGORIES);
const SPY_CAT_SINGULAR = {
  Locations: 'Location',
  Professions: 'Profession',
  Food: 'Food',
  Animals: 'Animal',
};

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

export function createGuessTheSpyGame({ onBackToHub }) {
  const stage = document.getElementById('spy-stage');
  const roomPill = document.getElementById('spy-room-pill');
  const countPill = document.getElementById('spy-count-pill');

  let roomCode = null;
  let playerId = null;
  let roomState = null;
  let roleRevealed = false;
  let selectedCategory = 'Locations';
  let pollTimer = null;
  let discussTimer = null;
  let lastKey = '';
  let isMounted = false;

  function stopPolling() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
    if (discussTimer) {
      clearInterval(discussTimer);
      discussTimer = null;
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
        // ignore transient poll errors
      }
    }, 900);
  }

  function updateTopBar() {
    if (!roomState) {
      roomPill.textContent = '3-10 PLAYERS';
      countPill.textContent = 'Party Mode';
      return;
    }
    roomPill.textContent = `ROOM ${roomState.code} • RD ${roomState.round}`;
    countPill.textContent = `${roomState.players.length} Players`;
  }

  function applyState(next) {
    const prevPhase = roomState?.phase;
    roomState = next;
    if (next.phase === 'reveal' && prevPhase !== 'reveal') {
      roleRevealed = false;
    }
    updateTopBar();

    const votedCount = next.players.filter((p) => p.hasVoted).length;
    const readyCount = next.players.filter((p) => p.ready).length;
    const key = [
      next.phase,
      next.round,
      next.players.length,
      next.turnIndex,
      readyCount,
      votedCount,
      next.me?.ready,
      next.me?.hasVoted,
      roleRevealed,
    ].join('|');

    if (key === lastKey) return;
    lastKey = key;

    if (next.phase === 'lobby') {
      renderPlayerLobby();
    } else if (next.phase === 'reveal') {
      renderRoleReveal();
    } else if (next.phase === 'questions') {
      renderQuestionRound();
    } else if (next.phase === 'voting') {
      renderVotingScreen();
    } else if (next.phase === 'results') {
      renderResults();
    }
  }

  // Screen 1 & 2: Create / Join Room + Enter Nickname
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
        <h2 class="gtp-title">Guess the Spy</h2>
        <p class="gtp-sub">Everyone gets the same secret word except ONE Spy. Ask clever questions and catch the Spy!</p>

        <div class="gtp-input-group" style="width:100%; text-align:left;">
          <label for="spy-nick">Enter Nickname</label>
          <input id="spy-nick" type="text" maxlength="16" placeholder="e.g. Leo" value="${escapeHtml(savedName === 'Guest' ? '' : savedName)}" />
        </div>

        <div class="gtp-input-group" style="width:100%; text-align:left;">
          <label>Choose Category</label>
          <div class="gtp-cat-chips" id="spy-cat-chips">
            ${SPY_CAT_NAMES.map(
              (cat) => `
              <button type="button" class="gtp-cat-chip ${cat === selectedCategory ? 'selected' : ''}" data-cat="${cat}">
                ${cat}
              </button>
            `
            ).join('')}
          </div>
        </div>

        <button id="spy-create-btn" class="btn-primary-arcade" type="button" style="width:100%;">Create Room</button>

        <div class="gtp-divider"><span>OR JOIN A ROOM</span></div>

        <form id="spy-join-form" class="gtp-guess-row" style="width:100%;">
          <input id="spy-code-input" type="text" inputmode="numeric" maxlength="4" placeholder="4-digit code" required />
          <button type="submit" class="btn-primary-arcade">Join</button>
        </form>
        <p id="spy-lobby-err" class="gtp-wrong-msg hidden"></p>
      </div>
    `;

    const nickInput = document.getElementById('spy-nick');
    const errEl = document.getElementById('spy-lobby-err');

    stage.querySelectorAll('#spy-cat-chips .gtp-cat-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        selectedCategory = chip.dataset.cat;
        stage.querySelectorAll('#spy-cat-chips .gtp-cat-chip').forEach((c) => {
          c.classList.toggle('selected', c === chip);
        });
      });
    });

    document.getElementById('spy-create-btn').addEventListener('click', async () => {
      errEl.classList.add('hidden');
      try {
        const res = await mpPost('/api/mp/rooms', {
          name: nickInput.value.trim() || 'Host',
          game: 'guess-the-spy',
          category: selectedCategory,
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

    document.getElementById('spy-join-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      errEl.classList.add('hidden');
      try {
        const code = document.getElementById('spy-code-input').value.trim();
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

  // Screen 3: Player Lobby
  function renderPlayerLobby() {
    const canStart = roomState.players.length >= 3;
    const isHost = roomState.me?.isHost;

    const cat = roomState.spyCategory || 'Locations';
    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">Player Lobby (${roomState.players.length}/10) • ${escapeHtml(cat)}</span>
        <div class="room-code-big">${roomState.code}</div>
        <p class="gtp-sub">Share this code with 3–10 friends at your table!</p>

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
            ? `<button id="spy-start-btn" class="btn-primary-arcade" type="button" ${canStart ? '' : 'disabled'}>
                ${canStart ? 'Start Game' : `Need ${3 - roomState.players.length} more player(s)`}
               </button>`
            : `<p class="gtp-sub">Waiting for the Host to start the game...</p>`
        }
        <p id="spy-start-err" class="gtp-wrong-msg hidden"></p>
      </div>
    `;

    const startBtn = document.getElementById('spy-start-btn');
    if (startBtn) {
      startBtn.addEventListener('click', async () => {
        try {
          const res = await mpPost('/api/mp/rooms/action', {
            code: roomCode,
            playerId,
            action: 'start-game',
          });
          applyState(res.state);
        } catch (err) {
          const errEl = document.getElementById('spy-start-err');
          errEl.textContent = err.message;
          errEl.classList.remove('hidden');
        }
      });
    }
  }

  // Screen 4: Secret Role Reveal
  function renderRoleReveal() {
    const me = roomState.me;
    const readyCount = roomState.players.filter((p) => p.ready).length;
    const cat = roomState.spyCategory || 'Locations';
    const singular = SPY_CAT_SINGULAR[cat] || 'Word';

    const cardContent = roleRevealed
      ? me.isSpy
        ? `
          <div class="spy-role-box is-spy">
            <span class="spy-role-tag">SECRET ROLE • ${escapeHtml(cat.toUpperCase())}</span>
            <h3>YOU ARE THE SPY!</h3>
            <p>You don't know the secret ${escapeHtml(singular.toLowerCase())}. Listen carefully, blend in, and figure it out!</p>
          </div>
        `
        : `
          <div class="spy-role-box is-local">
            <span class="spy-role-tag">SECRET ${escapeHtml(singular.toUpperCase())}</span>
            <h3>${escapeHtml(roomState.location)}</h3>
            <p>You are a normal player. Ask questions to spot who doesn't know this ${escapeHtml(singular.toLowerCase())}!</p>
          </div>
        `
      : `
        <div class="spy-role-box is-hidden">
          <span class="spy-role-tag">PRIVATE CARD</span>
          <h3>Tap Below to Reveal</h3>
          <p>Make sure nobody is looking at your screen!</p>
        </div>
      `;

    stage.innerHTML = `
      <div class="gtp-card">
        <span class="gtp-badge">Round ${roomState.round} • Secret Role</span>
        ${cardContent}

        <button id="spy-toggle-role-btn" class="btn-ghost-sm" type="button">
          ${roleRevealed ? 'Hide My Role' : 'Reveal My Role'}
        </button>

        ${
          me.ready
            ? `<p class="gtp-sub">Ready! Waiting for others (${readyCount}/${roomState.players.length})...</p>`
            : `<button id="spy-ready-q-btn" class="btn-primary-arcade" type="button">Ready for Questions</button>`
        }

        ${
          me.isHost && !roomState.players.every((p) => p.ready)
            ? `<button id="spy-force-q-btn" class="gtp-giveup-link" type="button">Host: Start Questions Now</button>`
            : ''
        }
      </div>
    `;

    document.getElementById('spy-toggle-role-btn').addEventListener('click', () => {
      roleRevealed = !roleRevealed;
      lastKey = '';
      applyState(roomState);
    });

    const readyBtn = document.getElementById('spy-ready-q-btn');
    if (readyBtn) {
      readyBtn.addEventListener('click', async () => {
        const res = await mpPost('/api/mp/rooms/action', {
          code: roomCode,
          playerId,
          action: 'ready-questions',
        });
        applyState(res.state);
      });
    }

    const forceBtn = document.getElementById('spy-force-q-btn');
    if (forceBtn) {
      forceBtn.addEventListener('click', async () => {
        const res = await mpPost('/api/mp/rooms/action', {
          code: roomCode,
          playerId,
          action: 'force-questions',
        });
        applyState(res.state);
      });
    }
  }

  // Screen 5: Discussion Round (no timer — groups discuss at their own pace)
  function renderQuestionRound() {
    if (discussTimer) {
      clearInterval(discussTimer);
      discussTimer = null;
    }

    const me = roomState.me;

    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">Discussion Time</span>
        <h2 class="gtp-title">Talk &amp; Find the Spy!</h2>
        <p class="gtp-sub">Ask each other questions out loud at the table. Take your time—when you're ready, start the vote!</p>

        <div class="spy-reminder-pill">
          ${me.isSpy ? `Your Role: SPY (${escapeHtml(roomState.spyCategory || 'Locations')}) — Blend in!` : `Secret ${escapeHtml(SPY_CAT_SINGULAR[roomState.spyCategory] || 'Word')}: ${escapeHtml(roomState.location)}`}
        </div>

        <button id="spy-go-vote-btn" class="btn-primary-arcade" type="button">Start Voting</button>
      </div>
    `;

    document.getElementById('spy-go-vote-btn').addEventListener('click', async () => {
      const res = await mpPost('/api/mp/rooms/action', { code: roomCode, playerId, action: 'start-vote' });
      applyState(res.state);
    });
  }

  // Screen 6: Voting Screen
  function renderVotingScreen() {
    const me = roomState.me;
    const votedCount = roomState.players.filter((p) => p.hasVoted).length;

    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">Voting Screen (${votedCount}/${roomState.players.length})</span>
        <h2 class="gtp-title">Who is the Spy?</h2>
        <p class="gtp-sub">
          ${me.hasVoted ? 'Vote cast! Waiting for everyone else to vote...' : 'Tap the player you suspect is the Spy.'}
        </p>

        <div class="spy-vote-grid">
          ${roomState.players
            .map((p) => {
              const isMyVote = me.voteFor === p.id;
              return `
                <button class="spy-vote-btn ${isMyVote ? 'is-voted' : ''}" data-id="${p.id}" type="button" ${me.hasVoted || p.id === playerId ? 'disabled' : ''}>
                  <strong>${escapeHtml(p.name)}${p.id === playerId ? ' (You)' : ''}</strong>
                  <span>${isMyVote ? 'Your Vote' : p.id === playerId ? 'Cannot self-vote' : 'Tap to Vote'}</span>
                </button>
              `;
            })
            .join('')}
        </div>
      </div>
    `;

    if (!me.hasVoted) {
      stage.querySelectorAll('.spy-vote-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const res = await mpPost('/api/mp/rooms/action', {
            code: roomCode,
            playerId,
            action: 'cast-vote',
            targetId: btn.dataset.id,
          });
          applyState(res.state);
        });
      });
    }
  }

  // Screen 7: Results & Winner
  function renderResults() {
    const spyPlayer = roomState.players.find((p) => p.id === roomState.spyId);
    const playersWin = roomState.winner === 'players';

    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">${playersWin ? 'Normal Players Win!' : 'The Spy Wins!'}</span>
        <h2 class="gtp-title">${escapeHtml(roomState.winReason)}</h2>

        <div class="spy-reveal-summary">
          <div><span>The Spy was:</span> <strong>${escapeHtml(spyPlayer?.name || 'Unknown')}</strong></div>
          <div><span>Secret ${escapeHtml(SPY_CAT_SINGULAR[roomState.spyCategory] || 'Word')}:</span> <strong>${escapeHtml(roomState.location || '')}</strong></div>
        </div>

        <div class="spy-vote-results">
          ${roomState.players
            .map(
              (p) => `
            <div class="spy-vote-row ${p.id === roomState.spyId ? 'is-spy-row' : ''}">
              <span>${escapeHtml(p.name)} ${p.id === roomState.spyId ? '(SPY)' : ''}</span>
              <strong>${p.votes || 0} vote(s)</strong>
            </div>
          `
            )
            .join('')}
        </div>

        <div class="wyr-result-actions">
          <button id="spy-again-btn" class="btn-primary-arcade" type="button">Play Again</button>
          <button id="spy-hub-btn" class="btn-wyr-hub" type="button">Leave Room</button>
        </div>
      </div>
    `;

    document.getElementById('spy-again-btn').addEventListener('click', async () => {
      const res = await mpPost('/api/mp/rooms/action', {
        code: roomCode,
        playerId,
        action: 'play-again',
      });
      applyState(res.state);
    });

    document.getElementById('spy-hub-btn').addEventListener('click', onBackToHub);
  }

  return {
    mount() {
      isMounted = true;
      renderCreateJoin();
    },
    unmount() {
      isMounted = false;
      stopPolling();
    },
  };
}
