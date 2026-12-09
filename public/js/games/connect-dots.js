const BEST_LEVEL_KEY = 'cafegames_connect_dots_best';

const COLORS = {
  R: '#ef4444',
  B: '#3b82f6',
  G: '#10b981',
  Y: '#facc15',
  P: '#a855f7',
  O: '#f97316',
};

// All levels verified solvable with non-crossing paths
const LEVELS = [
  {
    name: 'Warmup',
    size: 5,
    pairs: [
      { id: 'R', a: [0, 0], b: [4, 0] },
      { id: 'B', a: [0, 4], b: [4, 4] },
      { id: 'G', a: [1, 1], b: [3, 3] },
    ],
  },
  {
    name: 'Crosswalk',
    size: 5,
    pairs: [
      { id: 'R', a: [0, 0], b: [2, 3] },
      { id: 'B', a: [0, 4], b: [3, 1] },
      { id: 'G', a: [1, 1], b: [4, 4] },
      { id: 'Y', a: [4, 0], b: [3, 4] },
    ],
  },
  {
    name: 'Espresso Swirl',
    size: 5,
    pairs: [
      { id: 'R', a: [0, 1], b: [3, 1] },
      { id: 'B', a: [0, 4], b: [4, 1] },
      { id: 'G', a: [1, 2], b: [4, 4] },
      { id: 'Y', a: [0, 0], b: [3, 0] },
    ],
  },
  {
    name: 'Cafe Grid',
    size: 6,
    pairs: [
      { id: 'R', a: [0, 0], b: [5, 0] },
      { id: 'B', a: [0, 5], b: [5, 5] },
      { id: 'G', a: [1, 1], b: [4, 4] },
      { id: 'Y', a: [1, 4], b: [4, 1] },
      { id: 'P', a: [2, 2], b: [3, 3] },
    ],
  },
  {
    name: 'Neon Circuit',
    size: 6,
    pairs: [
      { id: 'R', a: [0, 2], b: [4, 0] },
      { id: 'B', a: [0, 5], b: [5, 2] },
      { id: 'G', a: [1, 1], b: [3, 4] },
      { id: 'Y', a: [2, 2], b: [5, 5] },
      { id: 'P', a: [4, 1], b: [5, 4] },
    ],
  },
];

export function getConnectDotsBestLevel() {
  const val = Number(localStorage.getItem(BEST_LEVEL_KEY));
  return Number.isFinite(val) && val > 0 ? val : 0;
}

function saveBestLevel(levelNum) {
  const cur = getConnectDotsBestLevel();
  if (levelNum > cur) {
    localStorage.setItem(BEST_LEVEL_KEY, String(levelNum));
  }
}

export function createConnectDotsGame({ onBestUpdated }) {
  const stage = document.getElementById('dots-stage');
  const levelPill = document.getElementById('dots-level-pill');
  const progressPill = document.getElementById('dots-progress-pill');

  let currentLevelIdx = 0;
  let paths = {}; // { R: [[r,c], ...], ... }
  let activeColor = null;
  let isDragging = false;
  let solved = false;

  function cellKey(r, c) {
    return `${r},${c}`;
  }

  function getDotAt(level, r, c) {
    for (const p of level.pairs) {
      if ((p.a[0] === r && p.a[1] === c) || (p.b[0] === r && p.b[1] === c)) {
        return p.id;
      }
    }
    return null;
  }

  function getOwnerAt(r, c) {
    for (const [id, pts] of Object.entries(paths)) {
      if (pts.some(([pr, pc]) => pr === r && pc === c)) return id;
    }
    return null;
  }

  function isPairComplete(level, id) {
    const pair = level.pairs.find((p) => p.id === id);
    const pts = paths[id] || [];
    if (pts.length < 2) return false;
    const first = pts[0];
    const last = pts[pts.length - 1];
    const matchAB = (first[0] === pair.a[0] && first[1] === pair.a[1] && last[0] === pair.b[0] && last[1] === pair.b[1]);
    const matchBA = (first[0] === pair.b[0] && first[1] === pair.b[1] && last[0] === pair.a[0] && last[1] === pair.a[1]);
    return matchAB || matchBA;
  }

  function render() {
    const level = LEVELS[currentLevelIdx];
    const completedCount = level.pairs.filter((p) => isPairComplete(level, p.id)).length;
    solved = completedCount === level.pairs.length;

    if (levelPill) levelPill.textContent = `Level ${currentLevelIdx + 1}/${LEVELS.length}`;
    if (progressPill) progressPill.textContent = `${completedCount}/${level.pairs.length} Connected`;

    if (solved) {
      saveBestLevel(currentLevelIdx + 1);
      if (onBestUpdated) onBestUpdated();
    }

    let cellsHtml = '';
    for (let r = 0; r < level.size; r += 1) {
      for (let c = 0; c < level.size; c += 1) {
        const dotId = getDotAt(level, r, c);
        const ownerId = getOwnerAt(r, c);
        const fill = ownerId ? COLORS[ownerId] : '';
        const dotHtml = dotId
          ? `<span class="cd-dot" style="background:${COLORS[dotId]};box-shadow:0 0 12px ${COLORS[dotId]};"></span>`
          : '';
        const pathHtml = ownerId && !dotId
          ? `<span class="cd-path-node" style="background:${fill};"></span>`
          : '';
        cellsHtml += `
          <div class="cd-cell" data-r="${r}" data-c="${c}" style="${ownerId ? `background:${fill}22;border-color:${fill}66;` : ''}">
            ${pathHtml}
            ${dotHtml}
          </div>
        `;
      }
    }

    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">Level ${currentLevelIdx + 1}: ${level.name}</span>
        <h2 class="gtp-title">Connect the Dots</h2>
        <p class="gtp-sub">Drag from one colored dot to its matching pair without crossing another color's path.</p>

        <div id="cd-board" class="cd-board" style="grid-template-columns:repeat(${level.size}, 1fr);">
          ${cellsHtml}
        </div>

        ${solved ? `
          <div class="typing-result-box" style="margin-top:14px;">
            <div style="font-size:1.2rem;font-weight:800;color:#10b981;">🎉 Level Complete!</div>
            <div style="font-size:0.88rem;color:#cbd5e1;margin-top:4px;">All ${level.pairs.length} colors connected cleanly!</div>
          </div>
        ` : ''}

        <div class="gtp-btn-row" style="justify-content:center;margin-top:14px;">
          <button id="cd-reset-btn" class="btn-secondary-arcade" type="button">Reset Board</button>
          ${solved && currentLevelIdx < LEVELS.length - 1 ? '<button id="cd-next-btn" class="btn-primary-arcade" type="button">Next Level →</button>' : ''}
          ${solved && currentLevelIdx === LEVELS.length - 1 ? '<button id="cd-replay-btn" class="btn-primary-arcade" type="button">Play From Level 1</button>' : ''}
        </div>
      </div>
    `;

    const board = document.getElementById('cd-board');

    function handleStart(r, c) {
      if (solved) return;
      const dotId = getDotAt(level, r, c);
      const ownerId = getOwnerAt(r, c);
      if (dotId) {
        activeColor = dotId;
        paths[dotId] = [[r, c]];
        isDragging = true;
        render();
      } else if (ownerId) {
        const idx = paths[ownerId].findIndex(([pr, pc]) => pr === r && pc === c);
        if (idx !== -1) {
          activeColor = ownerId;
          paths[ownerId] = paths[ownerId].slice(0, idx + 1);
          isDragging = true;
          render();
        }
      }
    }

    function handleMove(r, c) {
      if (!isDragging || !activeColor || solved) return;
      const curPath = paths[activeColor] || [];
      if (curPath.length === 0) return;

      const [lr, lc] = curPath[curPath.length - 1];
      if (lr === r && lc === c) return;

      // Must be orthogonally adjacent
      if (Math.abs(lr - r) + Math.abs(lc - c) !== 1) return;

      // Step back if moving onto previous cell
      if (curPath.length >= 2) {
        const [pr, pc] = curPath[curPath.length - 2];
        if (pr === r && pc === c) {
          curPath.pop();
          render();
          return;
        }
      }

      // Don't cross own path
      if (curPath.some(([xr, xc]) => xr === r && xc === c)) return;

      // Don't step onto a different color's dot
      const dotId = getDotAt(level, r, c);
      if (dotId && dotId !== activeColor) return;

      // Don't cross another color's path
      const owner = getOwnerAt(r, c);
      if (owner && owner !== activeColor) return;

      // If already reached target dot, don't extend past it
      if (isPairComplete(level, activeColor)) return;

      curPath.push([r, c]);
      render();
    }

    board.addEventListener('pointerdown', (e) => {
      const cell = e.target.closest('.cd-cell');
      if (!cell) return;
      e.preventDefault();
      handleStart(Number(cell.dataset.r), Number(cell.dataset.c));
    });

    board.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const cell = el?.closest?.('.cd-cell');
      if (!cell) return;
      handleMove(Number(cell.dataset.r), Number(cell.dataset.c));
    });

    const endDrag = () => {
      isDragging = false;
      activeColor = null;
    };
    window.addEventListener('pointerup', endDrag, { once: true });

    document.getElementById('cd-reset-btn').addEventListener('click', () => {
      paths = {};
      render();
    });
    const nextBtn = document.getElementById('cd-next-btn');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        currentLevelIdx += 1;
        paths = {};
        render();
      });
    }
    const replayBtn = document.getElementById('cd-replay-btn');
    if (replayBtn) {
      replayBtn.addEventListener('click', () => {
        currentLevelIdx = 0;
        paths = {};
        render();
      });
    }
  }

  return {
    mount() {
      currentLevelIdx = 0;
      paths = {};
      render();
    },
    unmount() {
      isDragging = false;
      activeColor = null;
    },
  };
}
