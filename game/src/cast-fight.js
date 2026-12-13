// The fishing itself: aim and charge, the cast, nibbles and the bite, the
// fight on the line, landing or losing the fish, the day clock, the shop.
import { BITE_WINDOW, CAST_MIN_X, FIGHT_LAND_X, SNAP_SECONDS, SPOT_MOVE_COST, TENSION_RED, WATER_Y, clamp } from './config.js';
import { GEAR, SPECIES, TIER_RANK } from './species.js';
import { dayFrac, dayLength, dayRank, effects, recordCatch, seedAmbient, spawnAmbient, spotOf } from './state.js';
import { sfx } from './audio.js';

export function say(state, text, tone = 'info', seconds = 2.4) {
  state.message = { text, tone, t: seconds };
}
export function splashAt(state, x, y, count = 14, spread = 90) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x, y, vx: state.rng.range(-spread, spread), vy: state.rng.range(-190, -40),
      life: state.rng.range(0.35, 0.8), t: 0, r: state.rng.range(1.6, 3.6),
    });
  }
  state.ripples.push({ x, y: WATER_Y + 4, r: 6, t: 0, life: 1.6 });
}
const rodTip = (bend = 0) => ({ x: 470 - bend * 46, y: 238 + bend * 58 });

// ---- casting -------------------------------------------------------------
export function castTargetX(state) {
  const reach = 300 + state.power * effects(state).castReach;
  return clamp(Math.min(state.aimX, 300 + reach), CAST_MIN_X, 1210);
}
export function beginCharge(state) {
  if (state.phase !== 'idle') return;
  if (state.creel.length >= effects(state).creelCap) {
    say(state, 'Creel is full — sell fish at the shop (B)', 'warn');
    sfx.denied();
    return;
  }
  state.phase = 'charging';
  state.power = 0;
  state.powerDir = 1;
}
export function releaseCast(state) {
  if (state.phase !== 'charging') return;
  const tip = rodTip(0.15);
  state.bobber = { fromX: tip.x, fromY: tip.y, toX: castTargetX(state), x: tip.x, y: tip.y, t: 0, dip: 0 };
  state.phase = 'casting';
  sfx.castWhoosh();
}
function landBobber(state) {
  const x = state.bobber.toX;
  state.bobber.x = x; state.bobber.y = WATER_Y + 2;
  splashAt(state, x, WATER_Y, 12, 60);
  sfx.splash(0.5);
  const species = chooseSpecies(state, x);
  const kg = rollWeight(state, species);
  const ring = x > 420 && x < 660; // inside the lantern glow
  const rate = spotOf(state).bite * effects(state).biteRate * (ring ? 1.55 : 1);
  const biteAt = state.rng.range(2.4, 6.2) / rate;
  const nibbles = [];
  const nibbleCount = state.rng.int(1, 3);
  for (let i = 1; i <= nibbleCount; i++) nibbles.push((biteAt * i) / (nibbleCount + 1) + state.rng.range(-0.3, 0.3));
  state.wait = { species, kg, t: 0, biteAt, nibbles, window: BITE_WINDOW - TIER_RANK[species.tier] * 0.07, ring };
  state.visitor = { species, x: x + state.rng.range(120, 220), y: WATER_Y + 70 + species.zone * 40, dir: -1, size: fishSize(species, kg), wobble: 0 };
  state.phase = 'waiting';
  if (ring) say(state, 'In the lantern glow — bites come faster', 'info', 1.8);
}
export const fishSize = (species, kg) => 0.7 + Math.min(1.9, Math.sqrt(kg) * 0.62);

// Which fish takes the bait: spot affinity, cast zone, time of dusk, lure.
export function chooseSpecies(state, castX) {
  const zone = castX < 620 ? 0 : castX < 920 ? 1 : 2;
  const clock = dayFrac(state);
  const dayBoost = 1 + (state.day - 1) * 0.12;
  return state.rng.weighted(SPECIES, (s) => {
    const spotW = 0.15 + s.spots[state.spot] * 1.5;
    const zoneW = s.zone === zone ? 2.4 : Math.abs(s.zone - zone) === 1 ? 0.8 : 0.22;
    const clockW = 0.35 + Math.exp(-Math.pow((clock - s.clock) * 2.4, 2)) * 1.8;
    const rareW = TIER_RANK[s.tier] >= 2 ? effects(state).rarePull * dayBoost : 1;
    const tierW = [1, 0.62, 0.34, 0.16, 0.05][TIER_RANK[s.tier]];
    return spotW * zoneW * clockW * rareW * tierW;
  });
}
function rollWeight(state, species) {
  const [lo, hi] = species.kg;
  const skew = Math.pow(state.rng.next(), 1.6); // most fish modest, a few giants
  return Math.round((lo + (hi - lo) * skew * (1 + (state.day - 1) * 0.05)) * 10) / 10;
}

// ---- the bite ------------------------------------------------------------
export function pressAction(state) {
  // A fresh press: strike on the bite, scare a nibbling fish, or reel in.
  if (state.phase === 'bite') { hookFish(state); return; }
  if (state.phase === 'waiting') {
    const w = state.wait;
    if (w && w.t > w.biteAt - 1.1) { loseFish(state, 'Too eager — it felt the tug and bolted.'); }
    else { state.phase = 'idle'; state.wait = null; state.visitor = null; say(state, 'Reeled in. Cast again when ready.'); sfx.click(); }
  }
}
function hookFish(state) {
  const w = state.wait;
  const dist = Math.max(120, state.bobber.x - FIGHT_LAND_X);
  state.hooked = {
    species: w.species, kg: w.kg, dist, x: state.bobber.x, y: WATER_Y + 26,
    stamina: 46 + w.kg * 11, staminaMax: 46 + w.kg * 11,
    tension: 34, redT: 0, behavior: 'calm', behT: 1.2, dir: 1, splashT: 0, t: 0,
  };
  state.wait = null; state.visitor = null;
  state.phase = 'fight';
  splashAt(state, state.bobber.x, WATER_Y, 26, 130);
  sfx.hookSet(); sfx.splash(1);
  say(state, 'Hooked! Hold to reel — release when it surges.', 'good', 2.2);
}
export function loseFish(state, text, snapped = false) {
  splashAt(state, state.hooked ? state.hooked.x : state.bobber.x, WATER_Y, 18, 110);
  if (snapped) sfx.lineSnap(); else sfx.escape();
  say(state, text, 'warn', 2.8);
  state.hooked = null; state.wait = null; state.visitor = null;
  state.phase = 'idle';
  maybeEndDay(state);
}
function landFish(state) {
  const h = state.hooked;
  const entry = recordCatch(state, h.species, h.kg);
  state.banner = { entry, t: 4.2 };
  state.leap = { species: h.species, kg: h.kg, t: 0, fromX: h.x, fromY: WATER_Y };
  state.phase = 'caught';
  state.hooked = null;
  splashAt(state, FIGHT_LAND_X + 30, WATER_Y, 30, 150);
  sfx.splash(1.2);
  sfx.catchChime(TIER_RANK[h.species.tier]);
  if (entry.released) say(state, 'Creel full — admired and released.', 'warn', 2.6);
  maybeEndDay(state);
}

// ---- the fight -----------------------------------------------------------
const BEHAVIOR_PULL = { calm: 0.55, surge: 1.65, dive: 1.25, dash: 1.1 };
function nextBehavior(state, h) {
  const kind = h.species.fight;
  const table = {
    steady: ['calm', 'calm', 'surge'],
    dasher: ['dash', 'calm', 'dash', 'surge'],
    diver: ['dive', 'calm', 'dive', 'surge'],
    surger: ['surge', 'calm', 'surge', 'dash'],
  }[kind];
  h.behavior = state.rng.pick(table);
  h.behT = state.rng.range(1.3, 2.6) / (0.8 + h.species.strength * 0.25);
  if (h.behavior === 'dash') { h.dist += state.rng.range(36, 84); splashAt(state, h.x, WATER_Y, 16, 120); sfx.splash(0.8); }
}
function updateFight(state, dt) {
  const h = state.hooked;
  h.t += dt;
  h.behT -= dt;
  if (h.behT <= 0) nextBehavior(state, h);
  const pull = BEHAVIOR_PULL[h.behavior] * (0.55 + h.stamina / h.staminaMax * 0.65);
  const fx = effects(state);
  if (state.holding) {
    const reelSpeed = (h.stamina <= 0 ? 190 : 108) / (0.75 + h.species.strength * 0.32);
    h.dist -= reelSpeed * dt * (h.behavior === 'surge' ? 0.35 : 1);
    h.tension += (13 + h.species.strength * 11 * pull) * fx.tensionRise * dt;
    if (h.tension < 82) h.stamina -= (h.tension < 55 ? 11 : 6.5) * dt;
    state.reelClickT -= dt;
    if (state.reelClickT <= 0) { sfx.reelClick(); state.reelClickT = 0.09; }
  } else {
    h.tension -= 30 * dt;
    h.dist += (h.behavior === 'surge' ? 52 : h.behavior === 'dash' ? 30 : 12) * h.species.strength * dt * (h.stamina > 0 ? 1 : 0.25);
    h.stamina = Math.min(h.staminaMax, h.stamina + 1.6 * dt);
  }
  h.tension = clamp(h.tension, 0, 112);
  if (h.tension >= 100) { h.redT += dt; state.creakT -= dt; if (state.creakT <= 0) { sfx.strainCreak(); state.creakT = 0.4; } }
  else h.redT = Math.max(0, h.redT - dt * 1.6);
  h.x = FIGHT_LAND_X + h.dist;
  const targetY = h.behavior === 'dive' ? WATER_Y + 118 : WATER_Y + 24 + Math.sin(h.t * 5.2) * 13;
  h.y += (targetY - h.y) * Math.min(1, dt * 3.2);
  h.splashT -= dt;
  if (h.y < WATER_Y + 52 && h.splashT <= 0) {
    splashAt(state, h.x, WATER_Y, h.behavior === 'surge' ? 14 : 7, 80 + h.kg * 8);
    if (h.behavior === 'surge') sfx.splash(0.7);
    h.splashT = state.rng.range(0.28, 0.6);
  }
  if (h.redT >= Math.max(SNAP_SECONDS, fx.snapGrace)) { loseFish(state, 'The line snapped in the red!', true); return; }
  if (h.dist > 830) { loseFish(state, 'It ran to the deep and shook the hook.'); return; }
  if (h.dist <= 8 || (h.stamina <= 0 && h.dist < 150)) landFish(state);
}

// ---- day, spots, shop ----------------------------------------------------
export function switchSpot(state, index) {
  if (index === state.spot || state.screen !== 'play') return;
  if (['fight', 'bite', 'casting'].includes(state.phase)) { say(state, 'Land this one first.', 'warn'); return; }
  state.spot = index;
  state.phase = 'idle'; state.wait = null; state.visitor = null;
  state.dayT = Math.min(dayLength(state), state.dayT + SPOT_MOVE_COST);
  seedAmbient(state);
  sfx.click();
  say(state, 'Rowed to ' + spotOf(state).name + ' (−' + SPOT_MOVE_COST + 's of dusk)');
  maybeEndDay(state);
}
export function sellCreel(state) {
  if (!state.creel.length) { sfx.denied(); return 0; }
  const gained = state.creel.reduce((sum, e) => sum + e.value, 0);
  state.coins += gained;
  state.creel = [];
  sfx.coin();
  say(state, 'Sold the creel for ' + gained + ' coins.', 'good');
  return gained;
}
export function buyGear(state, gearId) {
  const item = GEAR.find((g) => g.id === gearId);
  const level = state.gear[gearId];
  if (!item || level >= 3) { sfx.denied(); return false; }
  const price = item.prices[level];
  if (state.coins < price) { sfx.denied(); say(state, 'Not enough coins for ' + item.name + '.', 'warn'); return false; }
  state.coins -= price;
  state.gear[gearId] = level + 1;
  sfx.buy();
  say(state, item.name + ': ' + item.levels[level + 1] + ' fitted.', 'good');
  return true;
}
function maybeEndDay(state) {
  if (state.dayT >= dayLength(state) && state.screen === 'play' && !['fight', 'bite', 'casting', 'caught'].includes(state.phase)) endDay(state);
  else if (state.dayT >= dayLength(state)) state.pendingSummary = true;
}
export function endDay(state) {
  state.screen = 'summary';
  state.panel = null;
  state.phase = 'idle';
  state.summary = { day: state.day, rank: dayRank(state) };
  sfx.dayBell();
}
export function nextDay(state) {
  state.day += 1;
  state.dayT = 0;
  state.dayLog = [];
  state.pendingSummary = false;
  state.screen = 'play';
  state.phase = 'idle';
  seedAmbient(state);
  say(state, 'Day ' + state.day + ' — the lantern is lit again.', 'good', 2.6);
}

// ---- per-frame update ----------------------------------------------------
export function updateGame(state, dt) {
  state.time += dt;
  for (const p of state.particles) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt; }
  state.particles = state.particles.filter((p) => p.t < p.life);
  for (const r of state.ripples) { r.t += dt; r.r += 46 * dt; }
  state.ripples = state.ripples.filter((r) => r.t < r.life);
  if (state.banner) { state.banner.t -= dt; if (state.banner.t <= 0) state.banner = null; }
  if (state.message) { state.message.t -= dt; if (state.message.t <= 0) state.message = null; }
  if (state.leap) { state.leap.t += dt; if (state.leap.t > 1.15) state.leap = null; }
  // Ambient fish cruise; the visitor circles in toward the bobber.
  for (const f of state.ambient) {
    f.x += f.dir * f.speed * dt;
    f.wobble += dt * 2.2;
    if (f.x > 1300 || f.x < 300) Object.assign(f, spawnAmbient(state));
  }
  if (state.visitor && state.wait) {
    const v = state.visitor;
    const tx = state.bobber.x + Math.sin(state.time * 1.7) * 46;
    v.x += (tx - v.x) * Math.min(1, dt * 0.55);
    v.y += ((WATER_Y + 58) - v.y) * Math.min(1, dt * 0.5);
    v.dir = tx >= v.x ? 1 : -1;
    v.wobble += dt * 3;
  }
  if (state.screen !== 'play' || state.paused || state.panel) return;
  state.dayT += dt;
  if (state.phase === 'charging') {
    state.power += state.powerDir * dt * 0.85;
    if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
    if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
  } else if (state.phase === 'casting') {
    const b = state.bobber;
    b.t += dt / 0.72;
    const t = Math.min(1, b.t);
    b.x = b.fromX + (b.toX - b.fromX) * t;
    b.y = b.fromY + (WATER_Y - b.fromY) * t - Math.sin(t * Math.PI) * 150;
    if (b.t >= 1) landBobber(state);
  } else if (state.phase === 'waiting') {
    const w = state.wait;
    w.t += dt;
    state.bobber.dip = Math.max(0, state.bobber.dip - dt * 2.4);
    if (w.nibbles.length && w.t >= w.nibbles[0]) {
      w.nibbles.shift();
      state.bobber.dip = 1;
      state.ripples.push({ x: state.bobber.x, y: WATER_Y + 4, r: 5, t: 0, life: 1.1 });
      sfx.nibble();
    }
    if (w.t >= w.biteAt) {
      state.phase = 'bite';
      w.t = 0;
      state.bobber.dip = 2.2;
      splashAt(state, state.bobber.x, WATER_Y, 16, 90);
      sfx.bitePlip();
    }
  } else if (state.phase === 'bite') {
    const w = state.wait;
    w.t += dt;
    if (w.t > w.window) loseFish(state, 'Too slow — the bobber pops back up, empty.');
  } else if (state.phase === 'fight') {
    updateFight(state, dt);
  } else if (state.phase === 'caught') {
    if (!state.leap) { state.phase = 'idle'; maybeEndDay(state); }
  }
  if (state.dayT >= dayLength(state)) maybeEndDay(state);
}
export { rodTip };
