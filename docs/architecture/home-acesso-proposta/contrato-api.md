# Contrato da API: acesso à proposta

Status: **implementado** (`src/server/**`), decisões do usuário incorporadas. Respostas JSON com `Cache-Control: no-store`. Erros: `{"error":"<mensagem>"}`.

## Rotas
| Método | Rota | Acesso | Handler |
|---|---|---|---|
| POST | `/api/acesso/validar` | público (rate limit) | `handlers/validar.js` |
| GET | `/api/acesso/sessao` | público | `handlers/sessao.js` |
| POST | `/api/acesso/sair` | público | `handlers/sair.js` |
| GET | `/api/proposta` | protegido | `handlers/proposta.js` |
| GET | `/api/proposta/prints/*` | protegido | `handlers/prints.js` |
| GET | `/api/demo/bundle` | protegido | `handlers/demo-bundle.js` |

> Convenção: este documento usa `<EMPRESA>` e `<ID>` como placeholders. Nenhum valor real do par esperado deve aparecer em docs públicos, exemplos, mensagens de erro ou arquivos estáticos.

## Modos de transporte da credencial
O contrato é o mesmo; muda só como o token viaja (decisão final no ADR `adr-backend-hospedagem.md`, ver README §6).

| Modo | Quando | Como |
|---|---|---|
| **A. Cookie** (same-origin) | Opcional (`ACCESS_TRANSPORT=cookie`): frontend e API na mesma origem (servidor privado, dev local) | `Set-Cookie: __Host-acesso=<token>; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=<ttl>` |
| **B. Bearer** (cross-origin) — **modo atual** | Frontend no GitHub Pages, API em servidor privado (ADR) | `validar` devolve `token` no corpo; frontend guarda em **`sessionStorage`** (sobrevive ao F5; risco XSS documentado no ADR §2.9) e envia `Authorization: Bearer <token>`; CORS com allowlist |
| C. Cookie cross-site `SameSite=None; Secure` | Não recomendado | Bloqueado/particionado por Safari, Firefox (ETP) e Chrome (cookies de terceiros) |

No modo B o servidor **não** emite `Set-Cookie`; no modo A o corpo **não** inclui `token`. O guard aceita o modo configurado (`ACCESS_TRANSPORT=cookie|bearer`).

## Variáveis de ambiente (ver `.env.example` no README §5)
| Nome | Obrigatória | Descrição |
|---|---|---|
| `ACCESS_TOKEN_SECRET` | sim (produção) | Segredo HMAC ≥32 bytes. Sem default no código; servidor não sobe sem ele em produção |
| `ACCESS_TOKEN_SECRET_PREV` | não | Segredo anterior (rotação) |
| `ACCESS_TOKEN_TTL_SECONDS` | não | Padrão `28800` (8 h). Ajustável; limites aceitos 300–604800 |
| `ACCESS_RATE_LIMIT_MAX` | não | Padrão `5` tentativas (1–1000). **Tem precedência** sobre `RATE_LIMIT_MAX` (fallback legado) |
| `ACCESS_RATE_LIMIT_WINDOW_SECONDS` | não | Padrão `600` (10 min), por IP (1–86400). **Precedência** sobre `RATE_LIMIT_WINDOW_SECONDS` |
| `ACCESS_TRANSPORT` | não | `bearer` (atual, Pages cross-site) ou `cookie` (same-origin) |
| `ALLOWED_ORIGINS` | modo B | Lista separada por vírgula (ex.: origem do Pages). Sem `*` |
| `ACCESS_COOKIE_INSECURE` | não | `1` só em dev HTTP local |
| `TRUST_PROXY` | não | Confiar em `X-Forwarded-For` (necessário atrás de proxy reverso) |
| `PORT` | não | Padrão 3000 |

Dev: `npm run dev` = `node --watch --env-file-if-exists=.env.development src/server/index.js`. Produção: `npm start`. Sem `ACCESS_TOKEN_SECRET` fora de produção, o servidor gera segredo efêmero.

## Matching (decisão 1: insensível)
Servidor normaliza empresa (trim, NFD sem diacríticos, minúsculas, colapso de espaços) e identificador (sem espaços/maiúsculas, também sem diacríticos). Os valores esperados vêm de `ProposalRepository` (abstração; implementação JSON hoje, DB depois; handlers nunca leem o JSON). Compara SHA-256 dos normalizados com `timingSafeEqual`, avaliando sempre todos os campos.

**Aliases da empresa** (`companyAliases()` em `src/server/auth/normalize.js`): aceita o **nome completo** (ex.: "Alvenius Tubos e Conexões") ou o **primeiro nome** (ex.: "Alvenius"), este só se tiver **≥ 3 caracteres** e for diferente do nome completo. Ambos insensíveis a caixa, acentos e espaços extras. Prefixos parciais do nome ("Alve") e palavras do meio ("Tubos") → `401`. O identificador continua exigindo correspondência exata (normalizada).

## POST /api/acesso/validar
Request (`application/json`, corpo ≤ 2 KB):
```json
{ "company": "<EMPRESA digitada>", "proposalId": "<ID digitado>" }
```
(D1: **sem** terceiro campo/`accessCode` por ora. Os dados válidos vêm de `ProposalRepository`: JSON hoje, DATABASE no futuro; sem mudança no contrato HTTP.)

| Status | Quando | Corpo |
|---|---|---|
| 200 | Par válido | Modo A: `{"ok":true,"expiresAt":"<ISO>"}` + `Set-Cookie`. Modo B: `{"ok":true,"token":"<token>","expiresAt":"<ISO>"}` |
| 400 | Corpo inválido, campo não-string, vazio ou > limite (120/40) | `{"error":"Informe os dados de acesso."}` |
| 401 | Par não confere (qualquer combinação) | `{"error":"Dados de acesso inválidos."}` |
| 415 | Content-Type não JSON | `{"error":"Formato de requisição não suportado."}` |
| 429 | Mais de 5 tentativas/10 min/IP | `{"error":"Muitas tentativas. Tente novamente em instantes."}` + `Retry-After` |
| 503 | Fonte de dados (repositório) indisponível | `{"error":"Serviço temporariamente indisponível."}` |
| 500 | Erro interno | `{"error":"Erro interno. Tente novamente."}` |

**Rate limit / 429:** por IP, janela e máximo por `ACCESS_RATE_LIMIT_*` (padrão 5/600 s). No `429` o servidor envia `Retry-After`. O frontend grava só o instante final em `sessionStorage` (`acesso_bloqueio_ate`), desabilita o formulário com contagem regressiva e reaplica o bloqueio após F5; sem `Retry-After` legível (CORS) usa 600 s. É UX; a autoridade é o servidor.

**Não vazamento (decisão 2):** nenhuma resposta (sucesso ou erro) contém, reflete ou sugere `<EMPRESA>`/`<ID>`; mensagens não citam "empresa" nem "identificador" individualmente; `validar` **não** devolve `proposalId`, nome ou dados da proposta.

## Token (uma proposta por sessão; preparado para versões)
`base64url(JSON{v,pid,pv,cn,iat,exp,jti}).base64url(HMAC-SHA256)`
- `pid`: id da proposta; `pv`: **versão** da proposta (hoje fixa = `meta.version` do JSON); `cn`: hash curto da empresa normalizada; `exp = iat + ACCESS_TOKEN_TTL_SECONDS`.
- Uma proposta por sessão: o token carrega exatamente um par `pid`+`pv`.
- `pid`/`pv` ficam **dentro do token assinado** (não vão em claro em respostas públicas); sem dados da proposta.
- **Futuro (não implementar agora):** `GET /api/proposta/versoes` (lista versões autorizadas ao `pid`) e `GET /api/proposta?versao=<pv>`; token com `pv` ou lista `pvs`. O campo `v` do token versiona o formato; leitores devem ignorar claims desconhecidas.

## GET /api/acesso/sessao
Público; sem I/O.
- 200 válido: `{"authenticated":true,"expiresAt":"<ISO>"}`
- 200 sem credencial/inválida/expirada: `{"authenticated":false,"reason":"none|expired|invalid"}` (modo A limpa cookie inválido)

## POST /api/acesso/sair
Modo A: exige `Content-Type: application/json` e `Origin`/`Sec-Fetch-Site` same-origin; `200 {"ok":true}` + cookie `Max-Age=0`; `403 {"error":"Origem não permitida."}`. Modo B: logout é do cliente (descarta o token); endpoint opcional devolve `200`. Sem revogação no MVP.

## GET /api/proposta (protegido)
Substitui o fetch direto do JSON. `200` JSON da proposta do `pid`(+`pv`) do token; `401 {"error":"Acesso não autorizado."}`; `503`. Prints: `GET /api/proposta/prints/<caminho>` (protegido). No modo B, imagens exigem `fetch` com header + `blob:` URL (tag `<img>` não envia `Authorization`).

## Recursos protegidos do Demo App
`views/**`, `components/**`, `mocks/**`, estilos/assets do demo (lista em `src/server/guard.js`): sem credencial → `401` JSON (ou `302 /` em navegação HTML, modo A). Modo B: servidos por **`GET /api/demo/bundle`** (protegido; bundle único carregado via `fetch` com `Authorization` + `Blob` + `import()`), conforme ADR. `/data/proposta-template.json` e `/data/prints/**` por URL estática: `404`.

## Link compartilhável (somente frontend)
Não há endpoint: o link `?route=proposta#acesso=<base64url JSON {empresa,id}>` só pré-preenche o gate (ver `fluxo-acesso.md` §Link compartilhável). A validação segue por `POST /api/acesso/validar`. O par fica no fragmento (não vai ao servidor/logs), mas é **legível** por quem tiver o link.

## Níveis de acesso (decisão 6)
- **Nível 1 — acesso à proposta/demo:** token deste contrato. Guard no backend em tudo que é protegido.
- **Nível 2 — login do Demo App:** mock (`login-view`, `sessionStorage.app_user`), **sem autoridade de segurança**, só experiência. Só é alcançável após nível 1 válido; sem nível 1 o código do login mock nem é entregue. Backend não valida o nível 2.

## CORS (modo B)
`Access-Control-Allow-Origin` = origem exata da allowlist (nunca `*`), `Allow-Headers: Authorization, Content-Type`, `Allow-Methods: GET, POST, OPTIONS`, `Vary: Origin`, preflight `204`; sem `Allow-Credentials` (não há cookie).

## Observações
- Risco residual aceito (D1): o par é segredo fraco; mitigado por rate limit, mensagens genéricas, segredo no backend e JSON não exposto publicamente.
- Domínio próprio futuro: cookie same-site viável (modo A com API em subdomínio do mesmo site).
- Normalização só no servidor.
- Logs: apenas evento + timestamp + IP truncado.
- Rate limit em memória por processo: no servidor privado (1 processo) vale integralmente; store plugável (Upstash/Redis) se houver serverless/múltiplas instâncias; ver ADR.
- Risco aceito pelo usuário: Pages público + JSON versionado legíveis fora do gate (ADR §6).
