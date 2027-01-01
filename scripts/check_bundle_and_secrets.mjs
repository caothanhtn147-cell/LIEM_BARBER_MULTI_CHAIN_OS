import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const SRC = path.join(ROOT, 'src');

const errors = [];

// 1. Verify required static files exist in dist/ (prevents SPA HTML 6.45MB fallback!)
const requiredStatic = [
  'index.html',
  'manifest.json',
  '_headers',
  'robots.txt',
  'sitemap.xml',
  'sw.js',
  '404.html',
  'favicon.ico',
  'icon-192.png',
  'icon-512.png',
  'apple-touch-icon.png',
  'media/liem-crest.webp',
  'media/lookbook-fade.webp',
  'media/lookbook-pompadour.webp',
  'media/lookbook-premlock.webp',
  'media/shop-interior.webp',
];
for (const rel of requiredStatic) {
  const full = path.join(DIST, rel);
  if (!fs.existsSync(full)) {
    errors.push(`MISSING_DIST_STATIC: ${rel}`);
  }
}

// 2. Measure initial HTML + CSS + Entry JS gzipped budget (<= 300 KB total)
const indexHtml = fs.readFileSync(path.join(DIST, 'index.html'), 'utf-8');
const htmlGz = zlib.gzipSync(Buffer.from(indexHtml)).length;
if (indexHtml.length > 15_000) {
  errors.push(`INDEX_HTML_TOO_LARGE: ${indexHtml.length} B (must be <= 15 KB; no inline base64!)`);
}

const entryAssets = [...indexHtml.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
let entryGzTotal = htmlGz;
const assetSummary = [];
for (const a of entryAssets) {
  const fp = path.join(DIST, a.replace(/^\/+/, ''));
  if (fs.existsSync(fp)) {
    const raw = fs.readFileSync(fp);
    const gz = zlib.gzipSync(raw).length;
    entryGzTotal += gz;
    assetSummary.push(`${a} (raw=${(raw.length / 1024).toFixed(1)}KB, gz=${(gz / 1024).toFixed(1)}KB)`);
  }
}
if (entryGzTotal > 300 * 1024) {
  errors.push(`INITIAL_BUNDLE_OVER_BUDGET: ${(entryGzTotal / 1024).toFixed(1)} KB gzip > 300 KB`);
}

// 3. Scan src/ and dist/ for forbidden regressions & secret leaks
const forbiddenPatterns = [
  { name: 'GITHUB_PAT_LEAK', re: /gh[pousr]_[A-Za-z0-9_]{20,}/ },
  { name: 'PUBLIC_NTFY_CHANNEL', re: /ntfy\.sh\/liem_barber_os/i },
  { name: 'LEGACY_NETLIFY_URL', re: /liembarbershop-os\.netlify\.app/i },
  { name: 'HARDCODED_BACKDOOR_999999', re: /inputPin\s*===\s*['"]999999['"]/ },
  { name: 'THIRD_PARTY_QR_EXFIL', re: /api\.qrserver\.com/i },
  { name: 'UNSAFE_LOCALSTORAGE_CLEAR', re: /localStorage\.clear\s*\(/ },
  { name: 'PLACEHOLDER_BANK_1019868712', re: /1019868712/ },
  { name: 'PLACEHOLDER_BANK_190916583399', re: /190916583399/ },
];

function walkFiles(dir, exts) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full, exts));
    else if (exts.includes(path.extname(entry.name))) out.push(full);
  }
  return out;
}

const BACKEND = path.join(ROOT, 'backend');
const filesToScan = [
  ...walkFiles(SRC, ['.ts', '.tsx', '.css']),
  ...walkFiles(BACKEND, ['.ts', '.js', '.sql', '.toml']),
  ...walkFiles(path.join(DIST, 'assets'), ['.js', '.css']),
  path.join(DIST, 'index.html'),
  path.join(ROOT, 'serve_app.cjs'),
].filter((f) => fs.existsSync(f));

for (const file of filesToScan) {
  const content = fs.readFileSync(file, 'utf-8');
  for (const rule of forbiddenPatterns) {
    if (rule.re.test(content)) {
      errors.push(`${rule.name} in ${path.relative(ROOT, file)}`);
    }
  }
}

console.log('=== LIEM BARBER V7.0 BUNDLE & SECURITY GATE ===');
console.log(`index.html raw: ${indexHtml.length} B (gzip: ${htmlGz} B)`);
console.log(`Initial entry gzipped total: ${(entryGzTotal / 1024).toFixed(1)} KB / 300 KB budget`);
for (const line of assetSummary) console.log(`  - ${line}`);

if (errors.length > 0) {
  console.error('GATE_FAILED:');
  for (const e of errors) console.error('  x', e);
  process.exit(1);
}
console.log('GATE_PASS: 0 bundle violations, 0 secret leaks, all static edge assets verified.');
