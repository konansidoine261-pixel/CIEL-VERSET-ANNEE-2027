// Outils partagés par les fonctions de l'API (les fichiers commençant par « _ » ne sont pas des routes).
import pg from 'pg';
import crypto from 'node:crypto';

let pool;
export function db() {
  if (!pool) {
    if (!process.env.DATABASE_URL) throw Object.assign(new Error('DATABASE_URL manquante'), { code: 'NOT_CONFIGURED' });
    pool = new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.PGSSL === 'disable' ? false : { rejectUnauthorized: false },
      max: 3,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 8000,
    });
  }
  return pool;
}

let cached;
export async function campaignId() {
  if (cached) return cached;
  const year = Number(process.env.CAMPAIGN_YEAR || 2027);
  const { rows } = await db().query('select id from public.campaigns where year = $1', [year]);
  if (!rows[0]) throw Object.assign(new Error('Campagne introuvable'), { code: 'NO_CAMPAIGN' });
  cached = rows[0].id;
  return cached;
}

// Limitation simple du nombre de requêtes par adresse IP (par instance de fonction)
const hits = new Map();
export function rateLimited(req, max = 30, windowMs = 60000) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '?').split(',')[0].trim();
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || now - h.t > windowMs) { hits.set(ip, { n: 1, t: now }); return false; }
  h.n += 1;
  if (hits.size > 5000) hits.clear();
  return h.n > max;
}

export function cleanName(v) { return String(v ?? '').trim().replace(/\s+/g, ' ').slice(0, 60); }
export function validPhone(v) { return /^\+[1-9]\d{7,14}$/.test(String(v ?? '')); }

const KNOWN = {
  NAME_REQUIRED: 400, INVALID_PHONE: 400, PHONE_USED_OTHER_NAME: 409, NOT_REGISTERED: 404,
  CAMPAIGN_PAUSED: 423, EXHAUSTED: 410, CONFLICT_RETRY: 503, VERSE_ALREADY_ASSIGNED: 409,
  ASSIGNMENT_IMMUTABLE: 409, NO_CAMPAIGN: 503, NOT_CONFIGURED: 503,
};
export function fail(res, err) {
  const code = err?.code in KNOWN ? err.code : (err?.message in KNOWN ? err.message : null);
  if (code) return res.status(KNOWN[code]).json({ error: code });
  console.error(err);
  return res.status(500).json({ error: 'SERVER_ERROR' });
}

export function onlyPost(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); res.status(405).json({ error: 'METHOD' }); return false; }
  return true;
}

export function body(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  try { return JSON.parse(req.body || '{}'); } catch { return {}; }
}

export function isAdmin(req) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  const given = String(req.headers['x-admin-key'] || '');
  const a = crypto.createHash('sha256').update(given).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}
