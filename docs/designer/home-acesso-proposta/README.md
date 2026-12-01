# Home / Gate de acesso à proposta — especificação de layout

Maquete: `mockup.html` (estático; abrir no navegador; usa `../../../src/web/assets/*`). Tokens: `tokens.json`. Fontes: arquitetura `docs/architecture/home-acesso-proposta/*`, `proposta.css`, `views.css` (login), `demo-environment.css`, `docs/designer/layout-pdf-proposta-rodape/`.
Viewports validados: mobile 360×740, tablet 768×1024, desktop 1897×989. Breakpoints: mobile ≤767, tablet 768–1079, desktop ≥1080.

## 1. Regras de não vazamento (aplicam-se à home inteira)
Nunca exibir nome real da empresa nem identificador/ID: nem em `<title>`, `meta`, ribbon, tag, rodapé, placeholder, `aria-label`, toast, erro ou texto de exemplo. Home usa só textos genéricos. `<title>` sugerido: "Acesso à proposta · MAXCODE42". Ribbon "Ambiente de demonstração · <ID>" removido na home.

## 2. Anatomia da home (N1)
1. **Barra superior** (reusa `.proposal-action-bar`): fundo `#0B2545`, borda inferior 2px `#1F4FD8`, altura mín. 64; logo MAXCODE42 (38px; 30 no mobile) + divisória + tag "Acesso à proposta" (oculta ≤767). Sem links/ações.
2. **Gate card** (centralizado, max 480, branco, borda `#D0D5DD`, raio 12, sombra): ícone shield-check 48 → título → subtítulo → [mensagem de estado] → campo Empresa → campo Identificador (+dica) → botão → linha bloqueada do Demo app.
3. **Linha "secure"** (cadeado + "Conexão protegida · acesso restrito") e rodapé "© 2026 MAXCODE42".
Fundo da página `#F2F4F7`. Medidas completas em `tokens.json`.

## 3. Componentes e microcopy (pt-BR)
| Componente | Especificação | Texto |
|---|---|---|
| Título | h2 24/800 navy (22 mobile) | Acesso à proposta |
| Subtítulo | 14/1.5 gray | Informe os dados recebidos para visualizar a proposta comercial. |
| Campo 1 | `label for` + ícone building-2; `autocomplete="organization"`, maxlength 120, `autocapitalize=off`, `spellcheck=false` | Label: Nome da empresa · placeholder: Digite o nome da empresa |
| Campo 2 | ícone hash; `autocomplete="off"`, maxlength 40 | Label: Identificador da proposta · placeholder: Digite o identificador · dica: Maiúsculas, acentos e espaços extras são ignorados. |
| Botão | 48px, royal, ícone log-in | ACESSAR PROPOSTA |
| Linha demo | **não é link** (sem href, sem foco); ícone lock | **Demo app** — disponível após validar o acesso. |
| Toast | `components/toast.js` | espelha a mensagem de erro/expiração |

Placeholders neutros (sem exemplo de valor). Sem campo extra (D1).

## 4. Mapeamento por estado
| Id | Estado | Gatilho | Visual | Texto | ARIA / foco |
|---|---|---|---|---|---|
| E1 | Vazio | carga sem sessão | campos vazios, botão ativo | — | foco automático no campo 1 |
| E2 | Preenchendo | digitação | anel de foco; Enter envia | — | — |
| E3 | Validando | submit | campos disabled, spinner no botão, `aria-busy` | Validando… | `role=status` polite; botão `aria-disabled` |
| E4 | Erro 401 | 401 | msg err no topo do form; campos `aria-invalid` ambos (não indica qual) | Não foi possível validar o acesso. Verifique os dados informados. | `role=alert`; foco no campo 1; `aria-describedby` → msg |
| E4b | Vazio ao enviar | 400/validação local | idem E4 | Informe os dados de acesso. | idem |
| E5 | Bloqueado | 429 + `Retry-After` | msg warn, campos e botão disabled, botão "Aguarde MM:SS" | Muitas tentativas. Tente novamente em N minutos. · Tempo restante: MM:SS | região polite atualiza só a cada minuto; contador visual `aria-hidden`; ao zerar volta a E1 e foca campo 1. Contagem persiste em recarregamento (guardar timestamp final no `sessionStorage`, sem dados do usuário) |
| E6 | Sessão expirada | `sessao reason:expired` / 401 em recurso | msg info, campos limpos | Seu acesso expirou. Informe os dados novamente para continuar. | `role=status` + toast |
| E7 | Acesso concedido | 200 | card troca para ícone check verde + barra de progresso 800ms | Acesso confirmado · Abrindo a proposta… | `role=status`; depois renderiza proposta e foco no `<main>` |
| E8 | Servidor indisponível | 503/500/falha de rede | msg warn, dados mantidos, botão "Tentar novamente" | Serviço temporariamente indisponível. Tente novamente em instantes. | `role=alert`; não consome tentativa visual |
| P1 | Proposta com acesso | N1 ok | barra pós-gate | — | ver §6 |
| D1 | Login do Demo (N2) | clique em Acessar demo app | ver §7 | — | foco no campo Usuário |
| D2 | Demo sem N1 | URL direta | sem tela: redireciona à home (E1, ou E6 se expirou) | — | — |

Erros não devem citar "empresa" nem "identificador" individualmente (contrato). Mensagens 415/500 mostram "Erro interno. Tente novamente." no padrão E8.

## 5. Acessibilidade
- Cada input com `<label for>` visível; sem placeholder como único rótulo; `form` com `aria-labelledby` do título; `novalidate` com validação própria.
- Contrastes AA (valores em `tokens.json`); borda de campo ≥3:1; estados não dependem só de cor (ícone + texto).
- Foco visível 3px `#1F4FD8` (branco sobre navy); ordem: campo 1 → campo 2 → botão; Tab nunca chega ao item bloqueado do Demo.
- Alvos ≥44px; `font-size` de input 16px.
- `aria-live`: erros `role=alert`; carregando/expirado/concedido `role=status`; contagem regressiva sem spam.
- `prefers-reduced-motion`: sem spinner rotativo contínuo/progresso animado (texto + barra estática).

## 6. Pós-gate: proposta, link do demo e sair
- Barra existente da proposta (layout atual da rota proposta detalhada), acrescida de **"Sair do acesso"** (log-out, label visível desktop; só ícone 40×40 com `aria-label` ≤767).
- **"Acessar demo app" só existe nesta tela (após N1)**; na home é a linha bloqueada **não interativa** (decisão: oculto como link, visível como dica). Sem N1 não há href nem import.
- "Sair do acesso": descarta N1+N2 → home E1 + toast "Você saiu do acesso." (confirmar copy).

## 7. Login do Demo App (N2) após o gate
Reusa o `login-view` atual (card `#F4F6F8`, borda `#71889E`, raio 0, 520 max, título 26 `#1E3A8A`, botão `#1956CE` 48). Acréscimos de contexto:
- **Ribbon 28px** navy "Ambiente de demonstração" (sem ID) com ação **"Sair do acesso"** (N1+N2) à direita.
- **Link "← Voltar à proposta"** acima do card (mantém N1).
- Cabeçalho do demo com marca Alvenius (após N1 permitido).
- Após login mock: menu/projetos; o **logout N2** (existente "Sair") retorna a este login e mantém N1.
- Dois níveis visualmente distintos: gate = card branco arredondado moderno (N1); login do demo = card cinza reto legado (N2).

## 8. Responsivo
| Item | Mobile ≤767 | Tablet 768–1079 | Desktop ≥1080 |
|---|---|---|---|
| Padding do main | 24/12 (topo) | 64/32 (centro) | 72/32 (centro) |
| Card | largura 100% − 24, padding 24/16 | max 480 | max 480 |
| Barra | logo 30, sem tag; links só ícone | logo+tag | logo+tag |
| Título | 22 | 24 | 24 |
Teclado virtual: manter botão alcançável (`scroll-margin`; sem altura fixa 100vh no card; `min-height: 100dvh` no container).

## 9. Pacote de delegação ao frontend
- **Escopo:** nova home em `src/web/**` como rota padrão; reutilizar tokens `--prop-*`, `toast.js`, `icons.js`; novas classes `.gate-*`.
- **Entregar:** componentes por §3, estados §4, a11y §5, pós-gate §6–7, responsivo §8.
- **Fora de escopo:** backend/contrato (seguir `contrato-api.md`), validação real, testes.
- **Aceite do designer:** (1) nenhum dado real em qualquer estado/atributo; (2) todos os estados E1–E8, P1, D1 fiéis à maquete; (3) 360×740 e 1897×989 sem overflow; (4) link do demo inexistente antes do N1; (5) mensagens idênticas à §4; (6) navegação só com teclado e leitor de tela; (7) contagem regressiva funcional.

## 10. Riscos e perguntas
1. **Marca Alvenius na home:** a Alvenius é a empresa da proposta (nome real). Por segurança, a home mostra só MAXCODE42; Alvenius × MAXCODE42 aparece após N1. Confirmar.
2. Copy de "Sair do acesso" e do toast de saída.
3. Tag da barra na home ("Acesso à proposta") e linha "Conexão protegida" são opcionais; remover se preferir mais neutro.
4. Mensagem 429 informa tempo restante (dado não sensível); confirmar se deve também aparecer N de tentativas (não recomendado).
5. Contagem após recarregar depende de `Retry-After` do backend (sessionStorage é só UX).
