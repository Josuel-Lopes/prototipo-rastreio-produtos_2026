const { error } = require('../http/respond');
const { requireAccess } = require('../auth/guard');
const { unavailable } = require('./proposta');
const { resolveVersionParam } = require('./version-param');

const PREFIX = '/api/proposta/prints/';

async function prints(ctx, { config, repo }) {
  const claims = requireAccess(ctx, config);
  const { version, explicit } = resolveVersionParam(ctx, claims);
  let rel;
  try {
    rel = decodeURIComponent(ctx.path.slice(PREFIX.length));
  } catch {
    return error(404, 'Recurso não encontrado.');
  }
  try {
    if (explicit && typeof repo.getAppBuild === 'function') {
      const exists = await repo.getAppBuild(claims.pid, version);
      if (!exists) return error(404, 'Versão não encontrada.');
    }
    const file = await repo.getPrint(claims.pid, version, rel);
    if (!file) return error(404, 'Recurso não encontrado.');
    return {
      status: 200,
      headers: { 'Content-Type': file.contentType, 'Cache-Control': 'private, no-store' },
      body: file.data,
    };
  } catch (err) {
    throw unavailable(err);
  }
}

module.exports = { prints, PREFIX };
