const BASE = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
};

function securityHeaders({ isApi, production }) {
  const headers = { ...BASE };
  if (isApi) {
    headers['Cache-Control'] = 'no-store';
    headers['Content-Security-Policy'] = "default-src 'none'; frame-ancestors 'none'";
  }
  if (production) headers['Strict-Transport-Security'] = 'max-age=15552000; includeSubDomains';
  return headers;
}

module.exports = { securityHeaders };
