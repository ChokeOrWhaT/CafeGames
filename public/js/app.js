import { createReactionTimeGame, getPersonalBest } from './games/reaction-time.js';
import { createWouldYouRatherGame } from './games/would-you-rather.js';
import { createMemoryMasterGame, getMemoryBestSeq } from './games/memory-master.js';
import { createGuessTheSoundGame, getSoundBestScore } from './games/guess-the-sound.js';
import { createTrueOrFalseGame, getTfBestScore } from './games/true-or-false.js';
import { createDontPressButtonGame, getDnbBestScore } from './games/dont-press-button.js';
import { createGuessThePersonGame } from './games/guess-the-person.js';
import { createGuessTheNumberGame } from './games/guess-the-number.js';
import { createNeverHaveIEverGame } from './games/never-have-i-ever.js';
import { createGuessTheSpyGame } from './games/guess-the-spy.js';
import { createTruthAndDareGame } from './games/truth-and-dare.js';
import { createMpNhieGame } from './games/mp-nhie.js';
import { createTypingSpeedGame, getTypingBestWpm } from './games/typing-speed.js';
import { createConnectDotsGame, getConnectDotsBestLevel } from './games/connect-dots.js';
import { createMazeEscapeGame, getMazeBestTime } from './games/maze-escape.js';
import { createOneLinePuzzleGame, getOneLineBestLevel } from './games/one-line-puzzle.js';
import { createRockPaperScissorsGame } from './games/rock-paper-scissors.js';
import { createTicTacToeGame } from './games/tic-tac-toe.js';
import { createDotsAndBoxesGame } from './games/dots-and-boxes.js';
import { createTapRaceGame } from './games/tap-race.js';
import { createWordAssociationGame } from './games/word-association.js';
import { createDrawAndGuessGame } from './games/draw-and-guess.js';
import { initLeaderboard } from './components/leaderboard.js';
import { initBg3D } from './bg-3d.js';

const PLAYER_NAME_KEY = 'cafegames_player_name';

// Multi-cafe detection (/c/<slug> or ?cafe=<slug>)
const pathCafeMatch = window.location.pathname.match(/^\/c\/([a-zA-Z0-9_-]+)/);
const queryCafe = new URLSearchParams(window.location.search).get('cafe');
const CAFE_SLUG = (pathCafeMatch ? pathCafeMatch[1] : queryCafe || 'default').toLowerCase();

// Automatically scope all /api/ requests to the active cafe
const _origFetch = window.fetch.bind(window);
window.fetch = (input, init = {}) => {
  const reqUrl = typeof input === 'string' ? input : input?.url || '';
  if (reqUrl.startsWith('/api/')) {
    const headers = new Headers(init.headers || (typeof input !== 'string' ? input.headers : undefined));
    if (!headers.has('X-Cafe-Slug')) {
      headers.set('X-Cafe-Slug', CAFE_SLUG);
    }
    return _origFetch(input, { ...init, headers });
  }
  return _origFetch(input, init);
};

const hubView = document.getElementById('hub-view');
const reactionView = document.getElementById('reaction-view');
const wyrView = document.getElementById('wyr-view');
const memoryView = document.getElementById('memory-view');
const soundView = document.getElementById('sound-view');
const tfView = document.getElementById('tf-view');
const dnbView = document.getElementById('dnb-view');
const gtpView = document.getElementById('gtp-view');
const gtnView = document.getElementById('gtn-view');
const nhieView = document.getElementById('nhie-view');
const spyView = document.getElementById('spy-view');
const tdView = document.getElementById('td-view');
const mpNhieView = document.getElementById('mp-nhie-view');
const launchReactionCard = document.getElementById('launch-reaction-time');
const launchWyrCard = document.getElementById('launch-wyr');
const launchMemoryCard = document.getElementById('launch-memory');
const launchSoundCard = document.getElementById('launch-sound');
const launchTfCard = document.getElementById('launch-tf');
const launchDnbCard = document.getElementById('launch-dnb');
const launchGtpCard = document.getElementById('launch-gtp');
const launchGtnCard = document.getElementById('launch-gtn');
const launchNhieCard = document.getElementById('launch-nhie');
const launchSpyCard = document.getElementById('launch-spy');
const launchTdCard = document.getElementById('launch-td');
const launchMpNhieCard = document.getElementById('launch-mp-nhie');
const backToHubBtn = document.getElementById('back-to-hub-btn');
const wyrBackBtn = document.getElementById('wyr-back-btn');
const memoryBackBtn = document.getElementById('memory-back-btn');
const soundBackBtn = document.getElementById('sound-back-btn');
const tfBackBtn = document.getElementById('tf-back-btn');
const dnbBackBtn = document.getElementById('dnb-back-btn');
const gtpBackBtn = document.getElementById('gtp-back-btn');
const gtnBackBtn = document.getElementById('gtn-back-btn');
const nhieBackBtn = document.getElementById('nhie-back-btn');
const spyBackBtn = document.getElementById('spy-back-btn');
const tdBackBtn = document.getElementById('td-back-btn');
const mpNhieBackBtn = document.getElementById('mp-nhie-back-btn');
const hubLeaderboardBtn = document.getElementById('hub-leaderboard-btn');
const openLeaderboardBtn = document.getElementById('open-leaderboard-btn');
const hubBestPill = document.getElementById('hub-best-pill');
const hubMemoryPill = document.getElementById('hub-memory-pill');
const hubSoundPill = document.getElementById('hub-sound-pill');
const hubTfPill = document.getElementById('hub-tf-pill');
const hubDnbPill = document.getElementById('hub-dnb-pill');

const playerPillBtn = document.getElementById('player-pill-btn');
const playerNameDisplay = document.getElementById('player-name-display');
const nameModal = document.getElementById('name-modal');
const nameBackdrop = document.getElementById('name-backdrop');
const closeNameBtn = document.getElementById('close-name-btn');
const nameForm = document.getElementById('name-form');
const nameInput = document.getElementById('name-input');

const modeTabs = Array.from(document.querySelectorAll('.mode-tab'));
const modePanels = Array.from(document.querySelectorAll('.mode-panel'));

function getPlayerName() {
  return localStorage.getItem(PLAYER_NAME_KEY) || 'Guest';
}

function setPlayerName(name) {
  const clean = name.trim().slice(0, 24) || 'Guest';
  localStorage.setItem(PLAYER_NAME_KEY, clean);
  playerNameDisplay.textContent = clean;
}

function refreshBestDisplay(bestMs = getPersonalBest()) {
  if (hubBestPill) {
    const currentBest = bestMs || getPersonalBest();
    hubBestPill.textContent = currentBest ? `Best: ${currentBest} ms` : 'Best: --';
  }
  if (hubMemoryPill) {
    const memBest = getMemoryBestSeq();
    hubMemoryPill.textContent = memBest ? `Best: ${memBest}` : 'Best: 0';
  }
  if (hubSoundPill) {
    const sndBest = getSoundBestScore();
    hubSoundPill.textContent = sndBest ? `Best: ${sndBest}` : 'Best: 0';
  }
  if (hubTfPill) {
    const tfBest = getTfBestScore();
    hubTfPill.textContent = tfBest ? `Best: ${tfBest}` : 'Best: 0';
  }
  if (hubDnbPill) {
    const dnbBest = getDnbBestScore();
    hubDnbPill.textContent = dnbBest ? `Best: ${dnbBest}` : 'Best: 0';
  }
  const hubTypingPill = document.getElementById('hub-typing-pill');
  if (hubTypingPill) {
    const wpm = getTypingBestWpm();
    hubTypingPill.textContent = `Best: ${wpm} WPM`;
  }
  const hubDotsPill = document.getElementById('hub-dots-pill');
  if (hubDotsPill) {
    hubDotsPill.textContent = `Lvl ${getConnectDotsBestLevel()}`;
  }
  const hubMazePill = document.getElementById('hub-maze-pill');
  if (hubMazePill) {
    const t = getMazeBestTime();
    hubMazePill.textContent = t ? `Best: ${t}s` : 'Best: --';
  }
  const hubOneLinePill = document.getElementById('hub-oneline-pill');
  if (hubOneLinePill) {
    hubOneLinePill.textContent = `Lvl ${getOneLineBestLevel()}`;
  }
}

const leaderboard = initLeaderboard({
  getPlayerName,
  getPersonalBest,
});

const reactionGame = createReactionTimeGame({
  getPlayerName,
  onBestUpdated: (ms) => refreshBestDisplay(ms),
  onOpenLeaderboard: () => leaderboard.open(),
});

const wyrGame = createWouldYouRatherGame({
  onBackToHub: () => showHub(),
});

const memoryGame = createMemoryMasterGame({
  onBackToHub: () => showHub(),
  onBestUpdated: () => refreshBestDisplay(),
});

const soundGame = createGuessTheSoundGame({
  onBackToHub: () => showHub(),
  onBestUpdated: () => refreshBestDisplay(),
});

const tfGame = createTrueOrFalseGame({
  onBackToHub: () => showHub(),
  onBestUpdated: () => refreshBestDisplay(),
});

const dnbGame = createDontPressButtonGame({
  onBackToHub: () => showHub(),
  onBestUpdated: () => refreshBestDisplay(),
});

const gtpGame = createGuessThePersonGame({
  onBackToHub: () => showHub(),
});

const gtnGame = createGuessTheNumberGame({
  onBackToHub: () => showHub(),
});

const nhieGame = createNeverHaveIEverGame({
  onBackToHub: () => showHub(),
});

const spyGame = createGuessTheSpyGame({
  onBackToHub: () => showHub(),
});

const tdGame = createTruthAndDareGame({
  onBackToHub: () => showHub(),
});

const mpNhieGame = createMpNhieGame({
  onBackToHub: () => showHub(),
});

const extraGames = [
  { cardId: 'launch-typing', viewId: 'typing-view', backId: 'typing-back-btn', game: createTypingSpeedGame({ onBackToHub: () => showHub(), onBestUpdated: () => refreshBestDisplay() }) },
  { cardId: 'launch-dots', viewId: 'dots-view', backId: 'dots-back-btn', game: createConnectDotsGame({ onBestUpdated: () => refreshBestDisplay() }) },
  { cardId: 'launch-maze', viewId: 'maze-view', backId: 'maze-back-btn', game: createMazeEscapeGame({ onBestUpdated: () => refreshBestDisplay() }) },
  { cardId: 'launch-oneline', viewId: 'oneline-view', backId: 'oneline-back-btn', game: createOneLinePuzzleGame({ onBestUpdated: () => refreshBestDisplay() }) },
  { cardId: 'launch-rps', viewId: 'rps-view', backId: 'rps-back-btn', game: createRockPaperScissorsGame({ getPlayerName }) },
  { cardId: 'launch-ttt', viewId: 'ttt-view', backId: 'ttt-back-btn', game: createTicTacToeGame({ getPlayerName }) },
  { cardId: 'launch-dab', viewId: 'dab-view', backId: 'dab-back-btn', game: createDotsAndBoxesGame({ getPlayerName }) },
  { cardId: 'launch-tap', viewId: 'tap-view', backId: 'tap-back-btn', game: createTapRaceGame({ getPlayerName }) },
  { cardId: 'launch-wa', viewId: 'wa-view', backId: 'wa-back-btn', game: createWordAssociationGame({ getPlayerName }) },
  { cardId: 'launch-dag', viewId: 'dag-view', backId: 'dag-back-btn', game: createDrawAndGuessGame({ getPlayerName }) },
];

function pushGameHistory() {
  try {
    if (window.history.state?.cafegamesView !== 'game') {
      window.history.pushState({ cafegamesView: 'game' }, '');
    }
  } catch {
    // ignore history restrictions
  }
}

window.addEventListener('popstate', () => {
  if (!hubView.classList.contains('active')) {
    showHub(true);
  }
});

function showHub(fromPopstate = false) {
  if (!fromPopstate && window.history.state?.cafegamesView === 'game') {
    try {
      window.history.replaceState({ cafegamesView: 'hub' }, '');
    } catch {
      // ignore
    }
  }
  reactionGame.unmount();
  wyrGame.unmount();
  memoryGame.unmount();
  soundGame.unmount();
  tfGame.unmount();
  dnbGame.unmount();
  gtpGame.unmount();
  gtnGame.unmount();
  nhieGame.unmount();
  spyGame.unmount();
  tdGame.unmount();
  mpNhieGame.unmount();
  extraGames.forEach(({ viewId, game }) => {
    game.unmount();
    const v = document.getElementById(viewId);
    if (v) {
      v.classList.remove('active');
      v.setAttribute('aria-hidden', 'true');
    }
  });
  reactionView.classList.remove('active');
  reactionView.setAttribute('aria-hidden', 'true');
  wyrView.classList.remove('active');
  wyrView.setAttribute('aria-hidden', 'true');
  memoryView.classList.remove('active');
  memoryView.setAttribute('aria-hidden', 'true');
  soundView.classList.remove('active');
  soundView.setAttribute('aria-hidden', 'true');
  tfView.classList.remove('active');
  tfView.setAttribute('aria-hidden', 'true');
  dnbView.classList.remove('active');
  dnbView.setAttribute('aria-hidden', 'true');
  gtpView.classList.remove('active');
  gtpView.setAttribute('aria-hidden', 'true');
  gtnView.classList.remove('active');
  gtnView.setAttribute('aria-hidden', 'true');
  nhieView.classList.remove('active');
  nhieView.setAttribute('aria-hidden', 'true');
  spyView.classList.remove('active');
  spyView.setAttribute('aria-hidden', 'true');
  tdView.classList.remove('active');
  tdView.setAttribute('aria-hidden', 'true');
  mpNhieView.classList.remove('active');
  mpNhieView.setAttribute('aria-hidden', 'true');
  hubView.classList.add('active');
  refreshBestDisplay();
}

function showReactionGame() {
  hubView.classList.remove('active');
  reactionView.classList.add('active');
  reactionView.setAttribute('aria-hidden', 'false');
  reactionGame.mount();
}

function showWyrGame() {
  hubView.classList.remove('active');
  wyrView.classList.add('active');
  wyrView.setAttribute('aria-hidden', 'false');
  wyrGame.mount();
}

function showMemoryGame() {
  hubView.classList.remove('active');
  memoryView.classList.add('active');
  memoryView.setAttribute('aria-hidden', 'false');
  memoryGame.mount();
}

function showSoundGame() {
  hubView.classList.remove('active');
  soundView.classList.add('active');
  soundView.setAttribute('aria-hidden', 'false');
  soundGame.mount();
}

function showTfGame() {
  hubView.classList.remove('active');
  tfView.classList.add('active');
  tfView.setAttribute('aria-hidden', 'false');
  tfGame.mount();
}

function showDnbGame() {
  hubView.classList.remove('active');
  dnbView.classList.add('active');
  dnbView.setAttribute('aria-hidden', 'false');
  dnbGame.mount();
}

function showGtpGame() {
  hubView.classList.remove('active');
  gtpView.classList.add('active');
  gtpView.setAttribute('aria-hidden', 'false');
  gtpGame.mount();
}

function showGtnGame() {
  hubView.classList.remove('active');
  gtnView.classList.add('active');
  gtnView.setAttribute('aria-hidden', 'false');
  gtnGame.mount();
}

function showNhieGame() {
  hubView.classList.remove('active');
  nhieView.classList.add('active');
  nhieView.setAttribute('aria-hidden', 'false');
  nhieGame.mount();
}

function showSpyGame() {
  hubView.classList.remove('active');
  spyView.classList.add('active');
  spyView.setAttribute('aria-hidden', 'false');
  spyGame.mount();
}

function showTdGame() {
  hubView.classList.remove('active');
  tdView.classList.add('active');
  tdView.setAttribute('aria-hidden', 'false');
  tdGame.mount();
}

function showMpNhieGame() {
  hubView.classList.remove('active');
  mpNhieView.classList.add('active');
  mpNhieView.setAttribute('aria-hidden', 'false');
  mpNhieGame.mount();
}

// Hub navigation
launchReactionCard.addEventListener('click', (e) => {
  if (e.target.closest('#hub-leaderboard-btn')) return;
  showReactionGame();
});

launchReactionCard.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    showReactionGame();
  }
});

launchWyrCard.addEventListener('click', showWyrGame);
launchWyrCard.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    showWyrGame();
  }
});

launchMemoryCard.addEventListener('click', showMemoryGame);
launchMemoryCard.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    showMemoryGame();
  }
});

launchSoundCard.addEventListener('click', showSoundGame);
launchSoundCard.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    showSoundGame();
  }
});

launchTfCard.addEventListener('click', showTfGame);
launchTfCard.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    showTfGame();
  }
});

launchDnbCard.addEventListener('click', showDnbGame);
launchDnbCard.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    showDnbGame();
  }
});

launchGtpCard.addEventListener('click', showGtpGame);
launchGtpCard.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    showGtpGame();
  }
});

launchGtnCard.addEventListener('click', showGtnGame);
launchGtnCard.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    showGtnGame();
  }
});

launchNhieCard.addEventListener('click', showNhieGame);
launchNhieCard.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    showNhieGame();
  }
});

launchSpyCard.addEventListener('click', showSpyGame);
launchSpyCard.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    showSpyGame();
  }
});

launchTdCard.addEventListener('click', showTdGame);
launchTdCard.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    showTdGame();
  }
});

launchMpNhieCard.addEventListener('click', showMpNhieGame);
launchMpNhieCard.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    showMpNhieGame();
  }
});

backToHubBtn.addEventListener('click', showHub);
wyrBackBtn.addEventListener('click', showHub);
memoryBackBtn.addEventListener('click', showHub);
soundBackBtn.addEventListener('click', showHub);
tfBackBtn.addEventListener('click', showHub);
dnbBackBtn.addEventListener('click', showHub);
gtpBackBtn.addEventListener('click', showHub);
gtnBackBtn.addEventListener('click', showHub);
nhieBackBtn.addEventListener('click', showHub);
spyBackBtn.addEventListener('click', showHub);
tdBackBtn.addEventListener('click', showHub);
mpNhieBackBtn.addEventListener('click', showHub);

extraGames.forEach(({ cardId, viewId, backId, game }) => {
  const card = document.getElementById(cardId);
  const view = document.getElementById(viewId);
  const back = document.getElementById(backId);
  const open = () => {
    if (!view) return;
    pushGameHistory();
    hubView.classList.remove('active');
    view.classList.add('active');
    view.setAttribute('aria-hidden', 'false');
    game.mount();
  };
  if (card) {
    card.addEventListener('click', open);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open();
      }
    });
  }
  if (back) back.addEventListener('click', showHub);
});
hubLeaderboardBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  leaderboard.open();
});
openLeaderboardBtn.addEventListener('click', () => leaderboard.open());

// Mode tabs
modeTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    const targetMode = tab.dataset.mode;
    modeTabs.forEach((t) => t.classList.remove('active'));
    modePanels.forEach((p) => p.classList.remove('active'));
    tab.classList.add('active');
    const panel = document.querySelector(`.mode-panel[data-panel="${targetMode}"]`);
    if (panel) panel.classList.add('active');
  });
});

// Player name modal
function openNameModal() {
  nameInput.value = getPlayerName() === 'Guest' ? '' : getPlayerName();
  nameModal.classList.remove('hidden');
  setTimeout(() => nameInput.focus(), 40);
}

function closeNameModal() {
  nameModal.classList.add('hidden');
}

playerPillBtn.addEventListener('click', openNameModal);
closeNameBtn.addEventListener('click', closeNameModal);
nameBackdrop.addEventListener('click', closeNameModal);

nameForm.addEventListener('submit', (e) => {
  e.preventDefault();
  setPlayerName(nameInput.value);
  closeNameModal();
});

const geoGate = document.getElementById('geofence-gate');
const geoTitle = document.getElementById('geo-title');
const geoStatus = document.getElementById('geo-status');
const geoRetryBtn = document.getElementById('geo-retry-btn');

let geoExpiryTimer = null;

function getGeoSessionKey() {
  return `cafegames_geo_session_${CAFE_SLUG}`;
}

function getValidGeoSession() {
  try {
    const raw = localStorage.getItem(getGeoSessionKey());
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && Number(parsed.expiresAt) > Date.now()) {
      return parsed;
    }
    localStorage.removeItem(getGeoSessionKey());
  } catch {
    // ignore storage errors
  }
  return null;
}

function scheduleGeoExpiry(cafe, expiresAt) {
  if (geoExpiryTimer) clearTimeout(geoExpiryTimer);
  const msLeft = Math.max(0, expiresAt - Date.now());
  geoExpiryTimer = setTimeout(() => {
    localStorage.removeItem(getGeoSessionKey());
    enforceGeofence(cafe);
  }, msLeft);
}

function verifyCafeLocation(cafe) {
  if (!geoGate || !geoStatus || !geoRetryBtn) return;
  if (!navigator.geolocation) {
    geoStatus.textContent = 'Location is not supported by this browser. Please open in Chrome or Safari.';
    geoRetryBtn.disabled = false;
    return;
  }

  geoRetryBtn.disabled = true;
  geoRetryBtn.textContent = 'Checking location...';
  geoStatus.textContent = `Checking that you're near ${cafe.name} to start your 2-hour play session...`;

  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      try {
        const res = await fetch('/api/cafe/verify-location', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          }),
        });
        const data = await res.json();
        if (res.ok && data.allowed) {
          if (data.expiresAt) {
            localStorage.setItem(getGeoSessionKey(), JSON.stringify({ expiresAt: data.expiresAt }));
            scheduleGeoExpiry(cafe, data.expiresAt);
          }
          geoGate.classList.add('hidden');
          return;
        }
        geoStatus.textContent = data.error || `You appear to be outside ${cafe.name}. Visit the cafe to play!`;
      } catch {
        geoStatus.textContent = 'Could not verify location. Please check your internet and try again.';
      } finally {
        geoRetryBtn.disabled = false;
        geoRetryBtn.textContent = 'Try Again';
      }
    },
    (err) => {
      geoRetryBtn.disabled = false;
      geoRetryBtn.textContent = 'Allow Location & Retry';
      if (err && err.code === 1) {
        geoStatus.textContent = `Location permission is required to verify you're at ${cafe.name}. Please allow location access and tap retry.`;
      } else {
        geoStatus.textContent = 'Could not get GPS signal. Please turn on location services and tap retry.';
      }
    },
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
  );
}

function enforceGeofence(cafe) {
  if (!cafe || !cafe.geofenceEnabled || !geoGate) return;
  const session = getValidGeoSession();
  if (session) {
    geoGate.classList.add('hidden');
    scheduleGeoExpiry(cafe, session.expiresAt);
    return;
  }
  if (geoTitle) geoTitle.textContent = `Welcome to ${cafe.name}`;
  geoGate.classList.remove('hidden');
  if (geoRetryBtn) {
    geoRetryBtn.onclick = () => verifyCafeLocation(cafe);
  }
  verifyCafeLocation(cafe);
}

async function loadCafeBranding() {
  try {
    const res = await fetch(`/api/cafe?cafe=${encodeURIComponent(CAFE_SLUG)}`);
    const data = await res.json();
    const cafe = data.cafe || data.fallback;
    if (!cafe) return;

    const titleEl = document.querySelector('.brand-title');
    const subEl = document.querySelector('.brand-subtitle');
    const iconEl = document.querySelector('.brand-icon');
    if (titleEl && cafe.name) titleEl.textContent = cafe.name;
    if (subEl && cafe.tagline) subEl.textContent = cafe.tagline;
    if (cafe.name) {
      document.title = `${cafe.name} — ${cafe.tagline || 'Play While You Wait'}`;
    }
    if (cafe.accentColor && /^#[0-9a-fA-F]{6}$/.test(cafe.accentColor)) {
      document.documentElement.style.setProperty('--neon-purple', cafe.accentColor);
    }
    if (iconEl && cafe.logoUrl) {
      const img = document.createElement('img');
      img.src = cafe.logoUrl;
      img.alt = `${cafe.name} logo`;
      img.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:inherit;';
      img.onerror = () => img.remove();
      iconEl.innerHTML = '';
      iconEl.appendChild(img);
    }
    enforceGeofence(cafe);
  } catch {
    // Keep default branding if offline
  }
}

// Init
setPlayerName(getPlayerName());
refreshBestDisplay();
initBg3D();
loadCafeBranding();
