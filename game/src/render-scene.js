// The lagoon: dusk sky that deepens with the day clock, moon, mangrove
// silhouettes, layered water with fish shadows beneath it, the boat with its
// lantern and fisher, the bending rod and the line.
import { BOAT_X, VIEW_H, VIEW_W, WATER_Y, clamp, lerp, mixRgb, rgb } from './config.js';
import { dayFrac, spotOf } from './state.js';
import { castTargetX, fishSize, rodTip } from './cast-fight.js';
import { drawFish } from './render-fish.js';

const SKY_DUSK = [[74, 52, 110], [196, 92, 102], [247, 160, 92]];
const SKY_NIGHT = [[10, 16, 44], [26, 34, 78], [58, 62, 110]];
const WATER_DUSK = [[46, 96, 110], [18, 58, 76]];
const WATER_NIGHT = [[16, 44, 66], [6, 24, 42]];

export function sceneFrac(state) {
  return state.screen === 'title' ? Math.max(0.16, dayFrac(state)) : dayFrac(state);
}

export function drawScene(ctx, state) {
  const f = sceneFrac(state);
  drawSky(ctx, state, f);
  drawFarShore(ctx, state, f);
  drawWater(ctx, state, f);
  drawUnderwaterFish(ctx, state);
  drawSurfaceLight(ctx, state, f);
  drawBoatAndFisher(ctx, state);
  drawRodLineAndCatch(ctx, state);
  drawForegroundReeds(ctx, state, f);
  drawParticles(ctx, state);
  drawFireflies(ctx, state, f);
  const vignette = ctx.createRadialGradient(640, 350, 420, 640, 360, 880);
  vignette.addColorStop(0, 'rgba(4,10,24,0)');
  vignette.addColorStop(1, 'rgba(4,10,24,0.42)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawSky(ctx, state, f) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, rgb(mixRgb(SKY_DUSK[0], SKY_NIGHT[0], f)));
  grad.addColorStop(0.58, rgb(mixRgb(SKY_DUSK[1], SKY_NIGHT[1], f)));
  grad.addColorStop(1, rgb(mixRgb(SKY_DUSK[2], SKY_NIGHT[2], f)));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, WATER_Y + 2);
  // Stars fade in as the dusk dies; positions are fixed arithmetic, no rng.
  if (f > 0.25) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 90; i++) {
      const x = (i * 173 + 41) % VIEW_W;
      const y = (i * 97 + 23) % 300;
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(state.time * 0.9 + i * 1.7));
      ctx.globalAlpha = (f - 0.25) * twinkle * 0.9;
      ctx.fillRect(x, y, i % 7 === 0 ? 2.4 : 1.5, i % 7 === 0 ? 2.4 : 1.5);
    }
    ctx.globalAlpha = 1;
  }
  // The low moon, rising a little as night comes on.
  const moonX = 1052, moonY = lerp(196, 118, f), moonR = 54;
  const halo = ctx.createRadialGradient(moonX, moonY, moonR * 0.4, moonX, moonY, moonR * 3.1);
  halo.addColorStop(0, `rgba(255,240,200,${0.34 + f * 0.2})`);
  halo.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(moonX - 180, moonY - 180, 360, 360);
  ctx.fillStyle = '#f7ead0';
  ctx.beginPath(); ctx.arc(moonX, moonY, moonR, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(214,192,150,0.55)';
  for (const [cx, cy, cr] of [[-18, -10, 10], [14, 16, 8], [22, -20, 6], [-6, 24, 5]]) {
    ctx.beginPath(); ctx.arc(moonX + cx, moonY + cy, cr, 0, 6.29); ctx.fill();
  }
  // Thin dusk clouds catching the last light.
  ctx.fillStyle = `rgba(255,${Math.round(lerp(176, 120, f))},140,${lerp(0.5, 0.14, f)})`;
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + 90 + state.time * (3 + i)) % 1450) - 90;
    const cy = 62 + i * 38;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 120 - i * 9, 13, 0, 0, 6.29);
    ctx.ellipse(cx + 62, cy + 6, 80, 10, 0, 0, 6.29);
    ctx.fill();
  }
}

function hillPath(ctx, baseY, amp, seedStep) {
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= VIEW_W; x += 40) {
    const y = baseY - Math.abs(Math.sin(x * 0.004 + seedStep)) * amp - Math.sin(x * 0.011 + seedStep * 2) * amp * 0.3;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW_W, WATER_Y);
  ctx.closePath();
}
function drawFarShore(ctx, state, f) {
  ctx.fillStyle = rgb(mixRgb([86, 66, 104], [20, 28, 58], f));
  hillPath(ctx, 356, 92, 1.3); ctx.fill();
  ctx.fillStyle = rgb(mixRgb([52, 52, 84], [13, 24, 46], f));
  hillPath(ctx, 384, 54, 4.1); ctx.fill();
  // Mangrove silhouettes: trunks with root fans and round canopies.
  const dark = rgb(mixRgb([30, 44, 58], [8, 20, 34], f));
  ctx.fillStyle = dark;
  const trees = [36, 120, 560, 660, 760, 1180, 1252];
  for (let i = 0; i < trees.length; i++) {
    const x = trees[i];
    const h = 92 + (i % 3) * 26;
    ctx.fillRect(x - 4, WATER_Y - h, 8, h);
    ctx.strokeStyle = dark; ctx.lineWidth = 4;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(x, WATER_Y - 16); ctx.lineTo(x + s * 26, WATER_Y + 4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, WATER_Y - h + 26); ctx.lineTo(x + s * 34, WATER_Y - h - 6); ctx.stroke();
    }
    for (const [ox, oy, r] of [[0, -h - 18, 44], [-36, -h + 2, 32], [36, -h + 2, 34], [0, -h + 16, 38]]) {
      ctx.beginPath(); ctx.arc(x + ox, WATER_Y + oy, r, 0, 6.29); ctx.fill();
    }
  }
}

function drawWater(ctx, state, f) {
  const depth = spotOf(state).depth;
  const top = mixRgb(mixRgb(WATER_DUSK[0], WATER_NIGHT[0], f), [10, 34, 58], depth * 0.45);
  const bottom = mixRgb(mixRgb(WATER_DUSK[1], WATER_NIGHT[1], f), [4, 16, 34], depth * 0.5);
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, VIEW_H);
  grad.addColorStop(0, rgb(top));
  grad.addColorStop(1, rgb(bottom));
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, VIEW_W, VIEW_H - WATER_Y);
  // Sunken shapes in the deep spot: rocks and a drowned lantern post.
  if (state.spot === 2) {
    ctx.fillStyle = 'rgba(8,26,40,0.75)';
    for (const [x, y, w, h] of [[880, 668, 190, 44], [1080, 690, 150, 36], [640, 694, 120, 30]]) {
      ctx.beginPath(); ctx.ellipse(x, y, w / 2, h / 2, 0, 3.14, 6.29); ctx.fill();
    }
    ctx.fillRect(1146, 470, 7, 190);
    ctx.beginPath(); ctx.arc(1150, 458, 13, 0, 6.29); ctx.fill();
  }
  // Reed beds under the surface in the shallows.
  if (state.spot === 0) {
    ctx.strokeStyle = 'rgba(24,66,52,0.8)';
    ctx.lineWidth = 5;
    for (let i = 0; i < 16; i++) {
      const x = 470 + i * 48 + Math.sin(i * 7.3) * 14;
      ctx.beginPath();
      ctx.moveTo(x, VIEW_H);
      ctx.quadraticCurveTo(x + Math.sin(state.time + i) * 9, 560, x + Math.sin(i * 3.1) * 22, 452 + (i % 4) * 22);
      ctx.stroke();
    }
  }
}

function drawUnderwaterFish(ctx, state) {
  for (const fish of state.ambient) {
    const bobY = fish.y + Math.sin(fish.wobble) * 7;
    drawFish(ctx, fish.species, fish.x, bobY, fish.size, fish.dir, {
      alpha: 0.5, beat: state.time * 5 + fish.wobble * 2, shadow: fish.y > 580,
    });
  }
  if (state.visitor) {
    const v = state.visitor;
    drawFish(ctx, v.species, v.x, v.y, v.size, v.dir, { alpha: 0.88, beat: state.time * 6.5 });
  }
}

function drawSurfaceLight(ctx, state, f) {
  // A translucent sheen so the fish read as *under* the water.
  const sheen = ctx.createLinearGradient(0, WATER_Y, 0, WATER_Y + 130);
  sheen.addColorStop(0, `rgba(255,190,130,${lerp(0.34, 0.1, f)})`);
  sheen.addColorStop(1, 'rgba(120,190,210,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, WATER_Y, VIEW_W, 130);
  // Moon glitter path and lantern glitter.
  glitter(ctx, state, 1052, 130, `rgba(255,238,196,${0.25 + f * 0.4})`);
  glitter(ctx, state, 250, 210, 'rgba(255,176,92,0.4)');
  // Wavelets.
  ctx.strokeStyle = 'rgba(190,230,235,0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const y = WATER_Y + 14 + (i % 6) * 46 + Math.sin(i * 5.7) * 8;
    const x = ((i * 211 + state.time * (10 + (i % 4) * 5)) % 1400) - 60;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 22, y - 4, x + 46, y);
    ctx.stroke();
  }
  // The lantern glow ring: cast inside it and bites come faster.
  if (state.screen === 'play' && state.phase === 'idle') {
    ctx.strokeStyle = `rgba(255,196,110,${0.4 + Math.sin(state.time * 2.4) * 0.14})`;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([9, 8]);
    ctx.beginPath(); ctx.ellipse(540, WATER_Y + 26, 128, 17, 0, 0, 6.29); ctx.stroke();
    ctx.setLineDash([]);
  }
  // Ripples.
  for (const r of state.ripples) {
    ctx.strokeStyle = `rgba(210,240,240,${0.55 * (1 - r.t / r.life)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.24, 0, 0, 6.29); ctx.stroke();
  }
}
function glitter(ctx, state, centreX, width, colour) {
  ctx.fillStyle = colour;
  for (let i = 0; i < 34; i++) {
    const row = i % 9;
    const y = WATER_Y + 12 + row * 34;
    const spread = width * (0.35 + row * 0.1);
    const x = centreX + Math.sin(i * 12.9 + state.time * (1.4 + (i % 3) * 0.5)) * spread * 0.5;
    const w = 12 + (i % 5) * 7;
    ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(state.time * 2 + i * 2.3));
    ctx.fillRect(x - w / 2, y, w, 2.6);
  }
  ctx.globalAlpha = 1;
}

function drawBoatAndFisher(ctx, state) {
  const bob = Math.sin(state.time * 1.15) * 3.2;
  const tilt = Math.sin(state.time * 0.9 + 1) * 0.012;
  ctx.save();
  ctx.translate(BOAT_X, WATER_Y + bob);
  ctx.rotate(tilt);
  // Lantern glow behind everything on the boat.
  const glow = ctx.createRadialGradient(-118, -128, 8, -118, -128, 300);
  glow.addColorStop(0, 'rgba(255,190,96,0.55)');
  glow.addColorStop(0.4, 'rgba(255,160,70,0.18)');
  glow.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-430, -430, 620, 620);
  // Hull with planks and a painted stripe.
  ctx.fillStyle = '#5d3b26';
  ctx.beginPath();
  ctx.moveTo(-168, -26);
  ctx.quadraticCurveTo(-150, 26, -86, 40);
  ctx.lineTo(104, 40);
  ctx.quadraticCurveTo(168, 22, 186, -34);
  ctx.lineTo(150, -40);
  ctx.lineTo(-140, -40);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(30,16,8,0.55)'; ctx.lineWidth = 2;
  for (const y of [-18, -2, 14, 28]) {
    ctx.beginPath(); ctx.moveTo(-152 + Math.abs(y), y); ctx.quadraticCurveTo(0, y + 10, 168 - Math.abs(y) * 0.6, y - 4); ctx.stroke();
  }
  ctx.fillStyle = '#c96f3b';
  ctx.fillRect(-146, -44, 302, 9);
  ctx.fillStyle = '#7a4e2e';
  ctx.fillRect(-120, -52, 240, 12); // deck bench
  // Creel basket, fuller as fish come in.
  ctx.fillStyle = '#a87c46';
  ctx.beginPath();
  ctx.moveTo(-96, -52); ctx.lineTo(-88, -84); ctx.lineTo(-40, -84); ctx.lineTo(-34, -52); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(70,44,18,0.7)'; ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-94 + i * 2, -60 - i * 7); ctx.lineTo(-36 - i * 2, -60 - i * 7); ctx.stroke(); }
  if (state.creel.length) {
    ctx.fillStyle = '#d98e4a';
    ctx.beginPath(); ctx.ellipse(-64, -88, 20, 8, -0.35, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-82, -88); ctx.lineTo(-96, -98); ctx.lineTo(-94, -78); ctx.closePath(); ctx.fill();
  }
  // Lantern pole and paper lantern at the stern.
  ctx.strokeStyle = '#3d2817'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-128, -40); ctx.quadraticCurveTo(-136, -110, -112, -152); ctx.stroke();
  const flicker = 0.9 + Math.sin(state.time * 11) * 0.05 + Math.sin(state.time * 23.7) * 0.04;
  ctx.save();
  ctx.translate(-108, -128);
  const lamp = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
  lamp.addColorStop(0, '#fff6d8');
  lamp.addColorStop(0.55, `rgba(255,${Math.round(196 * flicker)},96,0.95)`);
  lamp.addColorStop(1, 'rgba(232,130,52,0.9)');
  ctx.fillStyle = lamp;
  ctx.beginPath(); ctx.ellipse(0, 0, 21, 27, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(146,72,26,0.8)'; ctx.lineWidth = 1.6;
  for (const s of [-0.66, -0.33, 0, 0.33, 0.66]) {
    ctx.beginPath(); ctx.ellipse(0, 0, Math.abs(s) * 21 + 1, 27, 0, 0, 6.29); ctx.stroke();
  }
  ctx.fillStyle = '#4a2c16';
  ctx.fillRect(-9, -33, 18, 7); ctx.fillRect(-9, 26, 18, 7);
  ctx.restore();
  drawFisher(ctx, state);
  ctx.restore();
  // Hull reflection and wake.
  ctx.fillStyle = 'rgba(20,40,58,0.4)';
  ctx.beginPath(); ctx.ellipse(BOAT_X + 6, WATER_Y + 48 + bob * 0.4, 178, 17, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(200,235,235,0.3)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(BOAT_X + 6, WATER_Y + 44 + bob * 0.4, 196 + Math.sin(state.time * 1.6) * 8, 13, 0, 0, 6.29); ctx.stroke();
}

function drawFisher(ctx, state) {
  // Seated silhouette in a conical hat, leaning into the fight.
  const lean = state.phase === 'fight' ? clamp(state.hooked.tension / 100, 0, 1) * 0.16
    : state.phase === 'charging' ? -state.power * 0.1 : 0.03;
  ctx.save();
  ctx.translate(46, -52);
  ctx.rotate(lean);
  ctx.fillStyle = '#22384a';
  ctx.beginPath(); // crossed legs on the bench
  ctx.ellipse(2, 2, 34, 12, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#2e4a5e';
  ctx.beginPath(); // torso coat
  ctx.moveTo(-17, 2);
  ctx.quadraticCurveTo(-20, -44, -4, -58);
  ctx.quadraticCurveTo(16, -62, 20, -40);
  ctx.quadraticCurveTo(22, -14, 15, 2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c98f5f'; // sash
  ctx.fillRect(-16, -16, 34, 7);
  ctx.fillStyle = '#e0aa7e'; // head
  ctx.beginPath(); ctx.arc(4, -70, 13, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#d9b36c'; // conical hat
  ctx.beginPath();
  ctx.moveTo(-26, -76); ctx.quadraticCurveTo(4, -104, 36, -76);
  ctx.quadraticCurveTo(4, -66, -26, -76);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,84,32,0.7)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(-14, -82); ctx.quadraticCurveTo(4, -94, 24, -82); ctx.stroke();
  // Arms reaching to the rod grip.
  ctx.strokeStyle = '#2e4a5e'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(12, -46); ctx.quadraticCurveTo(38, -36, 52, -24); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -34); ctx.quadraticCurveTo(30, -22, 44, -14); ctx.stroke();
  ctx.fillStyle = '#e0aa7e';
  ctx.beginPath(); ctx.arc(54, -23, 6, 0, 6.29); ctx.fill();
  ctx.restore();
}

function rodBend(state) {
  if (state.phase === 'fight') return 0.25 + clamp(state.hooked.tension / 100, 0, 1) * 0.75;
  if (state.phase === 'charging') return 0.15 + state.power * 0.55;
  if (state.phase === 'bite') return 0.55;
  if (state.phase === 'waiting') return 0.18;
  return 0.1 + Math.sin(state.time * 1.3) * 0.02;
}
function drawRodLineAndCatch(ctx, state) {
  const grip = { x: BOAT_X + 98, y: WATER_Y - 78 };
  const bend = rodBend(state);
  const tip = rodTip(bend);
  const bob = Math.sin(state.time * 1.15) * 3.2;
  tip.y += bob; grip.y += bob;
  // Where the line ends this frame.
  let end = null;
  if (state.phase === 'casting' || state.phase === 'waiting' || state.phase === 'bite') {
    end = { x: state.bobber.x, y: state.bobber.y - state.bobber.dip * 7 };
  } else if (state.phase === 'fight' && state.hooked) {
    const h = state.hooked;
    end = { x: h.x - fishSize(h.species, h.kg) * 40, y: h.y - 6 };
  }
  if (end) {
    const taut = state.phase === 'fight' || state.phase === 'bite';
    const vib = taut ? Math.sin(state.time * 46) * (state.phase === 'fight' ? state.hooked.tension / 26 : 1.6) : 0;
    ctx.strokeStyle = 'rgba(240,248,250,0.92)';
    ctx.lineWidth = taut ? 2.2 : 1.6;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    const sag = taut ? 4 : Math.max(18, (end.x - tip.x) * 0.14);
    ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + sag + vib, end.x, end.y);
    ctx.stroke();
  }
  // The rod itself: a tapered curve that bends toward the fish.
  ctx.strokeStyle = '#6e4525';
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const t0 = i / 7, t1 = (i + 1) / 7;
    const p0 = quadPoint(grip, { x: grip.x + 118, y: grip.y - 96 - bend * 26 }, tip, t0);
    const p1 = quadPoint(grip, { x: grip.x + 118, y: grip.y - 96 - bend * 26 }, tip, t1);
    ctx.lineWidth = 6.5 - i * 0.75;
    ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
  }
  ctx.fillStyle = '#3d2817';
  ctx.beginPath(); ctx.arc(grip.x - 4, grip.y + 4, 8, 0, 6.29); ctx.fill(); // reel
  ctx.strokeStyle = '#c9a45c'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(grip.x - 4, grip.y + 4, 5, state.time * (state.holding && state.phase === 'fight' ? 14 : 0), state.time * (state.holding && state.phase === 'fight' ? 14 : 0) + 4.4); ctx.stroke();

  // Aim marker while idle / charging: where the bobber would land.
  if (state.screen === 'play' && (state.phase === 'idle' || state.phase === 'charging') && !state.panel) {
    const tx = state.phase === 'charging' ? castTargetX(state) : clamp(state.aimX, 430, 1210);
    ctx.strokeStyle = 'rgba(255,220,150,0.85)';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(tx, WATER_Y + 8, 26, 7, 0, 0, 6.29); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(tx, WATER_Y - 16); ctx.lineTo(tx, WATER_Y - 2); ctx.stroke();
  }
  // Bobber.
  if (end && state.phase !== 'fight') {
    const bx = state.bobber.x;
    const by = state.phase === 'casting' ? state.bobber.y : WATER_Y + 2 + Math.sin(state.time * 2.6) * 2.4 - state.bobber.dip * 9;
    ctx.fillStyle = '#f4f1e6';
    ctx.beginPath(); ctx.arc(bx, by, 9, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#d94f3d';
    ctx.beginPath(); ctx.arc(bx, by, 9, 3.14, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(20,30,40,0.5)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(bx, by, 9, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#ffd97a';
    ctx.fillRect(bx - 1.6, by - 19, 3.2, 11);
    if (state.phase === 'bite') {
      const pulse = 1 + Math.sin(state.time * 18) * 0.14;
      ctx.save();
      ctx.translate(bx, by - 66);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#ffdf6b';
      ctx.strokeStyle = '#8a4b12'; ctx.lineWidth = 5;
      ctx.font = '900 54px Georgia, serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.strokeText('!', 0, 0); ctx.fillText('!', 0, 0);
      ctx.restore();
    } else if (state.phase === 'waiting' && state.wait && state.wait.t > state.wait.biteAt - 1.1) {
      ctx.fillStyle = 'rgba(255,240,200,0.95)';
      ctx.font = '700 26px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('…', bx, by - 40);
    }
  }
  // The hooked fish, thrashing at the surface on the end of the line.
  if (state.phase === 'fight' && state.hooked) {
    const h = state.hooked;
    const flop = Math.sin(state.time * 9) * 0.22;
    drawFish(ctx, h.species, h.x, h.y, fishSize(h.species, h.kg), -1, {
      alpha: h.y > WATER_Y + 70 ? 0.75 : 1, beat: state.time * 11, flop,
    });
    ctx.strokeStyle = 'rgba(220,245,245,0.5)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(h.x, WATER_Y + 12, 42 + Math.sin(state.time * 7) * 7, 8, 0, 0, 6.29); ctx.stroke();
  }
  // A caught (or title) fish arcing through the lantern light.
  if (state.leap) {
    const t = Math.min(1, state.leap.t / 1.05);
    const fromX = state.leap.fromX || 880;
    const toX = state.screen === 'title' ? fromX - 280 : BOAT_X + 40;
    const x = lerp(fromX, toX, t);
    const y = WATER_Y - Math.sin(t * Math.PI) * (state.leap.height || 190) - 6;
    const angle = Math.cos(t * Math.PI) * -0.85;
    drawFish(ctx, state.leap.species, x, y, fishSize(state.leap.species, state.leap.kg), -1, {
      beat: state.time * 13, flop: angle,
    });
    if (t < 0.2 || t > 0.8) {
      ctx.strokeStyle = 'rgba(220,245,245,0.6)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(t < 0.5 ? fromX : toX, WATER_Y + 6, 44, 9, 0, 0, 6.29); ctx.stroke();
    }
  }
}
function quadPoint(a, c, b, t) {
  const u = 1 - t;
  return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y };
}

function drawForegroundReeds(ctx, state, f) {
  const density = state.spot === 0 ? 1.5 : state.spot === 1 ? 1 : 0.55;
  ctx.strokeStyle = rgb(mixRgb([26, 58, 50], [8, 26, 30], f));
  ctx.lineCap = 'round';
  for (let i = 0; i < 30 * density; i++) {
    const side = i % 3 === 0 ? 1 : 0;
    const x = side ? VIEW_W - (i * 37) % 190 : (i * 43) % 170;
    const h = 90 + (i * 53) % 130;
    const sway = Math.sin(state.time * 1.1 + i * 1.9) * 7;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(x, VIEW_H);
    ctx.quadraticCurveTo(x + sway * 0.4, VIEW_H - h * 0.6, x + sway, VIEW_H - h);
    ctx.stroke();
    if (i % 4 === 0) { // cattail head
      ctx.fillStyle = rgb(mixRgb([96, 58, 34], [40, 28, 22], f));
      ctx.beginPath(); ctx.ellipse(x + sway, VIEW_H - h - 14, 5, 17, sway * 0.01, 0, 6.29); ctx.fill();
    }
  }
}
function drawParticles(ctx, state) {
  ctx.fillStyle = 'rgba(225,246,250,0.9)';
  for (const p of state.particles) {
    ctx.globalAlpha = 1 - p.t / p.life;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function drawFireflies(ctx, state, f) {
  if (f < 0.12) return;
  for (const fly of state.fireflies) {
    const x = fly.x + Math.sin(state.time * 0.5 + fly.phase) * fly.drift * 2.4;
    const y = fly.y + Math.cos(state.time * 0.7 + fly.phase * 2) * 13;
    const glow = Math.max(0, Math.sin(state.time * 1.8 + fly.phase * 3));
    ctx.fillStyle = `rgba(255,232,150,${glow * Math.min(1, f + 0.25)})`;
    ctx.beginPath(); ctx.arc(x, y, 2.3, 0, 6.29); ctx.fill();
    ctx.fillStyle = `rgba(255,214,110,${glow * 0.18})`;
    ctx.beginPath(); ctx.arc(x, y, 8, 0, 6.29); ctx.fill();
  }
}
