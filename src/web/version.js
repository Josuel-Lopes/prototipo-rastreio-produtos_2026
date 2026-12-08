export const APP_VERSION = 'v3.0.0';
export const APP_VERSION_RAW = '3.0.0';

const STORAGE_KEYS = {
  proposalId: 'app_demo_proposal_id',
  buildVersion: 'app_demo_build_version',
  versao: 'app_demo_version'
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
    || readStorage(STORAGE_KEYS.proposalId);

  const buildVersion = (params?.get('build') || '').trim()
    || String(mem.buildVersion || '').trim()
    || readStorage(STORAGE_KEYS.buildVersion);

  const versao = (params?.get('versao') || '').trim()
    || String(mem.versao || (typeof window !== 'undefined' ? window.__ALVENIUS_DEMO_VERSION__ : '') || '').trim()
    || readStorage(STORAGE_KEYS.versao);

  return { proposalId, buildVersion, versao };
}

/**
 * Isolamento de build entre PROP-2026-011 (build 0.6.0, sem Fase 11)
 * e PROP-2026-012 (build 0.7.0, com Fase 11 v1.0 / v2.0).
 */
export function isFase11Enabled() {
  const { proposalId, buildVersion, versao } = getDemoBuildContext();
  const prop = proposalId.toUpperCase();
  const build = buildVersion.replace(/^v/i, '');
  const ver = versao.replace(/^v/i, '');

  if (prop === 'PROP-2026-011' || build === '0.6.0' || ver === '1.2') {
    return false;
  }
  if (
    prop === 'PROP-2026-012'
    || build === '0.7.0'
    || ver === '1.0'
    || ver === '2.0'
    || ver === '2.0.0'
    || ver.startsWith('2.')
  ) {
    return true;
  }
  return false;
}
