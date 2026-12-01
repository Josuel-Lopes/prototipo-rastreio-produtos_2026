const { json, HttpError } = require('../http/respond');
const { isJsonContentType } = require('../http/body');
const { isAllowedOrigin } = require('../http/cors');
const { cookieHeader } = require('./validar');

async function sair(ctx, { config }) {
  if (config.transport !== 'cookie') return json(200, { ok: true });

  const fetchSite = ctx.headers['sec-fetch-site'];
  const sameOrigin = ctx.headers.origin
    ? isAllowedOrigin(ctx, { allowedOrigins: [] })
    : (!fetchSite || fetchSite === 'same-origin');
  if (!isJsonContentType(ctx) || !sameOrigin) throw new HttpError(403, 'Origem não permitida.');

  return json(200, { ok: true }, { 'Set-Cookie': cookieHeader(config, '', 0) });
}

module.exports = { sair };
