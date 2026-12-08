const { HttpError } = require('../http/respond');

const VERSION_RE = /^[a-zA-Z0-9._-]{1,32}$/;

function readQueryParam(query, name) {
  if (!query) return null;
  if (typeof query.get === 'function') return query.get(name);
  if (typeof query === 'object' && Object.prototype.hasOwnProperty.call(query, name)) {
    const val = query[name];
    return Array.isArray(val) ? val[0] : val;
  }
  return null;
}

/**
 * Resolve e valida o parâmetro opcional `?versao=<pv>`.
 * - Omitido ou vazio -> fallback para `claims.pv` (`explicit: false`).
 * - Presente e inválido -> lança HttpError 400.
 * - Presente e válido -> retorna `{ version, explicit: true }`.
 */
function resolveVersionParam(ctx, claims) {
  const raw = readQueryParam(ctx.query, 'versao');
  if (raw === null || raw === undefined || raw === '') {
    return { version: String((claims && claims.pv) ?? ''), explicit: false };
  }
  if (typeof raw !== 'string' || !VERSION_RE.test(raw)) {
    throw new HttpError(400, 'Parâmetro de versão inválido.');
  }
  return { version: raw, explicit: true };
}

module.exports = { VERSION_RE, resolveVersionParam };
