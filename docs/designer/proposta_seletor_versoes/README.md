# Layout: Seletor de Versões da Proposta, Header Responsivo em 2 Linhas e Componentes Visuais

- **Diretório:** `docs/designer/proposta_seletor_versoes/`
- **Referência de demanda:** `_docs/propostas-versoes/2026-12-08_02_layout-seletor-de-versoes.md` e ajustes finais de `PROP-2026-011` / `PROP-2026-012`
- **Contratos de referência:** `docs/architecture/home-acesso-proposta/contrato-api.md`, `fluxo-acesso.md` e `proposals/versions.json`
- **Base visual auditada:** `src/web/styles/proposta.css` e `src/web/proposta/proposta-view.js`
- **Status:** Atualizado com todos os ajustes finais (header 2 linhas `<= 1120px`, isolamento por `PROP-YYYY-NNN`, sincronização de versão/PDF e badges/alertas)

---

## 1. Princípio Diretor

Alteração aditiva e consistente com a identidade `#0B2545` / `#1F4FD8`: preserva 100% da legibilidade do título `"Proposta Comercial..."` em **todos os viewports** (incluindo tablet e mobile `360x740`), adotando **header em 1 linha no desktop largo (`> 1120px`)** e **header responsivo em 2 linhas (`<= 1120px`)**, com isolamento estrito de versões por código de proposta (`PROP-YYYY-NNN`).

---

## 2. Decisões Visuais Principais

### 2.1 Header Responsivo em 2 Linhas (`<= 1120px`)
- **Desktop Largo (`> 1120px`, `--prop-bar-h: 64px`):**
  - 1 única linha horizontal: `.proposal-bar-brand` (Logo) + `.proposal-bar-doc-inline` (divisória + `.proposal-bar-tag` `"Proposta Comercial..."` + `.proposal-version-dropdown`) + `.proposal-bar-right` (ações).
- **Responsivo (`<= 1120px` até mobile):**
  - `.proposal-action-bar` usa `flex-wrap: wrap; height: auto; padding: 10px 24px; row-gap: 8px; column-gap: 12px`:
    - **Linha 1 (`order: 1` e `order: 2`):** `.proposal-bar-brand` (Logo) à esquerda + `.proposal-bar-right` (switch `Resumido | Detalhado`, `Acessar demo app`, `Compartilhar`, `Sair`) à direita (`margin-left: auto`).
    - **Linha 2 (`order: 3; flex: 1 0 100%`):** `.proposal-bar-doc-inline` separado por `border-top: 1px solid rgba(255, 255, 255, 0.12)` e `padding-top: 6px`, exibindo **sempre** `.proposal-bar-tag` (`"Proposta Comercial PROP-YYYY-NNN · Cliente"`, nunca ocultada) + dropdown compacto inline `.proposal-version-dropdown`.
  - **Faixas intermediárias:**
    - **Desktop médio / compacto (`861px–1120px`):** `--prop-bar-h: 98px`; botões da Linha 1 mantêm rótulo textual (`--bar-btn-px: 10px; --bar-btn-fs: 12px`).
    - **Tablet (`481px–860px`, incl. `768px`):** `--prop-bar-h: 98px`; links da Linha 1 em modo ícone (`--bar-btn-px: 0px`), `.view-switch-btn` mantém rótulo.
    - **Mobile (`<= 480px`, validado em `360x740`):** `--prop-bar-h: 94px`; `--bar-btn-h: 36px`; logo `32x32px`; padding `8px 10px`; `.proposal-version-trigger` compacto (`height: 24px`, `dot: 5px`); `.proposal-version-menu` ancorado à direita (`left: auto; right: 0`) para `0px` de overflow horizontal.

### 2.2 Isolamento Estrito por `PROP-YYYY-NNN` e Sincronização Total da Versão
- **Isolamento por identificador da proposta (`proposals/versions.json`):**
  - **`PROP-2026-011`:** exclusivamente `v1.2` (`defaultVersion: "1.2"`, `appBuild.version: "0.6.0"`). Renderiza o dropdown travado em versão única (`.proposal-version-trigger.is-single`, `disabled`, sem chevron).
  - **`PROP-2026-012`:** `v2.0` (padrão — *Cards Triângulo*) e `v1.0` (*Cards Ícone Verde/Âmbar*), `appBuild.version: "0.7.0"`. Renderiza o dropdown clicável com menu flutuante.
  - Versões de uma proposta **nunca** aparecem ou vazam na lista de outra proposta.
- **Sincronização da versão selecionada em todas as referências e PDF:**
  - Ao carregar ou alternar a versão, o sistema sincroniza automaticamente:
    1. Pill do seletor no header (`.proposal-version-label`);
    2. Metadado **`Identificador / Versão`** no cabeçalho do documento (ex.: `PROP-2026-012 · v2.0` / `v1.0`);
    3. Rodapé da página e cabeçalho de impressão A4 (`@page @top-center` gerado via `buildPrintHeaderCss`);
    4. **`document.title`** via `buildProposalDocumentTitle(data.meta)` (incluindo antes/depois do diálogo de impressão para que o nome sugerido do PDF reflita a versão ativa).

### 2.3 Dropdown Compacto Estilizado como Pill (`.proposal-version-dropdown no-print`)
- **Local:** inline dentro de `.proposal-bar-doc-inline`, imediatamente após `.proposal-bar-tag`.
- **Trigger (`.proposal-version-trigger`):**
  - Altura `26px` (`24px` em `<= 480px`), `border-radius: 999px`, `width: auto`, `white-space: nowrap`, `flex-shrink: 0`.
  - Paleta oficial `#0B2545` / `#1F4FD8`: fundo `rgba(31, 79, 216, 0.42)`, borda `1px solid rgba(147, 197, 253, 0.65)`, texto `#FFFFFF`.
  - Contém ponto indicador verde `.proposal-version-dot` (`6×6px` desktop / `5×5px` mobile, `#4ADE80`) + rótulo curto (`v2.0`, `v1.2`, `v1.0`).
- **Versão única (`versions.length <= 1`, ex.: `PROP-2026-011`):**
  - Classe `.is-single`, `disabled`, sem chevron, `cursor: default`, `title="Versão única disponível"`, sem menu flutuante.
- **Múltiplas versões (`versions.length > 1`, ex.: `PROP-2026-012`):**
  - Exibe chevron (`chevron-down` `12px`), `aria-haspopup="listbox"`, `aria-expanded="false|true"`.
  - Menu `.proposal-version-menu` (`z-index: 200`, fundo `#0B2545`, borda `rgba(147, 197, 253, 0.35)`). Opção ativa com `.proposal-version-dot`, `disabled`, `aria-selected="true"` e badge `"Atual"`.

### 2.4 Indicação Visual de Build em `Acessar demo app`
- Atualiza `title` (`"Acessar demo app — Build v{version}"`) e `aria-label` dinamicamente conforme `appBuild.version` da versão selecionada (`v0.6.0` em `PROP-2026-011`; `v0.7.0` em `PROP-2026-012`).
- Desktop (`>= 481px`): pill `.proposal-bar-build-badge` dentro de `#btn-back-menu`.
- Mobile (`<= 480px`): micro-indicador circular `.proposal-bar-build-dot` (`6×6px`, `#60A5FA`) no botão ícone.

### 2.5 Novos Badges e Alertas no Corpo da Proposta
- **Badge `"Em desenvolvimento"` (`.feature-in-dev-badge`, `.prop-badge.in-development`):**
  - Sinaliza fases/itens ainda em andamento (ex.: referenciados na `PROP-2026-012`).
  - Ícone `zap` (`12px`, `#D97706`), fundo `#FEF3C7`, texto `#92400E`, borda `1px solid #F59E0B`, `border-radius: 6px`, `font-size: 11px`, `font-weight: 700`, `text-transform: uppercase`, `padding: 3px 8px`.
- **Alerta de Quebra de Regra (`ruleBreakNotice`, `role="alert"`, `.rule-break-alert`):**
  - Destaca formalmente alterações que quebram premissas/regras base do projeto (variantes padrão, `--compact` e `--summary`).
  - Fundo `linear-gradient(135deg, #fffbeb 0%, #fef2f2 100%)`, borda `1px solid #f59e0b`, borda esquerda `4px solid #dc2626`, `border-radius: 8px`, texto `#7f1d1d`, `padding: 12px 14px`.
  - Em `@media print`: fundo sólido `#fef2f2 !important`, `break-inside: avoid`, `print-color-adjust: exact`.
- **Badge `"Software Architect House"` (`.brand-maxcode-badge`):**
  - Posicionado na assinatura da marca MaxCode42 no cabeçalho da proposta.
  - Fundo `#EBF1FF`, texto `#1F4FD8`, `font-size: 11px`, `font-weight: 700`, `padding: 3px 8px`, `border-radius: 4px`, com `print-color-adjust: exact`.

---

## 3. Artefatos Entregues

| Arquivo | Conteúdo |
|---|---|
| `README.md` | Especificação consolidada do header em 2 linhas (`<= 1120px`), isolamento por `PROP-YYYY-NNN`, sincronização de versão/PDF, badges e alertas. |
| `tokens.json` | Tokens numéricos exatos (`--prop-bar-h: 64px / 98px / 94px`, breakpoints `1120px` / `860px` / `480px`, isolamento `PROP-2026-011` / `PROP-2026-012`, dropdown, `ruleBreakNotice`, `"Em desenvolvimento"` e `"Software Architect House"`). |
| `wireframes.md` | Wireframes Desktop Largo (`> 1120px`), Desktop Médio/Tablet (`481px–1120px`), Mobile (`360x740`), matriz de isolamento por `PROP-YYYY-NNN` e anatomia dos badges/alertas. |
| `preview.html` | Preview interativo autocontido simulando Desktop Largo, Tablet (`820px`), Mobile (`360x740`), troca entre `PROP-2026-011` (`v1.2`) e `PROP-2026-012` (`v2.0` / `v1.0`), sincronização de versão/título e visualização dos badges `"Em desenvolvimento"`, `"Software Architect House"` e alerta `ruleBreakNotice`. |
