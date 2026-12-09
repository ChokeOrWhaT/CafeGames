const ADMIN_KEY_STORAGE = 'cafegames_admin_key';

const authSection = document.getElementById('auth-section');
const dashboardSection = document.getElementById('dashboard-section');
const authForm = document.getElementById('auth-form');
const adminKeyInput = document.getElementById('admin-key-input');
const authError = document.getElementById('auth-error');
const logoutBtn = document.getElementById('logout-btn');

const cafeForm = document.getElementById('cafe-form');
const formTitle = document.getElementById('form-title');
const cafeNameInput = document.getElementById('cafe-name');
const cafeSlugInput = document.getElementById('cafe-slug');
const cafeTaglineInput = document.getElementById('cafe-tagline');
const cafeColorInput = document.getElementById('cafe-color');
const cafeLogoInput = document.getElementById('cafe-logo');
const cafeLatInput = document.getElementById('cafe-lat');
const cafeLngInput = document.getElementById('cafe-lng');
const cafeRadiusInput = document.getElementById('cafe-radius');
const useLocBtn = document.getElementById('use-loc-btn');
const clearLocBtn = document.getElementById('clear-loc-btn');
const resetFormBtn = document.getElementById('reset-form-btn');
const formStatus = document.getElementById('form-status');
const cafeListEl = document.getElementById('cafe-list');
const refreshCafesBtn = document.getElementById('refresh-cafes-btn');

const qrModal = document.getElementById('qr-modal');
const closeQrBtn = document.getElementById('close-qr-btn');
const qrTableInput = document.getElementById('qr-table-input');
const qrCafeName = document.getElementById('qr-cafe-name');
const qrCafeTagline = document.getElementById('qr-cafe-tagline');
const qrBox = document.getElementById('qr-box');
const qrTableBadge = document.getElementById('qr-table-badge');
const qrUrlEl = document.getElementById('qr-url');
const qrTent = document.getElementById('qr-tent');
const printQrBtn = document.getElementById('print-qr-btn');
const copyQrUrlBtn = document.getElementById('copy-qr-url-btn');

let activeQrUrl = '';

function getAdminKey() {
  return sessionStorage.getItem(ADMIN_KEY_STORAGE) || '';
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function adminFetch(url, options = {}) {
  const headers = new Headers(options.headers || {});
  headers.set('X-Admin-Key', getAdminKey());
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(url, { ...options, headers });
}

function showDashboard() {
  authSection.classList.add('hidden');
  dashboardSection.classList.remove('hidden');
  logoutBtn.classList.remove('hidden');
  loadCafes();
}

function showAuth(msg = '') {
  sessionStorage.removeItem(ADMIN_KEY_STORAGE);
  dashboardSection.classList.add('hidden');
  logoutBtn.classList.add('hidden');
  authSection.classList.remove('hidden');
  authError.textContent = msg;
}

async function verifyAndEnter(key) {
  sessionStorage.setItem(ADMIN_KEY_STORAGE, key);
  const res = await adminFetch('/api/admin/verify');
  if (res.ok) {
    authError.textContent = '';
    showDashboard();
  } else {
    showAuth('Invalid admin key.');
  }
}

authForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  await verifyAndEnter(adminKeyInput.value.trim());
});

logoutBtn.addEventListener('click', () => {
  adminKeyInput.value = '';
  showAuth();
});

function clearCafeForm() {
  formTitle.textContent = 'Add / Update Cafe';
  cafeNameInput.value = '';
  cafeSlugInput.value = '';
  cafeSlugInput.readOnly = false;
  cafeTaglineInput.value = '';
  cafeColorInput.value = '#a855f7';
  cafeLogoInput.value = '';
  cafeLatInput.value = '';
  cafeLngInput.value = '';
  cafeRadiusInput.value = '150';
  formStatus.textContent = '';
  formStatus.classList.remove('err');
}

useLocBtn.addEventListener('click', () => {
  if (!navigator.geolocation) {
    formStatus.textContent = 'Geolocation is not supported in this browser.';
    formStatus.classList.add('err');
    return;
  }
  formStatus.textContent = 'Detecting location...';
  formStatus.classList.remove('err');
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      cafeLatInput.value = pos.coords.latitude.toFixed(6);
      cafeLngInput.value = pos.coords.longitude.toFixed(6);
      formStatus.textContent = 'Location filled! Click Save Cafe to apply.';
    },
    () => {
      formStatus.textContent = 'Could not get location. Allow location permission and try again.';
      formStatus.classList.add('err');
    },
    { enableHighAccuracy: true, timeout: 10000 },
  );
});

clearLocBtn.addEventListener('click', () => {
  cafeLatInput.value = '';
  cafeLngInput.value = '';
  formStatus.textContent = 'GPS cleared (click Save Cafe to disable geofence).';
  formStatus.classList.remove('err');
});

resetFormBtn.addEventListener('click', clearCafeForm);

cafeForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  formStatus.textContent = 'Saving...';
  formStatus.classList.remove('err');

  const payload = {
    name: cafeNameInput.value.trim(),
    slug: cafeSlugInput.value.trim(),
    tagline: cafeTaglineInput.value.trim(),
    accentColor: cafeColorInput.value,
    logoUrl: cafeLogoInput.value.trim(),
    lat: cafeLatInput.value.trim(),
    lng: cafeLngInput.value.trim(),
    radiusMeters: Number(cafeRadiusInput.value.trim()) || 150,
  };

  try {
    const res = await adminFetch('/api/admin/cafes', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      formStatus.textContent = data.error || 'Could not save cafe.';
      formStatus.classList.add('err');
      return;
    }
    formStatus.textContent = `Saved "${data.cafe.name}" (/c/${data.cafe.slug})`;
    clearCafeForm();
    formStatus.textContent = `Saved "${data.cafe.name}" (/c/${data.cafe.slug})`;
    loadCafes();
  } catch {
    formStatus.textContent = 'Network error.';
    formStatus.classList.add('err');
  }
});

function openQrModal(cafe) {
  const path = cafe.slug === 'default' ? '/' : `/c/${cafe.slug}`;
  activeQrUrl = `${window.location.origin}${path}`;
  qrCafeName.textContent = cafe.name;
  qrCafeTagline.textContent = cafe.tagline || 'Scan to play while you wait!';
  qrUrlEl.textContent = activeQrUrl;
  qrTent.style.borderColor = cafe.accentColor || '#7c3aed';
  qrTableInput.value = '';
  qrTableBadge.classList.add('hidden');

  qrBox.innerHTML = '';
  if (typeof window.qrcode === 'function') {
    const qr = window.qrcode(0, 'M');
    qr.addData(activeQrUrl);
    qr.make();
    qrBox.innerHTML = qr.createSvgTag({ scalable: true, margin: 0 });
  } else {
    const img = document.createElement('img');
    img.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(activeQrUrl)}`;
    img.alt = 'QR Code';
    img.width = 200;
    img.height = 200;
    qrBox.appendChild(img);
  }

  qrModal.classList.remove('hidden');
}

qrTableInput.addEventListener('input', () => {
  const val = qrTableInput.value.trim();
  if (val) {
    qrTableBadge.textContent = val;
    qrTableBadge.classList.remove('hidden');
  } else {
    qrTableBadge.classList.add('hidden');
  }
});

closeQrBtn.addEventListener('click', () => qrModal.classList.add('hidden'));
printQrBtn.addEventListener('click', () => window.print());
copyQrUrlBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(activeQrUrl);
    copyQrUrlBtn.textContent = '✓ Copied!';
    setTimeout(() => { copyQrUrlBtn.textContent = '📋 Copy Link'; }, 1500);
  } catch {
    // ignore
  }
});

async function loadCafes() {
  cafeListEl.innerHTML = '<p style="color:var(--muted);">Loading cafes...</p>';
  const res = await adminFetch('/api/admin/cafes');
  if (res.status === 401) return showAuth('Session expired.');
  const data = await res.json();
  const cafes = data.cafes || [];

  if (cafes.length === 0) {
    cafeListEl.innerHTML = '<p style="color:var(--muted);">No cafes yet.</p>';
    return;
  }

  cafeListEl.innerHTML = cafes
    .map((c) => {
      const path = c.slug === 'default' ? '/' : `/c/${encodeURIComponent(c.slug)}`;
      return `
        <div class="cafe-row" data-slug="${escapeHtml(c.slug)}">
          <div class="cafe-meta">
            <div class="cafe-swatch" style="background:${escapeHtml(c.accentColor || '#a855f7')};"></div>
            <div>
              <h3 class="cafe-name">${escapeHtml(c.name)}</h3>
              <p class="cafe-sub">${escapeHtml(c.tagline || '')} • <code>${escapeHtml(path)}</code></p>
              <div class="cafe-stats">
                <span class="pill">Scores: ${c.leaderboardCount || 0}</span>
                <span class="pill">2P Rooms: ${c.active2pRooms || 0}</span>
                <span class="pill">MP Rooms: ${c.activeMpRooms || 0}</span>
                ${Number.isFinite(c.lat) && Number.isFinite(c.lng) ? `<span class="pill">📍 GPS: ${c.radiusMeters || 150}m</span>` : ''}
              </div>
            </div>
          </div>
          <div class="cafe-actions">
            <a class="btn btn-sm" href="${path}" target="_blank" rel="noopener">Open ↗</a>
            <button class="btn btn-sm btn-qr" type="button">QR Card</button>
            <button class="btn btn-sm btn-edit" type="button">Edit</button>
            <button class="btn btn-sm btn-reset" type="button">Reset Scores</button>
            ${c.slug !== 'default' ? '<button class="btn btn-sm btn-danger btn-del" type="button">Delete</button>' : ''}
          </div>
        </div>
      `;
    })
    .join('');

  cafes.forEach((cafe) => {
    const row = cafeListEl.querySelector(`.cafe-row[data-slug="${CSS.escape(cafe.slug)}"]`);
    if (!row) return;

    row.querySelector('.btn-qr').addEventListener('click', () => openQrModal(cafe));
    row.querySelector('.btn-edit').addEventListener('click', () => {
      formTitle.textContent = `Editing "${cafe.name}"`;
      cafeNameInput.value = cafe.name;
      cafeSlugInput.value = cafe.slug;
      cafeSlugInput.readOnly = true;
      cafeTaglineInput.value = cafe.tagline || '';
      cafeColorInput.value = cafe.accentColor || '#a855f7';
      cafeLogoInput.value = cafe.logoUrl || '';
      cafeLatInput.value = Number.isFinite(cafe.lat) ? String(cafe.lat) : '';
      cafeLngInput.value = Number.isFinite(cafe.lng) ? String(cafe.lng) : '';
      cafeRadiusInput.value = String(cafe.radiusMeters || 150);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    row.querySelector('.btn-reset').addEventListener('click', async () => {
      if (!confirm(`Reset all leaderboard scores for "${cafe.name}"?`)) return;
      await adminFetch('/api/admin/cafes/reset-leaderboard', {
        method: 'POST',
        body: JSON.stringify({ slug: cafe.slug }),
      });
      loadCafes();
    });

    const delBtn = row.querySelector('.btn-del');
    if (delBtn) {
      delBtn.addEventListener('click', async () => {
        if (!confirm(`Delete cafe "${cafe.name}" (/c/${cafe.slug})?`)) return;
        await adminFetch(`/api/admin/cafes?slug=${encodeURIComponent(cafe.slug)}`, { method: 'DELETE' });
        loadCafes();
      });
    }
  });
}

refreshCafesBtn.addEventListener('click', loadCafes);

if (getAdminKey()) {
  verifyAndEnter(getAdminKey());
}
