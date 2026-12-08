# Wireframes e Especificação Visual — Header 2 Linhas (`<= 1120px`), Seletor de Versões e Alertas

Baseado na anatomia final de `.proposal-action-bar` e dos componentes de proposta (`src/web/styles/proposta.css` e `src/web/proposta/proposta-view.js`).

---

## 1. Desktop Largo (`> 1120px`, referência `1280x800`) — 1 Linha (`--prop-bar-h: 64px`)

```text
+----------------------------------------------------------------------------------------------------------------------+
| .proposal-action-bar (height: 64px, bg: #0B2545, border-bottom: 2px solid #1F4FD8)                                   |
|                                                                                                                      |
|  .proposal-bar-brand   .proposal-bar-doc-inline                     .proposal-bar-right                              |
|  +-----------+   |   +-----------------------------+  +----------+  +-------------------+ +--------------------+ +---+ |
|  | MAXCODE42 |   |   | [doc] Proposta PROP-2026-012|  | ● v2.0 ▾ |  | [Resumido|Detalh] | | [>] DEMO APP v0.7  | |...| |
|  +-----------+   |   +-----------------------------+  +----------+  +-------------------+ +--------------------+ +---+ |
+------------------------------------------------------------|---------------------------------------------------------+
                                                             v  (PROP-2026-012: múltiplas versões)
                                                      +---------------------+
                                                      |  ● v2.0   Atual     |  <- ativa (disabled)
                                                      |    v1.0             |  <- clicável
                                                      +---------------------+
```

> **Isolamento estrito por `PROP-YYYY-NNN`:**
> - `PROP-2026-011` exibe exclusivamente `● v1.2` travado (`.is-single`, sem chevron, sem menu, `appBuild v0.6.0`).
> - `PROP-2026-012` exibe `● v2.0 ▾` com opções `v2.0` e `v1.0` (`appBuild v0.7.0`).

---

## 2. Responsivo em 2 Linhas (`<= 1120px` até Tablet `481px`, `--prop-bar-h: 98px`)

```text
+---------------------------------------------------------------------------------------------------+
| Linha 1 (.proposal-bar-brand [order:1] + .proposal-bar-right [order:2, margin-left: auto])        |
|  [ MAXCODE42 ]                                   [ Resumido | Detalhado ] [▶ Demo v0.7] [⤴] [↪]  |
+---------------------------------------------------------------------------------------------------+
| -------------------------------- border-top: rgba(255,255,255,0.12) ----------------------------- |
| Linha 2 (.proposal-bar-doc-inline [order:3, flex: 1 0 100%])                                      |
|  [doc] Proposta Comercial PROP-2026-012 · Alvenius      [ ● v2.0 ▾ ]                              |
+---------------------------------------------------------------------------------------------------+
```

- **Desktop compacto (`861px–1120px`):** botões da Linha 1 preservam rótulos (`--bar-btn-px: 10px`).
- **Tablet (`481px–860px`):** links da Linha 1 viram ícones (`--bar-btn-px: 0px`), `.view-switch-btn` mantém texto, Linha 2 preserva `"Proposta Comercial..."` sempre visível + dropdown inline.

---

## 3. Mobile (`<= 480px`, validado em `360x740`, `--prop-bar-h: 94px`)

```text
|<--------------------------------------- 360px --------------------------------------->|
+---------------------------------------------------------------------------------------+
| Linha 1 (--bar-btn-h: 36px, padding: 8px 10px)                                        |
|  [M42]                                       [📄|☰]  [▶·]  [⤴]  [↪]                  |
|  32px                                         72px   36px  36px  36px                 |
+---------------------------------------------------------------------------------------+
| Linha 2 (border-top: rgba(255,255,255,0.12), padding-top: 6px, gap: 6px)              |
|  [doc] Proposta Comercial PROP-2026-012…                         [ ● v2.0 ▾ ]         |
+-----------------------------------------------------------------------|---------------+
                                                                        v (right: 0)
                                                               +-------------------+
                                                               |  ● v2.0   Atual   |
                                                               |    v1.0           |
                                                               +-------------------+
```

---

## 4. Sincronização de Versão, Badges e Alerta `ruleBreakNotice` no Corpo da Proposta

```text
+---------------------------------------------------------------------------------------+
| [MAXCODE42]  [ Software Architect House ]        Identificador / Versão:              |
|                                                  PROP-2026-012 · v2.0  <-- sync!      |
+---------------------------------------------------------------------------------------+
| Fase 11 — Cadastro de Processo e Sem Componentes   [⚡ EM DESENVOLVIMENTO]            |
|                                                    (.feature-in-dev-badge)            |
| +===================================================================================+ |
| || [!] QUEBRA DE REGRA BASE (role="alert", .rule-break-alert)                       | |
| || Obs.: Altera e quebra a regra base definida no início do projeto de só permitir  | |
| || cadastro com dados completos e apenas para CA - Caldeiraria.                     | |
| +===================================================================================+ |
|                                                                                       |
| Rodapé A4 / PDF & document.title: "Proposta Comercial PROP-2026-012 (v2.0) — ..."     |
+---------------------------------------------------------------------------------------+
```
