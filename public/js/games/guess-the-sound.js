import { soundEngine } from '../audio/sound-synth.js';

const BEST_SCORE_KEY = 'cafegames_sound_best_score';
const SEEN_SOUND_KEY = 'cafegames_sound_seen_ids';
const QUESTIONS_PER_RUN = 10;

const SOUND_BANK = [
  {
    id: 'coffee-machine',
    label: 'Coffee Machine',
    category: 'Cafe Sounds',
    explanation: 'A low espresso pump hum paired with pressurized steam forcing hot water through coffee grounds.',
  },
  {
    id: 'milk-frothing',
    label: 'Milk Frothing',
    category: 'Cafe Sounds',
    explanation: 'A high-pitched steam wand hiss with rapid bubbling as air textures the milk.',
  },
  {
    id: 'cup-clinking',
    label: 'Cup Clinking',
    category: 'Cafe Sounds',
    explanation: 'Bright, resonant ceramic pings as spoons and saucers tap against coffee cups.',
  },
  {
    id: 'microwave-ding',
    label: 'Microwave Ding',
    category: 'Cafe Sounds',
    explanation: 'A steady low hum followed by a clear bell chime when heating finishes.',
  },
  {
    id: 'sizzling-pan',
    label: 'Sizzling Pan',
    category: 'Cafe Sounds',
    explanation: 'Continuous high-frequency crackle of food cooking on a hot skillet.',
  },
  {
    id: 'dog-barking',
    label: 'Dog Barking',
    category: 'Animals',
    explanation: 'Short, punchy low-to-mid frequency vocal bursts typical of a friendly bark.',
  },
  {
    id: 'cat-meowing',
    label: 'Cat Meowing',
    category: 'Animals',
    explanation: 'A smooth rising-and-falling pitch glide that cats use to get attention.',
  },
  {
    id: 'bird-chirping',
    label: 'Bird Chirping',
    category: 'Animals',
    explanation: 'Quick high-pitched melodic trills and tweets from a songbird.',
  },
  {
    id: 'cricket-chirping',
    label: 'Cricket Chirping',
    category: 'Animals',
    explanation: 'Rapid, high-frequency rhythmic pulses heard on warm evenings.',
  },
  {
    id: 'frog-croaking',
    label: 'Frog Croaking',
    category: 'Animals',
    explanation: 'Deep, resonant rising ribbit bursts near ponds and streams.',
  },
  {
    id: 'rain',
    label: 'Rain',
    category: 'Nature',
    explanation: 'Steady mid-frequency patter created by thousands of droplets hitting surfaces.',
  },
  {
    id: 'thunder',
    label: 'Thunder',
    category: 'Nature',
    explanation: 'A sharp crack followed by a deep, rolling low-frequency rumble across the sky.',
  },
  {
    id: 'wind',
    label: 'Wind',
    category: 'Nature',
    explanation: 'A sweeping, airy howl as gusts rise and fall past trees and buildings.',
  },
  {
    id: 'ocean-waves',
    label: 'Ocean Waves',
    category: 'Nature',
    explanation: 'Slowly swelling and receding low-frequency wash along a shoreline.',
  },
  {
    id: 'doorbell',
    label: 'Doorbell',
    category: 'Everyday Sounds',
    explanation: 'A classic two-note "ding-dong" chime announcing someone at the front door.',
  },
  {
    id: 'phone-ringing',
    label: 'Phone Ringing',
    category: 'Everyday Sounds',
    explanation: 'Repeating dual-tone ring bursts signaling an incoming call.',
  },
  {
    id: 'keyboard-typing',
    label: 'Keyboard Typing',
    category: 'Everyday Sounds',
    explanation: 'Rapid mechanical key clicks punctuated by deeper spacebar taps.',
  },
  {
    id: 'clock-ticking',
    label: 'Clock Ticking',
    category: 'Everyday Sounds',
    explanation: 'Evenly spaced alternating tick-tock clicks measuring each second.',
  },
  {
    id: 'police-siren',
    label: 'Police Siren',
    category: 'Everyday Sounds',
    explanation: 'Rising and falling wail designed to carry clearly over traffic.',
  },
  {
    id: 'heartbeat',
    label: 'Heartbeat',
    category: 'Everyday Sounds',
    explanation: 'Rhythmic two-part "lub-dub" low-frequency pulse.',
  },
];

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function getSoundBestScore() {
  const n = Number(localStorage.getItem(BEST_SCORE_KEY));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function saveSoundBest(score) {
  if (score > getSoundBestScore()) {
    localStorage.setItem(BEST_SCORE_KEY, String(score));
  }
}

export function createGuessTheSoundGame({ onBackToHub, onBestUpdated }) {
  const stage = document.getElementById('sound-stage');
  const qPill = document.getElementById('sound-q-pill');
  const scorePill = document.getElementById('sound-score-pill');
  const muteBtn = document.getElementById('sound-mute-btn');
  const volumeSlider = document.getElementById('sound-volume-slider');

  let quizQuestions = [];
  let index = 0;
  let score = 0;
  let answered = false;
  let isPlaying = false;
  let isMounted = false;

  function updateMuteIcon() {
    if (!muteBtn) return;
    if (soundEngine.muted || soundEngine.volume === 0) {
      muteBtn.setAttribute('aria-label', 'Unmute audio');
      muteBtn.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg> Muted`;
    } else {
      muteBtn.setAttribute('aria-label', 'Mute audio');
      muteBtn.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg> Sound`;
    }
  }

  if (muteBtn) {
    muteBtn.addEventListener('click', () => {
      soundEngine.setMuted(!soundEngine.muted);
      updateMuteIcon();
    });
  }

  if (volumeSlider) {
    volumeSlider.addEventListener('input', (e) => {
      const val = Number(e.target.value) / 100;
      soundEngine.setVolume(val);
      if (val > 0 && soundEngine.muted) {
        soundEngine.setMuted(false);
      }
      updateMuteIcon();
    });
  }

  function buildRun() {
    let seen = [];
    try {
      seen = JSON.parse(localStorage.getItem(SEEN_SOUND_KEY) || '[]');
      if (!Array.isArray(seen)) seen = [];
    } catch {
      seen = [];
    }
    const seenSet = new Set(seen);
    const unseen = SOUND_BANK.filter((s) => !seenSet.has(s.id));

    let selected;
    if (unseen.length >= QUESTIONS_PER_RUN) {
      selected = shuffle(unseen).slice(0, QUESTIONS_PER_RUN);
      selected.forEach((s) => seenSet.add(s.id));
      localStorage.setItem(SEEN_SOUND_KEY, JSON.stringify([...seenSet]));
    } else {
      const first = shuffle(unseen);
      const usedIds = new Set(first.map((s) => s.id));
      const rest = shuffle(SOUND_BANK.filter((s) => !usedIds.has(s.id))).slice(0, QUESTIONS_PER_RUN - first.length);
      selected = [...first, ...rest];
      localStorage.setItem(SEEN_SOUND_KEY, JSON.stringify(rest.map((s) => s.id)));
    }

    return selected.map((target) => {
      const distractors = shuffle(SOUND_BANK.filter((s) => s.id !== target.id)).slice(0, 3);
      const options = shuffle([target, ...distractors]);
      return { target, options };
    });
  }

  function updateHeader() {
    qPill.textContent = `QUESTION ${pad2(Math.min(index + 1, QUESTIONS_PER_RUN))}`;
    scorePill.textContent = `Score: ${score}`;
  }

  function setPlayButtonState(playing) {
    isPlaying = playing;
    const playBtn = document.getElementById('snd-play-btn');
    const waveEl = document.getElementById('snd-wave');
    if (playBtn) {
      playBtn.innerHTML = playing
        ? `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg> PLAYING...`
        : `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg> ${answered ? 'REPLAY SOUND' : 'PLAY SOUND'}`;
    }
    if (waveEl) {
      waveEl.classList.toggle('is-playing', playing);
    }
  }

  function triggerAudio() {
    if (!isMounted || !quizQuestions[index]) return;
    const { target } = quizQuestions[index];
    setPlayButtonState(true);
    soundEngine.play(target.id, () => {
      if (isMounted) setPlayButtonState(false);
    });
  }

  function renderQuestion() {
    answered = false;
    updateHeader();
    const { target, options } = quizQuestions[index];

    stage.innerHTML = `
      <div class="snd-header-block">
        <span class="snd-cat-badge">${target.category}</span>
        <h2 class="snd-main-title">What is that sound?</h2>
        <p class="snd-subtitle">Listen and identify the audio</p>
      </div>

      <div class="snd-player-card">
        <div id="snd-wave" class="snd-wave" aria-hidden="true">
          <span></span><span></span><span></span><span></span><span></span><span></span><span></span>
        </div>
        <button id="snd-play-btn" class="btn-primary-arcade snd-play-btn" type="button">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>
          PLAY SOUND
        </button>
      </div>

      <div class="snd-options-grid" role="group" aria-label="Answer choices">
        ${options
          .map(
            (opt) => `
          <button class="snd-option-btn" data-id="${opt.id}" type="button">
            ${opt.label}
          </button>
        `
          )
          .join('')}
      </div>

      <div id="snd-feedback" class="snd-feedback">
        <p class="snd-helper-text">Select one answer</p>
      </div>
    `;

    document.getElementById('snd-play-btn').addEventListener('click', () => {
      if (isPlaying) {
        soundEngine.stopAll();
        setPlayButtonState(false);
      } else {
        triggerAudio();
      }
    });

    stage.querySelectorAll('.snd-option-btn').forEach((btn) => {
      btn.addEventListener('click', () => handleAnswer(btn.dataset.id));
    });
  }

  function handleAnswer(chosenId) {
    if (answered) return;
    answered = true;

    const { target } = quizQuestions[index];
    const isCorrect = chosenId === target.id;
    if (isCorrect) {
      score += 10;
      updateHeader();
    }

    stage.querySelectorAll('.snd-option-btn').forEach((btn) => {
      btn.disabled = true;
      if (btn.dataset.id === target.id) {
        btn.classList.add('is-correct');
      } else if (btn.dataset.id === chosenId && !isCorrect) {
        btn.classList.add('is-wrong');
      }
    });

    // Update play button label to Replay
    if (!isPlaying) setPlayButtonState(false);

    const feedbackEl = document.getElementById('snd-feedback');
    const isLast = index + 1 >= QUESTIONS_PER_RUN;
    feedbackEl.innerHTML = `
      <div class="snd-explain-box ${isCorrect ? 'correct' : 'wrong'}">
        <strong>${isCorrect ? 'Correct! +10 pts' : `Not quite — it was ${target.label}`}</strong>
        <p>${target.explanation}</p>
      </div>
      <button id="snd-next-btn" class="btn-primary-arcade" type="button">
        ${isLast ? 'See Final Score' : 'Next Sound →'}
      </button>
    `;

    document.getElementById('snd-next-btn').addEventListener('click', () => {
      soundEngine.stopAll();
      index += 1;
      if (index >= QUESTIONS_PER_RUN) {
        renderSummary();
      } else {
        renderQuestion();
      }
    });
  }

  function renderSummary() {
    soundEngine.stopAll();
    saveSoundBest(score);
    if (onBestUpdated) onBestUpdated(getSoundBestScore());

    const correctCount = score / 10;
    const best = getSoundBestScore();

    stage.innerHTML = `
      <div class="mem-result-card snd-result-card">
        <span class="snd-cat-badge">Audio Quiz Complete</span>
        <h2 class="mem-result-title">Final Score: ${score} / 100</h2>
        <p class="mem-result-sub">You identified <strong>${correctCount} out of ${QUESTIONS_PER_RUN}</strong> sounds correctly!</p>

        <div class="mem-stats-grid">
          <div class="mem-stat-box">
            <span class="mem-stat-label">This Run</span>
            <span class="mem-stat-val">${score} pts</span>
          </div>
          <div class="mem-stat-box">
            <span class="mem-stat-label">Best Score</span>
            <span class="mem-stat-val">${best} pts</span>
          </div>
        </div>

        <div class="wyr-result-actions">
          <button id="snd-retry-btn" class="btn-primary-arcade" type="button">Play Again</button>
          <button id="snd-hub-btn" class="btn-wyr-hub" type="button">Back to Hub</button>
        </div>
      </div>
    `;

    document.getElementById('snd-retry-btn').addEventListener('click', startNewRun);
    document.getElementById('snd-hub-btn').addEventListener('click', onBackToHub);
  }

  function startNewRun() {
    soundEngine.stopAll();
    quizQuestions = buildRun();
    index = 0;
    score = 0;
    renderQuestion();
  }

  return {
    mount() {
      isMounted = true;
      updateMuteIcon();
      startNewRun();
    },
    unmount() {
      isMounted = false;
      soundEngine.stopAll();
    },
  };
}
