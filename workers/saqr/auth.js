/**
 * المصادقة بالحسابات: التحقق من Google ID token + جلسات موقّعة.
 * مفيش أي مكتبة خارجية — Web Crypto بس (شغال في Workers وفي Node 22 للاختبار).
 */

const enc = new TextEncoder();

export function b64urlToBytes(s) {
  const t = String(s).replace(/-/g, '+').replace(/_/g, '/');
  const pad = t.length % 4 ? '='.repeat(4 - (t.length % 4)) : '';
  const bin = atob(t + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function bytesToB64url(bytes) {
  let bin = '';
  const a = new Uint8Array(bytes);
  for (let i = 0; i < a.length; i++) bin += String.fromCharCode(a[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeJwt(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) return null;
  try {
    const header = JSON.parse(new TextDecoder().decode(b64urlToBytes(parts[0])));
    const payload = JSON.parse(new TextDecoder().decode(b64urlToBytes(parts[1])));
    return { header, payload, signingInput: enc.encode(parts[0] + '.' + parts[1]), sig: b64urlToBytes(parts[2]) };
  } catch (e) {
    return null;
  }
}

/** يبني مفتاح تحقق من عنصر JWK (RSA). */
export async function importJwk(jwk) {
  return crypto.subtle.importKey(
    'jwk',
    { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true },
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify']
  );
}

/**
 * يتحقق من ID token بالكامل.
 * @returns {Promise<{ok:true,payload:object}|{ok:false,error:string}>}
 */
export async function verifyIdToken(token, opts) {
  const { aud, iss = ['https://accounts.google.com', 'accounts.google.com'], jwks, now = Math.floor(Date.now() / 1000), clockSkew = 60 } = opts || {};
  const jwt = decodeJwt(token);
  if (!jwt) return { ok: false, error: 'malformed' };
  const { header, payload, signingInput, sig } = jwt;
  if (!header || header.alg !== 'RS256') return { ok: false, error: 'alg' };
  if (!Array.isArray(jwks) || !jwks.length) return { ok: false, error: 'no_keys' };
  const jwk = jwks.find((k) => k && k.kid === header.kid) || jwks[0];
  if (!jwk) return { ok: false, error: 'no_key_match' };
  let key;
  try {
    key = await importJwk(jwk);
  } catch (e) {
    return { ok: false, error: 'bad_key' };
  }
  const good = await crypto.subtle.verify({ name: 'RSASSA-PKCS1-v1_5' }, key, sig, signingInput);
  if (!good) return { ok: false, error: 'signature' };
  if (!payload || typeof payload !== 'object') return { ok: false, error: 'payload' };
  if (aud && payload.aud !== aud) return { ok: false, error: 'aud' };
  const issList = Array.isArray(iss) ? iss : [iss];
  if (payload.iss && issList.indexOf(payload.iss) === -1) return { ok: false, error: 'iss' };
  if (!payload.exp || payload.exp + clockSkew < now) return { ok: false, error: 'expired' };
  if (payload.iat && payload.iat - clockSkew > now) return { ok: false, error: 'iat' };
  if (!payload.sub) return { ok: false, error: 'sub' };
  if (payload.email_verified === false) return { ok: false, error: 'email_unverified' };
  return { ok: true, payload };
}

/** يجيب مفاتيح جوجل مع كاش في الذاكرة لمدة ساعة. */
let jwksCache = { at: 0, keys: [] };
export async function googleJwks(fetchImpl, url = 'https://www.googleapis.com/oauth2/v3/certs', nowMs = Date.now()) {
  if (jwksCache.keys.length && nowMs - jwksCache.at < 3600 * 1000) return jwksCache.keys;
  const r = await fetchImpl(url);
  if (!r || !r.ok) return jwksCache.keys;
  const j = await r.json();
  if (j && Array.isArray(j.keys)) jwksCache = { at: nowMs, keys: j.keys };
  return jwksCache.keys;
}
export function _resetJwks() { jwksCache = { at: 0, keys: [] }; }

/* ---------- الجلسات ---------- */

export function newSessionId() {
  const b = new Uint8Array(32);
  crypto.getRandomValues(b);
  return bytesToB64url(b);
}

async function hmacKey(secret) {
  return crypto.subtle.importKey('raw', enc.encode(String(secret)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

/** التوكن اللي بيتحط في الكوكي: sid.exp.sig */
export async function signSession(secret, sid, expSec) {
  const body = sid + '.' + expSec;
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(secret), enc.encode(body));
  return body + '.' + bytesToB64url(sig);
}

export async function readSession(secret, cookieValue, nowSec = Math.floor(Date.now() / 1000)) {
  const parts = String(cookieValue || '').split('.');
  if (parts.length !== 3) return null;
  const [sid, exp, sig] = parts;
  const body = sid + '.' + exp;
  let ok = false;
  try {
    ok = await crypto.subtle.verify('HMAC', await hmacKey(secret), b64urlToBytes(sig), enc.encode(body));
  } catch (e) {
    return null;
  }
  if (!ok) return null;
  if (!/^\d+$/.test(exp) || +exp < nowSec) return null;
  return { sid, exp: +exp };
}

/** النقط من سجل الأحداث — دالة نقية عشان تتختبر لوحدها. */
export function pointsFromEvents(rows) {
  let total = 0;
  for (const r of rows || []) total += Number(r && r.pts) || 0;
  return total;
}
