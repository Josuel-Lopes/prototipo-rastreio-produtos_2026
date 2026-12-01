const { verifyToken } = require('./token');
const { HttpError } = require('../http/respond');

function parseCookies(header) {
  const out = {};
  for (const part of String(header || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = part.slice(i + 1).trim();
  }
  return out;
}

function extractToken(ctx, config) {
  const auth = ctx.headers.authorization || '';
  const m = /^Bearer\s+([A-Za-z0-9_.-]+)$/i.exec(auth);
  if (m) return m[1];
  if (config.transport === 'cookie') return parseCookies(ctx.headers.cookie)[config.cookieName] || null;
  return null;
}

// -> { ok:true, claims } | { ok:false, reason:'none'|'expired'|'invalid' }
function authenticate(ctx, config) {
  const token = extractToken(ctx, config);
  if (!token) return { ok: false, reason: 'none' };
  return verifyToken(config, token);
}

function requireAccess(ctx, config) {
  const result = authenticate(ctx, config);
  if (!result.ok) throw new HttpError(401, 'Acesso não autorizado.');
  return result.claims;
}

module.exports = { authenticate, requireAccess, parseCookies };
