// SPOREWOOD — bootstrap and the game loop: input, the day-night clock,
// wolves at night, the HUD, and the win / game-over screens.
import { CONFIG } from "./config.js";
import { createWorld, updateWorldRegrowth } from "./world.js";
import { createPlayer, drainPlayer, eatMeal, gather, gatherTarget, movePlayer } from "./player.js";
import { craft, canCraft } from "./crafting.js";
import { createStructures, spawnNightWolves, swingAxe, updateWolves } from "./entities.js";
import { lightLevel, phaseName, render } from "./render.js";
import { createInput, endFrame, moveAxis, takeClick, wasPressed } from "./input.js";
import { initAudio, sounds } from "./audio.js";
import { applyScene } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const input = createInput(canvas);

const ui = {
  day: document.getElementById("day-label"),
  phase: document.getElementById("phase-label"),
  clockFill: document.getElementById("clock-fill"),
  clockSun: document.getElementById("clock-sun"),
  hpFill: document.getElementById("hp-fill"),
  hpNum: document.getElementById("hp-num"),
  hungerFill: document.getElementById("hunger-fill"),
  hungerNum: document.getElementById("hunger-num"),
  prompt: document.getElementById("prompt"),
  message: document.getElementById("message"),
  counts: {
    mushroom: document.getElementById("count-mushroom"),
    wood: document.getElementById("count-wood"),
    stone: document.getElementById("count-stone"),
    meal: document.getElementById("count-meal"),
  },
  craftMeal: document.getElementById("craft-meal"),
  craftLantern: document.getElementById("craft-lantern"),
  craftFence: document.getElementById("craft-fence"),
  craftEat: document.getElementById("craft-eat"),
  title: document.getElementById("title-screen"),
  end: document.getElementById("end-screen"),
  endTitle: document.getElementById("end-title"),
  endText: document.getElementById("end-text"),
  endScore: document.getElementById("end-score"),
  help: document.getElementById("help-screen"),
};

function newState(seed) {
  const world = createWorld(seed);
  const player = createPlayer(CONFIG.worldWidth / 2, CONFIG.worldHeight / 2);
  return {
    world,
    player,
    wolves: [],
    structures: createStructures(),
    particles: [],
    day: 1,
    time: CONFIG.dayLength * 0.08,
    timeFraction: 0.08,
    raining: false,
    started: false,
    over: false,
    won: false,
    wasNight: false,
    message: "",
    messageTimer: 0,
    gatherTarget: null,
    wolvesDrivenOff: 0,
    camera: { x: 0, y: 0 },
    view: { width: 0, height: 0 },
  };
}

let state = newState((Math.random() * 1e9) | 0);

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  state.view.width = canvas.width;
  state.view.height = canvas.height;
}
window.addEventListener("resize", resize);
resize();

function showMessage(text) {
  state.message = text;
  state.messageTimer = 3;
}

function startGame() {
  initAudio();
  state.started = true;
  ui.title.classList.add("hidden");
  ui.end.classList.add("hidden");
}

function endGame(won) {
  state.over = true;
  state.won = won;
  ui.endTitle.textContent = won ? "DAWN OF DAY 6 — YOU LIVED" : "THE FOREST KEEPS YOU";
  ui.endText.textContent = won
    ? "Five nights in the Sporewood, and the sixth dawn finds you still standing — fed, sheltered, and unbitten."
    : "The spore-wolves close in as your strength gives out. The forest keeps what it catches.";
  ui.endScore.textContent = `Days survived: ${state.day} · Gathered: ${state.player.gathered} · Wolves driven off: ${state.wolvesDrivenOff}`;
  ui.end.classList.remove("hidden");
}

function restart() {
  state = newState((Math.random() * 1e9) | 0);
  resize();
  startGame();
}

document.getElementById("start-btn").addEventListener("click", startGame);
document.getElementById("restart-btn").addEventListener("click", restart);
document.getElementById("help-close").addEventListener("click", () => {
  ui.help.classList.add("hidden");
});
ui.craftMeal.addEventListener("click", () => doCraft("meal"));
ui.craftLantern.addEventListener("click", () => doCraft("lantern"));
ui.craftFence.addEventListener("click", () => doCraft("fence"));
ui.craftEat.addEventListener("click", () => {
  if (!state.started || state.over) return;
  showMessage(eatMeal(state.player));
});

function doCraft(recipe) {
  if (!state.started || state.over) return;
  const msg = craft(state.player.inventory, recipe, state.player, state.structures);
  showMessage(msg);
  if (msg.startsWith("Cooked") || msg.startsWith("Raised") || msg.startsWith("Built")) sounds.craft();
}

function rollWeather() {
  state.raining = state.day >= 2 && Math.random() < CONFIG.rainChance;
  if (state.raining) showMessage("Rain — shrooms will sprout faster.");
}

function spawnSpores(dt) {
  if (Math.random() < dt * 6) {
    state.particles.push({
      kind: "spore",
      x: state.player.x + (Math.random() - 0.5) * 700,
      y: state.player.y + (Math.random() - 0.5) * 500,
      life: 0.9,
    });
  }
  if (state.raining && Math.random() < dt * 40) {
    state.particles.push({
      kind: "rain",
      x: state.camera.x + Math.random() * state.view.width,
      y: state.camera.y - 10,
      life: 1,
    });
  }
}

function updateParticles(dt) {
  for (const p of state.particles) {
    if (p.kind === "spore") {
      p.y -= 12 * dt;
      p.life -= dt * 0.25;
    } else {
      p.y += 620 * dt;
      p.life -= dt * 1.4;
    }
  }
  state.particles = state.particles.filter((p) => p.life > 0 && p.y < state.camera.y + state.view.height + 20);
}

function update(dt) {
  const { player } = state;
  const isNight = state.timeFraction >= CONFIG.duskEnd;

  // Night falls: the wolves come. Dawn: they melt away.
  if (isNight && !state.wasNight) {
    const n = spawnNightWolves(state.wolves, player, state.day);
    showMessage(`Night falls — ${n} spore-wolf${n > 1 ? "ves" : ""} hunt! Stay in the lantern light!`);
  }
  if (!isNight && state.wasNight) {
    state.wolvesDrivenOff += state.wolves.length;
    state.wolves = [];
    sounds.dawn();
    showMessage("Dawn — the wolves melt back into the dark.");
  }
  state.wasNight = isNight;

  // Movement and aim.
  const axis = moveAxis(input);
  movePlayer(player, state.world, axis.x, axis.y, dt);
  const click = takeClick(input);
  if (click && player.swingTimer <= 0) {
    player.swingAngle = Math.atan2(
      click.y + state.camera.y - player.y,
      click.x + state.camera.x - player.x,
    );
    player.facing = player.swingAngle;
    player.swingTimer = CONFIG.swingCooldown;
    const result = swingAxe(player, state.wolves, state.world);
    if (result.killed > 0) {
      state.wolvesDrivenOff += result.killed;
      showMessage("Wolf down — it drops a glowshroom.");
      sounds.wolfDown();
    } else if (result.hits > 0) {
      sounds.chop();
    }
  }
  player.swingTimer = Math.max(0, player.swingTimer - dt);
  player.hurtFlash = Math.max(0, player.hurtFlash - dt * 2);

  // Gathering.
  state.gatherTarget = gatherTarget(player, state.world);
  if (wasPressed(input, "e")) {
    const msg = gather(player, state.world);
    if (msg) {
      showMessage(msg);
      sounds.pickup();
    }
  }

  // Crafting and eating.
  if (wasPressed(input, "1")) doCraft("meal");
  if (wasPressed(input, "2")) doCraft("lantern");
  if (wasPressed(input, "3")) doCraft("fence");
  if (wasPressed(input, "4")) showMessage(eatMeal(player));
  if (wasPressed(input, "q")) ui.help.classList.toggle("hidden");
  if (wasPressed(input, "r") && state.over) restart();

  // Hunger, health, wolves.
  const warning = drainPlayer(player, dt, isNight);
  if (warning && state.messageTimer <= 0) showMessage(warning);
  const bites = updateWolves(state.wolves, player, state.structures, dt);
  if (bites > 0) {
    player.health = Math.max(0, player.health - bites * CONFIG.wolfBiteDamage);
    player.hurtFlash = 1;
    showMessage("A wolf bites you! (-12 health)");
    sounds.hurt();
  }

  // The clock: a new day, weather, and the win at the dawn of day 6.
  state.time += dt;
  if (state.time >= CONFIG.dayLength) {
    state.time -= CONFIG.dayLength;
    state.day += 1;
    if (state.day > CONFIG.daysToWin) {
      endGame(true);
      return;
    }
    rollWeather();
  }
  state.timeFraction = state.time / CONFIG.dayLength;

  updateWorldRegrowth(state.world, dt, state.raining);
  spawnSpores(dt);
  updateParticles(dt);

  // Camera follows the player.
  state.camera.x = Math.max(0, Math.min(CONFIG.worldWidth - state.view.width, player.x - state.view.width / 2));
  state.camera.y = Math.max(0, Math.min(CONFIG.worldHeight - state.view.height, player.y - state.view.height / 2));

  if (player.health <= 0) endGame(false);
  state.messageTimer = Math.max(0, state.messageTimer - dt);
}

function updateHud() {
  const { player } = state;
  ui.day.textContent = `DAY ${Math.min(state.day, CONFIG.daysToWin)}`;
  ui.phase.textContent = state.raining ? `${phaseName(state.timeFraction)} · RAIN` : phaseName(state.timeFraction);
  ui.clockFill.style.width = `${state.timeFraction * 100}%`;
  ui.clockSun.textContent = state.timeFraction >= CONFIG.duskEnd ? "☾" : "☀";
  ui.hpFill.style.width = `${player.health}%`;
  ui.hpNum.textContent = Math.ceil(player.health);
  ui.hungerFill.style.width = `${player.hunger}%`;
  ui.hungerNum.textContent = Math.ceil(player.hunger);
  ui.counts.mushroom.textContent = player.inventory.mushroom;
  ui.counts.wood.textContent = player.inventory.wood;
  ui.counts.stone.textContent = player.inventory.stone;
  ui.counts.meal.textContent = player.inventory.meal;
  ui.craftMeal.disabled = !canCraft(player.inventory, "meal");
  ui.craftLantern.disabled = !canCraft(player.inventory, "lantern");
  ui.craftFence.disabled = !canCraft(player.inventory, "fence");
  ui.craftEat.disabled = player.inventory.meal <= 0;
  if (state.gatherTarget && state.started && !state.over) {
    const names = { mushroom: "glowshroom", wood: "sporewood", stone: "loose stone" };
    ui.prompt.textContent = `E — gather ${names[state.gatherTarget.kind]}`;
    ui.prompt.style.display = "block";
  } else {
    ui.prompt.style.display = "none";
  }
  if (state.message && state.messageTimer > 0) {
    ui.message.textContent = state.message;
    ui.message.style.display = "block";
  } else {
    ui.message.style.display = "none";
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (state.started && !state.over) update(dt);
  render(ctx, state, { width: state.view.width, height: state.view.height, camera: state.camera });
  updateHud();
  endFrame(input);
  requestAnimationFrame(frame);
}

// A ?scene= name jumps straight into a staged moment for screenshots.
const scene = new URLSearchParams(window.location.search).get("scene");
if (scene) {
  applyScene(state, scene);
  ui.title.classList.add("hidden");
}
requestAnimationFrame(frame);
