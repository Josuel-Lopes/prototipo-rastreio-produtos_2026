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
const canFallback = (err) => ACCESS_MODE === 'auto' && !apiConfirmed && !staticMode
  && (err.network || err.status === 404 || err.status === 405);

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
  return { authenticated: true, expiresAt: new Date(exp).toISOString() };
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
  const ok = STATIC_ACCESS.companyHashes.includes(c) && i === STATIC_ACCESS.idHash;
  const remaining = 300 - (Date.now() - started);
  if (remaining > 0) await wait(remaining);
  if (!ok) throw new ApiError('Dados de acesso inválidos.', { status: 401 });
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return {
    ok: true,
    token: STATIC_PREFIX + [...bytes].map((b) => b.toString(16).padStart(2, '0')).join(''),
    expiresAt: new Date(Date.now() + STATIC_ACCESS.ttlSeconds * 1000).toISOString()
  };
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
  clearToken() { storage.del(TOKEN_KEY); storage.del(EXPIRES_KEY); },

  /** POST /api/acesso/validar. 401/400/429 propagam como ApiError (sem tratar como sessão expirada). */
  async validar(company, proposalId) {
    let data;
    if (staticMode) {
      data = await staticValidar(company, proposalId);
    } else {
      try {
        data = await request('/api/acesso/validar', {
          method: 'POST', auth: false, handle401: false, body: { company, proposalId }
        });
        apiConfirmed = true;
      } catch (err) {
        if (!canFallback(err)) { if (!err.network && err.status !== 404 && err.status !== 405) apiConfirmed = true; throw err; }
        enterStaticMode();
        data = await staticValidar(company, proposalId);
      }
    }
    if (data && data.token) storage.set(TOKEN_KEY, data.token);
    if (data && data.expiresAt) storage.set(EXPIRES_KEY, data.expiresAt);
    return data;
  },

  /** GET /api/acesso/sessao -> { authenticated, reason?, expiresAt? } */
  async sessao() {
    if (staticMode) return staticSession();
    try {
      const data = await request('/api/acesso/sessao', { handle401: false });
      apiConfirmed = true;
      return data;
    } catch (err) {
      if (!canFallback(err)) throw err;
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

  /** GET /api/proposta (protegido) como texto (assinatura para detectar mudanças). */
  getPropostaText() {
    if (staticMode) return staticFetch('proposta-template.json', 'text');
    return request('/api/proposta', { as: 'text' });
  },

  /** GET /api/proposta/prints/<caminho> (protegido) -> Blob */
  getPrintBlob(relPath) {
    if (staticMode) {
      const parts = String(relPath).split('/');
      if (parts.some((p) => !p || p === '.' || p === '..')) return Promise.reject(new ApiError('Recurso não encontrado.', { status: 404 }));
      return staticFetch(`prints/${parts.map(encodeURIComponent).join('/')}`, 'blob');
    }
    const safe = String(relPath).split('/').map(encodeURIComponent).join('/');
    return request(`/api/proposta/prints/${safe}`, { as: 'blob' });
  },

  /** GET /api/demo/bundle (protegido) -> código JS do Demo App (texto). */
  getDemoBundleSource() {
    if (staticMode) return Promise.reject(new ApiError('Bundle indisponível no modo estático (módulos carregados direto).', { status: 404 }));
    return request('/api/demo/bundle', { as: 'text' });
  }
};
