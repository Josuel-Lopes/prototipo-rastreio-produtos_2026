/**
 * Componente SpoolCard - Alvenius
 * Responsabilidade Única: Renderização fiel do card de processo de Spool conforme o padrão visual industrial
 * Utilizado em Caldeiraria, Revestimento, Pintura, Montagem e Expedição
 */

import { lucide } from './icons.js';
import { statusDefinitions } from '../mocks/spools-mock.js';
import { ProjectTag } from './project-tag.js';
import { getDemoBuildContext, isFase11Enabled } from '../version.js';

/**
 * Extrai e formata estritamente a data no padrão dd/MM/yyyy
 * @param {string} dateStr - Data original (ex: "23/11/2026 às 15:30")
 * @returns {string} Data formatada dd/MM/yyyy
 */
function formatScrapDate(dateStr) {
  if (!dateStr) return '';
  const str = String(dateStr).trim();
  const ddmmyyyyMatch = str.match(/\b\d{2}\/\d{2}\/\d{4}\b/);
  if (ddmmyyyyMatch) return ddmmyyyyMatch[0];

  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;

  return str.split(' ')[0] || str;
}

/**
 * Coluna de data (ícone calendário + rótulo + valor) compartilhada por SpoolCard e ProjectCard
 * @param {string} label - Rótulo (ex: "Início:")
 * @param {string} value - Valor exibido
 * @returns {string} HTML da coluna
 */
export function renderCardDateCol(label, value) {
  return `
    <div class="spool-date-col">
      <div class="spool-date-header">
        <span class="spool-date-icon">${lucide('calendar', { size: 14, stroke: '#64748b', strokeWidth: 1.8 })}</span>
        <span class="spool-date-label">${label}</span>
      </div>
      <div class="spool-date-value">${value || '-- / -- / ---- às -- : --'}</div>
    </div>
  `;
}

/**
 * Resolve a variante visual do SpoolCard ('legacy' | 'v1' | 'v2'):
 * - 'legacy': PROP-2026-011 / build 0.6.0 (sem Fase 11 — card original limpo)
 * - 'v1': PROP-2026-012 / build 0.7.0 v1.0 (badge processo + ícones verde/âmbar)
 * - 'v2': PROP-2026-012 / build 0.7.0 v2.0 (ícone Triângulo na linha do Código quando sem componentes)
 * @param {string} [explicitVariant] - Variante explícita ('legacy', 'v1' ou 'v2')
 * @returns {'legacy'|'v1'|'v2'}
 */
export function resolveSpoolCardVariant(explicitVariant) {
  if (explicitVariant === 'legacy' || explicitVariant === 'v2' || explicitVariant === 'v1') {
    return explicitVariant;
  }
  if (!isFase11Enabled()) {
    return 'legacy';
  }
  const { versao } = getDemoBuildContext();
  const normalized = String(versao || '').trim().replace(/^v/i, '');
  if (normalized === '2.0' || normalized === '2.0.0' || normalized.startsWith('2.')) {
    return 'v2';
  }
  return 'v1';
}

export class SpoolCard {
  /**
   * Renderiza a marcação HTML de um Spool individual
   * @param {object} spool - Objeto com os dados do spool
   * @param {object} [options] - Opções de renderização
   * @param {boolean} [options.showScrapHistory=false] - Se o switch geral de sucata está ativo (auto expandir)
   * @param {'legacy'|'v1'|'v2'} [options.cardVariant] - Variante visual do card (default: detectada via contexto/versão)
   * @returns {string} HTML do card
   */
  static render(spool, options = {}) {
    const showScrap = Boolean(options.showScrapHistory);
    const cardVariant = resolveSpoolCardVariant(options.cardVariant);
    const isLegacy = cardVariant === 'legacy';
    const isV2 = cardVariant === 'v2';
    const statusMeta = statusDefinitions[spool.status] || {
      shortLabel: spool.status,
      color: '#0ea5e9'
    };

    const hasScrap = Array.isArray(spool.historicoSucata) && spool.historicoSucata.length > 0;
    const scrapCount = hasScrap ? String(spool.historicoSucata.length).padStart(2, '0') : '00';
    const isExpanded = showScrap && hasScrap;
    const isRomaneio = spool.status === 'romaneio';

    // Determina o rótulo do status
    const statusLabel = statusMeta.shortLabel || spool.status;

    // Processo do cadastro (CA - Caldeiraria, RV - Revestimento, PI - Pintura)
    const PROCESS_TITLES = {
      CA: 'CA - Caldeiraria',
      RV: 'RV - Revestimento',
      PI: 'PI - Pintura'
    };
    const processo = PROCESS_TITLES[spool.processo] ? spool.processo : 'CA';
    const processoTitle = PROCESS_TITLES[processo];

    // Indicador de componentes: semComponentes === true ou lista vazia/ausente
    const semComponentes = Boolean(spool.semComponentes)
      || !Array.isArray(spool.componentes)
      || spool.componentes.length === 0;

    // v1.0: badge de processo no topo + ícones verde (package-check) / âmbar (package-x)
    const componentsBadgeV1Html = semComponentes
      ? `
        <span class="spool-badge-no-components"
              role="img"
              tabindex="0"
              title="Cadastrado sem componentes"
              aria-label="Cadastrado sem componentes"
              data-tooltip="Cadastrado sem componentes">
          ${lucide('package-x', { size: 13, strokeWidth: 2.1 })}
        </span>
      `
      : `
        <span class="spool-badge-with-components"
              role="img"
              tabindex="0"
              title="Cadastrado com componentes"
              aria-label="Cadastrado com componentes"
              data-tooltip="Cadastrado com componentes">
          ${lucide('package-check', { size: 13, strokeWidth: 2.1 })}
        </span>
      `;

    // v2.0: apenas ícone Triângulo âmbar na linha do Código quando sem componentes
    const noComponentsTriangleV2Html = semComponentes
      ? `
        <span class="spool-badge-no-components"
              role="img"
              tabindex="0"
              title="Cadastro sem componentes"
              aria-label="Cadastro sem componentes"
              data-tooltip="Cadastro sem componentes">
          ${lucide('alert-triangle', { size: 14, stroke: '#b45309', strokeWidth: 2.1, extraAttrs: 'aria-hidden="true"' })}
        </span>
      `
      : '';

    const topHtml = (isLegacy || isV2)
      ? `
        <!-- Topo do Card (${isLegacy ? 'PROP-2026-011 / 0.6.0' : 'v2.0'}): Sequencial + Badge de Status -->
        <div class="spool-item-top">
          <span class="spool-badge-seq">${spool.sequencial || '0001'}</span>
          <span class="spool-badge-status status-${spool.status || 'romaneio'}">${statusLabel}</span>
        </div>
      `
      : `
        <!-- Topo do Card (v1.0): Sequencial + Processo + Indicador de Componentes + Badge de Status -->
        <div class="spool-item-top">
          <div class="spool-item-top-left">
            <span class="spool-badge-seq">${spool.sequencial || '0001'}</span>
            <span class="spool-badge-process proc-${processo}" title="${processoTitle}" aria-label="Processo ${processoTitle}">${processo}</span>
            ${componentsBadgeV1Html}
          </div>
          <span class="spool-badge-status status-${spool.status || 'romaneio'}">${statusLabel}</span>
        </div>
      `;

    const codeRowHtml = isV2
      ? `
        <!-- Linha do Código do Spool (v2.0) -->
        <div class="spool-item-code-row">
          <div class="spool-item-code-main">
            <span class="spool-label-code">Código:</span>
            <span class="spool-item-code-link spool-item-code-text" data-code="${spool.codigo}">${spool.codigo}</span>
          </div>
          ${noComponentsTriangleV2Html}
        </div>
      `
      : `
        <!-- Linha do Código do Spool (v1.0) -->
        <div class="spool-item-code-row">
          <span class="spool-label-code">Código:</span>
          <span class="spool-item-code-link spool-item-code-text" data-code="${spool.codigo}">${spool.codigo}</span>
        </div>
      `;

    return `
      <div class="spool-item-card ${isV2 ? 'spool-item-card--v2' : ''} ${isRomaneio ? 'is-romaneio' : 'is-actionable'}" 
           data-spool-id="${spool.id}" 
           data-spool-code="${spool.codigo}" 
           data-spool-status="${spool.status || ''}"
           role="button" 
           tabindex="0"
           title="${isRomaneio ? 'Processo concluído aguardando Romaneio' : 'Clique para continuar com o Spool ' + spool.codigo}">
        ${topHtml}
        ${codeRowHtml}

        <!-- Linha do Projeto vinculado -->
        ${ProjectTag.renderRow(spool, { className: 'spool-item-project-row' })}

        <!-- Linha de Datas e Horários em Duas Colunas com Divisor Vertical Central -->
        <div class="spool-item-dates-grid">
          ${renderCardDateCol('Início:', spool.inicio)}
          <div class="spool-date-divider" aria-hidden="true"></div>
          ${renderCardDateCol('Finalizado:', spool.finalizado)}
        </div>

        <!-- Linha da Descrição (Abaixo das Datas) -->
        <div class="spool-item-desc-row">
          <span class="spool-label-desc">Descrição:</span>
          <span class="spool-desc-text">${spool.descricao || '--'}</span>
        </div>

        <!-- Bloco de Sucata (SEMPRE EXIBIDO, MESMO QUE 0) -->
        <div class="spool-scrap-detail-box ${isExpanded ? 'is-open' : ''} ${hasScrap ? 'has-scrap' : 'has-no-scrap'}">
          <div class="spool-scrap-header"><span class="spool-scrap-badge">${scrapCount}</span> <span class="spool-scrap-text">Histórico de sucata:</span></div>
          ${hasScrap ? `
            <div class="spool-scrap-panel ${isExpanded ? 'is-open' : 'is-collapsed'}">
              ${spool.historicoSucata.map(h => {
                const dataFormatada = formatScrapDate(h.data);
                const processo = h.processo || 'Caldeiraria';
                return `
                  <div class="spool-scrap-line"><span class="spool-scrap-line-date">${dataFormatada}</span> <span class="spool-scrap-line-sep">-</span> <span class="spool-scrap-line-process">${processo}</span></div>
                `;
              }).join('')}
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }
}
