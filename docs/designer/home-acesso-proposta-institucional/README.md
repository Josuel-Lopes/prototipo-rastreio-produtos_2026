# Home de acesso · versão institucional (split)

Evolução de `docs/designer/home-acesso-proposta/`. Campos, microcopy, estados E1 a E8, a11y e não vazamento (§1, §3 a §5 do README base) **permanecem válidos**; muda só o layout da home (N1).
Arquivos: `mockup.html` (navegável; barra preta no topo alterna os estados, fora do produto), `tokens.json`.
Viewports: mobile 360×740, tablet 768×1024, desktop 1440×900 / 1897×989. Breakpoints: ≤767 / 768 a 1079 / ≥1080.
Separador de texto: ponto médio "·" (U+00B7), ex.: "2026 · MAXCODE42".

## Regras
Sem nome da empresa, identificador, valores, prazos, escopo ou nome do cliente em nenhum ponto (inclui `title`, aria, placeholders). Painel só institucional. `<title>`: "Acesso à proposta · MAXCODE42".

## Posicionamento
**Header (todas as larguras)**: fundo navy `#0B2545` full-width (borda inferior 2px royal); conteúdo dentro de container `max-width 1080` centralizado (`margin 0 auto`, padding-x 16), o mesmo da página de proposta. Conteúdo: logo (38; 30 no mobile) · divisória · tag "Acesso à proposta" (divisória e tag ocultas ≤767). Altura mín. 64.

**Desktop ≥1080**: abaixo do header, grid 45/55.
- Esquerda (45%) login: gradiente claro azulado, anel decorativo, card 440 centralizado V/H acima da dobra.
- Direita (55%) informativo: gradiente navy→azul, brilho radial, grade 40px mascarada, SVG geométrico no canto inferior direito. Ordem: pill "Acesso restrito à sua proposta" → H2 36/800 → lead → números → 4 blocos 2×2 → selos → contato → CTA secundário.

**Tablet 768 a 1079**: empilhado; login (padding 40/32) e info abaixo (padding 48/32, headline 30).
**Mobile ≤767**: login primeiro; info abaixo, colapsável (`<details>` fechado, summary 56px "Conheça a MAXCODE42"), blocos em 1 coluna, headline 24. Em ≥768 o details fica sempre aberto, sem summary.

**Footer (todas as larguras)**: barra com o visual do `.demo-ribbon` do rodapé da proposta (`src/web/styles/demo-environment.css`), sem dados da proposta, **estática no fim da página** (decisão do orchestrator até confirmação do usuário; o da proposta é fixo). Full-width, fundo navy `#0B2545`, **linha superior 2px dourada `#F5B700`**, altura 28 (24 ≤767) + safe-area, `padding 0 16` (0 8 ≤767), conteúdo centralizado em linha, `gap 8` (6 ≤767), fonte 500 12px/1 (11px ≤767), `letter-spacing .02em`, `white-space nowrap`, texto `#FFFFFF`, separadores "·" com `opacity .6` e `margin 0 2px` (`aria-hidden`). Texto: **"MAXCODE42 · Proposta comercial · 2026"**. Sem cliente, identificador, versão, links ou logo. Posição: último filho de `.page` (flex column, `.split` com `flex:1`), então fica colado ao fim da viewport quando o conteúdo é curto e após o conteúdo quando é longo; sem `padding-bottom` extra no `body`.

Medidas, cores, tipografia e espaçamentos: `tokens.json`.

## Copy do painel (conteúdo real do site maxcode42.com.br, fornecido pelo orchestrator)
- Pill: Acesso restrito à sua proposta (mensagem de acolhimento)
- H2 (hero do site): **Tecnologia e Inovação**
- Lead (hero): Desenvolvendo soluções com entrega contínua e experiência satisfatória, gerando impacto com desenvolvimento orgânico e planejamento.
- Números (prova, do site; 4 colunas desktop/tablet, 2×2 mobile): **8+** Anos Exp. · **50** Repositórios · **26** Projetos · **100%** Humano + IA. Número 26/800 branco, rótulo 12/600 `#D6E4FA`, traço superior 2px `#9CC3FF`.
- Blocos 2×2 (1 coluna mobile):
  1. code-xml · Construindo seu software: Código limpo, produto no centro e entregas orgânicas contínuas: Clean Architecture, APIs & Microsserviços, SaaS Multitenant e CI/CD & DevOps.
  2. cloud · Infraestrutura em Nuvem: Cloud · Kubernetes: clusters escaláveis e alta disponibilidade.
  3. shield-check · Segurança & Privacidade: Zero Trust · LGPD: blindagem de dados, chaves criptográficas e controle de acesso.
  4. circle-check · Radar de Qualidade & QA: Continuous QA: validação contínua e testes automatizados com transparência.
- Selos (pills): Sprints Previsíveis · Arquitetura Escalável · Segurança & LGPD.
- Contato/confiança: "Comunicação direta para transformar sua ideia em software pronto para produção."
- CTA secundário: "Conhecer a MAXCODE42" → https://maxcode42.com.br (nova aba, `noopener`, aviso sr-only). Sem âncoras internas (#contato/#tecnologias).
- Ordem vertical no painel: pill → H2 → lead → números → blocos → selos → contato → CTA.
- Não usados por ora (disponíveis do site): capacidades Avaliação, Alocação, Treinamentos, Assistência, Desempenho, Habilidades; pilares Custo/Valor/Tempo/Qualidade; "engenharia sob medida + agentes autônomos"; CTAs do site "Quero embarcar"/"Mais informações" (omitidos: levam a âncoras do site).

## Acessibilidade
AA (texto claro sobre o gradiente ≥6:1 no pior ponto); foco 3px royal (branco no painel escuro); alvos ≥44px; summary acessível por teclado; `aside` com `aria-label`; listas de números e selos com `aria-label`; ícones decorativos `aria-hidden`; label do identificador com ícone Lucide `tag` (decisão: `hash` lembra caractere de texto; `key-round` sugere senha; ver §Ícone do identificador); `prefers-reduced-motion` remove spinner, progresso e rotação do chevron. Tab: campo 1 → campo 2 → botão → (mobile: summary) → CTA.

## Assets / ícones
Logo existente `src/web/assets/logo-maxcode42-horizontal.png` (sobre navy no header, sem variante clara necessária). Sem imagens novas: gradientes e grade CSS, SVG inline. Ícones Lucide: file-text, shield-check, building-2, tag, log-in, lock, circle-alert, clock, cloud-off, circle-check, loader-circle, refresh-cw, external-link, chevron-down, code-xml, cloud, messages-square.

## Ícone do identificador (label "Identificador da proposta")
Recomendado: **`tag`** (Lucide, 16px, stroke 2, cor `#1F4FD8`, igual a `building-2`). Comparativo: `hash` parece caractere de texto; `key-round`/`file-key`/`fingerprint` conotam senha/credencial (o campo é um código de referência, não segredo) e podem induzir a digitar senha; `ticket` remete a evento; `badge-check` sugere "verificado"; `file-text` duplica o ícone do header; `scan-barcode`/`qr-code` sugerem leitura por câmera; `file-badge` é detalhado demais em 16px. `tag` = etiqueta/código de referência, silhueta simples e reconhecível, traço coerente com `building-2`.
SVG (viewBox 0 0 24 24, fill none, stroke currentColor, width 2, round caps/joins):
`<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>`

## Pendências / validações
1. Conteúdo institucional vem do site (via orchestrator); validar apenas a seleção/abreviação dos textos nos blocos e a omissão de capacidades/pilares/CTAs do site.
2. Footer estático (decisão provisória); confirmar com o usuário se deve ser fixo como na proposta.
3. Confirmar CTA externo em nova aba e a linha "Demo app" bloqueada (herdada).
4. Confirmar tag "Acesso à proposta" no header (opcional, herdada).
5. Painel ficou mais alto (números + selos): em 1440×900 a coluna direita pode exceder a dobra; aceitável pois o login fica acima da dobra.
6. Mockup carrega o logo por caminho relativo `../../../src/web/assets/`.
