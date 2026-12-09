# Fluxos de acesso

Legenda: FE = frontend (UX), BE = backend (autoridade). Dois níveis: **N1** acesso à proposta/demo (token no backend) e **N2** login mock do Demo App (só UX, após N1).

**Arquitetura vigente:** frontend estático no **GitHub Pages**; backend **Node privado** (`src/server/index.js`); token **Bearer** guardado em `sessionStorage` (sobrevive ao F5; risco XSS no ADR). **O gate vem antes de qualquer rota**: o shell chama `GET /api/acesso/sessao` e, sem sessão válida, mostra a home para qualquer `?route=`/hash/caminho. O Demo App só existe no cliente após N1: o bundle protegido (`GET /api/demo/bundle`) é obtido por `fetch` com `Authorization` → `Blob` → `import()`.

## Rotas da aplicação
| Entrada | Resultado (após N1) |
|---|---|
| `?route=app-demo` (opcional `&versao=<pv>`) ou caminho `/app-demo` (só onde o servidor faz rewrite; no Pages vale só a query) | Demo App na versão/build vinculado a `<pv>` (fallback: build padrão) — login mock N2 → menu |
| Legadas (`demo`, `menu`, `projetos`, `login`, `dashboard`, `home`) em `route` ou hash | Redirecionadas para `app-demo` |
| `?route=proposta` (opcional `&versao=<pv>`), sem `route` ou desconhecida | Proposta na versão `<pv>` (omitido → `claims.pv` / versão padrão) |

Telas internas do demo ficam encapsuladas em `DemoApp` e nunca viram `route` do shell.

**Loader:** entre validar/sessão e a tela final, o shell mostra loader temático ("Carregando proposta…"/"Carregando demo…", mínimo ~350 ms). Falha no bundle → home com "Tentar novamente" (retoma sem redigitar); `401` → home com aviso de expirado.

**Toasts de saída (por origem):**
- **"Sair" do header do Demo App** (encerra só o login mock, N2; N1 permanece): toast "Você saiu do Demo App." (`views/demo-app.js`).
- **"Sair" da proposta e da faixa "Ambiente de demonstração"** (encerra o acesso inteiro, N1+N2: limpa token, credenciais em memória e `app_*`; volta à home): toast "Você saiu do acesso à proposta." (`shell/gate-view.js`, `notice: 'left'`).
- Duração de ambos: `max(6500 ms, 70 ms × caracteres + 3000 ms)`, com pausa em hover/foco (retoma com o tempo restante, mín. 1,5 s).

**Dev:** `npm run dev` (`node --watch --env-file-if-exists=.env.development`) serve web + API na mesma origem (`API_BASE_URL` vazio). No Pages, defina `window.APP_CONFIG.apiBaseUrl` e `ALLOWED_ORIGINS` no backend.

## Visão geral
```mermaid
flowchart TD
  A[Navegador abre / ou URL direta] --> B[FE carrega shell público - sem id/empresa]
  B --> C{GET /api/acesso/sessao}
  C -- authenticated:true --> D[Rota pedida: proposta ou demo]
  C -- false --> H[Home / gate]
  H --> I[Usuário digita empresa + identificador - sem placeholder com valor real]
  I --> J[POST /api/acesso/validar]
  J -- 200 --> D
  J -- 401 --> K[Toast + erro inline genérico]
  J -- 429 --> L[Mensagem de espera Retry-After]
  K --> H
  D --> M[GET /api/proposta com credencial]
  M -- 401 expirado --> N[Limpa cache UX, toast expirou] --> H
  M -- 200 --> O[Proposta renderizada]
  O --> P[Clique Acessar demo app]
  P --> Q{N1 válido?}
  Q -- não --> H
  Q -- sim --> R[import do demo sob guard] --> S[Tela de login mock N2] --> T[Menu/Projetos]
```

## Cenários

| Cenário | Passos | Resultado |
|---|---|---|
| **Acesso válido** | Home → preenche → `POST validar` 200 → token Bearer em `sessionStorage` → loader → `GET /api/demo/bundle` + `GET /api/proposta` 200 | Proposta exibida |
| **Inválido** | `POST validar` 401 (mensagem genérica única, sem citar campos) | Toast + erro inline; permanece na home |
| **Link compartilhado** | Abre `?route=proposta#acesso=…` | Gate pré-preenchido; usuário clica em entrar (ver abaixo) |
| **Matching tolerante** | Caixa, acentos e espaços diferentes; empresa pelo nome completo ou primeiro nome (≥3 caracteres); prefixo parcial/palavra do meio → 401 | Aceito/negado conforme `companyAliases()` |
| **Rate limit** | Excedeu `ACCESS_RATE_LIMIT_MAX` na janela por IP (padrão 5/10 min) → `429` + `Retry-After` | Form desabilitado com contagem; `sessionStorage.acesso_bloqueio_ate` |
| **Expirado** | `401` em `/api/proposta`/demo ou `sessao` `reason:expired` | Toast "Seu acesso expirou", cache UX limpo, home |
| **URL direta à proposta** | FE: sessão inválida → home. BE: `/api/proposta` e `/data/**` sem credencial → `401/404` | Nada vaza, mesmo sem JS |
| **URL direta ao demo** (`?route=menu`, `#menu`, `/views/*.js`, `/mocks/*.js`) | FE → home; BE nega (`401`; HTML → `302 /`) | Demo inacessível sem N1 |
| **Acessar demo app** | N1 válido → carrega demo → **tela de login mock (N2)** → menu. N1 inválido → home | Dois níveis |
| **Logout N2** (sair do demo) | Limpa `app_user`; volta ao login do demo | N1 permanece |
| **Sair do acesso (N1)** | Descarta credencial + cache UX + `app_user` → home | Ambos encerrados |
| **Credencial adulterada** | HMAC inválido → sem acesso | Home |
| **Expiração do N1 dentro do demo** | Próximo import/`sessao` → `401` | Home; N2 descartado |
| **Múltiplas versões (seletor)** | Após N1 → `GET /api/proposta/versoes` (ou `proposals/versions.json` no modo estático) → usuário seleciona versão `<pv>` | Atualiza `?versao=<pv>`, recarrega `/api/proposta?versao=<pv>` + prints e atualiza link "Acessar demo app" para o `appBuild` da versão |
| **Versão omitida (retrocompatibilidade)** | Abre proposta sem `?versao` (ou sem manifesto estático / apenas 1 versão) | Carrega `claims.pv` / versão padrão intacta; em versão única, o seletor de versões é exibido e bloqueado (`disabled`) mostrando a versão atual |
| **Versão inválida ou de outro `proposalId`** | `?versao=<pv>` inexistente ou pertencente a outra proposta (ex.: sessão de `PROP-2026-012` pedindo versão de `PROP-2026-011`) → API retorna `400`/`404` sem expor dados | Toast de aviso e fallback para a versão padrão do `proposalId` autenticado |
| **Acessar demo app por versão** | Clique no link após N1 | Abre `appBuild.url` da proposta/versão ativa (rota interna `?route=app-demo&versao=<pv>` via `GET /api/demo/bundle?versao=<pv>` com fallback ao bundle padrão, ou URL de build externo/estático) |

## Múltiplas versões da proposta e vínculo com build do app
O gate (`/api/acesso/validar` e `/api/acesso/sessao`) **nunca** expõe lista de versões nem metadados de build. Todo o fluxo de versionamento ocorre exclusivamente após autenticação N1 válida e respeita a regra arquitetural de **isolamento estrito por `proposalId` (`PROP-YYYY-NNN` como referência base)**: cada proposta (`PROP-2026-011`, `PROP-2026-012`, etc.) só lista e resolve seu próprio versionamento, nunca acessando versões de outras propostas.

1. **Descoberta de versões (após N1, isolada ao `proposalId`):**
   - **Modo API:** o shell chama `GET /api/proposta/versoes` (estritamente restrito ao `pid`/`PROP-YYYY-NNN` do token) e recebe apenas as versões autorizadas daquela proposta com seus respectivos `appBuild`.
   - **Modo estático (GitHub Pages):** o frontend carrega `proposals/versions.json` no formato multi-proposta (`{ "proposals": { "PROP-2026-011": {...}, "PROP-2026-012": {...} } }`) e lê exclusivamente `proposals[proposalId]` da sessão autenticada. Se ausente (`404`), aplica fallback gracioso para versão única (`proposals/proposta-template.json` + `proposals/prints/**`), mantendo a versão atual aprovada 100% intacta.
2. **Resolução da versão ativa:**
   - Se a URL traz `?versao=<pv>` e `<pv>` existe na lista autorizada do `proposalId` autenticado → usa `<pv>`.
   - Se `?versao` for omitido → usa `defaultVersion` / `isDefault: true` / `claims.pv`.
   - Se `?versao=<pv>` for inválido, inexistente ou pertencer a outra proposta (ex.: sessão de `PROP-2026-012` tentando acessar versão de `PROP-2026-011`) → a API retorna `400`/`404` e o frontend exibe aviso discreto com fallback seguro para a versão padrão da própria proposta (nunca quebra a página nem vaza dados de outro `proposalId`).
3. **Carregamento dos dados e prints da versão:**
   - **Modo API:** `GET /api/proposta?versao=<pv>` (ou sem query para a padrão) e `GET /api/proposta/prints/<caminho>?versao=<pv>` (com fallback no backend para `proposals/prints/<caminho>`).
   - **Modo estático:** carrega `proposals/<file>` e `proposals/<printsDir>/<caminho>` (com fallback para `proposals/prints/<caminho>`).
4. **Seletor de versões na proposta:**
   - Em versão única, o seletor é **exibido e bloqueado (`disabled`)** mostrando a versão atual; quando houver **mais de uma versão** disponível para a proposta, é exibido habilitado para troca.
   - Ao selecionar outra versão: atualiza `?versao=<pv>` na URL (`history.pushState`/`replaceState`), recarrega o JSON e prints da versão selecionada e atualiza imediatamente o link **"Acessar demo app"**.
5. **Vínculo proposta/versão → build da aplicação (`appBuild`):**
   - Prioridade de resolução do link **"Acessar demo app"**: `appBuild` do item da versão (em `/api/proposta/versoes` ou `proposals/versions.json`) → campo aditivo `meta.appBuild` no JSON da proposta → fallback padrão (`?route=app-demo`).
   - Quando `appBuild.url` aponta para a rota interna (`?route=app-demo&versao=<pv>`), o shell valida N1 e solicita `GET /api/demo/bundle?versao=<pv>` (com fallback para o bundle padrão quando a versão utiliza o build atual).
   - Quando `appBuild.url` aponta para um build externo/estático dedicado àquela versão, o link aponta diretamente para essa URL respeitando `appBuild.target` (`_self` padrão; `_blank` com `rel="noopener noreferrer"`).
6. **Versões históricas regressivas de `PROP-2026-011` e perfil de renderização (`meta.versionProfile`):**
   - `PROP-2026-011` disponibiliza 4 versões regressivas, mantendo `v1.2` (`proposta-template.json`) e `PROP-2026-012` **100% intactas** e isoladas por `proposalId`:
     - **`1.2`** (Atual / Aprovada): layout `summary`, `testsMode: "consolidated"` (Fase 11), `hasSummaryView: true` (`summaryView` + `outOfScopeNotice`), Demo App `appBuild` **`0.6.0`**.
     - **`1.1`** (Cenário ampliado, 15 fases): layout `detailed`, `testsMode: "per-phase"` (Fases 8, 10, 12, 14), `scenario: "expanded"`, `hasSummaryView: false`, Demo App `appBuild` **`0.5.3`**.
     - **`1.0`** (Detalhado, 12 fases): layout `detailed`, `testsMode: "consolidated"` (Fase 11), `scenario: "lean-v2"`, `hasSummaryView: false`, Demo App `appBuild` **`0.5.2`**.
     - **`0.9`** (Inicial, 15 fases): layout `detailed`, `testsMode: "per-phase"` (Fases 8, 10, 12, 14), `scenario: "initial"`, `hasSummaryView: false`, Demo App `appBuild` **`0.5.1`**.
   - Ao carregar o JSON da versão selecionada, o frontend lê o objeto aditivo `meta.versionProfile` (`layout`, `testsMode`, `scenario`, `hasSummaryView`) para adaptar componentes, exibição/cálculo de testes por fase versus consolidados e saída de impressão/PDF sem alterar o comportamento padrão da `v1.2`.
   - Ao clicar em **"Acessar demo app"**, o vínculo `appBuild` direciona o shell/Demo App para o build correspondente à versão ativa (`0.6.0`, `0.5.3`, `0.5.2` ou `0.5.1` em `PROP-2026-011`), sempre sob validação N1 e dentro do escopo exclusivo do `proposalId` autenticado.

## Link compartilhável de acesso
Formato: `<origem><base>?route=proposta#acesso=<base64url(JSON {empresa,id})>` (`share-link.js`). Quando compartilhado a partir de uma versão específica, a query `?versao=<pv>` é preservada (`?route=proposta&versao=<pv>#acesso=...`), pois `captureSharedAccess` remove apenas o fragmento `#acesso=...` mantendo path e query string.
```mermaid
flowchart LR
  A[Abre link] --> B[captureSharedAccess: lê #acesso e replaceState remove o hash, mantém path e ?route=]
  B --> C[Par pendente em memória]
  C --> D[Gate pré-preenche empresa + id formatado - NÃO submete]
  D --> E[Usuário clica Acessar] --> F[POST validar]
```
- Hash limpo imediatamente (não fica no histórico nem no `location`); fragmento não vai a logs do servidor.
- O par fica **só em memória** (módulo): `rememberCredentials` após validar; `clearCredentials` ao sair. Nunca `localStorage`/`sessionStorage`.
- Link malformado é ignorado (gate vazio). Nunca há auto-submit nem bypass: a validação é a de sempre.
- **Geração:** botão **"Compartilhar link"** no header (barra) da proposta; em dispositivo móvel usa Web Share, senão copia para a área de transferência (toast "Link copiado"). Sem par em memória (ex.: F5 com token em `sessionStorage`) → aviso "Link indisponível"; é preciso acessar de novo.
- **Risco aceito:** empresa e identificador ficam **legíveis** (base64url não é cifra) em quem receber/guardar o link, no histórico/mensageiros. Compartilhar equivale a compartilhar o acesso; mitigação: rate limit e TTL do token.
- **"Salvar PDF"** passou a ser um **FAB** (`btn-save-pdf--fab`) da proposta; fora do header.

## Fonte de dados e hospedagem (D1)
Validação e `GET /api/proposta` obtêm dados exclusivamente via `ProposalRepository` (JSON hoje, DATABASE futuro). Repo hoje público (será privado): o par esperado e o conteúdo protegido não ficam no artefato publicado (Pages). Domínio próprio futuro viabiliza cookie same-site. Risco residual do par fraco aceito (sem terceiro campo).

## Higiene de vazamento (decisão 2)
Home, `index.html`, ribbon, `<title>`, `meta`, rodapé, placeholders, `aria-label`, mensagens de erro e JS público **não** contêm `<ID>` nem `<EMPRESA>`. O ribbon "Ambiente de demonstração · <ID>" é removido/ocultado no shell público; só pode existir (se desejado) em conteúdo carregado após N1. Validação: busca textual pelo par em todo artefato publicado e em respostas de `validar`.

## Sequência (acesso válido, Bearer, com suporte a versões)
```mermaid
sequenceDiagram
  participant U as Usuário
  participant FE as Frontend (SPA)
  participant BE as Backend
  U->>FE: abre / (opcional ?versao=pv)
  FE->>BE: GET /api/acesso/sessao
  BE-->>FE: {authenticated:false}
  FE-->>U: Home/gate (sem versões nem appBuild)
  U->>FE: empresa + identificador
  FE->>BE: POST /api/acesso/validar
  BE->>BE: ProposalRepository (JSON hoje, DB depois); normaliza, hash, timingSafeEqual
  BE-->>FE: 200 + token assinado (pid+pv, exp); FE guarda em sessionStorage
  FE->>BE: GET /api/proposta/versoes (Authorization: Bearer)
  BE-->>FE: 200 {defaultVersion, versions[{version, label, isDefault, appBuild}]}
  FE->>BE: GET /api/proposta?versao=pv (omitido -> claims.pv)
  BE->>BE: verifica HMAC + exp + escopo pid
  BE-->>FE: 200 JSON da proposta (ou 400/404 -> FE fallback versão padrão)
  FE-->>U: proposta renderizada + seletor de versões + link appBuild
  U->>FE: clica Acessar demo app (versão pv)
  FE->>BE: GET /api/demo/bundle?versao=pv (Authorization: Bearer)
  BE-->>FE: bundle JS da versão (ou fallback bundle padrão)
  FE-->>U: Demo App (login mock N2 -> menu)
```
Cookie `__Host-` permanece como modo opcional same-origin (`ACCESS_TRANSPORT=cookie`), não usado com o Pages.
