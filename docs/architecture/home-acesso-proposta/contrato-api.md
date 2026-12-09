# Contrato da API: acesso à proposta

Status: **implementado** (`src/server/**`) para o fluxo base; **contrato formalizado** para múltiplas versões de proposta e vínculo com build do app (`GET /api/proposta/versoes` e `?versao=<pv>`). Respostas JSON com `Cache-Control: no-store`. Erros: `{"error":"<mensagem>"}`.

## Rotas
| Método | Rota | Acesso | Handler | Status |
|---|---|---|---|---|
| POST | `/api/acesso/validar` | público (rate limit) | `handlers/validar.js` | implementado |
| GET | `/api/acesso/sessao` | público | `handlers/sessao.js` | implementado |
| POST | `/api/acesso/sair` | público | `handlers/sair.js` | implementado |
| GET | `/api/proposta/versoes` | protegido | `handlers/versoes.js` (ou `handlers/proposta.js`) | contrato formalizado |
| GET | `/api/proposta` (`?versao=<pv>`) | protegido | `handlers/proposta.js` | implementado (base) / versionamento formalizado |
| GET | `/api/proposta/prints/*` (`?versao=<pv>`) | protegido | `handlers/prints.js` | implementado (base) / versionamento formalizado |
| GET | `/api/demo/bundle` (`?versao=<pv>`) | protegido | `handlers/demo-bundle.js` | implementado (base) / versionamento formalizado |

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

**Não vazamento (decisão 2):** nenhuma resposta (sucesso ou erro) contém, reflete ou sugere `<EMPRESA>`/`<ID>`; mensagens não citam "empresa" nem "identificador" individualmente; `validar` **não** devolve `proposalId`, nome, dados da proposta, lista de versões (`versions`), versão padrão nem `appBuild`. Nenhuma informação de versionamento ou build é exposta no gate (`/api/acesso/validar` ou `/api/acesso/sessao`).

## Token (uma proposta por sessão; suporte a múltiplas versões)
`base64url(JSON{v,pid,pv,cn,iat,exp,jti}).base64url(HMAC-SHA256)`
- `pid`: id da proposta; `pv`: **versão padrão/inicial** da proposta na sessão (hoje = `meta.version` da versão padrão no repositório); `cn`: hash curto da empresa normalizada; `exp = iat + ACCESS_TOKEN_TTL_SECONDS`.
- Uma proposta por sessão: o token autoriza exatamente um `pid`. Com o suporte a múltiplas versões, o portador do token pode consultar apenas as versões pertencentes ao `pid` do token.
- `pid`/`pv` ficam **dentro do token assinado** (não vão em claro em respostas públicas); sem dados da proposta.
- O campo `v` do token versiona o formato; leitores devem ignorar claims desconhecidas (ex.: futura claim `pvs` caso haja restrição granular a um subconjunto de versões).

## GET /api/acesso/sessao
Público; sem I/O.
- 200 válido: `{"authenticated":true,"expiresAt":"<ISO>"}`
- 200 sem credencial/inválida/expirada: `{"authenticated":false,"reason":"none|expired|invalid"}` (modo A limpa cookie inválido)

## POST /api/acesso/sair
Modo A: exige `Content-Type: application/json` e `Origin`/`Sec-Fetch-Site` same-origin; `200 {"ok":true}` + cookie `Max-Age=0`; `403 {"error":"Origem não permitida."}`. Modo B: logout é do cliente (descarta o token); endpoint opcional devolve `200`. Sem revogação no MVP.

## Regras comuns de versionamento (`?versao=<pv>`)
- **Regra arquitetural — `PROP-YYYY-NNN` como referência base (isolamento estrito por `proposalId`):** cada proposta (`PROP-YYYY-NNN`, ex.: `PROP-2026-011`, `PROP-2026-012`) possui seu próprio escopo de versionamento e **só pode listar e resolver seu próprio versionamento** — **nunca** as versões de outras propostas.
- **Escopo estrito ao `pid` no backend:** todos os endpoints versionados (`/api/proposta/versoes`, `/api/proposta`, `/api/proposta/prints/*` e `/api/demo/bundle`) extraem `pid` (`proposalId`) e `pv` padrão exclusivamente do token autenticado. Nenhuma combinação de `?versao=<pv>` ou caminho pode acessar recursos de outro `proposalId`.
- **Isolamento em requisições autenticadas:** uma requisição autenticada para `PROP-2026-012` só lista e resolve versões pertencentes a `PROP-2026-012`. Qualquer tentativa de acessar uma versão de outra proposta (ex.: `PROP-2026-011`) em `/api/proposta`, `/api/proposta/prints/*` ou `/api/demo/bundle` retorna **`404`** (`{"error":"Versão não encontrada."}` ou `{"error":"Recurso não encontrado."}` em prints), sem diferenciar se a versão inexiste ou pertence a outro `proposalId`.
- **Retrocompatibilidade integral:** quando `?versao` é omitido ou vazio, o servidor resolve usando `claims.pv` do token (ou a versão padrão/aprovada do `pid`). Clientes legados continuam funcionando sem nenhuma alteração.
- **Formato de `<pv>`:** string curta alfanumérica segura, validada por `/^[a-zA-Z0-9._-]{1,32}$/` (sem `/`, `\`, `..` ou caracteres de controle). Se `<pv>` violar o formato → `400 {"error":"Parâmetro de versão inválido."}`.
- **Versão inexistente ou não pertencente ao `pid`:** retorna `404 {"error":"Versão não encontrada."}`, sem diferenciar se a versão inexiste ou pertence a outro `pid`.
- **Preservação da versão atual aprovada:** layout, campos e dados da versão atual aprovada não sofrem alterações destrutivas; metadados de build (`meta.appBuild`) são estritamente aditivos e opcionais.

## GET /api/proposta/versoes (protegido)
Lista as versões autorizadas **exclusivamente** para o `proposalId` (`pid`, no formato `PROP-YYYY-NNN`) do token autenticado, incluindo o vínculo de cada versão com o respectivo build da aplicação (`appBuild`). Uma sessão autenticada para `PROP-2026-012`, por exemplo, recebe apenas as versões de `PROP-2026-012` — nunca versões de `PROP-2026-011` ou de qualquer outra proposta.

**Resposta `200 OK`** (`application/json`, `Cache-Control: no-store`):
```json
{
  "proposalId": "<ID>",
  "defaultVersion": "1.2",
  "versions": [
    {
      "version": "1.2",
      "label": "v1.2 (Atual)",
      "isDefault": true,
      "status": "aprovada",
      "date": "2026-11-25",
      "appBuild": {
        "version": "0.6.0",
        "url": "?route=app-demo&versao=1.2",
        "bundlePath": "/api/demo/bundle?versao=1.2",
        "target": "_self"
      }
    }
  ]
}
```

**Campos do contrato (Backend e Frontend):**
- **Envelope raiz:**
  - `versions` (**obrigatório**, `Array<VersionEntry>`): lista ordenada das versões autorizadas ao `pid` (mínimo 1 item para proposta válida).
  - `proposalId` (opcional, `string`): `pid` autenticado (seguro após N1).
  - `defaultVersion` (opcional, `string`): identificador da versão padrão; se omitido, o cliente deriva do item com `isDefault: true` (ou do primeiro item).
  - *Compatibilidade no cliente:* o frontend deve aceitar tanto o envelope `{ proposalId?, defaultVersion?, versions: [...] }` quanto o array enxuto `[{ version, label, isDefault, appBuild }]`.
- **Cada item `VersionEntry`:**
  - `version` (**obrigatório**, `string`): identificador único da versão no `pid` (ex.: `"1.2"`, `"2.0"`), compatível com `/^[a-zA-Z0-9._-]{1,32}$/`.
  - `label` (**obrigatório**, `string`): rótulo exibido no seletor da proposta (ex.: `"v1.2 (Atual)"`).
  - `isDefault` (**obrigatório**, `boolean`): marca a versão padrão/aprovada (exatamente um item `true`; se nenhum, assume o primeiro).
  - `appBuild` (opcional, `object | null`): vínculo da proposta/versão com o build da aplicação. Quando omitido ou `null`, aplica-se o fallback para o build padrão (`?route=app-demo` / `/api/demo/bundle`):
    - `url` (**obrigatório** quando `appBuild` presente, `string`): destino do link **"Acessar demo app"** — pode ser rota interna (`?route=app-demo&versao=<pv>`) ou URL externa/estática dedicada ao build daquela versão.
    - `version` (opcional, `string`): versão legível do build/app vinculado (ex.: `"3.0.0"`).
    - `bundlePath` (opcional, `string`): caminho da API para o bundle protegido quando carregado via shell (padrão: `/api/demo/bundle?versao=<pv>`).
    - `target` (opcional, `"_self" | "_blank"`, padrão `"_self"`): alvo de abertura do link; URLs externas devem abrir com `rel="noopener noreferrer"`.
  - `status` (opcional, `string`): estado editorial da versão (ex.: `"aprovada"`, `"revisao"`, `"arquivada"`).
  - `date` (opcional, `string` ISO `YYYY-MM-DD`): data da versão.

| Status | Quando | Corpo |
|---|---|---|
| 200 | Token válido e versões resolvidas para o `pid` | Envelope `{ proposalId, defaultVersion, versions }` |
| 401 | Sem credencial, token inválido ou expirado | `{"error":"Acesso não autorizado."}` |
| 503 | Repositório indisponível | `{"error":"Serviço temporariamente indisponível."}` |

## GET /api/proposta e GET /api/proposta?versao=<pv> (protegido)
Substitui o fetch direto do JSON. Obtém a proposta via `ProposalRepository` para o `pid` do token.
- **Sem `?versao`** (retrocompatibilidade): retorna o JSON da versão indicada por `claims.pv` (ou versão padrão do `pid`).
- **Com `?versao=<pv>`**: valida o formato de `<pv>` e retorna o JSON da versão `<pv>` pertencente ao `pid` do token.
- **Vínculo aditivo opcional (`meta.appBuild`):** o JSON de uma proposta/versão pode incluir opcionalmente `meta.appBuild` com o mesmo formato de `appBuild` descrito em `GET /api/proposta/versoes`. Se ausente, o cliente usa o `appBuild` do manifesto/endpoint de versões ou o fallback padrão.
- **Perfil de versão aditivo opcional (`meta.versionProfile`):** o JSON de uma versão pode incluir `meta.versionProfile` para orientar a renderização modular (proposta em tela e exportação PDF) sem alterar a estrutura da versão aprovada (`v1.2`, onde o campo é opcional com fallback implícito para o layout aprovado):
  - `layout` (`"summary" | "detailed"`): define se a proposta utiliza o layout executivo/resumido da `v1.2` (`summary`) ou o layout detalhado das versões históricas (`detailed`).
  - `testsMode` (`"consolidated" | "per-phase"`): define se os testes/ajustes/deploy são exibidos e calculados de forma consolidada na Fase 11 (`consolidated`, ex.: `v1.2` e `v1.0`) ou distribuídos por fase (`per-phase`, ex.: Fases 8, 10, 12 e 14 em `v1.1` e `v0.9`).
  - `scenario` (`string`): identificador do cenário comercial/técnico da versão (ex.: `"approved-lean"`, `"expanded"`, `"lean-v2"`, `"initial"`).
  - `hasSummaryView` (`boolean`): indica se a visão resumida (`summaryView` + `outOfScopeNotice`) deve ser exibida (`true` exclusivamente na `v1.2`; `false` nas versões históricas `v1.1`, `v1.0`, `v0.9`).

### Versionamento histórico regressivo de `PROP-2026-011` (isolado de `PROP-2026-012`)
A proposta `PROP-2026-011` expõe 4 versões regressivas ancoradas na `v1.2` aprovada (`proposta-template.json`, intacta), cada uma com seu `meta.versionProfile` e vínculo `appBuild` do Demo App, mantendo isolamento estrito em relação à `PROP-2026-012`:

| Versão | Arquivo (`proposals/`) | `meta.versionProfile` (`layout` / `testsMode` / `scenario` / `hasSummaryView`) | Demo App (`appBuild.version`) |
|---|---|---|---|
| `1.2` *(padrão/aprovada)* | `proposta-template.json` *(intacto)* | `summary` / `consolidated` / `approved-lean` / `true` *(fallback implícito)* | `0.6.0` |
| `1.1` | `proposta-prop-2026-011-v1.1.json` | `detailed` / `per-phase` / `expanded` / `false` | `0.5.3` |
| `1.0` | `proposta-prop-2026-011-v1.0.json` | `detailed` / `consolidated` / `lean-v2` / `false` | `0.5.2` |
| `0.9` | `proposta-prop-2026-011-v0.9.json` | `detailed` / `per-phase` / `initial` / `false` | `0.5.1` |

Sessões autenticadas em `PROP-2026-012` nunca visualizam nem resolvem `1.2`, `1.1`, `1.0` ou `0.9` de `PROP-2026-011` (e vice-versa).

| Status | Quando | Corpo |
|---|---|---|
| 200 | Proposta/versão encontrada para o `pid` | JSON da proposta (`Cache-Control: no-store`) |
| 400 | Parâmetro `versao` em formato inválido | `{"error":"Parâmetro de versão inválido."}` |
| 401 | Sem credencial, token inválido ou expirado | `{"error":"Acesso não autorizado."}` |
| 404 | Versão `<pv>` não existe ou não pertence ao `pid` | `{"error":"Versão não encontrada."}` |
| 503 | Repositório indisponível | `{"error":"Serviço temporariamente indisponível."}` |

## GET /api/proposta/prints/<caminho>?versao=<pv> (protegido)
Serve imagens/prints da proposta sob proteção N1, com **isolamento estrito ao `proposalId` (`pid`) do token**. No modo B, imagens exigem `fetch` com header `Authorization` + `blob:` URL (tag `<img>` não envia `Authorization`).
- **Query `?versao=<pv>` (opcional):** quando omitido, usa `claims.pv` / versão padrão do `pid`. Se `<pv>` não pertencer ao `pid` autenticado (ex.: sessão de `PROP-2026-012` tentando acessar versão de `PROP-2026-011`), retorna `404`.
- **Ordem de resolução (sempre dentro do escopo do `pid`):**
  1. Diretório de prints específico da versão `<pv>` do `pid` (ex.: `proposals/<pid>/versions/<pv>/prints/<caminho>` ou `proposals/versions/<pv>/prints/<caminho>` conforme definido no repositório para aquele `pid`).
  2. **Fallback compatível:** se o arquivo não existir no diretório específico da versão, busca no diretório padrão de prints do mesmo `pid` (ex.: `proposals/prints/<caminho>`), permitindo que versões da **mesma** proposta compartilhem prints com sua versão base sem cruzar propostas.
- **Segurança contra path traversal:** mantém integralmente a validação de `<caminho>` (rejeita `..`, `\`, prefixos fora do diretório raiz resolvido via `path.resolve`) e valida `<pv>` conforme `/^[a-zA-Z0-9._-]{1,32}$/`.
- **Erros:** `400 {"error":"Parâmetro de versão inválido."}`, `401 {"error":"Acesso não autorizado."}`, `404 {"error":"Recurso não encontrado."}` (também para versão inexistente no `pid`, tentativa de acesso a versão de outro `proposalId` ou arquivo ausente).

## Recursos protegidos do Demo App e GET /api/demo/bundle?versao=<pv> (protegido)
`views/**`, `components/**`, `mocks/**`, estilos/assets do demo (lista em `src/server/guard.js`): sem credencial → `401` JSON (ou `302 /` em navegação HTML, modo A). Modo B: servidos por **`GET /api/demo/bundle`** (protegido; bundle único carregado via `fetch` com `Authorization` + `Blob` + `import()`), conforme ADR. `/data/proposta-template.json` e `/data/prints/**` por URL estática: `404`.

- **Query `?versao=<pv>` (opcional):** quando omitido, usa `claims.pv` / versão padrão do `pid`.
- **Validação de acesso (isolamento por `proposalId`):** se `<pv>` for informado, o servidor valida o formato (`400` se inválido) e confirma que `<pv>` pertence ao `pid` (`PROP-YYYY-NNN`) do token (`404 {"error":"Versão não encontrada."}` caso inexista ou pertença a outra proposta, ex.: sessão de `PROP-2026-012` solicitando versão de `PROP-2026-011`).
- **Resolução do build/bundle:**
  1. Se houver bundle específico associado à versão `<pv>` do `pid`, entrega esse bundle.
  2. **Fallback padrão:** quando a versão utiliza o build atual da aplicação (sem bundle customizado), entrega o bundle padrão atual do Demo App.
- **Builds externos/estáticos (`appBuild.url`):** quando uma versão declara em `appBuild.url` (via `/api/proposta/versoes` ou `meta.appBuild`) uma URL dedicada de build externo/estático, o frontend direciona o link **"Acessar demo app"** diretamente para esse build. Quando `appBuild.url` aponta para a rota interna (`?route=app-demo&versao=<pv>`), o shell carrega o bundle protegido via `GET /api/demo/bundle?versao=<pv>` (ou `appBuild.bundlePath`).

## Modo estático (GitHub Pages): contrato equivalente
Quando o frontend opera em modo estático (`ACCESS_MODE=static` ou `auto` em `*.github.io` / fallback de API indisponível), o versionamento segue o contrato equivalente abaixo, aplicando a mesma regra de **isolamento estrito por `proposalId` (`PROP-YYYY-NNN`)** e **mantendo `proposals/proposta-template.json` e `proposals/prints/**` 100% intactos** como versão atual aprovada:

- **Manifesto `proposals/versions.json` no formato multi-proposta (padrão vigente):**
  ```json
  {
    "proposals": {
      "PROP-2026-011": {
        "defaultVersion": "1.2",
        "versions": [
          {
            "version": "1.2",
            "label": "v1.2 (Atual)",
            "isDefault": true,
            "file": "proposta-template.json",
            "printsDir": "prints",
            "status": "aprovada",
            "date": "2026-11-25",
            "appBuild": {
              "version": "0.6.0",
              "url": "?route=app-demo&versao=1.2",
              "target": "_self"
            }
          },
          {
            "version": "1.1",
            "label": "v1.1 (Cenário Ampliado)",
            "isDefault": false,
            "file": "proposta-prop-2026-011-v1.1.json",
            "printsDir": "prints",
            "status": "historica",
            "date": "2026-11-25",
            "appBuild": {
              "version": "0.5.3",
              "url": "?route=app-demo&versao=1.1",
              "target": "_self"
            }
          },
          {
            "version": "1.0",
            "label": "v1.0 (Detalhado)",
            "isDefault": false,
            "file": "proposta-prop-2026-011-v1.0.json",
            "printsDir": "prints",
            "status": "historica",
            "date": "2026-11-25",
            "appBuild": {
              "version": "0.5.2",
              "url": "?route=app-demo&versao=1.0",
              "target": "_self"
            }
          },
          {
            "version": "0.9",
            "label": "v0.9 (Inicial)",
            "isDefault": false,
            "file": "proposta-prop-2026-011-v0.9.json",
            "printsDir": "prints",
            "status": "historica",
            "date": "2026-11-25",
            "appBuild": {
              "version": "0.5.1",
              "url": "?route=app-demo&versao=0.9",
              "target": "_self"
            }
          }
        ]
      },
      "PROP-2026-012": {
        "defaultVersion": "2.0",
        "versions": [
          {
            "version": "2.0",
            "label": "v2.0 (Cards Triângulo)",
            "isDefault": true,
            "file": "proposta-prop-2026-012.json",
            "printsDir": "prints",
            "status": "active",
            "date": "2026-12-08",
            "appBuild": {
              "version": "0.7.0",
              "url": "?route=app-demo&versao=2.0",
              "target": "_self"
            }
          },
          {
            "version": "1.0",
            "label": "v1.0 (Cards Ícone Verde/Âmbar)",
            "isDefault": false,
            "file": "proposta-prop-2026-012.json",
            "printsDir": "prints",
            "status": "active",
            "date": "2026-12-08",
            "appBuild": {
              "version": "0.7.0",
              "url": "?route=app-demo&versao=1.0",
              "target": "_self"
            }
          }
        ]
      }
    }
  }
  ```
- **Isolamento estrito no manifesto multi-proposta:**
  - A chave raiz `proposals` é indexada exclusivamente por `proposalId` (`PROP-YYYY-NNN`).
  - Após a aprovação do gate N1 para um `proposalId` (ex.: `PROP-2026-012`), o cliente seleciona **unicamente** o bloco `proposals["PROP-2026-012"]`. Versões de `PROP-2026-011` (ou de qualquer outro `proposalId`) **nunca** são listadas no seletor nem resolvidas pela query `?versao=<pv>`.
  - Se `?versao=<pv>` não existir em `proposals[proposalId].versions`, trata-se como versão inexistente (`404` equivalente), exibindo aviso e aplicando fallback para `proposals[proposalId].defaultVersion` — nunca buscando em outra proposta.
  - *Retrocompatibilidade:* caso um ambiente legado possua `proposals/versions.json` no formato plano (`{ "defaultVersion", "versions" }` sem a chave `proposals`), o leitor pode mantê-lo apenas como fallback de proposta única quando não houver entrada em `proposals`.
- **Campos adicionais para resolução estática:**
  - `file` (**obrigatório**, `string`): caminho relativo dentro de `proposals/` para o JSON da versão (ex.: `"proposta-template.json"` para a versão atual aprovada; subcaminhos relativos para novas propostas/versões). Proibido `..` ou URL absoluta.
  - `printsDir` (opcional, `string`, padrão `"prints"`): diretório relativo dentro de `proposals/` para os prints da versão, com fallback para `"prints"` caso um print não exista no diretório específico.
  - Os demais campos (`version`, `label`, `isDefault`, `appBuild`, `status`, `date`) seguem exatamente o contrato de `GET /api/proposta/versoes`.
- **Fallback gracioso sem manifesto:** se `proposals/versions.json` retornar `404` ou não puder ser carregado, o frontend opera em **modo versão única**, carregando diretamente `proposals/proposta-template.json` e `proposals/prints/**` com `appBuild` padrão (`?route=app-demo`) e exibindo o seletor bloqueado (`disabled`).
- **Isolamento do gate:** no modo estático, `proposals/versions.json` e os JSONs de versão só são requisitados **após** a aprovação do gate N1; nenhuma lista de versões ou `appBuild` é exibida ou consultada na tela de acesso. Permanece o risco já aceito pelo usuário de que arquivos estáticos publicados no GitHub Pages são legíveis por URL direta fora do gate (ADR §6).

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
