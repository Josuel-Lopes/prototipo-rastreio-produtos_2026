# Wireframes de Layout e Comportamento Responsivo / Impressão A4

Especificação arquitetural e visual para a Proposta Comercial PROP-2026-011 (MAXCODE42 → Alvenius Tubos e Conexões).

---

## 1. Top Bar & Header Responsivo (.proposal-action-bar)

### 1.1 Desktop e Tablet Amplo (>= 768px) — Composição Ícone + Tipografia Estruturada
```
+--------------------------------------------------------------------------------------------------------------------+
| [Ícone 32px] MAXCODE42                 | [PROP-2026-011 · Alvenius Tubos]    [DEMO APP]   [Detalhado | Res.]   [📄]|
|              TECHNOLOGY & ARCHITECTURE |                                                                           |
+--------------------------------------------------------------------------------------------------------------------+
  * Composição HTML/CSS (não usa imagem horizontal fixa estática):
    - Ícone isolado: assets/icon-maxcode42.png (32px x 32px, border-radius: 6px).
    - Bloco de texto proporcional ao ícone (gap: 10px do ícone):
      - Linha 1 (.proposal-bar-logo-title): "MAXCODE42" (15px, font-weight: 800, letter-spacing: 0.5px, cor #FFFFFF).
      - Linha 2 (.proposal-bar-logo-tagline): "TECHNOLOGY & ARCHITECTURE" (8.5px, font-weight: 600, letter-spacing: 1.2px, uppercase, cor #94A3B8).
```

### 1.2 Mobile (<= 767px / Alvo 360x740) — Somente Ícone Isolado
```
+------------------------------------------------------------+
| [MC42 28x28px] [PROP..]          [🚀] [D | R] [📄 PDF]     |  <-- 56px altura compacta
+------------------------------------------------------------+
  * Ícone Mobile no Action Bar: 28px x 28px (quadrado 1:1, border-radius: 6px, touch target >= 44px).
  * Bloco de texto tipográfico oculto (display: none).
|                                                            |
|  [Alvenius Rings 40px]        em parceria com     [MC42 Ícone 40x40px]
|  Alvenius Tubos e Conexões                        MAXCODE42 (Software House)
|  --------------------------------------------------------- |
|  PROPOSTA COMERCIAL: GESTÃO INTEGRADA DE SPOOLS            |
|  Código: PROP-2026-011 | Emissão: 24/11/2026               |
|                                                            |
  * Apresentação Topo: Ícone 40px (mobile) / 48px (desktop).
```

### 1.3 Estrutura HTML e CSS Recomendada para o Header
```html
<a class="proposal-bar-logo" href="./" data-bar-home title="Acessar demo app" aria-label="MAXCODE42 - Acessar demo app">
  <img src="assets/icon-maxcode42.png" alt="MAXCODE42" class="proposal-bar-logo-icon" width="32" height="32" decoding="async">
  <span class="proposal-bar-logo-brand">
    <span class="proposal-bar-logo-title">MAXCODE42</span>
    <span class="proposal-bar-logo-tagline">TECHNOLOGY & ARCHITECTURE</span>
  </span>
</a>
```
```css
/* Barra Superior - Desktop / Tablet */
.proposal-bar-logo {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  min-height: 44px;
}
.proposal-bar-logo-icon {
  width: 32px;
  height: 32px;
  border-radius: 6px;
  object-fit: cover;
  flex-shrink: 0;
}
.proposal-bar-logo-brand {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 1px;
  line-height: 1;
}
.proposal-bar-logo-title {
  font-size: 15px;
  font-weight: 800;
  letter-spacing: 0.5px;
  color: #FFFFFF;
}
.proposal-bar-logo-tagline {
  font-size: 8.5px;
  font-weight: 600;
  letter-spacing: 1.2px;
  text-transform: uppercase;
  color: #94A3B8;
}

/* Barra Superior - Mobile (<= 767px) */
@media screen and (max-width: 767px) {
  .proposal-bar-logo {
    gap: 0;
    min-width: 44px;
    justify-content: center;
  }
  .proposal-bar-logo-icon {
    width: 28px;
    height: 28px;
    border-radius: 6px;
  }
  .proposal-bar-logo-brand {
    display: none !important;
  }
}
```

---

## 2. Banner de Apresentação MaxCode (.maxcode-intro-banner)

### 2.1 Desktop (>= 768px) — Horizontal
```
+----------------------------------------------------------------------------------------------------+
| [MC42 Horizontal: Ícone 36px (43x152px)]  |  "Construindo seu software com transparência e         |
|                                           |   excelência técnica com engenharia Humano+IA."        |
+----------------------------------------------------------------------------------------------------+
  * Logo Horizontal: H_icon = 36px -> H_logo = round(36 / 0.846) = 43px; W_logo = round(43 * 3.524) = 152px.
```

### 2.2 Mobile (<= 767px) — Stacked Vertical com Placa Navy
```
+------------------------------------------------------------+
|         +----------------------------------------+         |
|         |        [ Ícone Âncora 32px ]           |         |
|         |              MAXCODE42                 |         |  <-- Placa Navy (#0B2545)
|         |        Engenharia Humano+IA            |         |      padding: 10px 14px
|         |       (Logo Stacked 88x128px)          |         |      border-radius: 8px
|         +----------------------------------------+         |
|                                                            |
|       "Construindo seu software com transparência          |
|       e excelência técnica com engenharia Humano+IA."      |
+------------------------------------------------------------+
  * Utiliza assets/logo-maxcode42-stacked.png envolto na placa navy (#0B2545, padding: 10px 14px, radius: 8px).
  * Dimensões exatas: H_icon = 32px -> H_logo = round(32 / 0.364) = 88px; W_logo = round(88 * 1.4545) = 128px.
  * Conteúdo alinhado e centralizado, com espaçamento vertical de 12px entre placa e slogan.
```

---

## 3. Entregáveis na Visão Resumida (.sum-deliverable)

### 3.1 Comportamento Mobile com `space-between` a 100% de Largura
```
[ ANTES - DESALINHADO OU AMONTOADO ]
+------------------------------------------------------------+
| [Fase 11]  Smoke test, ajustes finais e deploy...          |
| [ 5 h ] [ R$ 450,00 ]                   [ VAZIO DIREITO ]  |
+------------------------------------------------------------+

[ DEPOIS - JUSTIFY-CONTENT: SPACE-BETWEEN NAS EXTREMIDADES (100% LARGURA) ]
+------------------------------------------------------------+
| [Fase 11]  Smoke test, ajustes finais e deploy em          |
|            produção.                                       |
| ---------------------------------------------------------- |
| [ 5 h ]                                       [ R$ 450,00 ]|
+------------------------------------------------------------+
  * Largura total: width: 100%; box-sizing: border-box;.
  * Extremidade Esquerda: .prop-badge--hours ("5 h") com text-align: center / flex-start.
  * Extremidade Direita: .prop-badge--price ("R$ 450,00") com margin-left: auto / text-align: right.
  * Ambos os badges ancorados nas extremidades opostas do card sem vazio assimétrico.
```

---

## 4. Toggle de Fases Já Entregues (.delivered-group-toggle)

### 4.1 Anatomia e Prevenção de Sobreposição
```
[ ANTES - BUG DE SOBREPOSIÇÃO NO MOBILE ]
+------------------------------------------------------------+
| (✓) Já entregues (Fases 0 a 6)         [ R$ [Expandir v] ] | <-- .feature-toggle com position:absolute
+------------------------------------------------------------+     sobrepondo o badge R$ 0 !

[ DEPOIS - FLUXO FLEXÍVEL SEM POSITION ABSOLUTE ]
Desktop / Tablet (>= 768px):
+----------------------------------------------------------------------------------------------------+
| (✓) Já entregues (Fases 0 a 6)                           [ R$ 0 ]      [ Expandir v ] (pill static)|
+----------------------------------------------------------------------------------------------------+

Mobile Estreito (<= 767px / 360px):
+------------------------------------------------------------+
| (✓) Já entregues (Fases 0 a 6)                             |
|                               [ R$ 0 ]    [ Expandir v ]   | <-- linha de métrica e ação alinhada
+------------------------------------------------------------+     à direita sem NENHUMA sobreposição!
OU (quando comportar em 1 linha):
+------------------------------------------------------------+
| (✓) Já entregues (0-6)        [ R$ 0 ]    [ Expandir v ]   |
+------------------------------------------------------------+
  * Regra de Ouro: Proibido position: absolute em .delivered-group-pill e no badge de preço.
  * Estrutura Flex: .delivered-group-label (flex: 1 1 auto), .delivered-group-price (margin-left: auto),
    .delivered-group-pill (flex-shrink: 0, static). Gap mínimo: 8px.
```

---

## 5. Card de Investimento Total (.sum-invest) no Mobile

### 5.1 Comportamento Mobile com `space-between` (100% de Largura)
```
[ ANTES - VAZIO NO CANTO DIREITO ]
+------------------------------------------------------------+
| VALOR/HORA                                                 |
| R$ 90,00                                                   |
|                                                            |
| HORAS         VALOR TOTAL               [ VAZIO DIREITO ]  |
| 40 h          R$ 3.600,00                                  |
+------------------------------------------------------------+

[ DEPOIS - SPACE-BETWEEN 100% LARGURA ]
+------------------------------------------------------------+
| VALOR/HORA                                                 |
| R$ 90,00                                                   |
| ---------------------------------------------------------- |
| HORAS                                          VALOR TOTAL |
| 40 h                                           R$ 3.600,00 |
+------------------------------------------------------------+
  * .sum-invest-cols ocupa width: 100% com display: flex; justify-content: space-between;.
  * .sum-invest-col--hours alinhado na extremidade esquerda (ou centro).
  * .sum-invest-col--price alinhado na extremidade direita com text-align: right.
  * Zero área morta ou espaço vazio à direita.
```

---

## 6. Densidade de Cards de Funcionalidade & Tabelas

### 6.1 Card de Funcionalidade (Compacto e Equilibrado)
```
+----------------------------------------------------------------------------------------------------+
| Fase 7: Seleção e Contexto de Projetos            [FASE 7]  [ 40 h ]  [ 5 dias úteis ] [ R$ 3.600 ]|
+----------------------------------------------------------------------------------------------------+
| [Objetivo] Filtragem centralizada por projeto ativo nas etapas industriais.                       |
|                                                                                                    |
| PLANILHA POR ÁREA (BREAKDOWN):                                                                     |
| +------------------------------------------------------------------------------------------------+ |
| | DISCIPLINA  | TAREFA E REQUISITOS                 | HORAS  | BASE H | AJUSTE H | VALOR TOTAL  | |
| |-------------|-------------------------------------|-------:|-------:|---------:|-------------:| |
| | Backend     | Endpoints de contexto de projeto    |   12 h |   16 h |     -4 h | R$  1.080,00 | |
| | Frontend    | Seletor de projeto e sincronização  |   20 h |   24 h |     -4 h | R$  1.800,00 | |
| | Designer    | Wireframe e especificações visuais  |    4 h |    4 h |      0 h | R$    360,00 | |
| | Database    | Índices compostos por projeto_id    |    3 h |    3 h |      0 h | R$    270,00 | |
| | Testes      | Smoke test de integração            |    1 h |    1 h |      0 h | R$     90,00 | |
| +------------------------------------------------------------------------------------------------+ |
| | TOTAL DA FASE                                     |   40 h |        |          | R$  3.600,00 | |
| +------------------------------------------------------------------------------------------------+ |
+----------------------------------------------------------------------------------------------------+
```

### 6.2 Tabela Consolidada em Mobile (Stacked Cards com `tabular-nums`)
```
+------------------------------------------------------------+
| FASE: Fase 7                                               |
| Módulo: Seleção e Contexto de Projetos                     |
| Disciplinas: Backend, Frontend, Designer, DB, Testes       |
| Horas:                                                40 h |
| Prazo:                                        5 dias úteis |
| Total:                                        R$  3.600,00 |
+------------------------------------------------------------+
| TOTAL GERAL DO PROJETO                                     |
| Horas Totais:                                        248 h |
| Prazo Consolidado:                           31 dias úteis |
| Investimento Total:                          R$  22.320,00 |
+------------------------------------------------------------+
```

---

## 7. Modelo de Impressão A4 (Eliminação de Quebras Prematuras)

### 7.1 Comportamento INCORRETO (Anterior — Buracos Brancos Gigantes)
```
  [ FOLHA A4 - PÁGINA 1 ]                 [ FOLHA A4 - PÁGINA 2 ]
+-------------------------+             +-------------------------+
| Cabeçalho Executivo     |             | Card Fase 7 Completo    |
| Metas de Negócio        |             | (Empurrado para cá      |
| Apresentação MAXCODE42  |             |  por break-inside: avoid|
|                         |             |  no card mestre)        |
|                         |             |                         |
| [ !!! VAZIO GIGANTESCO! |             |                         |
|   Meia página em branco |             |                         |
|   desperdiçada !!! ]    |             |                         |
+-------------------------+             +-------------------------+
```

### 7.2 Comportamento CORRETO (Novo — Quebra Atômica Natural)
```
  [ FOLHA A4 - PÁGINA 1 ]                 [ FOLHA A4 - PÁGINA 2 ]
+-------------------------+             +-------------------------+
| Cabeçalho Executivo     |             | (Continuação do Card)   |
| Metas de Negócio        |             |   - Linhas DB e Testes  |
| Apresentação MAXCODE42  |             |   - [Totalizador Fase]  |
|                         |             |   - Prints Anotados     |
| Card Fase 7:            |             |                         |
| - Header do Card        |             | Card Fase 9:            |
| - Objetivo              |             | - Header do Card        |
| - Linhas Backend/Front  |             | - Tabela de Disciplinas |
+-------------------------+             +-------------------------+
```

---

## 8. Acoplamento Estrito: Bloco de Aceite & Rodapé Documental

### 8.1 Estrutura Indivisível no Print (Zero Footer Órfão)
```
+----------------------------------------------------------------------------------------------------+
|                           ACEITE FORMAL DA PROPOSTA COMERCIAL                                      |
|                                                                                                    |
|   +---------------------------------------+    +---------------------------------------+           |
|   | ALVENIUS TUBOS E CONEXÕES             |    | MAXCODE42                             |           |
|   | _____________________________________ |    | _____________________________________ |           |
|   | Nome / Cargo:                         |    | Nome / Cargo: Josuel Lopes (Lead Dev) |           |
|   | Data de Aceite: [    /    / 2026 ]    |    | Data de Emissão: 24/11/2026           |           |
|   | Assinatura:                           |    | Assinatura:                           |           |
|   +---------------------------------------+    +---------------------------------------+           |
|                                                                                                    |
|   ----------------------------------------------------------------------------------------------   |
|                                       [MAXCODE42 LOGO STACKED]                                     |
|                       Construindo seu software com transparência e excelência técnica             |
|                                 www.maxcode42.com.br · Josuel Lopes                                |
+----------------------------------------------------------------------------------------------------+
  ^^^ BLOCO ACOPLADO COM break-inside: avoid !important (NUNCA divide nem isola o rodapé) ^^^
```

### 8.2 Rodapé da Visão Resumida (.sum-footer) no Mobile

```
[ ANTES - LOGO DESALINHADO À ESQUERDA E ESPAÇO VAZIO EXCESSIVO ]
+------------------------------------------------------------+
| [MC42 Stacked 98px]  <- alinhado à esquerda!               |
| "Construindo seu software com..."                          |
|                                                            |
| [ VAZIO EXCESSIVO / GAP 20px+ ]                            |
|                                                            |
| +--------------------------------------------------------+ |
| | DESENVOLVEDOR                                          | |
| +--------------------------------------------------------+ |
+------------------------------------------------------------+

[ DEPOIS - LOGO CENTRALIZADO, SLOGAN CENTRALIZADO E CONTAINER COMPACTADO ]
+------------------------------------------------------------+
|               +----------------------------+               |
|               |  [Logo Stacked 88x128px]   |               |  <-- Centralizado (margin: 0 auto)
|               +----------------------------+               |
|                                                            |
|        Construindo seu software com transparência          |  <-- text-align: center elegante
|                   e excelência técnica                     |      (max-width: 340px, font 12px)
|                                                            |  <-- GAP REDUZIDO: 10px (zero ociosidade)
| +--------------------------------------------------------+ |
| | [Avatar] Josuel Lopes - DESENVOLVEDOR                  | |  <-- .sum-person-card
| +--------------------------------------------------------+ |
| | [Avatar] Alvenius Tubos - CLIENTE                      | |
| +--------------------------------------------------------+ |
+------------------------------------------------------------+
```

#### Especificação de CSS para `.sum-footer` no Mobile (<= 767px)
```css
@media screen and (max-width: 767px) {
  .sum-footer {
    padding: 12px 14px;
    gap: 10px;
    border-radius: 12px;
  }
  .sum-footer-brand {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    gap: 6px;
    width: 100%;
  }
  .sum-footer-logo-picture {
    display: flex;
    justify-content: center;
    width: 100%;
    margin: 0 auto;
  }
  .sum-footer-logo {
    display: block;
    height: 88px;
    width: 128px;
    margin: 0 auto;
    object-fit: contain;
  }
  .sum-footer-slogan {
    text-align: center;
    width: 100%;
    max-width: 340px;
    margin: 0 auto;
    font-size: 12px;
    line-height: 1.4;
    color: #B8C4DB;
  }
  .sum-footer-cards {
    grid-template-columns: 1fr;
    gap: 10px;
    width: 100%;
    margin-top: 0;
  }
}
```

---

## 9. Matriz de Dimensionamento de Logos e Ícones

### 9.1 Fórmulas Matemáticas de Ancoragem Estrita

O **ícone é a âncora visual fundamental** com tamanho padrão recomendado (`H_icon`: 28px, 32px, 36px, 40px, 48px). O logotipo NÃO pode ter altura arbitrária; sua altura deve ser calculada estritamente para que o ícone contido nele tenha o tamanho recomendado, e o texto siga proporcional ao ícone:

1. **Logo Horizontal (`assets/logo-maxcode42-horizontal.png`)**:
   - Dimensão original: 800 x 227 px (proporção 3.5242:1).
   - O ícone contido ocupa ~84.6% da altura total do asset.
   - **Fórmula de Altura**: `H_logo_horizontal = round(H_icon / 0.846)`
   - **Fórmula de Largura**: `W_logo_horizontal = round(H_logo_horizontal * (800 / 227))`

2. **Logo Stacked (`assets/logo-maxcode42-stacked.png`)**:
   - Dimensão original: 800 x 550 px (proporção 1.4545:1).
   - O ícone contido ocupa ~36.4% da altura total do asset.
   - **Fórmula de Altura**: `H_logo_stacked = round(H_icon / 0.364)`
   - **Fórmula de Largura**: `W_logo_stacked = round(H_logo_stacked * (800 / 550))`

3. **Ícone Isolado com Tipografia HTML (`.brand-maxcode-box`)**:
   - Asset do ícone: `assets/icon-maxcode42.png` (`H_icon x H_icon`).
   - Raio da borda: `round(H_icon * 0.17)`.
   - **Título Institucional** (`.brand-maxcode-name`): `round(H_icon * 0.42)`.
   - **Subtítulo / Slogan** (`.brand-maxcode-sub` / `.brand-maxcode-role`): `round(H_icon * 0.26)`.

### 9.2 Tabela de Consulta de Dimensões por Ícone Âncora

| `H_icon` Âncora | Logo Horizontal (`round(H_icon / 0.846)`) | Logo Stacked (`round(H_icon / 0.364)`) | Título HTML (`0.42 * H_icon`) | Subtítulo HTML (`0.26 * H_icon`) |
|---|---|---|---|---|
| **28px** | 33px x 116px | 77px x 112px | 12px | 7.5px |
| **32px** | 38px x 134px | 88px x 128px | 13.5px | 8.5px |
| **36px** | 43px x 152px | 99px x 144px | 15px | 9.5px |
| **40px** | 47px x 166px | 110px x 160px | 17px | 10.5px |
| **48px** | 57px x 201px | 132px x 192px | 20px | 12.5px |
| **20pt (Print)** | - | 55pt x 80pt | - | - |
| **24pt (Print)** | - | 66pt x 96pt | - | - |

### 9.3 Aplicação Contextual na Proposta

| Contexto de Aplicação | Dispositivo / Mídia | Tipo de Ativo | Ícone Âncora | Altura do Logo / Ícone | Largura Proporcional | Placa Navy |
|---|---|---|---|---|---|---|
| **Header / Action Bar** | Mobile (≤ 767px) | Ícone isolado (texto oculto) | **28px** | 28px | 28px | - |
| **Header / Action Bar** | Desktop (≥ 768px) | Ícone 32px + tipografia estruturada ("MAXCODE42" 15px / "TECHNOLOGY & ARCHITECTURE" 8.5px) | **32px** | 32px | 32px (ícone) + texto | - |
| **Banner Apresentação** | Mobile (≤ 767px) | Stacked | **32px** | **88px** | 128px | `#0B2545`, padding `10px 14px`, radius `8px` |
| **Banner Apresentação** | Desktop (≥ 768px) | Horizontal | **36px** | **43px** | 152px | Transparente |
| **Apresentação Topo** ("parceria") | Mobile (≤ 767px) | Ícone + texto HTML | **40px** | 40px | 40px | - |
| **Apresentação Topo** ("parceria") | Desktop (≥ 768px) | Ícone + texto HTML | **48px** | 48px | 48px | - |
| **Rodapé / Footer Resumido** | Mobile (≤ 767px) | Stacked (centralizado horizontalmente, gap 10px, slogan centralizado) | **32px** | **88px** | 128px | Integrado no card `#0B2545`, padding compacto `12px 14px` |
| **Rodapé / Footer Detalhado** | Mobile (≤ 767px) | Stacked | **32px** | **88px** | 128px | `#0B2545`, padding `10px 14px`, radius `8px` |
| **Rodapé / Footer** | Desktop (≥ 768px) | Stacked | **36px** | **99px** | 144px | `#0B2545`, padding `10px 14px`, radius `8px` |
| **Rodapé / Footer** | Impressão A4 (Print) | Stacked | **20pt** | **55pt** | 80pt | `#0B2545`, padding `6pt 10pt`, radius `6pt` |

---

## 10. Matriz de Alinhamentos de Células e Cabeçalhos

| Coluna / Célula | `th` (Cabeçalho) | `td` (Dado) | Tipografia |
|---|---|---|---|
| Fase / Código | `text-align: center` | `text-align: center` | `font-weight: 700` |
| Nome do Módulo | `text-align: left` | `text-align: left` | `font-weight: 600` |
| Disciplina Técnica | `text-align: left` | `text-align: left` | `font-weight: 700` |
| Horas / Horas Base | `text-align: right` | `text-align: right` | `font-variant-numeric: tabular-nums` |
| Ajuste de Horas | `text-align: right` | `text-align: right` | `font-variant-numeric: tabular-nums` |
| Prazo (Dias) | `text-align: right` | `text-align: right` | `font-variant-numeric: tabular-nums` |
| Investimento (R$) | `text-align: right` | `text-align: right` | `font-variant-numeric: tabular-nums; font-weight: 700` |
| Status / Validação | `text-align: center` | `text-align: center` | Badge centralizado |
