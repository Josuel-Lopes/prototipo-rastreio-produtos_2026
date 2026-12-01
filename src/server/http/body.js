const { HttpError } = require('./respond');

// Lê o corpo com limite de tamanho; resolve com Buffer (vazio se sem corpo)
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const declared = Number(req.headers['content-length']);
    if (Number.isFinite(declared) && declared > limit) {
      return reject(new HttpError(400, 'Informe os dados de acesso.', { Connection: 'close' }));
    }
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        chunks.length = 0;
        req.removeAllListeners('data');
        req.resume();
        return reject(new HttpError(400, 'Informe os dados de acesso.', { Connection: 'close' }));
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', () => reject(new HttpError(400, 'Informe os dados de acesso.')));
  });
}

function isJsonContentType(ctx) {
  return /^application\/json\s*(;|$)/i.test(ctx.headers['content-type'] || '');
}

// Retorna objeto JSON ou lança HttpError 415/400 (sempre mensagens genéricas)
function parseJsonBody(ctx) {
  if (!isJsonContentType(ctx)) throw new HttpError(415, 'Formato de requisição não suportado.');
  try {
    const data = JSON.parse(ctx.body.toString('utf8'));
    if (data && typeof data === 'object' && !Array.isArray(data)) return data;
  } catch { /* cai no 400 */ }
  throw new HttpError(400, 'Informe os dados de acesso.');
}

module.exports = { readBody, parseJsonBody, isJsonContentType };
