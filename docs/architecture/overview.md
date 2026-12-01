# Visão Geral da Arquitetura: spool-management-by-project

## Estado Documentado
Arquitetura vigente: frontend estático (`src/web/`, GitHub Pages) + backend Node privado (`src/server/`) com gate de acesso à proposta. Detalhes em [home-acesso-proposta/](./home-acesso-proposta/README.md).

## Forma da Aplicação
- **Frontend:** html, css, javascript estruturado em `src/web/` (HTML, CSS e JavaScript básico).
- **Backend:** Node.js em `src/server/` (`index.js` adaptador `http`; `handlers/`, `auth/`, `rate-limit/`, `repositories/`, `demo/`). API: `/api/acesso/{validar,sessao,sair}`, `/api/proposta`, `/api/proposta/prints/*`, `/api/demo/bundle`. Token Bearer HMAC; rate limit em memória. `npm run dev` usa `.env.development`.
- **Acesso:** gate (N1) antes de qualquer rota; Demo App só após validação (bundle protegido). Link compartilhável `#acesso=` pré-preenche o gate. Ver `home-acesso-proposta/`.
- **Persistência:** sem banco. Caso evolua no futuro, modelos e migrações serão configurados sob demanda em `infra/` e `src/server/`.
- **Evolução:** Inicia com o básico funcional e permite avançar futuramente para outros frameworks ou bibliotecas conforme definido nas tarefas.

## Camadas e Diretórios
- `src/web/`: Páginas HTML, folhas de estilo CSS, scripts JavaScript do cliente e assets.
- `src/server/`: Ponto de entrada do servidor HTTP (`src/server/index.js`), serviços e regras de negócio.
- `src/pages/`: Estrutura para expansão de páginas e rotas.
- `infra/`: Scripts operacionais (ex.: `serve.sh`) e configurações.
- `tests/`: Testes unitários (`tests/unit/`), de integração (`tests/integration/`) e E2E (`tests/e2e/`).
- `docs/architecture/`: Documentação viva mantida pelo agente `alvenius-task-board`.

## Governança e Papéis dos Agentes
Consulte [docs/architecture/governanca-papeis-agentes.md](./governanca-papeis-agentes.md) para a especificação inegociável de separação de papéis: o Orquestrador (`alvenius-orchestrator`) exclusivamente gerencia e orquestra sem codificar, delegando a implementação de frontend ao `alvenius-frontend`, layouts conceituais ao `alvenius-designer` e especificações/tarefas ao `alvenius-task-board`.
