const { json, error, HttpError } = require('../http/respond');
const { requireAccess } = require('../auth/guard');
const { RepositoryUnavailableError } = require('../repositories/proposal-repository');

function unavailable(err) {
  if (err instanceof RepositoryUnavailableError) {
    return new HttpError(503, 'Serviço temporariamente indisponível.');
  }
  return err;
}

async function proposta(ctx, { config, repo }) {
  const claims = requireAccess(ctx, config);
  try {
    const body = await repo.getProposalJson(claims.pid, claims.pv);
    return body ? json(200, body) : error(401, 'Acesso não autorizado.');
  } catch (err) {
    throw unavailable(err);
  }
}

module.exports = { proposta, unavailable };
