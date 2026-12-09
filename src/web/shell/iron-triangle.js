/**
 * Componente SVG inline reutilizável: Triângulo de Gestão de Projetos (Iron Triangle).
 * Setores: TEMPO (topo), ESCOPO (inferior esquerdo), CUSTO (inferior direito) e QUALIDADE no centro.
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
  <!-- Setor Topo: TEMPO (calendário branco + rótulo) -->
  <g fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <rect x="118" y="42" width="24" height="20" rx="3"/>
    <line x1="124" y1="38" x2="124" y2="44"/>
    <line x1="136" y1="38" x2="136" y2="44"/>
    <line x1="118" y1="49" x2="142" y2="49"/>
    <circle cx="124" cy="54" r="1.1" fill="#FFFFFF" stroke="none"/>
    <circle cx="130" cy="54" r="1.1" fill="#FFFFFF" stroke="none"/>
    <circle cx="136" cy="54" r="1.1" fill="#FFFFFF" stroke="none"/>
    <circle cx="124" cy="58" r="1.1" fill="#FFFFFF" stroke="none"/>
    <circle cx="130" cy="58" r="1.1" fill="#FFFFFF" stroke="none"/>
  </g>
  <text x="130" y="88" text-anchor="middle" fill="#FFFFFF" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="19.5" font-weight="800" letter-spacing="0.4">TEMPO</text>
  <!-- Setor Inferior Esquerdo: ESCOPO (quadrado tracejado branco + rótulo) -->
  <g fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <rect x="52" y="162" width="22" height="22" rx="3" stroke-dasharray="4.5 3"/>
    <rect x="58.5" y="168.5" width="9" height="9" rx="1.5"/>
  </g>
  <text x="68" y="212" text-anchor="middle" fill="#FFFFFF" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="19" font-weight="800" letter-spacing="0.3">ESCOPO</text>
  <!-- Setor Inferior Direito: CUSTO (cifrão em círculo branco + rótulo) -->
  <g fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="197" cy="173" r="12"/>
    <path d="M 197 166 V 180"/>
    <path d="M 200.5 169 C 199.7 167.7 198.5 167.3 197 167.3 C 195 167.3 193.7 168.4 193.7 169.9 C 193.7 171.6 195.1 172.3 197 172.8 C 199 173.3 200.5 174.1 200.5 175.9 C 200.5 177.6 199 178.7 197 178.7 C 195.2 178.7 193.9 177.9 193.4 176.6"/>
  </g>
  <text x="192" y="212" text-anchor="middle" fill="#FFFFFF" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="19.5" font-weight="800" letter-spacing="0.4">CUSTO</text>
  <!-- Centro: círculo branco sobreposto com selo azul + QUALIDADE -->
  <circle cx="130" cy="148" r="55" fill="#FFFFFF" stroke="#1366D6" stroke-width="2"/>
  <g transform="translate(114, 113) scale(1.33)" fill="none" stroke="#0D47A1" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/>
    <path d="m9 12 2 2 4-4"/>
  </g>
  <text x="130" y="166" text-anchor="middle" fill="#0B2545" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="14.5" font-weight="800" letter-spacing="0.02em">QUALIDADE</text>
</svg>`;
}
