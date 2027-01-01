const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT || 5174);
const LAN_MODE = process.argv.includes('--lan') || process.env.LAN === '1';
const HOST = process.env.HOST || (LAN_MODE ? '0.0.0.0' : '127.0.0.1');
const DIST_DIR = fs.realpathSync(path.resolve(__dirname, 'dist'));

const MIME_TYPES = {
  '.html': 'text/html; charset=UTF-8',
  '.js': 'text/javascript; charset=UTF-8',
  '.mjs': 'text/javascript; charset=UTF-8',
  '.css': 'text/css; charset=UTF-8',
  '.json': 'application/json; charset=UTF-8',
  '.xml': 'application/xml; charset=UTF-8',
  '.txt': 'text/plain; charset=UTF-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

const STATIC_EXTS = new Set(Object.keys(MIME_TYPES));

function sendSecurityHeaders(res, relPath) {
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=(self)');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self' https://liem-barber-v6-api.caothanhtn147.workers.dev; media-src 'self' https://streams.fluxfm.de https://*.streamabc.net https://ice1.somafm.com https://*.somafm.com https://dublab.out.airtime.pro https://stream.zeno.fm https://*.zeno.fm; object-src 'none'; frame-ancestors 'none'"
  );
  // Only content-hashed /assets/* and immutable /fonts/* receive long-lived immutable cache
  const isImmutable = relPath.startsWith('assets/') || relPath.startsWith('fonts/');
  res.setHeader(
    'Cache-Control',
    isImmutable ? 'public, max-age=31536000, immutable' : 'public, max-age=0, must-revalidate'
  );
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=UTF-8' });
    res.end('Method Not Allowed');
    return;
  }

  let pathname;
  try {
    const rawUrl = (req.url || '/').split('?')[0];
    pathname = decodeURIComponent(rawUrl);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=UTF-8' });
    res.end('Bad Request');
    return;
  }

  if (pathname.includes('\0')) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=UTF-8' });
    res.end('Bad Request');
    return;
  }

  const normalized = path.posix.normalize(pathname).replace(/^\/+/, '');
  let targetPath = path.resolve(DIST_DIR, normalized || 'index.html');

  const rel = path.relative(DIST_DIR, targetPath);
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=UTF-8' });
    res.end('Forbidden');
    return;
  }

  const requestedExt = path.extname(targetPath).toLowerCase();
  const exists = fs.existsSync(targetPath) && fs.statSync(targetPath).isFile();

  if (!exists) {
    if (requestedExt && STATIC_EXTS.has(requestedExt)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=UTF-8' });
      res.end('Not Found');
      return;
    }
    targetPath = path.join(DIST_DIR, 'index.html');
  }

  // Symlink escape guard via realpath
  let realTarget;
  try {
    realTarget = fs.realpathSync(targetPath);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=UTF-8' });
    res.end('Not Found');
    return;
  }
  const realRel = path.relative(DIST_DIR, realTarget);
  if (realRel.startsWith('..') || path.isAbsolute(realRel)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=UTF-8' });
    res.end('Forbidden');
    return;
  }

  const ext = path.extname(realTarget).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(realTarget, (err, content) => {
    if (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=UTF-8' });
      res.end('Internal Server Error');
      return;
    }
    sendSecurityHeaders(res, realRel.replace(/\\/g, '/'));
    res.writeHead(200, { 'Content-Type': contentType });
    if (req.method === 'HEAD') res.end();
    else res.end(content);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`[LIEM BARBER OS V7.0] Serving securely at http://${HOST}:${PORT}${LAN_MODE ? ' (LAN mode)' : ''}`);
});
