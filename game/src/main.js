// Emberfall — the game loop and state machine. Title, playing, paused
// and game over; a day-night clock that spawns wolves after dark; ash
// drifting on the wind; the camera following Wren through the vale.
import { CONFIG } from './config.js';
import { makeWorld, regrowResources } from './world.js';
import { makePlayer, updatePlayer, clickGatherOrAttack, swingWeapon, eatFood, craft } from './player.js';
import { updateWolves, spawnWolves } from './creatures.js';
import { makeInput } from './input.js';
import { makeSounds } from './audio.js';
import { render, dayClock } from './render.js';
import { applyShot } from './shots.js';
import { mulberry32, clamp } from './random.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 7) || 7;
const shot = params.get('shot');

const canvas = document.getElementById('game');
canvas.width = CONFIG.viewWidth;
canvas.height = CONFIG.viewHeight;
const ctx = canvas.getContext('2d');

const nightCanvas = document.createElement('canvas');
nightCanvas.width = CONFIG.viewWidth;
nightCanvas.height = CONFIG.viewHeight;

const game = {
  ctx,
  nightCanvas,
  world: makeWorld(seed),
  rng: mulberry32(seed * 31 + 11),
  player: null,
  wolves: [],
  particles: [],
  toasts: [],
  keys: {},
  mouse: { x: 0, y: 0 },
  camera: { x: 0, y: 0 },
  time: 0.06,
  day: 1,
  elapsed: 0,
  score: 0,
  kills: 0,
  state: 'title',
  frozen: false,
  muted: false,
  nightFactor: 0,
  sounds: makeSounds(),
  lastTime: 0,
  nightSpawned: false,
};

game.player = makePlayer(game.world);
makeInput(canvas, game);

game.start = function start() {
  game.state = 'playing';
  game.sounds.unlock();
  game.sounds.startCrackle();
};

game.restart = function restart() {
  const fresh = makeWorld(seed);
  game.world = fresh;
  game.player = makePlayer(fresh);
  game.wolves = [];
  game.particles = [];
  game.toasts = [];
  game.time = 0.06;
  game.day = 1;
  game.elapsed = 0;
  game.score = 0;
  game.kills = 0;
  game.nightSpawned = false;
  game.state = 'playing';
};

game.tryGatherKey = function tryGatherKey() {
  const node = nearestGatherable(game);
  if (node) {
    game.player.gatherTarget = node;
    game.player.gatherProgress = 0;
    game.sounds.chop();
  }
};

game.trySwingKey = function trySwingKey() {
  swingWeapon(game, game.player.x + game.player.facing * 60, game.player.y);
};

game.clickAction = function clickAction() {
  clickGatherOrAttack(game);
};

game.craftItem = function craftItem(name) {
  craft(game, name);
};

game.eatItem = function eatItem(kind) {
  eatFood(game, kind);
};

function nearestGatherable(g) {
  let best = null;
  let bestD = CONFIG.gatherRange + 26;
  for (const list of [g.world.trees, g.world.rocks, g.world.bushes, g.world.shrubs]) {
    for (const node of list) {
      if (node.hp <= 0) continue;
      const d = Math.hypot(node.x - g.player.x, node.y - g.player.y);
      if (d < bestD) {
        bestD = d;
        best = node;
      }
    }
  }
  return best;
}

function updateNightFactor() {
  const t = game.time;
  if (t < 0.45) game.nightFactor = 0;
  else if (t < 0.58) game.nightFactor = (t - 0.45) / 0.13;
  else if (t < 0.95) game.nightFactor = 1;
  else game.nightFactor = 1 - (t - 0.95) / 0.05;
  game.nightFactor = clamp(game.nightFactor, 0, 1);
}

function updateParticles(dt) {
  const wind = -14 - game.nightFactor * 26;
  if (game.particles.length < 90 && Math.random() < 0.5) {
    game.particles.push({
      x: game.camera.x + Math.random() * CONFIG.viewWidth,
      y: game.camera.y - 10 + Math.random() * 30,
      vx: wind + (Math.random() - 0.5) * 12,
      vy: 22 + Math.random() * 26,
      size: 1 + Math.random() * 2.2,
      life: 5 + Math.random() * 4,
      maxLife: 9,
      kind: game.nightFactor > 0.5 && Math.random() < 0.4 ? 'ember' : 'ash',
    });
  }
  for (const p of game.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0 && p.y < game.camera.y + CONFIG.viewHeight + 20);
}

function updateCamera() {
  const player = game.player;
  game.camera.x = clamp(player.x - CONFIG.viewWidth / 2, 0, game.world.width - CONFIG.viewWidth);
  game.camera.y = clamp(player.y - CONFIG.viewHeight / 2, 0, game.world.height - CONFIG.viewHeight);
}

function updateToasts(dt) {
  for (const toast of game.toasts) toast.life -= dt;
  game.toasts = game.toasts.filter((t) => t.life > 0);
}

function tick(now) {
  requestAnimationFrame(tick);
  const dt = clamp((now - game.lastTime) / 1000, 0, 0.05);
  game.lastTime = now;
  if (game.state === 'playing' && !game.frozen) {
    game.elapsed += dt;
    game.time += dt / CONFIG.daySeconds;
    if (game.time >= 1) {
      game.time -= 1;
      game.day += 1;
      game.nightSpawned = false;
      game.sounds.dayChime();
      game.toasts.push({ text: `Day ${game.day} dawns — the vale stirs`, x: game.player.x, y: game.player.y - 44, life: 2 });
    }
    updateNightFactor();
    if (game.nightFactor > 0.55 && !game.nightSpawned) {
      game.nightSpawned = true;
      spawnWolves(game, 3);
      game.toasts.push({ text: 'Night falls — wolves are hunting!', x: game.player.x, y: game.player.y - 44, life: 2.2 });
    }
    updatePlayer(game, dt);
    updateWolves(game, dt);
    regrowResources(game.world, dt);
    for (const fire of game.world.fires) fire.age += dt;
    updateParticles(dt);
    updateToasts(dt);
    updateCamera();
    if (game.state === 'over') game.sounds.stopCrackle();
  } else if (game.state === 'title') {
    game.elapsed += dt;
    updateNightFactor();
    updateParticles(dt);
    updateCamera();
  } else if (game.state === 'over') {
    updateToasts(dt);
  }
  render(game);
  void dayClock;
}

if (shot) {
  applyShot(game, shot);
  updateNightFactor();
  updateCamera();
  game.lastTime = performance.now();
  render(game);
} else {
  game.lastTime = performance.now();
  requestAnimationFrame(tick);
}

// Keep rendering frozen staged scenes so the screenshot is a live frame.
if (shot && shot !== 'start') {
  game.lastTime = performance.now();
  requestAnimationFrame(function frozenTick(now) {
    requestAnimationFrame(frozenTick);
    const dt = clamp((now - game.lastTime) / 1000, 0, 0.05);
    game.lastTime = now;
    game.elapsed += dt;
    updateParticles(dt);
    updateToasts(dt);
    render(game);
  });
}
