/**
 * Tela de Cadastro de Spool e Componentes - Alvenius
 * Responsabilidade Única: Cadastro de Spool, associação de itens de componentes e ações de gravação/leitura
 * Conforme wireframe e print de referência copilot-image-c65f64.png
 */

import { toast } from '../components/toast.js';
import { lucide } from '../components/icons.js';
import { PageContainer } from '../components/page-container.js';
import { PageTitle } from '../components/page-title.js';
import { MOCK_SPOOL_CADASTRADO } from '../components/modal-qrcode.js';
import { ProjectTag } from '../components/project-tag.js';
import { getActiveProject, getProjectRef } from '../mocks/projects-mock.js';
import { addSpool, getSpoolByCode } from '../mocks/spools-mock.js';
import { isFase11Enabled } from '../version.js';

const PROCESS_OPTIONS = [
  { value: 'CA', label: 'CA - Caldeiraria', shortLabel: 'CA', name: 'Caldeiraria' },
  { value: 'RV', label: 'RV - Revestimento', shortLabel: 'RV', name: 'Revestimento' },
  { value: 'PI', label: 'PI - Pintura', shortLabel: 'PI', name: 'Pintura' }
];

const PROCESS_MAP = PROCESS_OPTIONS.reduce((acc, opt) => {
  acc[opt.value] = opt;
  return acc;
}, {});

export class CadastroView {
  constructor(containerId = 'app-view', options = {}) {
    this.container = document.getElementById(containerId);
    this.options = options;
    this.processo = 'CA';
    this.codigo = '';
    this.descricao = '';
    this.componentes = [];
  }

  render(initialData = {}) {
    if (!this.container) return;

    this.processo = PROCESS_MAP[initialData.processo] ? initialData.processo : (PROCESS_MAP[this.processo] ? this.processo : 'CA');
    this.codigo = initialData.codigo || '';
    this.descricao = initialData.descricao || '';
    this.componentes = Array.isArray(initialData.componentes) ? [...initialData.componentes] : [];

    const fase11 = isFase11Enabled();
    const isPreenchido = Boolean(this.codigo && this.codigo.trim());
    const canSave = fase11 ? isPreenchido : (isPreenchido && this.componentes.length > 0);
    const procMeta = PROCESS_MAP[this.processo] || PROCESS_OPTIONS[0];

    // Define o título padronizado na pill central flutuante
    PageTitle.setTitle('Cadastro');

    // Conteúdo principal da seção Spool e tabela de componentes
    const content = `
      <!-- Seção de dados do Spool com Projeto, (Processo na Fase 11), Código e Descrição -->
      <div class="spool-data-section">
        <div class="spool-section-title">SPOOL</div>
        ${ProjectTag.renderRow(getProjectRef(getActiveProject()), { className: 'cadastro-project-row' })}

        ${fase11 ? `
        <!-- Dado de Processo (selecionado na modal "Ler QRCode") -->
        <div class="spool-meta-row cadastro-processo-row">
          <span class="spool-meta-label">Processo :</span>
          <span class="spool-meta-value cadastro-processo-value" id="cadastro-processo-val">
            <span class="spool-badge-process proc-${procMeta.value}" id="cadastro-processo-pill" title="${procMeta.label}" aria-label="Processo ${procMeta.label}">${procMeta.label}</span>
          </span>
        </div>
        ` : ''}

        <div class="spool-meta-row">
          <span class="spool-meta-label">Código &nbsp;:</span>
          <span class="spool-meta-value" id="cadastro-codigo-val">${this.codigo}</span>
        </div>
        <div class="spool-meta-row">
          <span class="spool-meta-label">Descrição:</span>
          <span class="spool-meta-value" id="cadastro-descricao-val">${this.descricao}</span>
        </div>
      </div>

      <!-- Quadro COMPONENTES -->
      <div class="cadastro-table-box">
        <div class="cadastro-table-header-title">
          <span>COMPONENTES</span>
          ${fase11 ? '<span class="badge-optional">OPCIONAL</span>' : ''}
        </div>
        <div class="cadastro-table-wrapper">
          <table class="table-components-cadastro">
            <thead>
              <tr>
                <th class="th-item">ITENS</th>
                <th class="th-desc">DESCRIÇÃO</th>
                <th class="th-qtd">QTD.</th>
              </tr>
            </thead>
            <tbody id="cadastro-table-body">
              ${this.renderTableRows()}
            </tbody>
          </table>
          <div id="cadastro-table-empty-placeholder" class="cadastro-table-empty-body" style="${this.componentes.length === 0 ? '' : 'display: none;'}">
            ${this.renderEmptyStateContent()}
          </div>
        </div>
      </div>
    `;

    // 3 Botões de Ação do Rodapé
    const footerActions = `
      <!-- Botão 1: Ler QRCode -->
      <button class="btn-cadastro-col btn-cadastro-qrcode" id="btn-cadastro-qrcode" type="button">
        ${lucide('qr-code', { size: 18, stroke: '#ffffff', strokeWidth: 2 })}
        <span>Ler QRCode</span>
      </button>

      <!-- Botão 2: Limpar -->
      <button class="btn-cadastro-col btn-cadastro-limpar ${isPreenchido ? 'btn-active' : ''}" id="btn-cadastro-limpar" type="button" ${isPreenchido ? '' : 'disabled'}>
        ${lucide('trash-2', { size: 18, strokeWidth: 2 })}
        <span>Limpar</span>
      </button>

      <!-- Botão 3: Gravar -->
      <button class="btn-cadastro-col btn-cadastro-gravar ${canSave ? 'btn-active' : ''}" id="btn-cadastro-gravar" type="button" ${canSave ? '' : 'disabled'}>
        ${lucide('save', { size: 18, strokeWidth: 2 })}
        <span>Gravar</span>
      </button>
    `;

    // Renderiza o envelope base reutilizável
    this.container.innerHTML = PageContainer.render({
      bannerTitle: 'SPOOL',
      bannerDescription: '<span class="banner-line-1" style="white-space: nowrap; display: block;">Realiza o cadastro de Spool e componentes iniciar processo</span><span class="banner-line-2" style="display: block;">produção.</span>',
      content,
      footerActions,
      containerClass: 'view-cadastro-container',
      cardClass: 'card-cadastro'
    });

    this.bindEvents();
  }

  renderTableRows() {
    if (!this.componentes || this.componentes.length === 0) {
      return '';
    }

    return this.componentes.map(comp => `
      <tr>
        <td class="col-item">${comp.item}</td>
        <td class="col-desc">${comp.descricao}</td>
        <td class="col-qtd">${comp.qtd}</td>
      </tr>
    `).join('');
  }

  renderEmptyStateContent() {
    if (!isFase11Enabled()) {
      return '';
    }
    const isPreenchido = Boolean(this.codigo && this.codigo.trim());
    if (isPreenchido && this.componentes.length === 0) {
      return `
        <div class="spool-only-notice" role="status" aria-live="polite">
          ${lucide('package-x', { size: 16, strokeWidth: 2 })}
          <span><strong>Cadastro apenas com SPOOL (sem componentes).</strong> Você já pode clicar em Gravar.</span>
        </div>
      `;
    }
    return `
      <div class="cadastro-empty-hint">
        Leia o QRCode do SPOOL. Componentes são opcionais.
      </div>
    `;
  }

  atualizarTabelaComponentes() {
    const tbody = this.container.querySelector('#cadastro-table-body');
    const emptyPlaceholder = this.container.querySelector('#cadastro-table-empty-placeholder');

    if (tbody) tbody.innerHTML = this.renderTableRows();
    if (emptyPlaceholder) {
      if (this.componentes.length === 0) {
        emptyPlaceholder.style.display = '';
        emptyPlaceholder.innerHTML = this.renderEmptyStateContent();
      } else {
        emptyPlaceholder.style.display = 'none';
      }
    }
  }

  atualizarProcessoUI() {
    const procMeta = PROCESS_MAP[this.processo] || PROCESS_OPTIONS[0];
    const pill = this.container.querySelector('#cadastro-processo-pill');
    if (pill) {
      pill.textContent = procMeta.label;
      pill.title = procMeta.label;
      pill.setAttribute('aria-label', `Processo ${procMeta.label}`);
      pill.className = `spool-badge-process proc-${procMeta.value}`;
    }
  }

  atualizarEstadoBotoes(habilitados) {
    const btnLimpar = this.container.querySelector('#btn-cadastro-limpar') || this.container.querySelector('#btn-limpar');
    const btnGravar = this.container.querySelector('#btn-cadastro-gravar') || this.container.querySelector('#btn-gravar');
    const podeGravar = isFase11Enabled()
      ? Boolean(habilitados)
      : (Boolean(habilitados) && Array.isArray(this.componentes) && this.componentes.length > 0);

    if (btnLimpar) {
      btnLimpar.disabled = !habilitados;
      if (habilitados) {
        btnLimpar.removeAttribute('disabled');
        btnLimpar.classList.add('btn-active');
      } else {
        btnLimpar.setAttribute('disabled', 'disabled');
        btnLimpar.classList.remove('btn-active');
      }
    }

    if (btnGravar) {
      btnGravar.disabled = !podeGravar;
      if (podeGravar) {
        btnGravar.removeAttribute('disabled');
        btnGravar.classList.add('btn-active');
      } else {
        btnGravar.setAttribute('disabled', 'disabled');
        btnGravar.classList.remove('btn-active');
      }
    }
  }

  preencherDadosSpool(dados = MOCK_SPOOL_CADASTRADO) {
    const spool = dados || MOCK_SPOOL_CADASTRADO;
    if (spool.processo && PROCESS_MAP[spool.processo]) {
      this.processo = spool.processo;
      this.atualizarProcessoUI();
    }
    this.codigo = spool.codigo || 'SP-0414-00001-001';
    this.descricao = spool.descricao || 'Tubo Condução Aço Carbono 4" Sch 40';
    this.componentes = Array.isArray(spool.componentes)
      ? [...spool.componentes]
      : [...MOCK_SPOOL_CADASTRADO.componentes];

    const valCodigo = this.container.querySelector('#cadastro-codigo-val');
    const valDescricao = this.container.querySelector('#cadastro-descricao-val');

    if (valCodigo) valCodigo.textContent = this.codigo;
    if (valDescricao) valDescricao.textContent = this.descricao;

    this.atualizarTabelaComponentes();
    this.atualizarEstadoBotoes(Boolean(this.codigo && this.codigo.trim()));
  }

  limparFormulario() {
    this.processo = 'CA';
    this.codigo = '';
    this.descricao = '';
    this.componentes = [];

    const valCodigo = this.container.querySelector('#cadastro-codigo-val');
    const valDescricao = this.container.querySelector('#cadastro-descricao-val');

    if (valCodigo) valCodigo.textContent = '';
    if (valDescricao) valDescricao.textContent = '';

    this.atualizarProcessoUI();
    this.atualizarTabelaComponentes();
    this.atualizarEstadoBotoes(false);
  }

  gravarSpool() {
    const btnGravar = this.container.querySelector('#btn-cadastro-gravar');
    if (btnGravar && btnGravar.disabled) return;

    const project = getActiveProject();
    if (!project) {
      toast.warning('Projeto não selecionado', 'Selecione um projeto antes de gravar o cadastro.');
      if (typeof this.options.onNavigate === 'function') this.options.onNavigate('projetos');
      return;
    }

    const codigo = (this.codigo || '').trim();
    if (!codigo) {
      toast.warning('SPOOL obrigatório', 'Leia o QRCode do SPOOL antes de gravar.');
      return;
    }

    const existente = getSpoolByCode(codigo);
    if (existente) {
      const outroProjeto = existente.projetoId && existente.projetoId !== project.id;
      toast.warning(
        'Spool já cadastrado',
        outroProjeto
          ? `Spool ${codigo} pertence ao projeto ${existente.projetoCodigo}.`
          : `Spool ${codigo} já está cadastrado no projeto ${project.codigo}.`
      );
      return;
    }

    const fase11 = isFase11Enabled();
    const processo = fase11 && PROCESS_MAP[this.processo] ? this.processo : 'CA';
    const procMeta = PROCESS_MAP[processo];
    const semComponentes = !Array.isArray(this.componentes) || this.componentes.length === 0;

    if (!fase11 && semComponentes) {
      toast.warning('Componentes obrigatórios', 'Leia o QRCode de pelo menos um componente antes de gravar.');
      return;
    }

    addSpool({
      codigo,
      descricao: this.descricao,
      componentes: semComponentes ? [] : [...this.componentes],
      processo,
      semComponentes,
      projetoId: project.id
    });

    const toastMsg = fase11
      ? (semComponentes
        ? `Spool ${codigo} gravado em ${procMeta.label} sem componentes.`
        : `Spool ${codigo} gravado em ${procMeta.label} (${this.componentes.length} ${this.componentes.length === 1 ? 'componente' : 'componentes'}).`)
      : `Spool ${codigo} gravado com sucesso (${this.componentes.length} ${this.componentes.length === 1 ? 'componente' : 'componentes'}).`;
    toast.success('Sucesso', toastMsg);
    this.limparFormulario();
  }

  bindEvents() {
    const btnQrCode = this.container.querySelector('#btn-cadastro-qrcode');
    const btnLimpar = this.container.querySelector('#btn-cadastro-limpar');
    const btnGravar = this.container.querySelector('#btn-cadastro-gravar');

    // Ação ao clicar em "Ler QRCode": Abre a modal ModalQrCodeComponent com o processo selecionado
    if (btnQrCode) {
      btnQrCode.addEventListener('click', () => {
        if (typeof this.options.onOpenQrCode === 'function') {
          this.options.onOpenQrCode((scannedCode, spool) => {
            this.preencherDadosSpool(spool);
          }, 'cadastro', this.processo, {
            onProcessoChange: (novoProcesso) => {
              this.processo = PROCESS_MAP[novoProcesso] ? novoProcesso : 'CA';
              this.atualizarProcessoUI();
            }
          });
        }
      });
    }

    // Ação do Botão "Limpar": Limpa campos, tabela e desabilita botões
    if (btnLimpar) {
      btnLimpar.addEventListener('click', () => {
        if (btnLimpar.disabled) return;
        this.limparFormulario();
      });
    }

    // Ação do Botão "Gravar": Exibe toast de sucesso
    if (btnGravar) {
      btnGravar.addEventListener('click', () => {
        if (btnGravar.disabled) return;
        this.gravarSpool();
      });
    }
  }
}

