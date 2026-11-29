# Especificação Técnica de Design: Ajuste Proposta PDF Responsivo

Documento oficial de diretrizes visuais, tokens e regras de impressão para a Proposta Comercial PROP-2026-011 (`spool-management-by-project`).

---

## 1. Diagnóstico e Objetivos

### 1.1 Problemas Diagnosticados
1. **Quebras Prematuras no PDF A4**: Regras genéricas de `break-inside: avoid !important` aplicadas em cartões inteiros de funcionalidades (`.proposal-feature-card`), planilhas (`.area-sheets-group`) e grids faziam com que blocos longos fossem transferidos subitamente para a página seguinte, gerando páginas anteriores com 40% a 60% de espaço em branco não utilizado.
2. **Rodapé Órfão (`.proposal-footer`)**: O rodapé da proposta, ao final do fluxo, corria o risco de cair sozinho em uma folha isolada no final do PDF quando o container anterior quebrava logo antes dele.
3. **Desalinhamento de Cabeçalhos e Colunas de Tabela**: Cabeçalhos `th` de colunas de valores monetários e horas frequentemente estavam alinhados à esquerda enquanto os dados numéricos (`td`) estavam à direita.
4. **Degradação Visual no Mobile Estreito (360px)**: A barra de ações superior e os badges métricos sofriam quebras bruscas de linha, sobrepondo ou espremendo botões e controles.
5. **Sobreposição do Botão Expandir no Badge de Preço (Print 1)**: Em `.delivered-group-toggle` ("Já entregues (Fases 0 a 6)"), o botão pill `.feature-toggle` herdava `position: absolute; right: 10px; top: 10px;` de regras mobile gerais de cards colapsáveis, sobrepondo fisicamente o badge de preço `R$ 0`.
6. **Vazio no Canto Direito do Card de Investimento (Print 2)**: Em `.sum-invest` ("3 INVESTIMENTO TOTAL"), no mobile, os blocos de horas e valor total ficavam amontoados à esquerda sem ocupar os 100% de largura disponível, deixando um espaço vazio assimétrico à direita.
7. **Badges Amontoados nos Entregáveis da Visão Resumida (`copilot-image-ff47cb.png`)**: No card de entregável resumido (`.sum-deliverable`), os badges de horas (`5 h`) e valor (`R$ 450,00`) não ocupavam as extremidades da largura total (100%), gerando desalinhamento visual e áreas vazias na linha de métricas.
8. **Banner de Apresentação MaxCode Desproporcional no Mobile (Prints 3 e 4)**: O logotipo horizontal sofria compressão excessiva em telas mobile pequenas, dificultando a leitura do slogan institucional e perdendo o destaque da placa navy institucional.
9. **Disparidade Dimensional de Ícones e Logos**: Ausência de regra de ancoragem rígida pelo tamanho físico recomendado do ícone (`H_icon`), gerando alturas arbitrárias e desproporção entre texto e símbolo da MAXCODE42.

### 1.2 Metas de Solução
- Otimizar a densidade visual e espaçamentos verticais de cards, tabelas e notas.
- Padronizar alinhamento numérico e de cabeçalhos de tabela com `font-variant-numeric: tabular-nums`.
- Flexibilizar quebras de página em containers grandes e proteger unidades atômicas indivisíveis.
- Acoplar estritamente o bloco de assinaturas (`.signatures-box`) ao rodapé (`.proposal-footer`), garantindo que ambos permaneçam juntos na página final.

---

## 2. Tokens de Densidade e Responsividade

Os tokens estruturados estão disponíveis em `tokens.json`. Abaixo, o resumo das métricas chaves:

### 2.1 Espaçamentos Verticais (Densidade Otimizada)
- **Margem de Seções**: Reduzida de `40px` para `24px` em tela e de `16pt` para `10pt` na impressão.
- **Header de Seção**: Margem inferior reduzida de `18px` para `12px` (impressão: `5pt`).
- **Cards de Funcionalidade**: Padding interno ajustado de `20px` para `14px 18px` (mobile: `12px 14px`; impressão: `8pt 10pt`).
- **Gap entre Cards**: Reduzido de `24px` para `14px 16px` (impressão: `8pt`).
- **Boxes de Aviso e Metodologia**: Margem inferior contida em `14px` (impressão: `6pt`).

### 2.2 Badges Métricos Padronizados
Todos os badges com métricas (`prop-badge--hours`, `prop-badge--days`, `prop-badge--price`) devem possuir:
```css
.prop-badge--hours,
.prop-badge--days,
.prop-badge--price {
  box-sizing: border-box;
  font-variant-numeric: tabular-nums;
  display: inline-flex;
  align-items: center;
  height: 24px;
}

.prop-badge--hours {
  min-width: 72px;
  justify-content: center;
}

.prop-badge--days {
  min-width: 116px;
  justify-content: center;
}

.prop-badge--price {
  min-width: 120px;
  justify-content: flex-end;
  text-align: right;
  font-weight: 700;
}

@media screen and (max-width: 480px) {
  .prop-badge--hours { min-width: 64px; }
  .prop-badge--days { min-width: 100px; }
  .prop-badge--price { min-width: 104px; }
}
```

---

## 3. Diretrizes de Impressão PDF (A4)

### 3.1 Arquitetura de Quebras (Break Inside / Break After)
Para eliminar os grandes vazios de página:

1. **Containers Extensos (Permitir Quebra Fluida)**:
   Containers como `.proposal-feature-card`, `.area-sheets-group`, `.table-wrapper`, `.warranty-grid` e `.assumptions-grid` **devem permitir quebra interna**:
   ```css
   @media print {
     .proposal-feature-card,
     .area-sheets-group,
     .area-sheet,
     .table-wrapper,
     .warranty-grid,
     .assumptions-grid,
     .sprints-grid,
     .payment-cards-grid,
     .feature-prints-list {
       page-break-inside: auto !important;
       break-inside: auto !important;
     }
   }
   ```

2. **Unidades Atômicas Protegidas (Evitar Quebra Interna)**:
   Apenas blocos coesos e indivisíveis recebem `break-inside: avoid`:
   ```css
   @media print {
     /* Linhas de tabela */
     tr {
       page-break-inside: avoid !important;
       break-inside: avoid !important;
     }

     /* Blocos de card individuais */
     .feature-card-header,
     .feature-total-box,
     .sprint-card,
     .payment-card,
     .warranty-card,
     .assumptions-card,
     .print-item,
     .metric-card,
     .proposal-goal-card,
     .lead-profile-card,
     .calc-legend,
     .validation-legend {
       page-break-inside: avoid !important;
       break-inside: avoid !important;
     }
   }
   ```

3. **Prevenção de Cabeçalhos Órfãos (`break-after: avoid`)**:
   Nunca permitir que um título fique no final da página sem conteúdo abaixo dele:
   ```css
   @media print {
     .proposal-section-header,
     .feature-card-header,
     .area-sheet-header,
     .sprints-title,
     .payment-title,
     .signatures-title {
       page-break-after: avoid !important;
       break-after: avoid !important;
     }
   }
   ```

### 3.2 Acoplamento de Assinaturas e Rodapé Documental (Zero Rodapé Órfão)
O rodapé documental `.proposal-footer` está aninhado no fechamento de `.signatures-box`. No print, ambas as seções devem constituir uma unidade contínua:

1. `.signatures-box` recebe `break-inside: avoid !important` para não ser cortado ao meio.
2. Entre o grid de assinaturas e o rodapé:
   - `.signatures-grid { break-after: avoid !important; page-break-after: avoid !important; }`
   - `.proposal-footer { break-before: avoid !important; page-break-before: avoid !important; }`
3. Otimização de altura para caber confortavelmente em ~180-220pt na página:
   - Padding reduzido: `10pt 14pt` em vez de `24px`.
   - Altura da linha de assinatura: `24pt` em vez de `38px`.
   - Altura do logotipo stacked da MAXCODE42 no rodapé: limitada a `44pt-48pt`.

```css
@media print {
  .signatures-box {
    page-break-inside: avoid !important;
    break-inside: avoid !important;
    padding: 10pt 14pt !important;
    margin-top: 12pt !important;
  }

  .signatures-grid {
    page-break-after: avoid !important;
    break-after: avoid !important;
    gap: 12pt !important;
  }

  .signature-card {
    padding: 10pt 12pt !important;
  }

  .signature-line {
    height: 24pt !important;
    margin-bottom: 4pt !important;
  }

  .proposal-footer {
    page-break-before: avoid !important;
    break-before: avoid !important;
    margin-top: 10pt !important;
    padding-top: 8pt !important;
  }

  .brand-maxcode-logo-plate--footer {
    padding: 6pt 10pt !important;
  }

  .brand-maxcode-logo-plate--footer .brand-maxcode-logo--stacked {
    height: 44pt !important;
  }
}
```

---

## 4. Padronização de Alinhamentos em Tabelas e Dados

### 4.1 Regras de Alinhamento
- **Cabeçalhos de Coluna (`th`)**: Devem seguir **exatamente** o alinhamento da célula correspondente (`td`).
  - Nomes, disciplinas e entregáveis: `text-align: left`.
  - Códigos de fase e status: `text-align: center`.
  - Horas, prazos em dias e valores monetários (R$): **sempre `text-align: right`**.
- **Números e Moedas**:
  - Toda célula e badge contendo valores monetários ou contagens de horas deve ter a classe de suporte ou estilização:
    ```css
    .text-right,
    .num,
    th.text-right,
    th.num,
    td.is-price,
    td.is-hours,
    .feature-total-values,
    .sum-invest-value {
      text-align: right;
      font-variant-numeric: tabular-nums;
    }
    ```

---

## 5. Refinamento de Responsividade (Screen & Mobile)

### 5.1 Barra Superior (`.proposal-action-bar` — Composição Ícone + Tipografia Estruturada)
- **Eliminação de Imagem Estática Única no Desktop** (ref: `copilot-image-0cf7a1.png`):
  - A barra superior NÃO deve usar uma única imagem horizontal fixa (`logo-maxcode42-horizontal.png`), onde símbolo e texto ficam engessados na mesma dimensão.
  - **Composição Semântica HTML/CSS**: ícone isolado (`assets/icon-maxcode42.png`) com tamanho ancorado + bloco de texto tipográfico proporcional.
- **Desktop e Tablet Amplo (`> 767px`)**:
  - Ícone isolado: `assets/icon-maxcode42.png` com `32px x 32px`, `border-radius: 6px`.
  - Bloco de texto institucional alinhado à direita do ícone com `gap: 10px`:
    - Nome da Marca (`.proposal-bar-logo-title`): "MAXCODE42", `font-size: 15px`, `font-weight: 800`, `letter-spacing: 0.5px`, `color: #FFFFFF`.
    - Tagline (`.proposal-bar-logo-tagline`): "TECHNOLOGY & ARCHITECTURE", `font-size: 8.5px`, `font-weight: 600`, `letter-spacing: 1.2px`, `text-transform: uppercase`, `color: #94A3B8`.
- **Mobile (`<= 767px`)**:
  - Apenas o ícone isolado: `28px x 28px`, `border-radius: 6px`.
  - Área de toque mínima garantida de 44x44px via link `.proposal-bar-logo`.
  - Bloco de texto estruturado oculto (`display: none !important`).
- Em larguras `<= 480px`:
  - Ocultar textos secundários e divisórias verticais.
  - Botão de alternância Detalhado/Resumido exibe apenas os ícones correspondentes com `title` acessível.
  - Botão PDF exibe ícone e tamanho compacto (`padding: 8px 10px`), com área de toque mínima garantida de 44x44px.
  - Tag de proposta contrai com `overflow: hidden; text-overflow: ellipsis; white-space: nowrap;`.

### 5.2 Navegação por Tópicos
- Desktop (`>= 1280px`): Índice lateral sticky à esquerda com scrollspy.
- Tablet (`768px – 1279px`): Barra sticky sob o action bar com chips de transição suave.
- Mobile (`<= 767px`): Botão flutuante (`.toc-fab`) ancorado na margem inferior direita, mantendo distância segura da faixa `Ambiente de demonstração` (`calc(var(--demo-ribbon-h) + 16px)`).

### 5.3 Toggle de Fases Já Entregues (`.delivered-group-toggle` — Print 1)
- **Causa Raiz da Falha**: No mobile (`<= 767px`), regras genéricas para `.feature-toggle` impunham `position: absolute; right: 10px; top: 10px;`. Como o botão pill reutiliza essa classe (`.delivered-group-pill.feature-toggle`), ele era retirado do fluxo normal e jogado exatamente sobre a badge de preço (`.delivered-group-price`), sobrepondo o valor `R$ 0`.
- **Diretriz de Geometria e Flexbox**:
  1. O toggle deve ser inteiramente flexível: `display: flex; align-items: center; gap: 10px; flex-wrap: wrap;`.
  2. **Proibir terminantemente** `position: absolute` em elementos internos de `.delivered-group-toggle`:
     ```css
     .delivered-group-toggle .delivered-group-pill,
     .delivered-group-toggle .feature-toggle {
       position: static !important;
       width: auto !important;
       min-height: 32px !important;
       padding: 4px 10px !important;
       margin-left: 0 !important;
       flex-shrink: 0 !important;
     }
     ```
  3. No mobile estreito (<= 767px / 360px):
     - A badge `.delivered-group-price` recebe `margin-left: auto; flex-shrink: 0;`.
     - O botão `.delivered-group-pill` fica alinhado ao lado da badge com `gap: 8px`.
     - Caso o título longo quebre linha, o badge e o botão pill mantêm-se juntos na linha subsequente alinhados à direita, preservando a legibilidade e sem qualquer sobreposição.

### 5.4 Distribuição `space-between` no Card de Investimento Total (`.sum-invest` — Print 2)
- **Causa Raiz da Falha**: No mobile, `.sum-invest` estava forçado a `flex-direction: column; align-items: flex-start;` com `.sum-invest-cols` mantendo largura contraída (`width: auto`), resultando em um grande vazio no lado direito do cartão escuro.
- **Diretriz de Layout Mobile**:
  1. No mobile (`max-width: 767px`), `.sum-invest` deve preencher 100% da largura:
     ```css
     @media screen and (max-width: 767px) {
       .sum-invest {
         display: flex;
         flex-direction: column;
         gap: 14px;
         width: 100%;
         box-sizing: border-box;
         padding: 16px;
       }
       .sum-invest-rate {
         width: 100%;
         display: flex;
         flex-direction: column;
         align-items: flex-start;
       }
       .sum-invest-cols {
         width: 100%;
         margin-left: 0;
         display: flex;
         justify-content: space-between;
         align-items: flex-end;
         gap: 12px;
       }
       .sum-invest-col {
         padding: 0;
       }
       .sum-invest-col--hours {
         width: auto;
         align-items: flex-start;
         text-align: left;
       }
       .sum-invest-col--price {
         width: auto;
         align-items: flex-end;
         text-align: right;
       }
     }
     ```
  2. Distribuição visual:
     - Bloco superior (taxa horária): `VALOR/HORA` alinhado à esquerda.
     - Bloco inferior (colunas): `HORAS` ancorado na extrema esquerda e `VALOR TOTAL` ancorado na extrema direita via `justify-content: space-between`.
     - Elimina completamente o vazio à direita, equilibrando as margens do cartão.

### 5.5 Alinhamento `space-between` no Card de Entregáveis da Visão Resumida (`.sum-deliverable` — ref: `copilot-image-ff47cb.png`)
- **Diagnóstico**: O card de entregável na Visão Resumida (`.sum-deliverable`), exibindo itens como "Fase 11 - Smoke test, ajustes finais e deploy em produção.", apresentava badges de horas (`5 h`) e valor (`R$ 450,00`) agrupados de forma assimétrica, deixando espaço vago à direita.
- **Diretriz Estrita**:
  1. No mobile (`<= 767px`), a linha dos badges métricos deve estender-se por **100% da largura útil** do container.
  2. Aplicar `justify-content: space-between` para forçar o badge de horas (`5 h`) na **extrema esquerda** e o badge de preço (`R$ 450,00`) na **extrema direita**:
  ```css
  @media screen and (max-width: 767px) {
    .sum-deliverable {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px 12px;
      padding: 12px 14px;
      box-sizing: border-box;
      width: 100%;
    }

    .sum-deliverable-text {
      flex: 1 1 100%;
      width: 100%;
      font-size: 13.5px;
      line-height: 1.45;
    }

    /* Linha métrica de 100% com distribuição space-between */
    .sum-deliverable .prop-badge--hours {
      margin-right: auto !important;
      flex-shrink: 0;
      justify-content: center;
    }

    .sum-deliverable .prop-badge--price {
      margin-left: auto !important;
      flex-shrink: 0;
      text-align: right;
      justify-content: flex-end;
    }
  }
  ```
  3. Caso o frontend estruture um container envolvente (ex: `.sum-deliverable-metrics`):
  ```css
  .sum-deliverable-metrics {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  ```

### 5.6 Logo Stacked com Placa Navy no Banner MaxCode (`.maxcode-intro-banner` — Prints 3 e 4)
- **Objetivo**: No mobile (`<= 767px`), utilizar obrigatoriamente o logotipo empilhado vertical (`assets/logo-maxcode42-stacked.png`) encapsulado em uma **placa sólida Navy** (`#0B2545`), alinhando ao design das referências oficiais do usuário.
- **Especificações de Layout**:
  - Cor de fundo da placa: `#0B2545` (`var(--prop-navy)`).
  - Padding da placa: `10px 14px`.
  - Raio de curvatura da borda: `border-radius: 8px`.
  - Altura do logotipo: derivada estritamente de `H_icon = 32px` -> `H_logo = round(32 / 0.364) = 88px` (largura `128px`).
- **Diretriz de Implementação para o Frontend**:
  ```html
  <div class="maxcode-intro-banner">
    <span class="brand-maxcode-logo-plate brand-maxcode-logo-plate--banner">
      <picture>
        <source media="(max-width: 767px)" srcset="assets/logo-maxcode42-stacked.png">
        <img src="assets/logo-maxcode42-horizontal.png" alt="MAXCODE42" class="brand-maxcode-logo" decoding="async">
      </picture>
    </span>
    <p class="maxcode-intro-slogan">Construindo seu software com transparência e excelência técnica com engenharia Humano+IA.</p>
  </div>
  ```
  ```css
  @media screen and (max-width: 767px) {
    .maxcode-intro-banner {
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 14px;
      padding: 16px 14px;
    }

    .brand-maxcode-logo-plate--banner {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background-color: #0B2545;
      padding: 10px 14px;
      border-radius: 8px;
    }

    .brand-maxcode-logo-plate--banner .brand-maxcode-logo {
      height: 88px;
      width: 128px;
      object-fit: contain;
      display: block;
    }

    .maxcode-intro-slogan {
      text-align: center;
      font-size: 13px;
      line-height: 1.45;
      margin: 0;
    }
  }
  ```

### 5.7 Centralização e Compactação do Rodapé da Visão Resumida (`.sum-footer` — ref: `copilot-image-f70d28.png`)
- **Diagnóstico do Problema**:
  - No mobile (`<= 767px`), a regra `.sum-footer-brand` forçava `align-items: flex-start;`, provocando o desalinhamento do logo stacked para a esquerda em vez de centralizado.
  - O slogan ("Construindo seu software...") também ficava desalinhado.
  - O container `.sum-footer` possuía gap excessivo (`gap: 20px` e `padding: 16px/24px`), criando um vazio vertical desnecessário entre o slogan e os cards de pessoas ("DESENVOLVEDOR" / "CLIENTE").
- **Diretriz de Correção para o Frontend**:
  1. **Centralização Perfeita**:
     - `.sum-footer-brand`: `flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 6px; width: 100%;`.
     - `.sum-footer-logo-picture`: `display: flex; justify-content: center; width: 100%; margin: 0 auto;`.
     - `.sum-footer-logo`: `display: block; height: 88px; width: 128px; margin: 0 auto; object-fit: contain;` (derivado de ícone âncora de 32px).
     - `.sum-footer-slogan`: `text-align: center; width: 100%; max-width: 340px; margin: 0 auto; font-size: 12px; line-height: 1.4; color: #B8C4DB;`.
  2. **Compactação de Espaçamento Vertical**:
     - `.sum-footer`: `padding: 12px 14px; gap: 10px; border-radius: 12px;`.
     - `.sum-footer-cards`: `grid-template-columns: 1fr; gap: 10px; width: 100%; margin-top: 0;`.
     - O gap total entre o slogan e os cards de pessoas passa a ser de estritamente `10px`, eliminando todo o espaço ocioso.

### 5.8 Dimensionamento Rigoroso de Logos e Ícones Ancorados no Tamanho do Ícone
**Regra Estrita**: O **ícone é a âncora visual fundamental** com tamanho padrão recomendado (`H_icon`: 28px, 32px, 36px, 40px, 48px). O logotipo (horizontal ou stacked) **NÃO pode ter altura arbitrária**. Sua altura deve ser calculada estritamente para que o ícone contido nele tenha o tamanho pretendido, com o texto proporcional:

#### 1. Fórmulas Matemáticas Exatas
- **Logo Horizontal (`assets/logo-maxcode42-horizontal.png`)**:
  - Proporção do asset: `800 x 227` (razão `800 / 227 ≈ 3.5242`).
  - O ícone ocupa ~84.6% da altura total do asset (`H_icon = 0.846 * H_logo_horizontal`).
  - **Fórmula de Altura**: `H_logo_horizontal = round(H_icon / 0.846)`
  - **Fórmula de Largura**: `W_logo_horizontal = round(H_logo_horizontal * (800 / 227))`
- **Logo Stacked (`assets/logo-maxcode42-stacked.png`)**:
  - Proporção do asset: `800 x 550` (razão `800 / 550 ≈ 1.4545`).
  - O ícone ocupa ~36.4% da altura total do asset (`H_icon = 0.364 * H_logo_stacked`).
  - **Fórmula de Altura**: `H_logo_stacked = round(H_icon / 0.364)`
  - **Fórmula de Largura**: `W_logo_stacked = round(H_logo_stacked * (800 / 550))`
- **Ícone Isolado + Tipografia HTML (`.brand-maxcode-box`)**:
  - Ícone isolado: `assets/icon-maxcode42.png` com `H_icon x H_icon`, `border-radius: round(H_icon * 0.17)`.
  - **Título Institucional** (`.brand-maxcode-name`): `round(H_icon * 0.42)`
  - **Subtítulo / Slogan** (`.brand-maxcode-sub` / `.brand-maxcode-role`): `round(H_icon * 0.26)`

#### 2. Tabela de Lookup para Implementação Direta no CSS
| `H_icon` Desejado | Horizontal (`round(H_icon / 0.846)`) | Stacked (`round(H_icon / 0.364)`) | Título HTML (`0.42 * H_icon`) | Subtítulo HTML (`0.26 * H_icon`) |
|---|---|---|---|---|
| **28px** | **33px** x 116px | **77px** x 112px | 12px | 7.5px |
| **32px** | **38px** x 134px | **88px** x 128px | 13.5px | 8.5px |
| **36px** | **43px** x 152px | **99px** x 144px | 15px | 9.5px |
| **40px** | **47px** x 166px | **110px** x 160px | 17px | 10.5px |
| **48px** | **57px** x 201px | **132px** x 192px | 20px | 12.5px |
| **20pt (Print)** | - | **55pt** x 80pt | - | - |
| **24pt (Print)** | - | **66pt** x 96pt | - | - |

#### 3. Matriz Oficial de Dimensões por Contexto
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

## 6. Lista de Arquivos de Entrega do Designer

1. `docs/designer/ajuste_proposta_pdf_responsivo/tokens.json` — Dicionário de tokens visuais, breakpoints e regras de quebra.
2. `docs/designer/ajuste_proposta_pdf_responsivo/wireframes.md` — Esquemas visuais ASCII e diagramas de fluxo de quebra e densidade.
3. `docs/designer/ajuste_proposta_pdf_responsivo/README.md` — Esta documentação formal completa com diretrizes de CSS.
