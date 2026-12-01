/**
 * Máscara do identificador da proposta (conveniência de UI; o backend continua validando).
 * Normaliza (maiúsculas, sem espaços/hífens/inválidos), completa o prefixo se começar por dígito
 * e insere os separadores só quando há caracteres do bloco seguinte (backspace nunca "trava").
 */
import { PROPOSAL_ID_MASK as M } from '../config.js';

const OK = { letter: /[A-Z]/, digit: /[0-9]/ };
const MAX = M.segments.reduce((n, s) => n + s.len, 0) + (M.segments.length - 1) * M.separator.length;

export function formatId(raw) {
  let clean = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (/^[0-9]/.test(clean)) clean = M.prefix + clean;
  const parts = [];
  let i = 0;
  for (const seg of M.segments) {
    let part = '';
    while (i < clean.length && part.length < seg.len) {
      const ch = clean[i++];
      if (OK[seg.type].test(ch)) part += ch;
    }
    if (!part) break;
    parts.push(part);
    if (part.length < seg.len) break;
  }
  return parts.join(M.separator).slice(0, MAX);
}

/** Parte restante do padrão após o texto digitado (ex.: "PROP-20" → "AA-NNN"). */
export function ghostRest(value) {
  return value ? M.template.slice(value.length) : '';
}

export function bindIdMask(input, ghostTyped, ghostRestEl) {
  const paint = () => {
    ghostTyped.textContent = input.value;
    ghostRestEl.textContent = ghostRest(input.value);
  };
  input.removeAttribute('maxlength'); // colagem sem máscara não pode ser truncada antes de normalizar; o limite é aplicado em formatId
  input.addEventListener('input', (e) => {
    if (e.isComposing) return;
    const raw = input.value;
    const caret = input.selectionStart == null ? raw.length : input.selectionStart;
    const formatted = formatId(raw);
    if (formatted !== raw) {
      let pos = formatId(raw.slice(0, caret)).length;
      const deleting = e.inputType && e.inputType.startsWith('delete');
      if (!deleting && formatted[pos] === M.separator) pos += 1;
      input.value = formatted;
      try { input.setSelectionRange(pos, pos); } catch { /* tipo sem seleção */ }
    }
    paint();
  });
  // limpeza programática (erro 401) e autofill
  const sync = () => { const f = formatId(input.value); if (f !== input.value) input.value = f; paint(); };
  input.addEventListener('change', sync);
  paint();
  return paint;
}
