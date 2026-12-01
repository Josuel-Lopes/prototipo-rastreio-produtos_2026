/**
 * Configuração pública do frontend (sem segredos).
 * API_BASE_URL vazio = mesma origem (dev local / servidor privado servindo web + API).
 * Para API em outra origem (ex.: web no GitHub Pages), defina `window.APP_CONFIG = { apiBaseUrl: 'https://api.exemplo.com' }`
 * antes de carregar app.js, ou edite este arquivo no deploy. O backend deve liberar a origem em ALLOWED_ORIGINS.
 */
const fromWindow = (typeof window !== 'undefined' && window.APP_CONFIG && window.APP_CONFIG.apiBaseUrl) || '';

export const API_BASE_URL = String(fromWindow).replace(/\/+$/, '');

/** Versão da home/proposta (fonte única, mantida manualmente). Independente do "version" do package.json (que é do app demo); não sincronizar. */
export const APP_VERSION = '0.2.0';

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
