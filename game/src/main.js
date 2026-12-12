// main.js — the entry point of the game.
// One file, one job: read the seed from the address bar, build the world,
// paint it, and hand the keyboard to input.js. With ?shot=start|play|
// return|end it stages a screenshot scene instead of waiting for a player:
// the scenes are real play, driven forward by the autopilot in shots.js.

import { buildWorld } from './world.js';
import { worldRand } from './logic.js';
import { mapHtml, panelHtml, titleHtml, endHtml } from './render.js';
import { bindKeys } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seedParam = params.get('seed') ?? String((Math.random() * 1e9) | 0);
const shotParam = params.get('shot');

const mapEl = document.getElementById('map');
const panelEl = document.getElementById('panel');
const overlayEl = document.getElementById('overlay');

let world = buildWorld(seedParam);
let rand = worldRand(world);

function draw() {
  mapEl.innerHTML = mapHtml(world);
  panelEl.innerHTML = panelHtml(world);
  if (world.phase === 'title') {
    overlayEl.innerHTML = titleHtml(world);
    overlayEl.classList.remove('hidden');
  } else if (world.phase === 'won' || world.phase === 'dead') {
    overlayEl.innerHTML = endHtml(world);
    overlayEl.classList.remove('hidden');
  } else {
    overlayEl.classList.add('hidden');
  }
}

function restart() {
  world = buildWorld(seedParam);
  rand = worldRand(world);
  world.phase = 'play';
  draw();
}

function newSeed() {
  const seed = String((Math.random() * 1e9) | 0);
  const url = new URL(window.location.href);
  url.searchParams.set('seed', seed);
  url.searchParams.delete('shot');
  window.location.href = url.toString();
}

if (shotParam) {
  // A screenshot scene: the autopilot plays the real rules forward, then
  // the frame is whatever the game really looks like at that moment.
  stageShot(shotParam, world, rand);
} else {
  world.phase = 'title';
}

bindKeys(world, rand, { draw, restart, newSeed });
draw();
