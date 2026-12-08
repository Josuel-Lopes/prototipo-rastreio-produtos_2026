const { json, error, HttpError } = require('../http/respond');
const { requireAccess } = require('../auth/guard');
const { RepositoryUnavailableError } = require('../repositories/proposal-repository');
const { resolveVersionParam } = require('./version-param');

function unavailable(err) {
  if (err instanceof RepositoryUnavailableError) {
    return new HttpError(503, 'Serviço temporariamente indisponível.');
  }
  return err;
}

async function proposta(ctx, { config, repo }) {
  const claims = requireAccess(ctx, config);
  const { version, explicit } = resolveVersionParam(ctx, claims);
  try {
    const body = await repo.getProposalJson(claims.pid, version);
    if (body) return json(200, body);
    return explicit
      ? error(404, 'Versão não encontrada.')
      : error(401, 'Acesso não autorizado.');
  } catch (err) {
    throw unavailable(err);
  }
}

module.exports = { proposta, unavailable };
