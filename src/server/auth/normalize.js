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

function digest(value) {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

module.exports = { normalizeCompany, normalizeProposalId, digest };
