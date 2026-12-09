const modal = document.getElementById('leaderboard-modal');
const listEl = document.getElementById('lb-list');
const personalBestEl = document.getElementById('lb-personal-best');
const closeBtn = document.getElementById('close-lb-btn');
const backdrop = document.getElementById('lb-backdrop');
const filterBtns = Array.from(document.querySelectorAll('.lb-filter'));

let currentFilter = 'all';

function timeAgo(iso) {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function rankLabel(index) {
  if (index === 0) return '🥇';
  if (index === 1) return '🥈';
  if (index === 2) return '🥉';
  return `#${index + 1}`;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function submitScore({ name, scoreMs, quickMs, slowMs, mode }) {
  try {
    const res = await fetch('/api/leaderboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        game: 'reaction-time',
        name,
        scoreMs,
        quickMs,
        slowMs,
        mode,
      }),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function loadLeaderboard(playerName, personalBestMs) {
  personalBestEl.textContent = personalBestMs ? `${personalBestMs} ms` : '--';
  listEl.innerHTML = '<p class="lb-loading">Loading scores...</p>';

  try {
    const res = await fetch(`/api/leaderboard?game=reaction-time&mode=${encodeURIComponent(currentFilter)}`);
    if (!res.ok) throw new Error('Failed to load');
    const data = await res.json();
    const entries = data.entries || [];

    if (entries.length === 0) {
      listEl.innerHTML = '<p class="lb-loading">No scores yet. Be the first in the cafe!</p>';
      return;
    }

    const normalizedMe = (playerName || '').trim().toLowerCase();
    listEl.innerHTML = entries
      .map((entry, idx) => {
        const isMe = normalizedMe && entry.name.trim().toLowerCase() === normalizedMe;
        const modeLabel = entry.mode === '1-round' ? '1 Tap' : '5 Rounds';
        return `
          <div class="lb-row ${isMe ? 'is-me' : ''}">
            <div class="lb-rank">${rankLabel(idx)}</div>
            <div class="lb-player">
              <span class="lb-name">${escapeHtml(entry.name)}</span>
              <span class="lb-meta">${escapeHtml(entry.tier)} • ${modeLabel} • ${timeAgo(entry.createdAt)}</span>
            </div>
            <div class="lb-score">${entry.scoreMs} ms</div>
          </div>
        `;
      })
      .join('');
  } catch {
    listEl.innerHTML = '<p class="lb-loading">Could not reach Cafe Leaderboard server.</p>';
  }
}

export function initLeaderboard({ getPlayerName, getPersonalBest }) {
  function open() {
    modal.classList.remove('hidden');
    loadLeaderboard(getPlayerName(), getPersonalBest());
  }

  function close() {
    modal.classList.add('hidden');
  }

  closeBtn.addEventListener('click', close);
  backdrop.addEventListener('click', close);

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.filter;
      loadLeaderboard(getPlayerName(), getPersonalBest());
    });
  });

  return { open, close };
}
