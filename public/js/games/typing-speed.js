const BEST_WPM_KEY = 'cafegames_typing_best_wpm';

const SENTENCES = [
  'Freshly roasted espresso smells like pure morning magic.',
  'The quick brown fox jumps over the lazy cafe dog.',
  'Two caramel lattes and a warm croissant for table four.',
  'Good ideas start with great coffee and fast fingers.',
  'Never underestimate the power of a double shot cappuccino.',
  'Sunlight streamed through the window onto the wooden counter.',
  'Type every word cleanly before your order hits the table.',
  'A quiet corner booth is the best place to beat high scores.',
  'Cinnamon rolls and iced matcha make any afternoon brighter.',
  'Practice makes progress when your fingers fly across the keys.',
  'Baristas craft latte art while players chase the speed record.',
  'Crispy waffles topped with berries and maple syrup taste amazing.',
];

export function getTypingBestWpm() {
  const val = Number(localStorage.getItem(BEST_WPM_KEY));
  return Number.isFinite(val) && val > 0 ? val : 0;
}

function saveBestWpm(wpm) {
  const cur = getTypingBestWpm();
  if (wpm > cur) {
    localStorage.setItem(BEST_WPM_KEY, String(wpm));
    return true;
  }
  return false;
}

export function createTypingSpeedGame({ onBackToHub, onBestUpdated }) {
  const stage = document.getElementById('typing-stage');
  const wpmPill = document.getElementById('typing-wpm-pill');
  const bestPill = document.getElementById('typing-best-pill');

  let target = '';
  let startedAt = null;
  let timerId = null;
  let finished = false;
  let totalKeystrokes = 0;
  let wrongKeystrokes = 0;

  function stopTimer() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function pickSentence() {
    let next = SENTENCES[Math.floor(Math.random() * SENTENCES.length)];
    if (next === target && SENTENCES.length > 1) {
      next = SENTENCES[(SENTENCES.indexOf(next) + 1) % SENTENCES.length];
    }
    return next;
  }

  function calcWpm(typedLen) {
    if (!startedAt) return 0;
    const mins = Math.max(0.01, (Date.now() - startedAt) / 60000);
    return Math.round((typedLen / 5) / mins);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function renderPromptChars(typed) {
    const promptEl = document.getElementById('typing-prompt');
    if (!promptEl) return;
    let html = '';
    for (let i = 0; i < target.length; i += 1) {
      const ch = escapeHtml(target[i]);
      if (i < typed.length) {
        const ok = typed[i] === target[i];
        html += `<span class="${ok ? 'tp-ok' : 'tp-err'}">${ch}</span>`;
      } else if (i === typed.length) {
        html += `<span class="tp-cur">${ch}</span>`;
      } else {
        html += `<span class="tp-rem">${ch}</span>`;
      }
    }
    promptEl.innerHTML = html;
  }

  function startRound() {
    stopTimer();
    target = pickSentence();
    startedAt = null;
    finished = false;
    totalKeystrokes = 0;
    wrongKeystrokes = 0;
    if (wpmPill) wpmPill.textContent = '0 WPM';
    if (bestPill) bestPill.textContent = `Best: ${getTypingBestWpm()} WPM`;

    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">Speed Sprint</span>
        <h2 class="gtp-title">Type the Sentence!</h2>
        <p class="gtp-sub">Timer starts on your first keystroke. Type accurately and fast!</p>

        <div id="typing-prompt" class="typing-prompt"></div>

        <input id="typing-input" class="typing-input" type="text" autocomplete="off" autocorrect="off"
          autocapitalize="off" spellcheck="false" placeholder="Start typing here..." />

        <div class="typing-stats-row">
          <span class="pill-stat">WPM: <strong id="tp-live-wpm">0</strong></span>
          <span class="pill-stat">Accuracy: <strong id="tp-live-acc">100%</strong></span>
          <span class="pill-stat">Time: <strong id="tp-live-time">0.0s</strong></span>
        </div>

        <div id="typing-result" class="hidden"></div>

        <div class="gtp-btn-row" style="justify-content:center;">
          <button id="typing-new-btn" class="btn-secondary-arcade" type="button">New Sentence</button>
        </div>
      </div>
    `;

    const inputEl = document.getElementById('typing-input');
    const liveWpmEl = document.getElementById('tp-live-wpm');
    const liveAccEl = document.getElementById('tp-live-acc');
    const liveTimeEl = document.getElementById('tp-live-time');
    const resultEl = document.getElementById('typing-result');

    renderPromptChars('');
    setTimeout(() => inputEl.focus(), 60);

    let prevLen = 0;
    inputEl.addEventListener('input', () => {
      if (finished) return;
      const val = inputEl.value;

      if (!startedAt && val.length > 0) {
        startedAt = Date.now();
        timerId = setInterval(() => {
          if (!startedAt || finished) return;
          const elapsed = ((Date.now() - startedAt) / 1000).toFixed(1);
          liveTimeEl.textContent = `${elapsed}s`;
          const wpm = calcWpm(inputEl.value.length);
          liveWpmEl.textContent = String(wpm);
          if (wpmPill) wpmPill.textContent = `${wpm} WPM`;
        }, 100);
      }

      if (val.length > prevLen) {
        const idx = val.length - 1;
        totalKeystrokes += 1;
        if (val[idx] !== target[idx]) {
          wrongKeystrokes += 1;
        }
      }
      prevLen = val.length;

      const acc = totalKeystrokes > 0
        ? Math.max(0, Math.round(((totalKeystrokes - wrongKeystrokes) / totalKeystrokes) * 100))
        : 100;
      liveAccEl.textContent = `${acc}%`;
      renderPromptChars(val);

      if (val === target) {
        finished = true;
        stopTimer();
        const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(2);
        const wpm = calcWpm(target.length);
        const isBest = saveBestWpm(wpm);
        if (wpmPill) wpmPill.textContent = `${wpm} WPM`;
        if (bestPill) bestPill.textContent = `Best: ${getTypingBestWpm()} WPM`;
        if (onBestUpdated) onBestUpdated();

        inputEl.disabled = true;
        resultEl.className = 'typing-result-box';
        resultEl.innerHTML = `
          <div style="font-size:1.3rem;font-weight:800;color:#10b981;">${wpm} WPM ${isBest ? '🏆 New Record!' : '✨ Finished!'}</div>
          <div style="font-size:0.9rem;color:#cbd5e1;margin-top:4px;">Time: ${elapsedSec}s • Accuracy: ${acc}%</div>
        `;
        document.getElementById('typing-new-btn').textContent = 'Play Again →';
        document.getElementById('typing-new-btn').className = 'btn-primary-arcade';
      }
    });

    document.getElementById('typing-new-btn').addEventListener('click', startRound);
  }

  return {
    mount() {
      startRound();
    },
    unmount() {
      stopTimer();
    },
  };
}
