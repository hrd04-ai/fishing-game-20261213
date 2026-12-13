// Screenshot staging: ?shot=title|fight|catch|shop&seed=1 boots a
// deterministic, pre-filled state through the same recordCatch / gear /
// fight structures normal play uses — no fake overlays, no wall clock.
// In shot mode the frame is frozen (main.js skips the update) so the four
// entry screenshots are stable renders of the real game.
import { WATER_Y } from './config.js';
import { speciesById } from './species.js';
import { recordCatch } from './state.js';

function stockTheDay(state, rows) {
  for (const [id, kg] of rows) recordCatch(state, speciesById(id), kg);
}

export function stageShot(state, shot) {
  state.shotMode = true;
  state.time = 14.25;
  if (shot === 'title') {
    state.screen = 'title';
    state.dayT = 72;
    const koi = speciesById('koi');
    state.leap = { species: koi, kg: 1.7, t: 0.5, fromX: 1090, fromY: WATER_Y, height: 108 };
    return;
  }
  state.screen = 'play';
  if (shot === 'fight') {
    state.day = 2;
    state.dayT = 150;
    state.spot = 1;
    state.coins = 186;
    state.gear.rod = 1; state.gear.lure = 1;
    stockTheDay(state, [['perch', 0.8], ['tetra', 0.5], ['snapper', 1.9], ['minnow', 0.4], ['koi', 2.2], ['catfish', 3.1], ['tetra', 0.6]]);
    state.creel = state.creel.slice(-4);
    const koi = speciesById('koi');
    state.phase = 'fight';
    state.holding = true;
    state.hooked = {
      species: koi, kg: 3.4, dist: 468, x: 860, y: WATER_Y + 16,
      stamina: 42, staminaMax: 83, tension: 63, redT: 0,
      behavior: 'surge', behT: 1.4, dir: 1, splashT: 0.2, t: 3.2,
    };
    for (let i = 0; i < 16; i++) {
      state.particles.push({
        x: 860 + Math.sin(i * 2.4) * 56, y: WATER_Y - 8 - (i % 5) * 13,
        vx: 0, vy: 0, life: 1, t: 0.2, r: 2.4 + (i % 3),
      });
    }
    state.ripples.push({ x: 860, y: WATER_Y + 6, r: 62, t: 0.4, life: 1.6 });
    return;
  }
  if (shot === 'catch') {
    state.day = 2;
    state.dayT = 236;
    state.spot = 1;
    state.coins = 214;
    state.gear.rod = 1; state.gear.creel = 1;
    stockTheDay(state, [['perch', 0.9], ['tetra', 0.6], ['snapper', 2.3], ['koi', 2.8], ['catfish', 3.6], ['arowana', 4.2]]);
    const entry = state.log[state.log.length - 1];
    state.banner = { entry, t: 3.4 };
    state.panel = 'log';
    state.phase = 'idle';
    return;
  }
  if (shot === 'shop') {
    state.day = 3;
    state.dayT = 118;
    state.spot = 2;
    state.coins = 248;
    state.gear.rod = 2; state.gear.line = 1; state.gear.lure = 1; state.gear.creel = 1;
    stockTheDay(state, [['snapper', 2.1], ['koi', 3.0], ['eel', 2.4], ['sturgeon', 5.6], ['tetra', 0.5]]);
    state.panel = 'shop';
    state.phase = 'idle';
  }
}
