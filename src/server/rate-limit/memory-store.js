const MAX_KEYS = 10000;

// Store em memória por processo. Interface: async hit(key, windowMs) -> { count, resetAt }
function createMemoryStore() {
  const entries = new Map();

  const sweep = setInterval(() => {
    const now = Date.now();
    for (const [key, e] of entries) if (e.resetAt <= now) entries.delete(key);
  }, 60000);
  sweep.unref();

  return {
    async hit(key, windowMs) {
      const now = Date.now();
      let e = entries.get(key);
      if (!e || e.resetAt <= now) {
        if (!e && entries.size >= MAX_KEYS) entries.delete(entries.keys().next().value);
        e = { count: 0, resetAt: now + windowMs };
        entries.set(key, e);
      }
      e.count += 1;
      return { count: e.count, resetAt: e.resetAt };
    },
  };
}

module.exports = { createMemoryStore };
