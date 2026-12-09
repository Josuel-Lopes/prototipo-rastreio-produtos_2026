/**
 * Componente SVG inline reutilizável: Triângulo de Gestão de Projetos (Iron Triangle).
 * Setores: CUSTO (topo), ESCOPO (inferior esquerdo), TEMPO (inferior direito) e QUALIDADE no centro.
 * Renderização vetorial pura (zero imagens externas), escalável via viewBox e fiel em @media print.
 */

export const IRON_TRIANGLE_PILLARS = ['Escopo', 'Tempo', 'Qualidade', 'Custo'];

const DEFAULT_ARIA_LABEL = 'Triângulo de gestão de projetos: Escopo, Tempo, Custo e Qualidade no centro';

/**
 * Renderiza o SVG inline do Triângulo de Gestão de Projetos.
 * @param {{ size?: number, className?: string }} [options]
 * @returns {string}
 */
export function renderIronTriangle({ size = 152, className = '' } = {}) {
  const numericSize = Number.isFinite(Number(size)) && Number(size) > 0 ? Number(size) : 152;
  const cls = ['iron-triangle-svg', className].filter(Boolean).join(' ');

  return `<svg class="${cls}" viewBox="0 0 260 232" width="${numericSize}" role="img" aria-label="${DEFAULT_ARIA_LABEL}" xmlns="http://www.w3.org/2000/svg" style="display:block;width:${numericSize}px;max-width:100%;height:auto;print-color-adjust:exact;-webkit-print-color-adjust:exact;">
  <title>${DEFAULT_ARIA_LABEL}</title>
  <!-- Base: triângulo equilátero arredondado em azul de alto contraste -->
  <path d="M 121 18 Q 130 4 139 18 L 245 206 Q 254 222 236 222 L 24 222 Q 6 222 15 206 Z" fill="#0078E8" stroke="#1366D6" stroke-width="2" stroke-linejoin="round"/>
  <!-- Divisórias brancas dos 3 setores -->
  <g stroke="#FFFFFF" stroke-width="5" stroke-linecap="butt">
    <line x1="130" y1="148" x2="130" y2="222"/>
    <line x1="130" y1="148" x2="68" y2="113"/>
    <line x1="130" y1="148" x2="192" y2="113"/>
  </g>
  <!-- Setor Topo: CUSTO (cifrão em círculo branco + rótulo) -->
  <g fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="130" cy="52" r="12"/>
    <path d="M 130 45 V 59"/>
    <path d="M 133.5 48 C 132.7 46.7 131.5 46.3 130 46.3 C 128 46.3 126.7 47.4 126.7 48.9 C 126.7 50.6 128.1 51.3 130 51.8 C 132 52.3 133.5 53.1 133.5 54.9 C 133.5 56.6 132 57.7 130 57.7 C 128.2 57.7 126.9 56.9 126.4 55.6"/>
  </g>
  <text x="130" y="88" text-anchor="middle" fill="#FFFFFF" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="19.5" font-weight="800" letter-spacing="0.4">CUSTO</text>
  <!-- Setor Inferior Esquerdo: ESCOPO (quadrado tracejado branco + rótulo) -->
  <g fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <rect x="52" y="162" width="22" height="22" rx="3" stroke-dasharray="4.5 3"/>
    <rect x="58.5" y="168.5" width="9" height="9" rx="1.5"/>
  </g>
  <text x="68" y="212" text-anchor="middle" fill="#FFFFFF" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="19" font-weight="800" letter-spacing="0.3">ESCOPO</text>
  <!-- Setor Inferior Direito: TEMPO (calendário branco + rótulo) -->
  <g fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <rect x="185" y="165" width="24" height="20" rx="3"/>
    <line x1="191" y1="161" x2="191" y2="167"/>
    <line x1="203" y1="161" x2="203" y2="167"/>
    <line x1="185" y1="172" x2="209" y2="172"/>
    <circle cx="191" cy="177" r="1.1" fill="#FFFFFF" stroke="none"/>
    <circle cx="197" cy="177" r="1.1" fill="#FFFFFF" stroke="none"/>
    <circle cx="203" cy="177" r="1.1" fill="#FFFFFF" stroke="none"/>
    <circle cx="191" cy="181" r="1.1" fill="#FFFFFF" stroke="none"/>
    <circle cx="197" cy="181" r="1.1" fill="#FFFFFF" stroke="none"/>
  </g>
  <text x="192" y="212" text-anchor="middle" fill="#FFFFFF" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="19.5" font-weight="800" letter-spacing="0.4">TEMPO</text>
  <!-- Centro: círculo branco sobreposto com selo azul + QUALIDADE -->
  <circle cx="130" cy="148" r="55" fill="#FFFFFF" stroke="#1366D6" stroke-width="2"/>
  <g transform="translate(114, 113) scale(1.33)" fill="none" stroke="#0D47A1" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/>
    <path d="m9 12 2 2 4-4"/>
  </g>
  <text x="130" y="166" text-anchor="middle" fill="#0B2545" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="14.5" font-weight="800" letter-spacing="0.02em">QUALIDADE</text>
</svg>`;
}
