// Everything the player reads: top HUD, spot tabs, power and tension gauges,
// catch banner, and the log / shop / collection / help / summary panels.
// Buttons are registered while drawing; main.js routes the clicks.
import { VIEW_H, VIEW_W, clamp, fmtKg } from './config.js';
import { GEAR, SPECIES, SPOTS, TIER_COLOR, speciesById } from './species.js';
import { creelValue, dayFrac, dayKg, dayLength, dayValue, discovered, effects, totalKg } from './state.js';
import { drawFish } from './render-fish.js';

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Segoe UI", Verdana, Geneva, sans-serif';

export function panelBox(ctx, x, y, w, h, fill = 'rgba(10,26,40,0.92)') {
  ctx.fillStyle = fill;
  ctx.strokeStyle = 'rgba(255,196,110,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.fill(); ctx.stroke();
}
export function addButton(state, ctx, x, y, w, h, action, label, opts = {}) {
  const hover = state.mouse.x >= x && state.mouse.x <= x + w && state.mouse.y >= y && state.mouse.y <= y + h;
  state.buttons.push({ x, y, w, h, action });
  ctx.fillStyle = opts.disabled ? 'rgba(70,84,96,0.85)' : hover ? '#e8944a' : (opts.fill || '#b96a32');
  ctx.strokeStyle = 'rgba(255,220,170,0.8)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = opts.disabled ? '#aebac2' : '#fff6e6';
  ctx.font = `700 ${opts.font || 17}px ${SANS}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  return hover;
}
function coinIcon(ctx, x, y, r = 10) {
  ctx.fillStyle = '#f2c14e';
  ctx.strokeStyle = '#a8741a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#a8741a';
  ctx.font = `900 ${r * 1.15}px ${SERIF}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('c', x, y + 1);
}

export function drawHud(state, ctx) {
  // Top bar: day, dusk clock, coins, catches, weight, creel.
  ctx.fillStyle = 'rgba(8,22,36,0.82)';
  ctx.fillRect(0, 0, VIEW_W, 58);
  ctx.fillStyle = 'rgba(255,196,110,0.5)';
  ctx.fillRect(0, 58, VIEW_W, 2);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd97a';
  ctx.font = `900 25px ${SERIF}`;
  ctx.fillText('DAY ' + state.day, 18, 30);
  drawClockArc(state, ctx, 140, 30);
  const left = Math.max(0, Math.ceil(dayLength(state) - state.dayT));
  ctx.fillStyle = '#eaf3f2';
  ctx.font = `700 19px ${SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText(Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0') + ' of dusk', 176, 30);
  coinIcon(ctx, 362, 29, 12);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = `800 23px ${SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText(String(state.coins), 382, 30);
  ctx.fillStyle = '#eaf3f2';
  ctx.font = `700 20px ${SANS}`;
  ctx.fillText('🐟 ' + state.log.length + ' caught', 462, 30);
  ctx.fillText('⚖ ' + fmtKg(totalKg(state)), 612, 30);
  ctx.fillText('🧺 ' + state.creel.length + '/' + effects(state).creelCap + ' · ' + creelValue(state) + 'c', 742, 30);
  ctx.font = `700 19px ${SANS}`;
  ctx.fillText('✦ ' + discovered(state) + '/' + SPECIES.length + ' species', 940, 30);
  // Panel buttons, top right (B / L / C / P do the same from the keyboard).
  addButton(state, ctx, 1128, 9, 64, 40, 'open-log', 'Log', { font: 16 });
  addButton(state, ctx, 1200, 9, 64, 40, 'open-shop', 'Shop', { font: 16 });
  drawSpotTabs(state, ctx);
  drawContextHint(state, ctx);
  if (state.phase === 'charging') drawPowerMeter(state, ctx);
  if (state.phase === 'fight' && state.hooked) drawTensionGauge(state, ctx);
  if (state.banner && !state.panel) drawCatchBanner(state, ctx);
  if (state.message && !state.panel) drawMessage(state, ctx);
}
function drawClockArc(state, ctx, cx, cy) {
  const f = dayFrac(state);
  ctx.strokeStyle = 'rgba(255,220,170,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy + 8, 24, 3.14, 6.29); ctx.stroke();
  const angle = 3.14 + f * 3.14;
  const x = cx + Math.cos(angle) * 24, y = cy + 8 + Math.sin(angle) * 24;
  ctx.fillStyle = f < 0.55 ? '#ffb35c' : '#f7ead0';
  ctx.beginPath(); ctx.arc(x, y, 7, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(255,220,170,0.9)';
  ctx.font = `700 11px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText(f < 0.4 ? 'DUSK' : f < 0.75 ? 'TWILIGHT' : 'NIGHT', cx, cy + 20);
}
function drawSpotTabs(state, ctx) {
  SPOTS.forEach((spot, i) => {
    const x = 16 + i * 212, y = 68, w = 202, h = 42;
    const active = state.spot === i;
    state.buttons.push({ x, y, w, h, action: 'spot-' + i });
    ctx.fillStyle = active ? 'rgba(185,106,50,0.94)' : 'rgba(10,28,44,0.78)';
    ctx.strokeStyle = active ? '#ffd97a' : 'rgba(160,200,210,0.45)';
    ctx.lineWidth = active ? 2.4 : 1.4;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 11); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff3da';
    ctx.font = `800 17px ${SANS}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(spot.key + ' · ' + spot.name, x + w / 2, y + h / 2 + 1);
  });
}
const HINTS = {
  idle: 'Aim with the mouse · HOLD Space / mouse to charge the cast · 1/2/3 spots · B shop · L log',
  charging: 'Release to cast — land in the lantern ring for faster bites, far water for bigger fish',
  casting: '…',
  waiting: 'Watch the bobber… small dips are nibbles. Wait for the plunge!',
  bite: 'BITE! Click or tap Space NOW to hook it!',
  fight: 'HOLD to reel · RELEASE when it surges · keep tension out of the red',
  caught: 'Into the creel it goes!',
};
function drawContextHint(state, ctx) {
  if (state.panel) return;
  const text = HINTS[state.phase] || '';
  ctx.font = `700 19px ${SANS}`;
  const w = ctx.measureText(text).width + 44;
  const x = (VIEW_W - w) / 2, y = VIEW_H - 52;
  ctx.fillStyle = state.phase === 'bite' ? 'rgba(150,60,20,0.92)' : 'rgba(8,22,36,0.8)';
  ctx.strokeStyle = 'rgba(255,196,110,0.5)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x, y, w, 38, 19); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff3da';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, VIEW_W / 2, y + 20);
}
function drawPowerMeter(state, ctx) {
  const w = 460, x = (VIEW_W - w) / 2, y = VIEW_H - 104;
  ctx.fillStyle = 'rgba(8,22,36,0.85)';
  ctx.beginPath(); ctx.roundRect(x - 14, y - 30, w + 28, 62, 13); ctx.fill();
  ctx.fillStyle = '#ffd97a';
  ctx.font = `800 16px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText('CAST POWER', VIEW_W / 2, y - 14);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fc97f'); grad.addColorStop(0.55, '#f2c14e'); grad.addColorStop(1, '#e2603d');
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 20, 10); ctx.fill();
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(14, w * state.power), 20, 10); ctx.fill();
}
function drawTensionGauge(state, ctx) {
  const h = state.hooked;
  const w = 560, x = (VIEW_W - w) / 2, y = VIEW_H - 132;
  panelBox(ctx, x - 18, y - 44, w + 36, 116, 'rgba(8,22,36,0.88)');
  ctx.fillStyle = '#ffd97a';
  ctx.font = `900 19px ${SERIF}`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(h.species.name + ' · ' + fmtKg(h.kg), x, y - 24);
  ctx.fillStyle = '#cfe3e2';
  ctx.font = `700 15px ${SANS}`;
  ctx.textAlign = 'right';
  ctx.fillText(h.behavior === 'surge' ? 'IT SURGES — RELEASE!' : h.behavior === 'dive' ? 'It dives deep…' : h.behavior === 'dash' ? 'It dashes!' : 'Steady… reel now', x + w, y - 24);
  // Tension bar with green / yellow / red zones.
  const zones = [[0, 0.55, '#5da85f'], [0.55, 0.78, '#e3b83e'], [0.78, 1, '#d94f3d']];
  for (const [a, b, colour] of zones) {
    ctx.fillStyle = colour;
    ctx.fillRect(x + w * a, y, w * (b - a), 22);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, 22);
  const needleX = x + w * clamp(h.tension / 100, 0, 1);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(needleX, y - 7); ctx.lineTo(needleX - 8, y - 18); ctx.lineTo(needleX + 8, y - 18);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(needleX - 2, y - 4, 4, 30);
  ctx.fillStyle = '#fff3da';
  ctx.font = `800 14px ${SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText('LINE TENSION', x, y + 38);
  // Fish stamina, on its own row under the tension bar.
  const stamFrac = clamp(h.stamina / h.staminaMax, 0, 1);
  ctx.fillStyle = '#fff3da';
  ctx.font = `800 14px ${SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText('FISH STAMINA', x + 150, y + 38);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(x + 150, y + 48, w - 150, 13, 6); ctx.fill();
  ctx.fillStyle = stamFrac > 0.35 ? '#6fc3df' : '#8fd18b';
  ctx.beginPath(); ctx.roundRect(x + 150, y + 48, Math.max(10, (w - 150) * stamFrac), 13, 6); ctx.fill();
}
export function drawCatchBanner(state, ctx) {
  const { entry } = state.banner;
  const species = speciesById(entry.speciesId);
  // With a panel open (the catch-log shot) the banner rides compact above it.
  const compact = Boolean(state.panel);
  const w = 620, x = (VIEW_W - w) / 2, y = compact ? 58 : 122, h = compact ? 66 : 88;
  const pop = 1 + Math.max(0, state.banner.t - 3.9) * 0.35;
  ctx.save();
  ctx.translate(VIEW_W / 2, y + h / 2);
  ctx.scale(pop, pop);
  ctx.translate(-VIEW_W / 2, -(y + h / 2));
  panelBox(ctx, x, y, w, h, 'rgba(26,42,30,0.93)');
  drawFish(ctx, species, x + 86, y + h / 2 + 2, compact ? 0.72 : 0.95, 1, { beat: state.time * 8 });
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd97a';
  ctx.font = `900 ${compact ? 24 : 27}px ${SERIF}`;
  ctx.fillText('CAUGHT!  ' + entry.name, x + 168, y + (compact ? 21 : 30));
  ctx.fillStyle = TIER_COLOR[entry.tier];
  ctx.font = `800 19px ${SANS}`;
  ctx.fillText(entry.tier, x + 168, y + (compact ? 47 : 60));
  ctx.fillStyle = '#eaf3f2';
  ctx.fillText('⚖ ' + fmtKg(entry.kg) + '   ·   worth ' + entry.value + ' coins   ·   catch #' + state.log.length, x + 262, y + (compact ? 47 : 60));
  ctx.restore();
}
function drawMessage(state, ctx) {
  const m = state.message;
  ctx.font = `700 19px ${SANS}`;
  const w = ctx.measureText(m.text).width + 42;
  const x = (VIEW_W - w) / 2, y = 118;
  ctx.fillStyle = m.tone === 'warn' ? 'rgba(122,44,28,0.92)' : m.tone === 'good' ? 'rgba(30,84,52,0.92)' : 'rgba(10,34,54,0.9)';
  ctx.strokeStyle = 'rgba(255,220,170,0.6)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x, y, w, 40, 20); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff6e6';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(m.text, VIEW_W / 2, y + 21);
}

// ---- title ----------------------------------------------------------------
export function drawTitle(state, ctx) {
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.save();
  ctx.shadowColor = 'rgba(20,8,30,0.75)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#ffe9b0';
  ctx.font = `900 96px ${SERIF}`;
  ctx.fillText('LANTERN TIDE', 560, 118);
  ctx.fillStyle = '#ffd9a0';
  ctx.font = `italic 700 30px ${SERIF}`;
  ctx.fillText('— The Last Cast of Dusk —', 560, 182);
  ctx.restore();
  const chips = ['12 species to discover', '3 fishing spots', 'Log & shop every day'];
  chips.forEach((chip, i) => {
    const x = 252 + i * 232, y = 216;
    ctx.fillStyle = 'rgba(10,28,44,0.72)';
    ctx.strokeStyle = 'rgba(255,196,110,0.6)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(x, y, 216, 36, 18); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffe9c9';
    ctx.font = `700 16px ${SANS}`;
    ctx.fillText(chip, x + 108, y + 19);
  });
  panelBox(ctx, 330, 540, 620, 104, 'rgba(8,22,36,0.82)');
  ctx.fillStyle = '#eaf3f2';
  ctx.font = `600 18px ${SANS}`;
  const lines = [
    'Aim with the mouse, HOLD Space to charge, release to cast.',
    'Wait out the nibbles — strike when the bobber plunges!',
    'Hold to reel, release on the surge. Keep tension out of the red.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 566 + i * 27));
  addButton(state, ctx, 520, 656, 240, 52, 'start', '▶  START FISHING', { font: 21 });
}

// ---- panels ---------------------------------------------------------------
function panelShell(state, ctx, title, w = 860, h = 540) {
  ctx.fillStyle = 'rgba(4,12,24,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const x = (VIEW_W - w) / 2, y = (VIEW_H - h) / 2 + 16;
  panelBox(ctx, x, y, w, h);
  ctx.fillStyle = '#ffd97a';
  ctx.font = `900 34px ${SERIF}`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(title, x + 34, y + 44);
  addButton(state, ctx, x + w - 62, y + 18, 44, 44, 'close-panel', '✕', { font: 20 });
  return { x, y, w, h };
}
export function drawPanel(state, ctx) {
  if (state.panel === 'log') drawLogPanel(state, ctx);
  else if (state.panel === 'shop') drawShopPanel(state, ctx);
  else if (state.panel === 'collection') drawCollectionPanel(state, ctx);
  else if (state.panel === 'help') drawHelpPanel(state, ctx);
}
function drawLogPanel(state, ctx) {
  const { x, y, w } = panelShell(state, ctx, '📖 Catch Log — Day ' + state.day);
  ctx.font = `700 17px ${SANS}`;
  ctx.fillStyle = '#9fc4c9';
  ctx.textAlign = 'left';
  ctx.fillText('Species', x + 90, y + 92);
  ctx.fillText('Tier', x + 400, y + 92);
  ctx.fillText('Weight', x + 540, y + 92);
  ctx.fillText('Worth', x + 660, y + 92);
  const rows = state.dayLog.slice(-8);
  if (!rows.length) {
    ctx.fillStyle = '#cfe3e2';
    ctx.font = `600 20px ${SANS}`;
    ctx.fillText('No catches yet today. The lantern is lit — cast!', x + 90, y + 150);
  }
  rows.forEach((entry, i) => {
    const ry = y + 128 + i * 40;
    if (i % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(x + 28, ry - 18, w - 56, 37); }
    drawFish(ctx, speciesById(entry.speciesId), x + 56, ry, 0.42, 1, { beat: i * 2.1 });
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f2f7f4';
    ctx.font = `700 19px ${SANS}`;
    ctx.fillText(entry.name, x + 90, ry);
    ctx.fillStyle = TIER_COLOR[entry.tier];
    ctx.font = `700 17px ${SANS}`;
    ctx.fillText(entry.tier, x + 400, ry);
    ctx.fillStyle = '#eaf3f2';
    ctx.fillText(fmtKg(entry.kg), x + 540, ry);
    coinIcon(ctx, x + 672, ry, 9);
    ctx.fillStyle = '#ffe9b0';
    ctx.font = `800 18px ${SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(String(entry.value), x + 690, ry);
    if (entry.released) { ctx.fillStyle = '#9fc4c9'; ctx.fillText('(released)', x + 740, ry); }
  });
  const fy = y + 128 + 8 * 40 + 16;
  ctx.strokeStyle = 'rgba(255,196,110,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + 28, fy - 14); ctx.lineTo(x + w - 28, fy - 14); ctx.stroke();
  ctx.fillStyle = '#ffd97a';
  ctx.font = `800 20px ${SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText(
    'Today: ' + state.dayLog.length + ' fish · ' + fmtKg(dayKg(state)) + ' · worth ' + dayValue(state) + 'c' +
    '   |   Creel: ' + state.creel.length + ' fish (' + creelValue(state) + 'c)   |   Purse: ' + state.coins + 'c',
    x + 34, fy + 12,
  );
}
function gearIcon(ctx, icon, x, y) {
  ctx.strokeStyle = '#ffd97a'; ctx.fillStyle = '#ffd97a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  if (icon === 'rod') {
    ctx.beginPath(); ctx.moveTo(x - 16, y + 14); ctx.quadraticCurveTo(x + 6, y - 8, x + 18, y - 16); ctx.stroke();
    ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x + 18, y - 16); ctx.lineTo(x + 18, y + 4); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 18, y + 8, 4, 0, 6.29); ctx.fill();
  } else if (icon === 'line') {
    ctx.beginPath(); ctx.arc(x, y, 13, 0, 6.29); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 7, 0, 6.29); ctx.stroke();
  } else if (icon === 'lure') {
    ctx.beginPath(); ctx.ellipse(x, y, 16, 8, -0.4, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 14, y + 4); ctx.lineTo(x - 22, y + 12); ctx.lineTo(x - 8, y + 12); ctx.closePath(); ctx.fill();
  } else if (icon === 'creel') {
    ctx.beginPath(); ctx.moveTo(x - 15, y - 8); ctx.lineTo(x + 15, y - 8); ctx.lineTo(x + 11, y + 15); ctx.lineTo(x - 11, y + 15); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 13, y); ctx.lineTo(x + 13, y); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.ellipse(x, y, 11, 15, 0, 0, 6.29); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 5, 0, 6.29); ctx.fill();
  }
}
function drawShopPanel(state, ctx) {
  const { x, y, w } = panelShell(state, ctx, '🏮 Lantern Shop', 940, 560);
  coinIcon(ctx, x + w - 196, y + 44, 13);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = `800 24px ${SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText(state.coins + ' coins', x + w - 176, y + 45);
  // Sell card.
  panelBox(ctx, x + 30, y + 84, 880, 74, 'rgba(30,58,44,0.9)');
  ctx.fillStyle = '#eaf3f2';
  ctx.font = `700 20px ${SANS}`;
  const creelKg = state.creel.reduce((s, e) => s + e.kg, 0);
  ctx.fillText(
    state.creel.length
      ? 'Creel: ' + state.creel.length + ' fish · ' + fmtKg(creelKg) + ' · worth ' + creelValue(state) + ' coins'
      : 'Creel is empty — catch something worth selling.',
    x + 56, y + 122,
  );
  addButton(state, ctx, x + w - 252, y + 98, 196, 46, 'sell', 'SELL CREEL', { font: 19, disabled: !state.creel.length });
  // Gear rows.
  GEAR.forEach((item, i) => {
    const ry = y + 188 + i * 68;
    const level = state.gear[item.id];
    if (i % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(x + 28, ry - 30, w - 56, 62); }
    gearIcon(ctx, item.icon, x + 66, ry);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f2f7f4';
    ctx.font = `800 20px ${SANS}`;
    ctx.fillText(item.name, x + 102, ry - 13);
    ctx.fillStyle = '#9fc4c9';
    ctx.font = `600 16px ${SANS}`;
    ctx.fillText(item.levels[level] + ' — ' + item.effect, x + 102, ry + 15);
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p < level ? '#f2c14e' : 'rgba(255,255,255,0.22)';
      ctx.beginPath(); ctx.arc(x + 560 + p * 26, ry, 8, 0, 6.29); ctx.fill();
    }
    if (level >= 3) {
      addButton(state, ctx, x + w - 212, ry - 23, 156, 46, 'none', 'MASTERED', { disabled: true, font: 17 });
    } else {
      const price = item.prices[level];
      addButton(state, ctx, x + w - 212, ry - 23, 156, 46, 'buy-' + item.id,
        'Buy · ' + price + 'c', { font: 18, disabled: state.coins < price });
    }
  });
}
function drawCollectionPanel(state, ctx) {
  const { x, y } = panelShell(state, ctx, '✦ Species of the Lagoon', 940, 560);
  ctx.fillStyle = '#9fc4c9';
  ctx.font = `700 17px ${SANS}`;
  ctx.fillText(discovered(state) + ' of ' + SPECIES.length + ' discovered — night and deep water hide the rarest.', x + 34, y + 88);
  SPECIES.forEach((species, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const cx = x + 40 + col * 300, cy = y + 116 + row * 104;
    const seen = state.collection[species.id];
    panelBox(ctx, cx, cy, 282, 92, seen ? 'rgba(18,44,60,0.92)' : 'rgba(10,24,38,0.85)');
    drawFish(ctx, species, cx + 62, cy + 40, 0.72, 1, { beat: i * 1.7, shadow: !seen, alpha: seen ? 1 : 0.8 });
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = seen ? '#f2f7f4' : '#7d97a3';
    ctx.font = `800 17px ${SANS}`;
    ctx.fillText(seen ? species.name : '???', cx + 122, cy + 24);
    ctx.fillStyle = TIER_COLOR[species.tier];
    ctx.font = `700 14px ${SANS}`;
    ctx.fillText(species.tier, cx + 122, cy + 46);
    ctx.fillStyle = '#cfe3e2';
    ctx.font = `600 14px ${SANS}`;
    ctx.fillText(seen ? 'best ' + fmtKg(seen.bestKg) + ' · ×' + seen.count : species.blurb.slice(0, 26) + '…', cx + 122, cy + 68);
  });
}
function drawHelpPanel(state, ctx) {
  const { x, y } = panelShell(state, ctx, 'How to fish the Lantern Tide', 860, 560);
  const rows = [
    ['Aim + cast', 'Mouse aims. HOLD Space / mouse to charge, release to throw.'],
    ['Where', 'Reeds = small & fast · deep = big & slow · lantern ring = quick bites.'],
    ['The bite', 'Small dips are nibbles. On the plunge and “!” — click at once!'],
    ['The fight', 'HOLD to reel, RELEASE on surges. Red tension snaps the line.'],
    ['Spots 1/2/3', 'Reed Shallows · Lantern Channel · Moonken Deep (rowing costs dusk).'],
    ['B / L / C', 'Shop (sell + gear) · catch log · species collection.'],
    ['P / M / Esc', 'Pause & help · mute · close panel.'],
    ['The day', 'Six minutes of dusk. Night fish bite late — spend it well.'],
  ];
  rows.forEach(([key, text], i) => {
    const ry = y + 122 + i * 48;
    ctx.fillStyle = '#ffd97a';
    ctx.font = `800 19px ${SANS}`;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(key, x + 44, ry);
    ctx.fillStyle = '#eaf3f2';
    ctx.font = `600 18px ${SANS}`;
    ctx.fillText(text, x + 220, ry);
  });
  addButton(state, ctx, x + 310, y + 492, 240, 48, 'close-panel', 'BACK TO THE WATER', { font: 17 });
}

// ---- day summary ------------------------------------------------------------
export function drawSummary(state, ctx) {
  ctx.fillStyle = 'rgba(4,12,24,0.5)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 760, h = 520, x = (VIEW_W - w) / 2, y = 96;
  panelBox(ctx, x, y, w, h);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd97a';
  ctx.font = `900 42px ${SERIF}`;
  ctx.fillText('🌙 Day ' + state.day + ' — the lantern dies', VIEW_W / 2, y + 56);
  ctx.fillStyle = '#ffe9c9';
  ctx.font = `italic 700 24px ${SERIF}`;
  ctx.fillText('Rank: ' + (state.summary ? state.summary.rank : ''), VIEW_W / 2, y + 102);
  const best = state.dayLog.reduce((b, e) => (!b || e.value > b.value ? e : b), null);
  const stats = [
    ['Fish caught', String(state.dayLog.length)],
    ['Total weight', fmtKg(dayKg(state))],
    ['Worth of the day', dayValue(state) + ' coins'],
    ['Best fish', best ? best.name + ' · ' + fmtKg(best.kg) + ' · ' + best.value + 'c' : '—'],
    ['Creel to sell', state.creel.length + ' fish · ' + creelValue(state) + 'c'],
    ['Purse', state.coins + ' coins'],
    ['Species known', discovered(state) + ' / ' + SPECIES.length],
  ];
  stats.forEach(([label, value], i) => {
    const ry = y + 152 + i * 40;
    ctx.fillStyle = '#9fc4c9';
    ctx.font = `700 19px ${SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 130, ry);
    ctx.fillStyle = '#f2f7f4';
    ctx.font = `800 20px ${SANS}`;
    ctx.textAlign = 'right';
    ctx.fillText(value, x + w - 130, ry);
  });
  if (best) drawFish(ctx, speciesById(best.speciesId), VIEW_W / 2, y + 452, 0.8, 1, { beat: state.time * 6 });
  addButton(state, ctx, VIEW_W / 2 - 150, y + h - 66, 300, 50, 'next-day', '▶  DAY ' + (state.day + 1) + ' — LIGHT IT AGAIN', { font: 18 });
}
