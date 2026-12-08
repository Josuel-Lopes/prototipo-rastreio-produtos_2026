/**
 * Demo App (nível 2) - Alvenius
 * Responsabilidade Única: orquestrar rotas, modais e views do Demo App (login mock, projetos, menu, etapas).
 * Carregado SOMENTE após o acesso à proposta (via /api/demo/bundle); o shell público (app.js) o instancia.
 * Observação: o login deste app é mock (sem autoridade de segurança); o acesso real é o da proposta.
 */

import { HeaderComponent } from '../components/header.js';
import { toast } from '../components/toast.js';
import { ModalTransferenciaComponent } from '../components/modal-transferencia.js';
import { ModalProcessoTransferenciaComponent } from '../components/modal-processo-transferencia.js';
import { ModalQrCodeComponent } from '../components/modal-qrcode.js';
import { ModalProjetosComponent } from '../components/modal-projetos.js';
import { lucide } from '../components/icons.js';

import { LoginView } from './login-view.js';
import { MenuView } from './menu-view.js';
import { ProjetosView } from './projetos-view.js';
import { CadastroView } from './cadastro-view.js';
import { CaldeirariaView } from './caldeiraria-view.js';
import { RevestimentoView } from './revestimento-view.js';
import { PinturaView } from './pintura-view.js';
import { TransferenciaComponenteView } from './transferencia-componente-view.js';
import { TransferenciaSpoolView } from './transferencia-spool-view.js';
import { NovaTransferenciaView } from './nova-transferencia-view.js';

import { getCurrentUser, setCurrentUser, logoutUser, getSpoolByCode } from '../mocks/spools-mock.js';
import { getProjects, getActiveProject, setActiveProject, clearActiveProject, getProjectRef } from '../mocks/projects-mock.js';
import { APP_VERSION, setDemoBuildContext } from '../version.js';

// Rotas que dependem de um projeto ativo (app_active_project)
const PROJECT_ROUTES = new Set([
  'menu', 'cadastro', 'caldeiraria', 'revestimento', 'pintura',
  'transferencia', 'transferencia-componente', 'transferencia-spool',
  'nova-transferencia', 'nova-transferencia-spool'
]);

export class DemoApp {
  /**
   * @param {{ versao?: string|null, onBackToProposal?: Function, onExitAccess?: Function }} hooks callbacks do shell
   */
  constructor(hooks = {}) {
    this.hooks = hooks;
    this.currentUser = getCurrentUser();
    this.currentRoute = 'login';
    this.activeSpoolProcess = 'caldeiraria-revestimento'; // Processo ativo de spool
    this.demoVersion = null;
    this.demoContext = null;
    this.setBuildContext({
      versao: hooks.versao,
      proposalId: hooks.proposalId,
      buildVersion: hooks.buildVersion
    });

    this.header = new HeaderComponent('app-header', {
      onNavigate: (route) => this.navigateTo(route),
      onLogout: () => this.handleLogout(),
      onSwitchProject: () => this.switchProject()
    });

    this.modalTransferencia = new ModalTransferenciaComponent('modal-root');
    this.modalProcessoTransferencia = new ModalProcessoTransferenciaComponent('modal-root');
    this.modalQrCode = new ModalQrCodeComponent('modal-root');
    this.modalProjetos = new ModalProjetosComponent('modal-root');

    this.views = {
      login: new LoginView('app-view', {
        onLogin: (credentials) => this.handleLogin(credentials),
        onBackToProposal: () => this.hooks.onBackToProposal && this.hooks.onBackToProposal()
      }),
      projetos: new ProjetosView('app-view', {
        onNavigate: (route) => this.navigateTo(route),
        onOpenQrCode: (mode) => this.openQrCodeScanner(null, mode || 'validar-qrcode'),
        onOpenProjects: () => this.openModalProjetos()
      }),
      menu: new MenuView('app-view', {
        onNavigate: (route) => this.navigateTo(route),
        onOpenQrCode: (mode) => this.openQrCodeScanner(null, mode || 'validar-qrcode'),
        onOpenTransfer: () => this.openModalTransferencia(),
        onSwitchProject: () => this.switchProject()
      }),
      cadastro: new CadastroView('app-view', {
        onNavigate: (route) => this.navigateTo(route),
        onOpenQrCode: (callback, mode, processo, extraOptions) => this.openQrCodeScanner(callback, mode || 'cadastro', processo, extraOptions)
      }),
      caldeiraria: new CaldeirariaView('app-view', {
        onNavigate: (route) => this.navigateTo(route),
        onOpenQrCode: (callback) => this.openQrCodeScanner(callback),
        onSpoolSelected: (code) => this.handleSpoolSelected(code)
      }),
      revestimento: new RevestimentoView('app-view', {
        onNavigate: (route) => this.navigateTo(route),
        onOpenQrCode: (callback) => this.openQrCodeScanner(callback),
        onSpoolSelected: (code) => this.handleSpoolSelected(code)
      }),
      pintura: new PinturaView('app-view', {
        onNavigate: (route) => this.navigateTo(route),
        onOpenQrCode: (callback) => this.openQrCodeScanner(callback),
        onSpoolSelected: (code) => this.handleSpoolSelected(code)
      }),
      transferenciaComponente: new TransferenciaComponenteView('app-view', {
        onNavigate: (route, params) => this.navigateTo(route, params)
      }),
      transferenciaSpool: new TransferenciaSpoolView('app-view', {
        onNavigate: (route, params) => this.navigateTo(route, params)
      }),
      novaTransferencia: new NovaTransferenciaView('app-view', {
        onNavigate: (route, params) => this.navigateTo(route, params),
        onOpenQrCode: (callback, mode, processo) => {
          const actualMode = mode || (this.views?.novaTransferencia?.tipo === 'spool' ? 'transferencia-spool' : 'transferencia-componente');
          const actualProcess = processo || this.activeSpoolProcess;
          this.openQrCodeScanner(callback, actualMode, actualProcess);
        }
      })
    };

    window.navigateTo = (route, params) => this.navigateTo(route, params);
  }

  /** Define e persiste o contexto de proposta/build/versão do Demo App. */
  setBuildContext({ proposalId, buildVersion, versao } = {}) {
    const ctx = setDemoBuildContext({ proposalId, buildVersion, versao });
    this.demoContext = ctx;
    this.demoVersion = ctx.versao || null;
  }

  /** Define e persiste a versão ativa do Demo App (ex.: '2.0', '1.0', '1.2'). */
  setVersion(versao) {
    this.setBuildContext({ versao });
  }

  /** Abre o demo: restaura usuário mock/rota salvos (sessionStorage) ou cai no login do demo. */
  start() {
    this.setBuildContext(this.demoContext || { versao: this.demoVersion });
    console.log(`Alvenius Spool Management ${APP_VERSION} iniciado.`);

    const savedUser = sessionStorage.getItem('app_user');
    if (savedUser) {
      try {
        this.currentUser = JSON.parse(savedUser);
        setCurrentUser(this.currentUser);
      } catch (e) {
        this.currentUser = null;
      }
    }

    const savedProcess = sessionStorage.getItem('app_spool_process');
    if (savedProcess) this.activeSpoolProcess = savedProcess;

    const savedRoute = sessionStorage.getItem('app_current_route');
    if (savedRoute && this.currentUser && this.currentUser.isLoggedIn) {
      this.navigateTo(savedRoute);
    } else {
      this.navigateTo('login');
    }

    const savedScroll = sessionStorage.getItem('app_scroll_y');
    if (savedScroll) {
      setTimeout(() => {
        window.scrollTo({ top: parseInt(savedScroll, 10), behavior: 'instant' });
      }, 50);
    }

    if (!this.unloadBound) {
      this.unloadBound = true;
      window.addEventListener('beforeunload', () => {
        sessionStorage.setItem('app_scroll_y', window.scrollY.toString());
      });
    }
  }

  /** Usuário mock logado? (usado pelo shell para decidir entre login e menu) */
  hasUser() {
    return !!(this.currentUser && this.currentUser.isLoggedIn);
  }

  /** Encerra o nível 2 (usuário mock e estado do demo) sem navegar. */
  clearDemoSession() {
    logoutUser();
    this.currentUser = null;
    ['app_user', 'app_current_route', 'app_scroll_y', 'app_spool_process'].forEach((k) => sessionStorage.removeItem(k));
    clearActiveProject();
  }

  handleLogin({ username, password } = {}) {
    const finalUsername = (username && username.trim()) || 'josuellopes';

    const updatedUser = {
      username: finalUsername,
      name: finalUsername === 'josuellopes' ? 'josuellopes' : (finalUsername.charAt(0).toUpperCase() + finalUsername.slice(1)),
      isLoggedIn: true
    };

    setCurrentUser(updatedUser);
    this.currentUser = getCurrentUser();
    sessionStorage.setItem('app_user', JSON.stringify(this.currentUser));
    clearActiveProject();
    sessionStorage.setItem('app_current_route', 'projetos');

    toast.success('Login Realizado', `Bem vindo ao sistema Alvenius, ${this.currentUser?.username || 'josuellopes'}!`);
    this.navigateTo('projetos');
  }

  /** "Sair" do demo (nível 2): volta ao login do demo e mantém o acesso à proposta. */
  handleLogout() {
    logoutUser();
    this.currentUser = null;
    sessionStorage.removeItem('app_user');
    sessionStorage.removeItem('app_current_route');
    sessionStorage.removeItem('app_scroll_y');
    clearActiveProject();
    toast.info('Sessão encerrada', 'Você saiu do Demo App.', Math.max(6500, 70 * 'Você saiu do Demo App.'.length + 3000));
    this.navigateTo('login');
  }

  navigateTo(route, params = {}) {
    const isAuthed = !!(this.currentUser && this.currentUser.isLoggedIn);

    // Menu e telas de etapas/cadastro/transferência exigem projeto ativo: sem projeto, volta à home de projetos
    if (isAuthed && PROJECT_ROUTES.has(route) && !getActiveProject()) {
      route = 'projetos';
      params = {};
    }

    if (isAuthed && route !== 'validar-qrcode' && route !== 'transferencia') {
      sessionStorage.setItem('app_current_route', route);
    }
    if (!isAuthed && route !== 'login') {
      this.currentRoute = 'login';
      this.render();
      return;
    }

    if (params && params.processo) {
      this.activeSpoolProcess = params.processo;
      sessionStorage.setItem('app_spool_process', this.activeSpoolProcess);
    }

    // Rotas de modais diretos
    if (route === 'validar-qrcode') {
      this.openQrCodeScanner(null, 'validar-qrcode');
      return;
    }

    if (route === 'transferencia') {
      this.openModalTransferencia();
      return;
    }

    if (route === 'transferencia-spool') {
      this.currentRoute = 'transferencia-spool';
      this.views.transferenciaSpool.setProcesso(this.activeSpoolProcess);
      this.render();
      return;
    }

    if (route === 'nova-transferencia-spool') {
      this.currentRoute = 'nova-transferencia-spool';
      this.views.novaTransferencia.setTipo('spool');
      this.views.novaTransferencia.setProcesso(this.activeSpoolProcess);
      this.render();
      return;
    }

    if (route === 'nova-transferencia') {
      this.currentRoute = 'nova-transferencia';
      this.views.novaTransferencia.setTipo('componente');
      this.render();
      return;
    }

    this.currentRoute = route;
    this.render();
  }

  getPillLabel(route) {
    const SPOOL_PILL_MAP = {
      'caldeiraria-revestimento': 'Caldeiraria',
      'revestimento-pintura': 'Revestimento',
      'pintura-faturamento': 'Pintura'
    };

    switch (route) {
      case 'cadastro': return 'Cadastro';
      case 'caldeiraria': return 'Caldeiraria';
      case 'revestimento': return 'Revestimento';
      case 'pintura': return 'Pintura';
      case 'transferencia':
      case 'transferencia-componente':
      case 'nova-transferencia': return 'Transferência';
      case 'nova-transferencia-spool':
      case 'transferencia-spool':
        return SPOOL_PILL_MAP[this.activeSpoolProcess] || 'Caldeiraria';
      case 'validar-qrcode': return 'Validar QRCode';
      default: return 'Rastreio de produtos';
    }
  }

  render() {
    const headerEl = document.getElementById('app-header');
    if (headerEl) headerEl.style.display = '';

    this.header.render({
      user: this.currentUser,
      activeRoute: this.currentRoute,
      pillLabel: this.getPillLabel(this.currentRoute),
      project: getProjectRef(getActiveProject())
    });

    if (this.currentRoute === 'login') {
      this.views.login.render();
    } else if (this.currentRoute === 'projetos') {
      this.views.projetos.render();
    } else if (this.currentRoute === 'menu') {
      this.views.menu.render();
    } else if (this.currentRoute === 'cadastro') {
      this.views.cadastro.render();
    } else if (this.currentRoute === 'caldeiraria') {
      this.views.caldeiraria.render();
    } else if (this.currentRoute === 'revestimento') {
      this.views.revestimento.render();
    } else if (this.currentRoute === 'pintura') {
      this.views.pintura.render();
    } else if (this.currentRoute === 'transferencia-componente') {
      this.views.transferenciaComponente.render();
    } else if (this.currentRoute === 'transferencia-spool') {
      this.views.transferenciaSpool.render();
    } else if (this.currentRoute === 'nova-transferencia' || this.currentRoute === 'nova-transferencia-spool') {
      this.views.novaTransferencia.render();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  renderGenericStageView(stageTitle, stageDescription) {
    this.header.render({
      user: this.currentUser,
      activeRoute: this.currentRoute,
      pillLabel: this.getPillLabel(this.currentRoute),
      project: getProjectRef(getActiveProject())
    });

    const mainContainer = document.getElementById('app-view');
    if (!mainContainer) return;

    mainContainer.innerHTML = `
      <div style="width: 100%; max-width: 1040px; margin: 0 auto;">
        <div class="card">
          <div class="card-header-strip">
            <span class="card-header-title">${stageTitle}</span>
          </div>
          <div class="card-body" style="text-align: center; padding: 48px 24px;">
            <div class="info-box" style="display: inline-flex; text-align: left; margin-bottom: 24px;">
              ${lucide('info', { size: 18, strokeWidth: 2 })}
              <span>${stageDescription}</span>
            </div>
            <h3 style="font-size: 20px; color: var(--color-navy); margin-bottom: 12px;">Etapa de Produção: ${stageTitle}</h3>
            <p style="color: var(--color-text-muted); max-width: 600px; margin: 0 auto 28px auto;">
              Utilize o leitor óptico de QRCode para registrar a entrada de spools liberados da Caldeiraria nesta bancada de trabalho.
            </p>
            <div style="display: flex; gap: 12px; justify-content: center; flex-wrap: wrap;">
              <button class="btn btn-primary btn-lg" id="btn-stage-scan-qrcode">
                ${lucide('qr-code', { size: 20, strokeWidth: 2 })}
                <span>Ler QRCode de Spool</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    const btnScan = mainContainer.querySelector('#btn-stage-scan-qrcode');

    if (btnScan) {
      btnScan.addEventListener('click', () => {
        this.openQrCodeScanner((code, spool) => {
          toast.success(
            `${stageTitle} Atualizado`,
            `Spool ${code} registrado com sucesso na etapa de ${stageTitle.toLowerCase()}!`
          );
        });
      });
    }
  }

  openQrCodeScanner(onScanSuccess, mode = 'cadastro', processo = null, extraOptions = {}) {
    const actualProcesso = processo || this.activeSpoolProcess;
    this.modalQrCode.open({
      mode,
      processo: actualProcesso,
      onProcessoChange: extraOptions?.onProcessoChange,
      onScan: (codeOrData, extra) => {
        if (typeof onScanSuccess === 'function') {
          onScanSuccess(codeOrData, extra);
        }
      },
      onClose: (data) => {
        if ((mode === 'transferencia-componente' || mode === 'transferencia-spool' || mode === 'transferencia') && data) {
          if (typeof onScanSuccess === 'function') {
            onScanSuccess(data);
          }
        }
      }
    });
  }

  /** Limpa o projeto ativo e retorna à home de projetos */
  switchProject() {
    clearActiveProject();
    this.navigateTo('projetos');
  }

  openModalProjetos() {
    this.modalProjetos.open({
      projects: getProjects(),
      onSelect: (project) => {
        setActiveProject(project);
        toast.success('Projeto Selecionado', `${project.nome} (${project.codigo})`);
        this.navigateTo('menu');
      }
    });
  }

  openModalTransferencia() {
    this.modalTransferencia.open({
      onSelect: (tipo) => {
        if (tipo === 'componente') {
          this.navigateTo('transferencia-componente');
          return;
        }

        if (tipo === 'spool') {
          setTimeout(() => {
            this.modalProcessoTransferencia.open({
              onSelect: (processo) => {
                this.activeSpoolProcess = processo || 'caldeiraria-revestimento';
                sessionStorage.setItem('app_spool_process', this.activeSpoolProcess);
                this.navigateTo('transferencia-spool', { processo: this.activeSpoolProcess });
              }
            });
          }, 150);
          return;
        }
      }
    });
  }

  handleSpoolSelected(code) {
    const spool = getSpoolByCode(code);
    if (!spool) return;
    this.openModalTransferencia();
  }
}
