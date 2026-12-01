// Deterministic screenshot scenes: ?shot=start|day|night|end&seed=N
// stages the game into a readable moment and freezes time so the
// screenshot is stable. Real play never uses these paths.
import { CONFIG } from './config.js';
import { stageWolves } from './creatures.js';

export function applyShot(game, name) {
  const player = game.player;
  if (name === 'start') {
    game.state = 'title';
    game.time = 0.06;
    return;
  }
  game.state = 'playing';
  game.frozen = true;
  if (name === 'day') {
    game.time = 0.22;
    game.day = 1;
    // Stand Wren beside the nearest pine, mid-chop, so the gather
    // progress ring reads in the shot.
    let nearest = null;
    let nearestD = Infinity;
    for (const tree of game.world.trees) {
      if (tree.hp <= 0) continue;
      const d = Math.hypot(tree.x - game.player.x, tree.y - game.player.y);
      if (d < nearestD) {
        nearestD = d;
        nearest = tree;
      }
    }
    if (nearest) {
      player.x = nearest.x - 52;
      player.y = nearest.y + 30;
      player.gatherTarget = nearest;
      player.gatherProgress = 0.6;
    }
    player.inv = { wood: 4, stone: 3, berry: 6, fiber: 3, meat: 0, stew: 0 };
    player.spear = true;
    player.hunger = 82;
    player.hp = 96;
    game.score = 120;
  } else if (name === 'night') {
    game.time = 0.78;
    game.day = 1;
    player.x = game.world.width / 2 + 40;
    player.y = game.world.height / 2 + 30;
    player.inv = { wood: 2, stone: 1, berry: 4, fiber: 1, meat: 2, stew: 1 };
    player.torch = true;
    player.spear = true;
    player.hunger = 64;
    player.hp = 78;
    game.score = 260;
    game.world.fires.push({ x: player.x + 70, y: player.y + 40, lit: true, age: 0 });
    stageWolves(game);
  } else if (name === 'end') {
    game.time = 0.8;
    game.day = 4;
    player.hp = 0;
    player.hunger = 12;
    player.inv = { wood: 1, stone: 0, berry: 0, fiber: 0, meat: 1, stew: 0 };
    player.torch = true;
    player.spear = true;
    game.score = 480;
    game.kills = 3;
    game.world.fires.push({ x: player.x + 70, y: player.y + 40, lit: true, age: 0 });
    stageWolves(game);
    game.state = 'over';
  }
  void CONFIG;
}
