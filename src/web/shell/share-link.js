/**
 * Link de acesso compartilhável (pré-preenche o gate; nunca auto-submete).
 * Dados no fragmento `#acesso=<base64url(JSON {empresa,id})>` (fragmento não vai a logs de servidor).
 * O par digitado fica só em memória (módulo), nunca em storage persistente.
 */
import { formatId } from './id-mask.js';

const PARAM = 'acesso';
let creds = null; // { empresa, id } da última validação bem-sucedida (memória)
let pending = null; // par lido do fragmento, aguardando o gate

const enc = (obj) => {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const dec = (s) => {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
};

export function rememberCredentials(empresa, id) {
  creds = empresa && id ? { empresa: String(empresa), id: String(id) } : null;
}
/** Encerramento do acesso: apaga o par em memória e a posição salva do FAB "Salvar PDF". */
export const clearCredentials = () => {
  creds = null;
  try { localStorage.removeItem('proposta_fab_pos'); } catch { /* storage indisponível */ }
};
export const hasCredentials = () => !!creds;

/** Lê e limpa imediatamente `#acesso=` (preserva path e ?route=). Tolerante a erro. */
export function captureSharedAccess() {
  try {
    const hash = window.location.hash.replace(/^#/, '');
    if (!hash.startsWith(`${PARAM}=`)) return;
    window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    const data = dec(hash.slice(PARAM.length + 1));
    if (data && typeof data.empresa === 'string' && typeof data.id === 'string') {
      pending = { empresa: data.empresa.slice(0, 200), id: formatId(data.id) };
    }
  } catch { pending = null; }
}

/** Entrega (uma vez) o par pendente ao gate. */
export function takeSharedAccess() {
  const p = pending;
  pending = null;
  return p;
}

export function buildShareLink(versao) {
  if (!creds) return null;
  const params = new URLSearchParams({ route: 'proposta' });
  const v = versao || new URLSearchParams(window.location.search).get('versao');
  if (v) params.set('versao', String(v).trim());
  return `${window.location.origin}${window.location.pathname.replace(/\/app-demo\/?$/, '/')}?${params.toString()}#${PARAM}=${enc({ empresa: creds.empresa, id: creds.id })}`;
}

async function copy(text) {
  if (navigator.clipboard?.writeText && window.isSecureContext) {
    try { await navigator.clipboard.writeText(text); return true; } catch { /* fallback */ }
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { /* noop */ }
  ta.remove();
  return ok;
}

/** Web Share (mobile) quando disponível; senão copia. Feedback via toast do shell. */
export async function shareAccessLink(toast, versao) {
  const url = buildShareLink(versao);
  if (!url) {
    toast.info('Link indisponível', 'Acesse novamente com empresa e identificador para gerar o link.');
    return;
  }
  const mobile = window.matchMedia?.('(pointer: coarse)').matches;
  if (mobile && navigator.share) {
    try {
      await navigator.share({ title: 'Proposta Comercial · Alvenius', url });
      return;
    } catch (e) { if (e?.name === 'AbortError') return; }
  }
  if (await copy(url)) toast.success('Link copiado', 'O acesso virá pré-preenchido; é preciso clicar em entrar.');
  else toast.warning('Não foi possível copiar', 'Tente novamente.');
}
