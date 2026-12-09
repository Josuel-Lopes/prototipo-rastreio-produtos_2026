export const APP_VERSION = 'v3.0.0';
export const APP_VERSION_RAW = '3.0.0';

const STORAGE_KEYS = {
  proposalId: 'app_demo_proposal_id',
  buildVersion: 'app_demo_build_version',
  versao: 'app_demo_version',
  sessionProposalId: 'acesso_proposta_id'
};

const PROP_011_BUILDS = new Set(['0.6.0', '0.5.3', '0.5.2', '0.5.1']);
const PROP_011_HISTORICAL_BUILDS = {
  '1.1': '0.5.3',
  '1.0': '0.5.2',
  '0.9': '0.5.1'
};

function readStorage(key) {
  try {
    return (sessionStorage.getItem(key) || '').trim();
  } catch {
    return '';
  }
}

function writeStorage(key, value) {
  try {
    if (value) sessionStorage.setItem(key, value);
    else sessionStorage.removeItem(key);
  } catch { /* noop */ }
}

/**
 * Define e persiste o contexto de proposta/build/versão do Demo App.
 * Campos omitidos (undefined) preservam URL/sessionStorage; strings vazias/null limpam o campo.
 */
export function setDemoBuildContext({ proposalId, buildVersion, versao } = {}) {
  const params = typeof window !== 'undefined' && window.location
    ? new URLSearchParams(window.location.search)
    : null;

  const resolveField = (incoming, paramName, storageKey) => {
    if (incoming !== undefined) {
      return incoming ? String(incoming).trim() : '';
    }
    const fromUrl = params ? (params.get(paramName) || '').trim() : '';
    return fromUrl || readStorage(storageKey);
  };

  const ctx = {
    proposalId: resolveField(proposalId, 'proposta', STORAGE_KEYS.proposalId),
    buildVersion: resolveField(buildVersion, 'build', STORAGE_KEYS.buildVersion),
    versao: resolveField(versao, 'versao', STORAGE_KEYS.versao)
  };

  writeStorage(STORAGE_KEYS.proposalId, ctx.proposalId);
  writeStorage(STORAGE_KEYS.buildVersion, ctx.buildVersion);
  writeStorage(STORAGE_KEYS.versao, ctx.versao);

  if (typeof window !== 'undefined') {
    window.__ALVENIUS_DEMO_CONTEXT__ = ctx;
    window.__ALVENIUS_DEMO_VERSION__ = ctx.versao;
  }
  return ctx;
}

/** Limpa o contexto persistido do Demo App (usado em showHome/exitAccess). */
export function clearDemoBuildContext() {
  writeStorage(STORAGE_KEYS.proposalId, '');
  writeStorage(STORAGE_KEYS.buildVersion, '');
  writeStorage(STORAGE_KEYS.versao, '');
  if (typeof window !== 'undefined') {
    delete window.__ALVENIUS_DEMO_CONTEXT__;
    delete window.__ALVENIUS_DEMO_VERSION__;
  }
}

/** Lê o contexto ativo do Demo App (URL > memória > sessionStorage). */
export function getDemoBuildContext() {
  const params = typeof window !== 'undefined' && window.location
    ? new URLSearchParams(window.location.search)
    : null;
  const mem = (typeof window !== 'undefined' && window.__ALVENIUS_DEMO_CONTEXT__) || {};

  const proposalId = (params?.get('proposta') || '').trim()
    || String(mem.proposalId || '').trim()
    || readStorage(STORAGE_KEYS.proposalId)
    || readStorage(STORAGE_KEYS.sessionProposalId);

  const buildVersion = (params?.get('build') || '').trim()
    || String(mem.buildVersion || '').trim()
    || readStorage(STORAGE_KEYS.buildVersion);

  const versao = (params?.get('versao') || '').trim()
    || String(mem.versao || (typeof window !== 'undefined' ? window.__ALVENIUS_DEMO_VERSION__ : '') || '').trim()
    || readStorage(STORAGE_KEYS.versao);

  return { proposalId, buildVersion, versao };
}

/**
 * Isolamento de build entre PROP-2026-011 (builds 0.6.0 / 0.5.3 / 0.5.2 / 0.5.1, sem Fase 11)
 * e PROP-2026-012 (build 0.7.0, com Fase 11 v1.0 / v2.0).
 */
export function isFase11Enabled() {
  const { proposalId, buildVersion, versao } = getDemoBuildContext();
  const prop = proposalId.toUpperCase();
  const build = buildVersion.replace(/^v/i, '');
  const ver = versao.replace(/^v/i, '');

  if (
    prop === 'PROP-2026-011'
    || PROP_011_BUILDS.has(build)
    || ver === '1.2'
    || ver === '1.1'
    || ver === '0.9'
  ) {
    return false;
  }
  if (
    prop === 'PROP-2026-012'
    || build === '0.7.0'
    || ver === '2.0'
    || ver === '2.0.0'
    || ver.startsWith('2.')
    || ver === '1.0'
  ) {
    return true;
  }
  return false;
}

/**
 * Retorna metadados do badge discreto de versão histórica do Demo App
 * SOMENTE para PROP-2026-011 nas versões históricas (`1.1`, `1.0`, `0.9`).
 * Retorna `null` em `v1.2`, acesso padrão e `PROP-2026-012`.
 */
export function getHistoricalDemoBadgeInfo(context = getDemoBuildContext()) {
  const prop = String(context?.proposalId || '').trim().toUpperCase();
  const build = String(context?.buildVersion || '').trim().replace(/^v/i, '');
  const ver = String(context?.versao || '').trim().replace(/^v/i, '');

  if (prop === 'PROP-2026-012' || build === '0.7.0') return null;
  if (!Object.prototype.hasOwnProperty.call(PROP_011_HISTORICAL_BUILDS, ver)) return null;
  // `1.0` existe em PROP-2026-011 (0.5.2) e em PROP-2026-012 (0.7.0): exigir vínculo com PROP-2026-011/0.5.2
  if (ver === '1.0' && prop !== 'PROP-2026-011' && build !== '0.5.2') return null;

  const resolvedBuild = build || PROP_011_HISTORICAL_BUILDS[ver];
  return {
    versao: ver,
    buildVersion: resolvedBuild,
    headerText: `PROP v${ver} · ${resolvedBuild}`,
    ribbonText: `Proposta v${ver} · Build ${resolvedBuild}`
  };
}
