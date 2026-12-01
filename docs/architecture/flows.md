# Fluxos Principais: spool-management-by-project

## 1. Fluxo de Navegação e Entrega Web
- O frontend estático (`src/web/`) é publicado no GitHub Pages (ou servido localmente por `npm run dev`).
- O shell (`app.js`) consulta `GET /api/acesso/sessao`; sem sessão válida exibe o gate para qualquer rota. Rotas: `?route=proposta` (padrão/desconhecida) e `?route=app-demo` (legadas → app-demo). Detalhes e link compartilhável: [home-acesso-proposta/fluxo-acesso.md](./home-acesso-proposta/fluxo-acesso.md).

## 2. Fluxo de Comunicação e Serviços
- A interface web interage com o backend Node privado por HTTP (`Authorization: Bearer`, token em `sessionStorage`; CORS por allowlist). Contrato: [home-acesso-proposta/contrato-api.md](./home-acesso-proposta/contrato-api.md).
- Persistência: sem banco; dados via `ProposalRepository` (JSON hoje).
