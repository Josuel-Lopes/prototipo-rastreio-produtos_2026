# Especificação Visual — Fase 11 (`PROP-2026-012`) — Versão `v2.0.0`
## Fluxo Completo (Cadastro Somente Leitura + Modal QRCode `<select>` acima de `SPOOL:` + `SpoolCard v2.0` com Triângulo)

> **Regra de negócio alterada (Fase 11):**
> *Obs.: Altera e quebra a regra base definida no início do projeto de só permitir cadastro com dados completos e apenas para `CA - Caldeiraria`.*

---

## 1. Objetivo e Fluxo Integrado da `v2.0.0`

A versão `v2.0.0` consolida o fluxo final de **Cadastro** + **Modal "Ler QRCode"** e refina os **Cards de Spool** (`src/web/components/spool-card.js`) para reduzir ruído visual:

1. **Tela Cadastro (`src/web/views/cadastro-view.js`):** `<select>` removido da tela principal; exibe campo somente leitura estilizado **`Processo : CA - Caldeiraria`** (com separador `" - "` em todas as opções: `CA - Caldeiraria`, `RV - Revestimento`, `PI - Pintura`) e tabela `COMPONENTES` marcada com badge `OPCIONAL`.
2. **Modal "Ler QRCode" (`src/web/components/modal-qrcode.js`, `mode: 'cadastro'`):** faixa estática superior removida; `<select>` interativo de Processo (`#qrcode-cadastro-processo-select`) posicionado dentro do card branco inferior **acima de `SPOOL:`**, sincronizando em tempo real com a tela Cadastro via `onProcessoChange`.
3. **`SpoolCard v2.0` (`src/web/components/spool-card.js`):** mantém os cards **com componentes** 100% limpos e fiéis ao layout original do sistema, destacando **exclusivamente** a exceção operacional — spools cadastrados **sem componentes** — com um ícone discreto de **Triângulo de Alerta** (`alert-triangle`) na linha do **Código**, alinhado à direita logo abaixo do badge de **STATUS**, com `title="Cadastro sem componentes"`.

---

## 2. Diferença Objetiva: `v1.0.0` vs. `v2.0.0`

| Aspecto | `v1.0.0` (`docs/designer/cadastro_select_processo_sem_componente/`) | `v2.0.0` (atual) |
|---|---|---|
| Tela Cadastro + Modal QRCode | Processo somente leitura no Cadastro (`CA - Caldeiraria`, `RV - Revestimento`, `PI - Pintura`) + `<select>` na Modal QRCode acima de `SPOOL:` | **Idêntico** (fluxo unificado com separador `" - "`) |
| Badge de processo (`CA` / `RV` / `PI`) no topo do card | Exibido ao lado do sequencial | **Removido** (não exibir badge extra no card) |
| Indicador em card **com componentes** | Ícone verde `package-check` no topo | **Removido** — card mantido limpo/original |
| Indicador em card **sem componentes** | Ícone âmbar `package-x` no topo esquerdo | **Ícone Triângulo (`alert-triangle`)** âmbar (`#f59e0b` / `#b45309`) |
| Posição do indicador no card | Linha do topo (`.spool-item-top-left`) | **Mesma linha do Código (`.spool-item-code-row`), alinhado à direita debaixo do STATUS** |
| Texto de hover / acessibilidade | `"Cadastrado sem componentes"` | `title="Cadastro sem componentes"` e `aria-label="Cadastro sem componentes"` |

---

## 3. Anatomia da Linha do Código (`.spool-item-code-row`)

### 3.1. Card com Componentes (inalterado)
- **Topo (`.spool-item-top`):** `[0001]` à esquerda e `( STATUS )` à direita — sem badges adicionais.
- **Linha do Código (`.spool-item-code-row`):** exibe apenas `Código: SP-0414-00001-001` à esquerda, idêntico ao padrão original.

### 3.2. Card sem Componentes (`semComponentes === true` ou `componentes.length === 0`)
- **Topo (`.spool-item-top`):** `[0002]` à esquerda e `( STATUS )` à direita — sem badges adicionais.
- **Linha do Código (`.spool-item-code-row`):**
  - Layout flex horizontal (`display: flex; align-items: center; justify-content: space-between; gap: 8px;`).
  - **Esquerda (`.spool-item-code-main`):** `Código:` (`#000000`, `13px`, `font-weight: 700`) + valor do código (`#000000`, `13px`, `font-weight: 600`), com `min-width: 0; flex: 1;` para evitar colisão em viewports estreitos.
  - **Direita (`.spool-badge-no-components`):** container compacto `22×22px` (`border-radius: 6px`), alinhado à borda direita da linha, posicionado diretamente **debaixo do badge de STATUS** do processo:
    - Fundo: `#fef3c7` (hover/foco: `#fde68a`)
    - Borda: `1px solid #f59e0b`
    - Cor do traço do ícone: `#b45309`
    - Anel de foco: `0 0 0 2px rgba(245, 158, 11, 0.35)`
    - Ícone: Lucide `alert-triangle` (`14×14px`, `stroke-width: 2.1`, `fill: none`, `stroke-linecap: round`, `stroke-linejoin: round`).

### 3.3. Orçamento Horizontal em Mobile (`360×740`)
- Largura útil interna do card: `~306px`.
- `Código: SP-0414-00001-002` ocupa `~184px`.
- Gap mínimo (`8px`) + ícone Triângulo (`22px`) = `30px`.
- Folga horizontal restante: `~92px` — garante linha única sem quebra ou sobreposição em `360px`.

---

## 4. Interação e Acessibilidade (WCAG 2.1 AA)

| Requisito | Especificação |
|---|---|
| Hover nativo | Atributo `title="Cadastro sem componentes"` obrigatório no elemento `.spool-badge-no-components`. |
| Leitor de tela | `role="img"`, `tabindex="0"` e `aria-label="Cadastro sem componentes"`. |
| Tooltip visual opcional | Exibido em `:hover`, `:focus-visible` e estado ativo por toque (`.is-tooltip-open`), ancorado à direita (`right: 0; bottom: calc(100% + 6px);`) para não extrapolar a largura do card em mobile `360×740`. |
| Isolamento de clique/toque | Interceptar clique/toque e teclas `Enter`/`Space` no ícone com `event.stopPropagation()` para não disparar acidentalmente a ação de abertura do card pai (`role="button"`). |
| Contraste | Traço `#b45309` sobre fundo `#fef3c7` = **`5.1:1`** (supera `3:1` WCAG 2.1 AA 1.4.11 para componentes não textuais e `4.5:1` para texto). |

---

## 5. Referência SVG do Ícone (`alert-triangle`)

Caso `alert-triangle` ainda não esteja registrado em `src/web/components/icons.js`, utilizar o path oficial do Lucide (`viewBox="0 0 24 24"`):

```html
<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
  <path d="M12 9v4"/>
  <path d="M12 17h.01"/>
</svg>
```

---

## 6. Arquivos desta Entrega (`v2.0.0`)

- `README.md` — especificação visual completa da `v2.0.0` (Cadastro somente leitura, Modal QRCode com `<select>` acima de `SPOOL:`, `SpoolCard v2.0` com Triângulo e comparativo v1 → v2).
- `tokens.json` — tokens numéricos e cromáticos da versão `2.0.0` (incluindo opções com separador `" - "`, fluxo Cadastro + Modal QRCode e `SpoolCard v2.0`).
- `wireframes.md` — wireframes ASCII da Tela Cadastro, Modal QRCode (`<select>` acima de `SPOOL:`) e comparativo de Cards `v2.0` mobile (`360×740`) e desktop.
- `preview.html` — preview HTML interativo (Desktop / Mobile `360×740`) com fluxo Cadastro + Modal QRCode e Cards `v2.0` com hover `title="Cadastro sem componentes"`.
- `diagrama-fase11-modulos-v2.svg` — diagrama de arquitetura e fluxo de módulos da `v2.0` (Cadastro + Modal QRCode + Persistência + `SpoolCard v2.0` com Triângulo).
