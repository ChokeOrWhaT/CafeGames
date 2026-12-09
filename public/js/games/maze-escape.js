const BEST_TIME_KEY = 'cafegames_maze_best_sec';

export function getMazeBestTime() {
  const val = Number(localStorage.getItem(BEST_TIME_KEY));
  return Number.isFinite(val) && val > 0 ? val : 0;
}

function saveBestTime(sec) {
  const cur = getMazeBestTime();
  if (!cur || sec < cur) {
    localStorage.setItem(BEST_TIME_KEY, String(sec));
    return true;
  }
  return false;
}

function generateMaze(size) {
  // Odd dimensions: walls on even/odd boundaries, cells on odd indices
  const grid = Array.from({ length: size }, () => Array(size).fill(1));
  const dirs = [
    [0, -2],
    [2, 0],
    [0, 2],
    [-2, 0],
  ];

  function carve(r, c) {
    grid[r][c] = 0;
    const shuffled = [...dirs].sort(() => Math.random() - 0.5);
    for (const [dr, dc] of shuffled) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr > 0 && nr < size - 1 && nc > 0 && nc < size - 1 && grid[nr][nc] === 1) {
        grid[r + dr / 2][c + dc / 2] = 0;
        carve(nr, nc);
      }
    }
  }

  carve(1, 1);
  return {
    grid,
    start: [1, 1],
    exit: [size - 2, size - 2],
  };
}

export function createMazeEscapeGame({ onBestUpdated }) {
  const stage = document.getElementById('maze-stage');
  const timePill = document.getElementById('maze-time-pill');
  const bestPill = document.getElementById('maze-best-pill');

  let size = 11;
  let maze = null;
  let player = [1, 1];
  let moves = 0;
  let startedAt = null;
  let timerId = null;
  let won = false;
  let keyHandler = null;

  function stopTimer() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function detachKeys() {
    if (keyHandler) {
      window.removeEventListener('keydown', keyHandler);
      keyHandler = null;
    }
  }

  function startNewMaze(newSize = size) {
    stopTimer();
    size = newSize;
    maze = generateMaze(size);
    player = [...maze.start];
    moves = 0;
    startedAt = null;
    won = false;

    if (timePill) timePill.textContent = '0.0s';
    const best = getMazeBestTime();
    if (bestPill) bestPill.textContent = best ? `Best: ${best}s` : 'Best: --';

    renderUI();
    drawCanvas();
  }

  function movePlayer(dr, dc) {
    if (won || !maze) return;
    const nr = player[0] + dr;
    const nc = player[1] + dc;
    if (nr < 0 || nr >= size || nc < 0 || nc >= size) return;
    if (maze.grid[nr][nc] === 1) return;

    if (!startedAt) {
      startedAt = Date.now();
      timerId = setInterval(() => {
        if (!startedAt || won) return;
        const sec = ((Date.now() - startedAt) / 1000).toFixed(1);
        if (timePill) timePill.textContent = `${sec}s`;
      }, 100);
    }

    player = [nr, nc];
    moves += 1;
    const movesEl = document.getElementById('maze-moves-count');
    if (movesEl) movesEl.textContent = String(moves);
    drawCanvas();

    if (nr === maze.exit[0] && nc === maze.exit[1]) {
      won = true;
      stopTimer();
      const elapsed = Number(((Date.now() - startedAt) / 1000).toFixed(1));
      if (timePill) timePill.textContent = `${elapsed}s`;
      const isNew = saveBestTime(elapsed);
      if (bestPill) bestPill.textContent = `Best: ${getMazeBestTime()}s`;
      if (onBestUpdated) onBestUpdated();

      const msgEl = document.getElementById('maze-win-msg');
      if (msgEl) {
        msgEl.className = 'typing-result-box';
        msgEl.innerHTML = `
          <div style="font-size:1.25rem;font-weight:800;color:#10b981;">🏁 Escaped in ${elapsed}s! ${isNew ? '🏆 New Best!' : ''}</div>
          <div style="font-size:0.88rem;color:#cbd5e1;margin-top:4px;">Moves: ${moves}</div>
        `;
      }
    }
  }

  function drawCanvas() {
    const canvas = document.getElementById('maze-canvas');
    if (!canvas || !maze) return;
    const ctx = canvas.getContext('2d');
    const pxSize = canvas.width;
    const cell = pxSize / size;

    ctx.fillStyle = '#0a0616';
    ctx.fillRect(0, 0, pxSize, pxSize);

    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        if (maze.grid[r][c] === 1) {
          ctx.fillStyle = '#2e1b5b';
          ctx.fillRect(c * cell, r * cell, cell + 0.5, cell + 0.5);
        }
      }
    }

    // Exit portal
    const [er, ec] = maze.exit;
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc((ec + 0.5) * cell, (er + 0.5) * cell, cell * 0.34, 0, Math.PI * 2);
    ctx.fill();

    // Player orb
    const [pr, pc] = player;
    ctx.fillStyle = '#facc15';
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc((pc + 0.5) * cell, (pr + 0.5) * cell, cell * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  function renderUI() {
    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <div class="maze-size-row">
          <button class="btn-ghost-sm ${size === 9 ? 'active-chip' : ''}" data-sz="9" type="button">Easy 9×9</button>
          <button class="btn-ghost-sm ${size === 11 ? 'active-chip' : ''}" data-sz="11" type="button">Medium 11×11</button>
          <button class="btn-ghost-sm ${size === 15 ? 'active-chip' : ''}" data-sz="15" type="button">Hard 15×15</button>
        </div>

        <p class="gtp-sub" style="margin:6px 0 10px;">Guide the gold orb to the green exit. Use Arrow keys, WASD, swipe, or D-pad.</p>

        <canvas id="maze-canvas" class="maze-canvas" width="330" height="330"></canvas>

        <div class="typing-stats-row" style="margin-top:10px;">
          <span class="pill-stat">Moves: <strong id="maze-moves-count">0</strong></span>
        </div>

        <div id="maze-win-msg" class="hidden"></div>

        <div class="maze-dpad" aria-label="Maze controls">
          <button class="dpad-btn dpad-up" data-dr="-1" data-dc="0" type="button">▲</button>
          <button class="dpad-btn dpad-left" data-dr="0" data-dc="-1" type="button">◀</button>
          <button class="dpad-btn dpad-down" data-dr="1" data-dc="0" type="button">▼</button>
          <button class="dpad-btn dpad-right" data-dr="0" data-dc="1" type="button">▶</button>
        </div>

        <button id="maze-new-btn" class="btn-secondary-arcade" type="button" style="margin-top:10px;">New Maze</button>
      </div>
    `;

    stage.querySelectorAll('[data-sz]').forEach((btn) => {
      btn.addEventListener('click', () => startNewMaze(Number(btn.dataset.sz)));
    });

    stage.querySelectorAll('.dpad-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        movePlayer(Number(btn.dataset.dr), Number(btn.dataset.dc));
      });
    });

    const canvas = document.getElementById('maze-canvas');
    let sx = 0;
    let sy = 0;
    canvas.addEventListener('touchstart', (e) => {
      const t = e.touches[0];
      sx = t.clientX;
      sy = t.clientY;
    }, { passive: true });
    canvas.addEventListener('touchend', (e) => {
      const t = e.changedTouches[0];
      const dx = t.clientX - sx;
      const dy = t.clientY - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
      if (Math.abs(dx) > Math.abs(dy)) {
        movePlayer(0, dx > 0 ? 1 : -1);
      } else {
        movePlayer(dy > 0 ? 1 : -1, 0);
      }
    }, { passive: true });

    document.getElementById('maze-new-btn').addEventListener('click', () => startNewMaze(size));
  }

  return {
    mount() {
      detachKeys();
      keyHandler = (e) => {
        if (['ArrowUp', 'w', 'W'].includes(e.key)) { e.preventDefault(); movePlayer(-1, 0); }
        else if (['ArrowDown', 's', 'S'].includes(e.key)) { e.preventDefault(); movePlayer(1, 0); }
        else if (['ArrowLeft', 'a', 'A'].includes(e.key)) { e.preventDefault(); movePlayer(0, -1); }
        else if (['ArrowRight', 'd', 'D'].includes(e.key)) { e.preventDefault(); movePlayer(0, 1); }
      };
      window.addEventListener('keydown', keyHandler);
      startNewMaze(size);
    },
    unmount() {
      stopTimer();
      detachKeys();
    },
  };
}
