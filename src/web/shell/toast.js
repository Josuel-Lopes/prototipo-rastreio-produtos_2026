/**
 * Toast leve do shell público (home de acesso).
 * Reusa as classes `.toast*` (styles/components.css) e o container #toast-root.
 * O `components/toast.js` do demo é protegido (só chega via bundle após o acesso).
 */

const ICONS = {
  success: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  warning: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
  danger: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/>'
};

const svg = (type) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[type] || ICONS.info}</svg>`;

function root() {
  let el = document.getElementById('toast-root');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast-root';
    document.body.appendChild(el);
  }
  return el;
}

function show(type, title, message, duration = 3800) {
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  const icon = document.createElement('div');
  icon.className = 'toast-icon';
  icon.innerHTML = svg(type);
  const content = document.createElement('div');
  content.className = 'toast-content';
  if (title) {
    const t = document.createElement('div');
    t.className = 'toast-title';
    t.textContent = title;
    content.appendChild(t);
  }
  const m = document.createElement('div');
  m.className = 'toast-message';
  m.textContent = message;
  content.appendChild(m);
  const close = document.createElement('button');
  close.className = 'toast-close';
  close.title = 'Fechar';
  close.setAttribute('aria-label', 'Fechar');
  close.innerHTML = '&times;';
  const dismiss = () => {
    el.classList.add('toast-hiding');
    setTimeout(() => el.remove(), 300);
  };
  close.addEventListener('click', dismiss);
  el.append(icon, content, close);
  root().appendChild(el);
  if (duration > 0) setTimeout(dismiss, duration);
}

export const shellToast = {
  success: (title, message, d) => show('success', title, message, d),
  info: (title, message, d) => show('info', title, message, d),
  warning: (title, message, d) => show('warning', title, message, d),
  error: (title, message, d) => show('danger', title, message, d)
};
