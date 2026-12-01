// SPOREWOOD — what the player builds, and what hunts the player:
// spore-wolves at night, lanterns that repel them, fences that block them.
import { CONFIG } from "./config.js";

export function createStructures() {
  return [];
}

export function addLantern(structures, x, y) {
  structures.push({ type: "lantern", x, y, radius: 14 });
}

export function addFence(structures, x, y) {
  structures.push({ type: "fence", x, y, radius: CONFIG.fenceRadius });
}

export function lanternsOf(structures) {
  return structures.filter((s) => s.type === "lantern");
}

export function insideLanternLight(structures, x, y) {
  for (const l of lanternsOf(structures)) {
    if (Math.hypot(l.x - x, l.y - y) < CONFIG.lanternRepelRadius) return true;
  }
  return false;
}

export function blockedByFence(structures, x, y, radius) {
  for (const f of structures) {
    if (f.type !== "fence") continue;
    if (Math.hypot(f.x - x, f.y - y) < f.radius + radius) return true;
  }
  return false;
}

export function createWolf(x, y) {
  return {
    x,
    y,
    radius: 15,
    health: CONFIG.wolfHealth,
    biteTimer: 0,
    fleeing: false,
    phase: Math.random() * Math.PI * 2,
  };
}

// Wolves spawn at the world's edge near the player once night falls.
export function spawnNightWolves(wolves, player, day) {
  const count = 1 + Math.floor(day / 2);
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 420 + Math.random() * 160;
    const x = Math.max(40, Math.min(CONFIG.worldWidth - 40, player.x + Math.cos(angle) * dist));
    const y = Math.max(40, Math.min(CONFIG.worldHeight - 40, player.y + Math.sin(angle) * dist));
    wolves.push(createWolf(x, y));
  }
  return count;
}

// A wolf chases the player, flees lantern light, and cannot pass a
// fence. Its bite has a cooldown, so one wolf cannot shred the player.
export function updateWolves(wolves, player, structures, dt) {
  let bites = 0;
  for (const w of wolves) {
    w.biteTimer = Math.max(0, w.biteTimer - dt);
    const dPlayer = Math.hypot(player.x - w.x, player.y - w.y);
    const lit = insideLanternLight(structures, w.x, w.y);
    let tx;
    let ty;
    if (lit || dPlayer > 560) {
      // Flee: away from the nearest lantern, or away from the player.
      const l = lanternsOf(structures)[0];
      const ax = l ? w.x - l.x : w.x - player.x;
      const ay = l ? w.y - l.y : w.y - player.y;
      const d = Math.hypot(ax, ay) || 1;
      tx = w.x + (ax / d) * 120;
      ty = w.y + (ay / d) * 120;
      w.fleeing = true;
    } else {
      tx = player.x;
      ty = player.y;
      w.fleeing = false;
    }
    const dx = tx - w.x;
    const dy = ty - w.y;
    const d = Math.hypot(dx, dy);
    if (d > 1) {
      const speed = w.fleeing ? CONFIG.wolfSpeed * 1.25 : CONFIG.wolfSpeed;
      let nx = w.x + (dx / d) * speed * dt;
      let ny = w.y + (dy / d) * speed * dt;
      if (blockedByFence(structures, nx, ny, w.radius)) {
        // Slide along the fence instead of passing through it.
        nx = w.x + (dx / d) * speed * dt * 0.2;
        ny = w.y;
        if (blockedByFence(structures, nx, ny, w.radius)) nx = w.x;
      }
      w.x = Math.max(24, Math.min(CONFIG.worldWidth - 24, nx));
      w.y = Math.max(24, Math.min(CONFIG.worldHeight - 24, ny));
    }
    if (dPlayer < w.radius + player.radius + 4 && w.biteTimer <= 0) {
      w.biteTimer = CONFIG.wolfBiteCooldown;
      bites += 1;
    }
  }
  return bites;
}

// The axe swing: anything in the arc and range takes a hit. Wolves take
// two hits; a hit wolf drops a glowshroom where it falls.
export function swingAxe(player, wolves, world) {
  const hits = [];
  for (const w of wolves) {
    const d = Math.hypot(w.x - player.x, w.y - player.y);
    if (d > CONFIG.swingRange + w.radius) continue;
    let ang = Math.atan2(w.y - player.y, w.x - player.x) - player.swingAngle;
    while (ang > Math.PI) ang -= Math.PI * 2;
    while (ang < -Math.PI) ang += Math.PI * 2;
    if (Math.abs(ang) < CONFIG.swingArc / 2) hits.push(w);
  }
  const killed = [];
  for (const w of hits) {
    w.health -= 1;
    if (w.health <= 0) killed.push(w);
  }
  for (const k of killed) {
    const i = wolves.indexOf(k);
    if (i >= 0) wolves.splice(i, 1);
    world.mushrooms.push({ x: k.x, y: k.y, amount: 1, regrow: 0 });
  }
  return { hits: hits.length, killed: killed.length };
}
