const fs = require('fs/promises');
const path = require('path');
const { companyAliases, normalizeProposalId, digest } = require('../auth/normalize');
const { RepositoryUnavailableError } = require('./proposal-repository');

const PRINT_TYPES = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml',
};

function createJsonProposalRepository({ proposalsDir, fileName = 'proposta-template.json' }) {
  const file = path.join(proposalsDir, fileName);
  const printsDir = path.join(proposalsDir, 'prints');
  let cache = null;

  async function load() {
    try {
      const st = await fs.stat(file);
      if (cache && cache.mtimeMs === st.mtimeMs) return cache;
      const json = JSON.parse(await fs.readFile(file, 'utf8'));
      const company = json && json.client && json.client.name;
      const id = json && json.meta && json.meta.id;
      if (typeof company !== 'string' || typeof id !== 'string') throw new Error('invalid shape');
      cache = {
        mtimeMs: st.mtimeMs,
        raw: JSON.stringify(json),
        digests: {
          pid: id,
          pv: String(json.meta.version ?? ''),
          companyDigests: companyAliases(company).map(digest),
          idDigest: digest(normalizeProposalId(id)),
        },
      };
      return cache;
    } catch {
      throw new RepositoryUnavailableError();
    }
  }

  return {
    async getAccessDigests() {
      return (await load()).digests;
    },

    async getProposalJson(pid, pv) {
      const { digests, raw } = await load();
      return digests.pid === pid && digests.pv === pv ? raw : null;
    },

    async getPrint(pid, pv, relPath) {
      const { digests } = await load();
      if (digests.pid !== pid || digests.pv !== pv) return null;
      if (typeof relPath !== 'string' || relPath.includes('\0')) return null;
      const target = path.resolve(printsDir, relPath);
      if (!target.startsWith(printsDir + path.sep)) return null;
      const contentType = PRINT_TYPES[path.extname(target).toLowerCase()];
      if (!contentType) return null;
      try {
        const real = await fs.realpath(target);
        const realRoot = await fs.realpath(printsDir);
        if (!real.startsWith(realRoot + path.sep)) return null;
        return { data: await fs.readFile(real), contentType };
      } catch {
        return null;
      }
    },
  };
}

module.exports = { createJsonProposalRepository };
