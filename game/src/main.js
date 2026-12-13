// Lantern Tide entry point: canvas setup, input (mouse + keyboard), button
// routing, and the frame loop. Game rules live in cast-fight.js, drawing in
// render-scene.js and hud-panels.js.
import { VIEW_H, VIEW_W, clamp } from './config.js';
import { makeRandom } from './random.js';
import { sfx, toggleMute, wakeAudio } from './audio.js';
import { createState } from './state.js';
import { beginCharge, buyGear, nextDay, pressAction, releaseCast, say, sellCreel, switchSpot, updateGame } from './cast-fight.js';
import { drawScene } from './render-scene.js';
import { drawCatchBanner, drawHud, drawPanel, drawSummary, drawTitle } from './hud-panels.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
document.getElementById('fallback').style.display = 'none';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261213;
const state = createState(makeRandom(seed));
const shot = params.get('shot');
if (shot) stageShot(state, shot);
window.__lanternTide = state; // handy for play-testing in the console

function render() {
  state.buttons = [];
  drawScene(ctx, state);
  if (state.screen === 'title') drawTitle(state, ctx);
  else {
    drawHud(state, ctx);
    if (state.screen === 'summary') drawSummary(state, ctx);
    else if (state.panel) {
      drawPanel(state, ctx);
      if (state.banner) drawCatchBanner(state, ctx); // banner stays readable over the log
    }
    if (state.paused && !state.panel) {
      ctx.fillStyle = 'rgba(4,12,24,0.45)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.fillStyle = '#ffe9b0';
      ctx.font = '900 44px Georgia, serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('⏸ Paused — P to resume', VIEW_W / 2, VIEW_H / 2);
    }
  }
}

function doAction(action) {
  wakeAudio();
  if (action === 'start') {
    state.screen = 'play';
    state.dayT = 0;
    say(state, 'Day 1 — cast into the lantern glow to start.', 'good', 3);
    sfx.click();
  } else if (action === 'next-day') { nextDay(state); sfx.click(); }
  else if (action.startsWith('spot-')) switchSpot(state, Number(action.slice(5)));
  else if (action === 'open-log') { state.panel = state.panel === 'log' ? null : 'log'; sfx.click(); }
  else if (action === 'open-shop') { state.panel = state.panel === 'shop' ? null : 'shop'; sfx.click(); }
  else if (action === 'close-panel') { state.panel = null; state.paused = false; sfx.click(); }
  else if (action === 'sell') sellCreel(state);
  else if (action.startsWith('buy-')) buyGear(state, action.slice(4));
}
function buttonAt(x, y) {
  for (let i = state.buttons.length - 1; i >= 0; i--) {
    const b = state.buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
  }
  return null;
}
function pressDown() {
  wakeAudio();
  if (state.screen !== 'play' || state.panel || state.paused) return;
  state.holding = true;
  if (state.phase === 'idle') beginCharge(state);
  else if (state.phase === 'waiting' || state.phase === 'bite') pressAction(state);
}
function pressUp() {
  state.holding = false;
  if (state.screen === 'play' && !state.panel && state.phase === 'charging') releaseCast(state);
}

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: clamp((event.clientX - rect.left) * (VIEW_W / rect.width), 0, VIEW_W),
    y: clamp((event.clientY - rect.top) * (VIEW_H / rect.height), 0, VIEW_H),
  };
}
canvas.addEventListener('pointermove', (event) => {
  const p = toGameCoords(event);
  state.mouse = p;
  state.aimX = p.x;
});
canvas.addEventListener('pointerdown', (event) => {
  const p = toGameCoords(event);
  state.mouse = p;
  state.aimX = p.x;
  const button = buttonAt(p.x, p.y);
  if (button && button.action !== 'none') { doAction(button.action); return; }
  pressDown();
});
window.addEventListener('pointerup', pressUp);
canvas.addEventListener('contextmenu', (event) => event.preventDefault());

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === ' ' || key === 'arrowdown') event.preventDefault();
  if (event.repeat) return;
  wakeAudio();
  if (key === 'enter') {
    if (state.screen === 'title') doAction('start');
    else if (state.screen === 'summary') doAction('next-day');
    return;
  }
  if (key === ' ') { pressDown(); return; }
  if (key === 'escape') { state.panel = null; state.paused = false; return; }
  if (key === 'm') { state.muted = toggleMute(); say(state, state.muted ? 'Sound off' : 'Sound on'); return; }
  if (state.screen !== 'play') return;
  if (key === '1' || key === '2' || key === '3') switchSpot(state, Number(key) - 1);
  else if (key === 'b') doAction('open-shop');
  else if (key === 'l') doAction('open-log');
  else if (key === 'c') { state.panel = state.panel === 'collection' ? null : 'collection'; sfx.click(); }
  else if (key === 'p' || key === 'h') {
    if (state.panel === 'help') { state.panel = null; state.paused = false; }
    else { state.panel = 'help'; state.paused = true; }
    sfx.click();
  }
});
window.addEventListener('keyup', (event) => {
  if (event.key === ' ') pressUp();
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.shotMode) updateGame(state, dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
