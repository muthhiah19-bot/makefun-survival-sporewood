// SPOREWOOD — tuning constants. One place holds every number the rest
// of the game plays by, so a balance change is a one-line edit here.
export const CONFIG = {
  worldWidth: 2400,
  worldHeight: 1800,
  dayLength: 100, // seconds per day
  daylightEnd: 0.65, // fraction of the day that is full day
  duskEnd: 0.78, // fraction where night begins
  daysToWin: 5,
  playerSpeed: 205,
  playerRadius: 16,
  maxHealth: 100,
  maxHunger: 100,
  hungerDrainDay: 0.34, // hunger per second
  hungerDrainNight: 0.72,
  healthRegenDay: 1.6, // per second while fed and in daylight
  starveDamage: 2.2, // health per second at zero hunger
  mealHunger: 45,
  gatherRange: 52,
  swingRange: 66,
  swingArc: 1.9, // radians of the axe arc
  swingCooldown: 0.45,
  wolfHealth: 2, // axe hits to kill
  wolfSpeed: 58,
  wolfBiteDamage: 12,
  wolfBiteCooldown: 1.1,
  lanternLightRadius: 150,
  lanternRepelRadius: 165,
  fenceRadius: 26,
  mushroomRegrow: 55, // seconds for a picked patch to sprout again
  treeWood: 3,
  rainChance: 0.35, // chance a day from day 2 has rain
  rainRegrowBoost: 0.5, // regrow time multiplier in rain
};

export const RECIPES = {
  meal: { name: "Cook meal", cost: { mushroom: 1, wood: 1 } },
  lantern: { name: "Spore lantern", cost: { wood: 2, stone: 1 } },
  fence: { name: "Thorn fence", cost: { wood: 3 } },
};

// Palette: deep forest green, glowing spore teal, warm amber daylight.
export const COLORS = {
  skyDayTop: "#ffe9a8",
  skyDayBottom: "#9fd8a0",
  skyDuskTop: "#ff9d5c",
  skyDuskBottom: "#5c4a8a",
  skyNightTop: "#0b1030",
  skyNightBottom: "#14352a",
  groundDay: "#6fae5e",
  groundNight: "#1d3a2c",
  treeTrunk: "#5a4632",
  treeCapDay: "#c96a8a",
  treeCapNight: "#8ff0b3",
  mushroomStem: "#f2e6c8",
  mushroomCap: "#e85d75",
  mushroomGlow: "#7dffa8",
  rock: "#8d99a5",
  pondDay: "#5ec8e8",
  pondNight: "#1d5a78",
  wolf: "#2a2438",
  wolfEyes: "#ff5d73",
  playerCloak: "#3f7d5c",
  playerHood: "#2a5c40",
  lanternGlow: "#ffe9a8",
  fence: "#7a5c38",
};
