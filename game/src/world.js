// SPOREWOOD — the forest itself: seeded generation of spore-trees,
// boulders, ponds and mushroom patches, plus their regrow clock.
import { CONFIG } from "./config.js";

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createWorld(seed) {
  const rand = mulberry32(seed);
  const world = {
    seed,
    trees: [],
    rocks: [],
    ponds: [],
    mushrooms: [],
    time: 0,
  };
  const margin = 90;
  const scatter = (count, minGap) => {
    const points = [];
    let guard = 0;
    while (points.length < count && guard < count * 40) {
      guard++;
      const x = margin + rand() * (CONFIG.worldWidth - margin * 2);
      const y = margin + rand() * (CONFIG.worldHeight - margin * 2);
      if (points.every((p) => (p.x - x) ** 2 + (p.y - y) ** 2 > minGap * minGap)) {
        points.push({ x, y });
      }
    }
    return points;
  };
  for (const p of scatter(46, 120)) {
    world.trees.push({ x: p.x, y: p.y, radius: 26 + rand() * 14, wood: CONFIG.treeWood, regrow: 0 });
  }
  for (const p of scatter(22, 130)) {
    world.rocks.push({ x: p.x, y: p.y, radius: 20 + rand() * 12, stone: 3, regrow: 0 });
  }
  for (const p of scatter(5, 420)) {
    world.ponds.push({ x: p.x, y: p.y, radius: 70 + rand() * 50 });
  }
  for (const p of scatter(60, 70)) {
    world.mushrooms.push({ x: p.x, y: p.y, amount: 1 + Math.floor(rand() * 2), regrow: 0 });
  }
  return world;
}

// A patch that was picked sprouts again after its regrow timer runs out
// (rain hurries it along). Trees and boulders restock the same way.
export function updateWorldRegrowth(world, dt, raining) {
  const boost = raining ? CONFIG.rainRegrowBoost : 1;
  for (const m of world.mushrooms) {
    if (m.amount <= 0) {
      m.regrow -= dt / boost;
      if (m.regrow <= 0) {
        m.amount = 1;
        m.regrow = 0;
      }
    }
  }
  for (const t of world.trees) {
    if (t.wood <= 0) {
      t.regrow -= dt;
      if (t.regrow <= 0) {
        t.wood = CONFIG.treeWood;
        t.regrow = 0;
      }
    }
  }
  for (const r of world.rocks) {
    if (r.stone <= 0) {
      r.regrow -= dt;
      if (r.regrow <= 0) {
        r.stone = 3;
        r.regrow = 0;
      }
    }
  }
}

// Circle obstacles (trees, rocks) push a moving circle out of themselves.
export function collideCircle(world, x, y, radius) {
  for (const t of world.trees) {
    const dx = x - t.x;
    const dy = y - t.y;
    const d = Math.hypot(dx, dy);
    const min = t.radius * 0.7 + radius;
    if (d > 0 && d < min) {
      x = t.x + (dx / d) * min;
      y = t.y + (dy / d) * min;
    }
  }
  for (const r of world.rocks) {
    const dx = x - r.x;
    const dy = y - r.y;
    const d = Math.hypot(dx, dy);
    const min = r.radius * 0.8 + radius;
    if (d > 0 && d < min) {
      x = r.x + (dx / d) * min;
      y = r.y + (dy / d) * min;
    }
  }
  return { x, y };
}

export function nearestGatherable(world, x, y) {
  let best = null;
  let bestDist = CONFIG.gatherRange;
  const consider = (kind, obj, amount) => {
    if (amount <= 0) return;
    const d = Math.hypot(obj.x - x, obj.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = { kind, obj };
    }
  };
  for (const m of world.mushrooms) consider("mushroom", m, m.amount);
  for (const t of world.trees) consider("wood", t, t.wood);
  for (const r of world.rocks) consider("stone", r, r.stone);
  return best;
}
