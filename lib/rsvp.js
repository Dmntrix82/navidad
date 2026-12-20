// Lógica compartida de la API de confirmaciones.
// - En Vercel: guarda en Upstash Redis (Marketplace -> Upstash / Vercel KV).
// - En tu PC (npm run dev): guarda en data/rsvp.json.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const KEY = 'navidad:paredes:rsvp';
const MAX_GUESTS = 150;

const REST_URL = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const REST_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

/* ---------- Almacenes ---------- */
async function redis(cmd) {
  const r = await fetch(REST_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${REST_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmd),
  });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error(j.error || `redis ${r.status}`);
  return j.result;
}

const redisStore = {
  async all() {
    const flat = (await redis(['HGETALL', KEY])) || [];
    const out = [];
    for (let i = 1; i < flat.length; i += 2) {
      try { out.push(JSON.parse(flat[i])); } catch { /* ignora filas dañadas */ }
    }
    return out;
  },
  async add(g) { await redis(['HSET', KEY, g.id, JSON.stringify(g)]); },
  async remove(id) { await redis(['HDEL', KEY, id]); },
};

const FILE = path.join(__dirname, '..', 'data', 'rsvp.json');
const fileStore = {
  read() { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return []; } },
  write(list) { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(list, null, 2)); },
  async all() { return this.read(); },
  async add(g) { const l = this.read(); l.push(g); this.write(l); },
  async remove(id) { this.write(this.read().filter((g) => g.id !== id)); },
};

function getStore() {
  if (REST_URL && REST_TOKEN) return redisStore;
  if (!process.env.VERCEL) return fileStore; // desarrollo local
  return null; // Vercel sin base de datos conectada
}

/* ---------- Utilidades ---------- */
const clean = (s) =>
  String(s || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40);

const send = (res, code, body) => {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
};

async function readBody(req) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch { return {}; } }
    return req.body;
  }
  const chunks = [];
  for await (const c of req) { chunks.push(c); if (chunks.length > 50) break; }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch { return {}; }
}

const publicGuest = ({ id, name, item, ts }) => ({ id, name, item, ts });

/* ---------- Handler ---------- */
module.exports = async function handler(req, res) {
  const store = getStore();
  if (!store) return send(res, 503, { error: 'storage-not-configured' });

  try {
    const url = new URL(req.url, 'http://localhost');

    if (req.method === 'GET') {
      const list = (await store.all()).sort((a, b) => a.ts - b.ts).map(publicGuest);
      return send(res, 200, { guests: list });
    }

    if (req.method === 'POST') {
      const body = await readBody(req);
      const name = clean(body.name);
      const item = clean(body.item);
      const token = String(body.token || '').slice(0, 64);
      if (!name || !item || token.length < 8) return send(res, 400, { error: 'invalid' });
      const current = await store.all();
      if (current.length >= MAX_GUESTS) return send(res, 409, { error: 'full' });
      const guest = { id: crypto.randomBytes(5).toString('hex'), name, item, ts: Date.now(), token };
      await store.add(guest);
      return send(res, 201, { guest: publicGuest(guest) });
    }

    if (req.method === 'DELETE') {
      const id = url.searchParams.get('id');
      const token = url.searchParams.get('token');
      const found = (await store.all()).find((g) => g.id === id);
      if (!found) return send(res, 404, { error: 'not-found' });
      if (found.token !== token) return send(res, 403, { error: 'forbidden' });
      await store.remove(id);
      return send(res, 200, { ok: true });
    }

    res.setHeader('Allow', 'GET, POST, DELETE');
    return send(res, 405, { error: 'method-not-allowed' });
  } catch (err) {
    console.error(err);
    return send(res, 500, { error: 'server-error' });
  }
};
