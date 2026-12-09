/**
 * Adaptadores de Versão da Proposta Comercial (PROP-2026-011)
 * Responsabilidade Única: encapsular regras condicionais de renderização para versões
 * históricas regressivas (`v1.1`, `v1.0`, `v0.9`) mantendo `v1.2` e `PROP-2026-012` 100% intactas.
 * Referência visual: `docs/designer/proposta_versoes_historicas_prop_011/` (`README.md`, `tokens.json`).
 */

const PER_PHASE_TEST_NUMBERS = new Set([8, 10, 12, 14]);
const TEST_PHASE_NAME_RE = /testes?.*ajustes?.*deploy/i;

const SCENARIO_LABELS = {
  'expanded-15-phases': 'Cenário ampliado em 15 fases',
  'consolidated-12-phases': 'Cenário consolidado em 12 fases',
  'initial-15-phases': 'Cenário inicial em 15 fases'
};

const HISTORY_ICON_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg>';

const toNum = (n) => (typeof n === 'number' && Number.isFinite(n) ? n : Number(n) || 0);

const formatBrl = (n) => `R$ ${toNum(n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const formatNum = (n) => toNum(n).toLocaleString('pt-BR', { maximumFractionDigits: 3 });

const escapeHtml = (value) => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const isSupersededItem = (item = {}) => {
  const status = String(item.status || '').toLowerCase();
  return item.superseded === true
    || item.replaced === true
    || Boolean(item.replacedBy || item.supersededBy)
    || ['superseded', 'replaced', 'substituido', 'substituído'].includes(status);
};

/**
 * Indica se a proposta possui visão resumida (`summaryView`) habilitada.
 * Quando `false` (`v1.1`, `v1.0`, `v0.9`), a topbar omite `.view-switch` e força visão detalhada.
 */
export function hasSummaryView(data) {
  return Boolean(data && data.summaryView && data.summaryView.enabled !== false);
}

/**
 * Retorna `true` SOMENTE para versões históricas legadas (`meta.versionProfile.layout === 'legacy-detailed'`).
 * Nunca é `true` para `v1.2` (`PROP-2026-011`) ou `PROP-2026-012`.
 */
export function isHistoricalVersion(data, activeVersion) {
  void activeVersion;
  return data?.meta?.versionProfile?.layout === 'legacy-detailed';
}

/**
 * Retorna `true` SOMENTE quando a versão usa modelo de testes por fase (`v1.1`, `v0.9`).
 */
export function isPerPhaseTestMode(data) {
  return data?.meta?.versionProfile?.testsMode === 'per-phase';
}

/**
 * Detecta fases dedicadas de Testes / Ajustes / Deploy em versões com `testsMode === 'per-phase'`.
 * Nunca é `true` em `v1.2`, `v1.0` ou `PROP-2026-012`.
 */
export function isTestPhase(phase, data) {
  if (!isPerPhaseTestMode(data) || phase === null || phase === undefined) return false;
  if (typeof phase === 'number' || typeof phase === 'string') {
    const num = Number(phase);
    return Number.isFinite(num) && PER_PHASE_TEST_NUMBERS.has(num);
  }
  const phaseNum = Number(phase.phase);
  if (Number.isFinite(phaseNum) && PER_PHASE_TEST_NUMBERS.has(phaseNum)) return true;
  const name = String(phase.name || phase.title || '');
  return TEST_PHASE_NAME_RE.test(name);
}

/**
 * Retorna metadados estruturados para o banner `.proposal-version-context-banner`.
 * Retorna `null` fora de versões históricas (`v1.2`, `PROP-2026-012`).
 */
export function getVersionContextMeta(data, activeVersion) {
  if (!isHistoricalVersion(data, activeVersion)) return null;

  const profile = data.meta.versionProfile || {};
  const rawVersion = activeVersion || data.meta.version || '';
  const version = String(rawVersion).trim().replace(/^v/i, '');
  const perPhase = isPerPhaseTestMode(data);
  const phases = (Array.isArray(data.investment?.phases) ? data.investment.phases : []).filter((p) => !isSupersededItem(p));
  const phasesCount = phases.length;
  const totals = data.investment?.totals || {};
  const totalHours = toNum(totals.hours);
  const totalPrice = toNum(totals.price);
  const tad = data.investment?.testsAdjustDeploy || {};
  const testHours = toNum(tad.total?.hours);
  const testPrice = toNum(tad.total?.price);
  const consolidatedPhase = tad.phase ?? 11;

  const scenarioLabel = SCENARIO_LABELS[profile.scenario]
    || `Cenário histórico em ${phasesCount} fases`;

  const modelTone = perPhase ? 'per-phase' : 'consolidated';
  const modelPillText = perPhase
    ? `Testes por fase — ${formatNum(testHours)}h (${formatBrl(testPrice)})`
    : `Testes consolidados na Fase ${consolidatedPhase} — ${formatNum(testHours)}h (${formatBrl(testPrice)})`;

  const totalSummary = `${formatNum(totalHours)}h · ${formatBrl(totalPrice)}`;
  const summaryText = perPhase
    ? `${scenarioLabel} (${totalSummary}). Testes, ajustes e deploy calculados por fase alternada (Fases 8, 10, 12 e 14).`
    : `${scenarioLabel} (${totalSummary}). Testes integrados consolidados na Fase ${consolidatedPhase} (${formatNum(testHours)}h).`;

  return {
    version,
    versionTag: `Versão histórica · v${version}`,
    modelTone,
    modelPillText,
    scenarioLabel,
    phasesCount,
    totalHours,
    totalPrice,
    totalSummary,
    testHours,
    testPrice,
    summaryText
  };
}

/**
 * Renderiza o banner `.proposal-version-context-banner` abaixo de `.proposal-header`.
 * Retorna string vazia para `v1.2` e `PROP-2026-012`.
 */
export function renderHistoricalContextBanner(data, activeVersion) {
  const ctx = getVersionContextMeta(data, activeVersion);
  if (!ctx) return '';

  return `
        <aside class="proposal-version-context-banner" role="status" aria-live="polite" data-version-context="${escapeHtml(ctx.version)}">
          <span class="version-context-icon" aria-hidden="true">${HISTORY_ICON_SVG}</span>
          <div class="version-context-body">
            <div class="version-context-header">
              <span class="version-context-tag">${escapeHtml(ctx.versionTag)}</span>
              <span class="version-context-model version-context-model--${ctx.modelTone}">${escapeHtml(ctx.modelPillText)}</span>
            </div>
            <p class="version-context-summary">${escapeHtml(ctx.summaryText)}</p>
          </div>
        </aside>`;
}
