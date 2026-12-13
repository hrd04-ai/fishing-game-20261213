// Game state: one plain object every system reads and writes, plus the
// bookkeeping that must never drift — catches, creel, coins, collection.
import { START_COINS } from './config.js';
import { SPECIES, SPOTS, freshGear, gearEffects, speciesById } from './species.js';

export function createState(rng) {
  const state = {
    rng,
    time: 0,
    screen: 'title',           // title | play | summary
    panel: null,               // null | log | shop | collection | help
    paused: false,
    shotMode: false,
    day: 1,
    dayT: 0,
    coins: START_COINS,
    gear: freshGear(),
    spot: 1,                   // start on the Lantern Channel
    creel: [],                 // caught fish not yet sold
    log: [],                   // every catch this run, newest last
    dayLog: [],                // catches since dawn of the current day
    collection: {},            // speciesId -> {count, bestKg}
    phase: 'idle',             // idle | charging | casting | waiting | bite | fight | caught | lost
    power: 0,
    powerDir: 1,
    aimX: 820,
    holding: false,
    bobber: { x: 0, y: 0, vx: 0, vy: 0, fromX: 0, fromY: 0, toX: 0, t: 0, dip: 0 },
    wait: null,                // {species, kg, value, t, biteAt, nibbles:[], window}
    hooked: null,              // the fish on the line during a fight
    banner: null,              // {entry, t} catch announcement
    message: null,             // {text, t, tone} short centre-screen note
    ambient: [],
    visitor: null,             // the fish circling the bobber before it bites
    particles: [],
    ripples: [],
    fireflies: [],
    buttons: [],
    mouse: { x: 820, y: 400 },
    leap: null,                // a fish arcing out of the water (title / catch)
    summary: null,
    pendingSummary: false,
    reelClickT: 0,
    creakT: 0,
    muted: false,
  };
  for (let i = 0; i < 26; i++) {
    state.fireflies.push({ x: rng.range(40, 1240), y: rng.range(150, 420), phase: rng.range(0, 6.28), drift: rng.range(4, 14) });
  }
  seedAmbient(state);
  return state;
}

export const effects = (state) => gearEffects(state.gear);
export const dayLength = (state) => effects(state).daySeconds;
export const dayFrac = (state) => Math.min(1, state.dayT / dayLength(state));
export const spotOf = (state) => SPOTS[state.spot];
export const creelValue = (state) => state.creel.reduce((sum, e) => sum + e.value, 0);
export const totalKg = (state) => state.log.reduce((sum, e) => sum + e.kg, 0);
export const dayKg = (state) => state.dayLog.reduce((sum, e) => sum + e.kg, 0);
export const dayValue = (state) => state.dayLog.reduce((sum, e) => sum + e.value, 0);
export const discovered = (state) => Object.keys(state.collection).length;

// Ambient fish: visible shadows under the surface so the water can be read
// before casting. Species mix follows the spot.
export function seedAmbient(state) {
  state.ambient = [];
  for (let i = 0; i < 11; i++) state.ambient.push(spawnAmbient(state, true));
}
export function spawnAmbient(state, anywhere = false) {
  const rng = state.rng;
  const species = rng.weighted(SPECIES, (s) => 0.25 + s.spots[state.spot] * 1.6);
  const dir = rng.chance(0.5) ? 1 : -1;
  return {
    species,
    x: anywhere ? rng.range(360, 1240) : (dir > 0 ? 330 : 1260),
    y: rng.range(448, 656),
    dir,
    speed: rng.range(14, 34) * (species.shape === 'eel' ? 0.7 : 1),
    size: 0.5 + Math.min(0.75, species.kg[1] / 9),
    wobble: rng.range(0, 6.28),
  };
}

// Record a landed fish everywhere it counts: creel, day log, run log,
// collection. Returns the entry (also what the banner and shop display).
export function recordCatch(state, species, kg) {
  const value = Math.max(1, Math.round(kg * species.coinsPerKg));
  const entry = { speciesId: species.id, name: species.name, tier: species.tier, kg: Math.round(kg * 10) / 10, value, day: state.day };
  if (state.creel.length < effects(state).creelCap) state.creel.push(entry);
  else entry.released = true;
  state.log.push(entry);
  state.dayLog.push(entry);
  const seen = state.collection[species.id] || { count: 0, bestKg: 0 };
  seen.count += 1;
  seen.bestKg = Math.max(seen.bestKg, entry.kg);
  state.collection[species.id] = seen;
  return entry;
}

export function bestCatch(entries) {
  return entries.reduce((best, e) => (!best || e.value > best.value ? e : best), null);
}
export function dayRank(state) {
  const score = dayKg(state) * 10 + dayValue(state);
  if (score >= 900) return 'Lantern Legend';
  if (score >= 550) return 'Dusk Master';
  if (score >= 320) return 'Channel Keeper';
  if (score >= 160) return 'Reed Fisher';
  if (score >= 60) return 'Bobber Watcher';
  return 'Still Learning the Water';
}
export { speciesById };
