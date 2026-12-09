const fs = require('fs/promises');
const path = require('path');
const { companyAliases, normalizeProposalId, digest } = require('../auth/normalize');
const { RepositoryUnavailableError } = require('./proposal-repository');
const { isValidVersion } = require('../handlers/version-param');

const PRINT_TYPES = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml',
};

const BUNDLE_EXTS = new Set(['.js', '.mjs']);

function isSafeRelPath(relPath) {
  if (typeof relPath !== 'string' || !relPath.trim()) return false;
  if (relPath.includes('\0') || relPath.includes('\\')) return false;
  if (path.isAbsolute(relPath)) return false;
  if (relPath.split('/').includes('..')) return false;
  return true;
}

async function resolveSafeFile(baseDir, relPath) {
  if (!isSafeRelPath(relPath)) return null;
  const target = path.resolve(baseDir, relPath);
  if (!target.startsWith(baseDir + path.sep)) return null;
  try {
    const realRoot = await fs.realpath(baseDir);
    const real = await fs.realpath(target);
    if (!real.startsWith(realRoot + path.sep)) return null;
    const st = await fs.stat(real);
    return st.isFile() ? real : null;
  } catch {
    return null;
  }
}

async function resolveSafeDir(baseDir, relPath) {
  if (!isSafeRelPath(relPath)) return null;
  const target = path.resolve(baseDir, relPath);
  if (target !== baseDir && !target.startsWith(baseDir + path.sep)) return null;
  try {
    const realRoot = await fs.realpath(baseDir);
    const real = await fs.realpath(target);
    if (real !== realRoot && !real.startsWith(realRoot + path.sep)) return null;
    const st = await fs.stat(real);
    return st.isDirectory() ? real : null;
  } catch {
    return null;
  }
}

function normalizeAppBuild(rawBuild, version) {
  const qs = version ? `?versao=${encodeURIComponent(version)}` : '';
  const defaultUrl = version ? `?route=app-demo&versao=${encodeURIComponent(version)}` : '?route=app-demo';
  const defaultBundleApi = `/api/demo/bundle${qs}`;

  if (!rawBuild || typeof rawBuild !== 'object') {
    return {
      publicBuild: { url: defaultUrl, bundlePath: defaultBundleApi, target: '_self' },
      customBundleRelPath: null,
    };
  }

  const url = typeof rawBuild.url === 'string' && rawBuild.url.trim()
    ? rawBuild.url.trim()
    : defaultUrl;
  const target = rawBuild.target === '_blank' ? '_blank' : '_self';
  const buildVersion = typeof rawBuild.version === 'string' && rawBuild.version.trim()
    ? rawBuild.version.trim()
    : undefined;
  const rawBundlePath = typeof rawBuild.bundlePath === 'string' && rawBuild.bundlePath.trim()
    ? rawBuild.bundlePath.trim()
    : '';

  let publicBundlePath = defaultBundleApi;
  let customBundleRelPath = null;
  if (rawBundlePath) {
    if (rawBundlePath.startsWith('/api/')) {
      publicBundlePath = rawBundlePath;
    } else if (isSafeRelPath(rawBundlePath)) {
      customBundleRelPath = rawBundlePath;
    }
  }

  const publicBuild = { url, bundlePath: publicBundlePath, target };
  if (buildVersion) publicBuild.version = buildVersion;

  return { publicBuild, customBundleRelPath };
}

function createJsonProposalRepository({
  proposalsDir,
  fileName = 'proposta-template.json',
  manifestName = 'versions.json',
  proposalId = '',
}) {
  const manifestFile = path.join(proposalsDir, manifestName);
  const fileCache = new Map(); // realPath -> { mtimeMs, raw, json, pid, pv, company }
  let manifestCache = null; // { mtimeMs, state }
  let fallbackCache = null; // { mtimeMs, state }

  async function readProposalFile(relFile) {
    const real = await resolveSafeFile(proposalsDir, relFile);
    if (!real) return null;
    const st = await fs.stat(real);
    const cached = fileCache.get(real);
    if (cached && cached.mtimeMs === st.mtimeMs) return cached;

    const json = JSON.parse(await fs.readFile(real, 'utf8'));
    const company = json && json.client && json.client.name;
    const id = json && json.meta && json.meta.id;
    if (typeof company !== 'string' || typeof id !== 'string') {
      throw new Error('invalid proposal shape');
    }
    const record = {
      mtimeMs: st.mtimeMs,
      raw: JSON.stringify(json),
      json,
      pid: id,
      pv: String(json.meta.version ?? ''),
      company,
    };
    fileCache.set(real, record);
    return record;
  }

  function buildProposalEntry(pid, spec) {
    if (!spec || !Array.isArray(spec.versions) || spec.versions.length === 0) {
      throw new Error('invalid versions list');
    }

    const versionsMap = new Map();
    const entries = [];
    for (const item of spec.versions) {
      if (!item || typeof item !== 'object') throw new Error('invalid version item');
      const version = String(item.version ?? '');
      if (!isValidVersion(version) || versionsMap.has(version)) {
        throw new Error('invalid or duplicate version');
      }
      if (!isSafeRelPath(item.file)) throw new Error('invalid version file');
      const printsDir = item.printsDir ? String(item.printsDir) : 'prints';
      if (!isSafeRelPath(printsDir)) throw new Error('invalid printsDir');

      const label = typeof item.label === 'string' && item.label.trim()
        ? item.label.trim()
        : `v${version}`;
      const { publicBuild, customBundleRelPath } = normalizeAppBuild(item.appBuild, version);

      const publicEntry = {
        version,
        label,
        isDefault: Boolean(item.isDefault),
        appBuild: publicBuild,
      };
      if (typeof item.status === 'string' && item.status.trim()) publicEntry.status = item.status.trim();
      if (typeof item.date === 'string' && item.date.trim()) publicEntry.date = item.date.trim();

      const internal = {
        version,
        file: item.file,
        printsDir,
        customBundleRelPath,
        publicEntry,
      };
      versionsMap.set(version, internal);
      entries.push(internal);
    }

    let defaultVersion = typeof spec.defaultVersion === 'string' && versionsMap.has(spec.defaultVersion)
      ? spec.defaultVersion
      : '';
    if (!defaultVersion) {
      const flagged = entries.find((e) => e.publicEntry.isDefault);
      defaultVersion = flagged ? flagged.version : entries[0].version;
    }
    for (const e of entries) {
      e.publicEntry.isDefault = e.version === defaultVersion;
    }

    return {
      proposalId: pid,
      defaultVersion,
      versionsMap,
      versionsList: entries,
    };
  }

  async function loadFallbackState() {
    try {
      const record = await readProposalFile(fileName);
      if (!record) throw new Error('base proposal not found');
      if (fallbackCache && fallbackCache.mtimeMs === record.mtimeMs) return fallbackCache.state;

      const version = record.pv || '1.0';
      const { publicBuild, customBundleRelPath } = normalizeAppBuild(
        record.json && record.json.meta && record.json.meta.appBuild,
        record.pv
      );
      const publicEntry = {
        version: record.pv,
        label: record.pv ? `v${record.pv} (Atual)` : 'Atual',
        isDefault: true,
        status: 'aprovada',
        appBuild: publicBuild,
      };
      if (typeof record.json.meta.issuedAt === 'string' && record.json.meta.issuedAt.trim()) {
        publicEntry.date = record.json.meta.issuedAt.trim();
      }
      const internal = {
        version: record.pv,
        file: fileName,
        printsDir: 'prints',
        customBundleRelPath,
        publicEntry,
      };
      const versionsMap = new Map([[record.pv, internal]]);
      if (!record.pv && version) versionsMap.set(version, internal);

      const effectivePid = typeof proposalId === 'string' && proposalId.trim()
        ? proposalId.trim()
        : record.pid;
      const proposal = {
        proposalId: effectivePid,
        defaultVersion: record.pv,
        versionsMap,
        versionsList: [internal],
      };
      const state = {
        primaryPid: effectivePid,
        proposalsByPid: new Map([[effectivePid, proposal]]),
        isFallback: true,
      };
      fallbackCache = { mtimeMs: record.mtimeMs, state };
      return state;
    } catch {
      throw new RepositoryUnavailableError();
    }
  }

  async function loadState() {
    let manifestStat;
    try {
      manifestStat = await fs.stat(manifestFile);
    } catch (err) {
      if (err && err.code === 'ENOENT') return loadFallbackState();
      throw new RepositoryUnavailableError();
    }

    if (manifestCache && manifestCache.mtimeMs === manifestStat.mtimeMs) {
      return manifestCache.state;
    }

    try {
      const raw = JSON.parse(await fs.readFile(manifestFile, 'utf8'));
      const proposalsByPid = new Map();
      let primaryPid = '';

      if (raw && raw.proposals && typeof raw.proposals === 'object' && !Array.isArray(raw.proposals)) {
        for (const [pid, spec] of Object.entries(raw.proposals)) {
          if (!pid || typeof pid !== 'string') throw new Error('invalid pid key');
          const entry = buildProposalEntry(pid, spec);
          proposalsByPid.set(pid, entry);
          if (!primaryPid) primaryPid = pid;
        }
      } else if (raw && Array.isArray(raw.versions) && raw.versions.length > 0) {
        let pid = typeof raw.proposalId === 'string' && raw.proposalId.trim() ? raw.proposalId.trim() : '';
        if (!pid) {
          const defItem = raw.versions.find((v) => v && v.version === raw.defaultVersion)
            || raw.versions.find((v) => v && v.isDefault)
            || raw.versions[0];
          const baseRecord = await readProposalFile(defItem && defItem.file);
          if (!baseRecord) throw new Error('unable to resolve proposalId from base file');
          pid = baseRecord.pid;
        }
        const entry = buildProposalEntry(pid, raw);
        proposalsByPid.set(pid, entry);
        primaryPid = pid;
      } else {
        throw new Error('invalid manifest shape');
      }

      if (!primaryPid) throw new Error('empty manifest');
      const state = { primaryPid, proposalsByPid, isFallback: false };
      manifestCache = { mtimeMs: manifestStat.mtimeMs, state };
      return state;
    } catch {
      throw new RepositoryUnavailableError();
    }
  }

  function resolveVersionEntry(state, pid, pv) {
    if (typeof pid !== 'string' || !pid) return null;
    const proposal = state.proposalsByPid.get(pid);
    if (!proposal) return null;
    const target = pv !== undefined && pv !== null && pv !== ''
      ? String(pv)
      : proposal.defaultVersion;
    return proposal.versionsMap.get(target) || null;
  }

  async function buildAccessDigest(proposal, isFallback) {
    const defEntry = proposal && proposal.versionsMap.get(proposal.defaultVersion);
    if (!defEntry) throw new RepositoryUnavailableError();
    try {
      const record = await readProposalFile(defEntry.file);
      if (!record) throw new Error('default proposal file missing');
      if (!isFallback && record.pid !== proposal.proposalId) {
        throw new Error('proposal id mismatch');
      }
      return {
        pid: proposal.proposalId,
        pv: proposal.defaultVersion,
        companyDigests: companyAliases(record.company).map(digest),
        idDigest: digest(normalizeProposalId(proposal.proposalId)),
      };
    } catch {
      throw new RepositoryUnavailableError();
    }
  }

  return {
    async getAllAccessDigests() {
      const state = await loadState();
      const list = [];
      for (const proposal of state.proposalsByPid.values()) {
        list.push(await buildAccessDigest(proposal, state.isFallback));
      }
      if (list.length === 0) throw new RepositoryUnavailableError();
      return list;
    },

    async getAccessDigests() {
      const state = await loadState();
      const primary = state.proposalsByPid.get(state.primaryPid);
      return buildAccessDigest(primary, state.isFallback);
    },

    async listVersions(pid) {
      const state = await loadState();
      const proposal = state.proposalsByPid.get(pid);
      if (!proposal) return null;
      return {
        proposalId: proposal.proposalId,
        defaultVersion: proposal.defaultVersion,
        versions: proposal.versionsList.map((e) => ({
          ...e.publicEntry,
          appBuild: e.publicEntry.appBuild ? { ...e.publicEntry.appBuild } : null,
        })),
      };
    },

    async getProposalJson(pid, pv) {
      const state = await loadState();
      const entry = resolveVersionEntry(state, pid, pv);
      if (!entry) return null;
      try {
        const record = await readProposalFile(entry.file);
        if (!record) return null;
        if (!state.isFallback && record.pid !== pid) return null;
        if (entry.version && record.pv !== entry.version) {
          return JSON.stringify({
            ...record.json,
            meta: { ...record.json.meta, version: entry.version },
          });
        }
        return record.raw;
      } catch {
        throw new RepositoryUnavailableError();
      }
    },

    async getPrint(pid, pv, relPath) {
      const state = await loadState();
      const proposal = state.proposalsByPid.get(pid);
      if (!proposal) return null;
      const entry = resolveVersionEntry(state, pid, pv);
      if (!entry) return null;
      if (!isSafeRelPath(relPath)) return null;
      const contentType = PRINT_TYPES[path.extname(relPath).toLowerCase()];
      if (!contentType) return null;

      const tryReadFrom = async (dirRel) => {
        const root = await resolveSafeDir(proposalsDir, dirRel);
        if (!root) return null;
        const real = await resolveSafeFile(root, relPath);
        if (!real) return null;
        try {
          return { data: await fs.readFile(real), contentType };
        } catch {
          return null;
        }
      };

      const fromVersion = await tryReadFrom(entry.printsDir);
      if (fromVersion) return fromVersion;
      const defaultEntry = proposal.versionsMap.get(proposal.defaultVersion);
      const fallbackDir = (defaultEntry && defaultEntry.printsDir) || 'prints';
      if (entry.printsDir !== fallbackDir) {
        return tryReadFrom(fallbackDir);
      }
      return null;
    },

    async getAppBuild(pid, pv) {
      const state = await loadState();
      const entry = resolveVersionEntry(state, pid, pv);
      if (!entry) return null;

      let customBundleFile = null;
      if (entry.customBundleRelPath) {
        const ext = path.extname(entry.customBundleRelPath).toLowerCase();
        if (BUNDLE_EXTS.has(ext)) {
          customBundleFile = await resolveSafeFile(proposalsDir, entry.customBundleRelPath);
        }
      }

      return {
        ...entry.publicEntry.appBuild,
        customBundleFile,
      };
    },
  };
}

module.exports = { createJsonProposalRepository };
