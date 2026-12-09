const BEST_SCORE_KEY = 'cafegames_dnb_best_score';

// Each challenge generator returns a round config:
// - prompt: main instruction text
// - sub: optional cheeky subtext
// - buttonColor: 'red' | 'green' | 'blue'
// - buttonLabel: text inside the button (can be a decoy!)
// - durationMs: how long the round lasts
// - requiredTaps: 0 (do NOT press!), 1 (press once), 2 (press twice), or 'outside' (tap outside button)
// - failReason: custom hilarious message when player messes up

let lastSignature = '';

function buildProceduralChallenge(round) {
  const colors = ['red', 'green', 'blue'];
  const decoyLabels = ['', 'TAP', 'PRESS ME', 'SAFE', '2x', '3x', 'GO!', 'DANGER'];
  const btnColor = colors[Math.floor(Math.random() * colors.length)];
  const btnLabel = decoyLabels[Math.floor(Math.random() * decoyLabels.length)];
  const speedBoost = Math.min(900, round * 35);

  // Tier 1 (Rounds 1-3): Randomized basic rules
  const tier1 = [
    {
      prompt: '*KHM* DO NOT PRESS!',
      sub: 'Keep your hands off until the bar empties.',
      buttonColor: btnColor,
      buttonLabel: btnLabel,
      durationMs: 4800,
      requiredTaps: 0,
      failReason: 'You literally just had to do nothing!',
    },
    {
      prompt: 'OKAY, PRESS IT ONCE!',
      sub: 'One quick tap before time runs out.',
      buttonColor: btnColor,
      buttonLabel: btnLabel || 'TAP',
      durationMs: 5200,
      requiredTaps: 1,
      failReason: 'You hesitated when it was actually safe!',
    },
    {
      prompt: 'DO NOT TOUCH THE BUTTON!',
      sub: 'Ignore whatever the button says...',
      buttonColor: 'red',
      buttonLabel: 'PRESS ME',
      durationMs: 5000,
      requiredTaps: 0,
      failReason: 'The decoy label on the button got you!',
    },
    {
      prompt: 'TAP ANYWHERE *EXCEPT* THE BUTTON!',
      sub: 'Touch the dark background instead.',
      buttonColor: btnColor,
      buttonLabel: 'TRAP',
      durationMs: 5400,
      requiredTaps: 'outside',
      failReason: 'You tapped the button instead of outside!',
    },
  ];

  // Tier 2 (Rounds 4-7): Conditional & multi-tap
  const targetColor = colors[Math.floor(Math.random() * colors.length)];
  const isMatch = btnColor === targetColor;
  const tapCount = Math.random() < 0.5 ? 2 : 3;

  const tier2 = [
    {
      prompt: `PRESS IT ${tapCount} TIMES! (${tapCount}x)`,
      sub: `Exactly ${tapCount} taps before time runs out!`,
      buttonColor: btnColor,
      buttonLabel: `${tapCount}x`,
      durationMs: Math.max(4400, 5600 - speedBoost),
      requiredTaps: tapCount,
      failReason: `Needed exactly ${tapCount} taps!`,
    },
    {
      prompt: `PRESS ONLY IF THE BUTTON IS ${targetColor.toUpperCase()}!`,
      sub: 'Check the button color, not the text...',
      buttonColor: btnColor,
      buttonLabel: targetColor.toUpperCase(),
      durationMs: Math.max(4200, 5400 - speedBoost),
      requiredTaps: isMatch ? 1 : 0,
      failReason: isMatch
        ? `It WAS ${targetColor}! You missed your chance.`
        : `That button is ${btnColor.toUpperCase()}, not ${targetColor.toUpperCase()}!`,
    },
    {
      prompt: 'TAP ANYWHERE *EXCEPT* THE BUTTON!',
      sub: 'Touch the dark background instead.',
      buttonColor: btnColor,
      buttonLabel: 'PRESS!',
      durationMs: Math.max(4200, 5400 - speedBoost),
      requiredTaps: 'outside',
      failReason: 'You tapped the button instead of the background!',
    },
  ];

  // Tier 3 (Rounds 8+): Double negatives & mind games
  const tier3 = [
    {
      prompt: 'DO NOT *NOT* PRESS THE BUTTON!',
      sub: 'Double negative! Think fast!',
      buttonColor: btnColor,
      buttonLabel: '???',
      durationMs: Math.max(4500, 5800 - speedBoost),
      requiredTaps: 1,
      failReason: 'Double negative: "Do NOT not press" means PRESS IT!',
    },
    {
      prompt: 'IGNORE THIS: PRESS THE BUTTON!',
      sub: 'Read the first two words again.',
      buttonColor: 'green',
      buttonLabel: 'PRESS!',
      durationMs: Math.max(4200, 5400 - speedBoost),
      requiredTaps: 0,
      failReason: 'It said "IGNORE THIS" — you fell for the trap!',
    },
    {
      prompt: `DON’T PRESS UNLESS IT IS NOT ${targetColor.toUpperCase()}!`,
      sub: 'Logic puzzle under pressure...',
      buttonColor: btnColor,
      buttonLabel: btnLabel,
      durationMs: Math.max(4800, 6200 - speedBoost),
      requiredTaps: !isMatch ? 1 : 0,
      failReason: !isMatch
        ? `It is NOT ${targetColor}, so you SHOULD have pressed it!`
        : `It IS ${targetColor}, so you should NOT have pressed it!`,
    },
    {
      prompt: 'PRESS 3 TIMES? NO! PRESS 0 TIMES!',
      sub: 'Read all the way to the end!',
      buttonColor: btnColor,
      buttonLabel: '3x',
      durationMs: Math.max(4200, 5400 - speedBoost),
      requiredTaps: 0,
      failReason: 'You stopped reading halfway! It said 0 times!',
    },
    {
      prompt: `NEVER NOT TAP ${tapCount} TIMES!`,
      sub: 'Wait... what does "never not" mean?!',
      buttonColor: btnColor,
      buttonLabel: 'TRAP',
      durationMs: Math.max(4600, 6000 - speedBoost),
      requiredTaps: tapCount,
      failReason: `"Never not tap ${tapCount} times" means TAP ${tapCount} TIMES!`,
    },
  ];

  const pool = round <= 3 ? tier1 : round <= 7 ? tier2 : [...tier2, ...tier3];
  let pick = pool[Math.floor(Math.random() * pool.length)];
  let guard = 0;
  while (`${pick.prompt}|${pick.buttonColor}` === lastSignature && guard < 10) {
    guard += 1;
    pick = pool[Math.floor(Math.random() * pool.length)];
  }
  lastSignature = `${pick.prompt}|${pick.buttonColor}`;
  return pick;
}

function buildChallenge(round) {
  return buildProceduralChallenge(round);
}

export function getDnbBestScore() {
  const n = Number(localStorage.getItem(BEST_SCORE_KEY));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function saveDnbBest(score) {
  if (score > getDnbBestScore()) {
    localStorage.setItem(BEST_SCORE_KEY, String(score));
  }
}

export function createDontPressButtonGame({ onBackToHub, onBestUpdated }) {
  const stage = document.getElementById('dnb-stage');
  const roundPill = document.getElementById('dnb-round-pill');
  const scorePill = document.getElementById('dnb-score-pill');

  let round = 0;
  let score = 0;
  let tapsThisRound = 0;
  let currentChallenge = null;
  let roundTimer = null;
  let progressInterval = null;
  let isPlaying = false;
  let isMounted = false;
  let audioCtx = null;

  function playBeep(freq, dur = 0.12, type = 'sine') {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {
      // ignore audio errors
    }
  }

  function clearTimers() {
    if (roundTimer) {
      clearTimeout(roundTimer);
      roundTimer = null;
    }
    if (progressInterval) {
      clearInterval(progressInterval);
      progressInterval = null;
    }
  }

  function updateHud() {
    roundPill.textContent = `ROUND ${String(Math.max(1, round)).padStart(2, '0')}`;
    scorePill.textContent = `SCORE ${score}`;
  }

  function renderIntro() {
    clearTimers();
    isPlaying = false;
    round = 1;
    score = 0;
    updateHud();

    stage.innerHTML = `
      <div class="dnb-arena">
        <div class="dnb-button-wrap">
          <button id="dnb-main-btn" class="dnb-big-btn color-red" type="button" aria-label="The Forbidden Button">
            <span></span>
          </button>
        </div>
        <h2 class="dnb-prompt">*KHM* DO NOT PRESS!</h2>
        <p class="dnb-sub">Follow every instruction carefully. Ready?</p>
        <button id="dnb-start-btn" class="btn-primary-arcade" type="button">START</button>
      </div>
    `;

    document.getElementById('dnb-main-btn').addEventListener('pointerdown', () => {
      playBeep(160, 0.2, 'sawtooth');
      const promptEl = stage.querySelector('.dnb-prompt');
      if (promptEl) promptEl.textContent = 'HEY! I SAID DO NOT PRESS! (Click Start)';
    });

    document.getElementById('dnb-start-btn').addEventListener('click', startGame);
  }

  function startGame() {
    round = 0;
    score = 0;
    isPlaying = true;
    nextRound();
  }

  function nextRound() {
    if (!isMounted || !isPlaying) return;
    clearTimers();
    round += 1;
    tapsThisRound = 0;
    currentChallenge = buildChallenge(round);
    updateHud();

    const ch = currentChallenge;
    stage.innerHTML = `
      <div id="dnb-arena" class="dnb-arena">
        <div class="dnb-timer-track"><div id="dnb-timer-fill" class="dnb-timer-fill" style="width: 100%"></div></div>
        <div class="dnb-button-wrap">
          <button id="dnb-main-btn" class="dnb-big-btn color-${ch.buttonColor}" type="button">
            <span>${ch.buttonLabel}</span>
          </button>
        </div>
        <h2 class="dnb-prompt">${ch.prompt}</h2>
        <p class="dnb-sub">${ch.sub}</p>
      </div>
    `;

    const arenaEl = document.getElementById('dnb-arena');
    const btnEl = document.getElementById('dnb-main-btn');
    const fillEl = document.getElementById('dnb-timer-fill');

    const startPerf = performance.now();
    progressInterval = setInterval(() => {
      if (!isPlaying) return;
      const elapsed = performance.now() - startPerf;
      const pct = Math.max(0, 100 - (elapsed / ch.durationMs) * 100);
      if (fillEl) fillEl.style.width = `${pct}%`;
    }, 40);

    btnEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (!isPlaying) return;

      playBeep(520, 0.08, 'triangle');

      if (ch.requiredTaps === 0 || ch.requiredTaps === 'outside') {
        triggerFail(ch.failReason);
        return;
      }

      tapsThisRound += 1;
      if (tapsThisRound > ch.requiredTaps) {
        triggerFail(`Too many taps! ${ch.failReason}`);
      } else if (tapsThisRound === ch.requiredTaps) {
        passRound();
      }
    });

    arenaEl.addEventListener('pointerdown', (e) => {
      if (!isPlaying) return;
      if (e.target.closest('#dnb-main-btn')) return;
      if (ch.requiredTaps === 'outside') {
        playBeep(660, 0.1, 'sine');
        passRound();
      }
    });

    roundTimer = setTimeout(() => {
      if (!isMounted || !isPlaying) return;
      if (ch.requiredTaps === 0) {
        passRound();
      } else {
        triggerFail(ch.failReason);
      }
    }, ch.durationMs);
  }

  function passRound() {
    clearTimers();
    score += 10 + round * 2;
    updateHud();
    playBeep(740, 0.12, 'sine');

    const promptEl = stage.querySelector('.dnb-prompt');
    const subEl = stage.querySelector('.dnb-sub');
    if (promptEl) promptEl.textContent = 'NICE! SURVIVED!';
    if (subEl) subEl.textContent = 'Get ready for the next trick...';

    roundTimer = setTimeout(() => {
      nextRound();
    }, 650);
  }

  function triggerFail(reason) {
    isPlaying = false;
    clearTimers();
    playBeep(130, 0.4, 'sawtooth');
    saveDnbBest(score);
    if (onBestUpdated) onBestUpdated(getDnbBestScore());

    const best = getDnbBestScore();

    stage.innerHTML = `
      <div class="dnb-arena is-failed">
        <div class="dnb-fail-card">
          <span class="dnb-fail-tag">BUSTED!</span>
          <h2 class="dnb-fail-title">Game Over</h2>
          <p class="dnb-fail-reason">${reason}</p>

          <div class="mem-stats-grid">
            <div class="mem-stat-box">
              <span class="mem-stat-label">Score</span>
              <span class="mem-stat-val">${score}</span>
            </div>
            <div class="mem-stat-box">
              <span class="mem-stat-label">Best Score</span>
              <span class="mem-stat-val">${best}</span>
            </div>
          </div>

          <div class="wyr-result-actions">
            <button id="dnb-retry-btn" class="btn-primary-arcade" type="button">Try Again</button>
            <button id="dnb-hub-btn" class="btn-wyr-hub" type="button">Back to Hub</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('dnb-retry-btn').addEventListener('click', startGame);
    document.getElementById('dnb-hub-btn').addEventListener('click', onBackToHub);
  }

  return {
    mount() {
      isMounted = true;
      renderIntro();
    },
    unmount() {
      isMounted = false;
      isPlaying = false;
      clearTimers();
    },
  };
}
