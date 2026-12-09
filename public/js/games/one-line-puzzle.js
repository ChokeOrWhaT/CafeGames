const BEST_LEVEL_KEY = 'cafegames_oneline_best';

// All graphs have an Eulerian path (0 or 2 odd-degree vertices)
const LEVELS = [
  {
    name: 'The House',
    nodes: [
      [150, 40],  // 0 roof peak
      [75, 115],  // 1 top-left
      [225, 115], // 2 top-right
      [75, 235],  // 3 bottom-left
      [225, 235], // 4 bottom-right
    ],
    edges: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [1, 4], [2, 3]],
  },
  {
    name: 'Bowtie',
    nodes: [
      [60, 70],
      [60, 220],
      [150, 145],
      [240, 70],
      [240, 220],
    ],
    edges: [[0, 1], [0, 2], [1, 2], [2, 3], [2, 4], [3, 4]],
  },
  {
    name: 'Diamond Crown',
    nodes: [
      [150, 35],
      [60, 130],
      [240, 130],
      [95, 235],
      [205, 235],
      [150, 130],
    ],
    edges: [[0, 1], [0, 2], [0, 5], [1, 5], [2, 5], [1, 3], [2, 4], [3, 4], [3, 5], [4, 5]],
  },
  {
    name: 'Pentagram Star',
    nodes: [
      [150, 35],
      [250, 110],
      [212, 230],
      [88, 230],
      [50, 110],
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [0, 2], [2, 4], [4, 1], [1, 3], [3, 0]],
  },
  {
    name: 'Double Box',
    nodes: [
      [55, 60],
      [150, 60],
      [245, 60],
      [55, 220],
      [150, 220],
      [245, 220],
    ],
    edges: [[0, 1], [1, 2], [3, 4], [4, 5], [0, 3], [1, 4], [2, 5], [0, 4], [1, 5]],
  },
];

export function getOneLineBestLevel() {
  const val = Number(localStorage.getItem(BEST_LEVEL_KEY));
  return Number.isFinite(val) && val > 0 ? val : 0;
}

function saveBestLevel(num) {
  const cur = getOneLineBestLevel();
  if (num > cur) {
    localStorage.setItem(BEST_LEVEL_KEY, String(num));
  }
}

export function createOneLinePuzzleGame({ onBestUpdated }) {
  const stage = document.getElementById('oneline-stage');
  const levelPill = document.getElementById('oneline-level-pill');
  const edgesPill = document.getElementById('oneline-edges-pill');

  let levelIdx = 0;
  let pathNodes = [];
  let usedEdges = []; // array of "min-max"

  function edgeKey(a, b) {
    return a < b ? `${a}-${b}` : `${b}-${a}`;
  }

  function render() {
    const level = LEVELS[levelIdx];
    const totalEdges = level.edges.length;
    const solved = usedEdges.length === totalEdges;

    if (levelPill) levelPill.textContent = `Level ${levelIdx + 1}/${LEVELS.length}`;
    if (edgesPill) edgesPill.textContent = `${usedEdges.length}/${totalEdges} Lines`;

    if (solved) {
      saveBestLevel(levelIdx + 1);
      if (onBestUpdated) onBestUpdated();
    }

    const currentNode = pathNodes.length > 0 ? pathNodes[pathNodes.length - 1] : null;

    const edgesSvg = level.edges.map(([a, b]) => {
      const [x1, y1] = level.nodes[a];
      const [x2, y2] = level.nodes[b];
      const isUsed = usedEdges.includes(edgeKey(a, b));
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"
        stroke="${isUsed ? '#10b981' : 'rgba(168, 85, 247, 0.35)'}"
        stroke-width="${isUsed ? 7 : 5}"
        stroke-linecap="round" />`;
    }).join('');

    const nodesSvg = level.nodes.map(([x, y], idx) => {
      const isCurrent = idx === currentNode;
      const isVisited = pathNodes.includes(idx);
      const isReachable = currentNode === null
        || (level.edges.some(([a, b]) => (a === currentNode && b === idx) || (b === currentNode && a === idx))
          && !usedEdges.includes(edgeKey(currentNode, idx)));
      return `
        <g class="ol-node" data-idx="${idx}" style="cursor:pointer;">
          <circle cx="${x}" cy="${y}" r="20" fill="transparent" />
          <circle cx="${x}" cy="${y}" r="${isCurrent ? 13 : 10}"
            fill="${isCurrent ? '#facc15' : isVisited ? '#10b981' : '#7c3aed'}"
            stroke="${isReachable && !solved ? '#ffffff' : 'rgba(255,255,255,0.4)'}"
            stroke-width="${isCurrent ? 3 : 2}" />
        </g>
      `;
    }).join('');

    stage.innerHTML = `
      <div class="gtp-card gtp-card-wide">
        <span class="gtp-badge">Level ${levelIdx + 1}: ${level.name}</span>
        <h2 class="gtp-title">One Line Puzzle</h2>
        <p class="gtp-sub">Tap nodes in sequence to trace every line once without lifting or retracing.</p>

        <svg viewBox="0 0 300 270" class="ol-svg">
          ${edgesSvg}
          ${nodesSvg}
        </svg>

        ${solved ? `
          <div class="typing-result-box" style="margin-top:10px;">
            <div style="font-size:1.2rem;font-weight:800;color:#10b981;">✨ Shape Completed!</div>
          </div>
        ` : ''}

        <div class="gtp-btn-row" style="justify-content:center;margin-top:12px;">
          <button id="ol-undo-btn" class="btn-secondary-arcade" type="button" ${pathNodes.length <= 1 ? 'disabled' : ''}>Undo</button>
          <button id="ol-reset-btn" class="btn-secondary-arcade" type="button">Reset</button>
          ${solved && levelIdx < LEVELS.length - 1 ? '<button id="ol-next-btn" class="btn-primary-arcade" type="button">Next Shape →</button>' : ''}
          ${solved && levelIdx === LEVELS.length - 1 ? '<button id="ol-replay-btn" class="btn-primary-arcade" type="button">Replay All</button>' : ''}
        </div>
      </div>
    `;

    stage.querySelectorAll('.ol-node').forEach((g) => {
      g.addEventListener('click', () => {
        if (solved) return;
        const idx = Number(g.dataset.idx);
        if (pathNodes.length === 0) {
          pathNodes.push(idx);
          render();
          return;
        }
        const cur = pathNodes[pathNodes.length - 1];
        if (cur === idx) return;
        const key = edgeKey(cur, idx);
        const edgeExists = level.edges.some(([a, b]) => edgeKey(a, b) === key);
        if (edgeExists && !usedEdges.includes(key)) {
          usedEdges.push(key);
          pathNodes.push(idx);
          render();
        }
      });
    });

    document.getElementById('ol-undo-btn').addEventListener('click', () => {
      if (pathNodes.length <= 1) return;
      pathNodes.pop();
      usedEdges.pop();
      render();
    });

    document.getElementById('ol-reset-btn').addEventListener('click', () => {
      pathNodes = [];
      usedEdges = [];
      render();
    });

    const nextBtn = document.getElementById('ol-next-btn');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        levelIdx += 1;
        pathNodes = [];
        usedEdges = [];
        render();
      });
    }

    const replayBtn = document.getElementById('ol-replay-btn');
    if (replayBtn) {
      replayBtn.addEventListener('click', () => {
        levelIdx = 0;
        pathNodes = [];
        usedEdges = [];
        render();
      });
    }
  }

  return {
    mount() {
      levelIdx = 0;
      pathNodes = [];
      usedEdges = [];
      render();
    },
    unmount() {},
  };
}
