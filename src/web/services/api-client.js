/**
 * Cliente de API centralizado (acesso à proposta + recursos protegidos).
 * - Token Bearer em sessionStorage (modo bearer; no modo cookie o servidor não devolve token).
 * - Erros do backend: `{"error":"<msg>"}` -> ApiError.message = payload.error (exibir em toast/alert).
 * - 401 em recurso protegido: limpa o token e dispara o handler registrado (shell volta à home com "sessão expirada").
 * - Nenhum dado digitado/credencial é armazenado ou registrado em log.
 */

import { API_BASE_URL } from '../config.js';

const TOKEN_KEY = 'acesso_token';
const EXPIRES_KEY = 'acesso_expira_em';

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

export const api = {
  /** Registra o callback chamado em 401 de recurso protegido (reason = 'expired'). */
  onUnauthorized(fn) { unauthorizedHandler = fn; },

  hasToken() { return !!storage.get(TOKEN_KEY); },
  clearToken() { storage.del(TOKEN_KEY); storage.del(EXPIRES_KEY); },

  /** POST /api/acesso/validar. 401/400/429 propagam como ApiError (sem tratar como sessão expirada). */
  async validar(company, proposalId) {
    const data = await request('/api/acesso/validar', {
      method: 'POST', auth: false, handle401: false, body: { company, proposalId }
    });
    if (data && data.token) storage.set(TOKEN_KEY, data.token);
    if (data && data.expiresAt) storage.set(EXPIRES_KEY, data.expiresAt);
    return data;
  },

  /** GET /api/acesso/sessao -> { authenticated, reason?, expiresAt? } */
  sessao() {
    return request('/api/acesso/sessao', { handle401: false });
  },

  /** POST /api/acesso/sair: descarta o token localmente mesmo se a chamada falhar. */
  async sair() {
    try {
      await request('/api/acesso/sair', { method: 'POST', body: {}, handle401: false });
    } catch { /* o logout é local no modo bearer */ }
    api.clearToken();
  },

  /** GET /api/proposta (protegido) como texto (assinatura para detectar mudanças). */
  getPropostaText() {
    return request('/api/proposta', { as: 'text' });
  },

  /** GET /api/proposta/prints/<caminho> (protegido) -> Blob */
  getPrintBlob(relPath) {
    const safe = String(relPath).split('/').map(encodeURIComponent).join('/');
    return request(`/api/proposta/prints/${safe}`, { as: 'blob' });
  },

  /** GET /api/demo/bundle (protegido) -> código JS do Demo App (texto). */
  getDemoBundleSource() {
    return request('/api/demo/bundle', { as: 'text' });
  }
};
