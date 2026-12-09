const fs = require('fs');
const path = require('path');
const http = require('http');

const envLocalPath = path.join(__dirname, '.env.local');
if (fs.existsSync(envLocalPath) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(envLocalPath);
}

const handleRequest = require('./lib/handler');
const store = require('./lib/store');

const PORT = process.env.PORT || 3000;
const ADMIN_KEY = process.env.ADMIN_KEY || 'cafeadmin123';

async function start() {
  await store.readCafes();
  await store.ensureLeaderboard('default');

  const server = http.createServer((req, res) => {
    handleRequest(req, res).catch((err) => {
      console.error('Unhandled request error:', err);
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      }
      res.end(JSON.stringify({ error: 'Internal server error' }));
    });
  });

  server.listen(PORT, () => {
    console.log(`CafeGames server running at http://localhost:${PORT} (storage=${store.USE_POSTGRES ? 'Neon Postgres' : 'Local JSON'})`);
    console.log(`Admin panel: http://localhost:${PORT}/admin (ADMIN_KEY=${ADMIN_KEY === 'cafeadmin123' ? 'cafeadmin123 [default]' : '[custom]'})`);
  });
}

start();
