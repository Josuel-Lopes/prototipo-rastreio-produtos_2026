/**
 * Configuração pública do frontend (sem segredos).
 * API_BASE_URL vazio = mesma origem (dev local / servidor privado servindo web + API).
 * Para API em outra origem (ex.: web no GitHub Pages), defina `window.APP_CONFIG = { apiBaseUrl: 'https://api.exemplo.com' }`
 * antes de carregar app.js, ou edite este arquivo no deploy. O backend deve liberar a origem em ALLOWED_ORIGINS.
 */
const fromWindow = (typeof window !== 'undefined' && window.APP_CONFIG && window.APP_CONFIG.apiBaseUrl) || '';

export const API_BASE_URL = String(fromWindow).replace(/\/+$/, '');

/**
 * Modo de acesso:
 *  - 'auto' (padrão): usa o backend; cai no modo estático se API_BASE_URL estiver vazio em `*.github.io`
 *    ou se o primeiro request à API falhar (rede/404/405);
 *  - 'api': força o backend; 'static': força o modo estático (sem backend, ex. GitHub Pages).
 * Pode ser definido por `window.APP_CONFIG = { accessMode: 'static' }`.
 * ATENÇÃO: no modo estático o JSON da proposta fica publicamente acessível por URL direta (não é proteção real).
 */
const modeFromWindow = (typeof window !== 'undefined' && window.APP_CONFIG && window.APP_CONFIG.accessMode) || 'auto';
export const ACCESS_MODE = ['auto', 'api', 'static'].includes(modeFromWindow) ? modeFromWindow : 'auto';

/**
 * Validação do modo estático: só hashes SHA-256 hex de `salt + ':' + valor normalizado`
 * (normalização idêntica a src/server/auth/normalize.js). Sem texto claro do par no código.
 */
export const STATIC_ACCESS = {
  salt: '06166c6ef588dc821ef415d7',
  companyHashes: [
    '6ba95f9f0e3b20417c97523a6bed921b19f0740c402ec09c644f1d28c861dbe6',
    '9c24553f1e984cdc9b284a586f96a7740c2f339bed93817298d2128e81724c14'
  ],
  idHash: 'f910e3a84453a9b266d63436cfb688cde3c2f23c28baa1e858e44cc3665787d7',
  idHashes: [
    'f910e3a84453a9b266d63436cfb688cde3c2f23c28baa1e858e44cc3665787d7',
    'ba1d893f5ce48c8b38cc3d1c58343176f220d43a0e22b3076300a9a32d4076e4'
  ],
  ttlSeconds: 28800,
  rateLimitMax: 5,
  rateLimitWindowSeconds: 600
};

/** Versão da home/proposta (fonte única, mantida manualmente). Independente do "version" do package.json (que é do app demo); não sincronizar. */
export const APP_VERSION = '0.7.0';

/**
 * Máscara do identificador da proposta (apenas conveniência de UI; o backend valida).
 * segments: tamanho e tipo ('letter' | 'digit') de cada bloco, unidos por `separator`.
 * template: padrão exibido como dica (placeholder e "ghost"); deve ter o mesmo formato dos segmentos.
 */
export const PROPOSAL_ID_MASK = {
  prefix: 'PROP',
  separator: '-',
  segments: [{ len: 4, type: 'letter' }, { len: 4, type: 'digit' }, { len: 3, type: 'digit' }],
  template: 'PROP-AAAA-NNN'
};
