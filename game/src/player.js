// SPOREWOOD — the forager: movement, hunger, health and gathering.
import { CONFIG } from "./config.js";
import { collideCircle, nearestGatherable } from "./world.js";

export function createPlayer(x, y) {
  return {
    x,
    y,
    radius: CONFIG.playerRadius,
    facing: 0, // radians, updated by movement and mouse aim
    health: CONFIG.maxHealth,
    hunger: CONFIG.maxHunger,
    inventory: { mushroom: 0, wood: 0, stone: 0, meal: 0 },
    swingTimer: 0,
    swingAngle: 0,
    hurtFlash: 0,
    steps: 0,
    gathered: 0,
  };
}

export function movePlayer(player, world, dx, dy, dt) {
  if (dx === 0 && dy === 0) return;
  const len = Math.hypot(dx, dy);
  const nx = dx / len;
  const ny = dy / len;
  player.facing = Math.atan2(ny, nx);
  let x = player.x + nx * CONFIG.playerSpeed * dt;
  let y = player.y + ny * CONFIG.playerSpeed * dt;
  x = Math.max(30, Math.min(CONFIG.worldWidth - 30, x));
  y = Math.max(30, Math.min(CONFIG.worldHeight - 30, y));
  const fixed = collideCircle(world, x, y, player.radius);
  player.x = fixed.x;
  player.y = fixed.y;
  player.steps += CONFIG.playerSpeed * dt;
}

// Hunger falls faster at night; an empty belly eats health, a full one
// lets daylight knit health back. Returns a message for the HUD, if any.
export function drainPlayer(player, dt, isNight) {
  const drain = isNight ? CONFIG.hungerDrainNight : CONFIG.hungerDrainDay;
  player.hunger = Math.max(0, player.hunger - drain * dt);
  if (player.hunger <= 0) {
    player.health = Math.max(0, player.health - CONFIG.starveDamage * dt);
    return "You are starving — eat a meal!";
  }
  if (!isNight && player.hunger > 30 && player.health < CONFIG.maxHealth) {
    player.health = Math.min(CONFIG.maxHealth, player.health + CONFIG.healthRegenDay * dt);
  }
  return null;
}

export function gatherTarget(player, world) {
  return nearestGatherable(world, player.x, player.y);
}

export function gather(player, world) {
  const target = nearestGatherable(world, player.x, player.y);
  if (!target) return null;
  const { kind, obj } = target;
  if (kind === "mushroom") {
    obj.amount -= 1;
    if (obj.amount <= 0) obj.regrow = CONFIG.mushroomRegrow;
    player.inventory.mushroom += 1;
    player.gathered += 1;
    return "Picked a glowshroom (+1)";
  }
  if (kind === "wood") {
    obj.wood -= 1;
    if (obj.wood <= 0) obj.regrow = 40;
    player.inventory.wood += 1;
    player.gathered += 1;
    return "Chopped sporewood (+1)";
  }
  obj.stone -= 1;
  if (obj.stone <= 0) obj.regrow = 50;
  player.inventory.stone += 1;
  player.gathered += 1;
  return "Pried a loose stone (+1)";
}

export function eatMeal(player) {
  if (player.inventory.meal <= 0) return "No meal to eat — cook one first (key 1).";
  if (player.hunger >= CONFIG.maxHunger) return "Already full.";
  player.inventory.meal -= 1;
  player.hunger = Math.min(CONFIG.maxHunger, player.hunger + CONFIG.mealHunger);
  return "Ate a warm meal (+45 hunger).";
}
