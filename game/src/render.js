// Every pixel of Emberfall is drawn here: the vale, its pine trees and
// pond, Wren with her lantern, the wolves, the campfire, the drifting
// ash, the day-night light, and the HUD that carries health, hunger,
// inventory and the crafting keys.
import { CONFIG } from './config.js';
import { clamp, distance } from './random.js';
import { costText, nearCampfire } from './player.js';

const VIEW_W = CONFIG.viewWidth;
const VIEW_H = CONFIG.viewHeight;

export function render(game) {
  const ctx = game.ctx;
  const cam = game.camera;
  ctx.save();
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);

  // Sky tint over the whole scene by time of day.
  const dayTint = skyTint(game);
  ctx.fillStyle = dayTint;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.drawImage(game.world.ground, -cam.x, -cam.y);
  drawFlowers(game, ctx);
  drawResources(game, ctx);
  drawFires(game, ctx);
  drawWolves(game, ctx);
  drawPlayer(game, ctx);
  drawParticles(game, ctx);
  drawNight(game, ctx);
  drawToasts(game, ctx);
  if (game.state === 'playing' || game.state === 'paused') drawHud(game, ctx);
  if (game.state === 'title') drawTitle(game, ctx);
  if (game.state === 'paused') drawPaused(game, ctx);
  if (game.state === 'over') drawGameOver(game, ctx);
  ctx.restore();
}

function skyTint(game) {
  const t = game.time;
  if (t < 0.45) return 'rgba(255, 214, 130, 0.10)';
  if (t < 0.58) return 'rgba(255, 140, 70, 0.20)';
  if (t < 0.95) return 'rgba(10, 14, 44, 0.30)';
  return 'rgba(255, 190, 120, 0.14)';
}

function onScreen(game, x, y, margin) {
  const cam = game.camera;
  return x > cam.x - margin && x < cam.x + VIEW_W + margin && y > cam.y - margin && y < cam.y + VIEW_H + margin;
}

function drawFlowers(game, ctx) {
  const cam = game.camera;
  ctx.save();
  for (const f of game.world.flowers) {
    if (!onScreen(game, f.x, f.y, 20)) continue;
    const sx = f.x - cam.x;
    const sy = f.y - cam.y;
    const sway = Math.sin(game.elapsed * 1.4 + f.sway) * 2;
    ctx.strokeStyle = '#2f5d23';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + sway, sy - 9);
    ctx.stroke();
    ctx.fillStyle = ['#e86a7a', '#f2d06b', '#c9a7e8'][f.petal];
    ctx.beginPath();
    ctx.arc(sx + sway, sy - 11, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawResources(game, ctx) {
  const cam = game.camera;
  for (const tree of game.world.trees) {
    if (!onScreen(game, tree.x, tree.y, 90)) continue;
    const sx = tree.x - cam.x;
    const sy = tree.y - cam.y;
    const s = tree.size;
    if (tree.hp <= 0) {
      ctx.fillStyle = '#6b4f2a';
      ctx.beginPath();
      ctx.arc(sx, sy, 9 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8fae5a';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('regrowing…', sx, sy - 16);
      continue;
    }
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 8, 20 * s, 7 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5a3d22';
    ctx.fillRect(sx - 4 * s, sy - 6, 8 * s, 16);
    ctx.fillStyle = '#2e5d2a';
    triangle(ctx, sx, sy - 52 * s, 26 * s, 34 * s);
    ctx.fillStyle = '#3a7034';
    triangle(ctx, sx, sy - 34 * s, 32 * s, 34 * s);
    ctx.fillStyle = '#47853f';
    triangle(ctx, sx, sy - 16 * s, 38 * s, 30 * s);
  }
  for (const rock of game.world.rocks) {
    if (!onScreen(game, rock.x, rock.y, 60)) continue;
    const sx = rock.x - cam.x;
    const sy = rock.y - cam.y;
    if (rock.hp <= 0) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 8, 20 * rock.size, 7 * rock.size, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8d8d84';
    polygon(ctx, sx, sy, rock.size, [[-18, 8], [-12, -12], [4, -18], [18, -4], [14, 10]]);
    ctx.fillStyle = '#a9a9a0';
    polygon(ctx, sx - 3, sy - 4, rock.size, [[-10, 4], [-6, -8], [6, -10], [10, 2]]);
    ctx.fillStyle = '#c9c9bd';
    ctx.beginPath();
    ctx.arc(sx - 2, sy - 4, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const bush of game.world.bushes) {
    if (!onScreen(game, bush.x, bush.y, 60)) continue;
    const sx = bush.x - cam.x;
    const sy = bush.y - cam.y;
    if (bush.hp <= 0) {
      ctx.fillStyle = '#4a6b2f';
      ctx.beginPath();
      ctx.arc(sx, sy, 12, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.fillStyle = '#2f6b2a';
    ctx.beginPath();
    ctx.arc(sx - 8, sy, 14, 0, Math.PI * 2);
    ctx.arc(sx + 8, sy - 2, 14, 0, Math.PI * 2);
    ctx.arc(sx, sy - 10, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e84a5a';
    for (const [ox, oy] of [[-10, -4], [2, -12], [10, 2], [-2, 4]]) {
      ctx.beginPath();
      ctx.arc(sx + ox, sy + oy, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (const shrub of game.world.shrubs) {
    if (!onScreen(game, shrub.x, shrub.y, 40)) continue;
    const sx = shrub.x - cam.x;
    const sy = shrub.y - cam.y;
    if (shrub.hp <= 0) continue;
    ctx.strokeStyle = '#c9b458';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(sx + i * 5, sy + 4);
      ctx.quadraticCurveTo(sx + i * 7, sy - 10, sx + i * 9, sy - 14);
      ctx.stroke();
    }
  }
}

function triangle(ctx, cx, topY, halfW, height) {
  ctx.beginPath();
  ctx.moveTo(cx, topY);
  ctx.lineTo(cx - halfW, topY + height);
  ctx.lineTo(cx + halfW, topY + height);
  ctx.closePath();
  ctx.fill();
}

function polygon(ctx, cx, cy, s, points) {
  ctx.beginPath();
  points.forEach(([px, py], i) => {
    const x = cx + px * s;
    const y = cy + py * s;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fill();
}

function drawFires(game, ctx) {
  const cam = game.camera;
  for (const fire of game.world.fires) {
    const sx = fire.x - cam.x;
    const sy = fire.y - cam.y;
    const flicker = Math.sin(game.elapsed * 9 + fire.x) * 3;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 10, 34, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7a6a55';
    ctx.lineWidth = 4;
    for (const a of [-0.5, 0.5]) {
      ctx.beginPath();
      ctx.moveTo(sx - 18, sy + 8);
      ctx.lineTo(sx + 18 * Math.cos(a), sy + 8 + 18 * Math.sin(a));
      ctx.stroke();
    }
    const stones = 7;
    for (let i = 0; i < stones; i += 1) {
      const a = (i / stones) * Math.PI * 2;
      ctx.fillStyle = '#8d8d84';
      ctx.beginPath();
      ctx.arc(sx + Math.cos(a) * 26, sy + Math.sin(a) * 12 + 4, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ff9a2a';
    flame(ctx, sx, sy - 6, 16 + flicker, 30 + flicker * 2);
    ctx.fillStyle = '#ffd23f';
    flame(ctx, sx, sy - 2, 9 + flicker * 0.5, 18 + flicker);
    ctx.fillStyle = '#fff3b0';
    flame(ctx, sx, sy + 2, 4.5, 9);
  }
}

function flame(ctx, x, y, w, h) {
  ctx.beginPath();
  ctx.moveTo(x - w, y);
  ctx.quadraticCurveTo(x - w * 0.7, y - h * 0.7, x, y - h);
  ctx.quadraticCurveTo(x + w * 0.7, y - h * 0.7, x + w, y);
  ctx.quadraticCurveTo(x, y + 4, x - w, y);
  ctx.fill();
}

function drawWolves(game, ctx) {
  const cam = game.camera;
  for (const wolf of game.wolves) {
    const sx = wolf.x - cam.x;
    const sy = wolf.y - cam.y;
    const facing = wolf.x < game.player.x ? 1 : -1;
    const bob = Math.sin(wolf.phase) * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 12, 24, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = wolf.flash > 0 ? '#d8d8d8' : '#6f7076';
    ctx.beginPath();
    ctx.ellipse(sx, sy + bob, 26, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx + 20 * facing, sy - 8 + bob, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(sx + 14 * facing, sy - 16 + bob);
    ctx.lineTo(sx + 18 * facing, sy - 26 + bob);
    ctx.lineTo(sx + 22 * facing, sy - 15 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4a4b52';
    ctx.beginPath();
    ctx.moveTo(sx + 28 * facing, sy - 6 + bob);
    ctx.lineTo(sx + 38 * facing, sy - 2 + bob);
    ctx.lineTo(sx + 28 * facing, sy + 2 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#6f7076';
    ctx.lineWidth = 5;
    for (const [lx, ly] of [[-16, 10], [-6, 12], [8, 12], [18, 10]]) {
      ctx.beginPath();
      ctx.moveTo(sx + lx, sy + 4 + bob);
      ctx.lineTo(sx + lx + Math.sin(wolf.phase + lx) * 3, sy + 14);
      ctx.stroke();
    }
    ctx.fillStyle = game.nightFactor > 0.4 ? '#ffd23f' : '#2b1c10';
    ctx.beginPath();
    ctx.arc(sx + 22 * facing, sy - 10 + bob, 2.4, 0, Math.PI * 2);
    ctx.fill();
    if (wolf.hp < CONFIG.wolfHealth) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(sx - 18, sy - 34, 36, 5);
      ctx.fillStyle = '#e84a5a';
      ctx.fillRect(sx - 18, sy - 34, 36 * (wolf.hp / CONFIG.wolfHealth), 5);
    }
  }
}

function drawPlayer(game, ctx) {
  const player = game.player;
  const cam = game.camera;
  const sx = player.x - cam.x;
  const sy = player.y - cam.y;
  const bob = player.moving ? Math.sin(player.steps) * 2 : Math.sin(game.elapsed * 2) * 1;
  const flash = player.hurtFlash > 0;

  // Gather progress ring above the target.
  if (player.gatherTarget && player.gatherProgress > 0) {
    const tx = player.gatherTarget.x - cam.x;
    const ty = player.gatherTarget.y - cam.y - 52;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(tx - 26, ty, 52, 7);
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(tx - 26, ty, 52 * player.gatherProgress, 7);
  }

  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 14, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Spear swing arc.
  if (player.swing > 0) {
    ctx.strokeStyle = 'rgba(255, 240, 180, 0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sx, sy, 52, -0.9 + (1 - player.swing) * 2.2, 0.4 + (1 - player.swing) * 2.2);
    ctx.stroke();
  }

  // Cloak, hood, face, lantern.
  ctx.fillStyle = flash ? '#e8e8e8' : '#7a4a2b';
  ctx.beginPath();
  ctx.moveTo(sx - 13, sy + 14);
  ctx.quadraticCurveTo(sx - 15, sy - 8, sx, sy - 14);
  ctx.quadraticCurveTo(sx + 15, sy - 8, sx + 13, sy + 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = flash ? '#f2f2f2' : '#5d3620';
  ctx.beginPath();
  ctx.arc(sx, sy - 16, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(sx + 3 * player.facing, sy - 15, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b1c10';
  ctx.beginPath();
  ctx.arc(sx + 5 * player.facing, sy - 16, 1.6, 0, Math.PI * 2);
  ctx.fill();

  // Lantern in the leading hand, warm glow at night.
  const lx = sx + 16 * player.facing;
  const ly = sy - 2 + bob;
  ctx.strokeStyle = '#3a2a18';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sx + 8 * player.facing, sy - 4);
  ctx.lineTo(lx, ly - 6);
  ctx.stroke();
  ctx.fillStyle = '#2b1c10';
  ctx.fillRect(lx - 4, ly - 8, 8, 12);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(lx - 2.5, ly - 5, 5, 7);

  if (player.spear) {
    ctx.strokeStyle = '#8a6a3f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx - 14 * player.facing, sy + 10);
    ctx.lineTo(sx + 16 * player.facing, sy - 26);
    ctx.stroke();
    ctx.fillStyle = '#c9c9bd';
    ctx.beginPath();
    ctx.moveTo(sx + 16 * player.facing, sy - 26);
    ctx.lineTo(sx + 22 * player.facing, sy - 18);
    ctx.lineTo(sx + 14 * player.facing, sy - 18);
    ctx.closePath();
    ctx.fill();
  }
  if (player.torch) {
    ctx.fillStyle = '#ff9a2a';
    flame(ctx, sx - 18 * player.facing, sy - 20, 5, 11);
  }
}

function drawParticles(game, ctx) {
  const cam = game.camera;
  ctx.save();
  for (const p of game.particles) {
    const sx = p.x - cam.x;
    const sy = p.y - cam.y;
    if (sx < -10 || sx > VIEW_W + 10 || sy < -10 || sy > VIEW_H + 10) continue;
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1) * 0.8;
    ctx.fillStyle = p.kind === 'ember' ? '#ffb347' : '#cfc8b8';
    ctx.beginPath();
    ctx.arc(sx, sy, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawNight(game, ctx) {
  const night = game.nightFactor;
  if (night <= 0.02) return;
  const overlay = game.nightCanvas;
  const octx = overlay.getContext('2d');
  octx.clearRect(0, 0, VIEW_W, VIEW_H);
  octx.fillStyle = `rgba(8, 10, 34, ${0.62 * night})`;
  octx.fillRect(0, 0, VIEW_W, VIEW_H);
  octx.globalCompositeOperation = 'destination-out';
  cutLight(octx, game, game.player.x, game.player.y, lightRadius(game));
  for (const fire of game.world.fires) {
    cutLight(octx, game, fire.x, fire.y, CONFIG.campfireRadius + Math.sin(game.elapsed * 7) * 8);
  }
  octx.globalCompositeOperation = 'source-over';
  ctx.drawImage(overlay, 0, 0);
}

function cutLight(octx, game, wx, wy, radius) {
  const sx = wx - game.camera.x;
  const sy = wy - game.camera.y;
  const gradient = octx.createRadialGradient(sx, sy, radius * 0.25, sx, sy, radius);
  gradient.addColorStop(0, 'rgba(0,0,0,1)');
  gradient.addColorStop(0.7, 'rgba(0,0,0,0.85)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  octx.fillStyle = gradient;
  octx.beginPath();
  octx.arc(sx, sy, radius, 0, Math.PI * 2);
  octx.fill();
}

function lightRadius(game) {
  if (game.player.torch) return CONFIG.torchLight;
  return CONFIG.lanternLight;
}

function drawToasts(game, ctx) {
  ctx.save();
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  for (const toast of game.toasts) {
    const sx = toast.x - game.camera.x;
    const sy = toast.y - game.camera.y - (1.4 - toast.life) * 24;
    ctx.globalAlpha = clamp(toast.life, 0, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    const w = ctx.measureText(toast.text).width + 16;
    ctx.fillRect(sx - w / 2, sy - 16, w, 22);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(toast.text, sx, sy);
  }
  ctx.restore();
}

function drawHud(game, ctx) {
  const player = game.player;
  ctx.save();
  // Top-left panel: health, hunger, day and clock.
  panel(ctx, 14, 12, 300, 92, 'rgba(12, 18, 10, 0.62)');
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('WREN  ·  THE LANTERN-KEEPER', 26, 32);
  bar(ctx, 26, 42, 168, 13, player.hp / CONFIG.maxHealth, '#3fae5a', '#20241f');
  ctx.fillStyle = '#ffffff';
  ctx.font = '11px sans-serif';
  ctx.fillText(`Health ${Math.ceil(player.hp)}`, 200, 53);
  bar(ctx, 26, 62, 168, 13, player.hunger / CONFIG.maxHunger, '#e8912d', '#20241f');
  ctx.fillText(`Hunger ${Math.ceil(player.hunger)}`, 200, 73);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 13px sans-serif';
  const clock = dayClock(game);
  ctx.fillText(`Day ${game.day}  ·  ${clock.label}`, 26, 94);

  // Day arc: sun and moon travel across a small dial.
  ctx.strokeStyle = '#ffe9a8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(286, 66, 20, Math.PI, 0);
  ctx.stroke();
  const dialAngle = Math.PI + game.time * Math.PI;
  const dx = 286 + Math.cos(dialAngle) * 20;
  const dy = 66 - Math.sin(dialAngle) * 20;
  ctx.fillStyle = game.nightFactor > 0.5 ? '#dfe6ff' : '#ffd23f';
  ctx.beginPath();
  ctx.arc(dx, dy, 6, 0, Math.PI * 2);
  ctx.fill();

  // Objective line, top centre.
  const objective = game.day === 1 && !game.world.fires.length
    ? 'Gather wood + stone — build a campfire (3) before nightfall'
    : game.world.fires.length ? 'Fed the fire. Survive the night — wolves hunt after dark' : 'Survive — eat (Q), craft (1–4), keep the fire lit';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  const ow = ctx.measureText(objective).width + 24;
  panel(ctx, (VIEW_W - ow) / 2, 12, ow, 28, 'rgba(12, 18, 10, 0.62)');
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(objective, VIEW_W / 2, 31);

  // Score, top right.
  ctx.textAlign = 'right';
  ctx.font = 'bold 14px sans-serif';
  panel(ctx, VIEW_W - 190, 12, 176, 52, 'rgba(12, 18, 10, 0.62)');
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(`Score ${game.score}`, VIEW_W - 26, 33);
  ctx.fillText(`Wolves driven off ${game.kills}`, VIEW_W - 26, 52);

  // Inventory bar, bottom centre: drawn icons, never emoji, so the
  // bar reads the same in every browser.
  const items = [
    ['#8a5a2b', 'rect', 'wood', player.inv.wood],
    ['#9a9a92', 'circle', 'stone', player.inv.stone],
    ['#e84a5a', 'berry', 'berry', player.inv.berry],
    ['#c9b458', 'lines', 'fiber', player.inv.fiber],
    ['#b06a4a', 'meat', 'meat', player.inv.meat],
    ['#e8912d', 'bowl', 'stew', player.inv.stew],
  ];
  const slotW = 74;
  const barW = items.length * slotW + 20;
  panel(ctx, (VIEW_W - barW) / 2, VIEW_H - 64, barW, 52, 'rgba(12, 18, 10, 0.66)');
  ctx.textAlign = 'center';
  items.forEach(([color, shape, name, count], i) => {
    const x = (VIEW_W - barW) / 2 + 10 + i * slotW + slotW / 2;
    drawInvIcon(ctx, x, VIEW_H - 44, color, shape);
    ctx.font = 'bold 12px sans-serif';
    ctx.fillStyle = count > 0 ? '#ffe9a8' : '#8a8a7a';
    ctx.fillText(`${name} ${count}`, x, VIEW_H - 18);
  });

  // Crafting keys, bottom left.
  ctx.textAlign = 'left';
  ctx.font = '12px sans-serif';
  panel(ctx, 14, VIEW_H - 118, 250, 100, 'rgba(12, 18, 10, 0.62)');
  ctx.fillStyle = '#ffe9a8';
  const fire = nearCampfire(game);
  const lines = [
    `1 Torch  ${costText(CONFIG.recipes.torch)}${player.torch ? '  ✓ lit' : ''}`,
    `2 Spear  ${costText(CONFIG.recipes.spear)}${player.spear ? '  ✓ ready' : ''}`,
    `3 Campfire  ${costText(CONFIG.recipes.campfire)}`,
    `4 Stew  ${costText(CONFIG.recipes.stew)}${fire ? '  ✓ at fire' : '  (needs fire)'}`,
  ];
  lines.forEach((line, i) => ctx.fillText(line, 26, VIEW_H - 96 + i * 20));
  ctx.restore();
}

function drawInvIcon(ctx, x, y, color, shape) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  if (shape === 'rect') {
    ctx.fillRect(x - 8, y - 6, 16, 12);
    ctx.strokeStyle = '#5a3d22';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - 8, y);
    ctx.lineTo(x + 8, y);
    ctx.stroke();
  } else if (shape === 'circle') {
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (shape === 'berry') {
    for (const [ox, oy] of [[-5, 2], [4, -3], [5, 4]]) {
      ctx.beginPath();
      ctx.arc(x + ox, y + oy, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (shape === 'lines') {
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + i * 5, y + 7);
      ctx.lineTo(x + i * 6, y - 7);
      ctx.stroke();
    }
  } else if (shape === 'meat') {
    ctx.beginPath();
    ctx.ellipse(x, y, 9, 6, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2e9d0';
    ctx.fillRect(x + 7, y - 8, 3, 8);
  } else if (shape === 'bowl') {
    ctx.beginPath();
    ctx.arc(x, y - 1, 8, 0, Math.PI);
    ctx.fill();
    ctx.fillRect(x - 8, y - 1, 16, 2);
  }
  ctx.restore();
}

function panel(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
}

function bar(ctx, x, y, w, h, frac, color, back) {
  ctx.fillStyle = back;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
}

export function dayClock(game) {
  const t = game.time;
  if (t < 0.08) return { label: 'Dawn' };
  if (t < 0.45) return { label: 'Day' };
  if (t < 0.58) return { label: 'Dusk' };
  if (t < 0.95) return { label: 'Night — wolves hunt' };
  return { label: 'Dawn' };
}

function drawTitle(game, ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 12, 8, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('EMBERFALL', VIEW_W / 2, 190);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('Survive the Ashen Vale', VIEW_W / 2, 232);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#ffffff';
  const lines = [
    'Wren the lantern-keeper wakes in a vale where night belongs to the wolves.',
    'Gather wood, stone, berries and fibre. Build a campfire before dark.',
    'Craft a torch and a spear. Eat, or hunger will finish what the wolves start.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 300 + i * 28));
  ctx.fillStyle = '#7a4a2b';
  ctx.beginPath();
  ctx.roundRect(490, 470, 300, 60, 10);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('BEGIN THE FIRST DAY', VIEW_W / 2, 507);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#c9c9b8';
  ctx.fillText('WASD move · E / click gather · 1–4 craft · Q eat berry · Space strike · P pause · M mute', VIEW_W / 2, 580);
  ctx.restore();
}

function drawPaused(game, ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 12, 8, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('PAUSED', VIEW_W / 2, 330);
  ctx.font = '16px sans-serif';
  ctx.fillText('Press P to keep surviving', VIEW_W / 2, 370);
  ctx.restore();
}

function drawGameOver(game, ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 6, 6, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e84a5a';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText('THE VALE CLAIMS WREN', VIEW_W / 2, 210);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '20px sans-serif';
  ctx.fillText(`She survived ${game.day - 1} day${game.day - 1 === 1 ? '' : 's'}  ·  Score ${game.score}  ·  Wolves driven off ${game.kills}`, VIEW_W / 2, 270);
  ctx.fillStyle = '#ffffff';
  ctx.font = '16px sans-serif';
  ctx.fillText('The lantern gutters out — but the vale remembers every fire she lit.', VIEW_W / 2, 310);
  ctx.fillStyle = '#7a4a2b';
  ctx.beginPath();
  ctx.roundRect(490, 470, 300, 60, 10);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('SURVIVE AGAIN  (R)', VIEW_W / 2, 507);
  ctx.restore();
}
