// Painted-canvas art: the sheet, house, stones, grooves, sweepers,
// brush trail, particles and the scoreboard. Everything is drawn,
// nothing is loaded — the game plays offline from its own files.
import {
  W, H, SHEET, HOUSE, BUTTON_R, STONE_R, HACK, HOG_X, TEAMS,
  clamp, seededRandom,
} from "./config.js";
import { isInHouse, distanceToButton } from "./physics.js";

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, fill, stroke) {
  ctx.save();
  ctx.shadowColor = "rgba(4,20,38,.45)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
  if (stroke) {
    roundRect(ctx, x, y, w, h, 16);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

export function text(ctx, str, x, y, size, color, align, weight) {
  ctx.save();
  ctx.font = `${weight || 700} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align || "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}

export function sans(ctx, str, x, y, size, color, align, weight) {
  ctx.save();
  ctx.font = `${weight || 700} ${size}px 'Segoe UI', Arial, sans-serif`;
  ctx.textAlign = align || "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}

// ------------------------------------------------------------ the building
export function drawArena(ctx, rink, time, crowdSeed) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, rink.crowd);
  g.addColorStop(0.55, "#10263c");
  g.addColorStop(1, "#0a1a2c");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  drawCrowd(ctx, rink, time, crowdSeed);
  drawBoards(ctx, rink);
}

function drawCrowd(ctx, rink, time, seed) {
  const rng = seededRandom(seed || 7);
  const coats = ["#7f1d1d", "#1e3a8a", "#365314", "#713f12", "#581c87",
    "#0f766e", "#9d174d", "#334155", "#b45309", "#155e75"];
  const skins = ["#f0c297", "#e8b08a", "#c98a5e", "#8a5a3b", "#f5d0b0"];
  for (let row = 0; row < 2; row++) {
    const y = 30 + row * 34;
    for (let x = 18; x < W - 10; x += 27) {
      const bob = Math.sin(time * 2 + x * 0.11 + row) * 2;
      const coat = coats[Math.floor(rng() * coats.length)];
      const skin = skins[Math.floor(rng() * skins.length)];
      ctx.fillStyle = coat;
      roundRect(ctx, x - 9, y + 6 + bob, 18, 20, 7);
      ctx.fill();
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.arc(x, y + bob, 7.5, 0, Math.PI * 2);
      ctx.fill();
      if (rng() > 0.55) { // winter hat
        ctx.fillStyle = coats[Math.floor(rng() * coats.length)];
        ctx.beginPath();
        ctx.arc(x, y - 3 + bob, 7.5, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(x - 8, y - 4 + bob, 16, 4);
      }
    }
  }
  // Glass in front of the crowd.
  const glass = ctx.createLinearGradient(0, 0, 0, 118);
  glass.addColorStop(0, "rgba(190,225,255,.10)");
  glass.addColorStop(1, "rgba(190,225,255,.02)");
  ctx.fillStyle = glass;
  ctx.fillRect(0, 0, W, 118);
}

export function drawBanners(ctx, rink) {
  // One rink banner on the boards strip, clear of the scoreboard.
  ctx.save();
  ctx.fillStyle = rink.banner;
  roundRect(ctx, 560, 86, 360, 26, 6);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.5)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  sans(ctx, `${rink.name.toUpperCase()} · ${rink.town.toUpperCase()}`,
    740, 100, 15, "#ffffff", "center", 800);
  ctx.restore();
}

function drawBoards(ctx, rink) {
  // Wooden boards and the walkway around the sheet.
  ctx.fillStyle = "#5b4632";
  roundRect(ctx, SHEET.x - 26, SHEET.y - 26, SHEET.w + 52, SHEET.h + 52, 22);
  ctx.fill();
  ctx.fillStyle = "#6e563d";
  roundRect(ctx, SHEET.x - 18, SHEET.y - 18, SHEET.w + 36, SHEET.h + 36, 18);
  ctx.fill();
  const rng = seededRandom(31);
  ctx.strokeStyle = "rgba(40,26,14,.35)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 46; i++) {
    const y = SHEET.y - 16 + rng() * (SHEET.h + 32);
    ctx.beginPath();
    ctx.moveTo(SHEET.x - 18, y);
    ctx.lineTo(SHEET.x + SHEET.w + 18, y + (rng() - 0.5) * 6);
    ctx.stroke();
  }
}

// ---------------------------------------------------------------- the ice
export function drawSheet(ctx, rink, time) {
  const g = ctx.createLinearGradient(SHEET.x, SHEET.y, SHEET.x + SHEET.w, SHEET.y + SHEET.h);
  g.addColorStop(0, rink.ice[0]);
  g.addColorStop(0.55, rink.ice[1]);
  g.addColorStop(1, rink.ice[2]);
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 14);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 14);
  ctx.clip();
  drawPebble(ctx, rink);
  drawIceScratches(ctx);
  drawHouse(ctx, rink, time);
  drawLines(ctx, rink);
  drawHack(ctx);
  // Cold sheen sweeping slowly across the sheet.
  const sheenX = SHEET.x + ((time * 26) % (SHEET.w + 500)) - 250;
  const sheen = ctx.createLinearGradient(sheenX, 0, sheenX + 340, 0);
  sheen.addColorStop(0, "rgba(255,255,255,0)");
  sheen.addColorStop(0.5, "rgba(255,255,255,.13)");
  sheen.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(SHEET.x, SHEET.y, SHEET.w, SHEET.h);
  ctx.restore();
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 14);
  ctx.strokeStyle = "rgba(255,255,255,.75)";
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawPebble(ctx, rink) {
  // Pebbled ice: thousands of frozen droplets catch the light.
  const rng = seededRandom(1234);
  for (let i = 0; i < 1500; i++) {
    const x = SHEET.x + rng() * SHEET.w;
    const y = SHEET.y + rng() * SHEET.h;
    const r = 0.8 + rng() * 1.9;
    ctx.fillStyle = rng() > 0.5
      ? "rgba(255,255,255,.34)" : "rgba(90,140,180,.20)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Faint skate arcs from warm-ups.
  ctx.strokeStyle = "rgba(255,255,255,.16)";
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 26; i++) {
    const x = SHEET.x + rng() * SHEET.w;
    const y = SHEET.y + rng() * SHEET.h;
    ctx.beginPath();
    ctx.arc(x, y, 24 + rng() * 90, rng() * 6.28, rng() * 2 + 0.4);
    ctx.stroke();
  }
}

function drawIceScratches(ctx) {
  const rng = seededRandom(99);
  ctx.strokeStyle = "rgba(70,110,150,.14)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 120; i++) {
    const x = SHEET.x + rng() * SHEET.w;
    const y = SHEET.y + rng() * SHEET.h;
    const len = 14 + rng() * 60;
    const a = (rng() - 0.5) * 0.35;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }
}

export function drawHouse(ctx, rink, time) {
  const rings = [
    { r: HOUSE.r, color: rink.ring[0] },
    { r: HOUSE.r * 0.66, color: rink.ring[1] },
    { r: HOUSE.r * 0.4, color: rink.ring[2] },
    { r: BUTTON_R, color: rink.ring[1] },
  ];
  for (const ring of rings) {
    ctx.beginPath();
    ctx.arc(HOUSE.x, HOUSE.y, ring.r, 0, Math.PI * 2);
    ctx.fillStyle = ring.color;
    ctx.globalAlpha = ring.color === "#ffffff" ? 0.92 : 0.88;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "rgba(20,40,70,.35)";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // The button breathes a soft halo so the eye finds it at a glance.
  const pulse = 0.16 + Math.sin(time * 2.4) * 0.06;
  const halo = ctx.createRadialGradient(
    HOUSE.x, HOUSE.y, 4, HOUSE.x, HOUSE.y, 74,
  );
  halo.addColorStop(0, `rgba(255,240,180,${pulse + 0.18})`);
  halo.addColorStop(1, "rgba(255,240,180,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(HOUSE.x, HOUSE.y, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = rink.ring[2];
  ctx.beginPath();
  ctx.arc(HOUSE.x, HOUSE.y, 7, 0, Math.PI * 2);
  ctx.fill();
}

function drawLines(ctx, rink) {
  ctx.save();
  // Centre line, tee line, hog lines, back line.
  ctx.strokeStyle = "rgba(30,64,110,.4)";
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(SHEET.x + 8, HOUSE.y);
  ctx.lineTo(SHEET.x + SHEET.w - 8, HOUSE.y);
  ctx.stroke();
  ctx.setLineDash([]);
  const lines = [
    { x: HOG_X, color: "#b91c1c", width: 5, label: "HOG" },
    { x: HOUSE.x, color: "rgba(30,64,110,.55)", width: 3, label: "" },
    { x: HOUSE.x + HOUSE.r + 34, color: "rgba(30,64,110,.55)", width: 3, label: "BACK" },
    { x: 252, color: "#b91c1c", width: 4, label: "" },
  ];
  for (const line of lines) {
    ctx.strokeStyle = line.color;
    ctx.lineWidth = line.width;
    ctx.beginPath();
    ctx.moveTo(line.x, SHEET.y + 6);
    ctx.lineTo(line.x, SHEET.y + SHEET.h - 6);
    ctx.stroke();
    if (line.label) {
      sans(ctx, line.label, line.x, SHEET.y + 22, 13, line.color, "center", 800);
    }
  }
  // Free guard zone shading between hog line and house.
  ctx.fillStyle = "rgba(245,197,66,.10)";
  ctx.fillRect(HOG_X, SHEET.y + 4, HOUSE.x - HOUSE.r - HOG_X, SHEET.h - 8);
  sans(ctx, "FREE GUARD ZONE", (HOG_X + HOUSE.x - HOUSE.r) / 2,
    SHEET.y + SHEET.h - 20, 12, "rgba(146,104,10,.85)", "center", 800);
  ctx.restore();
}

function drawHack(ctx) {
  ctx.save();
  ctx.fillStyle = "#334155";
  roundRect(ctx, HACK.x - 34, HACK.y - 30, 18, 60, 5);
  ctx.fill();
  ctx.fillStyle = "#64748b";
  roundRect(ctx, HACK.x - 30, HACK.y - 24, 10, 48, 4);
  ctx.fill();
  sans(ctx, "HACK", HACK.x - 25, HACK.y + 52, 12, "rgba(30,64,110,.8)", "center", 800);
  ctx.restore();
}

// ---------------------------------------------------------------- grooves
// The signature sight: glowing rails carved by earlier stones.
export function drawGrooves(ctx, field, time) {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const line of field.lines) {
    const pts = line.points;
    if (pts.length < 2) continue;
    const team = TEAMS[line.team];
    for (let pass = 0; pass < 3; pass++) {
      ctx.beginPath();
      let started = false;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        if (p.depth < 0.05) { started = false; continue; }
        if (!started) { ctx.moveTo(p.x, p.y); started = true; }
        else ctx.lineTo(p.x, p.y);
      }
      const avgDepth = line.depth;
      if (pass === 0) {
        ctx.strokeStyle = team.glow;
        ctx.lineWidth = 15 * avgDepth + 4;
        ctx.globalAlpha = 0.34 + Math.sin(time * 3) * 0.05;
      } else if (pass === 1) {
        ctx.strokeStyle = "rgba(255,255,255,.85)";
        ctx.lineWidth = 6.5 * avgDepth + 1.5;
        ctx.globalAlpha = 0.5;
      } else {
        ctx.strokeStyle = team.color;
        ctx.lineWidth = 2.6 * avgDepth + 0.8;
        ctx.globalAlpha = 0.9;
      }
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

// Brush trail: the polished ribbon sweeping leaves behind the stone.
export function drawBrushTrail(ctx, stone, time) {
  if (!stone || stone.trail.length < 2) return;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let pass = 0; pass < 2; pass++) {
    ctx.beginPath();
    stone.trail.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    if (pass === 0) {
      ctx.strokeStyle = "rgba(255,255,255,.5)";
      ctx.lineWidth = 26;
    } else {
      ctx.strokeStyle = "rgba(186,230,253,.75)";
      ctx.lineWidth = 13;
    }
    ctx.stroke();
  }
  // Sparkles where the broom polished hardest.
  const rng = seededRandom(stone.id * 17 + Math.floor(time * 8));
  ctx.fillStyle = "rgba(255,255,255,.95)";
  for (let i = 0; i < 16; i++) {
    const p = stone.trail[Math.floor(rng() * stone.trail.length)];
    if (!p) continue;
    const x = p.x + (rng() - 0.5) * 30;
    const y = p.y + (rng() - 0.5) * 30;
    const r = 1 + rng() * 2.4;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- stones
export function drawStone(ctx, stone, opts) {
  if (stone.removed) return;
  const team = TEAMS[stone.team];
  const o = opts || {};
  ctx.save();
  // Contact shadow, offset toward the lower right.
  ctx.fillStyle = "rgba(15,35,60,.34)";
  ctx.beginPath();
  ctx.ellipse(stone.x + 5, stone.y + 8, STONE_R + 3, STONE_R * 0.82, 0, 0, Math.PI * 2);
  ctx.fill();
  if (o.glow) {
    const halo = ctx.createRadialGradient(
      stone.x, stone.y, STONE_R * 0.4, stone.x, stone.y, STONE_R * 2.5,
    );
    halo.addColorStop(0, team.glow);
    halo.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(stone.x, stone.y, STONE_R * 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Granite body with a running band.
  const body = ctx.createRadialGradient(
    stone.x - 6, stone.y - 7, 3, stone.x, stone.y, STONE_R + 2,
  );
  body.addColorStop(0, "#f8fafc");
  body.addColorStop(0.45, "#cbd5e1");
  body.addColorStop(0.8, "#7d8aa0");
  body.addColorStop(1, "#475569");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, STONE_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(15,23,42,.55)";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Speckled granite.
  const rng = seededRandom(stone.id * 131);
  for (let i = 0; i < 26; i++) {
    const a = rng() * Math.PI * 2;
    const r = rng() * (STONE_R - 3);
    ctx.fillStyle = rng() > 0.5 ? "rgba(71,85,105,.5)" : "rgba(255,255,255,.55)";
    ctx.beginPath();
    ctx.arc(stone.x + Math.cos(a) * r, stone.y + Math.sin(a) * r, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
  // Coloured top disc and handle, rotating with the stone's turn.
  const top = ctx.createRadialGradient(
    stone.x - 4, stone.y - 5, 2, stone.x, stone.y, STONE_R * 0.78,
  );
  top.addColorStop(0, team.light);
  top.addColorStop(0.6, team.color);
  top.addColorStop(1, team.dark);
  ctx.fillStyle = top;
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, STONE_R * 0.76, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,.28)";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.save();
  ctx.translate(stone.x, stone.y);
  ctx.rotate(stone.angle);
  ctx.fillStyle = team.handle;
  roundRect(ctx, -11, -3.4, 22, 6.8, 3.4);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,.3)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = team.dark;
  ctx.beginPath();
  ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Specular kiss.
  ctx.fillStyle = "rgba(255,255,255,.75)";
  ctx.beginPath();
  ctx.ellipse(stone.x - 7, stone.y - 9, 5.5, 3.2, -0.6, 0, Math.PI * 2);
  ctx.fill();
  if (o.counting) {
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(stone.x, stone.y, STONE_R + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (o.label) {
    sans(ctx, o.label, stone.x, stone.y - STONE_R - 13, 13,
      "#0f2c4c", "center", 800);
  }
  ctx.restore();
}

export function drawStones(ctx, stones, countingIds, thrownId) {
  const sorted = [...stones].sort((a, b) => a.y - b.y);
  for (const s of sorted) {
    drawStone(ctx, s, {
      counting: countingIds && countingIds.has(s.id),
      glow: s.id === thrownId && s.moving,
    });
  }
}

// --------------------------------------------------------------- sweepers
// Two sweepers flank the moving stone, brooms blurring when sweeping.
export function drawSweepers(ctx, stone, sweeping, time, teamColor) {
  if (!stone || stone.removed || !stone.moving) return;
  const sp = Math.hypot(stone.vx, stone.vy);
  if (sp < 8) return;
  const ux = stone.vx / sp;
  const uy = stone.vy / sp;
  const px = -uy;
  const py = ux;
  for (const side of [-1, 1]) {
    const bx = stone.x + ux * 30 + px * side * 30;
    const by = stone.y + uy * 30 + py * side * 30;
    drawSweeper(ctx, bx, by, stone.x + ux * 22, stone.y + uy * 22,
      sweeping, time, side, teamColor);
  }
}

function drawSweeper(ctx, x, y, brushX, brushY, sweeping, time, side, coat) {
  ctx.save();
  const stride = Math.sin(time * (sweeping ? 17 : 9) + side * 2) * 7;
  // Shadow.
  ctx.fillStyle = "rgba(15,35,60,.3)";
  ctx.beginPath();
  ctx.ellipse(x + 3, y + 16, 15, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs in a skating stride.
  ctx.strokeStyle = "#1e293b";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y + 4);
  ctx.lineTo(x - 8 + stride, y + 20);
  ctx.moveTo(x, y + 4);
  ctx.lineTo(x + 9 - stride, y + 20);
  ctx.stroke();
  // Coat body leaning into the brush.
  const lean = sweeping ? 0.35 : 0.18;
  ctx.fillStyle = coat;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(side * lean * 0.4);
  roundRect(ctx, -10, -16, 20, 26, 8);
  ctx.fill();
  ctx.restore();
  // Head with team hat.
  ctx.fillStyle = "#e8b08a";
  ctx.beginPath();
  ctx.arc(x + side * 3, y - 24, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.arc(x + side * 3, y - 27, 8.4, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x + side * 3 - 9, y - 28, 18, 4);
  // Arms to the broom handle.
  ctx.strokeStyle = coat;
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(x, y - 10);
  ctx.lineTo((x + brushX) / 2, (y + brushY) / 2 - 4);
  ctx.lineTo(brushX, brushY);
  ctx.stroke();
  // Broom head: a blur of strokes when sweeping hard.
  const blur = sweeping ? 9 : 2;
  for (let i = -2; i <= 2; i++) {
    ctx.strokeStyle = i % 2 ? "#f59e0b" : "#d97706";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(brushX - 13 + i * blur * 0.4, brushY - 5 + i * 2);
    ctx.lineTo(brushX + 13 + i * blur * 0.4, brushY + 5 + i * 2);
    ctx.stroke();
  }
  if (sweeping) {
    ctx.fillStyle = "rgba(255,255,255,.8)";
    const rng = seededRandom(Math.floor(time * 24) + side * 50);
    for (let i = 0; i < 10; i++) {
      ctx.beginPath();
      ctx.arc(brushX + (rng() - 0.5) * 40, brushY + (rng() - 0.5) * 22,
        1 + rng() * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// The skip stands at the far end holding the broom as a target.
export function drawSkip(ctx, x, y, coat, time, holdingBroom) {
  ctx.save();
  ctx.fillStyle = "rgba(15,35,60,.3)";
  ctx.beginPath();
  ctx.ellipse(x + 3, y + 22, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#1e293b";
  ctx.lineWidth = 6.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y + 6);
  ctx.lineTo(x - 8, y + 24);
  ctx.moveTo(x, y + 6);
  ctx.lineTo(x + 8, y + 24);
  ctx.stroke();
  ctx.fillStyle = coat;
  roundRect(ctx, x - 11, y - 18, 22, 30, 9);
  ctx.fill();
  ctx.fillStyle = "#f0c297";
  ctx.beginPath();
  ctx.arc(x, y - 27, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.arc(x, y - 30, 9.4, Math.PI, Math.PI * 2);
  ctx.fill();
  if (holdingBroom) {
    const sway = Math.sin(time * 2) * 2;
    ctx.strokeStyle = "#92400e";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 8);
    ctx.lineTo(x - 30, y + 16 + sway);
    ctx.stroke();
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x - 40, y + 12 + sway);
    ctx.lineTo(x - 20, y + 20 + sway);
    ctx.stroke();
  }
  ctx.restore();
}

// ------------------------------------------------------------------- aim
export function drawAim(ctx, aim, prediction, time) {
  ctx.save();
  if (prediction && prediction.path.length > 1) {
    ctx.strokeStyle = "rgba(255,255,255,.92)";
    ctx.lineWidth = 3.5;
    ctx.setLineDash([2, 11]);
    ctx.lineCap = "round";
    ctx.beginPath();
    prediction.path.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
    ctx.setLineDash([]);
    // Ghost stone where the prediction comes to rest.
    const end = prediction.path[prediction.path.length - 1];
    if (end.x <= 1218 && end.y >= 130 && end.y <= 582) {
      ctx.globalAlpha = 0.55;
      drawStone(ctx, {
        id: 424242, team: aim.team, x: end.x, y: end.y,
        angle: time * 1.2, removed: false,
      }, {});
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(end.x, end.y, STONE_R + 8 + Math.sin(time * 5) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // Broom target marker at the aim point.
  const ax = aim.x;
  const ay = aim.y;
  ctx.strokeStyle = "#dc2626";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(ax, ay, 15, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(ax - 22, ay);
  ctx.lineTo(ax - 8, ay);
  ctx.moveTo(ax + 8, ay);
  ctx.lineTo(ax + 22, ay);
  ctx.moveTo(ax, ay - 22);
  ctx.lineTo(ax, ay - 8);
  ctx.moveTo(ax, ay + 8);
  ctx.lineTo(ax, ay + 22);
  ctx.stroke();
  ctx.restore();
}

// -------------------------------------------------------------- particles
export class Particles {
  constructor() {
    this.items = [];
  }

  burst(x, y, count, color, speed, life, gravity) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (0.3 + Math.random() * 0.7) * (speed || 120);
      this.items.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 30,
        life: (life || 0.7) * (0.6 + Math.random() * 0.7),
        age: 0,
        color: color || "#ffffff",
        size: 1.6 + Math.random() * 3,
        gravity: gravity === undefined ? 160 : gravity,
      });
    }
    if (this.items.length > 700) {
      this.items.splice(0, this.items.length - 700);
    }
  }

  spray(x, y, dirX, dirY, count) {
    for (let i = 0; i < count; i++) {
      const spread = (Math.random() - 0.5) * 0.9;
      const cos = Math.cos(spread);
      const sin = Math.sin(spread);
      const vx = (dirX * cos - dirY * sin) * (60 + Math.random() * 130);
      const vy = (dirX * sin + dirY * cos) * (60 + Math.random() * 130);
      this.items.push({
        x, y, vx, vy, life: 0.5 + Math.random() * 0.4, age: 0,
        color: "#e0f2fe", size: 1.4 + Math.random() * 2.4, gravity: 120,
      });
    }
  }

  confetti(x, y, count) {
    const colors = ["#e23b3b", "#f2c230", "#38bdf8", "#4ade80", "#c084fc"];
    for (let i = 0; i < count; i++) {
      this.items.push({
        x: x + (Math.random() - 0.5) * 260,
        y: y + (Math.random() - 0.5) * 40,
        vx: (Math.random() - 0.5) * 90,
        vy: -60 - Math.random() * 130,
        life: 1.6 + Math.random(), age: 0,
        color: colors[i % colors.length],
        size: 3 + Math.random() * 4, gravity: 190,
      });
    }
  }

  update(dt) {
    for (const p of this.items) {
      p.age += dt;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - dt * 0.6;
    }
    this.items = this.items.filter((p) => p.age < p.life);
  }

  draw(ctx) {
    ctx.save();
    for (const p of this.items) {
      ctx.globalAlpha = clamp(1 - p.age / p.life, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

// ------------------------------------------------------------- scoreboard
// The classic curling scoreboard: ends across the top, a peg per end,
// hammer marked, totals on the right. Always on screen during play.
export function drawScoreboard(ctx, match, skip, x, y) {
  const ends = match.endsTotal;
  const cellW = ends > 8 ? 34 : 40;
  const w = 118 + ends * cellW + 64;
  const h = 92;
  panel(ctx, x, y, w, h, "rgba(8,28,48,.88)", "rgba(250,204,21,.65)");
  sans(ctx, "END", x + 16, y + 20, 12, "#facc15", "left", 800);
  for (let e = 0; e < ends; e++) {
    const cx = x + 118 + e * cellW + cellW / 2;
    const current = e === match.endIndex;
    if (current) {
      ctx.fillStyle = "rgba(250,204,21,.22)";
      roundRect(ctx, cx - cellW / 2 + 2, y + 8, cellW - 4, h - 16, 7);
      ctx.fill();
    }
    sans(ctx, String(e + 1), cx, y + 20, 13,
      current ? "#facc15" : "#cbd5e1", "center", 800);
  }
  sans(ctx, "TOTAL", x + 118 + ends * cellW + 32, y + 20, 12, "#facc15", "center", 800);
  const names = ["YOU", skip.name.split(" ")[0].toUpperCase()];
  for (let team = 0; team < 2; team++) {
    const ry = y + 48 + team * 30;
    ctx.fillStyle = TEAMS[team].color;
    ctx.beginPath();
    ctx.arc(x + 24, ry, 9, 0, Math.PI * 2);
    ctx.fill();
    sans(ctx, names[team], x + 40, ry, 15, "#ffffff", "left", 800);
    if (match.hammer === team) {
      // The hammer: last stone of the end.
      sans(ctx, "🔨", x + 96, ry, 15, "#facc15", "center", 800);
    }
    let total = 0;
    for (let e = 0; e < ends; e++) {
      const cx = x + 118 + e * cellW + cellW / 2;
      const v = match.endScores[e] ? match.endScores[e][team] : null;
      if (v !== null && v !== undefined) {
        total += v;
        sans(ctx, v === 0 ? "–" : String(v), cx, ry, 17,
          v > 0 ? "#ffffff" : "#7d8aa0", "center", 800);
      } else {
        sans(ctx, "·", cx, ry, 15, "#475569", "center", 700);
      }
    }
    sans(ctx, String(total), x + 118 + ends * cellW + 32, ry, 22,
      "#facc15", "center", 900);
  }
  return { w, h };
}

export function drawStonesRemaining(ctx, match, x, y) {
  // Eight little stones per team; spent ones fade.
  for (let team = 0; team < 2; team++) {
    const thrown = match.thrownCount[team];
    for (let i = 0; i < 8; i++) {
      const cx = x + i * 24;
      const cy = y + team * 22;
      ctx.save();
      ctx.globalAlpha = i < thrown ? 0.22 : 1;
      ctx.fillStyle = TEAMS[team].color;
      ctx.beginPath();
      ctx.arc(cx, cy, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.8)";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = TEAMS[team].handle;
      roundRect(ctx, cx - 6, cy - 2, 12, 4, 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

export function drawBanner(ctx, title, subtitle, alpha) {
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  panel(ctx, W / 2 - 340, 236, 680, 150, "rgba(8,28,48,.92)", "rgba(250,204,21,.8)");
  text(ctx, title, W / 2, 292, 52, "#ffffff", "center", 900);
  if (subtitle) sans(ctx, subtitle, W / 2, 342, 21, "#fde68a", "center", 700);
  ctx.restore();
}

export function drawCallout(ctx, callText, team, alpha) {
  if (!callText) return;
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  const w = Math.max(280, callText.length * 13.5 + 60);
  panel(ctx, W / 2 - w / 2, 540, w, 52,
    team === 0 ? "rgba(127,29,29,.92)" : "rgba(113,63,18,.92)",
    "rgba(255,255,255,.55)");
  sans(ctx, callText, W / 2, 567, 24, "#ffffff", "center", 900);
  ctx.restore();
}

export function countingStoneIds(stones, score) {
  const ids = new Set();
  if (score && score.counting) {
    for (const s of score.counting) ids.add(s.id);
  }
  return ids;
}

export function nearestStoneLabel(stones) {
  const live = stones.filter((s) => !s.removed && isInHouse(s));
  if (!live.length) return "";
  live.sort((a, b) => distanceToButton(a) - distanceToButton(b));
  const best = live[0];
  return `${TEAMS[best.team].short} sits shot rock`;
}
