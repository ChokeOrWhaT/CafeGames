import { TF_QUESTIONS } from '../data/tf-questions.js';

const SEEN_KEY = 'cafegames_tf_seen_ids';
const BEST_SCORE_KEY = 'cafegames_tf_best_score';
const QUESTIONS_PER_RUN = 12;
const QUESTION_TIME_SEC = 15;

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
    const parsed = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function isPrime(n) {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i += 1) {
    if (n % i === 0) return false;
  }
  return true;
}

const DYNAMIC_FACTS = [
  { name: 'Mercury', order: 1 }, { name: 'Venus', order: 2 }, { name: 'Earth', order: 3 },
  { name: 'Mars', order: 4 }, { name: 'Jupiter', order: 5 }, { name: 'Saturn', order: 6 },
  { name: 'Uranus', order: 7 }, { name: 'Neptune', order: 8 },
];

const ELEMENTS = [
  { name: 'Hydrogen', symbol: 'H', atomic: 1 },
  { name: 'Helium', symbol: 'He', atomic: 2 },
  { name: 'Carbon', symbol: 'C', atomic: 6 },
  { name: 'Nitrogen', symbol: 'N', atomic: 7 },
  { name: 'Oxygen', symbol: 'O', atomic: 8 },
  { name: 'Sodium', symbol: 'Na', atomic: 11 },
  { name: 'Iron', symbol: 'Fe', atomic: 26 },
  { name: 'Gold', symbol: 'Au', atomic: 79 },
];

function generateProceduralFact(seen) {
  const mode = Math.floor(Math.random() * 4);
  if (mode === 0) {
    // Prime number fact
    const num = 11 + Math.floor(Math.random() * 88);
    const claimPrime = Math.random() < 0.5;
    const actualPrime = isPrime(num);
    const id = `dyn-prime-${num}-${claimPrime}`;
    if (seen.has(id)) return null;
    return {
      id,
      category: 'Science & Technology',
      statement: `The number ${num} is ${claimPrime ? 'a prime number' : 'not a prime number'}.`,
      answer: claimPrime === actualPrime,
      explanation: actualPrime
        ? `${num} is a prime number because it is only divisible by 1 and itself.`
        : `${num} is not a prime number because it has divisors other than 1 and ${num}.`,
    };
  }
  if (mode === 1) {
    // Planet comparison
    const p1 = DYNAMIC_FACTS[Math.floor(Math.random() * DYNAMIC_FACTS.length)];
    const p2 = DYNAMIC_FACTS[Math.floor(Math.random() * DYNAMIC_FACTS.length)];
    if (p1.name === p2.name) return null;
    const id = `dyn-planet-${p1.name}-${p2.name}`;
    if (seen.has(id)) return null;
    const answer = p1.order < p2.order;
    return {
      id,
      category: 'Science & Technology',
      statement: `${p1.name} is closer to the Sun than ${p2.name}.`,
      answer,
      explanation: `${p1.name} is planet #${p1.order} from the Sun, while ${p2.name} is planet #${p2.order}.`,
    };
  }
  if (mode === 2) {
    // Chemical symbol
    const el = ELEMENTS[Math.floor(Math.random() * ELEMENTS.length)];
    const other = ELEMENTS[Math.floor(Math.random() * ELEMENTS.length)];
    const useCorrect = Math.random() < 0.5;
    const shownSym = useCorrect ? el.symbol : other.symbol;
    const id = `dyn-chem-${el.name}-${shownSym}`;
    if (seen.has(id)) return null;
    return {
      id,
      category: 'Science & Technology',
      statement: `The chemical symbol for ${el.name} is "${shownSym}".`,
      answer: shownSym === el.symbol,
      explanation: `On the periodic table, ${el.name} has the chemical symbol ${el.symbol} (atomic number ${el.atomic}).`,
    };
  }
  // Quick mental math / unit fact
  const hours = 2 + Math.floor(Math.random() * 10);
  const offset = Math.random() < 0.5 ? 0 : (Math.random() < 0.5 ? 60 : -60);
  const claimedMins = hours * 60 + offset;
  const id = `dyn-time-${hours}-${claimedMins}`;
  if (seen.has(id)) return null;
  return {
    id,
    category: 'General Knowledge',
    statement: `There are exactly ${claimedMins} minutes in ${hours} hours.`,
    answer: offset === 0,
    explanation: `${hours} hours × 60 minutes per hour equals ${hours * 60} minutes.`,
  };
}

function pickQuestions() {
  const seen = new Set(getSeenIds());
  const unseen = TF_QUESTIONS.filter((q) => !seen.has(q.id));

  if (unseen.length >= QUESTIONS_PER_RUN) {
    const run = shuffle(unseen).slice(0, QUESTIONS_PER_RUN);
    run.forEach((q) => seen.add(q.id));
    localStorage.setItem(SEEN_KEY, JSON.stringify([...seen].slice(-400)));
    return run;
  }

  const generated = [];
  let guard = 0;
  while (unseen.length + generated.length < QUESTIONS_PER_RUN && guard < 250) {
    guard += 1;
    const fact = generateProceduralFact(seen);
    if (fact) {
      seen.add(fact.id);
      generated.push(fact);
    }
  }

  const run = [...shuffle(unseen), ...generated].slice(0, QUESTIONS_PER_RUN);
  run.forEach((q) => seen.add(q.id));
  localStorage.setItem(SEEN_KEY, JSON.stringify([...seen].slice(-400)));
  return run;
}

export function getTfBestScore() {
  const n = Number(localStorage.getItem(BEST_SCORE_KEY));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function saveTfBest(score) {
  if (score > getTfBestScore()) {
    localStorage.setItem(BEST_SCORE_KEY, String(score));
  }
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function createTrueOrFalseGame({ onBackToHub, onBestUpdated }) {
  const stage = document.getElementById('tf-stage');
  const qPill = document.getElementById('tf-q-pill');
  const scorePill = document.getElementById('tf-score-pill');
  const streakPill = document.getElementById('tf-streak-pill');

  let questions = [];
  let index = 0;
  let score = 0;
  let streak = 0;
  let bestStreak = 0;
  let correctCount = 0;
  let timeLeft = QUESTION_TIME_SEC;
  let timerId = null;
  let answered = false;
  let isMounted = false;

  function stopTimer() {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function updateHud() {
    qPill.textContent = `QUESTION ${pad2(Math.min(index + 1, QUESTIONS_PER_RUN))}`;
    scorePill.textContent = `SCORE ${score}`;
    streakPill.textContent = `STREAK ${streak}`;
  }

  function updateTimerBar() {
    const fill = document.getElementById('tf-timer-fill');
    const text = document.getElementById('tf-timer-text');
    if (fill) {
      const pct = Math.max(0, (timeLeft / QUESTION_TIME_SEC) * 100);
      fill.style.width = `${pct}%`;
      fill.classList.toggle('is-low', timeLeft <= 4);
    }
    if (text) {
      text.textContent = timeLeft > 0 ? `Answer before the timer runs out! (${timeLeft}s)` : 'Time is up!';
    }
  }

  function startRun() {
    stopTimer();
    questions = pickQuestions();
    index = 0;
    score = 0;
    streak = 0;
    bestStreak = 0;
    correctCount = 0;
    renderQuestion();
  }

  function renderQuestion() {
    stopTimer();
    answered = false;
    timeLeft = QUESTION_TIME_SEC;
    updateHud();

    const q = questions[index];
    stage.innerHTML = `
      <div class="tf-card">
        <span class="tf-cat-badge">${q.category}</span>
        <h2 class="tf-statement">${q.statement}</h2>
        <p class="tf-ask">Is this fact true or false?</p>
      </div>

      <div class="tf-btn-row" role="group" aria-label="True or False">
        <button class="tf-choice-btn tf-true" data-val="true" type="button">TRUE</button>
        <button class="tf-choice-btn tf-false" data-val="false" type="button">FALSE</button>
      </div>

      <div class="tf-timer-block">
        <div class="tf-timer-bar"><div id="tf-timer-fill" class="tf-timer-fill" style="width: 100%"></div></div>
        <p id="tf-timer-text" class="tf-timer-text">Answer before the timer runs out! (${QUESTION_TIME_SEC}s)</p>
      </div>

      <div id="tf-fact-area" class="tf-fact-area hidden"></div>
    `;

    stage.querySelectorAll('.tf-choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => handleChoice(btn.dataset.val === 'true'));
    });

    timerId = setInterval(() => {
      if (!isMounted || answered) return;
      timeLeft -= 1;
      updateTimerBar();
      if (timeLeft <= 0) {
        handleChoice(null); // timeout
      }
    }, 1000);
  }

  function handleChoice(playerAnswer) {
    if (answered) return;
    answered = true;
    stopTimer();

    const q = questions[index];
    const isTimeout = playerAnswer === null;
    const isCorrect = !isTimeout && playerAnswer === q.answer;

    let earned = 0;
    let streakBonus = 0;
    if (isCorrect) {
      streak += 1;
      bestStreak = Math.max(bestStreak, streak);
      correctCount += 1;
      streakBonus = streak >= 4 ? 10 : streak >= 2 ? 5 : 0;
      earned = 10 + streakBonus;
      score += earned;
    } else {
      streak = 0;
    }
    updateHud();

    stage.querySelectorAll('.tf-choice-btn').forEach((btn) => {
      btn.disabled = true;
      const val = btn.dataset.val === 'true';
      if (val === q.answer) {
        btn.classList.add('is-correct');
      } else if (!isTimeout && val === playerAnswer && !isCorrect) {
        btn.classList.add('is-wrong');
      } else {
        btn.classList.add('is-dimmed');
      }
    });

    const factArea = document.getElementById('tf-fact-area');
    const isLast = index + 1 >= QUESTIONS_PER_RUN;
    const statusTitle = isTimeout
      ? `Time's Up! The answer is ${q.answer ? 'TRUE' : 'FALSE'}`
      : isCorrect
        ? `Correct! +${earned} pts${streakBonus > 0 ? ` (+${streakBonus} streak bonus)` : ''}`
        : `Wrong! It is ${q.answer ? 'TRUE' : 'FALSE'}`;

    factArea.classList.remove('hidden');
    factArea.innerHTML = `
      <div class="tf-fact-card ${isCorrect ? 'is-correct' : 'is-wrong'}">
        <div class="tf-fact-head">
          <span class="tf-fact-label">FACT CARD</span>
          <strong>${statusTitle}</strong>
        </div>
        <p class="tf-fact-body">${q.explanation}</p>
      </div>
      <button id="tf-next-btn" class="btn-primary-arcade" type="button">
        ${isLast ? 'See Final Score' : 'Next Question →'}
      </button>
    `;

    document.getElementById('tf-next-btn').addEventListener('click', () => {
      index += 1;
      if (index >= QUESTIONS_PER_RUN) {
        renderSummary();
      } else {
        renderQuestion();
      }
    });
  }

  function renderSummary() {
    stopTimer();
    saveTfBest(score);
    if (onBestUpdated) onBestUpdated(getTfBestScore());
    const best = getTfBestScore();

    stage.innerHTML = `
      <div class="mem-result-card">
        <span class="tf-cat-badge">Trivia Complete</span>
        <h2 class="mem-result-title">Final Score: ${score}</h2>
        <p class="mem-result-sub">You answered <strong>${correctCount} / ${QUESTIONS_PER_RUN}</strong> correctly!</p>

        <div class="mem-stats-grid">
          <div class="mem-stat-box">
            <span class="mem-stat-label">Best Streak</span>
            <span class="mem-stat-val">${bestStreak}</span>
          </div>
          <div class="mem-stat-box">
            <span class="mem-stat-label">High Score</span>
            <span class="mem-stat-val">${best}</span>
          </div>
        </div>

        <div class="wyr-result-actions">
          <button id="tf-retry-btn" class="btn-primary-arcade" type="button">Play Again</button>
          <button id="tf-hub-btn" class="btn-wyr-hub" type="button">Back to Hub</button>
        </div>
      </div>
    `;

    document.getElementById('tf-retry-btn').addEventListener('click', startRun);
    document.getElementById('tf-hub-btn').addEventListener('click', onBackToHub);
  }

  return {
    mount() {
      isMounted = true;
      startRun();
    },
    unmount() {
      isMounted = false;
      stopTimer();
    },
  };
}
