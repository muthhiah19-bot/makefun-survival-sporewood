// SPOREWOOD — crafting: what a recipe costs, and what it makes.
// Gathering leads to crafting, crafting answers the night's danger.
import { RECIPES } from "./config.js";
import { addFence, addLantern } from "./entities.js";

export function canCraft(inventory, recipeKey) {
  const recipe = RECIPES[recipeKey];
  if (!recipe) return false;
  return Object.entries(recipe.cost).every(([item, n]) => (inventory[item] || 0) >= n);
}

export function missingFor(inventory, recipeKey) {
  const recipe = RECIPES[recipeKey];
  return Object.entries(recipe.cost)
    .filter(([item, n]) => (inventory[item] || 0) < n)
    .map(([item, n]) => `${n - (inventory[item] || 0)} more ${item}`);
}

function payCost(inventory, recipeKey) {
  for (const [item, n] of Object.entries(RECIPES[recipeKey].cost)) {
    inventory[item] -= n;
  }
}

export function craft(inventory, recipeKey, player, structures) {
  if (!canCraft(inventory, recipeKey)) {
    return `Need ${missingFor(inventory, recipeKey).join(", ")} — gather more first.`;
  }
  payCost(inventory, recipeKey);
  if (recipeKey === "meal") {
    inventory.meal += 1;
    return "Cooked a warm meal (+1 meal, press 4 to eat).";
  }
  if (recipeKey === "lantern") {
    addLantern(structures, player.x, player.y);
    return "Raised a spore lantern — wolves will not enter its light.";
  }
  addFence(structures, player.x, player.y);
  return "Built a thorn fence — wolves cannot pass it.";
}
