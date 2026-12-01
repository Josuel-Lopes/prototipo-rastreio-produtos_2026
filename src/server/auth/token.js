const crypto = require('crypto');

const TOKEN_VERSION = 1;

function sign(payload, secret) {
  return crypto.createHmac('sha256', secret).update(payload).digest();
}

function issueToken(config, { pid, pv, cn }, now = Date.now()) {
  const iat = Math.floor(now / 1000);
  const claims = {
    v: TOKEN_VERSION, pid, pv, cn,
    iat, exp: iat + config.tokenTtlSeconds,
    jti: crypto.randomBytes(12).toString('base64url'),
  };
  const body = Buffer.from(JSON.stringify(claims)).toString('base64url');
  const sig = sign(body, config.secret).toString('base64url');
  return { token: `${body}.${sig}`, claims };
}

// Retorna { ok, claims } ou { ok:false, reason:'invalid'|'expired' }
function verifyToken(config, token, now = Date.now()) {
  if (typeof token !== 'string' || token.length > 2048) return { ok: false, reason: 'invalid' };
  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return { ok: false, reason: 'invalid' };

  const given = Buffer.from(parts[1], 'base64url');
  const secrets = [config.secret, config.secretPrev].filter(Boolean);
  let valid = false;
  for (const secret of secrets) {
    const expected = sign(parts[0], secret);
    if (given.length === expected.length && crypto.timingSafeEqual(given, expected)) valid = true;
  }
  if (!valid) return { ok: false, reason: 'invalid' };

  let claims;
  try { claims = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')); } catch {
    return { ok: false, reason: 'invalid' };
  }
  if (!claims || claims.v !== TOKEN_VERSION || typeof claims.exp !== 'number'
      || typeof claims.pid !== 'string') {
    return { ok: false, reason: 'invalid' };
  }
  if (Math.floor(now / 1000) >= claims.exp) return { ok: false, reason: 'expired' };
  return { ok: true, claims };
}

module.exports = { issueToken, verifyToken };
