# Fluxos de acesso

Legenda: FE = frontend (UX), BE = backend (autoridade). Dois níveis: **N1** acesso à proposta/demo (token no backend) e **N2** login mock do Demo App (só UX, após N1).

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
| **Acesso válido** | Home → preenche → `POST validar` 200 → credencial (cookie ou token em memória) → `GET /api/proposta` 200 | Proposta exibida |
| **Inválido** | `POST validar` 401 (mensagem genérica única, sem citar campos) | Toast + erro inline; permanece na home |
| **Matching tolerante** | Caixa, acentos e espaços diferentes do original | Aceito (normalização no servidor) |
| **Rate limit** | 6ª tentativa em 10 min por IP → `429` + `Retry-After` | Botão desabilitado com contagem |
| **Expirado** | `401` em `/api/proposta`/demo ou `sessao` `reason:expired` | Toast "Seu acesso expirou", cache UX limpo, home |
| **URL direta à proposta** | FE: sessão inválida → home. BE: `/api/proposta` e `/data/**` sem credencial → `401/404` | Nada vaza, mesmo sem JS |
| **URL direta ao demo** (`?route=menu`, `#menu`, `/views/*.js`, `/mocks/*.js`) | FE → home; BE nega (`401`; HTML → `302 /`) | Demo inacessível sem N1 |
| **Acessar demo app** | N1 válido → carrega demo → **tela de login mock (N2)** → menu. N1 inválido → home | Dois níveis |
| **Logout N2** (sair do demo) | Limpa `app_user`; volta ao login do demo | N1 permanece |
| **Sair do acesso (N1)** | Descarta credencial + cache UX + `app_user` → home | Ambos encerrados |
| **Credencial adulterada** | HMAC inválido → sem acesso | Home |
| **Expiração do N1 dentro do demo** | Próximo import/`sessao` → `401` | Home; N2 descartado |
| **Futuro: múltiplas versões** | `GET /api/proposta/versoes` + `?versao=` (não implementado) | Token já carrega `pid`+`pv` |

## Fonte de dados e hospedagem (D1)
Validação e `GET /api/proposta` obtêm dados exclusivamente via `ProposalRepository` (JSON hoje, DATABASE futuro). Repo hoje público (será privado): o par esperado e o conteúdo protegido não ficam no artefato publicado (Pages). Domínio próprio futuro viabiliza cookie same-site. Risco residual do par fraco aceito (sem terceiro campo).

## Higiene de vazamento (decisão 2)
Home, `index.html`, ribbon, `<title>`, `meta`, rodapé, placeholders, `aria-label`, mensagens de erro e JS público **não** contêm `<ID>` nem `<EMPRESA>`. O ribbon "Ambiente de demonstração · <ID>" é removido/ocultado no shell público; só pode existir (se desejado) em conteúdo carregado após N1. Validação: busca textual pelo par em todo artefato publicado e em respostas de `validar`.

## Sequência (acesso válido, modo cookie)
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
  BE-->>FE: 200 + credencial assinada (pid+pv, exp)
  FE->>BE: GET /api/proposta
  BE->>BE: verifica HMAC + exp (sem I/O)
  BE-->>FE: 200 JSON da proposta
  FE-->>U: proposta detalhada
```
No modo Bearer (Pages → API externa): `validar` devolve `token`; FE o mantém em memória e envia `Authorization: Bearer` em cada chamada (CORS com allowlist).
