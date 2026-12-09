# Especificação Visual e Componentização — Versões Históricas Regressivas `PROP-2026-011` (`v1.2`, `v1.1`, `v1.0`, `v0.9`)

- **Diretório:** `docs/designer/proposta_versoes_historicas_prop_011/`
- **Proposta alvo:** `PROP-2026-011` (isolamento estrito por código `PROP-YYYY-NNN`)
- **Referências auditadas:**
  - `_docs/2026-12-07_new_requirementes select_version.md`
  - `docs/designer/proposta_seletor_versoes/README.md` e `tokens.json`
  - `src/web/styles/proposta.css`, `src/web/styles/header.css`, `src/web/styles/demo-environment.css`
- **Princípio de imutabilidade:** A versão `v1.2` (`main`, aprovada) permanece **100% intacta** em layout, campos, dados, espaçamentos e impressão PDF. Todos os componentes novos descritos aqui são aditivos e condicionais às versões históricas (`v1.1`, `v1.0`, `v0.9`).

---

## 1. Matriz das 4 Versões (`PROP-2026-011`)

| Versão | Rótulo no Seletor | Fases | Carga / Valor | Modelo de Testes | `summaryView` / Switch | `outOfScopeNotice` | Banner Histórico | Badge Testes/Fase | Demo App Build |
|---|---|---:|---|---|---|---|---|---|---|
| **`v1.2`** *(Atual / Aprovada)* | `v1.2` + badge `Atual` | 12 | `95h` · `R$ 8.550,00` | Consolidados Fase 11 (`5h`, smoke test `1h`) | **Sim** (switch visível) | **Sim** | **Não** (ausente do DOM) | **Não** | `0.6.0` (inalterado) |
| **`v1.1`** *(Cenário Ampliado)* | `v1.1` | 15 | `357h` · `R$ 32.130,00` | **Por fase** (Fases 8, 10, 12, 14 = `32h` / `R$ 2.880,00`) | **Não** (Detalhado direto) | Não | **Sim** | **Sim** (Fases 8, 10, 12, 14) | `0.5.3` |
| **`v1.0`** *(Testes Consolidados 19h)* | `v1.0` | 12 | `121h` · `R$ 10.890,00` | Consolidados Fase 11 (`19h` / `R$ 1.710,00`) | **Não** (Detalhado direto) | Não | **Sim** | **Não** | `0.5.2` |
| **`v0.9`** *(Inicial)* | `v0.9` | 15 | `134h` · `R$ 12.060,00` | **Por fase** (Fases 8, 10, 12, 14 = `32h` / `R$ 2.880,00`) | **Não** (Detalhado direto) | Não | **Sim** | **Sim** (Fases 8, 10, 12, 14) | `0.5.1` |

---

## 2. Especificação dos 6 Requisitos Visuais e de Componentes

### 2.1 Opções do Seletor de Versões (`.proposal-version-dropdown`)
- **Zero alteração estrutural** em `.proposal-action-bar`, `.proposal-bar-doc-inline`, alturas (`64px` / `98px` / `94px`) ou breakpoints (`1120px`, `860px`, `480px`).
- Como `PROP-2026-011` passa a ter 4 versões (`versions.length > 1`), o trigger `.proposal-version-trigger` deixa o estado `.is-single` e ativa o estado interativo já existente em `proposta.css` (chevron `12px`, `aria-haspopup="listbox"`, menu `.proposal-version-menu`).
- **Ordem decrescente (mais recente no topo):**
  1. `v1.2` — badge `Atual` (`title="v1.2 — Aprovada · 12 fases · 95h"`)
  2. `v1.1` — (`title="v1.1 — Cenário Ampliado · 15 fases · 357h"`)
  3. `v1.0` — (`title="v1.0 — Testes Consolidados 19h · 12 fases · 121h"`)
  4. `v0.9` — (`title="v0.9 — Inicial · 15 fases · 134h"`)
- **Largura do menu:** mantém `min-width: 160px` (até `220px` opcional caso exiba subtítulo curto); em mobile (`<= 480px`, `360x740`), ancorado à direita (`left: auto; right: 0`) com `0px` de overflow horizontal.
- **Isolamento:** apenas versões de `PROP-2026-011` são listadas; `PROP-2026-012` permanece isolada.

### 2.2 Banner de Contexto de Versão Histórica (`.proposal-version-context-banner`)
- **Regra de exibição:** renderizado **exclusivamente** para `v1.1`, `v1.0` e `v0.9`. **Nunca** renderizado (ausente do DOM) em `v1.2`.
- **Posicionamento:** imediatamente abaixo de `.proposal-header` (após `.proposal-main-title-box` e `.proposal-meta-grid`), antes da Seção 1 (`Sumário Executivo`).
- **Anatomia visual (callout neutro/slate):**
  - Container: fundo `#F8FAFC`, borda `1px solid #CBD5E1`, borda esquerda `4px solid #475569`, `border-radius: 0 8px 8px 0`, `padding: 12px 16px`, `margin: 0 0 24px 0`, `display: flex; align-items: flex-start; gap: 12px`.
  - Ícone à esquerda: `history` ou `clock` (`16px × 16px`, stroke `#475569`, `margin-top: 2px`, `flex-shrink: 0`).
  - Linha superior (`.version-context-header`, `display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 4px`):
    - **Tag de versão** (`.version-context-tag`): fundo `#E2E8F0`, texto `#0B2545`, `11.5px`, `font-weight: 700`, `padding: 2px 8px`, `border-radius: 4px` → `Versão histórica · v1.1` / `v1.0` / `v0.9`.
    - **Pill de modelo de cálculo/testes** (`.version-context-model`):
      - `v1.1` e `v0.9`: fundo `#EEF2FF`, texto `#3730A3`, borda `1px solid #C7D2FE` → `Testes por fase — 32h (R$ 2.880,00)`.
      - `v1.0`: fundo `#F1F5F9`, texto `#334155`, borda `1px solid #CBD5E1` → `Testes consolidados na Fase 11 — 19h (R$ 1.710,00)`.
  - **Resumo do cenário** (`.version-context-summary`): `13px`, `line-height: 1.5`, `#334155`, `margin: 0`:
    - `v1.1`: *Cenário ampliado em 15 fases (357h · R$ 32.130,00). Testes, ajustes e deploy calculados por fase alternada (Fases 8, 10, 12 e 14).*
    - `v1.0`: *Cenário consolidado em 12 fases (121h · R$ 10.890,00). Testes integrados consolidados na Fase 11 (19h).*
    - `v0.9`: *Cenário inicial em 15 fases (134h · R$ 12.060,00). Testes, ajustes e deploy calculados por fase alternada (Fases 8, 10, 12 e 14).*
- **Responsividade (`<= 767px` / `360x740`):** `padding: 10px 12px`, `gap: 10px`, `font-size: 12.5px`; pills quebram linha naturalmente via `flex-wrap: wrap`.
- **Impressão (`@media print`):** visível, `background: #F8FAFC !important`, `border: 1px solid #94A3B8`, `border-left: 3pt solid #475569`, `break-inside: avoid`, `print-color-adjust: exact`.

### 2.3 Visibilidade do Switch `Resumido | Detalhado` (`.view-switch`)
- **Regra condicional:** renderizar `.view-switch` **somente** quando `Boolean(data.summaryView)` for verdadeiro (`v1.2`).
- **Nas versões `v1.1`, `v1.0`, `v0.9`:** omitir o elemento do DOM (ou aplicar `[hidden]` com `display: none !important`) e renderizar a visão **Detalhada** diretamente.
- **Integridade da topbar:** `.proposal-bar-right` (`display: flex; align-items: center; gap: 10px; margin-left: auto` em `<= 1120px`) absorve a ausência sem lacunas vazias, deslocamentos ou alteração de altura da barra.

### 2.4 Distinção Visual de Fases de Testes Alternadas (`v1.1` e `v0.9`)
- **Regra de exibição:** aplicada **exclusivamente** nas Fases **8, 10, 12 e 14** das versões `v1.1` e `v0.9`. **Nunca** exibida em `v1.2` ou `v1.0`.
- **Token do badge (`.prop-badge.phase-test-badge`):**
  - Rótulo: `Testes / Ajustes / Deploy`
  - Paleta índigo-slate sutil (distinta do âmbar `#FEF3C7` de *"Em desenvolvimento"* e do verde `#ECFDF3` de preço):
    - Fundo `#EEF2FF`, texto `#3730A3`, borda `1px solid #C7D2FE`, ícone `11px` `#4F46E5`.
    - `font-weight: 700`, `text-transform: uppercase`, `letter-spacing: 0.3px`, `border-radius: 6px`, `white-space: nowrap`.
- **Pontos de aplicação:**
  1. **Tabela de Investimento (`.proposal-table`):**
     - Linha `tr.is-test-phase`: fundo sutil `#F8FAFF`, primeiro `td` com `box-shadow: inset 3px 0 0 #6366F1`.
     - Badge inline em `td.cell-name`: `font-size: 10px`, `padding: 2px 7px`, `margin-left: 8px`, `vertical-align: middle`.
  2. **Cards de Sprint (`.sprint-card`):**
     - Card contendo fase de teste recebe modificador `.sprint-card.has-test-phase` (`border-top: 3px solid #6366F1`) e badge compacto `.sprint-test-badge` (`font-size: 10px`, `padding: 2px 6px`, `margin-top: 6px`, texto `Testes / Ajustes / Deploy`).
  3. **Cards de Funcionalidade/Fase (`.proposal-feature-card`):**
     - Quando a fase de teste for renderizada como card, exibe `.prop-badge.phase-test-badge` (`font-size: 11px`, `padding: 3px 8px`) em `.feature-header-left` e borda `#C7D2FE`.
- **Impressão (`@media print`):** mantém cor de fundo `#EEF2FF !important`, borda `#A5B4FC !important`, texto `#3730A3 !important` e `print-color-adjust: exact`.

### 2.5 Regras de PDF / `@media print`
Ao imprimir ou salvar PDF em qualquer versão (`v1.2`, `v1.1`, `v1.0`, `v0.9`), sincronizar:
1. **Cabeçalho do documento:** metadado `Identificador / Versão` (`PROP-2026-011 · v{versao}`).
2. **Cabeçalho A4 (`@page @top-center`):** `Proposta Comercial PROP-2026-011 · v{versao} — Alvenius`.
3. **Marca d'água e rodapé de impressão:** `.demo-print-watermark.print-only` e `.demo-print-footer` sincronizados com a versão ativa.
4. **Título do documento (`document.title`):** `Proposta-Comercial_PROP-2026-011_v{versao}_Alvenius` antes/durante `window.print()`.
5. **Banner histórico (`.proposal-version-context-banner`):** impresso com `break-inside: avoid` em `v1.1`, `v1.0`, `v0.9`; ausente em `v1.2`.
6. **Badges de testes por fase:** impressos com contraste preservado (`print-color-adjust: exact`) em `v1.1` e `v0.9`.
7. **Totais (`tfoot`) e marcos de pagamento:** valores fiéis à versão selecionada (`95h / R$ 8.550,00`, `357h / R$ 32.130,00`, `121h / R$ 10.890,00`, `134h / R$ 12.060,00`).
8. **Elementos ocultos em print (`.no-print`):** `.proposal-action-bar`, `.proposal-version-dropdown`, `.btn-save-pdf--fab`, `.demo-ribbon`, `.demo-seal`.

### 2.6 Badge de Versão no Demo App (`?route=app-demo&versao=1.1|1.0|0.9`)
- **Preservação do layout:** o Demo App de `PROP-2026-011` mantém o layout aprovado pré-Fase-11 (`isFase11Enabled() === false`) sem alterar altura do header (`145px`), pill flutuante (`.header-center-pill`) ou ribbon (`28px` / `24px`).
- **Mapeamento de build:** `v1.2 → 0.6.0` (inalterado) | `v1.1 → 0.5.3` | `v1.0 → 0.5.2` | `v0.9 → 0.5.1`.
- **Sinalização sutil (apenas quando `versao=1.1|1.0|0.9`):**
  1. **Botão `Acessar demo app` na proposta:** atualiza `.proposal-bar-build-badge` (`v0.5.3` / `v0.5.2` / `v0.5.1`) e `title` (`"Acessar demo app — Build v0.5.3 (Proposta v1.1)"`).
  2. **Header do Demo App (`.brand-version-sub`):** ao lado do selo `.demo-seal` (`DEMO`), renderiza o pill `.demo-proposal-version-badge`:
     - Texto: `PROP v1.1 · 0.5.3` (respectivamente `PROP v1.0 · 0.5.2` e `PROP v0.9 · 0.5.1`).
     - Estilo: `display: inline-block; margin-left: 4px; padding: 1px 5px; font-size: 9px; font-weight: 700; line-height: 1.3; letter-spacing: 0.04em; color: #1E3A8A; background: #EFF6FF; border: 1px solid #93C5FD; border-radius: 4px; vertical-align: middle; white-space: nowrap;`.
     - **Omitido em `v1.2` / acesso padrão** para manter `v1.2` 100% intacta.
  3. **Ribbon inferior (`.demo-ribbon` em `body.route-demo-shell`):** acrescenta segmento discreto `.demo-ribbon__version-link` (`· Proposta v1.1 (App 0.5.3)`) em `#93C5FD` (`font-weight: 600`) em desktop (`>= 768px`), sem alterar a altura fixa do ribbon.

---

## 3. Artefatos do Diretório

| Arquivo | Descrição |
|---|---|
| `README.md` | Especificação consolidada, matriz das 4 versões e regras de componentização. |
| `tokens.json` | Tokens numéricos exatos de cores, tipografia, espaçamentos, breakpoints, badges, banner histórico, print e Demo App. |
| `wireframes.md` | Wireframes ASCII Desktop (`1280px`), Mobile (`360x740`), tabela/sprints de testes por fase, `@media print` A4 e header/ribbon do Demo App. |
