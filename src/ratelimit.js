// Limiteur à fenêtre fixe, en mémoire (suffisant pour une installation mono-serveur).
export function makeLimiter({ max, windowMs }) {
  const hits = new Map();
  const prune = () => { const now = Date.now(); for (const [k, v] of hits) if (now - v.t > windowMs) hits.delete(k); };
  return {
    /** true si la clé a dépassé le seuil. */
    blocked(key) { const h = hits.get(key); return !!h && Date.now() - h.t <= windowMs && h.n >= max; },
    /** enregistre une occurrence ; renvoie true si la limite est maintenant atteinte. */
    hit(key) {
      if (hits.size > 20000) prune();
      const h = hits.get(key);
      if (!h || Date.now() - h.t > windowMs) { hits.set(key, { n: 1, t: Date.now() }); return max <= 1; }
      h.n++; return h.n >= max;
    },
    clear(key) { hits.delete(key); },
  };
}
