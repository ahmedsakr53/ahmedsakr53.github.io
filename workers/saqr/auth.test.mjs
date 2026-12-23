/* اختبارات محلية للمصادقة — من غير جوجل ومن غير Cloudflare.
   التشغيل: node auth.test.mjs   (Node 22، فيه crypto.subtle) */
import { generateKeyPairSync, createSign } from 'node:crypto';
import { verifyIdToken, signSession, readSession, newSessionId, pointsFromEvents, _resetJwks, b64urlToBytes, bytesToB64url } from './auth.js';

let pass = 0, fail = 0;
function ok(name, cond) { if (cond) { pass++; console.log('PASS ' + name); } else { fail++; console.log('FAIL ' + name); } }

const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'test-kid', alg: 'RS256', use: 'sig' };
const AUD = '123-abc.apps.googleusercontent.com';
const now = Math.floor(Date.now() / 1000);

function sign(payload, header = { alg: 'RS256', kid: 'test-kid', typ: 'JWT' }) {
  const h = bytesToB64url(Buffer.from(JSON.stringify(header)));
  const p = bytesToB64url(Buffer.from(JSON.stringify(payload)));
  const s = createSign('RSA-SHA256');
  s.update(h + '.' + p);
  return h + '.' + p + '.' + bytesToB64url(s.sign(privateKey));
}
const base = { iss: 'https://accounts.google.com', aud: AUD, sub: 'sub-123', email: 'a@b.com', email_verified: true, iat: now, exp: now + 3600 };

// 1) توكن سليم
let r = await verifyIdToken(sign(base), { aud: AUD, jwks: [jwk], now });
ok('valid token accepted', r.ok === true && r.payload.sub === 'sub-123');

// 2) توقيع متلاعب فيه
const good = sign(base).split('.');
const tampered = good[0] + '.' + bytesToB64url(Buffer.from(JSON.stringify({ ...base, sub: 'attacker' }))) + '.' + good[2];
r = await verifyIdToken(tampered, { aud: AUD, jwks: [jwk], now });
ok('tampered payload rejected', r.ok === false && r.error === 'signature');

// 3) aud غلط
r = await verifyIdToken(sign({ ...base, aud: 'someone-else' }), { aud: AUD, jwks: [jwk], now });
ok('wrong audience rejected', r.ok === false && r.error === 'aud');

// 4) منتهي
r = await verifyIdToken(sign({ ...base, exp: now - 120 }), { aud: AUD, jwks: [jwk], now });
ok('expired rejected', r.ok === false && r.error === 'expired');

// 5) iss غلط
r = await verifyIdToken(sign({ ...base, iss: 'https://evil.example' }), { aud: AUD, jwks: [jwk], now });
ok('wrong issuer rejected', r.ok === false && r.error === 'iss');

// 6) إيميل غير مؤكد
r = await verifyIdToken(sign({ ...base, email_verified: false }), { aud: AUD, jwks: [jwk], now });
ok('unverified email rejected', r.ok === false && r.error === 'email_unverified');

// 7) alg=none
r = await verifyIdToken(bytesToB64url(Buffer.from(JSON.stringify({ alg: 'none' }))) + '.' + bytesToB64url(Buffer.from(JSON.stringify(base))) + '.', { aud: AUD, jwks: [jwk], now });
ok('alg none rejected', r.ok === false && r.error === 'alg');

// 8) مفتاح مختلف (توكن موقّع بمفتاح تاني)
const other = generateKeyPairSync('rsa', { modulusLength: 2048 });
const h = bytesToB64url(Buffer.from(JSON.stringify({ alg: 'RS256', kid: 'test-kid' })));
const p = bytesToB64url(Buffer.from(JSON.stringify(base)));
const s2 = createSign('RSA-SHA256'); s2.update(h + '.' + p);
r = await verifyIdToken(h + '.' + p + '.' + bytesToB64url(s2.sign(other.privateKey)), { aud: AUD, jwks: [jwk], now });
ok('foreign key rejected', r.ok === false && r.error === 'signature');

// 9) الجلسات
const secret = 'test-secret-' + Math.random();
const sid = newSessionId();
const exp = now + 30 * 86400;
const cookie = await signSession(secret, sid, exp);
ok('session roundtrip', (await readSession(secret, cookie, now))?.sid === sid);
ok('session wrong secret rejected', (await readSession('other-secret', cookie, now)) === null);
ok('session expired rejected', (await readSession(secret, cookie, exp + 1)) === null);
ok('session tampered sid rejected', (await readSession(secret, cookie.replace(sid.slice(0, 4), 'AAAA'), now)) === null);
ok('session id is 32 bytes of randomness', b64urlToBytes(sid).length === 32);

// 10) النقط من الأحداث
ok('points sum', pointsFromEvents([{ pts: 10 }, { pts: 5 }, { pts: 20 }]) === 35);
ok('points ignores junk', pointsFromEvents([{ pts: 10 }, null, { pts: '5' }]) === 15);

console.log('\n' + (fail ? 'FAILED ' + fail : 'ALL PASS') + ' (' + pass + ' passed)');
process.exit(fail ? 1 : 0);
