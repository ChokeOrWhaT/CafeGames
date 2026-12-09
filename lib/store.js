const fs = require('fs');
const path = require('path');
const { neon } = require('@neondatabase/serverless');

const DATA_DIR = path.join(__dirname, '..', 'data');
const LEADERBOARD_FILE = path.join(DATA_DIR, 'leaderboard.json');
const MP_RESULTS_FILE = path.join(DATA_DIR, 'mp-results.json');
const CAFES_FILE = path.join(DATA_DIR, 'cafes.json');
const CAFES_DATA_DIR = path.join(DATA_DIR, 'cafes');

const DATABASE_URL = process.env.DATABASE_URL || '';
const USE_POSTGRES = Boolean(DATABASE_URL);
const sql = USE_POSTGRES ? neon(DATABASE_URL) : null;

const ROOM_TTL_HOURS = 3;

// In-memory fallback for local development without DATABASE_URL
const localRooms = new Map();
const localMpRooms = new Map();

let schemaReady = false;
let schemaPromise = null;

async function ensureSchema(force = false) {
  if (!USE_POSTGRES) return;
  if (schemaReady && !force) return;
  if (!schemaPromise || force) {
    schemaPromise = (async () => {
      // Fast existence check (1 lightweight query instead of 7 DDL statements on every cold start)
      if (!force) {
        try {
          await sql`SELECT 1 FROM cafes LIMIT 1`;
          schemaReady = true;
          return;
        } catch (err) {
          if (err?.code !== '42P01') {
            throw err;
          }
        }
      }
      await sql`
        CREATE TABLE IF NOT EXISTS cafes (
          slug TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          tagline TEXT NOT NULL DEFAULT 'Play while you wait',
          accent_color TEXT NOT NULL DEFAULT '#a855f7',
          logo_url TEXT NOT NULL DEFAULT '',
          lat DOUBLE PRECISION,
          lng DOUBLE PRECISION,
          radius_meters INTEGER NOT NULL DEFAULT 150,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`ALTER TABLE cafes ADD COLUMN IF NOT EXISTS lat DOUBLE PRECISION`;
      await sql`ALTER TABLE cafes ADD COLUMN IF NOT EXISTS lng DOUBLE PRECISION`;
      await sql`ALTER TABLE cafes ADD COLUMN IF NOT EXISTS radius_meters INTEGER NOT NULL DEFAULT 150`;
      await sql`
        CREATE TABLE IF NOT EXISTS leaderboards (
          id TEXT PRIMARY KEY,
          cafe_slug TEXT NOT NULL,
          game TEXT NOT NULL,
          name TEXT NOT NULL,
          score_ms INTEGER NOT NULL,
          quick_ms INTEGER NOT NULL,
          slow_ms INTEGER NOT NULL,
          mode TEXT NOT NULL,
          tier TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_lb_cafe_game
        ON leaderboards (cafe_slug, game, score_ms)
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS game_rooms (
          room_key TEXT PRIMARY KEY,
          kind TEXT NOT NULL,
          cafe_slug TEXT NOT NULL,
          code TEXT NOT NULL,
          data JSONB NOT NULL,
          expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '3 hours')
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_rooms_expires
        ON game_rooms (expires_at)
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS mp_results (
          id SERIAL PRIMARY KEY,
          cafe_slug TEXT NOT NULL,
          data JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      schemaReady = true;
    })().catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }
  return schemaPromise;
}

function sanitizeSlug(raw) {
  const cleaned = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  return cleaned || 'default';
}

function defaultCafeObject() {
  return {
    slug: 'default',
    name: 'CafeGames',
    tagline: 'Play while you wait',
    accentColor: '#a855f7',
    logoUrl: '',
    lat: null,
    lng: null,
    radiusMeters: 150,
    createdAt: new Date().toISOString(),
  };
}

function defaultLeaderboardSeed() {
  return {
    'reaction-time': [
      { id: 'seed-1', name: 'Barista Leo', scoreMs: 198, quickMs: 182, slowMs: 215, mode: '5-round', tier: 'Grandmaster', createdAt: new Date(Date.now() - 86400000 * 2).toISOString() },
      { id: 'seed-2', name: 'Table 4 - Maya', scoreMs: 234, quickMs: 210, slowMs: 268, mode: '5-round', tier: 'Diamond', createdAt: new Date(Date.now() - 86400000).toISOString() },
      { id: 'seed-3', name: 'Espresso Sam', scoreMs: 265, quickMs: 245, slowMs: 290, mode: '5-round', tier: 'Platinum', createdAt: new Date(Date.now() - 3600000 * 5).toISOString() },
      { id: 'seed-4', name: 'Latte Alex', scoreMs: 312, quickMs: 289, slowMs: 340, mode: '5-round', tier: 'Gold', createdAt: new Date(Date.now() - 3600000 * 2).toISOString() },
    ],
  };
}

function getCafeDataPaths(cafeSlug) {
  const slug = sanitizeSlug(cafeSlug);
  if (slug === 'default') {
    return {
      dir: DATA_DIR,
      leaderboardFile: LEADERBOARD_FILE,
      mpResultsFile: MP_RESULTS_FILE,
    };
  }
  const dir = path.join(CAFES_DATA_DIR, slug);
  return {
    dir,
    leaderboardFile: path.join(dir, 'leaderboard.json'),
    mpResultsFile: path.join(dir, 'mp-results.json'),
  };
}

async function ping() {
  if (!USE_POSTGRES) return { ok: true, backend: 'local-json' };
  await ensureSchema();
  await sql`SELECT 1 AS ok`;
  return { ok: true, backend: 'neon-postgres' };
}

async function readCafes() {
  if (USE_POSTGRES) {
    await ensureSchema();
    const rows = await sql`
      SELECT slug, name, tagline, accent_color, logo_url, lat, lng, radius_meters, created_at, updated_at
      FROM cafes
      ORDER BY created_at ASC
    `;
    const map = {};
    for (const r of rows) {
      map[r.slug] = {
        slug: r.slug,
        name: r.name,
        tagline: r.tagline,
        accentColor: r.accent_color,
        logoUrl: r.logo_url,
        lat: r.lat !== null && r.lat !== undefined ? Number(r.lat) : null,
        lng: r.lng !== null && r.lng !== undefined ? Number(r.lng) : null,
        radiusMeters: Number(r.radius_meters) || 150,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      };
    }
    if (!map.default) {
      const def = defaultCafeObject();
      await sql`
        INSERT INTO cafes (slug, name, tagline, accent_color, logo_url)
        VALUES (${def.slug}, ${def.name}, ${def.tagline}, ${def.accentColor}, ${def.logoUrl})
        ON CONFLICT (slug) DO NOTHING
      `;
      map.default = def;
    }
    return map;
  }

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(CAFES_FILE)) {
    const initial = { default: defaultCafeObject() };
    fs.writeFileSync(CAFES_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(CAFES_FILE, 'utf8') || '{}');
    if (!parsed.default) parsed.default = defaultCafeObject();
    return parsed;
  } catch {
    return { default: defaultCafeObject() };
  }
}

async function writeCafes(cafes) {
  if (USE_POSTGRES) {
    await ensureSchema();
    const existingRows = await sql`SELECT slug FROM cafes`;
    const existingSlugs = new Set(existingRows.map((r) => r.slug));
    const nextSlugs = new Set(Object.keys(cafes));

    for (const slug of existingSlugs) {
      if (!nextSlugs.has(slug) && slug !== 'default') {
        await sql`DELETE FROM cafes WHERE slug = ${slug}`;
      }
    }

    for (const c of Object.values(cafes)) {
      const lat = Number.isFinite(Number(c.lat)) && c.lat !== null && c.lat !== '' ? Number(c.lat) : null;
      const lng = Number.isFinite(Number(c.lng)) && c.lng !== null && c.lng !== '' ? Number(c.lng) : null;
      const radiusMeters = Math.min(5000, Math.max(30, Math.round(Number(c.radiusMeters) || 150)));
      await sql`
        INSERT INTO cafes (slug, name, tagline, accent_color, logo_url, lat, lng, radius_meters, updated_at)
        VALUES (${c.slug}, ${c.name}, ${c.tagline || 'Play while you wait'}, ${c.accentColor || '#a855f7'}, ${c.logoUrl || ''}, ${lat}, ${lng}, ${radiusMeters}, NOW())
        ON CONFLICT (slug) DO UPDATE SET
          name = EXCLUDED.name,
          tagline = EXCLUDED.tagline,
          accent_color = EXCLUDED.accent_color,
          logo_url = EXCLUDED.logo_url,
          lat = EXCLUDED.lat,
          lng = EXCLUDED.lng,
          radius_meters = EXCLUDED.radius_meters,
          updated_at = NOW()
      `;
    }
    return;
  }

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(CAFES_FILE, JSON.stringify(cafes, null, 2), 'utf8');
}

async function ensureLeaderboard(cafeSlug = 'default', seedDefault = true) {
  const slug = sanitizeSlug(cafeSlug);
  if (USE_POSTGRES) {
    await ensureSchema();
    if (slug === 'default' && seedDefault) {
      const countRows = await sql`SELECT COUNT(*)::int AS cnt FROM leaderboards WHERE cafe_slug = 'default'`;
      if ((countRows[0]?.cnt || 0) === 0) {
        const seed = defaultLeaderboardSeed()['reaction-time'];
        for (const e of seed) {
          await sql`
            INSERT INTO leaderboards (id, cafe_slug, game, name, score_ms, quick_ms, slow_ms, mode, tier, created_at)
            VALUES (${e.id}, 'default', 'reaction-time', ${e.name}, ${e.scoreMs}, ${e.quickMs}, ${e.slowMs}, ${e.mode}, ${e.tier}, ${e.createdAt})
            ON CONFLICT (id) DO NOTHING
          `;
        }
      }
    }
    return;
  }

  const { dir, leaderboardFile } = getCafeDataPaths(slug);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(leaderboardFile)) {
    const initial = (slug === 'default' && seedDefault) ? defaultLeaderboardSeed() : { 'reaction-time': [] };
    fs.writeFileSync(leaderboardFile, JSON.stringify(initial, null, 2), 'utf8');
  }
}

async function readLeaderboard(cafeSlug = 'default') {
  const slug = sanitizeSlug(cafeSlug);
  await ensureLeaderboard(slug);
  if (USE_POSTGRES) {
    const rows = await sql`
      SELECT id, game, name, score_ms, quick_ms, slow_ms, mode, tier, created_at
      FROM leaderboards
      WHERE cafe_slug = ${slug}
      ORDER BY score_ms ASC
      LIMIT 200
    `;
    const grouped = { 'reaction-time': [] };
    for (const r of rows) {
      if (!Array.isArray(grouped[r.game])) grouped[r.game] = [];
      grouped[r.game].push({
        id: r.id,
        name: r.name,
        scoreMs: r.score_ms,
        quickMs: r.quick_ms,
        slowMs: r.slow_ms,
        mode: r.mode,
        tier: r.tier,
        createdAt: r.created_at,
      });
    }
    return grouped;
  }

  const { leaderboardFile } = getCafeDataPaths(slug);
  try {
    return JSON.parse(fs.readFileSync(leaderboardFile, 'utf8'));
  } catch {
    return { 'reaction-time': [] };
  }
}

async function writeLeaderboard(data, cafeSlug = 'default') {
  const slug = sanitizeSlug(cafeSlug);
  if (USE_POSTGRES) {
    await ensureSchema();
    for (const [game, entries] of Object.entries(data || {})) {
      if (!Array.isArray(entries)) continue;
      for (const e of entries) {
        await sql`
          INSERT INTO leaderboards (id, cafe_slug, game, name, score_ms, quick_ms, slow_ms, mode, tier, created_at)
          VALUES (${e.id}, ${slug}, ${game}, ${e.name}, ${e.scoreMs}, ${e.quickMs}, ${e.slowMs}, ${e.mode}, ${e.tier}, ${e.createdAt || new Date().toISOString()})
          ON CONFLICT (id) DO NOTHING
        `;
      }
    }
    return;
  }

  await ensureLeaderboard(slug);
  const { leaderboardFile } = getCafeDataPaths(slug);
  fs.writeFileSync(leaderboardFile, JSON.stringify(data, null, 2), 'utf8');
}

async function resetLeaderboard(cafeSlug = 'default') {
  const slug = sanitizeSlug(cafeSlug);
  const empty = { 'reaction-time': [] };
  if (USE_POSTGRES) {
    await ensureSchema();
    await sql`DELETE FROM leaderboards WHERE cafe_slug = ${slug}`;
    return empty;
  }

  const { dir, leaderboardFile } = getCafeDataPaths(slug);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(leaderboardFile, JSON.stringify(empty, null, 2), 'utf8');
  return empty;
}

async function saveMpRoomResult(record, cafeSlug = 'default') {
  const slug = sanitizeSlug(cafeSlug);
  if (USE_POSTGRES) {
    await ensureSchema();
    await sql`
      INSERT INTO mp_results (cafe_slug, data)
      VALUES (${slug}, ${JSON.stringify(record)}::jsonb)
    `;
    return;
  }

  const { dir, mpResultsFile } = getCafeDataPaths(slug);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  let list = [];
  try {
    if (fs.existsSync(mpResultsFile)) {
      list = JSON.parse(fs.readFileSync(mpResultsFile, 'utf8') || '[]');
      if (!Array.isArray(list)) list = [];
    }
  } catch {
    list = [];
  }
  list.unshift(record);
  fs.writeFileSync(mpResultsFile, JSON.stringify(list.slice(0, 200), null, 2), 'utf8');
}

function roomKey(kind, cafeSlug, code) {
  return `${kind}:${sanitizeSlug(cafeSlug)}:${code}`;
}

async function getRoom(kind, cafeSlug, code) {
  if (USE_POSTGRES) {
    await ensureSchema();
    const key = roomKey(kind, cafeSlug, code);
    const rows = await sql`
      SELECT data FROM game_rooms
      WHERE room_key = ${key} AND expires_at > NOW()
      LIMIT 1
    `;
    return rows[0] ? rows[0].data : null;
  }
  const map = kind === 'mp' ? localMpRooms : localRooms;
  return map.get(`${sanitizeSlug(cafeSlug)}:${code}`) || null;
}

async function setRoom(kind, cafeSlug, code, room) {
  if (USE_POSTGRES) {
    await ensureSchema();
    const slug = sanitizeSlug(cafeSlug);
    const key = roomKey(kind, slug, code);
    await sql`
      INSERT INTO game_rooms (room_key, kind, cafe_slug, code, data, expires_at)
      VALUES (${key}, ${kind}, ${slug}, ${code}, ${JSON.stringify(room)}::jsonb, NOW() + (${ROOM_TTL_HOURS} * INTERVAL '1 hour'))
      ON CONFLICT (room_key) DO UPDATE SET
        data = EXCLUDED.data,
        expires_at = EXCLUDED.expires_at
    `;
    return;
  }
  const map = kind === 'mp' ? localMpRooms : localRooms;
  map.set(`${sanitizeSlug(cafeSlug)}:${code}`, room);
}

async function generateScopedRoomCode(kind, cafeSlug) {
  for (let attempt = 0; attempt < 25; attempt += 1) {
    let code = '';
    for (let i = 0; i < 4; i += 1) {
      code += String(Math.floor(Math.random() * 10));
    }
    const existing = await getRoom(kind, cafeSlug, code);
    if (!existing) return code;
  }
  return String(Math.floor(1000 + Math.random() * 9000));
}

async function countActiveRoomsByCafe(kind) {
  const counts = {};
  if (USE_POSTGRES) {
    await ensureSchema();
    const rows = await sql`
      SELECT cafe_slug, COUNT(*)::int AS cnt
      FROM game_rooms
      WHERE kind = ${kind} AND expires_at > NOW()
      GROUP BY cafe_slug
    `;
    for (const r of rows) {
      counts[r.cafe_slug] = r.cnt;
    }
    return counts;
  }
  const map = kind === 'mp' ? localMpRooms : localRooms;
  for (const r of map.values()) {
    const slug = r.cafeSlug || 'default';
    counts[slug] = (counts[slug] || 0) + 1;
  }
  return counts;
}

module.exports = {
  USE_POSTGRES,
  sanitizeSlug,
  ping,
  readCafes,
  writeCafes,
  ensureLeaderboard,
  readLeaderboard,
  writeLeaderboard,
  resetLeaderboard,
  saveMpRoomResult,
  getRoom,
  setRoom,
  generateScopedRoomCode,
  countActiveRoomsByCafe,
};
