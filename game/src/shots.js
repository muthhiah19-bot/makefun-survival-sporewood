// SPOREWOOD — screenshot scenes. A ?scene= name sets the game's state
// the way a save file would: time of day, inventory, built structures
// and nearby threats. The game itself renders every pixel; the scene
// only picks the moment, so each screenshot is a real render of the
// game's own code.
import { CONFIG } from "./config.js";
import { createWolf } from "./entities.js";

function nearMushrooms(state) {
  const { world, player } = state;
  const patch = world.mushrooms.find((m) => m.amount > 0);
  if (!patch) return;
  player.x = patch.x + 60;
  player.y = patch.y + 40;
  return patch;
}

function stockInventory(state, meal = 1) {
  state.player.inventory = { mushroom: 4, wood: 6, stone: 3, meal };
}

function raiseCamp(state, lanterns = 1, fences = 1) {
  const { player, structures } = state;
  for (let i = 0; i < lanterns; i++) {
    structures.push({ type: "lantern", x: player.x - 70 + i * 140, y: player.y - 60, radius: 14 });
  }
  for (let i = 0; i < fences; i++) {
    structures.push({ type: "fence", x: player.x + 90 + i * 50, y: player.y + 30, radius: CONFIG.fenceRadius });
  }
}

function sendWolves(state, count, distance = 210) {
  for (let i = 0; i < count; i++) {
    const angle = -0.6 + i * 0.9;
    const wolf = createWolf(
      state.player.x + Math.cos(angle) * distance,
      state.player.y + Math.sin(angle) * distance,
    );
    state.wolves.push(wolf);
  }
}

export function applyScene(state, name) {
  const { player } = state;
  if (name === "day") {
    // Mid-morning on day 1: foraging among glowshrooms beside a fresh camp.
    state.day = 1;
    state.time = CONFIG.dayLength * 0.3;
    state.raining = false;
    nearMushrooms(state);
    stockInventory(state, 1);
    raiseCamp(state, 1, 1);
    player.health = 100;
    player.hunger = 86;
    state.message = "Picked a glowshroom (+1)";
    state.messageTimer = 30;
  } else if (name === "night") {
    // Deep night on day 2: lantern light holds two wolves at bay.
    state.day = 2;
    state.time = CONFIG.dayLength * 0.9;
    state.raining = false;
    nearMushrooms(state);
    stockInventory(state, 2);
    raiseCamp(state, 1, 2);
    sendWolves(state, 2, 230);
    player.health = 78;
    player.hunger = 58;
    state.message = "Night falls — stay in the lantern light!";
    state.messageTimer = 30;
  } else if (name === "craft") {
    // Dusk on day 3: a full pack, a built camp, one wolf circling far off.
    state.day = 3;
    state.time = CONFIG.dayLength * 0.7;
    state.raining = false;
    nearMushrooms(state);
    stockInventory(state, 2);
    state.player.inventory.wood = 9;
    state.player.inventory.stone = 4;
    raiseCamp(state, 2, 2);
    sendWolves(state, 1, 320);
    player.health = 92;
    player.hunger = 74;
    state.message = "Cooked a warm meal (+1 meal, press 4 to eat).";
    state.messageTimer = 30;
  } else if (name === "storm") {
    // Rainy dusk on day 3 by the pond: the forest drinks, the wolves stir.
    state.day = 3;
    state.time = CONFIG.dayLength * 0.62;
    state.raining = true;
    const pond = state.world.ponds[0];
    if (pond) {
      player.x = pond.x + pond.radius + 50;
      player.y = pond.y + 20;
    }
    stockInventory(state, 1);
    raiseCamp(state, 1, 1);
    sendWolves(state, 1, 280);
    player.health = 88;
    player.hunger = 66;
    state.message = "Rain — shrooms will sprout faster.";
    state.messageTimer = 30;
  }
  state.started = true;
}
