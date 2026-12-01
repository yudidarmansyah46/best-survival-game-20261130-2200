// Wren, the lantern-keeper: movement, hunger and health, gathering,
// eating and crafting. The player never fights with numbers the HUD
// cannot show: every cost and yield is one of the recipes in config.
import { CONFIG } from './config.js';
import { clamp, distance } from './random.js';
import { nearestResource, clampToWorld } from './world.js';

export function makePlayer(world) {
  return {
    x: world.width / 2,
    y: world.height / 2,
    facing: 1,
    moving: false,
    hp: CONFIG.maxHealth,
    hunger: CONFIG.maxHunger,
    inv: { wood: 0, stone: 0, berry: 0, fiber: 0, meat: 0, stew: 0 },
    spear: false,
    torch: false,
    swing: 0,
    swingCooldown: 0,
    gatherTarget: null,
    gatherProgress: 0,
    hurtFlash: 0,
    steps: 0,
  };
}

export function updatePlayer(game, dt) {
  const player = game.player;
  const keys = game.keys;
  let dx = 0;
  let dy = 0;
  if (keys['arrowleft'] || keys['a']) dx -= 1;
  if (keys['arrowright'] || keys['d']) dx += 1;
  if (keys['arrowup'] || keys['w']) dy -= 1;
  if (keys['arrowdown'] || keys['s']) dy += 1;
  if (dx !== 0 || dy !== 0) {
    const len = Math.sqrt(dx * dx + dy * dy);
    dx /= len;
    dy /= len;
    player.moving = true;
    player.facing = dx !== 0 ? Math.sign(dx) : player.facing;
    player.steps += dt * 9;
  } else {
    player.moving = false;
  }

  const speed = CONFIG.playerSpeed;
  const next = clampToWorld(game.world, player.x + dx * speed * dt, player.y + dy * speed * dt, CONFIG.playerRadius);
  // Trees and rocks are solid; bushes and shrubs are walked through.
  if (!hitsSolid(game.world, next.x, player.y)) player.x = next.x;
  if (!hitsSolid(game.world, player.x, next.y)) player.y = next.y;

  // Hunger drains; starving drains health.
  player.hunger = clamp(player.hunger - CONFIG.hungerPerSecond * dt, 0, CONFIG.maxHunger);
  if (player.hunger <= 0) {
    player.hp = clamp(player.hp - CONFIG.starveDamagePerSecond * dt, 0, CONFIG.maxHealth);
  }
  if (player.hurtFlash > 0) player.hurtFlash -= dt;
  if (player.swingCooldown > 0) player.swingCooldown -= dt;
  if (player.swing > 0) player.swing -= dt * 3.2;

  updateGathering(game, dt);
}

function hitsSolid(world, x, y) {
  for (const tree of world.trees) {
    if (tree.hp > 0 && distance(x, y, tree.x, tree.y) < 26 * tree.size) return true;
  }
  for (const rock of world.rocks) {
    if (rock.hp > 0 && distance(x, y, rock.x, rock.y) < 26 * rock.size) return true;
  }
  return false;
}

function updateGathering(game, dt) {
  const player = game.player;
  const target = player.gatherTarget;
  if (!target || target.hp <= 0) {
    player.gatherTarget = null;
    player.gatherProgress = 0;
    return;
  }
  if (distance(player.x, player.y, target.x, target.y) > CONFIG.gatherRange + 26) {
    player.gatherTarget = null;
    player.gatherProgress = 0;
    return;
  }
  player.gatherProgress += dt / CONFIG.gatherSeconds;
  if (player.gatherProgress >= 1) {
    finishGather(game, target);
    player.gatherTarget = null;
    player.gatherProgress = 0;
  }
}

export function startGather(game, node) {
  const player = game.player;
  if (!node || node.hp <= 0) return false;
  if (distance(player.x, player.y, node.x, node.y) > CONFIG.gatherRange + 26) return false;
  player.gatherTarget = node;
  player.gatherProgress = 0;
  return true;
}

export function clickGatherOrAttack(game) {
  const player = game.player;
  const mouse = game.mouse;
  const worldX = mouse.x + game.camera.x;
  const worldY = mouse.y + game.camera.y;
  const node = nearestResource(game.world, worldX, worldY, 60);
  if (node && distance(player.x, player.y, node.x, node.y) <= CONFIG.gatherRange + 26) {
    if (startGather(game, node)) {
      game.sounds.chop();
      return 'gather';
    }
  }
  swingWeapon(game, worldX, worldY);
  return 'swing';
}

function finishGather(game, node) {
  const player = game.player;
  const yields = {
    pine: () => { player.inv.wood += CONFIG.treeWood; return `+${CONFIG.treeWood} wood`; },
    rock: () => { player.inv.stone += CONFIG.rockStone; return `+${CONFIG.rockStone} stone`; },
    bush: () => { player.inv.berry += CONFIG.bushBerries; return `+${CONFIG.bushBerries} berries`; },
    shrub: () => { player.inv.fiber += CONFIG.shrubFiber; return `+${CONFIG.shrubFiber} fibre`; },
  };
  const text = yields[node.kind]();
  node.hp -= 1;
  if (node.hp <= 0) node.regrow = CONFIG.regrowSeconds;
  game.toasts.push({ text, x: node.x, y: node.y - 30, life: 1.4 });
  game.sounds.pickup();
  game.score += 5;
}

export function swingWeapon(game, worldX, worldY) {
  const player = game.player;
  if (player.swingCooldown > 0) return;
  player.swing = 1;
  player.swingCooldown = 0.45;
  const angle = Math.atan2(worldY - player.y, worldX - player.x);
  player.facing = Math.cos(angle) >= 0 ? 1 : -1;
  game.sounds.swing();
  const damage = player.spear ? CONFIG.spearDamage : CONFIG.shoveDamage;
  for (const wolf of game.wolves) {
    if (wolf.hp <= 0) continue;
    const d = distance(player.x, player.y, wolf.x, wolf.y);
    if (d > CONFIG.attackRange + 22) continue;
    const wolfAngle = Math.atan2(wolf.y - player.y, wolf.x - player.x);
    let diff = Math.abs(wolfAngle - angle);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff < CONFIG.attackArc) {
      hurtWolf(game, wolf, damage, wolfAngle);
    }
  }
}

export function hurtWolf(game, wolf, damage, fromAngle) {
  wolf.hp -= damage;
  wolf.x += Math.cos(fromAngle) * 26;
  wolf.y += Math.sin(fromAngle) * 26;
  wolf.flash = 0.18;
  game.sounds.hit();
  game.toasts.push({ text: `-${damage}`, x: wolf.x, y: wolf.y - 26, life: 0.8 });
  if (wolf.hp <= 0) {
    game.player.inv.meat += 2;
    game.toasts.push({ text: '+2 meat — cook it or eat it raw (X)', x: wolf.x, y: wolf.y - 48, life: 2 });
    game.score += 40;
    game.kills += 1;
    game.sounds.wolfDown();
  }
}

export function hurtPlayer(game, damage) {
  const player = game.player;
  player.hp = clamp(player.hp - damage, 0, CONFIG.maxHealth);
  player.hurtFlash = 0.25;
  game.sounds.hurt();
  if (player.hp <= 0) game.state = 'over';
}

export function eatFood(game, kind) {
  const player = game.player;
  if (kind === 'berry' && player.inv.berry > 0) {
    player.inv.berry -= 1;
    player.hunger = clamp(player.hunger + CONFIG.berryHunger, 0, CONFIG.maxHunger);
    player.hp = clamp(player.hp + CONFIG.berryHealth, 0, CONFIG.maxHealth);
    game.sounds.eat();
    game.toasts.push({ text: 'Ate a berry  +26 food', x: player.x, y: player.y - 40, life: 1.2 });
    return true;
  }
  if (kind === 'meat' && player.inv.meat > 0) {
    player.inv.meat -= 1;
    player.hunger = clamp(player.hunger + CONFIG.meatHunger, 0, CONFIG.maxHunger);
    game.sounds.eat();
    game.toasts.push({ text: 'Ate raw meat  +22 food', x: player.x, y: player.y - 40, life: 1.2 });
    return true;
  }
  if (kind === 'stew' && player.inv.stew > 0) {
    player.inv.stew -= 1;
    player.hunger = clamp(player.hunger + CONFIG.stewHunger, 0, CONFIG.maxHunger);
    player.hp = clamp(player.hp + CONFIG.stewHealth, 0, CONFIG.maxHealth);
    game.sounds.eat();
    game.toasts.push({ text: 'Berry stew  +58 food  +12 health', x: player.x, y: player.y - 40, life: 1.4 });
    return true;
  }
  return false;
}

export function nearCampfire(game) {
  for (const fire of game.world.fires) {
    if (distance(game.player.x, game.player.y, fire.x, fire.y) < CONFIG.campfireRadius + 60) return fire;
  }
  return null;
}

export function canAfford(player, cost) {
  for (const [item, amount] of Object.entries(cost)) {
    if (item === 'label') continue;
    if ((player.inv[item] ?? 0) < amount) return false;
  }
  return true;
}

export function payCost(player, cost) {
  for (const [item, amount] of Object.entries(cost)) {
    if (item === 'label') continue;
    player.inv[item] -= amount;
  }
}

export function craft(game, recipeName) {
  const player = game.player;
  const recipe = CONFIG.recipes[recipeName];
  if (!recipe) return false;
  if (recipeName === 'torch' && player.torch) return false;
  if (recipeName === 'spear' && player.spear) return false;
  if (recipeName === 'stew' && !nearCampfire(game)) {
    game.toasts.push({ text: 'Stew needs a campfire nearby', x: player.x, y: player.y - 40, life: 1.6 });
    return false;
  }
  if (!canAfford(player, recipe)) {
    game.toasts.push({ text: `Need ${costText(recipe)}`, x: player.x, y: player.y - 40, life: 1.6 });
    return false;
  }
  payCost(player, recipe);
  if (recipeName === 'torch') player.torch = true;
  if (recipeName === 'spear') player.spear = true;
  if (recipeName === 'campfire') {
    game.world.fires.push({ x: player.x + 44 * player.facing, y: player.y + 26, lit: true, age: 0 });
    game.toasts.push({ text: 'Campfire built — safe light at last', x: player.x, y: player.y - 40, life: 2 });
  }
  if (recipeName === 'stew') {
    player.inv.stew += 1;
    game.toasts.push({ text: '+1 berry stew — eat it with C', x: player.x, y: player.y - 40, life: 1.6 });
  }
  if (recipeName === 'torch') game.toasts.push({ text: 'Torch lit — the dark pulls back', x: player.x, y: player.y - 40, life: 1.6 });
  if (recipeName === 'spear') game.toasts.push({ text: 'Spear ready — Space or click to strike', x: player.x, y: player.y - 40, life: 1.6 });
  game.sounds.craft();
  game.score += 15;
  return true;
}

export function costText(recipe) {
  return Object.entries(recipe)
    .filter(([item]) => item !== 'label')
    .map(([item, amount]) => `${amount} ${item}`)
    .join(' + ');
}
