'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const os = require('node:os');

const COOKIE_NAME = 'veer_admin_session';
const MAX_RESUME_BYTES = 5 * 1024 * 1024;
const TMP_DB_PATH = path.join(os.tmpdir(), 'veer-hospital-db.json');
const UPLOADS_DIR = path.join(os.tmpdir(), 'veer-hospital-uploads', 'resumes');
const SEED_CANDIDATES = [
  path.join(process.cwd(), 'db.json'),
  path.resolve(__dirname, '..', '..', 'db.json'),
];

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

const SESSION_SECRET =
  process.env.SESSION_SECRET ||
  crypto.createHash('sha256').update(`${process.env.ADMIN_EMAIL || 'veer'}:netlify-secret`).digest('hex');

function findSeedDb() {
  for (const p of SEED_CANDIDATES) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function readDb() {
  if (!fs.existsSync(TMP_DB_PATH)) {
    const seed = findSeedDb();
    if (seed) {
      try {
        fs.copyFileSync(seed, TMP_DB_PATH);
      } catch {
        const raw = fs.readFileSync(seed, 'utf8');
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed.applications)) parsed.applications = [];
        if (!Array.isArray(parsed.inquiries)) parsed.inquiries = [];
        if (!Array.isArray(parsed.gallery)) parsed.gallery = [];
        return parsed;
      }
    }
  }
  const source = fs.existsSync(TMP_DB_PATH) ? TMP_DB_PATH : findSeedDb();
  if (!source) {
    return {
      hospital: {},
      homepage: {},
      departments: [],
      doctors: [],
      services: [],
      articles: [],
      jobs: [],
      testimonials: [],
      gallery: [],
      inquiries: [],
      applications: [],
    };
  }
  const parsed = JSON.parse(fs.readFileSync(source, 'utf8'));
  if (!Array.isArray(parsed.applications)) parsed.applications = [];
  if (!Array.isArray(parsed.inquiries)) parsed.inquiries = [];
  if (!Array.isArray(parsed.gallery)) parsed.gallery = [];
  return parsed;
}

function writeDb(data) {
  const tmp = `${TMP_DB_PATH}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  fs.renameSync(tmp, TMP_DB_PATH);
}

function jsonResp(statusCode, payload, extraHeaders = {}) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
    body: JSON.stringify(payload),
  };
}

function getHeader(headers, name) {
  const lower = name.toLowerCase();
  for (const [k, v] of Object.entries(headers || {})) {
    if (k.toLowerCase() === lower) return String(v || '');
  }
  return '';
}

function parseCookies(header) {
  const out = {};
  for (const part of String(header || '').split(';')) {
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

function getSession(headers) {
  const cookies = parseCookies(getHeader(headers, 'cookie'));
  return verifyToken(cookies[COOKIE_NAME]);
}

function sanitizeText(val, maxLen = 2000) {
  return String(val ?? '').trim().slice(0, maxLen);
}

function sanitizeFilename(name) {
  return (
    String(name || 'resume.pdf')
      .replace(/[^a-zA-Z0-9._ -]/g, '_')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 120) || 'resume.pdf'
  );
}

function safeSlug(input) {
  return String(input || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function isPdfBuffer(buf) {
  return (
    Buffer.isBuffer(buf) &&
    buf.length >= 5 &&
    buf[0] === 0x25 &&
    buf[1] === 0x50 &&
    buf[2] === 0x44 &&
    buf[3] === 0x46 &&
    buf[4] === 0x2d
  );
}

function detectAllowedImageExt(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return null;
  if (
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
    buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a
  ) return '.png';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return '.jpg';
  if (
    buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
    buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50
  ) return '.webp';
  return null;
}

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
    if (buffer[start] === 0x2d && buffer[start + 1] === 0x2d) break;
    if (buffer[start] === 0x0d && buffer[start + 1] === 0x0a) start += 2;
    else if (buffer[start] === 0x0a) start += 1;

    const nextBoundary = buffer.indexOf(boundaryBuf, start);
    if (nextBoundary === -1) break;

    let partEnd = nextBoundary;
    if (buffer[partEnd - 2] === 0x0d && buffer[partEnd - 1] === 0x0a) partEnd -= 2;
    else if (buffer[partEnd - 1] === 0x0a) partEnd -= 1;

    let sepLen = 4;
    let hEnd = buffer.indexOf(Buffer.from('\r\n\r\n'), start);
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

function normalizeRoute(rawPath) {
  let p = String(rawPath || '/');
  if (p.startsWith('/.netlify/functions/api')) {
    p = p.slice('/.netlify/functions/api'.length);
    if (!p.startsWith('/')) p = `/${p}`;
    if (!p.startsWith('/api')) p = `/api${p}`;
  }
  return p.replace(/\/+$/, '') || '/';
}

exports.handler = async (event) => {
  const method = String(event.httpMethod || 'GET').toUpperCase();
  const route = normalizeRoute(event.path);
  const headers = event.headers || {};

  try {
    if (route === '/api/health' && method === 'GET') {
      return jsonResp(200, {
        status: 'ok',
        runtime: 'netlify-function',
        timestamp: new Date().toISOString(),
      });
    }

    if (route === '/api/data' && method === 'GET') {
      const db = readDb();
      const { inquiries, applications, ...publicDb } = db;
      void inquiries;
      void applications;
      return jsonResp(200, publicDb, {
        'Cache-Control': 'public, max-age=30, s-maxage=60, stale-while-revalidate=300',
      });
    }

    if (route === '/api/contact' && method === 'POST') {
      const body = JSON.parse(event.body || '{}');
      const fullName = sanitizeText(body.fullName, 120);
      const email = sanitizeText(body.email, 160);
      const phone = sanitizeText(body.phone, 40);
      const subject = sanitizeText(body.subject, 200);
      const message = sanitizeText(body.message, 4000);
      if (fullName.length < 2) return jsonResp(400, { error: 'Enter your full name.' });
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return jsonResp(400, { error: 'Enter a valid email address.' });
      if (!subject) return jsonResp(400, { error: 'Enter a subject for your inquiry.' });
      if (message.length < 10) return jsonResp(400, { error: 'Message must be at least 10 characters.' });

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
      return jsonResp(201, {
        message: 'Thank you. Your inquiry has been received by our reception desk.',
        id: entry.id,
      });
    }

    if (route === '/api/careers/apply' && method === 'POST') {
      const ct = getHeader(headers, 'content-type');
      if (!ct.toLowerCase().startsWith('multipart/form-data')) {
        return jsonResp(400, { error: 'Please submit using multipart form data with a PDF resume.' });
      }
      const rawBuf = Buffer.from(event.body || '', event.isBase64Encoded ? 'base64' : 'utf8');
      const { fields: f, files } = parseMultipart(rawBuf, ct);
      const resume = files.resume;
      const jobTitle = sanitizeText(f.jobTitle, 160);
      const fullName = sanitizeText(f.fullName, 120);
      const email = sanitizeText(f.email, 160);
      const phone = sanitizeText(f.phone, 40);

      if (!jobTitle) return jsonResp(400, { error: 'Please select a position to apply for.' });
      if (fullName.length < 2) return jsonResp(400, { error: 'Enter your full name.' });
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return jsonResp(400, { error: 'Enter a valid email address.' });
      if (phone.replace(/\D/g, '').length < 7) return jsonResp(400, { error: 'Enter a valid phone number.' });
      if (!resume || !resume.data || resume.data.length === 0) {
        return jsonResp(400, { error: 'Please upload your CV / Resume in PDF format.' });
      }
      if (resume.data.length > MAX_RESUME_BYTES) {
        return jsonResp(413, { error: 'Resume file size must be 5 MB or smaller.' });
      }
      if (!/\.pdf$/i.test(resume.filename) || !isPdfBuffer(resume.data)) {
        return jsonResp(400, { error: 'Only valid PDF (.pdf) documents are allowed.' });
      }

      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
      const storedFile = `${crypto.randomUUID()}.pdf`;
      fs.writeFileSync(path.join(UPLOADS_DIR, storedFile), resume.data);

      const db = readDb();
      const entry = {
        id: `app-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
        jobId: sanitizeText(f.jobId, 80) || 'general',
        jobTitle,
        fullName,
        email,
        phone,
        city: sanitizeText(f.city, 120),
        qualification: sanitizeText(f.qualification, 180),
        experience: sanitizeText(f.experience, 80),
        currentRole: sanitizeText(f.currentRole, 120),
        coverLetter: sanitizeText(f.coverLetter, 3000),
        resumeFile: storedFile,
        resumeOriginalName: sanitizeFilename(resume.filename),
        resumeSizeBytes: resume.data.length,
        status: 'new',
        createdAt: new Date().toISOString(),
      };
      db.applications = [entry, ...db.applications];
      writeDb(db);
      return jsonResp(201, {
        message: 'Your application and PDF resume have been submitted successfully.',
        id: entry.id,
      });
    }

    if (route === '/api/admin/auth') {
      if (method === 'GET') {
        const session = getSession(headers);
        if (!session) return jsonResp(401, { authenticated: false });
        return jsonResp(200, {
          authenticated: true,
          user: { email: session.email, name: session.name, role: session.role },
        });
      }
      if (method === 'DELETE') {
        return jsonResp(
          200,
          { ok: true },
          { 'Set-Cookie': `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=0` }
        );
      }
      if (method === 'POST') {
        const body = JSON.parse(event.body || '{}');
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');
        const adminEmail = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
        const adminHash = String(process.env.ADMIN_PASSWORD_HASH || '').trim();
        const adminPlain = String(process.env.ADMIN_PASSWORD || '');

        if (!adminEmail || (!adminHash && !adminPlain)) {
          return jsonResp(503, { error: 'Admin sign-in is not configured on the server.' });
        }

        const emailMatch =
          email.length === adminEmail.length &&
          crypto.timingSafeEqual(Buffer.from(email), Buffer.from(adminEmail));
        let passwordOk = false;
        if (adminHash) passwordOk = verifyPassword(password, adminHash);
        else if (adminPlain) {
          const a = Buffer.from(password);
          const b = Buffer.from(adminPlain);
          passwordOk = a.length === b.length && crypto.timingSafeEqual(a, b);
        }

        if (!emailMatch || !passwordOk) {
          return jsonResp(401, { error: 'Invalid email or password.' });
        }

        const user = {
          email: adminEmail,
          name: 'Veer Hospital Admin',
          role: 'super_admin',
          exp: Date.now() + 1000 * 60 * 60 * 12,
        };
        const token = signToken(user);
        return jsonResp(
          200,
          { ok: true, user: { email: user.email, name: user.name, role: user.role } },
          { 'Set-Cookie': `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=43200` }
        );
      }
    }

    if (route === '/api/admin/upload-image' && method === 'POST') {
      const session = getSession(headers);
      if (!session) return jsonResp(401, { error: 'Unauthorized. Please sign in.' });
      const ct = getHeader(headers, 'content-type');
      if (!ct.toLowerCase().startsWith('multipart/form-data')) {
        return jsonResp(400, { error: 'Please upload an image using multipart form data.' });
      }
      const rawBuf = Buffer.from(event.body || '', event.isBase64Encoded ? 'base64' : 'utf8');
      const { files } = parseMultipart(rawBuf, ct);
      const file = files.image;
      if (!file || !file.data || file.data.length === 0) {
        return jsonResp(400, { error: 'Please select an image file to upload.' });
      }
      if (file.data.length > MAX_RESUME_BYTES) {
        return jsonResp(413, { error: 'Image size must be 5 MB or smaller.' });
      }
      if (!/\.(png|jpe?g|webp)$/i.test(file.filename)) {
        return jsonResp(400, { error: 'Only PNG, JPG, JPEG, or WebP images are allowed.' });
      }
      const ext = detectAllowedImageExt(file.data);
      if (!ext) {
        return jsonResp(400, { error: 'The uploaded file is not a valid PNG, JPG, JPEG, or WebP image.' });
      }
      const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
      return jsonResp(201, {
        ok: true,
        url: `data:${mime};base64,${file.data.toString('base64')}`,
        sizeBytes: file.data.length,
      });
    }

    if (route.startsWith('/api/admin/resumes/') && method === 'GET') {
      const session = getSession(headers);
      if (!session) return jsonResp(401, { error: 'Unauthorized.' });
      const fileName = path.basename(route);
      if (!/^[a-zA-Z0-9-]+\.pdf$/.test(fileName)) return jsonResp(400, { error: 'Invalid file reference.' });
      const full = path.join(UPLOADS_DIR, fileName);
      if (!fs.existsSync(full)) return jsonResp(404, { error: 'Resume file not found.' });
      const db = readDb();
      const rec = db.applications.find((a) => a.resumeFile === fileName);
      const dlName = sanitizeFilename(rec ? rec.resumeOriginalName : fileName);
      const asAttach = event.queryStringParameters && event.queryStringParameters.download === '1';
      return {
        statusCode: 200,
        isBase64Encoded: true,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `${asAttach ? 'attachment' : 'inline'}; filename="${dlName}"`,
          'Cache-Control': 'private, no-store',
          'X-Content-Type-Options': 'nosniff',
        },
        body: fs.readFileSync(full).toString('base64'),
      };
    }

    if (route === '/api/admin/content') {
      const session = getSession(headers);
      if (!session) return jsonResp(401, { error: 'Unauthorized. Please sign in.' });
      if (method === 'GET') return jsonResp(200, readDb());

      const body = JSON.parse(event.body || '{}');
      const db = readDb();

      if (method === 'PUT') {
        if (body.section === 'hospital' && body.data && typeof body.data === 'object') {
          db.hospital = { ...db.hospital, ...body.data };
          writeDb(db);
          return jsonResp(200, { ok: true, db });
        }
        if (body.section === 'homepage' && body.data && typeof body.data === 'object') {
          db.homepage = { ...db.homepage, ...body.data };
          writeDb(db);
          return jsonResp(200, { ok: true, db });
        }
        return jsonResp(400, { error: 'Invalid section.' });
      }

      if (method === 'POST') {
        const col = String(body.collection || '');
        const item = body.item;
        if (!VALID_COLLECTIONS.has(col) || !item || typeof item !== 'object' || col === 'applications') {
          return jsonResp(400, { error: 'Invalid collection or item.' });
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
        return jsonResp(200, { ok: true, db, id });
      }

      if (method === 'PATCH') {
        const col = String(body.collection || '');
        const id = String(body.id || '');
        const status = String(body.status || '');
        if (col === 'applications' && VALID_APP_STATUSES.has(status)) {
          const t = db.applications.find((x) => x.id === id);
          if (!t) return jsonResp(404, { error: 'Application not found.' });
          t.status = status;
          writeDb(db);
          return jsonResp(200, { ok: true, db });
        }
        if (col === 'inquiries' && VALID_INQ_STATUSES.has(status)) {
          const t = db.inquiries.find((x) => x.id === id);
          if (!t) return jsonResp(404, { error: 'Inquiry not found.' });
          t.status = status;
          writeDb(db);
          return jsonResp(200, { ok: true, db });
        }
        return jsonResp(400, { error: 'Invalid status update.' });
      }

      if (method === 'DELETE') {
        const col = String(body.collection || '');
        const id = String(body.id || '');
        if (!VALID_COLLECTIONS.has(col) || !id) return jsonResp(400, { error: 'Invalid collection or id.' });
        if (col === 'applications') {
          const removed = db.applications.find((x) => x.id === id);
          if (removed && removed.resumeFile && /^[a-zA-Z0-9-]+\.pdf$/.test(removed.resumeFile)) {
            const fp = path.join(UPLOADS_DIR, removed.resumeFile);
            if (fs.existsSync(fp)) fs.unlinkSync(fp);
          }
        }
        db[col] = (Array.isArray(db[col]) ? db[col] : []).filter((x) => x.id !== id);
        writeDb(db);
        return jsonResp(200, { ok: true, db });
      }
    }

    return jsonResp(404, { error: 'API endpoint not found.' });
  } catch (err) {
    console.error('Netlify API error:', err);
    return jsonResp(500, { error: 'Internal server error.' });
  }
};
