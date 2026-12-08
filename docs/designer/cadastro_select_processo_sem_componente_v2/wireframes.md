# Wireframes — Fase 11 (`PROP-2026-012`) — Versão `v2.0.0`
## Fluxo Cadastro (Somente Leitura) + Modal "Ler QRCode" (`<select>` acima de `SPOOL:`) + `SpoolCard v2.0` (Triângulo)

---

## 0. Fluxo Cadastro + Modal "Ler QRCode" (`CA - Caldeiraria`, `RV - Revestimento`, `PI - Pintura`)

```text
Tela Cadastro (somente leitura)               Modal "Ler QRCode" (card branco inferior)
+------------------------------------+        +------------------------------------+
| SPOOL                              |        | [ Câmera / Viewfinder ]            |
| Projeto : [PRJ-2026-0414]          |  sync  | [ Simula Ler QRCode   ]            |
| Processo: [ CA - Caldeiraria ]     | <===== +====================================+
| Código  : SP-0414-00001-002        |        | Processo:                     [CA] |
| Descrição: Tubo Aço Carbono 4"     |        | +--------------------------------+ |
|                                    |        | | CA - Caldeiraria           [v] | |
| [ COMPONENTES | OPCIONAL ]         |        | +--------------------------------+ |
| [ Ler QRCode ] [ Limpar ] [Gravar] |        | Spool:                             |
+------------------------------------+        | Código: SP-0414-00001-002          |
  (<select> removido da tela)                 +------------------------------------+
                                                (faixa superior removida; <select>
                                                 posicionado acima de Spool:)
```

---

## 1. `SpoolCard v2.0` — Mobile (`360×740`)

### 1.1. Card com Componentes (inalterado / limpo)

```text
+--------------------------------------+
| [0001]                 ( Execução )  |
|                                      |
| Código: SP-0414-00001-001            |
| Projeto: [📁 PRJ-2026-0414 · Aduto…] |
|                                      |
| 📅 Início:         | 📅 Finalizado:  |
|    08/12/2026 08:15|    --/--/----   |
|                                      |
| Descrição: Tubo Condução 4" Sch 40   |
| [00] Histórico de sucata:            |
+--------------------------------------+
  * Sem badge de processo no topo
  * Sem ícone verde de componentes
```

### 1.2. Card sem Componentes (ícone Triângulo na linha do Código, abaixo do STATUS)

```text
+--------------------------------------+
| [0002]                ( Reservado )  |
|                            |         |
|           +----------------+-------+ |
|           | Cadastro sem           | |  <-- title / tooltip (hover, foco ou toque)
|           | componentes            | |
|           +----------------------+v| |
| Código: SP-0414-00001-002      [▲]   |
|                                ^^^   |
|     ícone alert-triangle 22x22       |
|     (#fef3c7 / #f59e0b / #b45309)    |
|     alinhado à direita sob o STATUS  |
|                                      |
| Projeto: [📁 PRJ-2026-0414 · Aduto…] |
|                                      |
| 📅 Início:         | 📅 Finalizado:  |
|    08/12/2026 09:40|    --/--/----   |
|                                      |
| Descrição: Tubo Aço Carbono 4" Sch40 |
| [00] Histórico de sucata:            |
+--------------------------------------+
```

---

## 2. Desktop (`1280px`) — Comparativo Lado a Lado

```text
+--------------------------------------+    +--------------------------------------+
| [0001]                 ( Execução )  |    | [0002]                ( Reservado )  |
| Código: SP-0414-00001-001            |    | Código: SP-0414-00001-002       [▲]  |
| Projeto: [📁 PRJ-2026-0414 · Adutora]|    | Projeto: [📁 PRJ-2026-0414 · Adutora]|
| 📅 Início:       | 📅 Finalizado:    |    | 📅 Início:       | 📅 Finalizado:    |
|    08/12/2026    |    --/--/----     |    |    08/12/2026    |    --/--/----     |
| Descrição: Tubo Condução 4" Sch 40   |    | Descrição: Tubo Aço Carbono 4" Sch40 |
| [00] Histórico de sucata:            |    | [00] Histórico de sucata:            |
+--------------------------------------+    +--------------------------------------+
  Card COM componentes (inalterado)           Card SEM componentes (Triângulo ▲)
                                              Hover: title="Cadastro sem componentes"
```

---

## 3. Detalhe de Alinhamento Vertical (STATUS × Triângulo)

```text
Linha 1 (.spool-item-top):
  [0002] <----------------------- flex space-between -------------------> ( Reservado )
                                                                                    |
Linha 2 (.spool-item-code-row):                                                     v
  Código: SP-0414-00001-002 <---- flex space-between ------------------->         [▲]
                                                                          borda direita alinhada
```
