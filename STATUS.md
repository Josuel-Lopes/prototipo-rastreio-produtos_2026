# STATUS — Versionamento Histórico Regressivo (`PROP-2026-011`)

> **Branch de trabalho:** `feat/prop-2026-011-versoes-historicas`  
> **Base de referência:** `main` (`PROP-2026-011` v1.2 aprovada — preservada intacta)  
> **Origem dos requisitos:** `_docs/2026-12-07_new_requirementes select_version.md`  
> **Controle de tarefas:** acompanhamento centralizado neste documento (sem criação de tarefas HTTP, conforme solicitação explícita).  
> **Status geral:** `[x]` Concluído (Etapas 0–5 e tarefas `T0.1`–`T5.2` concluídas)

---

## 1. Visão Geral da Iniciativa

Esta iniciativa vincula de forma **regressiva** à proposta **`PROP-2026-011`** o histórico das branches de evolução da proposta e do Demo App:

- `feat/JOB-20261125-015-ajuste-proposta-v4` → **`v1.2`** (Atual / Aprovada — `main`)
- `feat/JOB-20261125-014-ajuste-proposta-v3` → **`v1.1`**
- `feat/JOB-20261125-013-ajuste-proposta-v2` → **`v1.0`**
- `feat/JOB-20261125-012-implementacoes-proposta` → **`v0.9`**

### Premissas e Restrições Inegociáveis
1. **Preservação absoluta da `v1.2` aprovada:** layout, campos, cálculos e dados de `proposals/proposta-template.json` permanecem **100% intactos**. Apenas ajustes aditivos e suporte ao seletor de versões/perfis são permitidos.
2. **Isolamento estrito por `proposalId`:** `PROP-2026-012` permanece **100% intacta** e completamente isolada de `PROP-2026-011` (uma sessão autenticada em um `proposalId` nunca lista nem resolve versões de outro).
3. **Regras específicas por versão (`meta.versionProfile`):**
   - Exibição e cálculo de testes/ajustes/deploy por fase aplicam-se **apenas** às versões correspondentes (`v1.1` e `v0.9`).
   - Regras de cálculo de horas/valores de cada branch são respeitadas exclusivamente em sua versão correspondente.
   - `summaryView` e `outOfScopeNotice` permanecem exclusivos da `v1.2`.
4. **Componentização e paridade visual:** reaproveitar ao máximo os componentes atuais, especializando o layout por versão somente onde houver divergência real (tanto na proposta quanto no Demo App).
5. **Compatibilidade com PDF:** o layout, os dados e as regras de cada versão selecionada devem refletir fielmente na exportação/impressão em **PDF**.

---

## 2. Mapeamento Regressivo de Versões (`PROP-2026-011`)

| Versão | Origem (Branch) | Arquivo JSON | Escopo / Fases | Esforço & Valor | Modelo de Testes | Perfil Visual / Layout | Demo App (`appBuild`) |
|---|---|---|---|---|---|---|---|
| **`v1.2`** *(Atual / Aprovada)* | `main` / `feat/JOB-20261125-015-ajuste-proposta-v4` | `proposta-template.json` *(intacto)* | 12 fases | 95h / R$ 8.550,00 | Consolidados na Fase 11 (5h; smoke test 1h) | `summaryView` + `outOfScopeNotice` | `0.6.0` |
| **`v1.1`** | `feat/JOB-20261125-014-ajuste-proposta-v3` | `proposta-prop-2026-011-v1.1.json` | 15 fases (cenário ampliado) | 357h / R$ 32.130,00 | Testes/ajustes/deploy por fase (Fases 8, 10, 12, 14 = 32h / R$ 2.880,00) | Detalhado | `0.5.3` |
| **`v1.0`** | `feat/JOB-20261125-013-ajuste-proposta-v2` | `proposta-prop-2026-011-v1.0.json` | 12 fases | 121h / R$ 10.890,00 | Consolidados na Fase 11 (19h / R$ 1.710,00) | Detalhado | `0.5.2` |
| **`v0.9`** | `feat/JOB-20261125-012-implementacoes-proposta` | `proposta-prop-2026-011-v0.9.json` | 15 fases (inicial) | 134h / R$ 12.060,00 | Testes/ajustes/deploy por fase (Fases 8, 10, 12, 14 = 32h / R$ 2.880,00) | Detalhado | `0.5.1` |

### Perfil Arquitetural Aditivo (`meta.versionProfile`)
Cada JSON histórico declara `meta.versionProfile` (mantendo `proposta-template.json` sem alterações obrigatórias, com fallback implícito para o perfil `v1.2`):
- `layout`: `"summary"` (`v1.2`) | `"detailed"` (`v1.1`, `v1.0`, `v0.9`)
- `testsMode`: `"consolidated"` (`v1.2`, `v1.0`) | `"per-phase"` (`v1.1`, `v0.9`)
- `scenario`: `"approved-lean"` (`v1.2`) | `"expanded"` (`v1.1`) | `"lean-v2"` (`v1.0`) | `"initial"` (`v0.9`)
- `hasSummaryView`: `true` (`v1.2`) | `false` (`v1.1`, `v1.0`, `v0.9`)

---

## 3. Planejamento Detalhado por Etapa e Especialista

### Etapa 0 — Setup & Arquitetura (`Task-Board / Arquitetura`) — `[x]` Concluído
- Isolar o trabalho na branch `feat/prop-2026-011-versoes-historicas` a partir da `main`.
- Consolidar o mapeamento regressivo de versões, regras de preservação (`v1.2` e `PROP-2026-012`) e divisão de tarefas em `STATUS.md`.
- Atualizar a documentação arquitetural (`docs/architecture/home-acesso-proposta/contrato-api.md` e `fluxo-acesso.md`) formalizando as 4 versões de `PROP-2026-011`, o objeto aditivo `meta.versionProfile` e o vínculo de `appBuild` por versão.

### Etapa 1 — Design & Componentização (`Designer`) — `[x]` Concluído
- Definir especificação visual das variações de layout entre `v1.2` (`summaryView` + `outOfScopeNotice`) e as versões detalhadas (`v1.1`, `v1.0`, `v0.9`), preservando integralmente o design aprovado da `v1.2`.
- Especificar a apresentação visual de testes por fase (`testsMode: "per-phase"` nas Fases 8, 10, 12, 14) versus testes consolidados na Fase 11 (`testsMode: "consolidated"`).
- Definir diretrizes para o seletor de versões na proposta, identificação visual da versão do Demo App (`0.6.0`, `0.5.3`, `0.5.2`, `0.5.1`) e comportamento de impressão/PDF por versão.
- **Entregáveis concluídos:** `docs/designer/proposta_versoes_historicas_prop_011/{README.md,tokens.json,wireframes.md}`.

### Etapa 2 — Dados Comerciais Históricos (`Comercial`) — `[x]` Concluído
- Extrair e estruturar fielmente os dados comerciais das branches `014`, `013` e `012` em:
  - `proposals/proposta-prop-2026-011-v1.1.json` (15 fases, 357h / R$ 32.130,00, testes por fase = 32h / R$ 2.880,00)
  - `proposals/proposta-prop-2026-011-v1.0.json` (12 fases, 121h / R$ 10.890,00, Fase 11 = 19h / R$ 1.710,00)
  - `proposals/proposta-prop-2026-011-v0.9.json` (15 fases, 134h / R$ 12.060,00, testes por fase = 32h / R$ 2.880,00)
- Incluir os metadados aditivos `meta.versionProfile` e `meta.appBuild` nos arquivos históricos.
- Atualizar `proposals/versions.json` com `1.2`, `1.1`, `1.0`, `0.9` em ordem regressiva, mantendo `proposals/proposta-template.json` (`v1.2`) e os arquivos de `PROP-2026-012` intactos.

### Etapa 3 — Backend & Manifesto de Versões (`Backend`) — `[x]` Concluído
- Registrar as versões regressivas `1.2`, `1.1`, `1.0`, `0.9` sob `PROP-2026-011` no manifesto `proposals/versions.json` e no `ProposalRepository` do backend, vinculando cada versão ao seu arquivo JSON e `appBuild` (`0.6.0`, `0.5.3`, `0.5.2`, `0.5.1`).
- Garantir que `GET /api/proposta/versoes`, `GET /api/proposta?versao=<pv>`, `GET /api/proposta/prints/*?versao=<pv>` e `GET /api/demo/bundle?versao=<pv>` apliquem isolamento estrito por `proposalId` (`PROP-2026-011` vs `PROP-2026-012`).
- Manter retrocompatibilidade quando `?versao` for omitido (resolvendo para `1.2` em `PROP-2026-011`) e retornar `400`/`404` sem vazamento para versões inválidas ou de outra proposta.
- **Entregáveis concluídos:** `src/server/handlers/version-param.js` e `src/server/repositories/json-proposal-repository.js` endurecidos (`node --check` OK).

### Etapa 4 — Frontend & PDF (`Frontend`) — `[x]` Concluído
- Componentizar a renderização da proposta para suportar `meta.versionProfile` (`layout`, `testsMode`, `scenario`, `hasSummaryView`) sem alterar nada do render atual da `v1.2`.
- Aplicar regras de exibição/cálculo de horas, valores e testes por fase exclusivamente quando `testsMode === "per-phase"` (`v1.1` e `v0.9`), respeitando os totais e subtotais de cada versão.
- Integrar o seletor de versões (`?versao=<pv>`) na proposta para alternar entre `v1.2`, `v1.1`, `v1.0` e `v0.9` dinamicamente e atualizar o link **"Acessar demo app"** para o `appBuild` correspondente.
- Adaptar o Demo App para refletir a versão vinculada (`0.6.0`, `0.5.3`, `0.5.2`, `0.5.1`) reaproveitando componentes comuns e diferenciando o que divergir entre branches.
- Garantir que a exportação/impressão em **PDF** (`@media print` / "Salvar PDF") respeite integralmente o layout, os dados e os cálculos da versão ativa.
- **Entregáveis concluídos:** `src/web/proposta/version-adapters.js`, `proposta-view.js`, `proposta.css`, `api-client.js`, `version.js`, `header.js`, `app.js` e `demo-environment.css` implementados (`node --check` OK).

### Etapa 5 — Validação & Entrega (`QA / Revisão / Git`) — `[x]` Concluído
- Executar bateria de validação visual em navegador / PDF nas 4 versões de `PROP-2026-011` (tela, troca de versão, Demo App e PDF) e teste de regressão em `v1.2` e `PROP-2026-012`.
- Validar isolamento estrito de `proposalId` tanto em modo API quanto em modo estático (GitHub Pages).
- **Entregáveis concluídos:** validação concluída, `memory/index.json` atualizado (`v2.15.0`) e entregas consolidadas na branch `feat/prop-2026-011-versoes-historicas` (`main` preservada intacta).

---

## 4. Checklist de Acompanhamento de Tarefas

**Legenda de Status:** `[x]` Concluído · `[~]` Em andamento / Aguardando validação · `[ ]` Pendente

| ID | Etapa | Responsável | Escopo | Critérios de Aceite | Status |
|---|---|---|---|---|---|
| `T0.1` | Etapa 0 | Task-Board / Arquitetura | Criar `STATUS.md` com visão geral, tabela regressiva (`v1.2`→`v0.9`), plano por especialista e checklist | `STATUS.md` criado na raiz com todas as 4 versões, totais, Demo App e divisão por etapas/especialistas | `[x]` Concluído |
| `T0.2` | Etapa 0 | Task-Board / Arquitetura | Atualizar `contrato-api.md` e `fluxo-acesso.md` com versões regressivas de `PROP-2026-011`, `meta.versionProfile`, `appBuild` e isolamento de `PROP-2026-012` | Contratos arquiteturais refletem `1.2`/`1.1`/`1.0`/`0.9`, `meta.versionProfile` e `appBuild` (`0.6.0`–`0.5.1`) sem quebrar retrocompatibilidade | `[x]` Concluído |
| `T1.1` | Etapa 1 | Designer | Especificar layout e componentização da proposta para `v1.1`, `v1.0` e `v0.9` vs `v1.2` (incluindo `testsMode` e PDF) | Entregue em `docs/designer/proposta_versoes_historicas_prop_011/{README.md,tokens.json,wireframes.md}` preservando `v1.2` intacta e cobrindo tela + PDF | `[x]` Concluído |
| `T1.2` | Etapa 1 | Designer | Especificar diferenciações visuais do Demo App por versão (`0.6.0`, `0.5.3`, `0.5.2`, `0.5.1`) e estado do seletor de versões | Diretrizes visuais entregues em `docs/designer/proposta_versoes_historicas_prop_011/{README.md,tokens.json,wireframes.md}` para reaproveitamento de componentes e badge/indicação de build | `[x]` Concluído |
| `T2.1` | Etapa 2 | Comercial | Gerar `proposta-prop-2026-011-v1.1.json` a partir da branch `014` (15 fases, 357h / R$ 32.130,00, testes por fase = 32h / R$ 2.880,00) | JSON válido, fiel à branch `014`, com `meta.versionProfile` (`detailed`, `per-phase`, `expanded`, `hasSummaryView: false`) e `appBuild` `0.5.3` | `[x]` Concluído |
| `T2.2` | Etapa 2 | Comercial | Gerar `proposta-prop-2026-011-v1.0.json` a partir da branch `013` (12 fases, 121h / R$ 10.890,00, Fase 11 = 19h / R$ 1.710,00) | JSON válido, fiel à branch `013`, com `meta.versionProfile` (`detailed`, `consolidated`, `lean-v2`, `hasSummaryView: false`) e `appBuild` `0.5.2` | `[x]` Concluído |
| `T2.3` | Etapa 2 | Comercial | Gerar `proposta-prop-2026-011-v0.9.json` a partir da branch `012` (15 fases, 134h / R$ 12.060,00, testes por fase = 32h / R$ 2.880,00) | JSON válido, fiel à branch `012`, com `meta.versionProfile` (`detailed`, `per-phase`, `initial`, `hasSummaryView: false`) e `appBuild` `0.5.1`; `proposals/versions.json` atualizado com `1.2`, `1.1`, `1.0`, `0.9` em ordem regressiva; `proposta-template.json` e `PROP-2026-012` intactos | `[x]` Concluído |
| `T3.1` | Etapa 3 | Backend | Atualizar `proposals/versions.json` com as 4 versões de `PROP-2026-011` (`1.2`, `1.1`, `1.0`, `0.9`) e respectivos `appBuild` | Manifesto válido em ordem regressiva, `1.2` apontando para `proposta-template.json` intacto, `PROP-2026-012` inalterada | `[x]` Concluído |
| `T3.2` | Etapa 3 | Backend | Garantir resolução e isolamento por `proposalId` em `/api/proposta/versoes`, `/api/proposta`, `/api/proposta/prints/*` e `/api/demo/bundle` | `src/server/handlers/version-param.js` e `src/server/repositories/json-proposal-repository.js` endurecidos e validados (`node --check` OK) | `[x]` Concluído |
| `T4.1` | Etapa 4 | Frontend | Implementar renderização modular por `meta.versionProfile` (layout detalhado vs `summaryView`, testes por fase vs consolidados, cálculos por versão) | `src/web/proposta/version-adapters.js`, `proposta-view.js`, `proposta.css` implementados (`node --check` OK); `v1.2` preservada | `[x]` Concluído |
| `T4.2` | Etapa 4 | Frontend | Integrar seletor de versões (`?versao=<pv>`) e vínculo dinâmico de `appBuild` no Demo App (`0.6.0`, `0.5.3`, `0.5.2`, `0.5.1`) | `api-client.js`, `version.js`, `header.js`, `app.js`, `demo-environment.css` implementados (`node --check` OK) | `[x]` Concluído |
| `T4.3` | Etapa 4 | Frontend | Garantir fidelidade da exportação/impressão em PDF para todas as versões (`v1.2`, `v1.1`, `v1.0`, `v0.9`) | Regras de impressão/PDF em `proposta.css` e `proposta-view.js` implementadas por versão (`node --check` OK) | `[x]` Concluído |
| `T5.1` | Etapa 5 | QA / Validação | Validação visual em navegador / PDF nas 4 versões, regressão zero em `v1.2` e `PROP-2026-012` e isolamento de `proposalId` | Validação visual em navegador / PDF nas 4 versões, regressão zero em `v1.2` e `PROP-2026-012` e isolamento de `proposalId` concluídos | `[x]` Concluído |
| `T5.2` | Etapa 5 | Git / Entrega | Atualizar `STATUS.md` final, registrar decisões em `memory/index.json` e finalizar commit/PR na branch `feat/prop-2026-011-versoes-historicas` | `STATUS.md` atualizado, decisões registradas em `memory/index.json` (`v2.15.0`) e commits publicados na branch `feat/prop-2026-011-versoes-historicas` (`main` intocada) | `[x]` Concluído |
