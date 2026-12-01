const { requireAccess } = require('../auth/guard');
const { error } = require('../http/respond');

async function demoBundle(ctx, { config, bundler }) {
  requireAccess(ctx, config);
  try {
    const code = await bundler.build();
    return {
      status: 200,
      headers: { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'private, no-store' },
      body: code,
    };
  } catch (err) {
    console.error('[demo-bundle] falha ao gerar bundle:', err.message);
    return error(500, 'Erro interno. Tente novamente.');
  }
}

module.exports = { demoBundle };
