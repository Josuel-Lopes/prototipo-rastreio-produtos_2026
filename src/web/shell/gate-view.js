/**
 * Home / Gate de acesso à proposta (nível 1)
 * Layout: docs/designer/home-acesso-proposta/ (estados E1–E8).
 * Regra de não vazamento: nenhum nome de empresa, identificador ou exemplo é exibido/guardado aqui;
 * os valores digitados só vão ao POST /api/acesso/validar e não são persistidos.
 */

import { MSG_UNAVAILABLE } from '../services/api-client.js';
import { APP_VERSION, PROPOSAL_ID_MASK } from '../config.js';
import { bindIdMask } from './id-mask.js';
import { takeSharedAccess, rememberCredentials } from './share-link.js';
import { IRON_TRIANGLE_PILLARS, renderIronTriangle } from './iron-triangle.js';

const BLOCK_KEY = 'acesso_bloqueio_ate'; // só o instante final (UX); sem dados do usuário
const DEFAULT_RETRY_SECONDS = 600;       // janela do contrato, se Retry-After não estiver legível (CORS)

const MSG = {
  empty: 'Informe os dados de acesso.',
  invalid: 'Não foi possível validar o acesso. Verifique os dados informados.',
  expired: 'Seu acesso expirou. Informe os dados novamente para continuar.',
  unavailable: MSG_UNAVAILABLE,
  leave: 'Você saiu do acesso à proposta.'
};

const ic = (name, cls = '') => `<svg class="gate-ic ${cls}" aria-hidden="true" focusable="false"><use href="#i-${name}"/></svg>`;
const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
const prefersReducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const ARCHITECTURE_PRACTICES = [
  { label: 'Clean Architecture' },
  { label: 'APIs &amp; Microsserviços' },
  { label: 'Cloud/Kubernetes' },
  { label: 'Segurança Zero Trust' },
  { label: 'LGPD' },
  { label: 'Continuous QA' },
  { label: '100% humano (artesão) + IA (Inteligência Artificial)', highlight: true }
];

/** Painel institucional (conteúdo público do site da MAXCODE42; sem dados da proposta). */
const INFO_PANEL = `
        <aside class="gate-info" aria-label="Sobre a MAXCODE42">
          <svg class="gate-geo" viewBox="0 0 340 340" fill="none" stroke="#9CC3FF" stroke-width="1.5" aria-hidden="true"><circle cx="170" cy="170" r="160"/><circle cx="170" cy="170" r="110"/><rect x="90" y="90" width="160" height="160" rx="16" transform="rotate(15 170 170)"/></svg>
          <details class="gate-details" id="gate-det" open>
            <summary><span>Conheça a MAXCODE42</span>${ic('chevron-down')}</summary>
            <div class="gate-info-body">
              <span class="gate-eyebrow">${ic('lock')}Acesso restrito à sua proposta</span>
              <h2>Tecnologia e Inovação</h2>
              <p class="gate-lead">Desenvolvendo soluções com entrega contínua e experiência satisfatória, gerando impacto com desenvolvimento orgânico e planejamento.</p>
              <ul class="gate-stats" aria-label="A MAXCODE42 em números">
                <li><strong>8+</strong><span>Anos Exp.</span></li>
                <li><strong>50</strong><span>Repositórios</span></li>
                <li><strong>26</strong><span>Projetos</span></li>
                <li><strong>100%</strong><span>Humano + IA</span></li>
              </ul>
              <div class="gate-blocks">
                <article class="gate-blk"><div class="gate-ib" aria-hidden="true">${ic('code-xml')}</div><h3>Construindo seu software</h3><p>Código limpo, produto no centro e entregas orgânicas contínuas: Clean Architecture, APIs &amp; Microsserviços, SaaS Multitenant e CI/CD &amp; DevOps.</p></article>
                <article class="gate-blk"><div class="gate-ib" aria-hidden="true">${ic('cloud')}</div><h3>Infraestrutura em Nuvem</h3><p>Cloud · Kubernetes: clusters escaláveis e alta disponibilidade.</p></article>
                <article class="gate-blk"><div class="gate-ib" aria-hidden="true">${ic('shield-check')}</div><h3>Segurança &amp; Privacidade</h3><p>Zero Trust · LGPD: blindagem de dados, chaves criptográficas e controle de acesso.</p></article>
                <article class="gate-blk"><div class="gate-ib" aria-hidden="true">${ic('check')}</div><h3>Radar de Qualidade &amp; QA</h3><p>Continuous QA: validação contínua e testes automatizados com transparência.</p></article>
              </div>
              <section class="gate-pillars" aria-label="Escopo, tempo, qualidade e custo">
                <div class="gate-pillars-visual">
                  ${renderIronTriangle({ size: 176, className: 'gate-pillars-svg' })}
                </div>
                <div class="gate-pillars-body">
                  <h3>Escopo, tempo, qualidade e custo</h3>
                  <p>Equilíbrio contínuo entre entregas, prazo e investimento, mantendo a qualidade no centro de cada projeto.</p>
                  <ul class="gate-pillars-badges" aria-label="Pilares de gestão de projetos">${IRON_TRIANGLE_PILLARS.map((p) => `<li>${p}</li>`).join('')}</ul>
                  <div class="gate-pillars-arch">
                    <h4 class="gate-pillars-subtitle">Arquitetura &amp; Boas Práticas Adotadas:</h4>
                    <ul class="gate-pillars-arch-list" aria-label="Arquitetura e boas práticas adotadas">${ARCHITECTURE_PRACTICES.map((item) => `<li${item.highlight ? ' class="is-highlight"' : ''}>${item.label}</li>`).join('')}</ul>
                  </div>
                </div>
              </section>
              <div class="gate-trust">${ic('messages-square')}<span>Comunicação direta para transformar sua ideia em software pronto para produção.</span></div>
              <div class="gate-info-foot">
                <ul class="gate-seals" aria-label="Diferenciais"><li>Sprints Previsíveis</li><li>Arquitetura Escalável</li><li>Segurança &amp; LGPD</li></ul>
                <a class="gate-ext" href="https://maxcode42.com.br" target="_blank" rel="noopener noreferrer">Conhecer a MAXCODE42${ic('external-link')}<span class="gate-sr">(abre em nova aba)</span></a>
              </div>
            </div>
          </details>
        </aside>`;

export class GateView {
  /**
   * @param {HTMLElement} container
   * @param {{ api: object, toast: object, onGranted: Function }} deps
   */
  constructor(container, { api, toast, onGranted, onResume }) {
    this.container = container;
    this.api = api;
    this.toast = toast;
    this.onGranted = onGranted;
    this.onResume = onResume;
    this.resume = false;
    this.timer = null;
    this.busy = false;
    this.blockedUntil = 0;
  }

  /** Renderiza a home. notice: 'expired' | 'left' | 'unavailable' | null */
  render({ notice = null, resume = false } = {}) {
    this.resume = resume;
    this.stopCountdown();
    this.busy = false;
    this.blockedUntil = 0;
    this.toastedBlock = false;
    this.container.innerHTML = `
      <div class="gate-page">
        <header class="gate-bar" role="banner">
          <div class="gate-bar-in">
            <img class="gate-bar-logo" src="assets/logo-maxcode42-horizontal.png" alt="MAXCODE42" width="134" height="38" decoding="async">
          </div>
        </header>
        <div class="gate-split">
        <section class="gate-login" aria-label="Acesso">
        <main class="gate-main" id="gate-main" tabindex="-1">
          <div class="gate-toast-layer" id="gate-toast-layer"></div>
          <form class="gate-card" id="gate-form" novalidate aria-labelledby="gate-title">
            <div class="gate-icon" id="gate-icon">${ic('shield')}</div>
            <h1 class="gate-title" id="gate-title">Acesso à proposta</h1>
            <p class="gate-sub">Informe os dados recebidos para acessar sua proposta comercial.</p>
            <div class="gate-field">
              <div class="gate-float">
                <input id="gate-company" name="company" type="text" autocomplete="organization" autocapitalize="off"
                       spellcheck="false" maxlength="120" placeholder="Nome ou nome completo da empresa" required>
                <label for="gate-company">${ic('building')}<span>Nome da empresa</span></label>
              </div>
            </div>
            <div class="gate-field">
              <div class="gate-float">
                <input id="gate-proposal" name="proposalId" type="text" autocomplete="off" autocapitalize="off"
                       spellcheck="false" placeholder="${PROPOSAL_ID_MASK.template}" required aria-describedby="gate-hint" inputmode="text">
                <label for="gate-proposal">${ic('tag')}<span>Identificador da proposta</span></label>
                <span class="gate-ghost" aria-hidden="true"><i id="gate-ghost-t"></i><b id="gate-ghost-r"></b></span>
              </div>
              <p class="gate-hint" id="gate-hint">Os hífens são inseridos automaticamente; maiúsculas e espaços extras são ignorados.</p>
            </div>
            <div class="gate-sr" id="gate-live" role="status" aria-live="polite"></div>
            <button class="gate-cta" id="gate-submit" type="submit"></button>
            <div class="gate-locked">${ic('lock')}<span><strong>Demo app</strong> · disponível após validar o acesso.</span></div>
            <p class="gate-version" aria-label="Versão da aplicação">v${APP_VERSION}</p>
          </form>
          <p class="gate-secure">${ic('lock')}Conexão protegida · acesso restrito</p>
        </main>
        </section>
        ${INFO_PANEL}
        <div class="gate-bleed" aria-hidden="true"><svg viewBox="0 0 340 340" fill="none" stroke="#7FA8F0" stroke-width="1.5"><circle cx="170" cy="170" r="160"/><circle cx="170" cy="170" r="110"/><rect x="90" y="90" width="160" height="160" rx="16" transform="rotate(15 170 170)"/></svg></div>
        </div>
        <footer class="gate-footer" role="contentinfo"><span>MAXCODE42</span><span class="gate-sep" aria-hidden="true">·</span><span>Proposta comercial</span><span class="gate-sep" aria-hidden="true">·</span><span>2026</span></footer>
      </div>`;

    this.form = this.container.querySelector('#gate-form');
    this.company = this.container.querySelector('#gate-company');
    this.proposal = this.container.querySelector('#gate-proposal');
    this.submitBtn = this.container.querySelector('#gate-submit');
    this.layer = this.container.querySelector('#gate-toast-layer');
    this.iconBox = this.container.querySelector('#gate-icon');
    this.live = this.container.querySelector('#gate-live');

    // Floating label: will-change só durante a transição; animações só após o primeiro render
    const animate = (e) => {
      const box = e.target.closest && e.target.closest('.gate-float');
      if (!box) return;
      box.classList.add('is-animating');
      clearTimeout(box._anim);
      box._anim = setTimeout(() => box.classList.remove('is-animating'), 400);
    };
    ['focusin', 'focusout', 'input'].forEach((ev) => this.form.addEventListener(ev, animate));
    this.form.addEventListener('transitionend', (e) => {
      const box = e.target.closest && e.target.closest('.gate-float');
      if (box && e.propertyName === 'transform') { clearTimeout(box._anim); box.classList.remove('is-animating'); }
    });
    requestAnimationFrame(() => requestAnimationFrame(() => this.form && this.form.classList.add('gate-form-ready')));

    this.paintGhost = bindIdMask(this.proposal, this.container.querySelector('#gate-ghost-t'), this.container.querySelector('#gate-ghost-r'));

    // link compartilhado: pré-preenche (sem submeter); o usuário ainda clica em entrar
    const shared = takeSharedAccess();
    if (shared) {
      this.company.value = shared.empresa;
      this.proposal.value = shared.id;
      this.paintGhost();
      [this.company, this.proposal].forEach((el) => el.dispatchEvent(new Event('input', { bubbles: true })));
    }

    // erro de campo some ao digitar
    [this.company, this.proposal].forEach((el) => el.addEventListener('input', () => el.removeAttribute('aria-invalid')));

    this.form.addEventListener('submit', (e) => {
      e.preventDefault();
      this.submit();
    });

    this.bindDetails();
    this.setIdle();

    const until = this.readBlock();
    if (until) {
      this.startBlock(until);
      return;
    }
    if (notice === 'expired') {
      this.notify('info', MSG.expired);
    } else if (notice === 'left') {
      this.toast.success('Acesso encerrado', MSG.leave, Math.max(6500, 70 * MSG.leave.length + 3000));
    } else if (notice === 'unavailable') {
      this.setUnavailable(MSG.unavailable);
    }
    this.company.focus();
  }

  /** Painel institucional: aberto em ≥768; colapsável (fechado) no mobile. */
  bindDetails() {
    const det = this.container.querySelector('#gate-det');
    if (!det || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => { det.open = !mq.matches; };
    sync();
    if (mq.addEventListener) mq.addEventListener('change', sync);
    det.querySelector('summary').addEventListener('click', (e) => { if (!mq.matches) e.preventDefault(); });
  }

  /* ------------------------------ helpers de UI ------------------------------ */

  setButton(icon, labelHtml, { busy = false, disabled = false, spin = false } = {}) {
    this.submitBtn.innerHTML = `${ic(icon, spin ? 'gate-spin' : '')}<span>${labelHtml}</span>`;
    this.submitBtn.classList.toggle('is-busy', busy);
    this.submitBtn.disabled = disabled;
    if (busy) this.submitBtn.setAttribute('aria-disabled', 'true');
    else this.submitBtn.removeAttribute('aria-disabled');
  }

  setIdle() {
    this.form.removeAttribute('aria-busy');
    this.iconBox.className = 'gate-icon';
    this.iconBox.innerHTML = ic('shield');
    this.setFieldsDisabled(false);
    this.setButton('log-in', 'Acessar proposta');
  }

  setUnavailable(text) {
    this.iconBox.className = 'gate-icon is-warn';
    this.iconBox.innerHTML = ic('cloud-off');
    this.setButton('refresh', 'Tentar novamente');
    this.notify('warn', text);
  }

  setFieldsDisabled(disabled) {
    this.company.disabled = disabled;
    this.proposal.disabled = disabled;
  }

  /** Marca/limpa erro (aria-invalid) nos campos informados. */
  setInvalid(invalid, fields = [this.company, this.proposal]) {
    fields.forEach((el) => {
      if (invalid) el.setAttribute('aria-invalid', 'true');
      else el.removeAttribute('aria-invalid');
    });
  }

  clearMessage() {
    this.dismissToast(true);
    this.setInvalid(false);
  }

  /**
   * Toast ancorado no topo do login (sobreposto: não desloca nada).
   * kind: err | warn | info. Textos fixos/genéricos (sem eco de dados digitados).
   */
  notify(kind, text) {
    this.dismissToast(true);
    const el = document.createElement('div');
    el.className = `gate-toast is-${kind}`;
    el.setAttribute('role', kind === 'info' ? 'status' : 'alert');
    el.setAttribute('aria-live', kind === 'info' ? 'polite' : 'assertive');
    el.innerHTML = `${ic(kind === 'err' ? 'alert' : kind === 'warn' ? 'cloud-off' : 'clock')}<span class="gate-toast-t"></span><button type="button" class="gate-toast-x" aria-label="Fechar aviso">&times;</button>`;
    el.querySelector('.gate-toast-t').textContent = text;
    el.querySelector('.gate-toast-x').addEventListener('click', () => this.dismissToast());
    this.layer.appendChild(el);
    this.toastEl = el;
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-in')));

    // Duração proporcional ao texto; pausa em hover/foco
    let left = Math.max(4000, 60 * text.length + 1500);
    let started = 0;
    const run = () => { started = Date.now(); clearTimeout(el._t); el._t = setTimeout(() => this.dismissToast(), left); };
    const pause = () => { clearTimeout(el._t); left = Math.max(1500, left - (Date.now() - started)); };
    el.addEventListener('mouseenter', pause);
    el.addEventListener('mouseleave', run);
    el.addEventListener('focusin', pause);
    el.addEventListener('focusout', run);
    run();
  }

  dismissToast(immediate = false) {
    const el = this.toastEl;
    if (!el) return;
    this.toastEl = null;
    clearTimeout(el._t);
    if (immediate || prefersReducedMotion()) { el.remove(); return; }
    el.classList.remove('is-in');
    el.classList.add('is-out');
    setTimeout(() => el.remove(), 320);
  }

  /** Erro de validação: limpa valores, marca campos e foca o primeiro inválido. */
  failFields(text, invalidFields) {
    invalidFields.forEach((el) => { el.value = ''; });
    this.paintGhost();
    this.setInvalid(true, invalidFields);
    this.notify('err', text);
    invalidFields[0].focus();
  }

  /* --------------------------------- envio --------------------------------- */

  async submit() {
    if (this.busy || this.blockedUntil) return;
    const company = this.company.value.trim();
    const proposalId = this.proposal.value.trim();

    // Acesso já validado, mas o carregamento falhou (E8): "Tentar novamente" retoma sem pedir os dados
    if (this.resume && !company && !proposalId && this.api.hasToken()) {
      this.resume = false;
      this.busy = true;
      this.clearMessage();
      this.setFieldsDisabled(true);
      this.setButton('spin', 'Validando…', { busy: true, spin: true });
      this.live.textContent = 'Validando acesso…';
      this.onResume();
      return;
    }

    if (!company || !proposalId) {
      this.failFields(MSG.empty, [this.company, this.proposal].filter((el) => !el.value.trim()));
      return;
    }

    this.busy = true;
    this.clearMessage();
    this.form.setAttribute('aria-busy', 'true');
    this.setFieldsDisabled(true);
    this.setButton('spin', 'Validando…', { busy: true, spin: true });
    this.live.textContent = 'Validando acesso…';

    try {
      await this.api.validar(company, proposalId);
    } catch (err) {
      this.busy = false;
      this.live.textContent = '';
      this.form.removeAttribute('aria-busy');
      this.handleError(err);
      return;
    }
    this.busy = false;
    this.live.textContent = '';
    this.company.value = '';
    this.proposal.value = '';
    this.paintGhost();
    rememberCredentials(company, proposalId);
    this.showGranted();
  }

  handleError(err) {
    const status = err && err.status;
    this.setIdle();

    if (status === 429) {
      const seconds = err.retryAfter || DEFAULT_RETRY_SECONDS;
      const until = Date.now() + seconds * 1000;
      try { sessionStorage.setItem(BLOCK_KEY, String(until)); } catch { /* sem storage */ }
      this.startBlock(until);
      return;
    }
    if (err && err.unavailable) {
      const text = status === 500 || status === 415 ? err.message : MSG.unavailable;
      this.setUnavailable(text);
      this.company.focus();
      return;
    }
    const text = status === 400 ? MSG.empty : MSG.invalid;
    this.failFields(text, [this.company, this.proposal]);
  }

  /* ------------------------------ acesso concedido ------------------------------ */

  showGranted() {
    this.stopCountdown();
    const main = this.container.querySelector('#gate-main');
    main.innerHTML = `
      <div class="gate-card" role="group" aria-labelledby="gate-title">
        <div class="gate-icon is-ok">${ic('check')}</div>
        <h1 class="gate-title" id="gate-title">Acesso confirmado</h1>
        <p class="gate-sub" role="status">Abrindo a proposta…</p>
        <div class="gate-progress" aria-hidden="true"><i></i></div>
      </div>`;
    setTimeout(() => this.onGranted(), prefersReducedMotion() ? 200 : 800);
  }

  /* --------------------------------- bloqueio --------------------------------- */

  readBlock() {
    let until = 0;
    try { until = Number.parseInt(sessionStorage.getItem(BLOCK_KEY), 10) || 0; } catch { /* noop */ }
    if (until > Date.now()) return until;
    try { sessionStorage.removeItem(BLOCK_KEY); } catch { /* noop */ }
    return 0;
  }

  startBlock(until) {
    this.stopCountdown();
    this.blockedUntil = until;
    this.lastMinutes = null;
    this.iconBox.className = 'gate-icon is-warn';
    this.iconBox.innerHTML = ic('clock');
    this.setFieldsDisabled(true);
    this.setInvalid(false);
    this.tick();
    this.timer = setInterval(() => this.tick(), 1000);
  }

  tick() {
    const remaining = Math.max(0, Math.ceil((this.blockedUntil - Date.now()) / 1000));
    if (remaining <= 0) {
      this.endBlock();
      return;
    }
    const minutes = Math.ceil(remaining / 60);
    this.setButton('clock', `Aguarde <span class="tabular">${mmss(remaining)}</span>`, { disabled: true });
    if (minutes !== this.lastMinutes) { // região polite só muda a cada minuto
      this.lastMinutes = minutes;
      const text = `Muitas tentativas. Tente novamente em ${minutes} ${minutes === 1 ? 'minuto' : 'minutos'}.`;
      this.live.textContent = text;
      if (!this.toastedBlock) {
        this.toastedBlock = true;
        this.notify('warn', text);
      }
    }
  }

  endBlock() {
    this.stopCountdown();
    try { sessionStorage.removeItem(BLOCK_KEY); } catch { /* noop */ }
    this.blockedUntil = 0;
    this.toastedBlock = false;
    this.clearMessage();
    this.setIdle();
    this.company.focus();
  }

  stopCountdown() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }
}
