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
import { getHistoricalDemoBadgeInfo } from './version.js';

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
    <span class="demo-ribbon__demo-only demo-ribbon__version-link" data-ribbon-demo-version hidden><span class="demo-ribbon__sep">·</span> <span data-ribbon-demo-version-text></span></span>
  </span>`;

class Shell {
  constructor() {
    captureSharedAccess(); // lê e limpa #acesso= antes de qualquer roteamento
    this.root = document.getElementById('app-view');
    this.runtime = null; // { DemoApp } após o bundle
    this.runtimeVersion = null; // versão do bundle atualmente carregado
    this.activeVersion = null; // versão da proposta/app ativa na sessão
    this.activeProposalId = null; // proposta de origem (ex.: PROP-2026-011, PROP-2026-012)
    this.activeBuildVersion = null; // versão da build do app (ex.: 0.6.0, 0.7.0)
    this.demo = null;
    this.view = 'home';
    this.gate = new GateView(this.root, {
      api,
      toast: shellToast,
      onGranted: () => this.enterAccess(this.targetFromUrl()),
      onResume: () => this.enterAccess(this.targetFromUrl())
    });
    this.proposta = new PropostaView('app-view', {
      toast: shellToast,
      onNavigate: (route, opts = {}) => {
        if (route === APP_DEMO) {
          this.showDemo({
            versao: opts.versao,
            proposalId: opts.proposalId,
            buildVersion: opts.buildVersion
          });
        }
      },
      onVersionChange: (versao, { push = false } = {}) => {
        this.activeVersion = versao || null;
        this.syncUrl('proposta', { push, versao: this.activeVersion });
      },
      onShareLink: () => shareAccessLink(shellToast, this.activeVersion),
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

  /** Versão pedida na query string (`?versao=<pv>`), se presente. */
  versionFromUrl() {
    const v = new URLSearchParams(window.location.search).get('versao');
    return v ? v.trim() : null;
  }

  /** Base do app (sem o caminho /app-demo), para montar URLs de query. */
  baseUrl() {
    return window.location.pathname.replace(/\/app-demo\/?$/, '/');
  }

  /** Atualiza a URL sem recarregar (replace/push) para a rota canônica do alvo, preservando versao (e proposta/build no demo; view na proposta). */
  syncUrl(target, { push = false, versao = undefined, proposalId = undefined, buildVersion = undefined } = {}) {
    const current = new URLSearchParams(window.location.search);
    const params = new URLSearchParams();
    params.set('route', target === APP_DEMO ? APP_DEMO : 'proposta');
    const v = versao !== undefined ? versao : (this.activeVersion || this.versionFromUrl());
    if (v) params.set('versao', v);
    if (target === APP_DEMO) {
      const prop = proposalId !== undefined ? proposalId : (this.activeProposalId || current.get('proposta'));
      const build = buildVersion !== undefined ? buildVersion : (this.activeBuildVersion || current.get('build'));
      if (prop) params.set('proposta', prop);
      if (build) params.set('build', build);
    } else {
      const view = current.get('view');
      const topico = current.get('topico');
      if (view) params.set('view', view);
      if (topico) params.set('topico', topico);
    }
    const nextSearch = `?${params.toString()}`;
    const url = `${this.baseUrl()}${nextSearch}`;
    const fn = push ? 'pushState' : 'replaceState';
    try {
      const needsUpdate = window.location.search !== nextSearch
        || Boolean(window.location.hash)
        || /\/app-demo\/?$/.test(window.location.pathname);
      if (needsUpdate) {
        window.history[fn](null, '', url);
      }
    } catch { /* history indisponível */ }
  }

  async init() {
    api.onUnauthorized((reason) => this.showHome({ notice: reason }));

    const onRoute = () => {
      if (this.view === 'home') return;
      const target = this.targetFromUrl();
      const urlVersion = this.versionFromUrl();
      if (target === APP_DEMO && (this.view !== 'demo' || (urlVersion && urlVersion !== this.activeVersion))) {
        this.showDemo({ fromUrl: true, versao: urlVersion });
      } else if (target === 'proposta' && this.view !== 'proposta') {
        this.showProposta({ fromUrl: true, versao: urlVersion });
      }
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
    this.activeVersion = null;
    this.activeProposalId = null;
    this.activeBuildVersion = null;
    try {
      sessionStorage.removeItem('app_demo_version');
      sessionStorage.removeItem('app_demo_proposal_id');
      sessionStorage.removeItem('app_demo_build_version');
    } catch { /* noop */ }
    if (typeof window !== 'undefined') {
      delete window.__ALVENIUS_DEMO_VERSION__;
      delete window.__ALVENIUS_DEMO_CONTEXT__;
    }
    this.runtime = null;
    this.runtimeVersion = null;
    this.demo = null;
    this.hideLoader();
    this.resetChrome();
    this.proposta.releasePrints?.();
    this.proposta.resetVersionState?.();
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
  async loadRuntime(versao = null) {
    const wanted = versao ? String(versao).trim() : null;
    if (this.runtime && this.runtimeVersion === wanted) return this.runtime;
    if (api.isStatic()) {
      // Modo estático (sem backend): os módulos do demo são servidos como arquivos ES (relativos a este módulo)
      if (!api.hasToken()) { const e = new Error('Acesso não autorizado.'); e.status = 401; throw e; }
      if (!this.runtime) {
        const [icons, demo] = await Promise.all([import('./components/icons.js'), import('./views/demo-app.js')]);
        configurePropostaView({ lucide: icons.lucide });
        this.runtime = { DemoApp: demo.DemoApp };
      }
      this.runtimeVersion = wanted;
      return this.runtime;
    }
    let source;
    let resolvedVersion = wanted;
    try {
      source = await api.getDemoBundleSource(wanted);
    } catch (err) {
      if (err && (err.status === 400 || err.status === 404) && wanted) {
        shellToast.warning('Versão indisponível', `A versão "${wanted}" não foi encontrada. Carregando a versão padrão.`);
        resolvedVersion = null;
        this.activeVersion = null;
        source = await api.getDemoBundleSource(null);
      } else {
        throw err;
      }
    }
    const blobUrl = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
    let bundle;
    try {
      bundle = await import(blobUrl);
    } finally {
      URL.revokeObjectURL(blobUrl);
    }
    const load = bundle.default;
    configurePropostaView({ lucide: load('components/icons.js').lucide });
    if (this.runtimeVersion !== resolvedVersion) this.demo = null;
    this.runtime = { DemoApp: load('views/demo-app.js').DemoApp };
    this.runtimeVersion = resolvedVersion;
    return this.runtime;
  }

  /** Após validar/sessão válida: carrega o código protegido e abre a proposta (ou o demo, se pedido). */
  async enterAccess(target = 'proposta') {
    const urlVersion = this.versionFromUrl();
    this.activeVersion = urlVersion;
    this.showLoader(target === APP_DEMO ? 'Carregando demo…' : 'Carregando proposta…');
    try {
      await this.loadRuntime(target === APP_DEMO ? urlVersion : null);
    } catch (err) {
      this.hideLoader();
      if (err && err.status === 401) return; // handler já voltou à home (sessão expirada)
      this.showHome({ notice: 'unavailable', resume: true });
      return;
    }
    if (target === APP_DEMO) await this.showDemo({ fromUrl: true, versao: this.activeVersion });
    else await this.showProposta({ fromUrl: true, versao: this.activeVersion });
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

  async showProposta({ fromUrl = false, versao = undefined } = {}) {
    this.view = 'proposta';
    const targetVersion = versao !== undefined ? versao : (this.activeVersion || this.versionFromUrl());
    if (targetVersion !== undefined) this.activeVersion = targetVersion || null;
    if (!fromUrl) this.syncUrl('proposta', { push: true, versao: this.activeVersion });
    this.resetChrome();
    document.body.classList.remove('route-home');
    document.body.classList.add('is-demo', 'route-proposta');
    const header = document.getElementById('app-header');
    if (header) { header.style.display = 'none'; header.innerHTML = ''; }

    this.mountRibbon('Ambiente de demonstração. Proposta comercial MAXCODE42 para Alvenius. Dados fictícios.');

    await this.proposta.render(this.activeVersion);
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
  async showDemo({ fromUrl = false, versao = undefined, proposalId = undefined, buildVersion = undefined } = {}) {
    const urlParams = new URLSearchParams(window.location.search);
    const urlProposal = (urlParams.get('proposta') || '').trim() || null;
    const urlBuild = (urlParams.get('build') || '').trim() || null;
    let savedVersion = null;
    let savedProposal = null;
    let savedBuild = null;
    try {
      savedVersion = sessionStorage.getItem('app_demo_version');
      savedProposal = sessionStorage.getItem('app_demo_proposal_id');
      savedBuild = sessionStorage.getItem('app_demo_build_version');
    } catch { /* noop */ }

    const targetVersion = versao !== undefined
      ? versao
      : (this.activeVersion || this.versionFromUrl() || savedVersion);
    const targetProposal = proposalId !== undefined
      ? proposalId
      : (urlProposal || this.activeProposalId || this.proposta?.data?.meta?.id || savedProposal);
    const targetBuild = buildVersion !== undefined
      ? buildVersion
      : (urlBuild || this.activeBuildVersion || savedBuild);

    this.activeVersion = targetVersion ? String(targetVersion).trim() : null;
    this.activeProposalId = targetProposal ? String(targetProposal).trim() : null;
    this.activeBuildVersion = targetBuild ? String(targetBuild).trim() : null;

    try {
      if (this.activeVersion) sessionStorage.setItem('app_demo_version', this.activeVersion);
      else sessionStorage.removeItem('app_demo_version');
      if (this.activeProposalId) sessionStorage.setItem('app_demo_proposal_id', this.activeProposalId);
      else sessionStorage.removeItem('app_demo_proposal_id');
      if (this.activeBuildVersion) sessionStorage.setItem('app_demo_build_version', this.activeBuildVersion);
      else sessionStorage.removeItem('app_demo_build_version');
    } catch { /* noop */ }
    if (typeof window !== 'undefined') {
      window.__ALVENIUS_DEMO_VERSION__ = this.activeVersion || '';
      window.__ALVENIUS_DEMO_CONTEXT__ = {
        proposalId: this.activeProposalId || '',
        buildVersion: this.activeBuildVersion || '',
        versao: this.activeVersion || ''
      };
    }

    if (!this.runtime || (!api.isStatic() && this.runtimeVersion !== this.activeVersion)) {
      this.showLoader('Carregando demo…');
      try {
        await this.loadRuntime(this.activeVersion);
      } catch (err) {
        this.hideLoader();
        if (err && err.status === 401) return;
        this.showHome({ notice: 'unavailable', resume: true });
        return;
      }
    }
    this.view = 'demo';
    this.syncUrl(APP_DEMO, {
      push: !fromUrl,
      versao: this.activeVersion,
      proposalId: this.activeProposalId,
      buildVersion: this.activeBuildVersion
    });
    this.resetChrome();
    this.proposta.releasePrints?.();
    document.body.classList.remove('route-home');
    document.body.classList.add('is-demo', 'route-demo-shell');
    document.title = 'Rastreio de Produtos | Alvenius';

    this.mountRibbon('Ambiente de demonstração. MAXCODE42 para Alvenius. Dados fictícios.'); // rodapé (substitui a faixa superior)
    const demoBadgeInfo = getHistoricalDemoBadgeInfo({
      proposalId: this.activeProposalId || sessionStorage.getItem('acesso_proposta_id') || '',
      buildVersion: this.activeBuildVersion || '',
      versao: this.activeVersion || ''
    });
    const ribbonVerWrap = document.querySelector('[data-ribbon-demo-version]');
    const ribbonVerText = document.querySelector('[data-ribbon-demo-version-text]');
    if (ribbonVerWrap && ribbonVerText) {
      if (demoBadgeInfo) {
        ribbonVerText.textContent = demoBadgeInfo.ribbonText;
        ribbonVerWrap.hidden = false;
      } else {
        ribbonVerText.textContent = '';
        ribbonVerWrap.hidden = true;
      }
    }

    if (!this.demo) {
      this.demo = new this.runtime.DemoApp({
        versao: this.activeVersion,
        proposalId: this.activeProposalId,
        buildVersion: this.activeBuildVersion,
        onBackToProposal: () => this.showProposta({ versao: this.activeVersion }),
        onExitAccess: () => this.exitAccess()
      });
    } else if (typeof this.demo.setBuildContext === 'function') {
      this.demo.setBuildContext({
        versao: this.activeVersion,
        proposalId: this.activeProposalId,
        buildVersion: this.activeBuildVersion
      });
    } else if (typeof this.demo.setVersion === 'function') {
      this.demo.setVersion(this.activeVersion);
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
