'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const os = require('node:os');

const ROOT = __dirname;
const IS_VERCEL = Boolean(process.env.VERCEL);
const SEED_DB_PATH = path.join(ROOT, 'db.json');
const DB_PATH = IS_VERCEL ? path.join(os.tmpdir(), 'veer-hospital-db.json') : SEED_DB_PATH;
const UPLOADS_DIR = IS_VERCEL
  ? path.join(os.tmpdir(), 'veer-hospital-uploads', 'resumes')
  : path.join(ROOT, 'uploads', 'resumes');
const IMAGES_UPLOAD_DIR = IS_VERCEL
  ? path.join(os.tmpdir(), 'veer-hospital-uploads', 'images')
  : path.join(ROOT, 'images', 'uploads');
const PORT = Number(process.env.PORT || 3000);
const COOKIE_NAME = 'veer_admin_session';
const MAX_RESUME_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

// Ensure private resume directory exists safely (never crash on read-only FS)
function ensureDir(dir) {
  try {
    fs.mkdirSync(dir, { recursive: true });
    return true;
  } catch (err) {
    console.warn('Could not create directory:', dir, err.message);
    return false;
  }
}
ensureDir(UPLOADS_DIR);
ensureDir(IMAGES_UPLOAD_DIR);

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
  process.env.SESSION_SECRET || crypto.createHash('sha256').update(`${ROOT}:veer-secret`).digest('hex');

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

const COMPRESSIBLE_EXTS = new Set(['.html', '.css', '.js', '.json', '.svg', '.txt', '.xml']);

const VALID_COLLECTIONS = new Set([
  'departments',
  'doctors',
  'services',
  'articles',
  'jobs',
  'testimonials',
  'gallery',
  'inquiries',
  'applications',
]);

const VALID_APP_STATUSES = new Set(['new', 'shortlisted', 'interviewed', 'hired', 'rejected']);
const VALID_INQ_STATUSES = new Set(['new', 'reviewed', 'resolved']);

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  ...(process.env.NODE_ENV === 'production'
    ? { 'Strict-Transport-Security': 'max-age=31536000; includeSubDomains' }
    : {}),
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://translate.google.com https://translate.googleapis.com https://translate-pa.googleapis.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://translate.googleapis.com https://www.gstatic.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: https: blob:",
    "connect-src 'self' https://translate.googleapis.com https://translate-pa.googleapis.com",
    "frame-src https://translate.google.com https://translate.googleapis.com https://maps.google.com https://www.google.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; '),
};

// Simple in-memory rate limiter
const rateBuckets = new Map();
function isRateLimited(key, maxRequests, windowMs) {
  const now = Date.now();
  const list = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
  if (list.length >= maxRequests) {
    rateBuckets.set(key, list);
    return true;
  }
  list.push(now);
  rateBuckets.set(key, list);
  return false;
}

// Periodically prune stale rate-limit buckets
setInterval(() => {
  const cutoff = Date.now() - 15 * 60 * 1000;
  for (const [k, list] of rateBuckets.entries()) {
    const kept = list.filter((ts) => ts > cutoff);
    if (kept.length === 0) rateBuckets.delete(k);
    else rateBuckets.set(k, kept);
  }
}, 5 * 60 * 1000).unref();

function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) return fwd.split(',')[0].trim();
  return req.socket.remoteAddress || 'unknown';
}

// In-memory caches to handle traffic spikes with minimal disk I/O
let dbCache = { data: null, mtimeMs: 0 };
const staticCache = new Map();

function readDb() {
  const sourcePath = fs.existsSync(DB_PATH) ? DB_PATH : SEED_DB_PATH;
  if (IS_VERCEL && !fs.existsSync(DB_PATH) && fs.existsSync(SEED_DB_PATH)) {
    try {
      fs.copyFileSync(SEED_DB_PATH, DB_PATH);
    } catch {
      // Fall back to reading seed DB directly
    }
  }
  const activePath = fs.existsSync(DB_PATH) ? DB_PATH : sourcePath;
  try {
    const st = fs.statSync(activePath);
    if (dbCache.data && dbCache.mtimeMs === st.mtimeMs) {
      return dbCache.data;
    }
    const raw = fs.readFileSync(activePath, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.applications)) parsed.applications = [];
    if (!Array.isArray(parsed.inquiries)) parsed.inquiries = [];
    if (!Array.isArray(parsed.gallery)) parsed.gallery = [];
    dbCache = { data: parsed, mtimeMs: st.mtimeMs };
    return parsed;
  } catch (err) {
    if (dbCache.data) return dbCache.data;
    throw err;
  }
}

function writeDb(data) {
  const tmp = `${DB_PATH}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  fs.renameSync(tmp, DB_PATH);
  try {
    const st = fs.statSync(DB_PATH);
    dbCache = { data, mtimeMs: st.mtimeMs };
  } catch {
    dbCache = { data: null, mtimeMs: 0 };
  }
}

function sendJson(req, res, status, payload, extraHeaders = {}) {
  const body = Buffer.from(JSON.stringify(payload), 'utf8');
  const headers = {
    ...SECURITY_HEADERS,
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  };
  const acceptEnc = String(req.headers['accept-encoding'] || '');
  if (body.length > 1024 && /\bgzip\b/.test(acceptEnc)) {
    const gz = zlib.gzipSync(body);
    headers['Content-Encoding'] = 'gzip';
    headers['Vary'] = 'Accept-Encoding';
    headers['Content-Length'] = gz.length;
    res.writeHead(status, headers);
    res.end(gz);
    return;
  }
  headers['Content-Length'] = body.length;
  res.writeHead(status, headers);
  res.end(body);
}

function readRawBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    let aborted = false;
    req.on('data', (chunk) => {
      if (aborted) return;
      size += chunk.length;
      if (size > maxBytes) {
        aborted = true;
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (aborted) return;
      resolve(Buffer.concat(chunks));
    });
    req.on('error', (err) => {
      if (!aborted) reject(err);
    });
  });
}

async function readJsonBody(req, maxBytes = 1024 * 1024) {
  const buf = await readRawBody(req, maxBytes);
  const raw = buf.toString('utf8');
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error('Invalid JSON payload');
  }
}

// Lightweight zero-dependency multipart/form-data parser for PDF resume uploads
function parseMultipart(buffer, contentType) {
  const match = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType || '');
  if (!match) throw new Error('Missing multipart boundary.');
  const boundary = `--${(match[1] || match[2]).trim()}`;
  const boundaryBuf = Buffer.from(boundary, 'utf8');
  const fields = {};
  const files = {};

  let start = buffer.indexOf(boundaryBuf);
  if (start === -1) throw new Error('Invalid multipart body.');

  while (start !== -1) {
    start += boundaryBuf.length;
    // Closing boundary "--"
    if (buffer[start] === 0x2d && buffer[start + 1] === 0x2d) break;
    // Skip CRLF
    if (buffer[start] === 0x0d && buffer[start + 1] === 0x0a) start += 2;
    else if (buffer[start] === 0x0a) start += 1;

    const nextBoundary = buffer.indexOf(boundaryBuf, start);
    if (nextBoundary === -1) break;

    let partEnd = nextBoundary;
    if (buffer[partEnd - 2] === 0x0d && buffer[partEnd - 1] === 0x0a) partEnd -= 2;
    else if (buffer[partEnd - 1] === 0x0a) partEnd -= 1;

    const headerEnd = buffer.indexOf(Buffer.from('\r\n\r\n'), start);
    let sepLen = 4;
    let hEnd = headerEnd;
    if (hEnd === -1) {
      hEnd = buffer.indexOf(Buffer.from('\n\n'), start);
      sepLen = 2;
    }
    if (hEnd === -1 || hEnd >= partEnd) {
      start = nextBoundary;
      continue;
    }

    const headerText = buffer.subarray(start, hEnd).toString('utf8');
    const bodyBuf = buffer.subarray(hEnd + sepLen, partEnd);

    const dispMatch = /content-disposition:[^\r\n]*?name="([^"]+)"/i.exec(headerText);
    if (dispMatch) {
      const name = dispMatch[1];
      const fileMatch = /filename="([^"]*)"/i.exec(headerText);
      const typeMatch = /content-type:\s*([^\r\n;]+)/i.exec(headerText);
      if (fileMatch) {
        files[name] = {
          filename: path.basename(fileMatch[1] || ''),
          contentType: (typeMatch ? typeMatch[1] : '').trim().toLowerCase(),
          data: bodyBuf,
        };
      } else {
        fields[name] = bodyBuf.toString('utf8');
      }
    }

    start = nextBoundary;
  }

  return { fields, files };
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) {
      try {
        out[k] = decodeURIComponent(v);
      } catch {
        out[k] = v;
      }
    }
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
  if (storedHash.startsWith('scrypt:')) {
    const parts = storedHash.split(':');
    if (parts.length !== 3) return false;
    const [, salt, hexHash] = parts;
    const derived = crypto.scryptSync(password, salt, 64);
    const target = Buffer.from(hexHash, 'hex');
    return derived.length === target.length && crypto.timingSafeEqual(derived, target);
  }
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

function sanitizeFilename(name) {
  return String(name || 'resume.pdf')
    .replace(/[^a-zA-Z0-9._ -]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120) || 'resume.pdf';
}

function sanitizeText(val, maxLen = 2000) {
  return String(val ?? '').trim().slice(0, maxLen);
}

function isPdfBuffer(buf) {
  // Check strict %PDF- magic header
  return (
    Buffer.isBuffer(buf) &&
    buf.length >= 5 &&
    buf[0] === 0x25 && // %
    buf[1] === 0x50 && // P
    buf[2] === 0x44 && // D
    buf[3] === 0x46 && // F
    buf[4] === 0x2d    // -
  );
}

// Strict magic-byte detection for PNG, JPG/JPEG, and WebP images only
function detectAllowedImageExt(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return '.png';
  }
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return '.jpg';
  }
  // WebP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return '.webp';
  }
  return null;
}

function safeDeleteResume(storedFile) {
  if (!storedFile || !/^[a-zA-Z0-9-]+\.pdf$/.test(storedFile)) return;
  const full = path.join(UPLOADS_DIR, storedFile);
  if (!full.startsWith(UPLOADS_DIR)) return;
  if (fs.existsSync(full)) {
    try {
      fs.unlinkSync(full);
    } catch {
      // ignore unlink error
    }
  }
}

async function handleApi(req, res, url) {
  const { pathname } = url;
  const ip = getClientIp(req);

  // Health-check endpoint for uptime monitoring
  if (pathname === '/api/health' && req.method === 'GET') {
    let dbOk = false;
    try {
      const checkPath = fs.existsSync(DB_PATH) ? DB_PATH : SEED_DB_PATH;
      fs.accessSync(checkPath, fs.constants.R_OK);
      dbOk = true;
    } catch {
      dbOk = false;
    }
    return sendJson(req, res, dbOk ? 200 : 503, {
      status: dbOk ? 'ok' : 'degraded',
      runtime: IS_VERCEL ? 'vercel-serverless' : 'node-server',
      uptimeSec: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  }

  // Same-origin CSRF guard on state-changing requests
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const origin = req.headers.origin;
    if (origin) {
      try {
        const originHost = new URL(origin).host;
        const reqHost = req.headers.host || '';
        if (originHost && reqHost && originHost !== reqHost) {
          return sendJson(req, res, 403, { error: 'Cross-origin request blocked.' });
        }
      } catch {
        return sendJson(req, res, 403, { error: 'Invalid origin header.' });
      }
    }
  }

  // Public data endpoint (omits private inquiries & career applications, CDN-cacheable)
  if (pathname === '/api/data' && req.method === 'GET') {
    const db = readDb();
    const { inquiries, applications, ...publicDb } = db;
    void inquiries;
    void applications;
    return sendJson(req, res, 200, publicDb, {
      'Cache-Control': 'public, max-age=30, s-maxage=60, stale-while-revalidate=300',
    });
  }

  // Contact form submission
  if (pathname === '/api/contact' && req.method === 'POST') {
    if (isRateLimited(`contact:${ip}`, 10, 10 * 60 * 1000)) {
      return sendJson(req, res, 429, {
        error: 'Too many submissions. Please wait a few minutes and try again.',
      });
    }
    let body;
    try {
      body = await readJsonBody(req, 64 * 1024);
    } catch (err) {
      return sendJson(req, res, 400, { error: err.message });
    }
    const fullName = sanitizeText(body.fullName, 120);
    const email = sanitizeText(body.email, 160);
    const phone = sanitizeText(body.phone, 40);
    const subject = sanitizeText(body.subject, 200);
    const message = sanitizeText(body.message, 4000);

    if (fullName.length < 2) return sendJson(req, res, 400, { error: 'Enter your full name.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return sendJson(req, res, 400, { error: 'Enter a valid email address.' });
    }
    if (!subject) return sendJson(req, res, 400, { error: 'Enter a subject for your inquiry.' });
    if (message.length < 10) {
      return sendJson(req, res, 400, { error: 'Message must be at least 10 characters.' });
    }

    const db = readDb();
    const entry = {
      id: `inq-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      fullName,
      email,
      phone,
      subject,
      message,
      status: 'new',
      createdAt: new Date().toISOString(),
    };
    db.inquiries = [entry, ...db.inquiries];
    writeDb(db);
    return sendJson(req, res, 201, {
      message: 'Thank you. Your inquiry has been received by our reception desk.',
      id: entry.id,
    });
  }

  // Public Career Application with PDF-only resume upload (<= 5 MB)
  if (pathname === '/api/careers/apply' && req.method === 'POST') {
    if (isRateLimited(`apply:${ip}`, 8, 10 * 60 * 1000)) {
      return sendJson(req, res, 429, {
        error: 'Too many applications submitted recently. Please try again shortly.',
      });
    }

    const ct = String(req.headers['content-type'] || '');
    if (!ct.toLowerCase().startsWith('multipart/form-data')) {
      return sendJson(req, res, 400, { error: 'Please submit using multipart form data with a PDF resume.' });
    }

    let raw;
    try {
      // Allow slight multipart envelope overhead above 5 MB file
      raw = await readRawBody(req, MAX_RESUME_BYTES + 256 * 1024);
    } catch (err) {
      if (err.message === 'PAYLOAD_TOO_LARGE') {
        return sendJson(req, res, 413, { error: 'Resume file must be under 5 MB.' });
      }
      return sendJson(req, res, 400, { error: 'Could not read upload payload.' });
    }

    let parsed;
    try {
      parsed = parseMultipart(raw, ct);
    } catch (err) {
      return sendJson(req, res, 400, { error: err.message });
    }

    const f = parsed.fields;
    const resume = parsed.files.resume;

    const jobId = sanitizeText(f.jobId, 80);
    const jobTitle = sanitizeText(f.jobTitle, 160);
    const fullName = sanitizeText(f.fullName, 120);
    const email = sanitizeText(f.email, 160);
    const phone = sanitizeText(f.phone, 40);
    const city = sanitizeText(f.city, 120);
    const qualification = sanitizeText(f.qualification, 180);
    const experience = sanitizeText(f.experience, 80);
    const currentRole = sanitizeText(f.currentRole, 120);
    const coverLetter = sanitizeText(f.coverLetter, 3000);

    if (!jobTitle) return sendJson(req, res, 400, { error: 'Please select a position to apply for.' });
    if (fullName.length < 2) return sendJson(req, res, 400, { error: 'Enter your full name.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return sendJson(req, res, 400, { error: 'Enter a valid email address.' });
    }
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) {
      return sendJson(req, res, 400, { error: 'Enter a valid phone number.' });
    }
    if (!resume || !resume.data || resume.data.length === 0) {
      return sendJson(req, res, 400, { error: 'Please upload your CV / Resume in PDF format.' });
    }
    if (resume.data.length > MAX_RESUME_BYTES) {
      return sendJson(req, res, 413, { error: 'Resume file size must be 5 MB or smaller.' });
    }
    if (!/\.pdf$/i.test(resume.filename)) {
      return sendJson(req, res, 400, { error: 'Only PDF (.pdf) files are accepted.' });
    }
    if (resume.contentType && resume.contentType !== 'application/pdf' && resume.contentType !== 'application/octet-stream') {
      return sendJson(req, res, 400, { error: 'Only PDF documents are allowed.' });
    }
    if (!isPdfBuffer(resume.data)) {
      return sendJson(req, res, 400, { error: 'The uploaded file is not a valid PDF document.' });
    }

    const storedFile = `${crypto.randomUUID()}.pdf`;
    ensureDir(UPLOADS_DIR);
ensureDir(IMAGES_UPLOAD_DIR);
    const dest = path.join(UPLOADS_DIR, storedFile);
    fs.writeFileSync(dest, resume.data);

    const db = readDb();
    const entry = {
      id: `app-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      jobId: jobId || 'general',
      jobTitle,
      fullName,
      email,
      phone,
      city,
      qualification,
      experience,
      currentRole,
      coverLetter,
      resumeFile: storedFile,
      resumeOriginalName: sanitizeFilename(resume.filename),
      resumeSizeBytes: resume.data.length,
      status: 'new',
      createdAt: new Date().toISOString(),
    };
    db.applications = [entry, ...db.applications];
    writeDb(db);

    return sendJson(req, res, 201, {
      message: 'Your application and PDF resume have been submitted successfully. Our HR team will contact you soon.',
      id: entry.id,
    });
  }

  // Admin auth status / sign-in / sign-out
  if (pathname === '/api/admin/auth') {
    if (req.method === 'GET') {
      const session = getSession(req);
      if (!session) return sendJson(req, res, 401, { authenticated: false });
      return sendJson(req, res, 200, {
        authenticated: true,
        user: { email: session.email, name: session.name, role: session.role },
      });
    }
    if (req.method === 'DELETE') {
      return sendJson(
        req,
        res,
        200,
        { ok: true },
        { 'Set-Cookie': `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0` }
      );
    }
    if (req.method === 'POST') {
      if (isRateLimited(`login:${ip}`, 10, 15 * 60 * 1000)) {
        return sendJson(req, res, 429, {
          error: 'Too many sign-in attempts. Please wait 15 minutes.',
        });
      }
      let body;
      try {
        body = await readJsonBody(req, 16 * 1024);
      } catch (err) {
        return sendJson(req, res, 400, { error: err.message });
      }
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const adminEmail = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
      const adminHash = String(process.env.ADMIN_PASSWORD_HASH || '').trim();
      const adminPlain = String(process.env.ADMIN_PASSWORD || '');

      if (!adminEmail || (!adminHash && !adminPlain)) {
        return sendJson(req, res, 503, {
          error: 'Admin sign-in is not configured on the server.',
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
        return sendJson(req, res, 401, { error: 'Invalid email or password.' });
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
        req,
        res,
        200,
        { ok: true, user: { email: user.email, name: user.name, role: user.role } },
        {
          'Set-Cookie': `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=43200${secureFlag}`,
        }
      );
    }
  }

  // Protected Admin Image Upload (PNG, JPG, JPEG, WebP only, <= 5 MB)
  if (pathname === '/api/admin/upload-image' && req.method === 'POST') {
    const session = getSession(req);
    if (!session) return sendJson(req, res, 401, { error: 'Unauthorized. Please sign in.' });

    const ct = String(req.headers['content-type'] || '');
    if (!ct.toLowerCase().startsWith('multipart/form-data')) {
      return sendJson(req, res, 400, { error: 'Please upload an image using multipart form data.' });
    }

    let raw;
    try {
      raw = await readRawBody(req, MAX_IMAGE_BYTES + 256 * 1024);
    } catch (err) {
      if (err.message === 'PAYLOAD_TOO_LARGE') {
        return sendJson(req, res, 413, { error: 'Image must be 5 MB or smaller.' });
      }
      return sendJson(req, res, 400, { error: 'Could not read image upload.' });
    }

    let parsed;
    try {
      parsed = parseMultipart(raw, ct);
    } catch (err) {
      return sendJson(req, res, 400, { error: err.message });
    }

    const file = parsed.files.image;
    if (!file || !file.data || file.data.length === 0) {
      return sendJson(req, res, 400, { error: 'Please select an image file to upload.' });
    }
    if (file.data.length > MAX_IMAGE_BYTES) {
      return sendJson(req, res, 413, { error: 'Image size must be 5 MB or smaller.' });
    }
    if (!/\.(png|jpe?g|webp)$/i.test(file.filename)) {
      return sendJson(req, res, 400, { error: 'Only PNG, JPG, JPEG, or WebP images are allowed.' });
    }
    const allowedMimes = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'application/octet-stream', '']);
    if (!allowedMimes.has(file.contentType)) {
      return sendJson(req, res, 400, { error: 'Invalid image file type. Only PNG, JPG, JPEG, or WebP allowed.' });
    }
    const detectedExt = detectAllowedImageExt(file.data);
    if (!detectedExt) {
      return sendJson(req, res, 400, { error: 'The uploaded file is not a valid PNG, JPG, JPEG, or WebP image.' });
    }

    if (IS_VERCEL) {
      const mime = detectedExt === '.png' ? 'image/png' : detectedExt === '.webp' ? 'image/webp' : 'image/jpeg';
      return sendJson(req, res, 201, {
        ok: true,
        url: `data:${mime};base64,${file.data.toString('base64')}`,
        sizeBytes: file.data.length,
      });
    }

    ensureDir(IMAGES_UPLOAD_DIR);
    const storedName = `${crypto.randomUUID()}${detectedExt}`;
    fs.writeFileSync(path.join(IMAGES_UPLOAD_DIR, storedName), file.data);
    return sendJson(req, res, 201, {
      ok: true,
      url: `images/uploads/${storedName}`,
      sizeBytes: file.data.length,
    });
  }

  // Protected Admin resume download / inline preview
  if (pathname.startsWith('/api/admin/resumes/') && req.method === 'GET') {
    const session = getSession(req);
    if (!session) return sendJson(req, res, 401, { error: 'Unauthorized.' });

    const fileName = path.basename(pathname);
    if (!/^[a-zA-Z0-9-]+\.pdf$/.test(fileName)) {
      return sendJson(req, res, 400, { error: 'Invalid file reference.' });
    }
    const full = path.join(UPLOADS_DIR, fileName);
    if (!full.startsWith(UPLOADS_DIR) || !fs.existsSync(full)) {
      return sendJson(req, res, 404, { error: 'Resume file not found.' });
    }

    const db = readDb();
    const record = db.applications.find((a) => a.resumeFile === fileName);
    const downloadName = sanitizeFilename(record ? record.resumeOriginalName : fileName);
    const asAttachment = url.searchParams.get('download') === '1';
    const stat = fs.statSync(full);

    res.writeHead(200, {
      ...SECURITY_HEADERS,
      'Content-Type': 'application/pdf',
      'Content-Length': stat.size,
      'Content-Disposition': `${asAttachment ? 'attachment' : 'inline'}; filename="${downloadName}"`,
      'Cache-Control': 'private, no-store',
    });
    fs.createReadStream(full).pipe(res);
    return;
  }

  // Protected Admin Content CRUD
  if (pathname === '/api/admin/content') {
    const session = getSession(req);
    if (!session) return sendJson(req, res, 401, { error: 'Unauthorized. Please sign in.' });

    if (req.method === 'GET') {
      return sendJson(req, res, 200, readDb());
    }

    let body;
    try {
      body = await readJsonBody(req, 5 * 1024 * 1024);
    } catch (err) {
      return sendJson(req, res, 400, { error: err.message });
    }

    const db = readDb();

    if (req.method === 'PUT') {
      if (body.section === 'hospital' && body.data && typeof body.data === 'object') {
        db.hospital = { ...db.hospital, ...body.data };
        writeDb(db);
        return sendJson(req, res, 200, { ok: true, db });
      }
      if (body.section === 'homepage' && body.data && typeof body.data === 'object') {
        db.homepage = { ...db.homepage, ...body.data };
        writeDb(db);
        return sendJson(req, res, 200, { ok: true, db });
      }
      return sendJson(req, res, 400, { error: 'Invalid section.' });
    }

    if (req.method === 'POST') {
      const col = String(body.collection || '');
      const item = body.item;
      if (!VALID_COLLECTIONS.has(col) || !item || typeof item !== 'object') {
        return sendJson(req, res, 400, { error: 'Invalid collection or item.' });
      }
      if (col === 'applications') {
        return sendJson(req, res, 400, { error: 'Applications can only be submitted from the careers page.' });
      }
      const list = Array.isArray(db[col]) ? db[col] : [];
      const id = sanitizeText(item.id, 100) || `${col.slice(0, 3)}-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
      const nextItem = { ...item, id };
      if (['departments', 'doctors', 'services', 'articles'].includes(col) && !nextItem.slug) {
        nextItem.slug = safeSlug(nextItem.name || nextItem.title || id);
      }
      const idx = list.findIndex((x) => x.id === id);
      if (idx >= 0) list[idx] = { ...list[idx], ...nextItem };
      else list.unshift(nextItem);
      db[col] = list;
      writeDb(db);
      return sendJson(req, res, 200, { ok: true, db, id });
    }

    if (req.method === 'PATCH') {
      const col = String(body.collection || '');
      const id = String(body.id || '');
      const status = String(body.status || '');
      if (col === 'applications' && VALID_APP_STATUSES.has(status)) {
        const target = db.applications.find((x) => x.id === id);
        if (!target) return sendJson(req, res, 404, { error: 'Application not found.' });
        target.status = status;
        writeDb(db);
        return sendJson(req, res, 200, { ok: true, db });
      }
      if (col === 'inquiries' && VALID_INQ_STATUSES.has(status)) {
        const target = db.inquiries.find((x) => x.id === id);
        if (!target) return sendJson(req, res, 404, { error: 'Inquiry not found.' });
        target.status = status;
        writeDb(db);
        return sendJson(req, res, 200, { ok: true, db });
      }
      return sendJson(req, res, 400, { error: 'Invalid status update.' });
    }

    if (req.method === 'DELETE') {
      const col = String(body.collection || '');
      const id = String(body.id || '');
      if (!VALID_COLLECTIONS.has(col) || !id) {
        return sendJson(req, res, 400, { error: 'Invalid collection or id.' });
      }
      if (col === 'applications') {
        const removed = db.applications.find((x) => x.id === id);
        if (removed && removed.resumeFile) safeDeleteResume(removed.resumeFile);
      }
      db[col] = (Array.isArray(db[col]) ? db[col] : []).filter((x) => x.id !== id);
      writeDb(db);
      return sendJson(req, res, 200, { ok: true, db });
    }
  }

  return sendJson(req, res, 404, { error: 'API endpoint not found.' });
}

function serveStatic(req, res, url) {
  let reqPath;
  try {
    reqPath = decodeURIComponent(url.pathname);
  } catch {
    res.writeHead(400, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad request');
    return;
  }

  if (reqPath === '/') reqPath = '/index.html';
  if (reqPath === '/favicon.ico') reqPath = '/images/veer-logo.jpg';

  // Block sensitive dotfiles, server code, database file, docs, and private uploads
  const lower = reqPath.toLowerCase();
  const baseName = path.basename(reqPath);
  if (
    baseName.startsWith('.') ||
    lower === '/server.js' ||
    lower === '/package.json' ||
    lower === '/package-lock.json' ||
    lower === '/db.json' ||
    lower === '/readme.md' ||
    lower.startsWith('/uploads/') ||
    lower.startsWith('/design-system/') ||
    lower.startsWith('/node_modules/')
  ) {
    res.writeHead(404, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  let filePath = path.normalize(path.join(ROOT, reqPath));
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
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
    res.writeHead(404, { ...SECURITY_HEADERS, 'Content-Type': 'text/html; charset=utf-8' });
    res.end(
      `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page Not Found | Veer Hospital</title><link rel="stylesheet" href="/css/styles.css"></head><body class="notfound-body"><div class="surface-card notfound-card"><p class="section-eyebrow">Error 404</p><h1>Page Not Found</h1><p>The hospital page you requested may have moved or is unavailable.</p><a class="btn btn-forest" href="/index.html">Return Home</a></div></body></html>`
    );
    return;
  }

  const stat = fs.statSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const mime = MIME_TYPES[ext] || 'application/octet-stream';
  const etag = `"${stat.size}-${Math.floor(stat.mtimeMs)}"`;

  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304, { ...SECURITY_HEADERS, ETag: etag });
    res.end();
    return;
  }

  const isStaticAsset = ['.jpg', '.jpeg', '.png', '.webp', '.svg', '.ico', '.woff2'].includes(ext);
  const cacheControl =
    ext === '.html'
      ? 'no-cache'
      : isStaticAsset
      ? 'public, max-age=604800, immutable'
      : 'public, max-age=3600';

  const baseHeaders = {
    ...SECURITY_HEADERS,
    'Content-Type': mime,
    'Cache-Control': cacheControl,
    ETag: etag,
  };

  const acceptEnc = String(req.headers['accept-encoding'] || '');
  if (COMPRESSIBLE_EXTS.has(ext) && /\bgzip\b/.test(acceptEnc) && stat.size > 1024) {
    const cached = staticCache.get(filePath);
    let gz;
    if (cached && cached.mtimeMs === stat.mtimeMs && cached.size === stat.size) {
      gz = cached.gz;
    } else {
      gz = zlib.gzipSync(fs.readFileSync(filePath));
      if (staticCache.size > 64) staticCache.clear();
      staticCache.set(filePath, { mtimeMs: stat.mtimeMs, size: stat.size, gz });
    }
    res.writeHead(200, {
      ...baseHeaders,
      'Content-Encoding': 'gzip',
      'Vary': 'Accept-Encoding',
      'Content-Length': gz.length,
    });
    res.end(gz);
    return;
  }

  res.writeHead(200, { ...baseHeaders, 'Content-Length': stat.size });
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
    if (!res.headersSent) {
      sendJson(req, res, 500, { error: 'Internal server error' });
    } else {
      res.end();
    }
  }
});

// Protect process against Slowloris / hanging sockets & unexpected errors
server.keepAliveTimeout = 65_000;
server.headersTimeout = 66_000;
server.requestTimeout = 30_000;

process.on('unhandledRejection', (err) => {
  console.error('Unhandled rejection:', err);
});
process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err);
});

server.listen(PORT, () => {
  console.log(`Veer Hospital server running at http://localhost:${PORT}`);
});
