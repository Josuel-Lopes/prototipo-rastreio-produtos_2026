/**
 * Shell público - Home de acesso, proposta e Demo App
 * Responsabilidade Única: decidir a tela (home de acesso / proposta / demo), integrar com a API
 * e carregar o código protegido do Demo App SOMENTE após o acesso (GET /api/demo/bundle).
 * Não importa estaticamente views/, components/ ou mocks/ (protegidos pelo backend).
 */

import { api } from './services/api-client.js';
import { shellToast } from './shell/toast.js';
import { GateView } from './shell/gate-view.js';
import { captureSharedAccess, clearCredentials, shareAccessLink } from './shell/share-link.js';
import { PropostaView, configurePropostaView } from './proposta/proposta-view.js';

/**
 * Rotas do nível da aplicação: `proposta` (padrão) e `app-demo` (canônica: `?route=app-demo`).
 * Também reconhece o caminho `/app-demo` (e `/app-demo/`): o backend serve o index.html em rotas sem extensão;
 * em hospedagem estática sem rewrite (ex.: GitHub Pages) só a query `?route=app-demo` é garantida.
 * Rotas antigas do demo na raiz (demo, menu, projetos, login, dashboard…) são redirecionadas para app-demo;
 * as telas internas do demo (login mock, menu…) ficam encapsuladas em DemoApp e nunca viram route da aplicação.
 */
const APP_DEMO = 'app-demo';
const LEGACY_DEMO_ROUTES = new Set(['demo', 'menu', 'projetos', 'login', 'dashboard', 'home']);

const RIBBON_HTML = `
  <span class="demo-ribbon__dot" aria-hidden="true"></span>
  <strong class="demo-ribbon__label">Ambiente de demonstração</strong>
  <span class="demo-ribbon__sep" aria-hidden="true">·</span>
  <span class="demo-ribbon__id"><span class="demo-ribbon__desk-inline">Proposta comercial </span><span data-ribbon-id></span></span>
  <span class="demo-ribbon__desk" aria-hidden="true">
    <span class="demo-ribbon__maxcode"><span class="demo-ribbon__sep">·</span> <span class="demo-ribbon__maxcode-text">MAXCODE42 → Alvenius</span></span>
    <span class="demo-ribbon__proposal-only" data-ribbon-version hidden><span class="demo-ribbon__sep">·</span> <span data-ribbon-version-text></span></span>
    <span class="demo-ribbon__demo-only"><span class="demo-ribbon__sep">·</span> Dados fictícios</span>
  </span>`;

class Shell {
  constructor() {
    captureSharedAccess(); // lê e limpa #acesso= antes de qualquer roteamento
    this.root = document.getElementById('app-view');
    this.runtime = null; // { DemoApp } após o bundle
    this.demo = null;
    this.view = 'home';
    this.gate = new GateView(this.root, {
      api,
      toast: shellToast,
      onGranted: () => this.enterAccess(this.targetFromUrl()),
      onResume: () => this.enterAccess(this.targetFromUrl())
    });
    this.proposta = new PropostaView('app-view', {
      onNavigate: (route) => { if (route === APP_DEMO) this.showDemo(); },
      onShareLink: () => shareAccessLink(shellToast),
      onExitAccess: () => this.exitAccess()
    });
  }

  /** Destino pedido na URL: 'app-demo' ou 'proposta' (padrão; rota desconhecida/sem route → proposta, atrás do gate). */
  targetFromUrl() {
    const seg = window.location.pathname.split('/').filter(Boolean).pop();
    if (seg === APP_DEMO) return APP_DEMO;
    const q = new URLSearchParams(window.location.search).get('route');
    const h = window.location.hash.replace(/^#\/?/, '').trim();
    const wanted = (q || h || '').toLowerCase();
    if (wanted === APP_DEMO || LEGACY_DEMO_ROUTES.has(wanted)) return APP_DEMO;
    return 'proposta';
  }

  /** Base do app (sem o caminho /app-demo), para montar URLs de query. */
  baseUrl() {
    return window.location.pathname.replace(/\/app-demo\/?$/, '/');
  }

  /** Atualiza a URL sem recarregar (replace) para a rota canônica do alvo. */
  syncUrl(target, { push = false } = {}) {
    const url = target === APP_DEMO ? `${this.baseUrl()}?route=${APP_DEMO}` : null;
    const fn = push ? 'pushState' : 'replaceState';
    try {
      if (target === APP_DEMO) {
        if (window.location.search !== `?route=${APP_DEMO}` || window.location.hash || /\/app-demo\/?$/.test(window.location.pathname)) {
          window.history[fn](null, '', url);
        }
      } else if (new URLSearchParams(window.location.search).get('route') !== 'proposta') {
        window.history[fn](null, '', `${this.baseUrl()}?route=proposta`);
      }
    } catch { /* history indisponível */ }
  }

  async init() {
    api.onUnauthorized((reason) => this.showHome({ notice: reason }));

    const onRoute = () => {
      if (this.view === 'home') return;
      const target = this.targetFromUrl();
      if (target === APP_DEMO && this.view !== 'demo') this.showDemo({ fromUrl: true });
      else if (target === 'proposta' && this.view !== 'proposta') this.showProposta({ fromUrl: true });
    };
    window.addEventListener('popstate', onRoute);
    window.addEventListener('hashchange', onRoute);

    let session;
    try {
      session = await api.sessao();
    } catch {
      this.showHome({ notice: 'unavailable' });
      return;
    }
    if (session && session.authenticated) {
      await this.enterAccess(this.targetFromUrl());
      return;
    }
    api.clearToken();
    this.showHome({ notice: session && session.reason === 'expired' ? 'expired' : null });
  }

  /* ------------------------------- loader ------------------------------- */

  /** Loader no tema da home (fade-in/out; mínimo ~350ms para não piscar; fundo navy evita flash branco). */
  showLoader(text) {
    document.documentElement.classList.add('has-loader');
    let el = document.getElementById('gate-loader');
    if (el) { el.querySelector('p').textContent = text; return; }
    el = document.createElement('div');
    el.id = 'gate-loader';
    el.className = 'gate-loader';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.innerHTML = '<div class="gate-loader-in"><img src="assets/logo-maxcode42-horizontal.png" alt="MAXCODE42" width="134" height="38"><div class="gate-loader-bar" aria-hidden="true"><i></i></div><p></p></div>';
    el.querySelector('p').textContent = text;
    document.body.appendChild(el);
    this.loaderAt = Date.now();
    void el.offsetWidth;
    el.classList.add('is-in');
  }

  hideLoader() {
    const el = document.getElementById('gate-loader');
    if (!el) return;
    const wait = Math.max(0, 350 - (Date.now() - (this.loaderAt || 0)));
    setTimeout(() => {
      el.classList.remove('is-in');
      setTimeout(() => { el.remove(); document.documentElement.classList.remove('has-loader'); }, 340);
    }, wait);
  }

  /* ------------------------------- telas ------------------------------- */

  resetChrome() {
    document.querySelector('.demo-ribbon')?.remove();
    document.body.classList.remove('route-proposta', 'route-demo-shell', 'is-demo');
    this.proposta.closePrintLightbox?.();
    this.proposta.teardownScrollFab?.();
    this.root.classList.remove('is-flush');
  }

  /** Home de acesso (nível 1). notice: 'expired' | 'left' | 'unavailable' | null */
  showHome({ notice = null, resume = false } = {}) {
    if (!resume) clearCredentials(); // todo encerramento do acesso (Sair, expiração, 401): limpa memória + posição do FAB
    this.view = 'home';
    this.hideLoader();
    this.resetChrome();
    this.proposta.releasePrints?.();
    this.proposta.data = null;
    this.proposta.dataSignature = '';
    document.body.classList.add('route-home');
    document.title = 'Acesso à proposta · MAXCODE42';
    const header = document.getElementById('app-header');
    if (header) { header.style.display = 'none'; header.innerHTML = ''; }
    document.getElementById('modal-root')?.replaceChildren();
    this.gate.render({ notice, resume });
    window.scrollTo(0, 0);
  }

  /** Carrega o Demo App (protegido) via bundle autenticado: fetch + Authorization -> Blob -> import(). */
  async loadRuntime() {
    if (this.runtime) return this.runtime;
    if (api.isStatic()) {
      // Modo estático (sem backend): os módulos do demo são servidos como arquivos ES (relativos a este módulo)
      if (!api.hasToken()) { const e = new Error('Acesso não autorizado.'); e.status = 401; throw e; }
      const [icons, demo] = await Promise.all([import('./components/icons.js'), import('./views/demo-app.js')]);
      configurePropostaView({ lucide: icons.lucide });
      this.runtime = { DemoApp: demo.DemoApp };
      return this.runtime;
    }
    const source = await api.getDemoBundleSource();
    const blobUrl = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
    let bundle;
    try {
      bundle = await import(blobUrl);
    } finally {
      URL.revokeObjectURL(blobUrl);
    }
    const load = bundle.default;
    configurePropostaView({ lucide: load('components/icons.js').lucide });
    this.runtime = { DemoApp: load('views/demo-app.js').DemoApp };
    return this.runtime;
  }

  /** Após validar/sessão válida: carrega o código protegido e abre a proposta (ou o demo, se pedido). */
  async enterAccess(target = 'proposta') {
    this.showLoader(target === APP_DEMO ? 'Carregando demo…' : 'Carregando proposta…');
    try {
      await this.loadRuntime();
    } catch (err) {
      this.hideLoader();
      if (err && err.status === 401) return; // handler já voltou à home (sessão expirada)
      this.showHome({ notice: 'unavailable', resume: true });
      return;
    }
    if (target === APP_DEMO) this.showDemo({ fromUrl: true });
    else this.showProposta({ fromUrl: true });
  }

  /** Faixa de rodapé "Ambiente de demonstração" (sem link Sair; a saída fica nos headers). */
  mountRibbon(ariaLabel) {
    document.querySelector('.demo-ribbon')?.remove();
    const ribbon = document.createElement('div');
    ribbon.className = 'demo-ribbon';
    ribbon.setAttribute('role', 'note');
    ribbon.setAttribute('aria-label', ariaLabel);
    ribbon.innerHTML = RIBBON_HTML;
    document.body.appendChild(ribbon);
  }

  async showProposta({ fromUrl = false } = {}) {
    this.view = 'proposta';
    if (!fromUrl) this.syncUrl('proposta', { push: true });
    this.resetChrome();
    document.body.classList.remove('route-home');
    document.body.classList.add('is-demo', 'route-proposta');
    const header = document.getElementById('app-header');
    if (header) { header.style.display = 'none'; header.innerHTML = ''; }

    this.mountRibbon('Ambiente de demonstração. Proposta comercial MAXCODE42 para Alvenius. Dados fictícios.');

    await this.proposta.render();
    window.scrollTo({ top: 0 });
    this.hideLoader();
    if (this.view !== 'proposta') return;
    const main = this.root.querySelector('main.proposal-container');
    if (main) {
      main.setAttribute('tabindex', '-1');
      main.focus({ preventScroll: true });
    }
  }

  /** Demo App: primeiro o login mock (nível 2); logado, menu/projetos. */
  showDemo({ fromUrl = false } = {}) {
    if (!this.runtime) { this.enterAccess(APP_DEMO); return; }
    this.view = 'demo';
    this.syncUrl(APP_DEMO, { push: !fromUrl });
    this.resetChrome();
    this.proposta.releasePrints?.();
    document.body.classList.remove('route-home');
    document.body.classList.add('is-demo', 'route-demo-shell');
    document.title = 'Rastreio de Produtos | Alvenius';

    this.mountRibbon('Ambiente de demonstração. MAXCODE42 para Alvenius. Dados fictícios.'); // rodapé (substitui a faixa superior)

    if (!this.demo) {
      this.demo = new this.runtime.DemoApp({
        onBackToProposal: () => this.showProposta(),
        onExitAccess: () => this.exitAccess()
      });
    }
    this.demo.start();
    requestAnimationFrame(() => this.hideLoader());
  }

  /** "Sair do acesso": encerra nível 1 + nível 2 e volta à home. */
  async exitAccess() {
    await api.sair();
    Object.keys(sessionStorage).filter((k) => k.startsWith('app_')).forEach((k) => sessionStorage.removeItem(k));
    if (this.demo) this.demo.currentUser = null;
    try { window.history.replaceState(null, '', `${this.baseUrl()}?route=proposta`); } catch { /* noop */ }
    this.showHome({ notice: 'left' });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new Shell().init();
});
