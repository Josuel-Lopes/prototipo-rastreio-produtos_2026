const { json } = require('../http/respond');
const { authenticate } = require('../auth/guard');
const { cookieHeader } = require('./validar');

async function sessao(ctx, { config }) {
  const result = authenticate(ctx, config);
  if (result.ok) {
    return json(200, { authenticated: true, expiresAt: new Date(result.claims.exp * 1000).toISOString() });
  }
  const headers = {};
  if (config.transport === 'cookie' && result.reason !== 'none') {
    headers['Set-Cookie'] = cookieHeader(config, '', 0);
  }
  return json(200, { authenticated: false, reason: result.reason }, headers);
}

module.exports = { sessao };
