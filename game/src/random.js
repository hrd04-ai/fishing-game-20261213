// A tiny seeded random source so ?shot= staging is deterministic and normal
// play can be seeded too. Mulberry32: fast, small, good enough for fish.
export function makeRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + next() * (hi - lo),
    int: (lo, hi) => Math.floor(lo + next() * (hi - lo + 1)),
    pick: (list) => list[Math.floor(next() * list.length)],
    chance: (p) => next() < p,
    // Weighted choice over rows carrying a numeric weight field.
    weighted(rows, weightOf) {
      let total = 0;
      for (const row of rows) total += Math.max(0, weightOf(row));
      if (total <= 0) return rows[0];
      let roll = next() * total;
      for (const row of rows) {
        roll -= Math.max(0, weightOf(row));
        if (roll <= 0) return row;
      }
      return rows[rows.length - 1];
    },
  };
}
