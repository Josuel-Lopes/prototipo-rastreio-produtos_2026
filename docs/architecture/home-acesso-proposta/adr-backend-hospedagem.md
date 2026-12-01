# ADR: hospedagem e arquitetura do backend de acesso à proposta

Status: **aceito** (decisões do usuário, a partir do spike do agente backend). Dono: `spool-management-by-project-task-board`. Implementação: agente backend (ainda não iniciada).

Convenção: `<EMPRESA>`/`<ID>` são placeholders; nenhum valor real do par aparece neste documento.

## 1. Contexto
- O gate exige validação e guard **no backend**; GitHub Pages é estático (ver README §6.1).
- O backend base (`src/server/index.js`) é um servidor estático monolítico, sem rotas de API. Problemas observados no spike:
  - **Path guard frágil:** compara prefixo sem `path.sep` (ex.: `/x` vs `/x-outro`) e não trata decode de `%2e`/`%2f`.
  - **MIME mínimo** (poucos tipos).
  - **Sem rotas de API** nem live-reload restrito a dev.
- Usuário decidiu hospedar o backend em servidor privado e manter o frontend no GitHub Pages por ora.

## 2. Decisão
1. **Backend em servidor privado (Node).** `src/server/index.js` vira um **adaptador Node `http`** sobre **handlers puros e portáveis** (entrada: requisição normalizada; saída: `{status, headers, body}`). Migrar para Vercel Functions no futuro é possível reutilizando os mesmos handlers (novo adaptador apenas).
2. **Frontend público no GitHub Pages por ora**, cross-site → transporte **Bearer** (`ACCESS_TRANSPORT=bearer`) com **CORS por allowlist** (`ALLOWED_ORIGINS`, sem `*`, sem `Allow-Credentials`).
3. Quando o servidor privado servir o frontend (ou houver domínio próprio same-site): **cookie `__Host-acesso`** same-origin (`ACCESS_TRANSPORT=cookie`), mesmo contrato HTTP.
4. **Demo app como bundle único autenticado:** `GET /api/demo/bundle`; o frontend faz `fetch` com `Authorization` + `Blob` + `import()` (imports estáticos de `<script type="module">` não enviam header).
5. **Rate limit 5 tentativas / 10 min por IP, em memória.** Servidor privado de 1 processo: o limite vale integralmente. Interface de **store plugável** (`rate-limit/index` + `memory-store`) para Upstash/Redis se houver múltiplas instâncias/serverless.
6. **Par e JSON atuais mantidos como válidos** (sem rotação agora).
7. **`ProposalRepository`** (`proposal-repository` contrato; `json-proposal-repository` hoje; DB depois). Handlers nunca leem o JSON diretamente.
8. **TTL do token:** `ACCESS_TOKEN_TTL_SECONDS` padrão **28800 (8 h)**, ajustável por `.env` (limites 300–604800). **Segredo só em variável de ambiente**, sem default no código; produção não sobe sem `ACCESS_TOKEN_SECRET`.
9. **Armazenamento do token no frontend (modo Bearer): `sessionStorage`**, aceito para sobreviver ao F5. **Risco XSS documentado:** script injetado lê o token. Mitigações: TTL, CSP restritiva no shell, sem HTML dinâmico não sanitizado, token por aba (não persiste ao fechar a aba), sem revogação no MVP. Em modo cookie (`HttpOnly`) o frontend não guarda token.

## 3. Alternativas consideradas
| Alternativa | Resultado |
|---|---|
| Vercel Functions + Bearer (recomendação preliminar do README) | **Adiada**: possível depois pelo mesmo código (handlers puros); rate limit exigiria store externo |
| Cloudflare Workers | Descartada: runtime não-Node, reescrita (WebCrypto, sem `fs`) |
| Cookie cross-site `SameSite=None` | Descartada: cookie de terceiros bloqueado/particionado |
| **Servidor privado Node** | **Escolhida**: reaproveita `src/server`, controle total, rate limit em memória efetivo |

Custos/responsabilidades: VPS/servidor (~US$5/mês se novo), TLS, deploy, patches, backup, `EnvironmentFile=`/`.env` `chmod 600` fora do diretório publicado.

## 4. Estrutura proposta
```
src/server/
  index.js                 adaptador Node http (path guard corrigido; live-reload só em dev)
  app.js                   router (método+rota → handler)
  config.js                leitura/validação de env
  http/                    helpers: JSON, CORS, cabeçalhos de segurança, leitura de corpo (limite)
  handlers/
    validar  sessao  sair  proposta  prints  demo-bundle
  auth/
    token (HMAC-SHA256, exp, _PREV)  normalize  guard
  rate-limit/
    index  memory-store
  repositories/
    proposal-repository  json-proposal-repository
  private/                 conteúdo protegido (proposta, prints, demo) fora do artefato público
```
Ordem de implementação: `config`/`.env.example` → `normalize`/`token` → `repositories` → `rate-limit` → `http`/`guard` → `handlers` → `app.js` → `index.js` → `demo-bundle`.

Correções obrigatórias no `index.js`: resolver caminho com `path.resolve` após decode (rejeitar `%2e`, `%2f`, `\0`, `..`), validar prefixo com `root + path.sep`, tabela MIME completa (js/mjs, css, html, json, svg, png/jpg/webp, woff2…), `X-Content-Type-Options: nosniff`, live-reload só com `NODE_ENV!=production`.

## 5. Como o conteúdo protegido sai do Pages
`proposals/**`, `data/prints/**` e código do demo são servidos **somente** por `/api/proposta`, `/api/proposta/prints/*` e `/api/demo/bundle` (guard). Prints no frontend: `fetch` com header + `blob:` URL. URLs estáticas desses caminhos: `404` no backend.

## 6. Risco aceito (registro)
O usuário **aceitou** que, com **Pages público + JSON versionado** em repositório público, a proposta, o par esperado (`<EMPRESA>`/`<ID>`) e o código do demo permanecem **legíveis fora do gate** (artefato do Pages e histórico git). O gate protege o acesso pela aplicação, não o conteúdo já publicado.

**Recomendação futura:** (a) retirar `proposals/` e o demo do artefato público do Pages (publicar só o shell); (b) tornar o repositório privado; (c) rotacionar o par e tratar o histórico (reescrita/remoção) quando o risco deixar de ser aceitável; (d) mover dados para DB via `ProposalRepository`.

## 7. `.env.example` final (sem segredos)
```dotenv
ACCESS_TOKEN_SECRET=              # >=32 bytes, obrigatório em produção
# ACCESS_TOKEN_SECRET_PREV=       # rotação futura
ACCESS_TOKEN_TTL_SECONDS=28800    # 8 h; 300–604800
ACCESS_RATE_LIMIT_MAX=5
ACCESS_RATE_LIMIT_WINDOW_SECONDS=600
ACCESS_TRANSPORT=bearer           # bearer (Pages) | cookie (same-origin)
ALLOWED_ORIGINS=                  # origem do Pages, sem *
TRUST_PROXY=0                     # 1 atrás de proxy reverso (nginx/Caddy)
ACCESS_COOKIE_INSECURE=0          # 1 só em dev HTTP
PORT=3000
```

## 8. Plano de migração
1. Agora: Pages (Bearer) → servidor privado.
2. Servidor privado serve o frontend ou domínio próprio same-site → `ACCESS_TRANSPORT=cookie`; remover `API_BASE_URL` cross-origin.
3. Opcional: Vercel via novo adaptador sobre os mesmos handlers + store externo de rate limit.
4. DB: nova implementação de `ProposalRepository`, sem mudar contrato HTTP.

## 9. Pendências para o frontend
- `config.js` **público** com `API_BASE_URL` (sem segredos).
- Cliente de API: token em `sessionStorage` (decisão §2.9) e header `Authorization: Bearer`; descartar no logout/expiração/401.
- Prints via `fetch` + `blob:` URL (revogar ao desmontar).
- `app.js` com **import dinâmico** das views e do demo (via `/api/demo/bundle`: `fetch` + `Blob` + `import()`).
- Remover id/empresa do shell público (já no plano).

## 10. Consequências
- (+) Rate limit efetivo, controle total, mesmo código portável.
- (−) Responsabilidade operacional (TLS, patches); token em `sessionStorage` exposto a XSS; conteúdo público legível (risco aceito, §6); rate limit perde estado no restart.
