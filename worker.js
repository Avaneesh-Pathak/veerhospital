import crypto from 'node:crypto';

const COOKIE_NAME = 'veer_admin_session';
const DB_KEY = 'veer_db_v1';
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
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

// Fallback in-memory copy when KV binding is not yet attached
let memDb = null;

function jsonResp(payload, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
  });
}

function getSecret(env) {
  return env.SESSION_SECRET || crypto.createHash('sha256').update(`${env.ADMIN_EMAIL || 'veer'}:cf-secret`).digest('hex');
}

function parseCookies(header) {
  const out = {};
  for (const part of String(header || '').split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) {
      try { out[k] = decodeURIComponent(v); } catch { out[k] = v; }
    }
  }
  return out;
}

function signToken(payload, secret) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token, secret) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = crypto.createHmac('sha256', secret).update(body).digest('base64url');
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

function getSession(req, env) {
  const cookies = parseCookies(req.headers.get('cookie'));
  return verifyToken(cookies[COOKIE_NAME], getSecret(env));
}

function safeSlug(input) {
  return String(input || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function sanitizeText(val, maxLen = 2000) {
  return String(val ?? '').trim().slice(0, maxLen);
}

function sanitizeFilename(name) {
  return String(name || 'file').replace(/[^a-zA-Z0-9._ -]/g, '_').replace(/\s+/g, ' ').trim().slice(0, 120) || 'file';
}

function isPdfBytes(bytes) {
  return bytes.length >= 5 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46 && bytes[4] === 0x2d;
}

function detectAllowedImageExt(bytes) {
  if (bytes.length < 12) return null;
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) return { ext: '.png', mime: 'image/png' };
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { ext: '.jpg', mime: 'image/jpeg' };
  if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return { ext: '.webp', mime: 'image/webp' };
  return null;
}

async function readDb(env, originUrl) {
  if (env.VEER_DB) {
    const stored = await env.VEER_DB.get(DB_KEY, 'json');
    if (stored) {
      if (!Array.isArray(stored.applications)) stored.applications = [];
      if (!Array.isArray(stored.inquiries)) stored.inquiries = [];
      if (!Array.isArray(stored.gallery)) stored.gallery = [];
      return stored;
    }
  } else if (memDb) {
    return memDb;
  }
  // Seed from bundled db.json asset
  const seedRes = await env.ASSETS.fetch(new Request(`${originUrl}/db.json`));
  const parsed = await seedRes.json();
  if (!Array.isArray(parsed.applications)) parsed.applications = [];
  if (!Array.isArray(parsed.inquiries)) parsed.inquiries = [];
  if (!Array.isArray(parsed.gallery)) parsed.gallery = [];
  if (env.VEER_DB) {
    await env.VEER_DB.put(DB_KEY, JSON.stringify(parsed));
  } else {
    memDb = parsed;
  }
  return parsed;
}

async function writeDb(env, data) {
  if (env.VEER_DB) {
    await env.VEER_DB.put(DB_KEY, JSON.stringify(data));
  } else {
    memDb = data;
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname, origin } = url;
    const method = request.method.toUpperCase();

    if (!pathname.startsWith('/api/')) {
      return env.ASSETS.fetch(request);
    }

    try {
      if (pathname === '/api/health' && method === 'GET') {
        return jsonResp({
          status: 'ok',
          runtime: 'cloudflare-worker',
          kvBound: Boolean(env.VEER_DB),
          r2Bound: Boolean(env.VEER_FILES),
          timestamp: new Date().toISOString(),
        });
      }

      if (pathname === '/api/data' && method === 'GET') {
        const db = await readDb(env, origin);
        const { inquiries, applications, ...publicDb } = db;
        void inquiries;
        void applications;
        return jsonResp(publicDb, 200, {
          'Cache-Control': 'public, max-age=30, s-maxage=60, stale-while-revalidate=300',
        });
      }

      if (pathname === '/api/contact' && method === 'POST') {
        const body = await request.json().catch(() => ({}));
        const fullName = sanitizeText(body.fullName, 120);
        const email = sanitizeText(body.email, 160);
        const phone = sanitizeText(body.phone, 40);
        const subject = sanitizeText(body.subject, 200);
        const message = sanitizeText(body.message, 4000);
        if (fullName.length < 2) return jsonResp({ error: 'Enter your full name.' }, 400);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return jsonResp({ error: 'Enter a valid email address.' }, 400);
        if (!subject) return jsonResp({ error: 'Enter a subject for your inquiry.' }, 400);
        if (message.length < 10) return jsonResp({ error: 'Message must be at least 10 characters.' }, 400);

        const db = await readDb(env, origin);
        const entry = {
          id: `inq-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
          fullName, email, phone, subject, message, status: 'new',
          createdAt: new Date().toISOString(),
        };
        db.inquiries = [entry, ...db.inquiries];
        await writeDb(env, db);
        return jsonResp({ message: 'Thank you. Your inquiry has been received by our reception desk.', id: entry.id }, 201);
      }

      if (pathname === '/api/careers/apply' && method === 'POST') {
        const fd = await request.formData();
        const file = fd.get('resume');
        const jobTitle = sanitizeText(fd.get('jobTitle'), 160);
        const fullName = sanitizeText(fd.get('fullName'), 120);
        const email = sanitizeText(fd.get('email'), 160);
        const phone = sanitizeText(fd.get('phone'), 40);
        if (!jobTitle) return jsonResp({ error: 'Please select a position.' }, 400);
        if (fullName.length < 2) return jsonResp({ error: 'Enter your full name.' }, 400);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return jsonResp({ error: 'Enter a valid email address.' }, 400);
        if (phone.replace(/\D/g, '').length < 7) return jsonResp({ error: 'Enter a valid phone number.' }, 400);
        if (!file || typeof file.arrayBuffer !== 'function') return jsonResp({ error: 'Upload your CV in PDF format.' }, 400);
        if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) return jsonResp({ error: 'PDF must be under 5 MB.' }, 413);
        const bytes = new Uint8Array(await file.arrayBuffer());
        if (!/\.pdf$/i.test(file.name || '') || !isPdfBytes(bytes)) {
          return jsonResp({ error: 'Only valid PDF (.pdf) documents are allowed.' }, 400);
        }

        const storedFile = `${crypto.randomUUID()}.pdf`;
        if (env.VEER_FILES) {
          await env.VEER_FILES.put(`resumes/${storedFile}`, bytes, {
            httpMetadata: { contentType: 'application/pdf' },
          });
        }
        const db = await readDb(env, origin);
        const entry = {
          id: `app-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
          jobId: sanitizeText(fd.get('jobId'), 80) || 'general',
          jobTitle, fullName, email, phone,
          city: sanitizeText(fd.get('city'), 120),
          qualification: sanitizeText(fd.get('qualification'), 180),
          experience: sanitizeText(fd.get('experience'), 80),
          currentRole: sanitizeText(fd.get('currentRole'), 120),
          coverLetter: sanitizeText(fd.get('coverLetter'), 3000),
          resumeFile: env.VEER_FILES ? storedFile : '',
          resumeOriginalName: sanitizeFilename(file.name),
          resumeSizeBytes: file.size,
          status: 'new',
          createdAt: new Date().toISOString(),
        };
        db.applications = [entry, ...db.applications];
        await writeDb(env, db);
        return jsonResp({ message: 'Your application and PDF resume have been submitted successfully.', id: entry.id }, 201);
      }

      if (pathname === '/api/admin/auth') {
        if (method === 'GET') {
          const session = getSession(request, env);
          if (!session) return jsonResp({ authenticated: false }, 401);
          return jsonResp({ authenticated: true, user: { email: session.email, name: session.name, role: session.role } });
        }
        if (method === 'DELETE') {
          return jsonResp({ ok: true }, 200, {
            'Set-Cookie': `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=0`,
          });
        }
        if (method === 'POST') {
          const body = await request.json().catch(() => ({}));
          const email = String(body.email || '').trim().toLowerCase();
          const password = String(body.password || '');
          const adminEmail = String(env.ADMIN_EMAIL || '').trim().toLowerCase();
          const adminHash = String(env.ADMIN_PASSWORD_HASH || '').trim();
          const adminPlain = String(env.ADMIN_PASSWORD || '');
          if (!adminEmail || (!adminHash && !adminPlain)) {
            return jsonResp({ error: 'Admin sign-in is not configured. Set ADMIN_EMAIL and ADMIN_PASSWORD_HASH in Cloudflare Variables & Secrets.' }, 503);
          }
          const emailMatch = email.length === adminEmail.length && crypto.timingSafeEqual(Buffer.from(email), Buffer.from(adminEmail));
          const passwordOk = adminHash
            ? verifyPassword(password, adminHash)
            : password.length === adminPlain.length && crypto.timingSafeEqual(Buffer.from(password), Buffer.from(adminPlain));
          if (!emailMatch || !passwordOk) return jsonResp({ error: 'Invalid email or password.' }, 401);

          const user = { email: adminEmail, name: 'Veer Hospital Admin', role: 'super_admin', exp: Date.now() + 1000 * 60 * 60 * 12 };
          const token = signToken(user, getSecret(env));
          return jsonResp(
            { ok: true, user: { email: user.email, name: user.name, role: user.role } },
            200,
            { 'Set-Cookie': `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=43200` }
          );
        }
      }

      if (pathname === '/api/admin/upload-image' && method === 'POST') {
        const session = getSession(request, env);
        if (!session) return jsonResp({ error: 'Unauthorized. Please sign in.' }, 401);
        const fd = await request.formData();
        const file = fd.get('image');
        if (!file || typeof file.arrayBuffer !== 'function') return jsonResp({ error: 'Please select an image file.' }, 400);
        if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) return jsonResp({ error: 'Image must be 5 MB or smaller.' }, 413);
        if (!/\.(png|jpe?g|webp)$/i.test(file.name || '')) return jsonResp({ error: 'Only PNG, JPG, JPEG, or WebP images are allowed.' }, 400);
        const bytes = new Uint8Array(await file.arrayBuffer());
        const info = detectAllowedImageExt(bytes);
        if (!info) return jsonResp({ error: 'Invalid image file. Only PNG, JPG, JPEG, or WebP allowed.' }, 400);
        const b64 = Buffer.from(bytes).toString('base64');
        return jsonResp({ ok: true, url: `data:${info.mime};base64,${b64}`, sizeBytes: file.size }, 201);
      }

      if (pathname.startsWith('/api/admin/resumes/') && method === 'GET') {
        const session = getSession(request, env);
        if (!session) return jsonResp({ error: 'Unauthorized.' }, 401);
        const fileName = pathname.split('/').pop() || '';
        if (!/^[a-zA-Z0-9-]+\.pdf$/.test(fileName)) return jsonResp({ error: 'Invalid file reference.' }, 400);
        if (!env.VEER_FILES) return jsonResp({ error: 'R2 file storage is not bound yet.' }, 404);
        const obj = await env.VEER_FILES.get(`resumes/${fileName}`);
        if (!obj) return jsonResp({ error: 'Resume not found.' }, 404);
        const dl = url.searchParams.get('download') === '1';
        return new Response(obj.body, {
          status: 200,
          headers: {
            'Content-Type': 'application/pdf',
            'Content-Disposition': `${dl ? 'attachment' : 'inline'}; filename="${fileName}"`,
            'Cache-Control': 'private, no-store',
            'X-Content-Type-Options': 'nosniff',
          },
        });
      }

      if (pathname === '/api/admin/content') {
        const session = getSession(request, env);
        if (!session) return jsonResp({ error: 'Unauthorized. Please sign in.' }, 401);
        if (method === 'GET') return jsonResp(await readDb(env, origin));

        const body = await request.json().catch(() => ({}));
        const db = await readDb(env, origin);

        if (method === 'PUT') {
          if (body.section === 'hospital' && body.data && typeof body.data === 'object') {
            db.hospital = { ...db.hospital, ...body.data };
            await writeDb(env, db);
            return jsonResp({ ok: true, db });
          }
          if (body.section === 'homepage' && body.data && typeof body.data === 'object') {
            db.homepage = { ...db.homepage, ...body.data };
            await writeDb(env, db);
            return jsonResp({ ok: true, db });
          }
          return jsonResp({ error: 'Invalid section.' }, 400);
        }

        if (method === 'POST') {
          const col = String(body.collection || '');
          const item = body.item;
          if (!VALID_COLLECTIONS.has(col) || !item || typeof item !== 'object' || col === 'applications') {
            return jsonResp({ error: 'Invalid collection or item.' }, 400);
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
          await writeDb(env, db);
          return jsonResp({ ok: true, db, id });
        }

        if (method === 'PATCH') {
          const col = String(body.collection || '');
          const id = String(body.id || '');
          const status = String(body.status || '');
          if (col === 'applications' && VALID_APP_STATUSES.has(status)) {
            const t = db.applications.find((x) => x.id === id);
            if (!t) return jsonResp({ error: 'Application not found.' }, 404);
            t.status = status;
            await writeDb(env, db);
            return jsonResp({ ok: true, db });
          }
          if (col === 'inquiries' && VALID_INQ_STATUSES.has(status)) {
            const t = db.inquiries.find((x) => x.id === id);
            if (!t) return jsonResp({ error: 'Inquiry not found.' }, 404);
            t.status = status;
            await writeDb(env, db);
            return jsonResp({ ok: true, db });
          }
          return jsonResp({ error: 'Invalid status update.' }, 400);
        }

        if (method === 'DELETE') {
          const col = String(body.collection || '');
          const id = String(body.id || '');
          if (!VALID_COLLECTIONS.has(col) || !id) return jsonResp({ error: 'Invalid collection or id.' }, 400);
          if (col === 'applications' && env.VEER_FILES) {
            const removed = db.applications.find((x) => x.id === id);
            if (removed && removed.resumeFile) await env.VEER_FILES.delete(`resumes/${removed.resumeFile}`);
          }
          db[col] = (Array.isArray(db[col]) ? db[col] : []).filter((x) => x.id !== id);
          await writeDb(env, db);
          return jsonResp({ ok: true, db });
        }
      }

      return jsonResp({ error: 'API endpoint not found.' }, 404);
    } catch (err) {
      console.error('Worker API error:', err);
      return jsonResp({ error: 'Internal server error.' }, 500);
    }
  },
};
