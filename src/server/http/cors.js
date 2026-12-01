function sameOriginOf(ctx) {
  const host = ctx.headers.host;
  return host ? [`http://${host}`, `https://${host}`] : [];
}

function isAllowedOrigin(ctx, config) {
  const origin = ctx.headers.origin;
  if (!origin) return false;
  return config.allowedOrigins.includes(origin) || sameOriginOf(ctx).includes(origin);
}

// Cabeçalhos CORS para a origem permitida (allowlist exata, nunca *, sem credenciais)
function corsHeaders(ctx, config) {
  if (!isAllowedOrigin(ctx, config)) return {};
  return {
    'Access-Control-Allow-Origin': ctx.headers.origin,
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  };
}

module.exports = { corsHeaders, isAllowedOrigin };
