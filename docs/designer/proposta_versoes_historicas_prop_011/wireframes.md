# Wireframes — Versões Históricas Regressivas `PROP-2026-011` (`v1.2`, `v1.1`, `v1.0`, `v0.9`)

Referência de tokens numéricos: `tokens.json` · Especificação completa: `README.md`.

---

## 1. Topbar (`.proposal-action-bar`) — Desktop Largo (`> 1120px`, `64px`)

### 1.1 Estado `v1.2` (Aprovada — com `.view-switch`, 100% intacta)
```text
+----------------------------------------------------------------------------------------------------------+
| [Logo] | [Proposta Comercial PROP-2026-011 · Alvenius] [● v1.2 ▾]  [Resumido|Detalhado] [Demo v0.6.0] [↗] [⎋] |
+----------------------------------------------------------------------------------------------------------+
                                                          |
                                           +--------------+---------------+
                                           | ● v1.2                Atual  |  <-- ativa (disabled)
                                           |   v1.1                       |
                                           |   v1.0                       |
                                           |   v0.9                       |
                                           +------------------------------+
```

### 1.2 Estado `v1.1` / `v1.0` / `v0.9` (Histórica — `.view-switch` omitido, Detalhado direto)
```text
+----------------------------------------------------------------------------------------------------------+
| [Logo] | [Proposta Comercial PROP-2026-011 · Alvenius] [● v1.1 ▾]                   [Demo v0.5.3] [↗] [⎋] |
+----------------------------------------------------------------------------------------------------------+
```
> **Nota:** Nenhuma alteração estrutural em `.proposal-action-bar`; `.proposal-bar-right` mantém alinhamento natural à direita sem espaço vazio.

---

## 2. Topbar Responsiva — Mobile (`360x740`, `<= 480px`, `94px` em 2 linhas)

```text
+------------------------------------------+
| [Logo 32]            [Demo●] [↗] [⎋]     |  <-- Linha 1 (sem .view-switch em v1.1/1.0/0.9)
|------------------------------------------|
| [Proposta PROP-2026-011 · Alv…] [●v1.1▾] |  <-- Linha 2 (dropdown ancorado right: 0)
+------------------------------------------+
                              +------------+
                              |   v1.2 At. |
                              | ● v1.1     |
                              |   v1.0     |
                              |   v0.9     |
                              +------------+
```
> Em `v1.2`, a Linha 1 mantém o switch `[Res|Det]` exatamente como na `main`. Overflow horizontal = `0px`.

---

## 3. Banner de Contexto de Versão Histórica (`.proposal-version-context-banner`)

> **Ausente do DOM em `v1.2`.** Renderizado abaixo de `.proposal-header` (`.proposal-meta-grid`) apenas em `v1.1`, `v1.0` e `v0.9`.

### 3.1 Desktop (`1280px`) — Exemplo `v1.1` (Testes por fase)
```text
+--------------------------------------------------------------------------------------------------+
| [Hero: Proposta Comercial PROP-2026-011]                                                         |
| [Meta 1: Cliente] [Meta 2: Identificador: PROP-2026-011 · v1.1] [Meta 3: Data] [Meta 4: Validade]|
+--------------------------------------------------------------------------------------------------+
  ||=============================================================================================+
  || (clock)  [ Versão histórica · v1.1 ]  [ Testes por fase — 32h (R$ 2.880,00) ]               |
  ||          Cenário ampliado em 15 fases (357h · R$ 32.130,00). Testes, ajustes e deploy       |
  ||          calculados por fase alternada (Fases 8, 10, 12 e 14).                              |
  ||=============================================================================================+
  (border-left: 4px solid #475569 · bg: #F8FAFC · border: 1px solid #CBD5E1)

  (1) SUMÁRIO EXECUTIVO ...
```

### 3.2 Desktop (`1280px`) — Exemplo `v1.0` (Testes consolidados 19h)
```text
  ||=============================================================================================+
  || (clock)  [ Versão histórica · v1.0 ]  [ Testes consolidados na Fase 11 — 19h (R$ 1.710,00) ]|
  ||          Cenário consolidado em 12 fases (121h · R$ 10.890,00). Testes integrados           |
  ||          consolidados na Fase 11 (19h).                                                     |
  ||=============================================================================================+
```

### 3.3 Mobile (`360x740`)
```text
||========================================+
|| (clock) [ Versão histórica · v0.9 ]    |
||         [ Testes por fase — 32h ]      |
||         Cenário inicial em 15 fases    |
||         (134h · R$ 12.060,00). Testes, |
||         ajustes e deploy nas fases     |
||         alternadas (8, 10, 12 e 14).   |
||========================================+
```

---

## 4. Distinção Visual das Fases de Testes Alternadas (`v1.1` e `v0.9` apenas)

### 4.1 Tabela de Investimento (`.proposal-table`)
```text
+-------+---------------------------------------------------------------+-------+------------+
| Fase  | Entrega / Módulo                                              | Horas |      Valor |
+=======+===============================================================+=======+============+
| F7    | Módulo Caldeiraria & Rastreio                                 |   ... |        ... |
|--------------------------------------------------------------------------------------------|
|▌F8    | Testes, Ajustes e Deploy — Bloco 1  [TESTES / AJUSTES / DEPLOY]|   8h  |  R$ 720,00 | <-- tr.is-test-phase
|--------------------------------------------------------------------------------------------|
| F9    | Transferência de Spools                                       |   ... |        ... |
|--------------------------------------------------------------------------------------------|
|▌F10   | Testes, Ajustes e Deploy — Bloco 2  [TESTES / AJUSTES / DEPLOY]|   8h  |  R$ 720,00 | <-- tr.is-test-phase
|--------------------------------------------------------------------------------------------|
| F11   | Módulo Revestimento & Pintura                                 |   ... |        ... |
|--------------------------------------------------------------------------------------------|
|▌F12   | Testes, Ajustes e Deploy — Bloco 3  [TESTES / AJUSTES / DEPLOY]|   8h  |  R$ 720,00 | <-- tr.is-test-phase
|--------------------------------------------------------------------------------------------|
| F13   | Relatórios & Fechamento                                       |   ... |        ... |
|--------------------------------------------------------------------------------------------|
|▌F14   | Testes, Ajustes e Deploy — Bloco 4  [TESTES / AJUSTES / DEPLOY]|   8h  |  R$ 720,00 | <-- tr.is-test-phase
|--------------------------------------------------------------------------------------------|
| F15   | Entrega Final & Go-Live                                       |   ... |        ... |
+=======+===============================================================+=======+============+
| TOTAL | 15 Fases (incl. 32h de testes por fase)                       | 357h* | R$ 32.130* |
+-------+---------------------------------------------------------------+-------+------------+
  ▌ = inset 3px 0 0 #6366F1 · bg linha: #F8FAFF · badge: bg #EEF2FF, border #C7D2FE, text #3730A3
  * Em v0.9: 134h / R$ 12.060,00 (com os mesmos 32h / R$ 2.880,00 nas Fases 8, 10, 12, 14).
```

### 4.2 Grid de Sprints (`.sprints-grid`)
```text
+-----------------------+  +=======================+  +=======================+  +=======================+
|      SPRINT 1         |  |      SPRINT 2         |  |      SPRINT 3         |  |      SPRINT 4         |
|    Fases 1 a 7        |  |    Fases 8 a 10       |  |   Fases 11 a 12       |  |   Fases 13 a 15       |
|       X dias          |  |       Y dias          |  |       Z dias          |  |       W dias          |
|                       |  | [TESTES/AJUSTES/DEPLOY]|  | [TESTES/AJUSTES/DEPLOY]|  | [TESTES/AJUSTES/DEPLOY]|
+-----------------------+  +-----------------------+  +-----------------------+  +-----------------------+
                             ^ border-top: 3px solid #6366F1 (.sprint-card.has-test-phase)
```
> Em `v1.2` e `v1.0`, nenhum card ou linha recebe `.is-test-phase`, `.has-test-phase` ou `.phase-test-badge`.

---

## 5. Layout de Impressão / PDF (`@media print` — A4 Portrait)

```text
+----------------------------------------------------------------------+
|          Proposta Comercial PROP-2026-011 · v1.1 — Alvenius          | <-- @page @top-center
|----------------------------------------------------------------------|
|  [Alvenius]                  x                  [MAXCODE42]          |
|  [Hero Title Box]                                                    |
|  [Cliente] [PROP-2026-011 · v1.1] [Data] [Validade]                  |
|                                                                      |
|  || [Versão histórica · v1.1] [Testes por fase — 32h (R$ 2.880,00)]  | <-- break-inside: avoid
|  || Cenário ampliado em 15 fases (357h · R$ 32.130,00)...            |     (oculto em v1.2)
|                                                                      |
|  [1] SUMÁRIO EXECUTIVO ...                                           |
|  ...                                                                 |
|  [Tabela de Investimento — Fases 8, 10, 12, 14 com badge índigo]     | <-- print-color-adjust: exact
|  [TOTAL: 357h · R$ 32.130,00]                                        |
|                                                                      |
|                  (marca d'água diagonal sincronizada)                |
|----------------------------------------------------------------------|
|  PROP-2026-011 · v1.1 · MAXCODE42 -> Alvenius            Pág. X / Y  | <-- .demo-print-footer
+----------------------------------------------------------------------+
  document.title = "Proposta-Comercial_PROP-2026-011_v1.1_Alvenius"
  Ocultos (.no-print): .proposal-action-bar, .proposal-version-dropdown, .btn-save-pdf--fab, .demo-ribbon, .demo-seal
```

---

## 6. Demo App — Badge de Vínculo de Versão (`?route=app-demo&versao=1.1|1.0|0.9`)

> Layout aprovado pré-Fase-11 preservado (`height: 145px` no header, `.header-center-pill` inalterada, ribbon `28px` / `24px`).

### 6.1 Header do Demo App (`.app-header-container`, `145px`)
```text
+------------------------------------------------------------------------------------+
|  [Logo Alvenius]                                                       [Sair / ☰]  |
|  v3.0.0 [DEMO] [PROP v1.1 · 0.5.3]                                                 | <-- .demo-proposal-version-badge
|                                                                                    |
+------------------------------+-----------------------+-----------------------------+
                               |   RASTREIO DE SPOOL   |  <-- .header-center-pill (inalterada)
                               +-----------------------+
```
> Em `v1.2` / acesso padrão sem `versao=1.1|1.0|0.9`, renderiza apenas `v3.0.0 [DEMO]` (100% intacto).

### 6.2 Ribbon Inferior do Demo App (`.demo-ribbon`, `28px` desktop)
```text
+------------------------------------------------------------------------------------+
| ● Ambiente de demonstração · MAXCODE42 → Alvenius · Dados fictícios · Proposta v1.1 (App 0.5.3) |
+------------------------------------------------------------------------------------+
                                                                        ^ .demo-ribbon__version-link (#93C5FD, >= 768px)
```
