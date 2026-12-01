const fs = require('fs/promises');
const path = require('path');

// Pastas do demo agrupadas no bundle (app.js e proposta-view.js ficam de fora)
const DEMO_DIRS = ['views', 'components', 'mocks'];
const DEMO_FILES = ['version.js'];
const EXCLUDED = new Set(['views/proposta-view.js']);

const IMPORT_RE = /^import\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]\s*;?[ \t]*$/gm;
const EXPORT_RE = /^export\s+((?:async\s+)?function\*?|class|const|let|var)\s+([A-Za-z_$][\w$]*)/gm;

async function listModules(webDir) {
  const files = [...DEMO_FILES];
  for (const dir of DEMO_DIRS) {
    for (const name of await fs.readdir(path.join(webDir, dir))) {
      if (name.endsWith('.js')) files.push(`${dir}/${name}`);
    }
  }
  return files.filter((f) => !EXCLUDED.has(f)).sort();
}

function transform(id, source, available) {
  const exportsFound = [];
  let out = source.replace(IMPORT_RE, (_m, names, spec) => {
    if (!spec.startsWith('.')) throw new Error(`import externo não suportado em ${id}`);
    const target = path.posix.normalize(path.posix.join(path.posix.dirname(id), spec));
    if (!available.has(target)) throw new Error(`import fora do bundle em ${id}`);
    const bindings = names.split(',').map((s) => s.trim()).filter(Boolean)
      .map((s) => s.replace(/^(\S+)\s+as\s+(\S+)$/, '$1: $2')).join(', ');
    return `const { ${bindings} } = __r(${JSON.stringify(target)});`;
  });
  out = out.replace(EXPORT_RE, (_m, kind, name) => {
    exportsFound.push(name);
    return `${kind} ${name}`;
  });
  if (/^\s*(import|export)\s/m.test(out) || /\bimport\s*\(|import\.meta/.test(out)) {
    throw new Error(`sintaxe de módulo não suportada em ${id}`);
  }
  const defs = exportsFound.map((n) => `__e(${JSON.stringify(n)}, () => ${n});`).join('\n');
  return `${JSON.stringify(id)}: function (exports, __r, __e) {\n${defs}\n${out}\n}`;
}

function createDemoBundler({ webDir }) {
  let cache = null; // { stamp, code }

  async function build() {
    const ids = await listModules(webDir);
    const stats = await Promise.all(ids.map((id) => fs.stat(path.join(webDir, id))));
    const stamp = stats.map((s) => s.mtimeMs).join('|') + ids.join('|');
    if (cache && cache.stamp === stamp) return cache.code;

    const available = new Set(ids);
    const parts = [];
    for (const id of ids) {
      const source = await fs.readFile(path.join(webDir, id), 'utf8');
      parts.push(transform(id, source, available));
    }
    const code = `const __defs = {\n${parts.join(',\n')}\n};
const __cache = {};
function __load(id) {
  if (__cache[id]) return __cache[id];
  if (!__defs[id]) throw new Error('Módulo do demo não encontrado: ' + id);
  const exp = {};
  __cache[id] = exp;
  const define = (name, get) => Object.defineProperty(exp, name, { enumerable: true, get });
  __defs[id](exp, __load, define);
  return exp;
}
export const modules = Object.keys(__defs);
export default __load;
`;
    cache = { stamp, code };
    return code;
  }

  return { build };
}

module.exports = { createDemoBundler };
