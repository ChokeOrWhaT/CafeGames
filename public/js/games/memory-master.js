const BEST_SEQ_KEY = 'cafegames_memory_best_seq';
const BEST_SCORE_KEY = 'cafegames_memory_best_score';

const TILES = [
  { id: 'red', label: 'RED', freq: 329.63 },     // E4
  { id: 'green', label: 'GREEN', freq: 440.0 },  // A4
  { id: 'yellow', label: 'YELLOW', freq: 554.37 }, // C#5
  { id: 'blue', label: 'BLUE', freq: 659.25 },   // E5
];

function getBestSeq() {
  const n = Number(localStorage.getItem(BEST_SEQ_KEY));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function getBestScore() {
  const n = Number(localStorage.getItem(BEST_SCORE_KEY));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function saveBests(seqLen, score) {
  if (seqLen > getBestSeq()) {
    localStorage.setItem(BEST_SEQ_KEY, String(seqLen));
  }
  if (score > getBestScore()) {
    localStorage.setItem(BEST_SCORE_KEY, String(score));
  }
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function createMemoryMasterGame({ onBackToHub, onBestUpdated }) {
  const stage = document.getElementById('memory-stage');
  const roundPill = document.getElementById('memory-round-pill');
  const scorePill = document.getElementById('memory-score-pill');

  let audioCtx = null;
  let sequence = [];
  let playerIndex = 0;
  let round = 0;
  let score = 0;
  let phase = 'idle'; // idle | watching | input | gameover
  let timers = [];
  let isMounted = false;

  function ensureAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  }

  function playTone(freq, durationSec = 0.24, type = 'sine', gainVal = 0.22) {
    ensureAudio();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  function playErrorSound() {
    playTone(150, 0.35, 'sawtooth', 0.18);
  }

  function playRoundSuccessSound() {
    setTimeout(() => playTone(523.25, 0.12, 'triangle', 0.16), 40);
    setTimeout(() => playTone(659.25, 0.16, 'triangle', 0.16), 140);
  }

  function clearAllTimers() {
    timers.forEach((id) => clearTimeout(id));
    timers = [];
  }

  function schedule(fn, ms) {
    const id = setTimeout(fn, ms);
    timers.push(id);
    return id;
  }

  function updateHeader() {
    roundPill.textContent = `ROUND ${pad2(Math.max(1, round))}`;
    scorePill.textContent = `Score: ${score}`;
  }

  function flashTile(colorId, durationMs = 380) {
    const tileEl = stage.querySelector(`.mem-tile[data-color="${colorId}"]`);
    const tileCfg = TILES.find((t) => t.id === colorId);
    if (!tileEl || !tileCfg) return;

    tileEl.classList.add('is-active');
    playTone(tileCfg.freq, durationMs / 1000);

    schedule(() => {
      tileEl.classList.remove('is-active');
    }, durationMs);
  }

  function renderBoard() {
    const bestSeq = getBestSeq();
    stage.innerHTML = `
      <div class="mem-status-block">
        <h2 id="mem-status-title" class="mem-status-title">Ready to Test Your Memory?</h2>
        <p id="mem-status-sub" class="mem-status-sub">Watch the colour sequence and repeat it in order.</p>
      </div>

      <div class="mem-grid" role="group" aria-label="Memory colour tiles">
        ${TILES.map(
          (t) => `
          <button class="mem-tile mem-${t.id}" data-color="${t.id}" type="button" disabled>
            <span class="mem-tile-label">${t.label}</span>
          </button>
        `
        ).join('')}
      </div>

      <div class="mem-footer-bar">
        <div class="mem-best-chip">Longest Sequence: <strong id="mem-best-seq">${bestSeq}</strong></div>
        <button id="mem-start-btn" class="btn-primary-arcade" type="button">START</button>
      </div>
    `;

    stage.querySelectorAll('.mem-tile').forEach((btn) => {
      btn.addEventListener('pointerdown', () => handleTileTap(btn.dataset.color));
    });

    document.getElementById('mem-start-btn').addEventListener('click', startGame);
  }

  function setTilesEnabled(enabled) {
    stage.querySelectorAll('.mem-tile').forEach((btn) => {
      btn.disabled = !enabled;
    });
  }

  function setPrompt(title, sub) {
    const t = document.getElementById('mem-status-title');
    const s = document.getElementById('mem-status-sub');
    if (t) t.textContent = title;
    if (s) s.textContent = sub;
  }

  function startGame() {
    ensureAudio();
    clearAllTimers();
    sequence = [];
    round = 0;
    score = 0;
    const startBtn = document.getElementById('mem-start-btn');
    if (startBtn) startBtn.classList.add('hidden');
    nextRound();
  }

  function nextRound() {
    if (!isMounted) return;
    round += 1;
    playerIndex = 0;
    phase = 'watching';
    setTilesEnabled(false);
    updateHeader();

    const randomTile = TILES[Math.floor(Math.random() * TILES.length)];
    sequence.push(randomTile.id);

    setPrompt('Remember the pattern!', 'Watch carefully and repeat');

    // Speed scales gently as sequences get longer
    const flashDuration = Math.max(240, 420 - round * 12);
    const stepGap = Math.max(380, 620 - round * 15);

    sequence.forEach((colorId, idx) => {
      schedule(() => {
        if (!isMounted || phase !== 'watching') return;
        flashTile(colorId, flashDuration);
      }, 450 + idx * stepGap);
    });

    const totalPlaybackMs = 450 + sequence.length * stepGap + 120;
    schedule(() => {
      if (!isMounted || phase !== 'watching') return;
      phase = 'input';
      setTilesEnabled(true);
      setPrompt('Your turn!', 'Repeat the colour sequence');
    }, totalPlaybackMs);
  }

  function handleTileTap(colorId) {
    if (phase !== 'input') return;

    const expected = sequence[playerIndex];
    if (colorId === expected) {
      flashTile(colorId, 220);
      playerIndex += 1;

      if (playerIndex >= sequence.length) {
        phase = 'watching';
        setTilesEnabled(false);

        // Scoring: 1 point per completed round + bonus for longer sequences
        const bonus = round >= 8 ? 3 : round >= 5 ? 2 : round >= 3 ? 1 : 0;
        score += 1 + bonus;

        const completedLen = sequence.length;
        saveBests(completedLen, score);
        if (onBestUpdated) onBestUpdated(getBestSeq());
        const bestEl = document.getElementById('mem-best-seq');
        if (bestEl) bestEl.textContent = String(getBestSeq());

        updateHeader();
        setPrompt(
          bonus > 0 ? `Nice! +1 (+${bonus} length bonus)` : 'Correct! +1 point',
          'Get ready for the next colour...'
        );
        playRoundSuccessSound();

        schedule(() => {
          nextRound();
        }, 900);
      }
    } else {
      // Mistake -> Game Over
      phase = 'gameover';
      setTilesEnabled(false);
      playErrorSound();

      const tileEl = stage.querySelector(`.mem-tile[data-color="${colorId}"]`);
      if (tileEl) {
        tileEl.classList.add('is-wrong');
        schedule(() => tileEl.classList.remove('is-wrong'), 450);
      }

      const longestAchieved = Math.max(0, sequence.length - 1);
      saveBests(longestAchieved, score);
      if (onBestUpdated) onBestUpdated(getBestSeq());

      schedule(() => {
        renderGameOver(longestAchieved);
      }, 520);
    }
  }

  function renderGameOver(sequenceRemembered) {
    const bestSeq = getBestSeq();
    const bestScore = getBestScore();

    stage.innerHTML = `
      <div class="mem-result-card">
        <span class="wyr-cat-badge">Game Over</span>
        <h2 class="mem-result-title">Pattern Broken!</h2>
        <p class="mem-result-sub">You reached <strong>Round ${pad2(round)}</strong></p>

        <div class="mem-stats-grid">
          <div class="mem-stat-box">
            <span class="mem-stat-label">Final Score</span>
            <span class="mem-stat-val">${score}</span>
          </div>
          <div class="mem-stat-box">
            <span class="mem-stat-label">Sequence</span>
            <span class="mem-stat-val">${sequenceRemembered}</span>
          </div>
          <div class="mem-stat-box">
            <span class="mem-stat-label">Longest Best</span>
            <span class="mem-stat-val">${bestSeq}</span>
          </div>
          <div class="mem-stat-box">
            <span class="mem-stat-label">High Score</span>
            <span class="mem-stat-val">${bestScore}</span>
          </div>
        </div>

        <div class="wyr-result-actions">
          <button id="mem-retry-btn" class="btn-primary-arcade" type="button">Play Again</button>
          <button id="mem-hub-btn" class="btn-wyr-hub" type="button">Back to Hub</button>
        </div>
      </div>
    `;

    document.getElementById('mem-retry-btn').addEventListener('click', () => {
      renderBoard();
      startGame();
    });
    document.getElementById('mem-hub-btn').addEventListener('click', onBackToHub);
  }

  return {
    mount() {
      isMounted = true;
      round = 1;
      score = 0;
      phase = 'idle';
      updateHeader();
      renderBoard();
    },
    unmount() {
      isMounted = false;
      clearAllTimers();
    },
  };
}

export function getMemoryBestSeq() {
  return getBestSeq();
}
