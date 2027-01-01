'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = __dirname;
const DB_PATH = path.join(ROOT, 'db.json');
const PORT = Number(process.env.PORT || 3000);
const COOKIE_NAME = 'veer_admin_session';

// Load simple .env.local / .env values without external dependencies
for (const envFile of ['.env.local', '.env']) {
  const fullPath = path.join(ROOT, envFile);
  if (!fs.existsSync(fullPath)) continue;
  const lines = fs.readFileSync(fullPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = val;
  }
}

const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.createHash('sha256').update(ROOT).digest('hex');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

const VALID_COLLECTIONS = new Set([
  'departments',
  'doctors',
  'services',
  'articles',
  'jobs',
  'testimonials',
  'gallery',
  'inquiries',
]);

function readDb() {
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
}

function writeDb(data) {
  const tmp = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  fs.renameSync(tmp, DB_PATH);
}

function sendJson(res, status, payload, headers = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...headers,
  });
  res.end(JSON.stringify(payload));
}

function readBody(req, maxBytes = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

function signToken(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function verifyPassword(password, storedHash) {
  if (!password || !storedHash) return false;
  // Support scrypt:salt:hash format used by the original app
  if (storedHash.startsWith('scrypt:')) {
    const parts = storedHash.split(':');
    if (parts.length !== 3) return false;
    const [, salt, hexHash] = parts;
    const derived = crypto.scryptSync(password, salt, 64);
    const target = Buffer.from(hexHash, 'hex');
    return derived.length === target.length && crypto.timingSafeEqual(derived, target);
  }
  // Support plain salt:hash format
  const parts = storedHash.split(':');
  if (parts.length === 2 && /^[0-9a-f]+$/i.test(parts[1])) {
    const [salt, hexHash] = parts;
    const derived = crypto.scryptSync(password, salt, Math.floor(hexHash.length / 2));
    const target = Buffer.from(hexHash, 'hex');
    return derived.length === target.length && crypto.timingSafeEqual(derived, target);
  }
  return false;
}

function getSession(req) {
  const cookies = parseCookies(req);
  return verifyToken(cookies[COOKIE_NAME]);
}

function safeSlug(input) {
  return String(input || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function handleApi(req, res, url) {
  const { pathname } = url;

  // Public data endpoint (reads directly from db.json, omits private inquiries)
  if (pathname === '/api/data' && req.method === 'GET') {
    const db = readDb();
    const { inquiries, ...publicDb } = db;
    void inquiries;
    return sendJson(res, 200, publicDb);
  }

  // Contact form submission (writes directly into db.json)
  if (pathname === '/api/contact' && req.method === 'POST') {
    let body;
    try {
      body = await readBody(req);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
    const fullName = String(body.fullName || '').trim();
    const email = String(body.email || '').trim();
    const phone = String(body.phone || '').trim();
    const subject = String(body.subject || '').trim();
    const message = String(body.message || '').trim();

    if (fullName.length < 2) return sendJson(res, 400, { error: 'Enter your full name.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return sendJson(res, 400, { error: 'Enter a valid email address.' });
    }
    if (!subject) return sendJson(res, 400, { error: 'Enter a subject for your inquiry.' });
    if (message.length < 10) {
      return sendJson(res, 400, { error: 'Message must be at least 10 characters.' });
    }

    const db = readDb();
    const entry = {
      id: `inq-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      fullName,
      email,
      phone,
      subject,
      message,
      createdAt: new Date().toISOString(),
    };
    db.inquiries = Array.isArray(db.inquiries) ? [entry, ...db.inquiries] : [entry];
    writeDb(db);
    return sendJson(res, 201, {
      message: 'Thank you. Your inquiry has been received by our reception desk.',
      id: entry.id,
    });
  }

  // Admin auth status / sign-in / sign-out
  if (pathname === '/api/admin/auth') {
    if (req.method === 'GET') {
      const session = getSession(req);
      if (!session) return sendJson(res, 401, { authenticated: false });
      return sendJson(res, 200, {
        authenticated: true,
        user: { email: session.email, name: session.name, role: session.role },
      });
    }
    if (req.method === 'DELETE') {
      return sendJson(
        res,
        200,
        { ok: true },
        {
          'Set-Cookie': `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`,
        }
      );
    }
    if (req.method === 'POST') {
      let body;
      try {
        body = await readBody(req);
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const adminEmail = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
      const adminHash = String(process.env.ADMIN_PASSWORD_HASH || '').trim();
      const adminPlain = String(process.env.ADMIN_PASSWORD || '');

      if (!adminEmail || (!adminHash && !adminPlain)) {
        return sendJson(res, 503, {
          error:
            'Admin login is not configured. Set ADMIN_EMAIL and ADMIN_PASSWORD_HASH (or ADMIN_PASSWORD) in .env.local.',
        });
      }

      const emailMatch =
        email.length === adminEmail.length &&
        crypto.timingSafeEqual(Buffer.from(email), Buffer.from(adminEmail));
      let passwordOk = false;
      if (adminHash) {
        passwordOk = verifyPassword(password, adminHash);
      } else if (adminPlain) {
        const a = Buffer.from(password);
        const b = Buffer.from(adminPlain);
        passwordOk = a.length === b.length && crypto.timingSafeEqual(a, b);
      }

      if (!emailMatch || !passwordOk) {
        return sendJson(res, 401, { error: 'Invalid email or password.' });
      }

      const user = {
        email: adminEmail,
        name: 'Veer Hospital Admin',
        role: 'super_admin',
        exp: Date.now() + 1000 * 60 * 60 * 12,
      };
      const token = signToken(user);
      const secureFlag = process.env.NODE_ENV === 'production' ? '; Secure' : '';
      return sendJson(
        res,
        200,
        { ok: true, user: { email: user.email, name: user.name, role: user.role } },
        {
          'Set-Cookie': `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=43200${secureFlag}`,
        }
      );
    }
  }

  // Protected Admin Content CRUD directly on db.json
  if (pathname === '/api/admin/content') {
    const session = getSession(req);
    if (!session) return sendJson(res, 401, { error: 'Unauthorized. Please sign in.' });

    if (req.method === 'GET') {
      return sendJson(res, 200, readDb());
    }

    let body;
    try {
      body = await readBody(req, 5 * 1024 * 1024);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }

    const db = readDb();

    if (req.method === 'PUT') {
      if (body.section === 'hospital' && body.data && typeof body.data === 'object') {
        db.hospital = { ...db.hospital, ...body.data };
        writeDb(db);
        return sendJson(res, 200, { ok: true, db });
      }
      if (body.section === 'homepage' && body.data && typeof body.data === 'object') {
        db.homepage = { ...db.homepage, ...body.data };
        writeDb(db);
        return sendJson(res, 200, { ok: true, db });
      }
      return sendJson(res, 400, { error: 'Invalid section.' });
    }

    if (req.method === 'POST') {
      const col = String(body.collection || '');
      const item = body.item;
      if (!VALID_COLLECTIONS.has(col) || !item || typeof item !== 'object') {
        return sendJson(res, 400, { error: 'Invalid collection or item.' });
      }
      const list = Array.isArray(db[col]) ? db[col] : [];
      const id = String(item.id || `${col.slice(0, 3)}-${Date.now()}`);
      const nextItem = { ...item, id };
      if ('slug' in nextItem && !nextItem.slug) {
        nextItem.slug = safeSlug(nextItem.name || nextItem.title || id);
      }
      const idx = list.findIndex((x) => x.id === id);
      if (idx >= 0) list[idx] = nextItem;
      else list.unshift(nextItem);
      db[col] = list;
      writeDb(db);
      return sendJson(res, 200, { ok: true, db });
    }

    if (req.method === 'DELETE') {
      const col = String(body.collection || '');
      const id = String(body.id || '');
      if (!VALID_COLLECTIONS.has(col) || !id) {
        return sendJson(res, 400, { error: 'Invalid collection or id.' });
      }
      db[col] = (Array.isArray(db[col]) ? db[col] : []).filter((x) => x.id !== id);
      writeDb(db);
      return sendJson(res, 200, { ok: true, db });
    }
  }

  return sendJson(res, 404, { error: 'API endpoint not found.' });
}

function serveStatic(req, res, url) {
  let reqPath = decodeURIComponent(url.pathname);
  if (reqPath === '/') reqPath = '/index.html';

  // Block sensitive dotfiles & server code from direct download
  const baseName = path.basename(reqPath);
  if (
    baseName.startsWith('.') ||
    reqPath === '/server.js' ||
    reqPath === '/package.json' ||
    reqPath === '/package-lock.json'
  ) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  let filePath = path.normalize(path.join(ROOT, reqPath));
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  if (!path.extname(filePath)) {
    if (fs.existsSync(`${filePath}.html`)) filePath = `${filePath}.html`;
    else if (fs.existsSync(path.join(filePath, 'index.html'))) {
      filePath = path.join(filePath, 'index.html');
    }
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    const notFound = path.join(ROOT, 'index.html');
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    if (fs.existsSync(notFound)) {
      res.end(
        `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page Not Found | Veer Hospital</title><link rel="stylesheet" href="/css/styles.css"></head><body class="notfound-body"><div class="surface-card notfound-card"><p class="section-eyebrow">Error 404</p><h1>Page Not Found</h1><p>The hospital page you requested may have moved or is unavailable.</p><a class="btn btn-forest" href="/index.html">Return Home</a></div></body></html>`
      );
    } else {
      res.end('Not Found');
    }
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const mime = MIME_TYPES[ext] || 'application/octet-stream';
  res.writeHead(200, {
    'Content-Type': mime,
    'Cache-Control': ext === '.json' || ext === '.html' ? 'no-cache' : 'public, max-age=86400',
  });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    if (url.pathname.startsWith('/api/')) {
      await handleApi(req, res, url);
      return;
    }
    serveStatic(req, res, url);
  } catch (err) {
    console.error('Server error:', err);
    sendJson(res, 500, { error: 'Internal server error' });
  }
});

server.listen(PORT, () => {
  console.log(`Veer Hospital server running at http://localhost:${PORT}`);
});
