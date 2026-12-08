const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..', '..');

function loadDotEnv() {
  const file = path.join(ROOT_DIR, '.env');
  if (fs.existsSync(file) && typeof process.loadEnvFile === 'function') {
    try { process.loadEnvFile(file); } catch { /* .env inválido é ignorado */ }
  }
}

function int(value, def, min, max) {
  const n = Number.parseInt(value, 10);
  if (!Number.isFinite(n)) return def;
  return Math.min(max, Math.max(min, n));
}

function loadConfig(env = process.env) {
  const production = env.NODE_ENV === 'production';
  let secret = env.ACCESS_TOKEN_SECRET || '';
  let ephemeralSecret = false;

  if (secret && Buffer.byteLength(secret) < 32) {
    throw new Error('ACCESS_TOKEN_SECRET deve ter ao menos 32 bytes.');
  }
  if (!secret) {
    if (production) throw new Error('ACCESS_TOKEN_SECRET é obrigatório em produção.');
    secret = crypto.randomBytes(48).toString('base64url');
    ephemeralSecret = true;
  }

  const transport = env.ACCESS_TRANSPORT === 'cookie' ? 'cookie' : 'bearer';
  const cookieInsecure = env.ACCESS_COOKIE_INSECURE === '1';

  return Object.freeze({
    production,
    port: int(env.PORT, 3000, 0, 65535),
    secret,
    secretPrev: env.ACCESS_TOKEN_SECRET_PREV || '',
    ephemeralSecret,
    tokenTtlSeconds: int(env.ACCESS_TOKEN_TTL_SECONDS, 28800, 300, 604800),
    transport,
    cookieName: cookieInsecure ? 'acesso' : '__Host-acesso',
    cookieSecure: !cookieInsecure,
    rateLimitMax: int(env.ACCESS_RATE_LIMIT_MAX ?? env.RATE_LIMIT_MAX, 5, 1, 1000),
    rateLimitWindowSeconds: int(
      env.ACCESS_RATE_LIMIT_WINDOW_SECONDS ?? env.RATE_LIMIT_WINDOW_SECONDS, 600, 1, 86400
    ),
    allowedOrigins: (env.ALLOWED_ORIGINS || '')
      .split(',').map((s) => s.trim()).filter((s) => s && s !== '*'),
    trustProxy: env.TRUST_PROXY === '1' || env.TRUST_PROXY === 'true',
    rootDir: ROOT_DIR,
    webDir: path.join(ROOT_DIR, 'src', 'web'),
    proposalsDir: env.PROPOSALS_DIR
      ? path.resolve(env.PROPOSALS_DIR)
      : path.join(ROOT_DIR, 'proposals'),
    proposalId: typeof env.PROPOSAL_ID === 'string' ? env.PROPOSAL_ID.trim() : '',
    maxBodyBytes: 2048,
  });
}

module.exports = { loadConfig, loadDotEnv, ROOT_DIR };
