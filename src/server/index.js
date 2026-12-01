const http = require('http');
const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const { loadConfig, loadDotEnv } = require('./config');
const { createApp } = require('./app');
const { readBody } = require('./http/body');
const { error, HttpError } = require('./http/respond');
const { securityHeaders } = require('./http/security-headers');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.webmanifest': 'application/manifest+json',
};

const LIVE_RELOAD_SCRIPT = `
<script>
  (function() {
    let es;
    function connect() {
      es = new EventSource('/live-reload');
      es.onmessage = function(e) { if (e.data === 'reload') window.location.reload(); };
      es.onerror = function() { es.close(); setTimeout(connect, 1500); };
    }
    connect();
  })();
</script>
`;

function clientIp(req, config) {
  if (config.trustProxy) {
    const xff = String(req.headers['x-forwarded-for'] || '').split(',').map((s) => s.trim()).filter(Boolean);
    if (xff.length) return xff[xff.length - 1];
  }
  return req.socket.remoteAddress || 'unknown';
}

function decodePath(pathname) {
  let decoded;
  try { decoded = decodeURIComponent(pathname); } catch { return null; }
  if (decoded.includes('\0') || decoded.includes('\\')) return null;
  return path.posix.normalize(decoded);
}

function send(res, { status, headers, body }, method) {
  res.writeHead(status, headers);
  res.end(method === 'HEAD' || status === 204 ? undefined : body);
}

async function resolveFile(webDir, staticPath) {
  const target = path.resolve(webDir, '.' + staticPath);
  if (target !== webDir && !target.startsWith(webDir + path.sep)) return null;
  try {
    const real = await fsp.realpath(target);
    const realRoot = await fsp.realpath(webDir);
    if (real !== realRoot && !real.startsWith(realRoot + path.sep)) return null;
    const st = await fsp.stat(real);
    return st.isFile() ? real : null;
  } catch {
    return null;
  }
}

function createServer(config = loadConfig()) {
  const app = createApp(config);
  const dev = !config.production;
  const liveReloadClients = new Set();
  const indexFile = path.join(config.webDir, 'index.html');
  const apiHeaders = () => securityHeaders({ isApi: true, production: config.production });

  if (dev) {
    let debounce = null;
    try {
      fs.watch(config.webDir, { recursive: true }, () => {
        clearTimeout(debounce);
        debounce = setTimeout(() => {
          for (const client of liveReloadClients) client.write('data: reload\n\n');
        }, 120);
      }).unref();
    } catch (err) {
      console.error('[live-reload] indisponível:', err.message);
    }
  }

  async function serveStatic(ctx, res) {
    if (ctx.method !== 'GET' && ctx.method !== 'HEAD') {
      return send(res, error(405, 'Método não permitido.', { Allow: 'GET, HEAD', ...apiHeaders() }), ctx.method);
    }

    let file = await resolveFile(config.webDir, ctx.staticPath === '/' ? '/index.html' : ctx.staticPath);
    // Rotas de SPA (sem extensão) caem no index.html público, sem redirecionar
    if (!file && !path.posix.extname(ctx.staticPath)) file = indexFile;
    if (!file) return send(res, error(404, 'Recurso não encontrado.', apiHeaders()), ctx.method);

    const ext = path.extname(file).toLowerCase();
    let body = await fsp.readFile(file);
    if (dev && ext === '.html') {
      const html = body.toString('utf8');
      body = html.includes('</body>')
        ? html.replace('</body>', `${LIVE_RELOAD_SCRIPT}</body>`)
        : html + LIVE_RELOAD_SCRIPT;
    }
    send(res, {
      status: 200,
      headers: {
        ...securityHeaders({ isApi: false, production: config.production }),
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'Cache-Control': dev ? 'no-store' : 'no-cache',
      },
      body,
    }, ctx.method);
  }

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      const method = req.method.toUpperCase();

      if (dev && url.pathname === '/live-reload') {
        res.writeHead(200, {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache, no-transform',
          Connection: 'keep-alive',
        });
        res.write('data: connected\n\n');
        liveReloadClients.add(res);
        req.on('close', () => liveReloadClients.delete(res));
        return;
      }

      const staticPath = decodePath(url.pathname);
      if (staticPath === null || !staticPath.startsWith('/')) {
        return send(res, error(400, 'Requisição inválida.', apiHeaders()), method);
      }

      const ctx = {
        method,
        path: url.pathname,
        staticPath,
        query: url.searchParams,
        headers: req.headers,
        ip: clientIp(req, config),
        body: Buffer.alloc(0),
      };

      if (method === 'POST' || method === 'PUT' || method === 'PATCH') {
        try {
          ctx.body = await readBody(req, config.maxBodyBytes);
        } catch (err) {
          if (err instanceof HttpError) {
            return send(res, error(err.status, err.message, { ...apiHeaders(), ...err.headers }), method);
          }
          throw err;
        }
      }

      const response = await app.handle(ctx);
      if (response) return send(res, response, method);
      return await serveStatic(ctx, res);
    } catch (err) {
      console.error('[erro]', err && err.name);
      if (!res.headersSent) send(res, error(500, 'Erro interno. Tente novamente.', apiHeaders()), 'GET');
      else res.end();
    }
  });

  server.requestTimeout = 15000;
  return server;
}

if (require.main === module) {
  loadDotEnv();
  const config = loadConfig();
  const server = createServer(config);
  server.listen(config.port, () => {
    console.log(`Servidor HTTP na porta ${config.port} (${config.production ? 'produção' : 'dev, live-reload ativo'}; transporte ${config.transport})`);
    if (config.ephemeralSecret) console.warn('[aviso] ACCESS_TOKEN_SECRET ausente: segredo efêmero (tokens invalidam ao reiniciar).');
    if (config.transport === 'bearer' && !config.allowedOrigins.length) console.warn('[aviso] ALLOWED_ORIGINS vazio: apenas same-origin.');
  });
}

module.exports = { createServer };
