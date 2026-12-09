import { submitScore } from '../components/leaderboard.js';

const BEST_STORAGE_KEY = 'cafegames_rt_best_ms';

export function getTier(ms) {
  if (ms < 180) return { name: 'Challenger', color: '#fbbf24', accent: '#38bdf8' };
  if (ms < 220) return { name: 'Grandmaster', color: '#f43f5e', accent: '#fda4af' };
  if (ms < 260) return { name: 'Diamond', color: '#38bdf8', accent: '#bae6fd' };
  if (ms < 300) return { name: 'Platinum', color: '#2dd4bf', accent: '#99f6e4' };
  if (ms < 360) return { name: 'Gold', color: '#facc15', accent: '#fef08a' };
  if (ms < 450) return { name: 'Silver', color: '#cbd5e1', accent: '#f1f5f9' };
  return { name: 'Bronze', color: '#d97706', accent: '#fde68a' };
}

function tierEmblemSvg(tier) {
  return `
    <svg class="tier-emblem" viewBox="0 0 100 100" aria-hidden="true">
      <polygon points="50,6 88,26 78,74 50,94 22,74 12,26" fill="${tier.color}" stroke="#ffffff" stroke-width="4" />
      <polygon points="50,18 76,32 68,68 50,82 32,68 24,32" fill="${tier.accent}" opacity="0.45" />
      <path d="M50 28 L57 44 L74 46 L61 57 L65 74 L50 65 L35 74 L39 57 L26 46 L43 44 Z" fill="#ffffff" />
    </svg>
  `;
}

export function getPersonalBest() {
  const raw = localStorage.getItem(BEST_STORAGE_KEY);
  const val = Number(raw);
  return Number.isFinite(val) && val > 0 ? val : null;
}

function savePersonalBest(ms) {
  localStorage.setItem(BEST_STORAGE_KEY, String(ms));
}

export function createReactionTimeGame({ getPlayerName, onBestUpdated, onOpenLeaderboard }) {
  const arena = document.getElementById('rt-arena');
  const content = document.getElementById('rt-content');
  const roundBadge = document.getElementById('rt-round-badge');
  const bestBadge = document.getElementById('rt-best-badge');
  const roundOptBtns = Array.from(document.querySelectorAll('.round-opt'));

  let totalRounds = 5;
  let currentRound = 0;
  let times = [];
  let state = 'intro'; // intro | waiting | go | false-start | round-result | summary
  let greenStartPerf = 0;
  let waitTimerId = null;
  let isActiveView = false;

  function clearWaitTimer() {
    if (waitTimerId !== null) {
      clearTimeout(waitTimerId);
      waitTimerId = null;
    }
  }

  function updateBadges() {
    const best = getPersonalBest();
    bestBadge.textContent = best ? `Best: ${best} ms` : 'Best: --';

    if (state === 'waiting' || state === 'go' || state === 'round-result' || state === 'false-start') {
      roundBadge.classList.remove('hidden');
      roundBadge.textContent = `${currentRound}/${totalRounds}`;
    } else {
      roundBadge.classList.add('hidden');
    }
  }

  function setArenaState(nextState) {
    state = nextState;
    arena.className = `rt-arena state-${nextState}`;
    updateBadges();
  }

  function buildComparisonText(ms, prevBest) {
    if (prevBest === null) {
      return { text: 'First Personal Best!', isBest: true };
    }
    if (ms < prevBest) {
      return { text: `New Personal Best! (${prevBest - ms} ms faster)`, isBest: true };
    }
    if (ms === prevBest) {
      return { text: 'Tied your Personal Best!', isBest: true };
    }
    return { text: `+${ms - prevBest} ms slower than best (${prevBest} ms)`, isBest: false };
  }

  function renderIntro() {
    clearWaitTimer();
    currentRound = 0;
    times = [];
    setArenaState('intro');

    content.innerHTML = `
      <h2 class="rt-logo-title">REACTION<br />TIME TEST</h2>
      <p class="rt-instruction">When the red box turns green, tap as quickly as you can.</p>
      <button id="rt-start-btn" class="btn-primary-arcade" type="button">START</button>
    `;

    document.getElementById('rt-start-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      startNextRound();
    });
  }

  function startNextRound() {
    clearWaitTimer();
    if (currentRound >= totalRounds) {
      renderSummary();
      return;
    }
    currentRound += 1;
    setArenaState('waiting');

    content.innerHTML = `
      <p class="rt-big-prompt">Wait for green...</p>
      <p class="rt-instruction">Don't tap before it turns green!</p>
    `;

    const delayMs = 1500 + Math.random() * 2800; // 1.5s to 4.3s
    waitTimerId = setTimeout(() => {
      waitTimerId = null;
      if (!isActiveView || state !== 'waiting') return;
      greenStartPerf = performance.now();
      setArenaState('go');
      content.innerHTML = `
        <p class="rt-big-prompt">Tap Now! <span>✅</span></p>
      `;
    }, delayMs);
  }

  function handleFalseStart() {
    clearWaitTimer();
    setArenaState('false-start');
    // Retry the same round number
    currentRound = Math.max(0, currentRound - 1);

    content.innerHTML = `
      <p class="rt-big-prompt">False Start! ⚠️</p>
      <p class="rt-instruction">You tapped before the screen turned green.</p>
      <button id="rt-retry-round-btn" class="btn-primary-arcade" type="button">Try Again</button>
    `;

    document.getElementById('rt-retry-round-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      startNextRound();
    });
  }

  function handleValidTap(reactionMs) {
    const prevBest = getPersonalBest();
    const isNewBest = prevBest === null || reactionMs < prevBest;
    if (isNewBest) {
      savePersonalBest(reactionMs);
      onBestUpdated(reactionMs);
    }

    times.push(reactionMs);
    const cmp = buildComparisonText(reactionMs, prevBest);

    if (totalRounds === 1) {
      renderSummary(cmp);
      return;
    }

    setArenaState('round-result');
    const isLast = currentRound >= totalRounds;

    content.innerHTML = `
      <p class="rt-ms-huge">${reactionMs} ms</p>
      <div class="rt-compare-pill ${cmp.isBest ? 'is-best' : ''}">${cmp.text}</div>
      <p class="rt-instruction">${isLast ? 'Tap anywhere to see your Tier!' : `Tap anywhere for Round ${currentRound + 1}/${totalRounds}`}</p>
    `;
  }

  async function renderSummary(singleTapCmp = null) {
    clearWaitTimer();
    setArenaState('summary');

    const quickMs = Math.min(...times);
    const slowMs = Math.max(...times);
    const avgMs = Math.round(times.reduce((a, b) => a + b, 0) / times.length);
    const tier = getTier(avgMs);
    const mode = totalRounds === 1 ? '1-round' : '5-round';

    const best = getPersonalBest();
    const compareHtml = singleTapCmp
      ? `<div class="rt-compare-pill ${singleTapCmp.isBest ? 'is-best' : ''}">${singleTapCmp.text}</div>`
      : `<div class="rt-compare-pill ${avgMs <= best ? 'is-best' : ''}">Personal Best: ${best} ms</div>`;

    content.innerHTML = `
      ${tierEmblemSvg(tier)}
      <h2 class="tier-name">${tier.name}</h2>
      ${compareHtml}
      <div class="stats-card">
        <div class="stat-row"><span>Quick:</span><span>${quickMs} ms</span></div>
        <div class="stat-row"><span>Slow:</span><span>${slowMs} ms</span></div>
        <div class="stat-row"><span>Avg:</span><span>${avgMs} ms</span></div>
      </div>
      <div id="rt-rank-toast" class="rank-toast">Saving to Cafe Leaderboard...</div>
      <div class="summary-actions">
        <button id="rt-retry-btn" class="btn-primary-arcade" type="button">RETRY</button>
        <button id="rt-lb-btn" class="btn-secondary-glass" type="button">🏆 Leaderboard</button>
      </div>
    `;

    document.getElementById('rt-retry-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      currentRound = 0;
      times = [];
      startNextRound();
    });

    document.getElementById('rt-lb-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      onOpenLeaderboard();
    });

    const result = await submitScore({
      name: getPlayerName(),
      scoreMs: avgMs,
      quickMs,
      slowMs,
      mode,
    });

    const toastEl = document.getElementById('rt-rank-toast');
    if (toastEl) {
      if (result && result.rank) {
        toastEl.textContent = `🏆 Ranked #${result.rank} in the Cafe!`;
      } else {
        toastEl.textContent = 'Score saved locally (offline mode)';
      }
    }
  }

  function handleArenaPointerDown(e) {
    if (!isActiveView) return;
    // Ignore clicks on buttons inside intro/summary
    if (e.target.closest('button')) return;

    if (state === 'waiting') {
      handleFalseStart();
    } else if (state === 'go') {
      const reactionMs = Math.max(1, Math.round(performance.now() - greenStartPerf));
      handleValidTap(reactionMs);
    } else if (state === 'round-result') {
      startNextRound();
    } else if (state === 'false-start') {
      startNextRound();
    }
  }

  arena.addEventListener('pointerdown', handleArenaPointerDown);

  window.addEventListener('keydown', (e) => {
    if (!isActiveView) return;
    if (e.code === 'Space' || e.code === 'Enter') {
      if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
      e.preventDefault();
      if (state === 'intro') {
        startNextRound();
      } else if (state === 'waiting') {
        handleFalseStart();
      } else if (state === 'go') {
        const reactionMs = Math.max(1, Math.round(performance.now() - greenStartPerf));
        handleValidTap(reactionMs);
      } else if (state === 'round-result' || state === 'false-start') {
        startNextRound();
      }
    }
  });

  roundOptBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      roundOptBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      totalRounds = Number(btn.dataset.rounds) === 1 ? 1 : 5;
      renderIntro();
    });
  });

  return {
    mount() {
      isActiveView = true;
      renderIntro();
    },
    unmount() {
      isActiveView = false;
      clearWaitTimer();
    },
  };
}
