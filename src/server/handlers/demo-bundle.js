const fs = require('fs/promises');
const { requireAccess } = require('../auth/guard');
const { error } = require('../http/respond');
const { unavailable } = require('./proposta');
const { resolveVersionParam } = require('./version-param');

async function demoBundle(ctx, { config, repo, bundler }) {
  const claims = requireAccess(ctx, config);
  const { version, explicit } = resolveVersionParam(ctx, claims);

  let customBundleFile = null;
  if (repo && typeof repo.getAppBuild === 'function') {
    let appBuild;
    try {
      appBuild = await repo.getAppBuild(claims.pid, version);
    } catch (err) {
      throw unavailable(err);
    }
    if (!appBuild) {
      return explicit
        ? error(404, 'Versão não encontrada.')
        : error(401, 'Acesso não autorizado.');
    }
    customBundleFile = appBuild.customBundleFile || null;
  } else if (explicit) {
    return error(404, 'Versão não encontrada.');
  }

  try {
    const code = customBundleFile
      ? await fs.readFile(customBundleFile, 'utf8')
      : await bundler.build();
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
