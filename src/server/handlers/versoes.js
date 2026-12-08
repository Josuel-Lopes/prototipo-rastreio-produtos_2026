const { json, error } = require('../http/respond');
const { requireAccess } = require('../auth/guard');
const { unavailable } = require('./proposta');

async function versoes(ctx, { config, repo }) {
  const claims = requireAccess(ctx, config);
  try {
    const list = await repo.listVersions(claims.pid);
    return list ? json(200, list) : error(401, 'Acesso não autorizado.');
  } catch (err) {
    throw unavailable(err);
  }
}

module.exports = { versoes };
