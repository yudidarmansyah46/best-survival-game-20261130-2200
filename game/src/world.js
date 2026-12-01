// The Ashen Vale: one seeded world of pines, rocks, berry bushes,
// fibre shrubs and a still pond. Resources are harvested and regrow;
// the ground itself is painted once to an offscreen canvas.
import { CONFIG } from './config.js';
import { mulberry32, pickInRange, pickInt, clamp, distance, hashNoise } from './random.js';

export function makeWorld(seed) {
  const rng = mulberry32(seed);
  const world = {
    seed,
    width: CONFIG.worldWidth,
    height: CONFIG.worldHeight,
    pond: { x: 1980, y: 420, rx: 250, ry: 150 },
    trees: [],
    rocks: [],
    bushes: [],
    shrubs: [],
    flowers: [],
    fires: [],
    ground: null,
  };

  function clearOfPond(x, y, margin) {
    const dx = (x - world.pond.x) / (world.pond.rx + margin);
    const dy = (y - world.pond.y) / (world.pond.ry + margin);
    return dx * dx + dy * dy > 1;
  }
  function clearOfSpawn(x, y) {
    return distance(x, y, world.width / 2, world.height / 2) > 190;
  }

  function scatter(count, minX, maxX, minY, maxY, place) {
    let made = 0;
    let tries = 0;
    while (made < count && tries < count * 12) {
      tries += 1;
      const x = pickInRange(rng, minX, maxX);
      const y = pickInRange(rng, minY, maxY);
      if (!clearOfPond(x, y, 60) || !clearOfSpawn(x, y)) continue;
      place(x, y, rng);
      made += 1;
    }
  }

  scatter(64, 90, world.width - 90, 90, world.height - 90, (x, y) => {
    world.trees.push({ x, y, kind: 'pine', hp: 3, regrow: 0, size: pickInRange(rng, 0.85, 1.25) });
  });
  scatter(30, 90, world.width - 90, 90, world.height - 90, (x, y) => {
    world.rocks.push({ x, y, kind: 'rock', hp: 3, regrow: 0, size: pickInRange(rng, 0.8, 1.3) });
  });
  scatter(26, 90, world.width - 90, 90, world.height - 90, (x, y) => {
    world.bushes.push({ x, y, kind: 'bush', hp: 3, regrow: 0, size: pickInRange(rng, 0.9, 1.2) });
  });
  scatter(30, 90, world.width - 90, 90, world.height - 90, (x, y) => {
    world.shrubs.push({ x, y, kind: 'shrub', hp: 2, regrow: 0, size: pickInRange(rng, 0.85, 1.2) });
  });
  scatter(90, 60, world.width - 60, 60, world.height - 60, (x, y) => {
    world.flowers.push({ x, y, petal: pickInt(rng, 0, 2), sway: pickInRange(rng, 0, 6.28) });
  });

  world.ground = paintGround(world, seed);
  return world;
}

function paintGround(world, seed) {
  const canvas = document.createElement('canvas');
  canvas.width = world.width;
  canvas.height = world.height;
  const g = canvas.getContext('2d');

  g.fillStyle = '#5d7a3f';
  g.fillRect(0, 0, world.width, world.height);

  // Mottled meadow: darker and lighter grass patches from hashed noise.
  for (let ty = 0; ty < world.height; ty += 46) {
    for (let tx = 0; tx < world.width; tx += 46) {
      const n = hashNoise(tx / 46, ty / 46, seed);
      if (n < 0.22) {
        g.fillStyle = 'rgba(46, 84, 32, 0.22)';
        g.fillRect(tx, ty, 46, 46);
      } else if (n > 0.82) {
        g.fillStyle = 'rgba(146, 168, 84, 0.18)';
        g.fillRect(tx, ty, 46, 46);
      }
    }
  }

  // A worn dirt path from the spawn clearing to the pond.
  g.strokeStyle = 'rgba(150, 122, 78, 0.55)';
  g.lineWidth = 42;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(world.width / 2, world.height / 2);
  g.quadraticCurveTo(1650, 950, world.pond.x - 180, world.pond.y + 120);
  g.stroke();
  g.strokeStyle = 'rgba(120, 96, 58, 0.35)';
  g.lineWidth = 30;
  g.beginPath();
  g.moveTo(world.width / 2, world.height / 2);
  g.quadraticCurveTo(1650, 950, world.pond.x - 180, world.pond.y + 120);
  g.stroke();

  // The pond: deep blue-green water with a pale rim.
  g.fillStyle = '#7fb3a8';
  g.beginPath();
  g.ellipse(world.pond.x, world.pond.y, world.pond.rx + 14, world.pond.ry + 12, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#3f7d8c';
  g.beginPath();
  g.ellipse(world.pond.x, world.pond.y, world.pond.rx, world.pond.ry, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.16)';
  g.beginPath();
  g.ellipse(world.pond.x - 60, world.pond.y - 40, 110, 34, -0.3, 0, Math.PI * 2);
  g.fill();

  // Scattered grass blades and pebbles for texture.
  const rng = mulberry32(seed + 77);
  for (let i = 0; i < 2600; i += 1) {
    const x = rng() * world.width;
    const y = rng() * world.height;
    if (rng() < 0.5) {
      g.strokeStyle = 'rgba(30, 60, 20, 0.35)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 3, y - 7);
      g.stroke();
    } else {
      g.fillStyle = 'rgba(90, 90, 70, 0.30)';
      g.beginPath();
      g.arc(x, y, 2.2, 0, Math.PI * 2);
      g.fill();
    }
  }

  return canvas;
}

export function nearestResource(world, x, y, maxDistance) {
  let best = null;
  let bestDistance = maxDistance;
  const lists = [world.trees, world.rocks, world.bushes, world.shrubs];
  for (const list of lists) {
    for (const node of list) {
      if (node.hp <= 0) continue;
      const d = distance(x, y, node.x, node.y);
      if (d < bestDistance) {
        bestDistance = d;
        best = node;
      }
    }
  }
  return best;
}

export function regrowResources(world, dt) {
  for (const list of [world.trees, world.rocks, world.bushes, world.shrubs]) {
    for (const node of list) {
      if (node.hp <= 0) {
        node.regrow -= dt;
        if (node.regrow <= 0) node.hp = node.kind === 'shrub' ? 2 : 3;
      }
    }
  }
}

export function clampToWorld(world, x, y, radius) {
  return {
    x: clamp(x, radius + 20, world.width - radius - 20),
    y: clamp(y, radius + 20, world.height - radius - 20),
  };
}
