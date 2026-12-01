// SPOREWOOD — everything the eye sees: the forest, the day-night sky,
// lantern light in the dark, rain, and the forager themself.
import { COLORS, CONFIG } from "./config.js";

// 1 in full daylight, ~0.18 at deep night.
export function lightLevel(timeFraction) {
  const { daylightEnd, duskEnd } = CONFIG;
  if (timeFraction < daylightEnd) return 1;
  if (timeFraction < duskEnd) {
    const t = (timeFraction - daylightEnd) / (duskEnd - daylightEnd);
    return 1 - t * 0.82;
  }
  return 0.18;
}

export function phaseName(timeFraction) {
  if (timeFraction < 0.12) return "DAWN";
  if (timeFraction < CONFIG.daylightEnd) return "DAY";
  if (timeFraction < CONFIG.duskEnd) return "DUSK";
  return "NIGHT";
}

function lerpColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export function skyColors(light) {
  if (light > 0.7) return { top: COLORS.skyDayTop, bottom: COLORS.skyDayBottom };
  if (light > 0.3) {
    const t = (0.7 - light) / 0.4;
    return {
      top: lerpColor(COLORS.skyDayTop, COLORS.skyDuskTop, t),
      bottom: lerpColor(COLORS.skyDayBottom, COLORS.skyDuskBottom, t),
    };
  }
  const t = (0.3 - light) / 0.12;
  return {
    top: lerpColor(COLORS.skyDuskTop, COLORS.skyNightTop, Math.min(1, t)),
    bottom: lerpColor(COLORS.skyDuskBottom, COLORS.skyNightBottom, Math.min(1, t)),
  };
}

export function render(ctx, state, view) {
  const { world, player, wolves, structures, particles } = state;
  const light = lightLevel(state.timeFraction);
  const w = view.width;
  const h = view.height;
  const cam = view.camera;

  // Sky and ground.
  const sky = skyColors(light);
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, sky.top);
  grad.addColorStop(1, sky.bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(-cam.x, -cam.y);

  // Ground: a soft green that darkens at night.
  ctx.fillStyle = light > 0.7 ? COLORS.groundDay : COLORS.groundNight;
  ctx.fillRect(0, 0, CONFIG.worldWidth, CONFIG.worldHeight);

  // Stars at night.
  if (light < 0.4) {
    ctx.fillStyle = `rgba(255,255,255,${0.9 * (0.4 - light)})`;
    for (let i = 0; i < 90; i++) {
      const sx = (i * 379) % CONFIG.worldWidth;
      const sy = (i * 211) % CONFIG.worldHeight;
      ctx.fillRect(sx, sy, 2, 2);
    }
  }

  // Ponds.
  for (const p of world.ponds) {
    ctx.fillStyle = light > 0.7 ? COLORS.pondDay : COLORS.pondNight;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.radius, p.radius * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.radius * 0.6, p.radius * 0.4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Mushroom patches.
  for (const m of world.mushrooms) {
    if (m.amount <= 0) continue;
    drawMushroom(ctx, m.x, m.y, 9, light);
  }

  // Depth-sorted drawables: trees, rocks, structures, wolves, player.
  const drawables = [];
  for (const t of world.trees) drawables.push({ y: t.y, draw: () => drawSporeTree(ctx, t, light) });
  for (const r of world.rocks) drawables.push({ y: r.y, draw: () => drawRock(ctx, r) });
  for (const s of structures) {
    drawables.push({ y: s.y, draw: () => drawStructure(ctx, s, light) });
  }
  for (const wolf of wolves) drawables.push({ y: wolf.y, draw: () => drawWolf(ctx, wolf) });
  drawables.push({ y: player.y, draw: () => drawPlayer(ctx, player, state) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  // Floating spores and rain.
  for (const p of particles) {
    if (p.kind === "spore") {
      ctx.fillStyle = `rgba(125,255,168,${p.life})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = "rgba(180,210,255,0.55)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - 3, p.y + 14);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Night darkens the world; lanterns and glowshrooms shine through it.
  if (light < 0.7) {
    ctx.fillStyle = `rgba(6,10,28,${(0.7 - light) * 0.75})`;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";
    for (const s of structures) {
      if (s.type !== "lantern") continue;
      const sx = s.x - cam.x;
      const sy = s.y - cam.y;
      const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, CONFIG.lanternLightRadius);
      glow.addColorStop(0, "rgba(255,233,168,0.55)");
      glow.addColorStop(1, "rgba(255,233,168,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx, sy, CONFIG.lanternLightRadius, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const m of world.mushrooms) {
      if (m.amount <= 0) continue;
      const sx = m.x - cam.x;
      const sy = m.y - cam.y;
      const glow = ctx.createRadialGradient(sx, sy, 2, sx, sy, 34);
      glow.addColorStop(0, "rgba(125,255,168,0.35)");
      glow.addColorStop(1, "rgba(125,255,168,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx, sy, 34, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
  }

  // Hurt flash.
  if (player.hurtFlash > 0) {
    ctx.fillStyle = `rgba(255,40,60,${player.hurtFlash * 0.25})`;
    ctx.fillRect(0, 0, w, h);
  }
}

function drawMushroom(ctx, x, y, size, light) {
  ctx.fillStyle = COLORS.mushroomStem;
  ctx.fillRect(x - size * 0.25, y - size * 0.5, size * 0.5, size * 0.7);
  ctx.fillStyle = light > 0.7 ? COLORS.mushroomCap : COLORS.mushroomGlow;
  ctx.beginPath();
  ctx.arc(x, y - size * 0.5, size * 0.62, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.beginPath();
  ctx.arc(x - size * 0.25, y - size * 0.75, size * 0.12, 0, Math.PI * 2);
  ctx.arc(x + size * 0.2, y - size * 0.6, size * 0.09, 0, Math.PI * 2);
  ctx.fill();
}

function drawSporeTree(ctx, tree, light) {
  const { x, y, radius } = tree;
  ctx.fillStyle = COLORS.treeTrunk;
  ctx.fillRect(x - radius * 0.22, y - radius * 1.1, radius * 0.44, radius * 1.3);
  ctx.fillStyle = light > 0.7 ? COLORS.treeCapDay : COLORS.treeCapNight;
  ctx.beginPath();
  ctx.arc(x, y - radius * 1.15, radius, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  for (let i = 0; i < 4; i++) {
    const dx = (i - 1.5) * radius * 0.42;
    ctx.beginPath();
    ctx.arc(x + dx, y - radius * (1.35 + (i % 2) * 0.25), radius * 0.09, 0, Math.PI * 2);
    ctx.fill();
  }
  if (tree.wood <= 0) {
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.arc(x, y - radius * 1.15, radius, Math.PI, 0);
    ctx.fill();
  }
}

function drawRock(ctx, rock) {
  ctx.fillStyle = COLORS.rock;
  ctx.beginPath();
  ctx.ellipse(rock.x, rock.y, rock.radius, rock.radius * 0.75, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.25)";
  ctx.beginPath();
  ctx.ellipse(rock.x - rock.radius * 0.3, rock.y - rock.radius * 0.3, rock.radius * 0.4, rock.radius * 0.25, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawStructure(ctx, s, light) {
  if (s.type === "lantern") {
    ctx.strokeStyle = "#3a2c18";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x, s.y - 26);
    ctx.stroke();
    ctx.fillStyle = COLORS.lanternGlow;
    ctx.beginPath();
    ctx.arc(s.x, s.y - 32, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,233,168,0.35)";
    ctx.beginPath();
    ctx.arc(s.x, s.y - 32, 15, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = COLORS.fence;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(s.x - 20, s.y + 8);
    ctx.lineTo(s.x - 8, s.y - 14);
    ctx.lineTo(s.x + 6, s.y + 6);
    ctx.lineTo(s.x + 20, s.y - 12);
    ctx.stroke();
    ctx.fillStyle = "#4d7a52";
    ctx.beginPath();
    ctx.arc(s.x - 8, s.y - 14, 4, 0, Math.PI * 2);
    ctx.arc(s.x + 20, s.y - 12, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWolf(ctx, wolf) {
  const bob = Math.sin(wolf.phase) * 2;
  ctx.fillStyle = COLORS.wolf;
  ctx.beginPath();
  ctx.ellipse(wolf.x, wolf.y + bob, 20, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(wolf.x - 16, wolf.y - 8 + bob, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(wolf.x - 22, wolf.y - 14 + bob);
  ctx.lineTo(wolf.x - 18, wolf.y - 22 + bob);
  ctx.lineTo(wolf.x - 14, wolf.y - 14 + bob);
  ctx.fill();
  ctx.fillStyle = COLORS.wolfEyes;
  ctx.beginPath();
  ctx.arc(wolf.x - 19, wolf.y - 9 + bob, 2.2, 0, Math.PI * 2);
  ctx.arc(wolf.x - 13, wolf.y - 9 + bob, 2.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayer(ctx, player, state) {
  const { x, y } = player;
  // Shadow.
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.beginPath();
  ctx.ellipse(x, y + 14, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak.
  ctx.fillStyle = COLORS.playerCloak;
  ctx.beginPath();
  ctx.moveTo(x, y - 18);
  ctx.lineTo(x - 13, y + 12);
  ctx.lineTo(x + 13, y + 12);
  ctx.closePath();
  ctx.fill();
  // Hood and face.
  ctx.fillStyle = COLORS.playerHood;
  ctx.beginPath();
  ctx.arc(x, y - 14, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f2d8b0";
  ctx.beginPath();
  ctx.arc(x + Math.cos(player.facing) * 3, y - 14 + Math.sin(player.facing) * 2, 5, 0, Math.PI * 2);
  ctx.fill();
  // Axe swing arc.
  if (player.swingTimer > 0) {
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, CONFIG.swingRange, player.swingAngle - CONFIG.swingArc / 2, player.swingAngle + CONFIG.swingArc / 2);
    ctx.stroke();
  }
  // Gather prompt ring on the nearest target.
  const target = state.gatherTarget;
  if (target) {
    ctx.strokeStyle = "rgba(255,233,168,0.9)";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(target.obj.x, target.obj.y, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}
