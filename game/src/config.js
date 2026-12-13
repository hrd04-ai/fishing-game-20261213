// Lantern Tide tuning: canvas geometry, day length, cast and fight numbers.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WATER_Y = 392;          // the lagoon surface line
export const BOAT_X = 268;           // hull centre; the fisher stands just right of it
export const BOAT_Y = 398;
export const ROD_BASE = { x: 318, y: 318 };
export const DAY_SECONDS = 360;      // one dusk, six minutes of fishing
export const START_COINS = 40;
export const CAST_MIN_X = 430;
export const CAST_BASE_REACH = 760;  // px from the boat at full power, rod level 0
export const BITE_WINDOW = 0.95;     // seconds to strike, before species speed
export const FIGHT_LAND_X = 392;     // bring the fish this close and it is in the boat
export const TENSION_RED = 78;
export const SNAP_SECONDS = 0.65;    // time spent pinned in the red before the line goes
export const SPOT_MOVE_COST = 9;     // seconds of dusk spent rowing to another spot

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeOut = (t) => 1 - (1 - t) * (1 - t);

// Blend two [r,g,b] triples; the sky and water ride this as dusk deepens.
export function mixRgb(a, b, t) {
  return [Math.round(lerp(a[0], b[0], t)), Math.round(lerp(a[1], b[1], t)), Math.round(lerp(a[2], b[2], t))];
}
export const rgb = (c, alpha = 1) => `rgba(${c[0]},${c[1]},${c[2]},${alpha})`;
export const fmtKg = (kg) => kg.toFixed(1) + ' kg';
