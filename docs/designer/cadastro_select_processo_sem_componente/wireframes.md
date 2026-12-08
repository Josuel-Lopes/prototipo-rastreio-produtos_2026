# Wireframes — Fase 11 (`PROP-2026-012`, `v1.0`)
## Cadastro (Processo Somente Leitura), Modal "Ler QRCode" (`<select>` acima de `SPOOL:`) e Cards `v1.0`

---

## 1. Tela de Cadastro — Mobile (`360×740`)

### 1.1. Estado: Apenas SPOOL preenchido (Processo `RV - Revestimento`, sem Componentes)

```text
+------------------------------------------+
| [≡]   ALVENIUS · RASTREIO     [Sair]     |
|           [    Cadastro    ]             |
+------------------------------------------+
| +--------------------------------------+ |
| |               SPOOL                  | |
| | (i) Realiza o cadastro de Spool e    | |
| |     componentes p/ iniciar produção. | |
| +--------------------------------------+ |
| ============== (linha azul) ============ |
|                                          |
| SPOOL                                    |
| Projeto : [📁 PRJ-2026-0414 · Adutora N] |
| Processo: [ RV - Revestimento ]          |  <-- campo somente leitura (sem <select>)
| Código  : SP-0414-00001-002              |
| Descrição: Tubo Aço Carbono 4" Sch 40    |
|                                          |
| +--------------------------------------+ |
| |      COMPONENTES  [ OPCIONAL ]       | |
| +--------------------------------------+ |
| | ITENS |     DESCRIÇÃO        |  QTD. | |
| +-------+----------------------+-------+ |
| | +----------------------------------+ | |
| | | [📦x] Cadastro apenas com SPOOL  | | |
| | | (sem componentes). Você já pode  | | |
| | | clicar em Gravar.                | | |
| | +----------------------------------+ | |
| +--------------------------------------+ |
|                                          |
| +----------+ +----------+ +------------+ |
| | [QR] Ler | | [🗑]     | | [💾]       | |
| |  QRCode  | |  Limpar  | |  Gravar    | |
| +----------+ +----------+ +------------+ |
|  (#1956ce)    (#ef4444)    (#16a34a ATIVO)
+------------------------------------------+
```

---

## 2. Modal "Ler QRCode" (`mode: 'cadastro'`) — Mobile (`360×740`)

*Faixa estática superior removida; `<select>` interativo de Processo dentro do card branco inferior, **acima de `Spool:`**.*

```text
+------------------------------------------+
| [ Ler QRCode ]                       [✕] |
+------------------------------------------+
|          [  Câmera / Viewfinder  ]       |
|          [   Simula Ler QRCode   ]       |
+==========================================+  <-- separador azul
| +--------------------------------------+ |  <-- card branco inferior (.qrcode-modal-spool-section)
| | Processo:                       [RV] | |
| | +----------------------------------+ | |
| | | RV - Revestimento            [v] | | |  <-- <select id="qrcode-cadastro-processo-select">
| | +----------------------------------+ | |
| |                                      | |
| | Spool:                               | |
| | Código:    SP-0414-00001-002         | |
| | Descrição: Tubo Aço Carbono 4" Sch40 | |
| |                                      | |
| | +----------------------------------+ | |
| | |   COMPONENTES  [ OPCIONAL ]      | | |
| | +----------------------------------+ | |
| | | [📦x] Sem componentes lidos      | | |
| | +----------------------------------+ | |
| +--------------------------------------+ |
|        [ Confirmar Leitura ]             |
+------------------------------------------+
```

---

## 3. Comparativo de Cards `v1.0` (`SpoolCard`) — Mobile (`360×740`) e Desktop

### 3.1. Card Completo (com Componentes — badge `CA` + ícone verde `package-check`)

```text
          +----------------------------+
          | Cadastrado com componentes |  <-- tooltip (hover / focus)
          +-------------+--------------+
                        v
+--------------------------------------+
| [0001] [CA] [📦✓]      ( Execução )  |
|              ^^^                     |
|   ícone 22x22 (#dcfce7 / #22c55e)    |
|                                      |
| Código: SP-0414-00001-001            |
| Projeto: [📁 PRJ-2026-0414 · Aduto…] |
| 📅 Início: 08/12/2026 | Finalizado:  |
| Descrição: Tubo Condução 4" Sch 40   |
| [00] Histórico de sucata:            |
+--------------------------------------+
```

### 3.2. Card sem Componentes (badge `RV` + ícone âmbar `package-x`)

```text
          +----------------------------+
          | Cadastrado sem componentes |  <-- tooltip (hover / focus)
          +-------------+--------------+
                        v
+--------------------------------------+
| [0002] [RV] [📦x]      ( Reservado ) |
|              ^^^                     |
|     ícone 22x22 (#fef3c7 / #f59e0b)  |
|                                      |
| Código: SP-0414-00001-002            |
| Projeto: [📁 PRJ-2026-0414 · Aduto…] |
| 📅 Início: 08/12/2026 | Finalizado:  |
| Descrição: Tubo Aço Carbono 4" Sch40 |
| [00] Histórico de sucata:            |
+--------------------------------------+
```
