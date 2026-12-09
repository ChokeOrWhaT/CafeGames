import { WYR_QUESTIONS, WYR_PERSONALITIES } from '../data/wyr-questions.js';
import { getIllustration } from '../data/illustrations.js';

const SEEN_KEY = 'cafegames_wyr_seen_ids';
const QUESTIONS_PER_RUN = 10;

const EMOJI_TO_SVG = {
  '🍕': 'pizza', '🍔': 'burger', '🧋': 'coffee', '🥐': 'pastry', '🌶️': 'spicy',
  '🍰': 'cake', '🍫': 'cake', '🧀': 'pizza', '🥣': 'coffee', '🍞': 'pastry',
  '👨‍🍳': 'pizza', '🍽️': 'pizza', '🌮': 'spicy', '🍣': 'pizza', '💧': 'coffee',
  '🧊': 'sparkles', '🍍': 'pizza', '🍅': 'spicy',
  '🤝': 'friends', '🥳': 'friends', '💳': 'money', '😂': 'sparkles', '🏡': 'home',
  '✈️': 'globe', '📋': 'book', '🗺️': 'globe', '📱': 'gamepad', '💇': 'sparkles',
  '⏰': 'clock', '⚡': 'lightning', '🎉': 'trophy', '💰': 'money', '💬': 'friends',
  '🔕': 'clock', '🎤': 'music', '🎲': 'gamepad',
  '💌': 'heart', '🍟': 'burger', '☕': 'coffee', '🎡': 'star', '🍝': 'pizza',
  '💆': 'sparkles', '😬': 'flame', '🫣': 'flame', '👕': 'friends', '🎬': 'music',
  '💘': 'heart', '🫶': 'heart', '🥄': 'coffee', '🐻': 'heart', '🧳': 'globe',
  '🗓️': 'clock', '🐶': 'heart', '🐱': 'heart',
  '✨': 'sparkles', '🎊': 'sparkles', '🩴': 'home', '🤵': 'star', '🎙️': 'music',
  '🎵': 'music', '🤖': 'gamepad', '🎞️': 'music', '👋': 'friends', '🦆': 'flame',
  '🐎': 'flame', '🧦': 'home', '🏷️': 'star', '🤭': 'sparkles', '🥹': 'heart',
  '📜': 'book', '🤫': 'clock',
  '🦸': 'lightning', '🌀': 'sparkles', '🧠': 'sparkles', '👻': 'sparkles',
  '⏸️': 'clock', '⏪': 'clock', '🦜': 'globe', '🌍': 'globe', '🌙': 'star',
  '😴': 'home', '🥨': 'pastry', '🍩': 'cake', '💪': 'flame', '🔮': 'sparkles',
  '⏳': 'clock', '📸': 'star', '🎸': 'music',
  '🏔️': 'home', '🌆': 'globe', '🏝️': 'globe', '📵': 'clock', '📺': 'gamepad',
  '🔋': 'lightning', '📶': 'globe', '🌅': 'star', '🌃': 'star', '🚗': 'lightning',
  '🎟️': 'trophy', '🕹️': 'gamepad', '☀️': 'star', '🌧️': 'coffee', '💵': 'money',
  '🎰': 'trophy', '📝': 'book', '👥': 'friends', '🎓': 'trophy', '🍱': 'pizza',
  '✅': 'trophy', '🧮': 'book', '💻': 'gamepad', '🪩': 'music', '📚': 'book',
  '📄': 'book', '📓': 'book', '🚀': 'lightning', '🔥': 'flame', '🦋': 'friends',
  '🤪': 'lightning',
};

function renderOptionArt(opt) {
  const key = opt.img || EMOJI_TO_SVG[opt.emoji] || 'star';
  return `<div class="wyr-svg-art">${getIllustration(key)}</div>`;
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getSeenIds() {
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveSeenIds(ids) {
  localStorage.setItem(SEEN_KEY, JSON.stringify(ids));
}

function pickNonRepeatingQuestions() {
  const seen = new Set(getSeenIds());
  const unseen = WYR_QUESTIONS.filter((q) => !seen.has(q.id));

  if (unseen.length >= QUESTIONS_PER_RUN) {
    const run = shuffle(unseen).slice(0, QUESTIONS_PER_RUN);
    run.forEach((q) => seen.add(q.id));
    saveSeenIds([...seen]);
    return run;
  }

  // Build unlimited fresh matchups by pairing distinct options from the same category
  const byCategory = {};
  WYR_QUESTIONS.forEach((q) => {
    if (!byCategory[q.category]) byCategory[q.category] = [];
    byCategory[q.category].push(q.a, q.b);
  });

  const generated = [];
  const categories = shuffle(Object.keys(byCategory));
  let guard = 0;

  while (unseen.length + generated.length < QUESTIONS_PER_RUN && guard < 300) {
    guard += 1;
    const cat = categories[guard % categories.length];
    const pool = byCategory[cat];
    if (!pool || pool.length < 2) continue;
    const optA = pool[Math.floor(Math.random() * pool.length)];
    const optB = pool[Math.floor(Math.random() * pool.length)];
    if (optA.label === optB.label) continue;

    const pairKey = [optA.label, optB.label].sort().join('||');
    if (seen.has(pairKey)) continue;

    seen.add(pairKey);
    generated.push({
      id: pairKey,
      category: cat,
      a: optA,
      b: optB,
    });
  }

  const run = [...shuffle(unseen), ...generated].slice(0, QUESTIONS_PER_RUN);
  run.forEach((q) => seen.add(q.id));
  // Cap stored history to 400 recent keys so localStorage stays lightweight
  saveSeenIds([...seen].slice(-400));
  return run;
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function createWouldYouRatherGame({ onBackToHub }) {
  const stage = document.getElementById('wyr-stage');
  const counterPill = document.getElementById('wyr-counter-pill');

  let questions = [];
  let index = 0;
  let traitCounts = {};
  let isTransitioning = false;
  let advanceTimer = null;

  function clearTimer() {
    if (advanceTimer !== null) {
      clearTimeout(advanceTimer);
      advanceTimer = null;
    }
  }

  function startNewRun() {
    clearTimer();
    questions = pickNonRepeatingQuestions();
    index = 0;
    traitCounts = {};
    isTransitioning = false;
    renderQuestion();
  }

  function renderQuestion() {
    const q = questions[index];
    const currentNum = index + 1;
    const answeredCount = index;
    const pct = Math.round((answeredCount / QUESTIONS_PER_RUN) * 100);

    counterPill.textContent = `${pad2(currentNum)} / ${QUESTIONS_PER_RUN}`;

    stage.innerHTML = `
      <div class="wyr-header-block">
        <span class="wyr-cat-badge">${q.category}</span>
        <h2 class="wyr-main-title">WOULD YOU RATHER?</h2>
        <p class="wyr-subtitle">Choose your impossible option</p>
      </div>

      <div class="wyr-cards-wrap">
        <button class="wyr-choice-card" data-choice="a" type="button">
          <div class="wyr-choice-visual" style="background: ${q.a.bg};">
            ${renderOptionArt(q.a)}
          </div>
          <div class="wyr-choice-label">${q.a.label}</div>
        </button>

        <div class="wyr-or-badge" aria-hidden="true">OR</div>

        <button class="wyr-choice-card" data-choice="b" type="button">
          <div class="wyr-choice-visual" style="background: ${q.b.bg};">
            ${renderOptionArt(q.b)}
          </div>
          <div class="wyr-choice-label">${q.b.label}</div>
        </button>
      </div>

      <div class="wyr-footer-meta">
        <p class="wyr-no-wrong">There is no wrong answer!</p>
        <div class="wyr-progress-text">Questions answered ${answeredCount} / ${QUESTIONS_PER_RUN}</div>
        <div class="wyr-progress-bar">
          <div class="wyr-progress-fill" style="width: ${pct}%"></div>
        </div>
      </div>
    `;

    const cardA = stage.querySelector('[data-choice="a"]');
    const cardB = stage.querySelector('[data-choice="b"]');

    cardA.addEventListener('click', () => handleSelect('a', cardA, cardB, q.a.trait));
    cardB.addEventListener('click', () => handleSelect('b', cardB, cardA, q.b.trait));
  }

  function handleSelect(_side, selectedEl, otherEl, trait) {
    if (isTransitioning) return;
    isTransitioning = true;

    traitCounts[trait] = (traitCounts[trait] || 0) + 1;

    selectedEl.classList.add('is-selected');
    otherEl.classList.add('is-dimmed');
    selectedEl.disabled = true;
    otherEl.disabled = true;

    const badge = document.createElement('span');
    badge.className = 'wyr-picked-badge';
    badge.textContent = '✓ Picked';
    selectedEl.appendChild(badge);

    // Update progress bar immediately on pick
    const progressText = stage.querySelector('.wyr-progress-text');
    const progressFill = stage.querySelector('.wyr-progress-fill');
    if (progressText && progressFill) {
      const answered = index + 1;
      progressText.textContent = `Questions answered ${answered} / ${QUESTIONS_PER_RUN}`;
      progressFill.style.width = `${Math.round((answered / QUESTIONS_PER_RUN) * 100)}%`;
    }

    advanceTimer = setTimeout(() => {
      advanceTimer = null;
      isTransitioning = false;
      index += 1;
      if (index >= QUESTIONS_PER_RUN) {
        renderResult();
      } else {
        renderQuestion();
      }
    }, 480);
  }

  function renderResult() {
    counterPill.textContent = `${QUESTIONS_PER_RUN} / ${QUESTIONS_PER_RUN}`;

    const sortedTraits = Object.entries(traitCounts).sort((a, b) => b[1] - a[1]);
    const topTraitKey = sortedTraits[0]?.[0] || 'foodie';
    const personality = WYR_PERSONALITIES[topTraitKey] || WYR_PERSONALITIES.foodie;

    const traitSummaryHtml = sortedTraits
      .slice(0, 3)
      .map(([key, count]) => {
        const p = WYR_PERSONALITIES[key];
        return `<span class="wyr-trait-pill">${p.title.replace('The ', '')}: ${count}</span>`;
      })
      .join('');

    stage.innerHTML = `
      <div class="wyr-result-card">
        <div class="wyr-result-emoji" style="background: ${personality.color};">
          ${renderOptionArt(personality)}
        </div>
        <span class="wyr-cat-badge">Your Cafe Vibe</span>
        <h2 class="wyr-result-title">${personality.title}</h2>
        <p class="wyr-result-tagline">${personality.tagline}</p>

        <div class="wyr-trait-pills">
          ${traitSummaryHtml}
        </div>

        <p class="wyr-disclaimer">
          Purely for entertainment while your order is being prepared — not a real psychological assessment!
        </p>

        <div class="wyr-result-actions">
          <button id="wyr-play-again-btn" class="btn-primary-arcade" type="button">Play Again</button>
          <button id="wyr-result-hub-btn" class="btn-wyr-hub" type="button">Back to Hub</button>
        </div>
      </div>
    `;

    document.getElementById('wyr-play-again-btn').addEventListener('click', startNewRun);
    document.getElementById('wyr-result-hub-btn').addEventListener('click', onBackToHub);
  }

  return {
    mount() {
      startNewRun();
    },
    unmount() {
      clearTimer();
    },
  };
}
