# Especificação Visual — Fase 11 (`PROP-2026-012`, `v1.0`)
## Processo no Cadastro (Somente Leitura), Modal "Ler QRCode" (`<select>` acima de `SPOOL:`), Cadastro sem Componente e Cards `v1.0`

> **Regra de negócio alterada (Fase 11):**
> *Obs.: Altera e quebra a regra base definida no início do projeto de só permitir cadastro com dados completos e apenas para `CA - Caldeiraria`.*

---

## 1. Objetivo e Escopo Visual

Esta especificação documenta a anatomia final, os tokens e os estados responsivos (`360×740` mobile e desktop) dos ajustes da Fase 11 (`v1.0`) nos módulos de **Cadastro** (`src/web/views/cadastro-view.js`), **Modal "Ler QRCode"** (`src/web/components/modal-qrcode.js`) e **Cards de Spool** (`src/web/components/spool-card.js`), preservando 100% da identidade visual industrial da Alvenius:

1. **Tela Cadastro — Processo somente leitura:** `<select>` removido da tela principal; exibe o campo somente leitura estilizado **`Processo : [CA - Caldeiraria]`** (sincronizado automaticamente com a seleção feita na modal de leitura);
2. **Modal "Ler QRCode" (`mode: 'cadastro'`) — `<select>` interativo acima de `SPOOL:`:** faixa estática superior removida; o `<select>` de Processo (`CA - Caldeiraria`, `RV - Revestimento`, `PI - Pintura`) fica dentro do card branco inferior, imediatamente **acima de `SPOOL:`**;
3. **Cadastro opcional sem "Componente":** permite concluir a gravação apenas com **SPOOL**;
4. **Cards `v1.0` (`SpoolCard`):** badge de processo (`CA`, `RV` ou `PI`) no topo + ícone verde `package-check` (com componentes) ou âmbar `package-x` (sem componentes). *(Para a variação `v2.0` com ícone Triângulo na linha do Código, ver `docs/designer/cadastro_select_processo_sem_componente_v2/`.)*

---

## 2. Anatomia dos Ajustes Finais

### 2.1. Tela de Cadastro — Processo Somente Leitura
- **Posicionamento:** inserido em `.spool-data-section`, logo abaixo de `Projeto:` (`ProjectTag`) e acima de `Código:` / `Descrição:`.
- **Formato:** `<select>` removido da tela principal; exibe `.spool-meta-row.cadastro-processo-row` com rótulo `Processo :` e pill somente leitura `.spool-badge-process.proc-{CA|RV|PI}` contendo o rótulo completo com separador `" - "`:
  - `CA - Caldeiraria` *(padrão inicial)*
  - `RV - Revestimento`
  - `PI - Pintura`
- **Sincronização:** atualizado em tempo real sempre que o operador altera o `<select>` dentro da Modal "Ler QRCode" (`onProcessoChange`).

### 2.2. Modal "Ler QRCode" (`cadastro`) — `<select>` Acima de `SPOOL:`
- **Faixa estática superior removida:** o cabeçalho da modal não exibe mais faixa estática de processo.
- **Posicionamento do `<select>` interativo:** dentro do card branco inferior (`.qrcode-modal-spool-section`), **acima do título `Spool:`**, composto por:
  - Linha de label `.cadastro-process-label-row`: `<label for="qrcode-cadastro-processo-select">Processo:</label>` + pill compacta `.spool-badge-process.proc-{CA|RV|PI}` (`CA`, `RV` ou `PI`).
  - Campo `<select id="qrcode-cadastro-processo-select" class="cadastro-process-select">` com cantos retos (`border-radius: 0px`), altura `34px`, borda `1.5px solid #7188a4`, texto `12.5px` peso `600`, contendo as 3 opções padronizadas com separador `" - "`:
    - `CA - Caldeiraria`
    - `RV - Revestimento`
    - `PI - Pintura`
- **Estados:** padrão (`#7188a4`), hover (`#1956ce`, fundo `#f8fafc`), focus-visible (`#1956ce` + anel `0 0 0 2px rgba(25, 86, 206, 0.20)`).

### 2.3. Cadastro sem "Componente" (apenas SPOOL)
- **Cabeçalho `COMPONENTES`:** exibe badge discreto `OPCIONAL` (`#eef4ff`, borda `1px solid #c7d7f5`, texto `#1956ce`, `10px`, bold) tanto na tela Cadastro quanto no quadro de componentes da Modal "Ler QRCode".
- **Estados do corpo da tabela:**
  1. **Formulário vazio (sem SPOOL):** hint centralizado *"Leia o QRCode do SPOOL. Componentes são opcionais."* Botões `Limpar` e `Gravar` desabilitados.
  2. **Apenas SPOOL preenchido (`codigo` válido, `componentes.length === 0`):** faixa âmbar suave (`#fffbeb`, borda `#fcd34d`, texto `#92400e`): **"Cadastro apenas com SPOOL (sem componentes). Você já pode clicar em Gravar."** Botões `Limpar` e `Gravar` imediatamente habilitados.
  3. **SPOOL + Componentes preenchidos:** renderiza as linhas normalmente (`ITENS | DESCRIÇÃO | QTD.`).
- **Toast pós-gravação:**
  - Com componentes: *"Spool SP-0414-00001-001 gravado em CA - Caldeiraria (3 componentes)."*
  - Sem componentes: *"Spool SP-0414-00001-002 gravado em RV - Revestimento sem componentes."*

### 2.4. Cards `v1.0` (`SpoolCard`) — Badge de Processo + Ícones Verde/Âmbar
- **Topo do card (`.spool-item-top-left`):** grupo `inline-flex` (`gap: 6px`):
  1. `.spool-badge-seq` (`0001`);
  2. `.spool-badge-process` (`CA`, `RV` ou `PI`) com `title="CA - Caldeiraria"` / `"RV - Revestimento"` / `"PI - Pintura"`;
  3. **Ícone de status de componentes:**
     - **Com componentes (`semComponentes === false`):** `.spool-badge-with-components` — `package-check` (`13×13px`, container `22×22px`, fundo `#dcfce7`, borda `#22c55e`, ícone `#15803d`, tooltip `"Cadastrado com componentes"`).
     - **Sem componentes (`semComponentes === true`):** `.spool-badge-no-components` — `package-x` (`13×13px`, container `22×22px`, fundo `#fef3c7`, borda `#f59e0b`, ícone `#b45309`, tooltip `"Cadastrado sem componentes"`).
- **Direita:** `.spool-badge-status` inalterado (`Execução`, `Reservado`, `Romaneio`, `Finalizado`).

---

## 3. Acessibilidade (WCAG 2.1 AA)

| Elemento | Requisito implementado |
|---|---|
| Campo Processo (Tela Cadastro) | Somente leitura estilizado (`aria-label="Processo CA - Caldeiraria"`), contraste >= `5.4:1` em todas as variantes (`CA`, `RV`, `PI`). |
| `<select>` na Modal QRCode | `<label for="qrcode-cadastro-processo-select">` explícito + `aria-label="Selecionar processo do cadastro"`; contraste `#111827` em `#ffffff` (`17.7:1`). |
| Aviso "sem componentes" | `role="status"` e `aria-live="polite"`. |
| Ícones no Card `v1.0` | `role="img"`, `tabindex="0"`, `aria-label` e tooltip acessível em hover, foco (`:focus-visible`) e toque curto (`stopPropagation`). |

---

## 4. Arquivos desta Entrega (`v1.0`)

- `README.md` — especificação visual final dos fluxos de Cadastro, Modal QRCode e Cards `v1.0`.
- `tokens.json` — tokens numéricos e cromáticos atualizados (separador `" - "`, processo somente leitura no Cadastro, `<select>` na Modal QRCode).
- `wireframes.md` — wireframes ASCII de Tela Cadastro, Modal "Ler QRCode" (`<select>` acima de `SPOOL:`) e Cards `v1.0`.
- `preview.html` — protótipo interativo (Mobile `360×740` / Desktop) com Tela Cadastro (somente leitura), Modal "Ler QRCode" (`<select>` acima de `SPOOL:`) e Cards `v1.0`.
- `diagrama-fase11-cadastro-processo.svg` — diagrama de fluxo de módulos atualizado (Tela Cadastro → Modal QRCode → Persistência → `SpoolCard` `v1.0` e `v2.0`).
