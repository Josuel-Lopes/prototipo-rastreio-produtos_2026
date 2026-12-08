const path = require('path');
const { error, HttpError } = require('./http/respond');
const { corsHeaders, isAllowedOrigin } = require('./http/cors');
const { securityHeaders } = require('./http/security-headers');
const { requireAccess } = require('./auth/guard');
const { createRateLimiter } = require('./rate-limit');
const { createJsonProposalRepository } = require('./repositories/json-proposal-repository');
const { createDemoBundler } = require('./demo/bundle');
const { validar } = require('./handlers/validar');
const { sessao } = require('./handlers/sessao');
const { sair } = require('./handlers/sair');
const { proposta } = require('./handlers/proposta');
const { versoes } = require('./handlers/versoes');
const { prints, PREFIX: PRINTS_PREFIX } = require('./handlers/prints');
const { demoBundle } = require('./handlers/demo-bundle');

const ROUTES = {
  '/api/acesso/validar': { POST: validar },
  '/api/acesso/sessao': { GET: sessao },
  '/api/acesso/sair': { POST: sair },
  '/api/proposta': { GET: proposta },
  '/api/proposta/versoes': { GET: versoes },
  '/api/demo/bundle': { GET: demoBundle },
};

// Estáticos: 'blocked' nunca é servido por URL; 'protected' exige credencial; o resto é público (shell)
const BLOCKED_STATIC = ['/data/'];
const PROTECTED_STATIC = ['/views/', '/components/', '/mocks/'];

function classifyStatic(urlPath) {
  const p = path.posix.normalize(urlPath).toLowerCase();
  if (BLOCKED_STATIC.some((d) => p.startsWith(d) || p + '/' === d)) return 'blocked';
  if (PROTECTED_STATIC.some((d) => p.startsWith(d) || p + '/' === d)) return 'protected';
  return 'public';
}

function createApp(config, overrides = {}) {
  const deps = {
    config,
    repo: overrides.repo || createJsonProposalRepository({
      proposalsDir: config.proposalsDir,
      proposalId: config.proposalId,
    }),
    limiter: overrides.limiter || createRateLimiter({
      max: config.rateLimitMax,
      windowSeconds: config.rateLimitWindowSeconds,
    }),
    bundler: overrides.bundler || createDemoBundler({ webDir: config.webDir }),
  };

  async function handleApi(ctx) {
    const cors = corsHeaders(ctx, config);
    let res;
    try {
      if (ctx.method === 'OPTIONS') {
        res = isAllowedOrigin(ctx, config)
          ? { status: 204, headers: {}, body: '' }
          : error(403, 'Origem não permitida.');
      } else if (ctx.path.startsWith(PRINTS_PREFIX)) {
        res = ctx.method === 'GET'
          ? await prints(ctx, deps)
          : error(405, 'Método não permitido.', { Allow: 'GET' });
      } else if (ROUTES[ctx.path]) {
        const handler = ROUTES[ctx.path][ctx.method];
        res = handler
          ? await handler(ctx, deps)
          : error(405, 'Método não permitido.', { Allow: Object.keys(ROUTES[ctx.path]).join(', ') });
      } else {
        res = error(404, 'Recurso não encontrado.');
      }
    } catch (err) {
      if (err instanceof HttpError) {
        res = error(err.status, err.message, err.headers);
      } else {
        console.error('[erro]', err && err.name);
        res = error(500, 'Erro interno. Tente novamente.');
      }
    }
    res.headers = {
      ...securityHeaders({ isApi: true, production: config.production }),
      ...cors,
      ...res.headers,
    };
    return res;
  }

  // Retorna resposta pronta ou null => o adaptador serve o estático público/autorizado
  async function handle(ctx) {
    if (ctx.path === '/api' || ctx.path.startsWith('/api/')) return handleApi(ctx);

    const kind = classifyStatic(ctx.staticPath ?? ctx.path);
    const headers = securityHeaders({ isApi: false, production: config.production });
    if (kind === 'blocked') return error(404, 'Recurso não encontrado.', headers);
    if (kind === 'protected') {
      try {
        requireAccess(ctx, config);
      } catch {
        return error(401, 'Acesso não autorizado.', { ...headers, 'Cache-Control': 'no-store' });
      }
    }
    return null;
  }

  return { handle, classifyStatic };
}

module.exports = { createApp, classifyStatic };
