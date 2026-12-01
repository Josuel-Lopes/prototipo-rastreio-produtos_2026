const { createMemoryStore } = require('./memory-store');

function createRateLimiter({ max, windowSeconds, store = createMemoryStore() }) {
  const windowMs = windowSeconds * 1000;
  return {
    // Conta a tentativa e informa se excedeu o limite
    async consume(key) {
      const { count, resetAt } = await store.hit(key, windowMs);
      const retryAfter = Math.max(1, Math.ceil((resetAt - Date.now()) / 1000));
      return { allowed: count <= max, retryAfter };
    },
  };
}

module.exports = { createRateLimiter };
