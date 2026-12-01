# Layout PDF da proposta — rodapé por página

**v4** — Header do PDF = action bar da page (logo MAXCODE42 · divisória · tag "Proposta Comercial {ID} · Alvenius") em TODAS as páginas, sem "Acessar demo app", toggle Detalhado/Resumido e "Salvar PDF". Ver §6. `@page` margin-top **18→28mm**. Rodapé, linha, margens laterais/inferior, quebras, capa fluindo e cards 4 col: inalterados.

Bug: rodapé `position:fixed` vai ao topo da página seguinte e sobrepõe o título. Solução: rodapé nativo via `@page` margin boxes.

**v3** — PDF espelha a page atual (topo: Nota de Escopo, logos "em parceria com", hero, botão de investimento, 4 cards meta). Ver §3.0 (inventário), §3.0b (divergências) e §3.1 (adaptação A4). Rodapé/margens inalterados.

**v2** — escopo: `src/web/styles/proposta.css` (§12 `@media print`), `demo-environment.css`, `renderPrintFooterStyle()` em `proposta-view.js`. Preview: `mockup.html` (Ctrl+P valida `@page`). Valores espelham `tokens.json`.

## 1. Geometria (A4 210×297mm)

| Token | Valor | Obs. |
|---|---|---|
| `@page` margin | **18mm 10mm 22mm 10mm** (antes 10/16) | área útil **190×257mm** |
| Topo | 18mm | cabeçalho nativo do Chrome ocupa ~0–8mm; conteúdo fica ≥10mm abaixo (nos prints, com 10mm, colava) |
| Base | 22mm | 7mm de respiro + linha + texto |
| Linha do rodapé | 7mm abaixo da área útil | via `background` do margin box (não `border-top`, que colaria no conteúdo) |
| Texto | 7.5pt/1.2, `#5B6670`, `padding-top: 8.5mm` | |

```css
@page {
  size: A4 portrait; margin: 18mm 10mm 22mm 10mm;
  @bottom-left   { content:""; width:30mm;
    background: linear-gradient(#D5DAE0,#D5DAE0) 0 7mm/100% .2mm no-repeat; }
  @bottom-center { content:"…texto injetado…"; width:130mm; padding-top:8.5mm; vertical-align:top;
    font:400 7.5pt/1.2 sans-serif; color:#5B6670; white-space:nowrap;
    background: linear-gradient(#D5DAE0,#D5DAE0) 0 7mm/100% .2mm no-repeat; }
  @bottom-right  { content:"Página " counter(page) " de " counter(pages); width:30mm; text-align:right;
    padding-top:8.5mm; vertical-align:top; font:400 7.5pt/1.2 sans-serif; color:#5B6670;
    background: linear-gradient(#D5DAE0,#D5DAE0) 0 7mm/100% .2mm no-repeat; }
}
```
Texto central injetado em `<style data-print-footer>` (margin box não lê DOM; manter `renderPrintFooterStyle`). Usar valores literais (sem `var()` em `@page`).

### Sem gerar página extra
- Todo respiro vem de `@page margin`. Proibido padding/margin vertical em `html, body, .view-proposta-wrapper, .proposal-container, .proposal-sheet`; `body.is-demo{padding-bottom:0}`.
- `html, body, .proposal-sheet { height:auto !important; min-height:0 !important }`. Sem `vh` (zerar `min-height:100vh` da l.144 no print) nem `min-height>0` em blocos.
- Último elemento: `margin-bottom:0`, sem `break-after`. Só a capa tem `break-after: page` (capa ≤ 250mm).
- Espaço entre blocos por `margin-bottom` (Chrome trunca no início da página); nunca `padding-top` para afastar do topo.
- Marca d'água: `position:fixed`, fora do fluxo e de contêiner com `overflow/min-height`, sem `break-*`, sem `vh/vw` em altura.
- Ocultar com `display:none` (`.no-print`, ribbon, seal, action-bar, header); nunca `visibility:hidden`.

## 2. Regras de quebra

```css
@media print {
  .pdf-keep  { break-inside: avoid; page-break-inside: avoid; }  /* atômico */
  .pdf-group { break-inside: avoid; }                            /* título+conteúdo+legenda */
  .pdf-flow  { break-inside: auto; }                             /* longo; filhos .pdf-keep */
  h1,h2,h3,h4,.proposal-section-header,.feature-card-header,.visual-area-title,
  .feature-prints-header,.signatures-title,.sprints-group-header { break-after: avoid; }
  .proposal-section-header + *, h2 + *, h3 + * { break-before: avoid; }
  p, li { orphans: 3; widows: 3; }
  figure, img, svg { break-inside: avoid; }
}
```

**Atômicos** (`break-inside: avoid`): `.validation-legend`/`.calc-legend` (card Validado), `.out-of-scope-notice` (hoje sem regra → causa do print "Fora do escopo"), `li` de assumptions, `.warranty-card`, `.visual-annotations`, `.mockup-item`, `.print-item`, `.signature-card`, `.signatures-box`, `.sum-footer`, `.sum-person-card`, `.sum-payment-card`, `.metric-card`, `.proposal-goal-card`, `.sprint-card`, `.payment-card`, `.proposal-meta-card`, `.feature-total-box`, `tr`.

**Agrupamentos** (wrapper `.pdf-group`):
| Grupo | Composição | Máx. |
|---|---|---|
| Figura/diagrama | título "Representação visual & diagramas do módulo" + figure + figcaption + annotation (causa do print do diagrama) | ≤190mm; img `max-height:150mm; object-fit:contain`; print mobile `width:60mm` |
| Anotações | `.visual-annotations` atômico, `break-before:avoid` se figura+anotações ≤200mm | — |
| Aceite formal | `.signatures-box` inteiro | ≤165mm |
| Fora do escopo/Premissas | caixa `.pdf-flow`; divide só entre `li`; continuação com `box-decoration-break: clone`; ≥3 itens por trecho | — |
| Seção | header + primeiro filho | — |
| Validado | dentro do grupo que valida (não isolado) | — |

**Tamanho/subdivisão**: atômico ≤ **230mm** (Chrome ignora avoid maior que a página); alvo ≤120mm; gap tolerado no fim de página ≤ **90mm**. Blocos >120mm (grids de Premissas/Fora do escopo, feature-card) → `.pdf-flow` com filhos atômicos; grids sem `avoid` na grade (só nos itens). Feature-cards expandidos no print.

**Anti-página-vazia**: (1) só capa (e opcional `.pdf-page-before` no Aceite) forçam página; (2) sem `min-height`/`height` em vh/%; (3) nenhum atômico >90mm depois de bloco curto (causa da pág. 3: card "Validado" + bloco grande empurrado); (4) último bloco nunca sozinho: agrupar com o anterior; (5) remover `<p>`/`<br>` vazios (`:empty{display:none}`); (6) ordem final: Validado/Fora do escopo/Premissas → Aceite → marca.

## 3. Distribuição por saída

### 3.0 Inventário da page atual (fonte: `renderSheet`/`renderSummary`, dados `meta.title` etc.)

**Detalhada** (ordem do DOM; valores de `proposta-template.json`):
| # | Bloco | Rótulos/valores |
|---|---|---|
| 0a | Nota de Escopo (`.proposal-scope-notice`, ícone info) | "**Nota de Escopo:** Esta página interna é um utilitário de visualização e apoio comercial interno do sistema. Não faz parte do escopo técnico faturável nem dos entregáveis contratados do projeto Alvenius. Seu conteúdo é carregado da proposta oficial mantida pelo comercial." |
| 0b | Marcas | Alvenius (logo anéis + `client.name` + `client.about`) · divisor "EM PARCERIA COM" · MAXCODE42 (ícone + nome + badge "Software House" + `proponent.slogan`) |
| 0c | Hero (`.proposal-main-title-box`) | h1 = `meta.title` "Sistema de Rastreio de Produtos e Gestão de Spools"; subtítulo "Proposta Comercial de Engenharia de Software e Rastreabilidade Fabril"; botão pill "Detalhes do investimento **95 h · R$ 8.550,00**" |
| 0d | 4 cards meta | Identificador / Versão: `PROP-2026-011 · v1.2` (azul) · Data de Emissão / Início: `25/11/2026` + "Início do projeto: 01/12/2026" · Prazo de Validade: `30 dias corridos` + "até 25/12/2026" · Responsável Técnico: avatar 24px + "Josuel Lopes" |
| 1 | Sumário Executivo & Metas | contexto + goals (`outcomes`) |
| 2 | Apresentação MAXCODE42 & Engenharia | banner logo + slogan; 4 métricas (8+/50/26/100%); "Nossos 4 Pilares Fundamentais" (badges); "Arquitetura & Boas Práticas Adotadas" (tags ✔); lead-profile (avatar 64px, nome – cargo, bio) |
| 3 | Catálogo de Funcionalidades (Fases 7 a 11) | methodology-box; calc-legend ("Como calculamos horas e valor"); validation-legend "Validado"; estimation-method; toolbar expandir/recolher (só tela); grupo "Já entregue" (recolhido na tela); feature-cards (Fase, título, badges h/dias/R$, objetivo, nota, passos, cenário, planilha por área, disciplinas, total, prints, incluso, premissas); card Fase 11 "Entrega final" |
| 4 | Quadro Consolidado de Investimento & Cronograma | tabela (Fase/Etapa/Horas/Prazo/Valor + linha de grupo "já existente" + TOTAL); planilhas demais fases; Testes/ajustes/deploy; Ciclos de Entrega em Sprints (grupos "Já existente" / "Novas funcionalidades", sprint-cards com nota); Condições de Pagamento (cards 30/40/30) |
| 5 | Garantia, Suporte, Homologação & Novas Demandas | 2 warranty-cards; Premissas do Projeto; Fora do Escopo Contratado; out-of-scope-notice |
| 6 | Aceite Formal | 2 signature-cards + rodapé de marca (logo stacked, slogan, url · responsável) |

Só tela (ocultos no PDF): action bar, TOC/FABs, toolbar de expansão, toggles, botões de zoom/lightbox, `.sprint-note-toggle`.

**Resumida** (não tem Nota de Escopo, marcas, hero escuro nem 4 cards): `sum-hero` (kicker "Resumido · Proposta Comercial", h1 `meta.title`, linha cliente · id/versão · "Emitida em") → callout "Esta é a versão resumida…" (+botão só tela) → seções por `order`: 1 Proposta de valor · 2 O que será entregue (Fases 7–11, h + R$) · 3 Investimento total (valor/hora R$ 90,00; 95 h; R$ 8.550,00) · 4 Prazo (início → fim, dias úteis, timeline sprints, "Já entregues") · 5 Condições de pagamento · 6 Base já entregue (selo Fases 0–6: 0 h / R$ 0,00) · 7 Principais premissas · 8 Fora do escopo · 9 Garantia · 10 Próximos passos (+validade, contato) → `sum-footer` (logo, slogan, cards Desenvolvedor e Cliente).

### 3.0b Divergências page × PDF (prioridade p/ frontend)
| P | Item | Page | PDF hoje | Ação (src/web/**) |
|---|---|---|---|---|
| P0 | Grupo "Já entregue" (Fases 0–6) | Recolhido; mostra 1 linha "Fases… · R$ 0,00" | Toggle e `tr.row-group` ocultos; cards entregues **expandidos** (infla o PDF e perde o rótulo do grupo) | Ver pergunta Q4. Proposta: manter rótulo visível (`.delivered-group-toggle` como cabeçalho estático sem chevron) e imprimir cards entregues **compactos** (só header, sem corpo) |
| P0 | Cabeçalho (capa) | Notas/marcas/hero/4 cards | CSS já espelha (§12 "Capa fiel à tela"); **validar** render headless: gradiente do hero, logos, avatar | Garantir `print-color-adjust:exact` também em `.proposal-header-brands img`, aguardar imagens (avatar GitHub é remoto; se falhar mostrar `.dev-avatar-fallback` "JL") antes do `window.print`/headless |
| P0 | Capa vs. 2ª página | — | `.proposal-header{break-after:page}` deixa ~60% da pág. 1 vazia | Q1 (fluir Sumário na pág. 1 ou manter) |
| P1 | Botão "Detalhes do investimento" | Pill branca, azul | Regra l.~3800 oculta `.btn-see-investment`; bloco final reexibe (depende da ordem) | Remover o `display:none` antigo; no PDF render como pill não clicável (`pointer-events:none; text-decoration:none`) |
| P1 | Meta cards | 4 colunas (≥1080) | 2×2 | Mantido 2×2 (190mm não comporta 4 col com `PROP-2026-011 · v1.2`); Q2 |
| P1 | Rodapé `@page` | — | boxes 30/130/30mm (código) × spec antiga 20/130/40 | Spec alinhada ao código (30/130/30, soma 190mm); nada a mudar |
| P1 | Notas de sprint | Popover por ícone | Estática com borda tracejada | OK (documentado) |
| P2 | Tipografia hero | h1 24px, sub 14px | h1 16pt, sub 9.5pt | OK (tokens abaixo); garantir que `h1{font-size:16pt!important}` não zere o contraste (cor `#FFF`) |
| P2 | Marca d'água | — | `id · Versão` + logo, fixa, centro | Só PDF; sem "Ambiente de demonstração". Manter fora do fluxo |
| P2 | Resumida: hero | sem gradiente | idem | OK: sem capa, sem Nota de Escopo (não existe na page) |
| — | Só no PDF (não na page) | | Rodapé nativo `Proposta comercial {ID} · v{versão} · MAXCODE42 → Alvenius` + "Página X de Y"; cards expandidos; Premissas/Fora do escopo 1 col; 2 col em `.sum-deliverables` | Intencional |
| — | Na spec antiga mas removido da page | | Título fixo "Proposta Comercial / Gerenciamento de Spools por Projeto" e labels "Emissão/Validade/Responsável" no mockup | Substituídos pelos rótulos reais acima |

### 3.1 PDF DETALHADO (190mm úteis) — adaptação por seção
| # | Seção | Layout A4 | Quebra |
|---|---|---|---|
| 0a | Nota de Escopo | largura 190mm; fundo `#EFF8FF`, borda-esq 1mm `#1F4FD8`, raio 0 2mm 2mm 0, padding 2.5×3.5mm, texto 8.5pt/1.45 `#1E3A8A`, ícone 5mm; mb 4mm; `print-color-adjust:exact` | atômico |
| 0b | Marcas | flex row, gap 4mm: [Alvenius flex 1 · divisor "EM PARCERIA COM" 7pt/600 upper ls 1px `#8E98A4` · MAXCODE42 flex 1 alinhado à dir.]. Ícone 12mm (48px). Nome 13pt/800 navy (MAXCODE42 900, ls .5px) + badge "Software House" 6.5pt/700 `#1F4FD8` sobre `#EBF1FF`; descrição 8pt/1.35 `#5B6670`. Sem wrap do divisor. mb 6mm | atômico |
| 0c | Hero | `linear-gradient(135deg,#0B2545,#173B6C)`, `print-color-adjust:exact`, raio 2mm, padding 5×6mm; h1 16pt/800 branco; sub 9.5pt `#CFE2FE`; botão pill: fundo `#FFF`, borda 0.3mm `#1F4FD8`, raio 5mm, h 9mm, padding 2×4mm, rótulo 8.5pt/700 royal + valor 8.5pt/800 navy, mt 3.5mm; mb 6mm | atômico |
| 0d | 4 cards meta | grid 2×2 (95mm, gap 4mm); card `#F8FAFC`, borda 0.2mm `#E4E7EC`, raio 2mm, padding 3×3.5mm; label 7pt/600 upper ls .5px `#5B6670`; valor 9.5pt/700 navy (ID azul `#1F4FD8`); sub 8pt/500 `#5B6670`; avatar 6mm circular (foto ou iniciais "JL" sobre royal, `print-color-adjust:exact`) | cada card atômico; cabeçalho todo ≤120mm; `break-after:page` (ver Q1) |
| 1 | Sumário & metas | goals 3 col, métricas 4 col (gap 4mm) | cards atômicos |
| 2 | MaxCode42 | banner logo (placa navy exact) + slogan; metric 4 col; pilares/tags `.pillars-list>*` atômicos; lead-profile 1 col (avatar 16mm) | atômicos |
| 3 | Escopo/funcionalidades | methodology/calc-legend/validation/estimation atômicos; "Já entregue": cabeçalho estático + cards compactos (Q4); feature-card 190mm; incluso 2 col; mockups 2 col (93mm), diagrama 1 col; depois anotações | card `auto`, figura em grupo |
| 4 | Investimento | tabelas 100%, `thead` repete, `tr` atômico; sprint/payment 2 col; sprint-note estática | grade livre |
| 5 | Garantia/suporte | warranty 2 col | atômicos |
| 5b | Premissas, Fora do escopo | **1 col empilhado** | `.pdf-flow`, `li` atômico |
| 5c | Notice testes | largura total | atômico |
| 6 | Aceite formal | box 190mm, 2 signature-cards, marca abaixo | grupo atômico |

Resumida (§3.2): hero simples sem capa; grid 2 col só em deliverables/payment/person-cards; avatares 11mm (44px) exact.

### 3.2 PDF RESUMIDO (4–6 págs.)
hero (sem capa) → callout (sem botão `.no-print`) → `summaryView.sections` por `order`: valueProposition, deliverables (2 col), investment (2 col), schedule (1 col, item atômico), payment (2 col), reuse, assumptions/outOfScope (1 col), warranty, nextSteps → `sum-footer` (logo + 2 person-cards 2 col). Cada `.sum-section` = `.pdf-flow`. `sum-footer` atômico, nunca sozinho. Sem figuras/planilhas.

### 3.3 RESPONSIVO (tela)
| Bloco | Mobile ≤767 | Tablet 768–1079 | Desktop ≥1080 (≥1280 + TOC) |
|---|---|---|---|
| Padding | 16px | 24px | 32px |
| meta-grid | 1 | 2 | 4 |
| goal/metric | 1 | 2 | 3–4 |
| mockups | 1 | 2 | 2 (diagrama `1/-1`) |
| warranty/premissas/fora escopo | 1 | 2 | 2 |
| payment/sprint | 1 | 2 | 2–3 |
| signatures / person-cards | 1 | 2 | 2 |
| Tabelas | scroll-x, 1ª col sticky | scroll se >largura | 100% |
| Navegação | barra fixa + TOC drawer | TOC drawer | ≥1280 TOC lateral |
| Logo | stacked | horizontal | horizontal |
Container max 1080 (1200 ≥1280; 1440 ≥1536; resumido 960). Tela não aplica quebras; print reescreve grids próprios (sem vazar `@media screen`). Diferenças tela×PDF: Premissas/Fora do escopo 2 col→1 col; cards colapsados→expandidos.

## 4. Riscos
- Cabeçalho/rodapé nativo do Chrome não é desligável por CSS: usuário deve desmarcar "Cabeçalhos e rodapés".
- `background` em margin boxes: validar no Chrome ≥131; sem fallback de `position:fixed`.
- `loading="lazy"` em prints: forçar `eager` no `beforeprint`, senão paginação/"Y" erram.
- Avoid > página é ignorado (corte): respeitar 230mm.

## 6. Header do PDF (v4)

### 6.1 Fonte (page atual — somente leitura)
`renderShell()` em `proposta-view.js`: `<header class="proposal-action-bar no-print">` = `.proposal-bar-left` [`a.proposal-bar-logo` (img `assets/logo-maxcode42-horizontal.png` 134×38, mobile `icon-maxcode42.png`) · `span.proposal-bar-divider` · `span.proposal-bar-tag` (ícone lucide `file-text` 14px + texto `Proposta Comercial {meta.id} · Alvenius`, fallback `Proposta Comercial · Alvenius`)] + `.proposal-bar-right` [`a#btn-back-menu` "Acessar demo app" · `.view-switch` Detalhado/Resumido · `button#btn-save-pdf`].
CSS: `position:sticky; top:0; z-index:100; bg #0B2545 (--prop-navy); min-height 64px; padding 8px 24px; border-bottom 2px #1F4FD8; box-shadow`. Hoje oculto no print (`.no-print` + `.proposal-action-bar{display:none}` l.1742).

### 6.2 Manter / remover
| Manter | Remover |
|---|---|
| Fundo navy `#0B2545` + borda inferior `#1F4FD8` | `a#btn-back-menu` "Acessar demo app" |
| Logo horizontal MAXCODE42 (img, não link) | `.view-switch` Detalhado/Resumido |
| Divisória vertical | `button#btn-save-pdf` |
| Tag pill: ícone file-text + "Proposta Comercial {ID} · Alvenius" | `box-shadow`, `sticky`, hover/focus, `href`/`data-bar-home` (logo vira não-clicável), `.proposal-bar-right` inteiro |

### 6.3 Medidas (A4; escala 0.184 mm/px)
| Token | Valor |
|---|---|
| Posição | faixa **8–20mm** da folha (abaixo do cabeçalho nativo do Chrome 0–8mm), largura 190mm (x 10–200mm) |
| Altura | **12mm** (box-sizing border-box, inclui borda inferior 0.5mm `#1F4FD8`); **sem border-radius (cantos retos, 0)** |
| Padding / gap | 0 5mm · gap 3mm |
| Logo | altura 7mm, largura 24.7mm (`object-fit:contain`) |
| Divisória | 0.26mm × 4.5mm, `#4F6279` (= branco 28% s/ navy, sólido) |
| Tag | pill raio 5mm, bg `#283F5B` (= branco 12% s/ navy), padding 1mm 2.4mm, gap 1.2mm; texto 8pt/1 peso 600 ls .3px `#FFF`, nowrap + ellipsis; ícone 3.5mm stroke `#FFF` |
| Respiro header→conteúdo | 8mm (20→28mm) |
| `@page` margin | **28mm 10mm 22mm 10mm** → área útil **190×247mm** (antes 257) |
Cores sólidas (sem rgba/shadow) + `print-color-adjust: exact`.

### 6.4 Todas as páginas ou só a 1ª? → **todas** (recomendado)
- Espelha a page (barra sempre visível/sticky) e dá identidade/ID em cada folha impressa.
- Margem única (28mm) simplifica; header só na 1ª exigiria `@page :first` com margens distintas (capa flui, então a 1ª e demais teriam áreas úteis diferentes e mais risco de paginação).
- Custo: −10mm de área útil por página (257→247mm) → paginação mudará pouco (blocos atômicos ≤230mm seguem OK); revalidar nº de páginas.

### 6.5 Estratégia técnica (sem background de página, sem thead/tfoot)
**Recomendada: 1 elemento `position:fixed` print-only**, fora do fluxo → não altera paginação (ao contrário de thead/tfoot, que mudou 46→34) e repete em todas as páginas no Chrome.
```css
@media print {
  .print-page-header { display:flex; position:fixed; top:-20mm; left:0; right:0; /* -(28−8)mm */
    box-sizing:border-box; height:12mm; padding:0 5mm; gap:3mm; align-items:center;
    background:#0B2545; border-bottom:.5mm solid #1F4FD8; border-radius:0;
    color:#fff; -webkit-print-color-adjust:exact; print-color-adjust:exact; z-index:1; }
  @page { margin: 28mm 10mm 22mm 10mm; }   /* só muda o topo em renderPrintFooterStyle() */
}
@media screen { .print-page-header { display:none; } }
```
- Markup: novo `<div class="print-page-header" aria-hidden="true">` em `renderShell` (irmão da watermark, fora de qualquer ancestral com `transform/filter/contain`), reaproveitando logo+divisor+tag (extrair helper compartilhado com a action bar para não divergir). Texto da tag com `t(id)`.
- `top` negativo coloca o elemento na margem superior; o fixed é relativo à área de conteúdo da página.
- Background: usa `background-color` de **elemento** com `print-color-adjust:exact` (mesmo mecanismo do hero, que já imprime sem "Gráficos de plano de fundo"); não usa background de margin box.
- **Fallback** (se o Chrome recortar fixed fora da área): margin boxes `@top-left{content:url(assets/logo-maxcode42-horizontal.png)}` + `@top-center{content:"Proposta Comercial {ID} · Alvenius"}` com a barra navy feita por **borda** (`border-top:12mm solid #0B2545`, imprime sem backgrounds, mesmo truque da linha do rodapé). Perde ícone/pill; só usar se o fixed falhar.
- Rejeitados: thead/tfoot em wrapper (altera paginação, comprovado); imagem/SVG de background (depende de "Gráficos de plano de fundo").

### 6.6 Cabeçalho nativo do Chrome (data/título)
Não é desligável por CSS (exceto `@page{margin:0}`, inviável). Mitigação: o header fica em 8–20mm, abaixo da zona nativa (0–8mm), então nunca sobrepõe mesmo com "Cabeçalhos e rodapés" marcado; instruir o usuário a desmarcar. Rodapé não muda (linha 0.2mm `#D5DAE0`, 30/130/30mm, margin-top 7mm, texto + Página X de Y). Se o PDF vier de headless/Puppeteer: `displayHeaderFooter:false`.

### 6.7 Resumida
Mesmo header (mesma margem 28mm) — consistência; sem exceção.

### 6.8 Perguntas
H1. Logo: imagem horizontal real (24.7×7mm) — confirmar (mockup usa texto "MAXCODE42" como placeholder).
H2. Header em todas as páginas (recomendado) ou só na capa?
H3. Aceita −10mm de área útil (28mm topo) e eventual mudança no total de páginas?

## 5. Perguntas
Q1. Capa (≈110mm) deve forçar quebra (mantido) ou o Sumário Executivo flui na pág. 1?
Q2. Meta cards 2×2 no PDF (mantido) ou 4 colunas apertadas?
Q3. Botão "Detalhes do investimento" no PDF: pill estática (proposto) ou ocultar?
Q4. Fases 0–6 já entregues: só cabeçalho do grupo + cards compactos (proposto), só 1 linha-resumo, ou cards expandidos como hoje?
1. Aceite formal: forçar nova página ou fluir?
2. Premissas/Fora do escopo em 1 col no PDF (recomendado)?
3. Remover botão do callout no PDF resumido (manter texto)?
