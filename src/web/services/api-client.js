/**
 * Cliente de API centralizado (acesso à proposta + recursos protegidos).
 * - Token Bearer em sessionStorage (modo bearer; no modo cookie o servidor não devolve token).
 * - Erros do backend: `{"error":"<msg>"}` -> ApiError.message = payload.error (exibir em toast/alert).
 * - 401 em recurso protegido: limpa o token e dispara o handler registrado (shell volta à home com "sessão expirada").
 * - Nenhum dado digitado/credencial é armazenado ou registrado em log.
 */

import { API_BASE_URL, ACCESS_MODE, STATIC_ACCESS } from '../config.js';

const TOKEN_KEY = 'acesso_token';
const EXPIRES_KEY = 'acesso_expira_em';
const PROPOSAL_ID_KEY = 'acesso_proposta_id';
const MODE_KEY = 'acesso_modo_estatico'; // marca (sessionStorage) de que o fallback estático já foi decidido
const RL_KEY = 'acesso_estatico_tentativas';
const STATIC_PREFIX = 'static.';
// Recursos estáticos, relativos a este módulo (src/web/services/): funcionam em /src/web/ do GitHub Pages e em localhost
const PROPOSALS_URL = new URL('../../../proposals/', import.meta.url);

export const MSG_UNAVAILABLE = 'Serviço temporariamente indisponível. Tente novamente em instantes.';
const FALLBACK_MESSAGES = {
  400: 'Informe os dados de acesso.',
  401: 'Acesso não autorizado.',
  429: 'Muitas tentativas. Tente novamente em instantes.',
  503: MSG_UNAVAILABLE
};

export class ApiError extends Error {
  constructor(message, { status = 0, payload = null, retryAfter = null, network = false } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.payload = payload;
    this.retryAfter = retryAfter; // segundos (429)
    this.network = network;
  }
  /** Indisponibilidade (rede, 5xx): não conta como tentativa de acesso. */
  get unavailable() {
    return this.network || this.status >= 500;
  }
}

let unauthorizedHandler = null;

const storage = {
  get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch { /* storage indisponível */ } },
  del(k) { try { sessionStorage.removeItem(k); } catch { /* noop */ } }
};

const url = (path) => `${API_BASE_URL}${path}`;

async function readError(res) {
  let payload = null;
  try { payload = await res.json(); } catch { /* corpo não JSON */ }
  const message = (payload && typeof payload.error === 'string' && payload.error)
    || (res.status >= 500 ? MSG_UNAVAILABLE : FALLBACK_MESSAGES[res.status])
    || 'Erro interno. Tente novamente.';
  const ra = Number.parseInt(res.headers.get('Retry-After'), 10);
  return new ApiError(message, { status: res.status, payload, retryAfter: Number.isFinite(ra) && ra > 0 ? ra : null });
}

async function request(path, { method = 'GET', body, auth = true, as = 'json', handle401 = true } = {}) {
  const headers = {};
  if (as === 'json') headers.Accept = 'application/json';
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = storage.get(TOKEN_KEY);
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(url(path), {
      method,
      headers,
      cache: 'no-store',
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
  } catch {
    throw new ApiError(MSG_UNAVAILABLE, { network: true });
  }

  if (!res.ok) {
    const err = await readError(res);
    if (res.status === 401 && handle401) {
      api.clearToken();
      if (unauthorizedHandler) unauthorizedHandler('expired');
    }
    throw err;
  }
  try {
    if (as === 'blob') return await res.blob();
    if (as === 'text') return await res.text();
    return await res.json();
  } catch {
    throw new ApiError(MSG_UNAVAILABLE, { status: res.status });
  }
}

/* ------------------------------- modo estático ------------------------------- */

const isGithubPages = () => typeof location !== 'undefined' && /\.github\.io$/i.test(location.hostname);
let staticMode = ACCESS_MODE === 'static'
  || (ACCESS_MODE === 'auto' && ((API_BASE_URL === '' && isGithubPages()) || storage.get(MODE_KEY) === '1'));
let apiConfirmed = false; // a API respondeu (qualquer status ≠ 404/405): não cai mais no estático

const enterStaticMode = () => { staticMode = true; storage.set(MODE_KEY, '1'); };
const exitStaticMode = () => { staticMode = false; storage.del(MODE_KEY); };
const canProbeApi = () => ACCESS_MODE === 'auto' && !isGithubPages();
const isFallbackError = (err) => Boolean(err && (err.network || err.status === 404 || err.status === 405));
const canFallback = (err) => ACCESS_MODE === 'auto' && !apiConfirmed && isFallbackError(err);
const hasStaticToken = () => {
  const token = storage.get(TOKEN_KEY);
  return Boolean(token && token.startsWith(STATIC_PREFIX));
};

const baseText = (v) => String(v ?? '').normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase();
const normCompany = (v) => baseText(v).replace(/\s+/g, ' ').trim();
const normId = (v) => baseText(v).replace(/\s+/g, '');

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
const saltHash = (v) => sha256Hex(`${STATIC_ACCESS.salt}:${v}`);

/** Limite de tentativas no cliente (como o backend: 5 por 10 min). Retorna segundos de espera ou 0. */
function consumeAttempt() {
  const now = Date.now();
  const win = STATIC_ACCESS.rateLimitWindowSeconds * 1000;
  let list = [];
  try { list = JSON.parse(storage.get(RL_KEY) || '[]').filter((t) => Number.isFinite(t) && now - t < win); } catch { list = []; }
  if (list.length >= STATIC_ACCESS.rateLimitMax) {
    return Math.max(1, Math.ceil((list[0] + win - now) / 1000));
  }
  list.push(now);
  storage.set(RL_KEY, JSON.stringify(list));
  return 0;
}

const staticSession = () => {
  const token = storage.get(TOKEN_KEY);
  if (!token || !token.startsWith(STATIC_PREFIX)) return { authenticated: false, reason: 'none' };
  const exp = Date.parse(storage.get(EXPIRES_KEY) || '');
  if (!Number.isFinite(exp) || exp <= Date.now()) return { authenticated: false, reason: 'expired' };
  return { authenticated: true, expiresAt: new Date(exp).toISOString(), proposalId: storage.get(PROPOSAL_ID_KEY) || null };
};

async function staticValidar(company, proposalId) {
  const started = Date.now();
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const retry = consumeAttempt();
  if (retry) throw new ApiError(FALLBACK_MESSAGES[429], { status: 429, retryAfter: retry });
  if (typeof company !== 'string' || typeof proposalId !== 'string' || !company.trim() || !proposalId.trim()
      || company.length > 120 || proposalId.length > 40) {
    throw new ApiError(FALLBACK_MESSAGES[400], { status: 400 });
  }
  const [c, i] = await Promise.all([saltHash(normCompany(company)), saltHash(normId(proposalId))]);
  const allowedIdHashes = Array.isArray(STATIC_ACCESS.idHashes) && STATIC_ACCESS.idHashes.length
    ? STATIC_ACCESS.idHashes
    : (STATIC_ACCESS.idHash ? [STATIC_ACCESS.idHash] : []);
  const ok = STATIC_ACCESS.companyHashes.includes(c) && allowedIdHashes.includes(i);
  const remaining = 300 - (Date.now() - started);
  if (remaining > 0) await wait(remaining);
  if (!ok) throw new ApiError('Dados de acesso inválidos.', { status: 401 });
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return {
    ok: true,
    proposalId: proposalId.trim().replace(/\s+/g, '').toUpperCase(),
    token: STATIC_PREFIX + [...bytes].map((b) => b.toString(16).padStart(2, '0')).join(''),
    expiresAt: new Date(Date.now() + STATIC_ACCESS.ttlSeconds * 1000).toISOString()
  };
}

const VERSION_RE = /^[a-zA-Z0-9._-]{1,32}$/;
let staticManifestCache = null;

function sanitizeRelPath(relPath) {
  if (typeof relPath !== 'string') return '';
  const clean = relPath.trim().replace(/^\/+|\/+$/g, '');
  if (!clean || clean.includes('\\') || /^[a-z]+:/i.test(clean)) return '';
  const parts = clean.split('/');
  if (parts.some((p) => !p || p === '.' || p === '..')) return '';
  return parts.map(encodeURIComponent).join('/');
}

function normalizeAppBuild(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.url !== 'string' || !raw.url.trim()) return null;
  return {
    version: typeof raw.version === 'string' && raw.version.trim() ? raw.version.trim() : null,
    url: raw.url.trim(),
    bundlePath: typeof raw.bundlePath === 'string' && raw.bundlePath.trim() ? raw.bundlePath.trim() : null,
    target: raw.target === '_blank' ? '_blank' : '_self'
  };
}

function normalizeVersionsResponse(raw) {
  const list = Array.isArray(raw) ? raw : (Array.isArray(raw?.versions) ? raw.versions : []);
  const versions = list
    .filter((item) => item && typeof item.version === 'string' && VERSION_RE.test(item.version.trim()))
    .map((item) => {
      const version = item.version.trim();
      return {
        version,
        label: typeof item.label === 'string' && item.label.trim() ? item.label.trim() : `v${version}`,
        isDefault: Boolean(item.isDefault),
        status: typeof item.status === 'string' ? item.status : null,
        date: typeof item.date === 'string' ? item.date : null,
        file: typeof item.file === 'string' ? item.file.trim() : null,
        printsDir: typeof item.printsDir === 'string' ? item.printsDir.trim() : null,
        appBuild: normalizeAppBuild(item.appBuild)
      };
    });

  let defaultVersion = (!Array.isArray(raw) && typeof raw?.defaultVersion === 'string') ? raw.defaultVersion.trim() : null;
  if (defaultVersion && !versions.some((v) => v.version === defaultVersion)) defaultVersion = null;
  const marked = versions.find((v) => v.isDefault);
  if (!defaultVersion) defaultVersion = marked ? marked.version : (versions[0]?.version || null);
  if (versions.length && !marked && defaultVersion) {
    const found = versions.find((v) => v.version === defaultVersion);
    if (found) found.isDefault = true;
  }

  return {
    proposalId: (!Array.isArray(raw) && typeof raw?.proposalId === 'string') ? raw.proposalId : null,
    defaultVersion,
    versions
  };
}

/** Carrega (com cache isolado por proposalId) o manifesto `proposals/versions.json` no modo estático. */
async function loadStaticManifest() {
  const session = staticSession();
  if (!session.authenticated) {
    api.clearToken();
    if (unauthorizedHandler) unauthorizedHandler('expired');
    throw new ApiError(FALLBACK_MESSAGES[401], { status: 401 });
  }
  const sessionProposalId = session.proposalId ? String(session.proposalId).trim().toUpperCase() : null;
  if (staticManifestCache && staticManifestCache._sessionProposalId === sessionProposalId) {
    return staticManifestCache;
  }
  try {
    const text = await staticFetch('versions.json', 'text');
    const parsed = JSON.parse(text);

    // Formato multi-proposta: { "proposals": { "PROP-2026-011": { ... }, "PROP-2026-012": { ... } } }
    if (parsed && typeof parsed === 'object' && parsed.proposals && typeof parsed.proposals === 'object' && !Array.isArray(parsed.proposals)) {
      if (!sessionProposalId) {
        staticManifestCache = { proposalId: null, defaultVersion: null, versions: [], fallback: false, _sessionProposalId: sessionProposalId };
        return staticManifestCache;
      }
      const targetNorm = normId(sessionProposalId);
      const matchedKey = Object.keys(parsed.proposals).find((k) => normId(k) === targetNorm);
      if (!matchedKey) {
        // Isolamento estrito: nunca retornar versões de outra proposta
        staticManifestCache = { proposalId: sessionProposalId, defaultVersion: null, versions: [], fallback: false, _sessionProposalId: sessionProposalId };
        return staticManifestCache;
      }
      const proposalEntry = parsed.proposals[matchedKey];
      staticManifestCache = {
        ...normalizeVersionsResponse({ ...(proposalEntry && typeof proposalEntry === 'object' ? proposalEntry : {}), proposalId: matchedKey }),
        fallback: false,
        _sessionProposalId: sessionProposalId
      };
      return staticManifestCache;
    }

    // Formato legado de proposta única: garante isolamento quando proposalId da sessão está presente
    const normalized = normalizeVersionsResponse(parsed);
    if (sessionProposalId && normalized.proposalId && normId(normalized.proposalId) !== normId(sessionProposalId)) {
      staticManifestCache = { proposalId: sessionProposalId, defaultVersion: null, versions: [], fallback: false, _sessionProposalId: sessionProposalId };
      return staticManifestCache;
    }
    staticManifestCache = { ...normalized, fallback: false, _sessionProposalId: sessionProposalId };
  } catch (err) {
    if (err && err.status === 401) throw err;
    staticManifestCache = { proposalId: sessionProposalId, defaultVersion: null, versions: [], fallback: true, _sessionProposalId: sessionProposalId };
  }
  return staticManifestCache;
}

function resolveStaticVersionEntry(manifest, versao) {
  const clean = versao ? String(versao).trim() : '';
  if (clean && !VERSION_RE.test(clean)) {
    throw new ApiError('Versão inválida.', { status: 400 });
  }
  if (!manifest || manifest.fallback) {
    if (clean) throw new ApiError('Versão não encontrada.', { status: 404 });
    return { file: 'proposta-template.json', printsDir: 'prints' };
  }
  if (!manifest.versions.length) {
    throw new ApiError('Proposta não encontrada.', { status: 404 });
  }
  if (clean) {
    const entry = manifest.versions.find((v) => v.version === clean);
    if (!entry) throw new ApiError('Versão não encontrada.', { status: 404 });
    return entry;
  }
  return manifest.versions.find((v) => v.version === manifest.defaultVersion)
    || manifest.versions.find((v) => v.isDefault)
    || manifest.versions[0];
}

/** Recurso estático protegido só por sessão local (NÃO é proteção real: o arquivo é público por URL direta). */
async function staticFetch(relPath, as) {
  if (!staticSession().authenticated) {
    api.clearToken();
    if (unauthorizedHandler) unauthorizedHandler('expired');
    throw new ApiError(FALLBACK_MESSAGES[401], { status: 401 });
  }
  let res;
  try {
    res = await fetch(new URL(relPath, PROPOSALS_URL), { cache: 'no-store' });
  } catch {
    throw new ApiError(MSG_UNAVAILABLE, { network: true });
  }
  if (!res.ok) throw new ApiError(res.status === 404 ? 'Recurso não encontrado.' : MSG_UNAVAILABLE, { status: res.status });
  return as === 'blob' ? res.blob() : res.text();
}

export const api = {
  /** Modo estático ativo (sem backend, ex. GitHub Pages)? */
  isStatic() { return staticMode; },

  /** Registra o callback chamado em 401 de recurso protegido (reason = 'expired'). */
  onUnauthorized(fn) { unauthorizedHandler = fn; },

  hasToken() { return !!storage.get(TOKEN_KEY); },
  clearToken() { storage.del(TOKEN_KEY); storage.del(EXPIRES_KEY); storage.del(PROPOSAL_ID_KEY); staticManifestCache = null; },

  /** POST /api/acesso/validar. 401/400/429 propagam como ApiError (sem tratar como sessão expirada). */
  async validar(company, proposalId) {
    let data;
    if (staticMode && !canProbeApi()) {
      data = await staticValidar(company, proposalId);
    } else {
      try {
        data = await request('/api/acesso/validar', {
          method: 'POST', auth: false, handle401: false, body: { company, proposalId }
        });
        exitStaticMode();
        apiConfirmed = true;
      } catch (err) {
        if (!canFallback(err)) {
          if (!isFallbackError(err)) {
            exitStaticMode();
            apiConfirmed = true;
          }
          throw err;
        }
        enterStaticMode();
        data = await staticValidar(company, proposalId);
      }
    }
    staticManifestCache = null;
    if (data && data.token) storage.set(TOKEN_KEY, data.token);
    if (data && data.expiresAt) storage.set(EXPIRES_KEY, data.expiresAt);
    const resolvedProposalId = (data && typeof data.proposalId === 'string' && data.proposalId.trim())
      ? data.proposalId.trim().toUpperCase()
      : (typeof proposalId === 'string' && proposalId.trim() ? proposalId.trim().replace(/\s+/g, '').toUpperCase() : null);
    if (resolvedProposalId) storage.set(PROPOSAL_ID_KEY, resolvedProposalId);
    return data;
  },

  /** GET /api/acesso/sessao -> { authenticated, reason?, expiresAt? } */
  async sessao() {
    if (staticMode && (!canProbeApi() || hasStaticToken())) return staticSession();
    try {
      const data = await request('/api/acesso/sessao', { handle401: false });
      exitStaticMode();
      apiConfirmed = true;
      return data;
    } catch (err) {
      if (!canFallback(err)) {
        if (!isFallbackError(err)) {
          exitStaticMode();
          apiConfirmed = true;
        }
        throw err;
      }
      enterStaticMode();
      return staticSession();
    }
  },

  /** POST /api/acesso/sair: descarta o token localmente mesmo se a chamada falhar. */
  async sair() {
    if (staticMode) { api.clearToken(); return; }
    try {
      await request('/api/acesso/sair', { method: 'POST', body: {}, handle401: false });
    } catch { /* o logout é local no modo bearer */ }
    api.clearToken();
  },

  /** GET /api/proposta/versoes (protegido) -> { proposalId, defaultVersion, versions }. */
  async getPropostaVersoes() {
    if (staticMode) {
      const manifest = await loadStaticManifest();
      return {
        proposalId: manifest.proposalId,
        defaultVersion: manifest.defaultVersion,
        versions: manifest.versions
      };
    }
    try {
      const raw = await request('/api/proposta/versoes');
      return normalizeVersionsResponse(raw);
    } catch (err) {
      if (err && err.status === 404) {
        return { proposalId: null, defaultVersion: null, versions: [] };
      }
      throw err;
    }
  },

  /** GET /api/proposta[?versao=<pv>] (protegido) como texto (assinatura para detectar mudanças). */
  async getPropostaText(versao) {
    if (staticMode) {
      const manifest = await loadStaticManifest();
      const entry = resolveStaticVersionEntry(manifest, versao);
      const file = sanitizeRelPath(entry?.file || 'proposta-template.json') || 'proposta-template.json';
      const rawText = await staticFetch(file, 'text');
      if (entry?.version) {
        try {
          const parsed = JSON.parse(rawText);
          if (parsed && typeof parsed === 'object' && parsed.meta && parsed.meta.version !== entry.version) {
            parsed.meta.version = entry.version;
            return JSON.stringify(parsed);
          }
        } catch { /* mantém texto original se não for JSON válido */ }
      }
      return rawText;
    }
    const qs = versao ? `?versao=${encodeURIComponent(versao)}` : '';
    return request(`/api/proposta${qs}`, { as: 'text' });
  },

  /** GET /api/proposta/prints/<caminho>[?versao=<pv>] (protegido) -> Blob */
  async getPrintBlob(relPath, versao) {
    if (staticMode) {
      const safePath = sanitizeRelPath(String(relPath));
      if (!safePath) throw new ApiError('Recurso não encontrado.', { status: 404 });
      const manifest = await loadStaticManifest();
      let entry = null;
      try {
        entry = resolveStaticVersionEntry(manifest, versao);
      } catch {
        entry = null;
      }
      const printsDir = sanitizeRelPath(entry?.printsDir || 'prints') || 'prints';
      if (printsDir !== 'prints') {
        try {
          return await staticFetch(`${printsDir}/${safePath}`, 'blob');
        } catch (err) {
          if (!err || err.status !== 404) throw err;
        }
      }
      return staticFetch(`prints/${safePath}`, 'blob');
    }
    const safe = String(relPath).split('/').map(encodeURIComponent).join('/');
    const qs = versao ? `?versao=${encodeURIComponent(versao)}` : '';
    return request(`/api/proposta/prints/${safe}${qs}`, { as: 'blob' });
  },

  /** GET /api/demo/bundle[?versao=<pv>] (protegido) -> código JS do Demo App (texto). */
  getDemoBundleSource(versao) {
    if (staticMode) return Promise.reject(new ApiError('Bundle indisponível no modo estático (módulos carregados direto).', { status: 404 }));
    const qs = versao ? `?versao=${encodeURIComponent(versao)}` : '';
    return request(`/api/demo/bundle${qs}`, { as: 'text' });
  }
};
