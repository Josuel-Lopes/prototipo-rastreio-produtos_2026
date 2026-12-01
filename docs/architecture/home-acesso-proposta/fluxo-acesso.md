# Fluxos de acesso

Legenda: FE = frontend (UX), BE = backend (autoridade). Dois níveis: **N1** acesso à proposta/demo (token no backend) e **N2** login mock do Demo App (só UX, após N1).

**Arquitetura vigente:** frontend estático no **GitHub Pages**; backend **Node privado** (`src/server/index.js`); token **Bearer** guardado em `sessionStorage` (sobrevive ao F5; risco XSS no ADR). **O gate vem antes de qualquer rota**: o shell chama `GET /api/acesso/sessao` e, sem sessão válida, mostra a home para qualquer `?route=`/hash/caminho. O Demo App só existe no cliente após N1: o bundle protegido (`GET /api/demo/bundle`) é obtido por `fetch` com `Authorization` → `Blob` → `import()`.

## Rotas da aplicação
| Entrada | Resultado (após N1) |
|---|---|
| `?route=app-demo` (canônica) ou caminho `/app-demo` (só onde o servidor faz rewrite; no Pages vale só a query) | Demo App (login mock N2 → menu) |
| Legadas (`demo`, `menu`, `projetos`, `login`, `dashboard`, `home`) em `route` ou hash | Redirecionadas para `app-demo` |
| `?route=proposta`, sem `route` ou desconhecida | Proposta |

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
| **Futuro: múltiplas versões** | `GET /api/proposta/versoes` + `?versao=` (não implementado) | Token já carrega `pid`+`pv` |

## Link compartilhável de acesso
Formato: `<origem><base>?route=proposta#acesso=<base64url(JSON {empresa,id})>` (`share-link.js`).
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

## Sequência (acesso válido, Bearer)
```mermaid
sequenceDiagram
  participant U as Usuário
  participant FE as Frontend (SPA)
  participant BE as Backend
  U->>FE: abre /
  FE->>BE: GET /api/acesso/sessao
  BE-->>FE: {authenticated:false}
  FE-->>U: Home/gate
  U->>FE: empresa + identificador
  FE->>BE: POST /api/acesso/validar
  BE->>BE: ProposalRepository (JSON hoje, DB depois); normaliza, hash, timingSafeEqual
  BE-->>FE: 200 + token assinado (pid+pv, exp); FE guarda em sessionStorage
  FE->>BE: GET /api/demo/bundle (Authorization: Bearer)
  BE-->>FE: bundle JS protegido (fetch → Blob → import)
  FE->>BE: GET /api/proposta
  BE->>BE: verifica HMAC + exp (sem I/O)
  BE-->>FE: 200 JSON da proposta
  FE-->>U: proposta detalhada
```
Cookie `__Host-` permanece como modo opcional same-origin (`ACCESS_TRANSPORT=cookie`), não usado com o Pages.
