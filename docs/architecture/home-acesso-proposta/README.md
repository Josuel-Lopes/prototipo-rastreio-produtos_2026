# Planejamento: Home de acesso à proposta (gate) + proteção do Demo App

Status: **IMPLEMENTADO (backend Node privado + frontend no GitHub Pages)**; este README preserva o planejamento original com decisões incorporadas. Ver "Estado atual" abaixo. Nenhuma tarefa criada na API por este documento.
Dono: `spool-management-by-project-task-board` (`docs/architecture/**`). Branch de referência da última atualização: `feat/home-acesso-link-compartilhar`.

## Estado atual (resumo)
- **Backend:** Node privado (`src/server/index.js`, handlers em `src/server/handlers/**`). Rotas implementadas: `POST /api/acesso/validar`, `GET /api/acesso/sessao`, `POST /api/acesso/sair`, `GET /api/proposta`, `GET /api/proposta/prints/*`, `GET /api/demo/bundle`. Contrato formalizado para múltiplas versões e vínculo com build do app: `GET /api/proposta/versoes` e parâmetro opcional `?versao=<pv>` em `/api/proposta`, `/api/proposta/prints/*` e `/api/demo/bundle` (ver [contrato-api.md](./contrato-api.md)).
- **Modo estático (GitHub Pages):** contrato equivalente via manifesto opcional `proposals/versions.json` com fallback gracioso para versão única mantendo `proposals/proposta-template.json` intacto ([contrato-api.md](./contrato-api.md), [fluxo-acesso.md](./fluxo-acesso.md)).
- **Frontend:** estático no **GitHub Pages**; token **Bearer em `sessionStorage`**; sem cookie no fluxo atual. `window.APP_CONFIG.apiBaseUrl` aponta para a API.
- **Gate antes de qualquer rota**; Demo App só após N1, via bundle protegido (`fetch` → `Blob` → `import()`).
- **Rotas:** `?route=app-demo` (e `/app-demo`); legadas → `app-demo`; desconhecida/sem rota → `proposta`.
- **Empresa:** nome completo ou primeiro nome (≥3 caracteres), insensível a caixa/acentos/espaços (`companyAliases()`).
- **Rate limit:** `ACCESS_RATE_LIMIT_*` (precedência sobre `RATE_LIMIT_*`); `429` + bloqueio de cliente (`acesso_bloqueio_ate`).
- **Link compartilhável:** `?route=proposta#acesso=<base64url JSON>` pré-preenche o gate (sem submeter); botão "Compartilhar link" no header da proposta; "Salvar PDF" como FAB ([fluxo-acesso.md](./fluxo-acesso.md)).
- **Dev:** `npm run dev` carrega `.env.development`; produção `npm start`.
Documentos: este README · [contrato-api.md](./contrato-api.md) · [fluxo-acesso.md](./fluxo-acesso.md) · [adr-backend-hospedagem.md](./adr-backend-hospedagem.md) (**ADR aceito**: servidor privado Node + frontend no Pages com Bearer; ver §6.3).

> Convenção: `<EMPRESA>` e `<ID>` são placeholders do par esperado; **nunca** escrever os valores reais em docs, exemplos ou código público.

Requisito do usuário (íntegra):
> "precisamos agora criar uma home page com base no 'route=proposta&view=detalhado' onde passar a ser a pagina principal da aplicação onde devemos solicitar nome da empresa e indificador da proposta para permitir acesso, a validação deve ser realizada no backend atraves do json existente, somente para empresa e identificador da proposta existente e validos e verifiados permite acesso a proposta, e no link de 'ACESSO DEMO APP' só deve ser permitido se passou pela validação vale também para tentativa de acesso direto pela url, se necessario crie um coockie ou salve no storage do navegador essa validação criptografada ou de forma que possa de forma rapida e performatica sempre ser valiado pelo backend o acesso, crie um planejamento de como executar toda a tarefe e use os designer, frontend e backend".

---

## 1. Objetivo, escopo e fora de escopo

**Objetivo:** a página inicial passa a ser a Home de acesso, visualmente baseada em `?route=proposta&view=detalhado`. O visitante informa **nome da empresa** e **identificador da proposta**; o backend valida contra o JSON existente. Só com validação positiva acessa a proposta e o Demo App (inclusive por URL direta).

**Escopo:** home/gate como rota padrão; endpoint de validação e credencial assinada; guard no backend (JSON, prints, Demo App); guard no frontend (só UX); link "Acessar demo app" dependente do acesso; logout/expiração/erros; **tela de login do Demo App integrada após o gate (dois níveis)**; **remoção de id/empresa do shell público**; layout (designer); docs de arquitetura; `.env.example`.

**Fora de escopo:** banco de dados **agora** (futuro: os dados válidos virão de um DATABASE, via camada de repositório, ver D1); cadastro/edição de propostas; **múltiplas versões/propostas por sessão (apenas modelagem, ver §3.3)**; alterar conteúdo do JSON; testes automatizados (só sob pedido); implementação do backend definitivo antes do ADR (§6).

## 2. Decisões tomadas (usuário)

| # | Decisão | Impacto |
|---|---|---|
| 1 | Matching **insensível** a caixa, acentos e espaços | Normalização no servidor (contrato) |
| 2 | Home/login **não exibe** id da proposta nem nome da empresa (placeholders, exemplos, ribbon, título, rodapé, erros, HTML/JS público) | Remover ribbon de `src/web/index.html`; sem valores reais em estáticos; validação por busca textual (§9). Código adicional descartado por ora (D1) |
| 3 | TTL e rate limit **ajustáveis via `.env`** | `ACCESS_TOKEN_TTL_SECONDS`, `ACCESS_TOKEN_SECRET`, `ACCESS_RATE_LIMIT_*`; §5 |
| 4 | **Uma proposta por sessão**; token/contrato preparados para **versões** | Claims `pid`+`pv`; futuro `GET /api/proposta/versoes`; nada implementado agora |
| 5 | Rate limit **5 tentativas / 10 min / IP** | Defaults das variáveis |
| 6 | Demo App **também tem tela de login** | Dois níveis de acesso (§3.6) |
| 7 | Hospedagem: **GitHub Pages (frontend) + backend Node privado** (Vercel descartado; código portável) | Ver §6.3 |
| 8 | **Agente backend** decide a execução do backend, usando o demo como referência | Agente `spool-management-by-project-backend` criado (`.github/agents/alvenius-backend.agent.md`); spike + ADR (§6.3, §11.0) ficam com ele |
| D1 | **Não** adicionar terceiro campo agora. Os dados válidos (empresa + identificador) virão futuramente de um **DATABASE** | Backend acessa a fonte só por camada de repositório (`ProposalRepository`: implementação JSON hoje, DB depois); sem leitura do JSON espalhada. Risco residual aceito (§8, §10) |
| 9 | Repositório hoje **público**, será **privado**; futuramente **domínio próprio** | Foco no que existe hoje: GitHub Pages + backend externo. Impacto em §6.4. Com domínio próprio, cookie same-site passa a ser viável |
| 10 | **Não criar tarefas** no serviço externo por ora | Tarefas **adiadas por decisão do usuário** (§10) |

## 3. Arquitetura proposta

### 3.1 Situação atual (fatos do repositório) — **histórico do diagnóstico inicial**; o estado vigente está em "Estado atual" no topo
| Fato | Evidência |
|---|---|
| Backend do demo: Node `http` puro, **um arquivo**, sem dependências/framework/`/api/**`; só serve `src/web/` + SSE `/live-reload` (`ACAO: *`); `startsWith(WEB_DIR)` frágil. Os "dados" do demo são **mocks JS no frontend** (`src/web/mocks/**`), não há backend de dados. | `src/server/index.js` (112 linhas), `package.json` |
| JSON da proposta público por symlink: `src/web/data/proposta-template.json` → `proposals/proposta-template.json`; prints idem. Campos de matching: `meta.id`, `client.name`; `meta.version` serve de `pv`. | `ls -la src/web/data` |
| SPA sem build (ES modules); `init()` só reconhece `route=proposta`, senão `login`. | `src/web/app.js` |
| `PropostaView` faz `fetch('data/proposta-template.json')` sem credencial; link "Acessar demo app" (`data-bar-home`) sem controle. | `proposta-view.js` |
| Demo = rotas internas da SPA; login mock via `sessionStorage.app_user`. Todo `.js` é público. | `app.js`, `login-view.js` |
| `src/web/index.html` tem ribbon com id da proposta e `aria-label` com id/empresa. | `index.html` linhas ~27-33 |
| `index.html` da raiz redireciona para `src/web/` (GitHub Pages). **Pages publica o repositório inteiro** (inclui `proposals/` e `docs/`). Não há `.github/workflows`. | `index.html`, `README.md` |
| Backend base existe em `src/server/index.js` (Node `http`, serve `src/web/` estático). Não havia agente backend; foi criado `spool-management-by-project-backend` (`.github/agents/alvenius-backend.agent.md`), dono de `src/server/**`, `api/**`, `middleware.js`, `.env.example` e testes de backend. `alvenius-frontend` só edita `src/web/**`. | `AGENTS.md`, `.github/copilot-instructions.md` |

**Consequência central (histórico, antes da implementação):** com JSON e `.js` do demo como estáticos públicos, guard só no frontend não protege nada. Além disso, o par esperado hoje está no JSON versionado: **qualquer um com acesso ao repositório/Pages publicado lê o par**. A proteção real exige que o conteúdo protegido **não seja publicado** no host estático (§6.4).

### 3.2 Validação (backend)
`POST /api/acesso/validar` com `{company, proposalId}` (ver contrato). Normalização insensível (decisão 1); fonte = **`ProposalRepository`** (abstração; hoje implementação JSON lida uma vez e cacheada, futuramente DATABASE; ver §3.2.1); comparação por hash + `timingSafeEqual`, avaliando todos os campos; resposta genérica única; rate limit 5/10 min/IP (configurável). Anti-enumeração: mesmo status/mensagem/tempo; mensagens sem citar campos nem refletir entrada.

### 3.2.1 Camada de repositório (D1)
Os dados válidos (empresa + identificador) e a proposta protegida virão futuramente de um DATABASE. O backend **não** lê o JSON diretamente nos handlers: toda leitura passa por uma abstração, p. ex. `ProposalRepository` (`findAccessPair`/`getProposal(pid, pv)`, assíncrona, sem expor o formato de armazenamento).
- **Hoje:** `JsonProposalRepository` (lê `proposals/proposta-template.json` uma vez, cacheia, fornece hashes normalizados).
- **Depois:** `DbProposalRepository` com a mesma interface; troca por configuração, sem alterar handlers, token ou contrato HTTP.
- A interface devolve apenas o necessário (hashes/ids), nunca o par em claro para fora do módulo.

### 3.3 Credencial e versões (decisões 3 e 4)
- Token HMAC-SHA256 (`crypto` nativo) `{v, pid, pv, cn, iat, exp, jti}`; **uma proposta por sessão**; `pv` = versão (hoje `meta.version`). Futuro: `GET /api/proposta/versoes` e `?versao=`; token com `pv`/`pvs`; clientes ignoram claims desconhecidas. **Não implementar agora.**
- Transporte atual: `Authorization: Bearer` com token em **`sessionStorage`** (cross-origin, Pages → API privada). Cookie `__Host-acesso` só como modo opcional same-origin (`ACCESS_TRANSPORT=cookie`). Ver contrato.
- TTL por `ACCESS_TOKEN_TTL_SECONDS` (padrão 8 h, absoluto, sem refresh no MVP). Segredo só por ambiente, sem default no código, rotação via `_PREV`. Revogação individual fora do MVP.
- `sessionStorage` guarda o token (nunca `localStorage`); autoridade continua no backend (HMAC + exp).

### 3.4 Guard no backend
`requireAccess(req)` antes de qualquer recurso protegido; sem credencial: `401` JSON.

| Recurso | Política |
|---|---|
| `/`, `index.html`, estilos/`app.js` do shell, home | Público, **sem id/empresa** |
| `POST validar`, `GET sessao`, `POST sair` | Públicos |
| `GET /api/proposta`, `/api/proposta/prints/**` | Protegidos |
| `/data/proposta-template.json`, `/data/prints/**` estáticos | Bloqueados (`404`) |
| Demo (`views/**`, `components/**`, `mocks/**`, estilos/assets do demo, login mock) | Protegidos; frontend usa `import()` dinâmico após sessão válida |
| `/live-reload` | Só fora de produção, sem `ACAO: *` |

### 3.5 Home sem vazamento (decisão 2)
- Remover/ocultar o ribbon e `aria-label` com id/empresa em `src/web/index.html` e `styles/demo-environment.css`; `<title>`/`meta`/rodapé neutros ("Acesso à proposta").
- Placeholders genéricos ("Nome da empresa", "Identificador da proposta"), sem exemplos reais; nenhum valor do par em HTML/JS/CSS públicos nem em respostas.
- Conteúdo com id/empresa só existe **depois** do N1, vindo de `/api/proposta`.
- Dev server atual também deve seguir a regra (o ribbon sai de `index.html`).

### 3.6 Dois níveis de acesso (decisão 6)
- **N1 — proposta/demo:** token do backend; guard obrigatório.
- **N2 — login mock do Demo App:** mantém `login-view` e `sessionStorage.app_user`; é só experiência (sem segurança real). Só aparece após N1; "Acessar demo app" com N1 válido leva ao `login` do demo (ou `menu` se já houver `app_user`); sem N1 → home.
- Sair do N2 mantém N1; sair do N1 (ou expiração) descarta também N2. O backend nunca confia em N2.

### 3.7 Logout, expiração e erros
Como antes: `POST sair`/descarte do token; `401` → toast "Seu acesso expirou" e home; erros via `payload.error` (toast + `role="alert"`), nunca stack/HTTP cru.

## 4. Fluxos
Ver [fluxo-acesso.md](./fluxo-acesso.md).

## 5. Configuração (.env) e onde fica por hospedagem (decisão 3)

`.env.example` (versionado, **sem segredos**; `.env` no `.gitignore`):
```dotenv
# Segredo HMAC (>=32 bytes). Gerar: node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
ACCESS_TOKEN_SECRET=
# ACCESS_TOKEN_SECRET_PREV=
ACCESS_TOKEN_TTL_SECONDS=28800
ACCESS_RATE_LIMIT_MAX=5          # precedência sobre RATE_LIMIT_MAX
ACCESS_RATE_LIMIT_WINDOW_SECONDS=600   # precedência sobre RATE_LIMIT_WINDOW_SECONDS
ACCESS_TRANSPORT=bearer          # bearer (Pages cross-site, atual) | cookie (same-origin futuro)
ALLOWED_ORIGINS=                 # modo bearer/cross-origin: origem do frontend, sem *
TRUST_PROXY=0
ACCESS_COOKIE_INSECURE=0         # 1 só em dev HTTP local
PORT=3000
```
| Hospedagem | Onde configurar |
|---|---|
| Local/dev | `npm run dev` (`--env-file-if-exists=.env.development`); `.env` na raiz também é lido (fora do git) |
| **GitHub Pages** | **Sem runtime**: não há segredo no Pages. Só config **pública** do frontend (`window.APP_CONFIG.apiBaseUrl`). Segredos ficam no host do backend |
| Vercel | (descartado; histórico) Project Settings → Environment Variables |
| Cloudflare Workers | `wrangler secret put` / variáveis do Worker |
| Servidor privado | `EnvironmentFile=` do systemd (ou `.env` `chmod 600`) fora do diretório publicado |

## 6. Hospedagem e backend (decisões 7 e 8)

### 6.1 Conflito honesto: GitHub Pages × validação no backend
GitHub Pages é **estático e não executa backend**. Logo, hospedando tudo no Pages: (a) não há validação nem guard no servidor; (b) JSON, prints e código do demo ficam públicos por URL (e o par esperado está legível no repositório); (c) qualquer "gate" no JS é cosmético. O requisito só é atendível com **backend externo ao Pages** que (1) valide e emita credencial e (2) **sirva o conteúdo protegido**, que deve **sair do artefato publicado no Pages** (e do repositório público, se for público; ou repositório privado, que exige plano pago para Pages).

### 6.2 Alternativas para o backend externo (frontend continua no Pages)
| Critério | A. Vercel Functions (Node) | B. Cloudflare Workers | C. Node em servidor privado/VPS | D. Qualquer um acima + token em `Authorization` (vs cookie cross-site) |
|---|---|---|---|---|
| Custo | Free tier (hobby; uso comercial exige plano pago) | Free tier generoso | VPS ~US$5/mês + manutenção | Sem custo extra |
| Complexidade | Baixa; JS/Node quase igual a `src/server` (adaptar para handlers) | Média; runtime não é Node (WebCrypto em vez de `crypto`, sem `fs`; JSON em KV/asset) | Média-alta (TLS, deploy, patches); reaproveita `src/server` quase 1:1 | Baixa; muda só o transporte |
| Segurança | Boa (TLS gerenciado, env seguras); rate limit por instância exige KV/Redis | Boa; rate limit nativo/KV/Durable Objects | Total controle; responsabilidade operacional | Evita cookies de terceiros; token acessível a JS (XSS roubaria) → CSP, TTL curto, memória apenas |
| Latência | Cold start leve; edge global | Mínima (edge, sem cold start relevante) | Região única, sem cold start | +1 header, sem impacto |
| Migração futura | **Trivial** quando o frontend também for para Vercel (vira same-origin + cookie) | Média (reescrever para Vercel/servidor) | Trivial para servidor privado; Vercel exige adaptar | Voltar a cookie `__Host-` quando same-origin |

**Cookie cross-site (`SameSite=None; Secure`) com frontend no Pages e API em outro domínio:** requer CORS com `Allow-Credentials` e origem exata; é **cookie de terceiros**, bloqueado por padrão no Safari/Firefox (ETP) e em retirada/particionado no Chrome → **inconfiável**. Mitigação parcial: domínio próprio com subdomínios (`app.` e `api.` do mesmo site registrável) torna o cookie *same-site* e viável, mas exige domínio próprio no Pages e na API.

**Foco (decisão 9):** o que existe hoje = GitHub Pages (frontend) + backend externo. Domínio próprio é futuro e não bloqueia o plano atual; quando existir, o cookie same-site (`app.`/`api.` no mesmo site registrável, ou mesma origem) torna-se viável e o transporte pode migrar de Bearer para cookie sem alterar o contrato.

### 6.3 Decisão final (ADR aceito)
**Decidido pelo usuário (ver [ADR](./adr-backend-hospedagem.md)):** backend em **servidor privado Node** (`src/server/index.js` como adaptador `http` sobre handlers puros portáveis; Vercel possível depois pelo mesmo código); frontend **público no GitHub Pages por ora** com **Bearer + CORS allowlist** (`sessionStorage`, risco XSS documentado); cookie `__Host-` quando same-origin; demo como **bundle único autenticado** (`GET /api/demo/bundle`); rate limit **5/10 min em memória** (store plugável); par/JSON atuais mantidos; **risco aceito** de Pages público + JSON versionado legíveis fora do gate (recomendação futura: tirar `proposals/` e demo do artefato público e repositório privado); TTL padrão 8 h por `.env`. O texto abaixo é o histórico da recomendação preliminar (Vercel), **substituída** por esta decisão.

**Recomendação (preliminar, superada):** **Vercel Functions (A) com transporte Bearer (D) enquanto o frontend estiver no Pages**; ao migrar o frontend para Vercel, mudar para cookie same-origin sem alterar o contrato (`ACCESS_TRANSPORT`). Razões: menor esforço (Node, quase igual ao `src/server`), baixo custo, migração futura trivial, sem dependência de cookies de terceiros. Servidor privado (C) é o destino alternativo e usa o mesmo código. Limitações a tratar: bundle do demo servido pelo backend (imports estáticos de `<script type="module">` não enviam header), imagens via `fetch`+`blob:`, rate limit com store externo.

**Spike de decisão arquitetural (pacote 11.0), agora com o agente `spool-management-by-project-backend` (criado; antes não havia dono). Tarefa na API adiada por decisão do usuário:** o agente backend investiga o backend/mocks do demo (`src/server/**`, `src/web/mocks/**`, `docs/architecture/**`), valida a recomendação e entrega relatório; o **task-board** redige `docs/architecture/home-acesso-proposta/adr-backend-hospedagem.md` a partir do relatório. Entregável: ADR com alternativa escolhida, custo, rate limit, CORS, como o conteúdo protegido sai do Pages, plano de migração e `.env.example` final. **Bloqueio de governança:** não há agente backend (§10). Sem o ADR a Fase B não inicia. (Bloqueio de governança resolvido: agente backend criado.)

### 6.4 Consequências para o repositório/Pages (decisão 9; detalhar no ADR)
- **Hoje o repositório é público:** o JSON da proposta (com o par esperado e conteúdo protegido) e **todo o histórico git** estão legíveis por qualquer pessoa, independentemente do backend. Logo, **o par esperado e o conteúdo protegido não podem ficar no artefato publicado** (Pages) **nem no repositório público**: devem residir só no backend/repositório privado/DATABASE.
- **Repositório será privado:** passa a proteger o código-fonte e o JSON, mas o **histórico já publicado permanece exposto** enquanto foi público (clones/forks/caches); considerar rotação do par e reescrita/remoção do conteúdo (fora deste plano). Pages a partir de repositório privado depende do plano GitHub; pode exigir workflow publicando apenas o shell público.
- **Domínio próprio (futuro):** cookie same-site viável (§6.2); não bloqueia o desenho atual.
- Conteúdo protegido (`proposals/**` com preços/horas, código do demo) sai do artefato do Pages e é servido só pelo backend.

## 7. Divisão por agente

| Agente | Caminhos exclusivos | Entrega |
|---|---|---|
| `alvenius-designer` | `docs/designer/home-acesso-proposta/**` | Layout da home/gate **sem id/empresa**, estados, tela de login do demo pós-gate, desktop/mobile |
| `alvenius-frontend` | `src/web/**` | Rota `home`, view do gate, cliente de API (cookie/Bearer), guard de rotas, import dinâmico do demo, login mock integrado (N2), remoção do ribbon/ids de `index.html`, logout |
| `spool-management-by-project-backend` (`alvenius-backend`) | `src/server/**`, `api/**`, `middleware.js`, `.env.example`, testes de backend (`.gitignore`/`package.json` só com aprovação do orchestrator/usuário) | Spike/ADR e depois endpoints, token, guard, rate limit, CORS |
| `spool-management-by-project-task-board` | `docs/architecture/**` | Este plano, ADR do backend a partir do relatório, atualização de `overview/flows/decisions/data-model` |

Ordem: `Designer (A) ‖ Backend spike→ADR (B0)` → Backend implementação (B) → Frontend (C, depende de A e do contrato) → Integração (D) → docs (E). Aceite do usuário antes de merge. Branches (placeholders, sem inventar JOB-ID): `docs/JOB-YYYYMMDD-NNN-home-acesso-layout`, `feat/JOB-YYYYMMDD-NNN-acesso-proposta-backend`, `feat/JOB-YYYYMMDD-NNN-home-acesso-frontend`, `docs/JOB-YYYYMMDD-NNN-home-acesso-arquitetura`. **Tarefas não serão criadas por ora (adiado por decisão do usuário).**

## 8. Segurança (OWASP)

| Risco | Controle |
|---|---|
| Enumeração | Mensagem/status/tempo únicos; sem citar campos; sem listagem |
| Brute force | 5/10 min/IP configurável, `429`+`Retry-After`, atraso mínimo ~300 ms. Serverless: store externo |
| Timing | `timingSafeEqual` em hashes; avalia todos os campos |
| Credencial | Bearer: token em `sessionStorage` (risco XSS aceito, ADR §2.9), TTL curto, CSP restritiva. Cookie (opcional): HttpOnly, Secure, SameSite=Lax, `__Host-` |
| Link compartilhável | Par `{empresa,id}` legível no link (base64url ≠ cifra); hash removido via `replaceState`; par só em memória; sem auto-submit |
| CSRF | Modo cookie: `sair` exige JSON + same-origin; Bearer não sofre CSRF clássico |
| CORS | Allowlist exata (nunca `*`); remover `*` do SSE |
| Headers | `no-store` em `/api/**`, `nosniff`, `Referrer-Policy: no-referrer`, `frame-ancestors 'none'`, CSP revisada |
| Logs | Sem empresa/id/token/IP completo |
| Vazamento do par | Nada em estáticos, erros ou respostas (decisão 2); busca textual de validação |
| Vazamento do JSON | Bloquear `/data/**`; só via API; tirar do artefato do Pages (§6.4) |
| Path traversal/symlink | `path.resolve`+`realpath` e prefixo com separador |
| DoS/Entrada | Corpo ≤2 KB, timeout, JSON em cache, tipos/tamanhos validados, nunca refletir entrada |
| Gate fraco (risco residual **aceito**, D1) | Par = segredo de baixa entropia (empresa é adivinhável). Sem terceiro campo. Mitigação: rate limit, mensagens genéricas, segredo/dados só no backend (repositório), JSON/par não expostos publicamente (§6.4) |

## 9. Critérios de aceite (descritos; executar **apenas sob pedido**)

1. `/` sem acesso mostra só a home; nunca proposta nem demo.
2. Par correto, com variações de caixa/acentos/espaços → acesso; credencial emitida.
3. Par inválido → mesma mensagem genérica, `401`.
4. `/data/**` e código do demo sem credencial → `401/404`; conteúdo protegido ausente do artefato publicado no Pages.
5. URL direta à proposta/demo sem acesso → home (FE) e `401` (BE).
6. "Acessar demo app" só com N1 válido; leva à tela de login do demo (N2); N2 sem N1 impossível.
7. Credencial expirada/adulterada → sem acesso; mensagem de expiração.
8. Logout N1 encerra N1+N2; logout N2 mantém N1.
9. Erros via `payload.error` (toast + inline).
10. Segredo só por ambiente; `.env.example` sem segredos; TTL/rate limit configuráveis (alterar `.env` muda o comportamento).
11. **Rate limit:** 6ª tentativa em 10 min/IP → `429`+`Retry-After`.
12. **Sem vazamento:** busca textual por `<ID>` e `<EMPRESA>` (e variações normalizadas) em `src/web/**`, `index.html` raiz e artefato publicado, e em respostas de `validar`/erros → nenhuma ocorrência (ribbon removido).
13. Token contém `pid`+`pv`; contrato lista `versoes` como futuro (não implementado).
14. Layout conforme designer (1897×989 e 360×740).
15. ADR `adr-backend-hospedagem.md` aprovado antes da implementação do backend.

| Critério | Método (descrito) |
|---|---|
| 1, 5, 6, 14 | Manual no navegador |
| 2, 3, 7, 8, 11, 13 | `curl` em `validar`/`sessao`/`sair`, token adulterado/expirado, rajada |
| 4, 12 | `curl` sem credencial; `grep` do par em arquivos e respostas |
| 10, 15 | Revisão de diff/ADR e busca por segredos |

## 10. Pendências e decisões em aberto

**D1 — decidida pelo usuário:** **não** adicionar terceiro campo agora. Os dados válidos (empresa + identificador) virão futuramente de um DATABASE; o backend os acessa por `ProposalRepository` (§3.2.1). **Risco residual aceito:** o par é segredo fraco (empresa é adivinhável). Mitigações: rate limit, mensagem genérica única, segredo/dados só no backend e não-exposição do JSON público (§6.4, §8). Reavaliar o código/PIN se o risco deixar de ser aceitável.

**Governança (backend): parcial.** O agente `spool-management-by-project-backend` (`.github/agents/alvenius-backend.agent.md`) existe, mas `.github/prompts/backend.prompt.md` **não existe** (pendência registrada em `governanca-papeis-agentes.md`; fora do escopo de `docs/architecture/**`).

**Tarefas na API externa: adiado por decisão do usuário** (não criar por ora; ao retomar, informar servidor HTTP e confirmar payload).

**Outras pendências:**
- Repositório hoje público, será privado; domínio próprio no futuro (§6.4). Pendente: plano GitHub para Pages privado e tratamento do histórico já exposto (rotação do par/conteúdo).
- Riscos técnicos: servidor monolítico sem testes; `proposta-view.js` ~3000 linhas (mudanças cirúrgicas); `app.js` importa views estaticamente (refatorar para dinâmico); quebra de links antigos (`?route=proposta`); rate limit em memória é por processo.

## 11. Pacote mínimo de delegação por agente

### 11.0 Backend — spike de decisão (dono: `spool-management-by-project-backend`; tarefa na API adiada por decisão do usuário)
- **Objetivo:** decidir a melhor execução do backend para o gate com frontend no Pages, usando o backend do demo como referência; entregar **relatório** (o task-board escreve o ADR `adr-backend-hospedagem.md`).
- **Fontes:** `src/server/index.js`, `src/web/mocks/**`, `src/web/app.js`, `docs/architecture/**`, este diretório (§6), `proposals/proposta-template.json` (somente campos de matching).
- **Permitido:** leitura; escrita nenhuma (relatório na resposta). **Excluído:** código, `docs/**`.
- **Conteúdo do relatório:** alternativa escolhida vs. A–D (§6.2), custos, rate limit, CORS, transporte, como remover conteúdo protegido do Pages, bundle do demo, plano de migração, `.env.example` final, riscos.
- **Aceite:** recomendação justificada e aprovada pelo usuário. **Validações:** nenhuma de execução.

### 11.1 `alvenius-designer`
- **Escopo:** layout conceitual da home/gate **sem id/empresa** (nem em placeholder/ribbon/título/rodapé): card com "Nome da empresa" e "Identificador da proposta" (sem campo extra: D1), botão "Acessar", estados vazio/carregando/erro genérico/rate limit (contagem)/expirado; tela de login do demo após o gate (relação N1→N2); botão "Sair do acesso"; desktop e mobile; foco/teclado/leitor de tela.
- **Fontes:** `docs/designer/proposta_ambiente_apresentacao/**`, `docs/designer/proposta_view_planejamento.md`, `src/web/styles/proposta.css`, este plano. **Permitido:** `docs/designer/home-acesso-proposta/**`. **Excluído:** `src/**`, `docs/architecture/**`.
- **Aceite:** README+wireframes+tokens com estados e viewports 1897×989/360×740; textos compatíveis com o contrato. **Retorno:** arquivos, decisões, pontos para o frontend.

### 11.2 Backend (implementação; após ADR)
- **Escopo:** `contrato-api.md` (validação insensível, token `pid`+`pv`, transporte cookie/Bearer, guard, bloqueio de estáticos, rate limit 5/10 min configurável, CORS allowlist, headers, `.env.example`).
- **Fontes:** `src/server/index.js`, ADR, contrato. **Permitido:** `src/server/**`, `.env.example`, `.gitignore`, `package.json` (scripts; sem dependências novas sem aprovação), artefatos do host escolhido. **Excluído:** `src/web/**`, `docs/**`, conteúdo do JSON.
- **Dependências:** ADR; D1 decidida (sem terceiro campo); acesso a dados via `ProposalRepository`. **Aceite:** critérios 2-5, 7, 8, 10, 11, 13. **Retorno:** diff, variáveis, execução, limitações.

### 11.3 `alvenius-frontend`
- **Escopo:** rota `home` padrão; `home-acesso-view.js`; cliente de API com `API_BASE_URL` pública e transporte cookie/Bearer (token em memória); guard em `init()`/`navigateTo`/`hashchange`; `PropostaView.loadData` via `/api/proposta`; import dinâmico do demo; link `data-bar-home` → login do demo (N2) só com N1; **remover ribbon/`aria-label`/título com id ou empresa de `index.html` e CSS**; logout N1/N2; `payload.error` → toast+inline; cache UX sem token.
- **Fontes:** `app.js`, `proposta-view.js`, `login-view.js`, `index.html`, `components/toast.js`, layout do designer, contrato. **Permitido:** `src/web/**`. **Excluído:** `src/server/**`, `docs/**`, `proposals/**`.
- **Aceite:** critérios 1, 5, 6, 8, 9, 12 (parte frontend), 14. **Retorno:** diff, rotas, evidências visuais, pendências.

### 11.4 `spool-management-by-project-task-board`
- **Escopo:** manter este plano; **escrever `adr-backend-hospedagem.md`** a partir do relatório do backend; ao fim atualizar `overview.md`, `flows.md`, `decisions.md`, `data-model.md`; criar tarefas na API somente após servidor informado e payload confirmado.
- **Permitido:** `docs/architecture/**`. **Excluído:** código e designer. **Aceite:** docs coerentes com o aprovado/implementado.
