// RUNE FORGE — bootstrap: canvas, game loop, ?shot= scenes, input wiring.
import { VIEW } from './config.js';
import { World } from './world.js';
import { draw } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);

const seed = Number(params.get('seed') || Date.now() % 2147483647) || 1;
const world = new World(seed);
const layout = { rackTiles: [], wordTiles: [], forgeButton: null, redrawButton: null, startButton: null, againButton: null };
attachInput(canvas, world, layout, () => {});

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}

const shot = params.get('shot');
if (shot) stageShot(shot, world);

function frame() {
  fitCanvas();
  draw(ctx, world, layout);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for the screenshot tooling: the live state, one line.
window.__runeForge = { world };
