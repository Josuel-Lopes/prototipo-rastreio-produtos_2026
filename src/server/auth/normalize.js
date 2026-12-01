const crypto = require('crypto');

function base(value) {
  return String(value ?? '').normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase();
}

function normalizeCompany(value) {
  return base(value).replace(/\s+/g, ' ').trim();
}

function normalizeProposalId(value) {
  return base(value).replace(/\s+/g, '');
}

const MIN_ALIAS_LENGTH = 3;

// Nomes aceitos para a empresa: nome completo e, se tiver 3+ caracteres, o primeiro nome (já normalizados)
function companyAliases(name) {
  const full = normalizeCompany(name);
  const first = full.split(' ')[0];
  return first && first !== full && first.length >= MIN_ALIAS_LENGTH ? [full, first] : [full];
}

function digest(value) {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

module.exports = { normalizeCompany, normalizeProposalId, companyAliases, digest };
