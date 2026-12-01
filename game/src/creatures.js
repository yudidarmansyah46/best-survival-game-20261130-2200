// The threat: grey wolves of the Ashen Vale. They prowl at the edge
// of the light by day and hunt in earnest after dark, but a campfire's
// glow and a lit torch keep them at bay.
import { CONFIG } from './config.js';
import { mulberry32, pickInRange, distance, clamp } from './random.js';
import { hurtPlayer } from './player.js';

export function makeWolf(game, x, y) {
  return {
    x, y,
    hp: CONFIG.wolfHealth,
    biteCooldown: 0,
    flash: 0,
    phase: pickInRange(game.rng, 0, Math.PI * 2),
    growled: false,
  };
}

export function spawnWolves(game, count) {
  const rng = game.rng;
  for (let i = 0; i < count; i += 1) {
    const angle = rng() * Math.PI * 2;
    const radius = 520 + rng() * 260;
    const x = clamp(game.player.x + Math.cos(angle) * radius, 60, game.world.width - 60);
    const y = clamp(game.player.y + Math.sin(angle) * radius, 60, game.world.height - 60);
    game.wolves.push(makeWolf(game, x, y));
  }
}

export function updateWolves(game, dt) {
  const player = game.player;
  const night = game.nightFactor;
  const speed = CONFIG.wolfSpeedDay + (CONFIG.wolfSpeedNight - CONFIG.wolfSpeedDay) * night;
  for (const wolf of game.wolves) {
    if (wolf.hp <= 0) continue;
    if (wolf.flash > 0) wolf.flash -= dt;
    if (wolf.biteCooldown > 0) wolf.biteCooldown -= dt;
    wolf.phase += dt * 6;

    const d = distance(wolf.x, wolf.y, player.x, player.y);
    const fire = nearestFire(game, wolf.x, wolf.y);
    const torchRange = player.torch ? CONFIG.torchLight : 0;

    // A wolf will not step into campfire light, and keeps its distance
    // from a lit torch; otherwise it closes on the player.
    let tx = player.x;
    let ty = player.y;
    if (fire && distance(wolf.x, wolf.y, fire.x, fire.y) < CONFIG.campfireSafeRadius) {
      const away = Math.atan2(wolf.y - fire.y, wolf.x - fire.x);
      tx = wolf.x + Math.cos(away) * 120;
      ty = wolf.y + Math.sin(away) * 120;
    } else if (torchRange > 0 && d < torchRange) {
      const away = Math.atan2(wolf.y - player.y, wolf.x - player.x);
      tx = wolf.x + Math.cos(away) * 140;
      ty = wolf.y + Math.sin(away) * 140;
    }
    const dx = tx - wolf.x;
    const dy = ty - wolf.y;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const step = speed * dt * (0.85 + 0.3 * Math.sin(wolf.phase));
    wolf.x += (dx / len) * step;
    wolf.y += (dy / len) * step;

    if (!wolf.growled && d < 260) {
      wolf.growled = true;
      game.sounds.growl();
    }
    if (d < 42 && wolf.biteCooldown <= 0) {
      wolf.biteCooldown = CONFIG.wolfBiteCooldown;
      hurtPlayer(game, CONFIG.wolfBite);
      game.toasts.push({ text: `-${CONFIG.wolfBite} health — a wolf bites!`, x: player.x, y: player.y - 40, life: 1.2 });
    }
  }
  game.wolves = game.wolves.filter((w) => w.hp > 0);
}

function nearestFire(game, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const fire of game.world.fires) {
    const d = distance(x, y, fire.x, fire.y);
    if (d < bestD) {
      bestD = d;
      best = fire;
    }
  }
  return best;
}

export function wolfCountAtNight(game) {
  return CONFIG.wolfSpawnNight;
}

// Deterministic night spawns for the staged screenshots.
export function stageWolves(game) {
  const rng = mulberry32(game.world.seed + 5);
  game.wolves = [];
  for (let i = 0; i < 3; i += 1) {
    const angle = -0.6 + i * 0.9;
    game.wolves.push(makeWolf(game, game.player.x + Math.cos(angle) * (300 + i * 60), game.player.y + Math.sin(angle) * 220 - 60));
  }
  void rng;
}
