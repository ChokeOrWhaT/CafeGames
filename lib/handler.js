const fs = require('fs');
const path = require('path');
const url = require('url');
const store = require('./store');

const ADMIN_KEY = process.env.ADMIN_KEY || 'cafeadmin123';
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

function getCafeSlug(req, parsedUrl) {
  if (parsedUrl && parsedUrl.query && parsedUrl.query.cafe) {
    return store.sanitizeSlug(parsedUrl.query.cafe);
  }
  const headerSlug = req.headers['x-cafe-slug'];
  if (headerSlug) {
    return store.sanitizeSlug(headerSlug);
  }
  const referer = req.headers.referer || req.headers.referrer;
  if (referer) {
    try {
      const refUrl = new URL(referer);
      const match = refUrl.pathname.match(/^\/c\/([a-zA-Z0-9_-]+)/);
      if (match) return store.sanitizeSlug(match[1]);
      if (refUrl.searchParams.get('cafe')) return store.sanitizeSlug(refUrl.searchParams.get('cafe'));
    } catch {
      // ignore invalid referer
    }
  }
  return 'default';
}

const SPY_CATEGORIES_POOL = {
  Locations: [
    'Coffee Shop', 'Restaurant', 'Airport', 'Movie Theater', 'Hospital',
    'Beach', 'Library', 'Gym', 'Amusement Park', 'Train Station',
    'Supermarket', 'Museum', 'Bakery', 'Bowling Alley', 'Luxury Hotel',
    'City Zoo', 'University Campus', 'Music Concert', 'Police Station',
    'Space Station', 'Camping Site', 'Art Gallery', 'Aquarium', 'Ice Cream Parlor',
  ],
  Professions: [
    'Chef', 'Doctor', 'Soldier', 'Engineer', 'Singer', 'Teacher',
    'Pilot', 'Firefighter', 'Police Officer', 'Nurse', 'Lawyer',
    'Scientist', 'Farmer', 'Mechanic', 'Carpenter', 'Painter',
    'Journalist', 'Architect', 'Dentist', 'Librarian', 'Plumber',
    'Electrician', 'Photographer', 'Astronaut',
  ],
  Food: [
    'Pizza', 'Sushi', 'Burger', 'Ice Cream', 'Pasta', 'Tacos',
    'Chocolate Cake', 'Ramen', 'Fried Chicken', 'Pancakes',
    'Cheesecake', 'Dumplings', 'Hot Dog', 'Lasagna', 'Waffles',
    'Biryani', 'Fish and Chips', 'Croissant', 'Mango Shake',
    'Popcorn', 'Spring Rolls', 'Grilled Cheese', 'Donuts', 'Shawarma',
  ],
  Animals: [
    'Lion', 'Dolphin', 'Elephant', 'Penguin', 'Giraffe', 'Tiger',
    'Panda', 'Kangaroo', 'Cheetah', 'Flamingo', 'Gorilla', 'Koala',
    'Polar Bear', 'Chimpanzee', 'Peacock', 'Hamster', 'Parrot',
    'Shark', 'Octopus', 'Sloth', 'Fox', 'Owl', 'Meerkat', 'Seahorse',
  ],
};

const WA_PROMPTS = [
  'Coffee', 'Beach', 'Midnight', 'Pizza', 'Adventure', 'Music', 'Rainy Day',
  'Birthday', 'Space', 'Weekend', 'School', 'Chocolate', 'Superpower', 'Vacation',
  'Movie Night', 'Morning', 'Breakfast', 'Secret', 'Magic', 'Summer',
];

const DAG_WORDS = [
  'Coffee Cup', 'Pizza', 'Rocket', 'Cat', 'Guitar', 'Lighthouse', 'Ice Cream',
  'Bicycle', 'Dragon', 'Sunflowers', 'Castle', 'Camera', 'Penguin', 'Volcano',
  'Sandwich', 'Umbrella', 'Skateboard', 'Crown', 'Telescope', 'Cactus',
  'Snowman', 'Butterfly', 'Robot', 'Hamburger', 'Balloon', 'Anchor',
];

function sanitizeMpRoom(room, playerId) {
  const me = room.players.find((p) => p.id === playerId) || null;
  const isResults = room.phase === 'results';
  const iAmSpy = me ? me.id === room.spyId : false;

  const voteCounts = {};
  if (isResults) {
    room.players.forEach((p) => {
      if (p.voteFor) {
        voteCounts[p.voteFor] = (voteCounts[p.voteFor] || 0) + 1;
      }
    });
  }

  return {
    code: room.code,
    game: room.game,
    phase: room.phase, // lobby | reveal | questions | voting | results
    round: room.round,
    discussStartedAt: room.discussStartedAt || null,
    winner: room.winner,
    winReason: room.winReason,
    me: me
      ? {
          id: me.id,
          name: me.name,
          isHost: me.isHost,
          isSpy: iAmSpy,
          ready: me.ready,
          hasVoted: Boolean(me.voteFor),
          voteFor: me.voteFor,
        }
      : null,
    location: isResults || !iAmSpy ? room.location : null,
    spyCategory: room.spyCategory || 'Locations',
    spyId: isResults ? room.spyId : null,
    td:
      room.game === 'truth-and-dare'
        ? {
            category: room.tdCategory || 'All',
            difficulty: room.tdDifficulty || 'Mild',
            promptMode: room.tdPromptMode || 'suggest',
            activePlayerId: room.tdActivePlayerId || null,
            spinTargetDeg: room.tdSpinTargetDeg || 0,
            choice: room.tdChoice || null,
            prompt: room.tdPrompt || null,
            outcome: room.tdOutcome || null,
          }
        : null,
    mpNhie:
      room.game === 'mp-nhie'
        ? {
            mode: room.mpNhieMode || 'inbuilt',
            category: room.mpNhieCategory || 'All',
            totalRounds: room.mpNhieTotalRounds || 15,
            authorId: room.mpNhieAuthorId || null,
            current: room.mpNhieCurrent || null,
            history: room.mpNhieHistory || [],
            myChoice: me ? me.mpNhieChoice || null : null,
            answeredCount: room.players.filter((p) => Boolean(p.mpNhieChoice)).length,
          }
        : null,
    wa:
      room.game === 'word-association'
        ? {
            promptWord: room.wa?.promptWord || '',
            totalRounds: room.wa?.totalRounds || 5,
            history: room.wa?.history || [],
            myWord: me ? me.waWord || null : null,
            submittedCount: room.players.filter((p) => Boolean(p.waWord)).length,
          }
        : null,
    dag:
      room.game === 'draw-and-guess'
        ? {
            drawerId: room.players[room.dag?.drawerIdx || 0]?.id || null,
            drawerName: room.players[room.dag?.drawerIdx || 0]?.name || '',
            totalRounds: room.dag?.totalRounds || 3,
            wordChoices: (me && room.players[room.dag?.drawerIdx || 0]?.id === me.id && room.phase === 'pick-word')
              ? (room.dag?.wordChoices || [])
              : [],
            secretWord: (room.phase === 'reveal' || (me && room.players[room.dag?.drawerIdx || 0]?.id === me.id))
              ? (room.dag?.secretWord || null)
              : null,
            wordLength: room.dag?.secretWord ? room.dag.secretWord.length : 0,
            strokes: room.dag?.strokes || [],
            guesses: room.dag?.guesses || [],
            roundWinnerId: room.dag?.roundWinnerId || null,
          }
        : null,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      isHost: p.isHost,
      ready: p.ready,
      hasVoted: Boolean(p.voteFor),
      votes: isResults ? voteCounts[p.id] || 0 : undefined,
      mpNhieChoice: isResults || room.phase === 'reveal' ? p.mpNhieChoice || null : null,
      hasAnsweredMpNhie: Boolean(p.mpNhieChoice),
      mpNhieHaveCount: p.mpNhieHaveCount || 0,
      waWord: room.phase === 'reveal' || room.phase === 'results' ? p.waWord || null : null,
      hasSubmittedWa: Boolean(p.waWord),
      dagScore: p.dagScore || 0,
    })),
  };
}

async function generateRoomCode(kind = '2p', cafeSlug = 'default') {
  return store.generateScopedRoomCode(kind, cafeSlug);
}

function normalizeGuess(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeRoomForPlayer(room, playerId) {
  const meIndex = room.players.findIndex((p) => p.id === playerId);
  const oppIndex = meIndex === 0 ? 1 : 0;
  const me = room.players[meIndex] || null;
  const opp = room.players[oppIndex] || null;

  // Each player guesses the secret chosen by the OTHER player (opp.secret)
  const targetSecret = opp ? opp.secret : null;
  let targetView = null;
  if (targetSecret && room.phase !== 'lobby') {
    const revealedCount = me ? me.revealedHints || 1 : 1;
    const extraHints = me ? me.extraHints || [] : [];
    targetView = {
      category: targetSecret.category || '',
      hints: targetSecret.hints ? [...targetSecret.hints.slice(0, revealedCount), ...extraHints] : [],
      hasMoreHints: targetSecret.hints ? revealedCount < targetSecret.hints.length : false,
      // Only reveal the actual answer once I finished or the round is over
      answer: (me && me.done) || room.phase === 'results' ? targetSecret.name || targetSecret.number : null,
    };
  }

  return {
    code: room.code,
    game: room.game,
    phase: room.phase, // lobby | pick | play | results
    config: room.config,
    round: room.round,
    playStartedAt: room.playStartedAt,
    meIndex,
    me: me
      ? {
          id: me.id,
          name: me.name,
          score: me.score,
          hasPicked: Boolean(me.secret),
          done: me.done,
          won: me.won,
          attempts: me.attempts,
          lastGuess: me.lastGuess,
          lastClue: me.lastClue,
          hintsRequested: me.hintsRequested,
          pointsEarned: me.pointsEarned,
          nhieChoice: me.nhieChoice || null,
          rpsChoice: me.rpsChoice || null,
        }
      : null,
    opponent: opp
      ? {
          name: opp.name,
          score: opp.score,
          hasPicked: Boolean(opp.secret),
          done: opp.done,
          won: opp.won,
          attempts: opp.attempts,
          pointsEarned: opp.pointsEarned,
          hasAnsweredNhie: Boolean(opp.nhieChoice),
          nhieChoice: room.phase === 'reveal' ? opp.nhieChoice : null,
          hasPickedRps: Boolean(opp.rpsChoice),
          rpsChoice: room.phase === 'reveal' || room.phase === 'results' ? opp.rpsChoice : null,
        }
      : null,
    target: targetView,
    nhie:
      room.game === 'never-have-i-ever'
        ? {
            total: Array.isArray(room.config?.deck) ? room.config.deck.length : 15,
            current: Array.isArray(room.config?.deck) ? room.config.deck[room.round - 1] || null : null,
            stats: room.nhieStats || { matches: 0, differences: 0, funnyMoments: [] },
          }
        : null,
    rps: room.game === 'rock-paper-scissors' ? room.rps || null : null,
    ttt: room.game === 'tic-tac-toe' ? room.ttt || null : null,
    dab: room.game === 'dots-and-boxes' ? room.dab || null : null,
    tap: room.game === 'tap-race' ? room.tap || null : null,
  };
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function parseBody(req) {
  if (req.body && typeof req.body === 'object') {
    return Promise.resolve(req.body);
  }
  if (typeof req.body === 'string') {
    try {
      return Promise.resolve(req.body ? JSON.parse(req.body) : {});
    } catch (err) {
      return Promise.reject(err);
    }
  }
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1e5) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function computeTier(ms) {
  if (ms < 180) return 'Challenger';
  if (ms < 220) return 'Grandmaster';
  if (ms < 260) return 'Diamond';
  if (ms < 300) return 'Platinum';
  if (ms < 360) return 'Gold';
  if (ms < 450) return 'Silver';
  return 'Bronze';
}

async function handleRequest(req, res) {
  const parsedUrl = url.parse(req.url, true);
  const rawPath = parsedUrl.query && parsedUrl.query.__path ? String(parsedUrl.query.__path) : null;
  const pathname = rawPath
    ? `/api${rawPath.startsWith('/') ? '' : '/'}${rawPath}`
    : parsedUrl.pathname;
  const cafeSlug = getCafeSlug(req, parsedUrl);

  // API: GET /api/health (Database & Neon services check)
  if (pathname === '/api/health' && req.method === 'GET') {
    try {
      const dbStatus = await store.ping();
      return sendJson(res, 200, {
        ok: true,
        storage: dbStatus.backend,
        neon: {
          postgres: Boolean(process.env.DATABASE_URL),
          auth: Boolean(process.env.NEON_AUTH_BASE_URL),
          realtime: Boolean(process.env.NEON_REALTIME_URL),
          aiGateway: Boolean(process.env.NEON_AI_GATEWAY_BASE_URL),
          functions: Boolean(process.env.NEON_FUNCTION_HOST_SUFFIX),
        },
      });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  function isGeofenceEnabled(c) {
    return c && Number.isFinite(c.lat) && Number.isFinite(c.lng);
  }

  function publicCafePayload(c) {
    if (!c) return null;
    return {
      slug: c.slug,
      name: c.name,
      tagline: c.tagline,
      accentColor: c.accentColor,
      logoUrl: c.logoUrl,
      geofenceEnabled: isGeofenceEnabled(c),
      radiusMeters: c.radiusMeters || 150,
    };
  }

  function haversineMeters(lat1, lon1, lat2, lon2) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371000;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  // API: GET /api/cafe?cafe=<slug> (Public cafe branding info)
  if (pathname === '/api/cafe' && req.method === 'GET') {
    const cafes = await store.readCafes();
    const cafe = cafes[cafeSlug];
    if (!cafe) {
      return sendJson(res, 404, { error: 'Cafe not found.', fallback: publicCafePayload(cafes.default) });
    }
    return sendJson(res, 200, { cafe: publicCafePayload(cafe) });
  }

  // API: POST /api/cafe/verify-location (GPS Geofence check -> 2h session)
  if (pathname === '/api/cafe/verify-location' && req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const cafes = await store.readCafes();
      const cafe = cafes[cafeSlug] || cafes.default;
      if (!isGeofenceEnabled(cafe)) {
        return sendJson(res, 200, {
          allowed: true,
          geofenceEnabled: false,
          expiresAt: null,
        });
      }
      const userLat = Number(body.lat);
      const userLng = Number(body.lng);
      if (!Number.isFinite(userLat) || !Number.isFinite(userLng) || userLat < -90 || userLat > 90 || userLng < -180 || userLng > 180) {
        return sendJson(res, 400, { allowed: false, error: 'Valid GPS coordinates are required.' });
      }
      const radiusMeters = Math.min(5000, Math.max(30, Number(cafe.radiusMeters) || 150));
      const distanceMeters = Math.round(haversineMeters(userLat, userLng, cafe.lat, cafe.lng));
      if (distanceMeters <= radiusMeters) {
        return sendJson(res, 200, {
          allowed: true,
          geofenceEnabled: true,
          distanceMeters,
          radiusMeters,
          expiresAt: Date.now() + 2 * 60 * 60 * 1000,
        });
      }
      return sendJson(res, 403, {
        allowed: false,
        geofenceEnabled: true,
        distanceMeters,
        radiusMeters,
        error: `You are ${distanceMeters}m away from ${cafe.name}. Visit the cafe (within ${radiusMeters}m) to play!`,
      });
    } catch {
      return sendJson(res, 400, { allowed: false, error: 'Invalid location payload.' });
    }
  }

  // Admin auth helper
  function isAdminAuthorized() {
    const provided = String(req.headers['x-admin-key'] || parsedUrl.query.key || '');
    return provided && provided === ADMIN_KEY;
  }

  // API: GET /api/admin/verify
  if (pathname === '/api/admin/verify' && req.method === 'GET') {
    if (!isAdminAuthorized()) return sendJson(res, 401, { error: 'Invalid admin key.' });
    return sendJson(res, 200, { ok: true });
  }

  // API: GET /api/admin/cafes
  if (pathname === '/api/admin/cafes' && req.method === 'GET') {
    if (!isAdminAuthorized()) return sendJson(res, 401, { error: 'Unauthorized.' });
    const cafes = await store.readCafes();
    const [counts2p, countsMp] = await Promise.all([
      store.countActiveRoomsByCafe('2p'),
      store.countActiveRoomsByCafe('mp'),
    ]);
    const list = await Promise.all(
      Object.values(cafes).map(async (cafe) => {
        const lb = await store.readLeaderboard(cafe.slug);
        const leaderboardCount = Array.isArray(lb['reaction-time']) ? lb['reaction-time'].length : 0;
        return {
          ...cafe,
          leaderboardCount,
          active2pRooms: counts2p[cafe.slug] || 0,
          activeMpRooms: countsMp[cafe.slug] || 0,
        };
      }),
    );
    return sendJson(res, 200, { cafes: list });
  }

  // API: POST /api/admin/cafes (Create or update a cafe)
  if (pathname === '/api/admin/cafes' && req.method === 'POST') {
    if (!isAdminAuthorized()) return sendJson(res, 401, { error: 'Unauthorized.' });
    try {
      const body = await parseBody(req);
      const rawSlug = body.slug || body.name;
      const slug = store.sanitizeSlug(rawSlug);
      if (!rawSlug || (slug === 'default' && String(body.slug || '').trim().toLowerCase() !== 'default')) {
        return sendJson(res, 400, { error: 'Please provide a valid cafe name or slug.' });
      }
      const name = String(body.name || '').trim().slice(0, 48);
      if (!name) {
        return sendJson(res, 400, { error: 'Cafe name is required.' });
      }
      const tagline = String(body.tagline || 'Play while you wait').trim().slice(0, 80) || 'Play while you wait';
      const accentColor = /^#[0-9a-fA-F]{6}$/.test(String(body.accentColor || ''))
        ? String(body.accentColor)
        : '#a855f7';
      const logoUrl = String(body.logoUrl || '').trim().slice(0, 300);

      const rawLat = body.lat;
      const rawLng = body.lng;
      const hasLat = rawLat !== null && rawLat !== undefined && String(rawLat).trim() !== '';
      const hasLng = rawLng !== null && rawLng !== undefined && String(rawLng).trim() !== '';
      let lat = null;
      let lng = null;
      if (hasLat || hasLng) {
        const parsedLat = Number(rawLat);
        const parsedLng = Number(rawLng);
        if (!Number.isFinite(parsedLat) || !Number.isFinite(parsedLng) || parsedLat < -90 || parsedLat > 90 || parsedLng < -180 || parsedLng > 180) {
          return sendJson(res, 400, { error: 'Invalid latitude or longitude.' });
        }
        lat = parsedLat;
        lng = parsedLng;
      }
      const radiusMeters = Math.min(5000, Math.max(30, Math.round(Number(body.radiusMeters) || 150)));

      const cafes = await store.readCafes();
      const existing = cafes[slug];
      cafes[slug] = {
        slug,
        name,
        tagline,
        accentColor,
        logoUrl,
        lat,
        lng,
        radiusMeters,
        createdAt: existing ? existing.createdAt : new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await store.writeCafes(cafes);
      await store.ensureLeaderboard(slug, false);
      return sendJson(res, existing ? 200 : 201, { cafe: cafes[slug] });
    } catch {
      return sendJson(res, 400, { error: 'Invalid cafe payload.' });
    }
  }

  // API: DELETE /api/admin/cafes?slug=<slug>
  if (pathname === '/api/admin/cafes' && req.method === 'DELETE') {
    if (!isAdminAuthorized()) return sendJson(res, 401, { error: 'Unauthorized.' });
    const slug = store.sanitizeSlug(parsedUrl.query.slug);
    if (slug === 'default') {
      return sendJson(res, 400, { error: 'Cannot delete the default cafe.' });
    }
    const cafes = await store.readCafes();
    if (!cafes[slug]) {
      return sendJson(res, 404, { error: 'Cafe not found.' });
    }
    delete cafes[slug];
    await store.writeCafes(cafes);
    return sendJson(res, 200, { deleted: slug });
  }

  // API: POST /api/admin/cafes/reset-leaderboard
  if (pathname === '/api/admin/cafes/reset-leaderboard' && req.method === 'POST') {
    if (!isAdminAuthorized()) return sendJson(res, 401, { error: 'Unauthorized.' });
    try {
      const body = await parseBody(req);
      const slug = store.sanitizeSlug(body.slug);
      await store.resetLeaderboard(slug);
      return sendJson(res, 200, { reset: slug });
    } catch {
      return sendJson(res, 400, { error: 'Invalid request.' });
    }
  }

  // API: GET /api/leaderboard?game=reaction-time&mode=all
  if (pathname === '/api/leaderboard' && req.method === 'GET') {
    const game = String(parsedUrl.query.game || 'reaction-time');
    const mode = String(parsedUrl.query.mode || 'all');
    const db = await store.readLeaderboard(cafeSlug);
    let entries = Array.isArray(db[game]) ? db[game] : [];
    if (mode !== 'all') {
      entries = entries.filter((e) => e.mode === mode);
    }
    entries.sort((a, b) => a.scoreMs - b.scoreMs);
    return sendJson(res, 200, { entries: entries.slice(0, 50) });
  }

  // API: POST /api/leaderboard
  if (pathname === '/api/leaderboard' && req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const game = String(body.game || 'reaction-time');
      const name = String(body.name || 'Guest').trim().slice(0, 24) || 'Guest';
      const scoreMs = Math.round(Number(body.scoreMs));
      const quickMs = Math.round(Number(body.quickMs || scoreMs));
      const slowMs = Math.round(Number(body.slowMs || scoreMs));
      const mode = body.mode === '1-round' ? '1-round' : '5-round';

      if (!Number.isFinite(scoreMs) || scoreMs < 50 || scoreMs > 10000) {
        return sendJson(res, 400, { error: 'Invalid reaction time score.' });
      }

      const db = await store.readLeaderboard(cafeSlug);
      if (!Array.isArray(db[game])) {
        db[game] = [];
      }

      const entry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name,
        scoreMs,
        quickMs,
        slowMs,
        mode,
        tier: computeTier(scoreMs),
        createdAt: new Date().toISOString(),
      };

      db[game].push(entry);
      db[game].sort((a, b) => a.scoreMs - b.scoreMs);
      db[game] = db[game].slice(0, 100);
      await store.writeLeaderboard(db, cafeSlug);

      const rank = db[game].findIndex((e) => e.id === entry.id) + 1;
      return sendJson(res, 201, { entry, rank });
    } catch {
      return sendJson(res, 400, { error: 'Invalid request body.' });
    }
  }

  // API: POST /api/rooms (Create 2P room)
  if (pathname === '/api/rooms' && req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const code = await generateRoomCode('2p', cafeSlug);
      const playerId = `p1-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const name = String(body.name || 'Player 1').trim().slice(0, 16) || 'Player 1';
      const game = String(body.game || 'guess-the-person');
      const config = body.config || {};

      const room = {
        code,
        cafeSlug,
        game,
        phase: 'lobby',
        config,
        round: 1,
        playStartedAt: null,
        nhieStats: { matches: 0, differences: 0, funnyMoments: [] },
        rps: game === 'rock-paper-scissors' ? { targetWins: 3, roundResult: null, lastChoices: null, matchWinner: null } : null,
        ttt: game === 'tic-tac-toe' ? { board: Array(9).fill(null), turnIdx: 0, winnerIdx: null, isDraw: false, winLine: null } : null,
        dab: game === 'dots-and-boxes' ? { size: 4, hLines: Array(12).fill(null), vLines: Array(12).fill(null), boxes: Array(9).fill(null), turnIdx: 0, winnerIdx: null, isDraw: false } : null,
        tap: game === 'tap-race' ? { target: 50, winnerIdx: null } : null,
        players: [
          {
            id: playerId,
            name,
            score: 0,
            secret: null,
            done: false,
            won: false,
            attempts: 0,
            lastGuess: null,
            lastClue: '',
            revealedHints: 1,
            extraHints: [],
            hintsRequested: 0,
            pointsEarned: 0,
          },
        ],
      };
      await store.setRoom('2p', cafeSlug, code, room);
      return sendJson(res, 201, { code, playerId, state: sanitizeRoomForPlayer(room, playerId) });
    } catch {
      return sendJson(res, 400, { error: 'Could not create room.' });
    }
  }

  // API: POST /api/rooms/join
  if (pathname === '/api/rooms/join' && req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const code = String(body.code || '').trim();
      const name = String(body.name || 'Player 2').trim().slice(0, 16) || 'Player 2';
      const room = await store.getRoom('2p', cafeSlug, code);
      if (!room) {
        return sendJson(res, 404, { error: 'Room not found. Check the 4-digit code.' });
      }
      if (room.players.length >= 2) {
        return sendJson(res, 400, { error: 'Room is already full (2/2 players).' });
      }
      const playerId = `p2-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      room.players.push({
        id: playerId,
        name,
        score: 0,
        secret: null,
        done: false,
        won: false,
        attempts: 0,
        lastGuess: null,
        lastClue: '',
        revealedHints: 1,
        extraHints: [],
        hintsRequested: 0,
        pointsEarned: 0,
      });
      const immediatePlayGames = ['never-have-i-ever', 'rock-paper-scissors', 'tic-tac-toe', 'dots-and-boxes', 'tap-race'];
      room.phase = immediatePlayGames.includes(room.game) ? 'play' : 'pick';
      await store.setRoom('2p', cafeSlug, code, room);
      return sendJson(res, 200, { code, playerId, state: sanitizeRoomForPlayer(room, playerId) });
    } catch {
      return sendJson(res, 400, { error: 'Could not join room.' });
    }
  }

  // API: GET /api/rooms/state?code=1234&playerId=...
  if (pathname === '/api/rooms/state' && req.method === 'GET') {
    const code = String(parsedUrl.query.code || '').trim();
    const playerId = String(parsedUrl.query.playerId || '').trim();
    const room = await store.getRoom('2p', cafeSlug, code);
    if (!room) {
      return sendJson(res, 404, { error: 'Room expired or not found.' });
    }
    return sendJson(res, 200, { state: sanitizeRoomForPlayer(room, playerId) });
  }

  // API: POST /api/rooms/action
  if (pathname === '/api/rooms/action' && req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const code = String(body.code || '').trim();
      const playerId = String(body.playerId || '').trim();
      const action = String(body.action || '');
      const room = await store.getRoom('2p', cafeSlug, code);
      if (!room) return sendJson(res, 404, { error: 'Room not found.' });

      const meIdx = room.players.findIndex((p) => p.id === playerId);
      if (meIdx === -1) return sendJson(res, 403, { error: 'Not in this room.' });
      const me = room.players[meIdx];
      const opp = room.players[meIdx === 0 ? 1 : 0];

      if (action === 'set-secret') {
        me.secret = body.secret;
        if (opp && opp.secret && room.phase === 'pick') {
          room.phase = 'play';
          room.playStartedAt = Date.now();
        }
      } else if (action === 'request-hint') {
        if (opp && opp.secret && Array.isArray(opp.secret.hints) && me.revealedHints < opp.secret.hints.length) {
          me.revealedHints += 1;
          me.hintsRequested += 1;
        }
      } else if (action === 'send-hint-to-opponent') {
        const text = String(body.hint || '').trim().slice(0, 80);
        if (opp && text) {
          opp.extraHints.push(text);
          opp.hintsRequested += 1;
        }
      } else if (action === 'guess-person') {
        if (!me.done && opp && opp.secret) {
          const g = normalizeGuess(body.guess);
          const target = normalizeGuess(opp.secret.name);
          const aliases = Array.isArray(opp.secret.aliases) ? opp.secret.aliases.map(normalizeGuess) : [];
          me.attempts += 1;
          me.lastGuess = body.guess;
          if (g.length >= 2 && (g === target || aliases.includes(g))) {
            me.done = true;
            me.won = true;
            const pts = Math.max(2, 10 - me.hintsRequested * 2);
            me.pointsEarned = pts;
            me.score += pts;
            me.lastClue = 'CORRECT!';
          } else {
            me.lastClue = 'WRONG';
          }
        }
      } else if (action === 'guess-number') {
        if (!me.done && opp && opp.secret) {
          const guess = Number(body.guess);
          const secretNum = Number(opp.secret.number);
          me.attempts += 1;
          me.lastGuess = guess;
          if (guess === secretNum) {
            me.done = true;
            me.won = true;
            const basePts = Math.max(10, 100 - (me.attempts - 1) * 10);
            const bonus = me.attempts < 5 ? 25 : 0;
            me.pointsEarned = basePts + bonus;
            me.score += me.pointsEarned;
            me.lastClue = 'CRACKED!';
          } else {
            me.lastClue = guess < secretNum ? 'TOO LOW! TRY HIGHER' : 'TOO HIGH! TRY LOWER';
          }
        }
      } else if (action === 'give-up') {
        me.done = true;
        me.won = false;
        me.pointsEarned = 0;
      } else if (action === 'nhie-answer') {
        if (room.phase === 'play' && (body.choice === 'have' || body.choice === 'never')) {
          me.nhieChoice = body.choice;
          if (opp && opp.nhieChoice) {
            room.phase = 'reveal';
            const stmt = room.config?.deck?.[room.round - 1];
            if (me.nhieChoice === opp.nhieChoice) {
              room.nhieStats.matches += 1;
              if (me.nhieChoice === 'have' && stmt) {
                room.nhieStats.funnyMoments.push(stmt.text);
              }
            } else {
              room.nhieStats.differences += 1;
            }
          }
        }
      } else if (action === 'nhie-next') {
        if (room.phase === 'reveal') {
          const total = Array.isArray(room.config?.deck) ? room.config.deck.length : 15;
          room.players.forEach((p) => {
            p.nhieChoice = null;
          });
          if (room.round >= total) {
            room.phase = 'results';
          } else {
            room.round += 1;
            room.phase = 'play';
          }
        }
      } else if (action === 'next-round') {
        if (room.phase === 'results') {
          room.round += 1;
          room.phase = 'pick';
          room.playStartedAt = null;
          room.players.forEach((p) => {
            p.secret = null;
            p.done = false;
            p.won = false;
            p.attempts = 0;
            p.lastGuess = null;
            p.lastClue = '';
            p.revealedHints = 1;
            p.extraHints = [];
            p.hintsRequested = 0;
            p.pointsEarned = 0;
          });
        }
      } else if (action === 'rps-pick' && room.game === 'rock-paper-scissors') {
        if (room.phase === 'play' && ['rock', 'paper', 'scissors'].includes(body.choice) && !me.rpsChoice) {
          me.rpsChoice = body.choice;
          if (opp && opp.rpsChoice) {
            const c0 = room.players[0].rpsChoice;
            const c1 = room.players[1].rpsChoice;
            let roundResult = 'draw';
            if (c0 !== c1) {
              const p0Wins =
                (c0 === 'rock' && c1 === 'scissors') ||
                (c0 === 'paper' && c1 === 'rock') ||
                (c0 === 'scissors' && c1 === 'paper');
              if (p0Wins) {
                room.players[0].score += 1;
                roundResult = 'p0';
              } else {
                room.players[1].score += 1;
                roundResult = 'p1';
              }
            }
            const target = room.rps?.targetWins || 3;
            let matchWinner = null;
            if (room.players[0].score >= target) matchWinner = 0;
            else if (room.players[1].score >= target) matchWinner = 1;
            room.rps = { targetWins: target, roundResult, lastChoices: [c0, c1], matchWinner };
            room.phase = matchWinner !== null ? 'results' : 'reveal';
          }
        }
      } else if (action === 'rps-next' && room.game === 'rock-paper-scissors') {
        if (room.phase === 'reveal') {
          room.round += 1;
          room.players.forEach((p) => { p.rpsChoice = null; });
          room.phase = 'play';
        }
      } else if (action === 'rps-rematch' && room.game === 'rock-paper-scissors') {
        room.round = 1;
        room.players.forEach((p) => { p.score = 0; p.rpsChoice = null; });
        room.rps = { targetWins: 3, roundResult: null, lastChoices: null, matchWinner: null };
        room.phase = 'play';
      } else if (action === 'ttt-move' && room.game === 'tic-tac-toe') {
        const idx = Number(body.index);
        if (room.phase === 'play' && room.ttt && meIdx === room.ttt.turnIdx && Number.isInteger(idx) && idx >= 0 && idx < 9 && room.ttt.board[idx] === null) {
          const sym = meIdx === 0 ? 'X' : 'O';
          room.ttt.board[idx] = sym;
          const lines = [
            [0, 1, 2], [3, 4, 5], [6, 7, 8],
            [0, 3, 6], [1, 4, 7], [2, 5, 8],
            [0, 4, 8], [2, 4, 6],
          ];
          const winLine = lines.find(([a, b, c]) => room.ttt.board[a] && room.ttt.board[a] === room.ttt.board[b] && room.ttt.board[a] === room.ttt.board[c]) || null;
          if (winLine) {
            me.score += 1;
            room.ttt.winnerIdx = meIdx;
            room.ttt.winLine = winLine;
            room.phase = 'results';
          } else if (room.ttt.board.every((c) => c !== null)) {
            room.ttt.isDraw = true;
            room.phase = 'results';
          } else {
            room.ttt.turnIdx = 1 - room.ttt.turnIdx;
          }
        }
      } else if (action === 'ttt-rematch' && room.game === 'tic-tac-toe') {
        room.round += 1;
        room.ttt = { board: Array(9).fill(null), turnIdx: room.round % 2 === 0 ? 1 : 0, winnerIdx: null, isDraw: false, winLine: null };
        room.phase = 'play';
      } else if (action === 'dab-move' && room.game === 'dots-and-boxes') {
        const type = body.type;
        const idx = Number(body.index);
        if (room.phase === 'play' && room.dab && meIdx === room.dab.turnIdx && Number.isInteger(idx) && idx >= 0 && idx < 12) {
          const arr = type === 'h' ? room.dab.hLines : type === 'v' ? room.dab.vLines : null;
          if (arr && arr[idx] === null) {
            arr[idx] = meIdx;
            let completed = 0;
            for (let r = 0; r < 3; r += 1) {
              for (let c = 0; c < 3; c += 1) {
                const bIdx = r * 3 + c;
                if (room.dab.boxes[bIdx] === null) {
                  const top = room.dab.hLines[r * 3 + c] !== null;
                  const bot = room.dab.hLines[(r + 1) * 3 + c] !== null;
                  const left = room.dab.vLines[r * 4 + c] !== null;
                  const right = room.dab.vLines[r * 4 + (c + 1)] !== null;
                  if (top && bot && left && right) {
                    room.dab.boxes[bIdx] = meIdx;
                    me.score += 1;
                    completed += 1;
                  }
                }
              }
            }
            if (room.dab.boxes.every((b) => b !== null)) {
              const s0 = room.players[0].score;
              const s1 = room.players[1].score;
              if (s0 === s1) room.dab.isDraw = true;
              else room.dab.winnerIdx = s0 > s1 ? 0 : 1;
              room.phase = 'results';
            } else if (completed === 0) {
              room.dab.turnIdx = 1 - room.dab.turnIdx;
            }
          }
        }
      } else if (action === 'dab-rematch' && room.game === 'dots-and-boxes') {
        room.round += 1;
        room.players.forEach((p) => { p.score = 0; });
        room.dab = { size: 4, hLines: Array(12).fill(null), vLines: Array(12).fill(null), boxes: Array(9).fill(null), turnIdx: 0, winnerIdx: null, isDraw: false };
        room.phase = 'play';
      } else if (action === 'tap-hit' && room.game === 'tap-race') {
        if (room.phase === 'play' && room.tap) {
          const inc = Math.min(10, Math.max(1, Math.round(Number(body.count) || 1)));
          me.score = Math.min(room.tap.target, me.score + inc);
          if (me.score >= room.tap.target) {
            room.tap.winnerIdx = meIdx;
            room.phase = 'results';
          }
        }
      } else if (action === 'tap-rematch' && room.game === 'tap-race') {
        room.round += 1;
        room.players.forEach((p) => { p.score = 0; });
        room.tap = { target: 50, winnerIdx: null };
        room.phase = 'play';
      }

      if (room.phase === 'play' && room.players.length === 2 && room.players.every((p) => p.done)) {
        room.phase = 'results';
      }

      await store.setRoom('2p', cafeSlug, code, room);
      return sendJson(res, 200, { state: sanitizeRoomForPlayer(room, playerId) });
    } catch {
      return sendJson(res, 400, { error: 'Invalid room action.' });
    }
  }

  // API: POST /api/mp/rooms (Create 3-10 player room)
  if (pathname === '/api/mp/rooms' && req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const code = await generateRoomCode('mp', cafeSlug);
      const playerId = `mp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const name = String(body.name || 'Host').trim().slice(0, 16) || 'Host';
      const game = String(body.game || 'guess-the-spy');

      const room = {
        code,
        cafeSlug,
        game,
        phase: 'lobby',
        round: 1,
        turnIndex: 0,
        location: null,
        usedLocations: [],
        spyCategory: SPY_CATEGORIES_POOL[body.category] ? body.category : 'Locations',
        spyId: null,
        winner: null,
        winReason: '',
        tdCategory: body.category || 'All',
        tdDifficulty: body.difficulty || 'Mild',
        tdPromptMode: body.promptMode === 'own' ? 'own' : 'suggest',
        tdActivePlayerId: null,
        tdSpinTargetDeg: 0,
        tdChoice: null,
        tdPrompt: null,
        tdOutcome: null,
        mpNhieMode: body.mode === 'own' ? 'own' : 'inbuilt',
        mpNhieCategory: body.category || 'All',
        mpNhieTotalRounds: Number(body.totalRounds) || 15,
        mpNhieDeck: [],
        mpNhieAuthorId: null,
        mpNhieCurrent: null,
        mpNhieHistory: [],
        wa: game === 'word-association' ? { promptWord: '', totalRounds: 5, history: [] } : null,
        dag: game === 'draw-and-guess' ? { drawerIdx: 0, wordChoices: [], secretWord: null, strokes: [], guesses: [], roundWinnerId: null, totalRounds: Number(body.totalRounds) || 3 } : null,
        players: [{ id: playerId, name, isHost: true, ready: false, voteFor: null, dagScore: 0 }],
      };
      await store.setRoom('mp', cafeSlug, code, room);
      return sendJson(res, 201, { code, playerId, state: sanitizeMpRoom(room, playerId) });
    } catch {
      return sendJson(res, 400, { error: 'Could not create multiplayer room.' });
    }
  }

  // API: POST /api/mp/rooms/join
  if (pathname === '/api/mp/rooms/join' && req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const code = String(body.code || '').trim();
      const name = String(body.name || 'Player').trim().slice(0, 16) || 'Player';
      const room = await store.getRoom('mp', cafeSlug, code);
      if (!room) return sendJson(res, 404, { error: 'Room not found. Check the 4-digit code.' });
      if (room.phase !== 'lobby') return sendJson(res, 400, { error: 'Game already in progress.' });
      if (room.players.length >= 10) return sendJson(res, 400, { error: 'Room is full (10/10 players).' });

      const playerId = `mp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      room.players.push({ id: playerId, name, isHost: false, ready: false, voteFor: null, dagScore: 0 });
      await store.setRoom('mp', cafeSlug, code, room);
      return sendJson(res, 200, { code, playerId, state: sanitizeMpRoom(room, playerId) });
    } catch {
      return sendJson(res, 400, { error: 'Could not join room.' });
    }
  }

  // API: GET /api/mp/rooms/state
  if (pathname === '/api/mp/rooms/state' && req.method === 'GET') {
    const code = String(parsedUrl.query.code || '').trim();
    const playerId = String(parsedUrl.query.playerId || '').trim();
    const room = await store.getRoom('mp', cafeSlug, code);
    if (!room) return sendJson(res, 404, { error: 'Room not found.' });
    return sendJson(res, 200, { state: sanitizeMpRoom(room, playerId) });
  }

  // API: POST /api/mp/rooms/action
  if (pathname === '/api/mp/rooms/action' && req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const code = String(body.code || '').trim();
      const playerId = String(body.playerId || '').trim();
      const action = String(body.action || '');
      const room = await store.getRoom('mp', cafeSlug, code);
      if (!room) return sendJson(res, 404, { error: 'Room not found.' });

      const me = room.players.find((p) => p.id === playerId);
      if (!me) return sendJson(res, 403, { error: 'Not in this room.' });

      function startNewSpyRound() {
        const categoryPool = SPY_CATEGORIES_POOL[room.spyCategory] || SPY_CATEGORIES_POOL.Locations;
        const available = categoryPool.filter((loc) => !room.usedLocations.includes(loc));
        const pool = available.length > 0 ? available : categoryPool;
        const chosenLoc = pool[Math.floor(Math.random() * pool.length)];
        room.usedLocations.push(chosenLoc);
        if (room.usedLocations.length > 18) room.usedLocations.shift();

        const spy = room.players[Math.floor(Math.random() * room.players.length)];
        room.location = chosenLoc;
        room.spyId = spy.id;
        room.turnIndex = 0;
        room.winner = null;
        room.winReason = '';
        room.phase = 'reveal';
        room.players.forEach((p) => {
          p.ready = false;
          p.voteFor = null;
        });
      }

      if (action === 'start-game') {
        if (!me.isHost) return sendJson(res, 403, { error: 'Only host can start.' });
        if (room.players.length < 3) return sendJson(res, 400, { error: 'Need at least 3 players.' });
        startNewSpyRound();
      } else if (action === 'ready-questions') {
        me.ready = true;
        if (room.players.every((p) => p.ready)) {
          room.phase = 'questions';
          room.discussStartedAt = Date.now();
        }
      } else if (action === 'force-questions') {
        if (me.isHost && room.phase === 'reveal') {
          room.phase = 'questions';
          room.discussStartedAt = Date.now();
        }
      } else if (action === 'start-vote') {
        if (room.phase === 'questions') {
          room.phase = 'voting';
        }
      } else if (action === 'cast-vote') {
        if (room.phase === 'voting' && !me.voteFor && body.targetId) {
          me.voteFor = String(body.targetId);
          if (room.players.every((p) => p.voteFor)) {
            const counts = {};
            room.players.forEach((p) => {
              counts[p.voteFor] = (counts[p.voteFor] || 0) + 1;
            });
            let maxVotes = 0;
            Object.values(counts).forEach((c) => {
              if (c > maxVotes) maxVotes = c;
            });
            const topIds = Object.keys(counts).filter((id) => counts[id] === maxVotes);
            const spyCaught = topIds.length === 1 && topIds[0] === room.spyId;
            room.winner = spyCaught ? 'players' : 'spy';
            room.winReason = spyCaught
              ? 'The group identified the Spy!'
              : 'The Spy avoided detection!';
            room.phase = 'results';
          }
        }
      } else if (action === 'spy-guess') {
        if (me.id === room.spyId && (room.phase === 'questions' || room.phase === 'voting')) {
          const g = normalizeGuess(body.location);
          const actual = normalizeGuess(room.location);
          const correct = g === actual;
          room.winner = correct ? 'spy' : 'players';
          room.winReason = correct
            ? `The Spy guessed the secret location (${room.location})!`
            : `The Spy guessed "${body.location}" — wrong!`;
          room.phase = 'results';
        }
      } else if (action === 'play-again') {
        if (room.phase === 'results') {
          room.round += 1;
          startNewSpyRound();
        }
      } else if (action === 'td-config') {
        if (me.isHost && room.phase === 'lobby') {
          if (body.category) room.tdCategory = String(body.category);
          if (body.difficulty) room.tdDifficulty = String(body.difficulty);
          if (body.promptMode) room.tdPromptMode = body.promptMode === 'own' ? 'own' : 'suggest';
        }
      } else if (action === 'td-start' || action === 'td-next') {
        if (room.players.length >= 3) {
          if (action === 'td-next') room.round += 1;
          const candidates = room.players.filter((p) => p.id !== room.tdActivePlayerId);
          const pool = candidates.length > 0 ? candidates : room.players;
          const picked = pool[Math.floor(Math.random() * pool.length)];
          const pickedIdx = room.players.findIndex((p) => p.id === picked.id);
          const sliceAngle = 360 / room.players.length;
          // Pointer is at top (0 deg). Center of slice i is at i * sliceAngle + sliceAngle / 2.
          // Rotating wheel clockwise by (360 - center) aligns slice i with top pointer.
          const sliceCenter = pickedIdx * sliceAngle + sliceAngle / 2;
          const baseTurns = 360 * 5;
          const jitter = (Math.random() - 0.5) * (sliceAngle * 0.45);
          room.tdSpinTargetDeg = baseTurns + (360 - sliceCenter) + jitter;
          room.tdActivePlayerId = picked.id;
          room.tdChoice = null;
          room.tdPrompt = null;
          room.tdOutcome = null;
          room.phase = 'spin';
        }
      } else if (action === 'td-spin-done') {
        if (room.phase === 'spin') {
          room.phase = 'select';
        }
      } else if (action === 'td-choose') {
        if (room.phase === 'select' && me.id === room.tdActivePlayerId) {
          const type = body.type === 'dare' ? 'dare' : 'truth';
          room.tdChoice = type;
          if (room.tdPromptMode === 'own') {
            room.tdPrompt = {
              type,
              category: 'Group Choice',
              difficulty: 'Live',
              text:
                type === 'truth'
                  ? 'The group at the table will ask you a Truth question out loud!'
                  : 'The group at the table will give you a Dare out loud!',
            };
          } else {
            room.tdPrompt = body.prompt || {
              type,
              category: room.tdCategory,
              difficulty: room.tdDifficulty,
              text: 'Share a fun story with the table!',
            };
          }
          room.phase = 'challenge';
        }
      } else if (action === 'td-outcome') {
        if (room.phase === 'challenge' && me.id === room.tdActivePlayerId) {
          room.tdOutcome = body.outcome === 'skip' ? 'skipped' : 'completed';
          room.phase = 'done';
        }
      } else if (action === 'mp-nhie-config') {
        if (me.isHost && room.phase === 'lobby') {
          if (body.mode) room.mpNhieMode = body.mode === 'own' ? 'own' : 'inbuilt';
          if (body.category) room.mpNhieCategory = String(body.category);
          if (body.totalRounds) room.mpNhieTotalRounds = Number(body.totalRounds) || 15;
        }
      } else if (action === 'mp-nhie-start') {
        if (me.isHost && room.players.length >= 3) {
          room.round = 1;
          room.mpNhieHistory = [];
          room.players.forEach((p) => {
            p.mpNhieChoice = null;
            p.mpNhieHaveCount = 0;
          });
          if (room.mpNhieMode === 'own') {
            room.mpNhieAuthorId = room.players[0].id;
            room.mpNhieCurrent = null;
            room.phase = 'write';
          } else {
            room.mpNhieDeck = Array.isArray(body.deck) ? body.deck : [];
            room.mpNhieCurrent = room.mpNhieDeck[0] || { category: 'Fun', text: 'Bunked a lecture!' };
            room.phase = 'play';
          }
        }
      } else if (action === 'mp-nhie-submit-stmt') {
        if (room.phase === 'write' && me.id === room.mpNhieAuthorId) {
          const text = String(body.text || '').trim().slice(0, 140);
          if (text) {
            room.mpNhieCurrent = { category: 'Custom', text, author: me.name };
            room.players.forEach((p) => {
              p.mpNhieChoice = null;
            });
            room.phase = 'play';
          }
        }
      } else if (action === 'mp-nhie-answer') {
        if (room.phase === 'play' && (body.choice === 'have' || body.choice === 'never')) {
          me.mpNhieChoice = body.choice;
          if (room.players.every((p) => p.mpNhieChoice)) {
            const havePlayers = room.players.filter((p) => p.mpNhieChoice === 'have').map((p) => p.name);
            const neverPlayers = room.players.filter((p) => p.mpNhieChoice === 'never').map((p) => p.name);
            room.players.forEach((p) => {
              if (p.mpNhieChoice === 'have') p.mpNhieHaveCount = (p.mpNhieHaveCount || 0) + 1;
            });
            room.mpNhieHistory.push({
              round: room.round,
              text: room.mpNhieCurrent?.text || '',
              haveCount: havePlayers.length,
              neverCount: neverPlayers.length,
              havePlayers,
            });
            room.phase = 'reveal';
          }
        }
      } else if (action === 'mp-nhie-next') {
        if (room.phase === 'reveal') {
          room.players.forEach((p) => {
            p.mpNhieChoice = null;
          });
          if (room.round >= room.mpNhieTotalRounds) {
            room.phase = 'results';
            await store.saveMpRoomResult({
              roomCode: room.code,
              game: 'mp-nhie',
              cafe: room.cafeSlug || 'default',
              rounds: room.mpNhieTotalRounds,
              players: room.players.map((p) => ({ name: p.name, haveCount: p.mpNhieHaveCount || 0 })),
              finishedAt: new Date().toISOString(),
            }, room.cafeSlug || 'default');
          } else {
            room.round += 1;
            if (room.mpNhieMode === 'own') {
              const nextAuthor = room.players[(room.round - 1) % room.players.length];
              room.mpNhieAuthorId = nextAuthor.id;
              room.mpNhieCurrent = null;
              room.phase = 'write';
            } else {
              room.mpNhieCurrent = room.mpNhieDeck[room.round - 1] || room.mpNhieCurrent;
              room.phase = 'play';
            }
          }
        }
      } else if (action === 'wa-start' && room.game === 'word-association') {
        if (me.isHost && room.players.length >= 3) {
          room.round = 1;
          const promptWord = WA_PROMPTS[Math.floor(Math.random() * WA_PROMPTS.length)];
          room.wa = { promptWord, totalRounds: 5, history: [] };
          room.players.forEach((p) => { p.waWord = null; });
          room.phase = 'play';
        }
      } else if (action === 'wa-submit' && room.game === 'word-association') {
        if (room.phase === 'play' && !me.waWord) {
          const word = String(body.word || '').trim().slice(0, 28);
          if (word) {
            me.waWord = word;
            if (room.players.every((p) => Boolean(p.waWord))) {
              room.wa.history.push({
                round: room.round,
                prompt: room.wa.promptWord,
                words: room.players.map((p) => ({ name: p.name, word: p.waWord })),
              });
              room.phase = 'reveal';
            }
          }
        }
      } else if (action === 'wa-reveal' && room.game === 'word-association') {
        if (me.isHost && room.phase === 'play') {
          room.wa.history.push({
            round: room.round,
            prompt: room.wa.promptWord,
            words: room.players.map((p) => ({ name: p.name, word: p.waWord || '—' })),
          });
          room.phase = 'reveal';
        }
      } else if (action === 'wa-next' && room.game === 'word-association') {
        if (room.phase === 'reveal') {
          room.players.forEach((p) => { p.waWord = null; });
          if (room.round >= (room.wa?.totalRounds || 5)) {
            room.phase = 'results';
          } else {
            room.round += 1;
            const used = (room.wa?.history || []).map((h) => h.prompt);
            const avail = WA_PROMPTS.filter((w) => !used.includes(w));
            const pool = avail.length > 0 ? avail : WA_PROMPTS;
            room.wa.promptWord = pool[Math.floor(Math.random() * pool.length)];
            room.phase = 'play';
          }
        }
      } else if (action === 'dag-start' && room.game === 'draw-and-guess') {
        if (me.isHost && room.players.length >= 3) {
          room.round = 1;
          room.players.forEach((p) => { p.dagScore = 0; });
          const shuffled = [...DAG_WORDS].sort(() => Math.random() - 0.5);
          room.dag = {
            drawerIdx: 0,
            wordChoices: shuffled.slice(0, 3),
            secretWord: null,
            strokes: [],
            guesses: [],
            roundWinnerId: null,
            totalRounds: room.players.length,
          };
          room.phase = 'pick-word';
        }
      } else if (action === 'dag-pick-word' && room.game === 'draw-and-guess') {
        const drawer = room.players[room.dag?.drawerIdx || 0];
        if (room.phase === 'pick-word' && drawer && drawer.id === me.id && body.word) {
          room.dag.secretWord = String(body.word).trim().slice(0, 32);
          room.dag.strokes = [];
          room.dag.guesses = [];
          room.dag.roundWinnerId = null;
          room.phase = 'draw';
        }
      } else if (action === 'dag-stroke' && room.game === 'draw-and-guess') {
        const drawer = room.players[room.dag?.drawerIdx || 0];
        if (room.phase === 'draw' && drawer && drawer.id === me.id) {
          if (body.clear) {
            room.dag.strokes = [];
          } else if (body.stroke && Array.isArray(body.stroke.points)) {
            room.dag.strokes.push({
              color: String(body.stroke.color || '#ffffff').slice(0, 20),
              size: Math.min(16, Math.max(2, Number(body.stroke.size) || 4)),
              points: body.stroke.points.slice(0, 200),
            });
            if (room.dag.strokes.length > 150) room.dag.strokes.shift();
          }
        }
      } else if (action === 'dag-guess' && room.game === 'draw-and-guess') {
        const drawer = room.players[room.dag?.drawerIdx || 0];
        if (room.phase === 'draw' && drawer && drawer.id !== me.id) {
          const text = String(body.text || '').trim().slice(0, 40);
          if (text) {
            if (normalizeGuess(text) === normalizeGuess(room.dag.secretWord)) {
              me.dagScore = (me.dagScore || 0) + 10;
              drawer.dagScore = (drawer.dagScore || 0) + 5;
              room.dag.roundWinnerId = me.id;
              room.dag.guesses.push({ name: me.name, text: `${text} (CORRECT!)`, correct: true });
              room.phase = 'reveal';
            } else {
              room.dag.guesses.push({ name: me.name, text, correct: false });
              if (room.dag.guesses.length > 12) room.dag.guesses.shift();
            }
          }
        }
      } else if ((action === 'dag-next' || action === 'dag-skip') && room.game === 'draw-and-guess') {
        if (room.phase === 'reveal' || (action === 'dag-skip' && room.phase === 'draw' && me.isHost)) {
          if (action === 'dag-skip' && room.phase === 'draw') {
            room.phase = 'reveal';
          } else if (room.round >= room.players.length) {
            room.phase = 'results';
          } else {
            room.round += 1;
            room.dag.drawerIdx = (room.dag.drawerIdx + 1) % room.players.length;
            const shuffled = [...DAG_WORDS].sort(() => Math.random() - 0.5);
            room.dag.wordChoices = shuffled.slice(0, 3);
            room.dag.secretWord = null;
            room.dag.strokes = [];
            room.dag.guesses = [];
            room.dag.roundWinnerId = null;
            room.phase = 'pick-word';
          }
        }
      }

      await store.setRoom('mp', cafeSlug, code, room);
      return sendJson(res, 200, { state: sanitizeMpRoom(room, playerId) });
    } catch {
      return sendJson(res, 400, { error: 'Invalid multiplayer action.' });
    }
  }

  // Static file serving & multi-cafe / admin routes
  let safePath = path.normalize(pathname).replace(/^(\.\.[/\\])+/, '');
  if (safePath === '/' || safePath === '\\' || /^\/c\/[a-zA-Z0-9_-]+\/?$/.test(pathname)) {
    safePath = '/index.html';
  } else if (pathname === '/admin' || pathname === '/admin/') {
    safePath = '/admin.html';
  }
  const filePath = path.join(PUBLIC_DIR, safePath);

  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.readFile(filePath, (err, content) => {
    if (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404);
        return res.end('Not found');
      }
      res.writeHead(500);
      return res.end('Server error');
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(content);
  });
}

module.exports = handleRequest;
