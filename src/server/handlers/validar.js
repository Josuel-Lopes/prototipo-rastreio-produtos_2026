const crypto = require('crypto');
const { json, error, HttpError } = require('../http/respond');
const { parseJsonBody } = require('../http/body');
const { normalizeCompany, normalizeProposalId, digest } = require('../auth/normalize');
const { issueToken } = require('../auth/token');
const { RepositoryUnavailableError } = require('../repositories/proposal-repository');

const MIN_DURATION_MS = 300;
const MAX_COMPANY = 120;
const MAX_ID = 40;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function cookieHeader(config, value, maxAge) {
  return `${config.cookieName}=${value}; Path=/; HttpOnly; ${config.cookieSecure ? 'Secure; ' : ''}SameSite=Lax; Max-Age=${maxAge}`;
}

async function validar(ctx, { config, repo, limiter }) {
  const started = Date.now();
  const finish = async (res) => {
    const remaining = MIN_DURATION_MS - (Date.now() - started);
    if (remaining > 0) await wait(remaining);
    return res;
  };

  const rl = await limiter.consume(ctx.ip);
  if (!rl.allowed) {
    return error(429, 'Muitas tentativas. Tente novamente em instantes.',
      { 'Retry-After': String(rl.retryAfter) });
  }

  const data = parseJsonBody(ctx);
  const { company, proposalId } = data;
  if (typeof company !== 'string' || typeof proposalId !== 'string'
      || !company.trim() || !proposalId.trim()
      || company.length > MAX_COMPANY || proposalId.length > MAX_ID) {
    throw new HttpError(400, 'Informe os dados de acesso.');
  }

  let candidates;
  try {
    if (typeof repo.getAllAccessDigests === 'function') {
      candidates = await repo.getAllAccessDigests();
    } else {
      const single = await repo.getAccessDigests();
      candidates = single ? [single] : [];
    }
  } catch (err) {
    if (err instanceof RepositoryUnavailableError) throw new HttpError(503, 'Serviço temporariamente indisponível.');
    throw err;
  }

  const givenCompany = digest(normalizeCompany(company));
  const givenId = digest(normalizeProposalId(proposalId));
  let matched = null;
  for (const candidate of candidates) {
    let companyOk = 0;
    for (const d of candidate.companyDigests) companyOk |= crypto.timingSafeEqual(givenCompany, d);
    const idOk = crypto.timingSafeEqual(givenId, candidate.idDigest);
    if (companyOk & idOk) matched = candidate;
  }
  if (!matched) return finish(error(401, 'Dados de acesso inválidos.'));

  const { token, claims } = issueToken(config, {
    pid: matched.pid,
    pv: matched.pv,
    cn: matched.companyDigests[0].toString('hex').slice(0, 16),
  });
  const expiresAt = new Date(claims.exp * 1000).toISOString();

  if (config.transport === 'cookie') {
    return finish(json(200, { ok: true, expiresAt },
      { 'Set-Cookie': cookieHeader(config, token, config.tokenTtlSeconds) }));
  }
  return finish(json(200, { ok: true, token, expiresAt }));
}

module.exports = { validar, cookieHeader };
