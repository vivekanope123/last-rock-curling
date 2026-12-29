// Screens around the match: title, the ladder map of rinks,
// how-to-play, pause and results. Buttons register hit-boxes that
// the main loop tests against mouse clicks.
import {
  W, H, RINKS, SKIPS, DIFFICULTIES, SHOT_TYPES, TUTORIAL,
  ACHIEVEMENTS, clamp, seededRandom,
} from "./config.js";
import {
  panel, text, sans, roundRect, drawStone, drawSkip,
} from "./render.js";
import {
  MAP_NODES, mapRoadPoints, rinkState, totalStars, trophyLine,
  scoreboardModel,
} from "./campaign.js";

export class Buttons {
  constructor() {
    this.items = [];
  }

  clear() {
    this.items = [];
  }

  add(id, x, y, w, h, label, opts) {
    const o = opts || {};
    this.items.push({ id, x, y, w, h, label, data: o.data });
    return { x, y, w, h };
  }

  hit(mx, my) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const b = this.items[i];
      if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) {
        return b;
      }
    }
    return null;
  }

  drawButton(ctx, id, x, y, w, h, label, opts) {
    const o = opts || {};
    this.add(id, x, y, w, h, label, o);
    const hover = o.hover;
    ctx.save();
    ctx.shadowColor = "rgba(4,20,38,.5)";
    ctx.shadowBlur = hover ? 16 : 8;
    ctx.shadowOffsetY = 4;
    roundRect(ctx, x, y, w, h, 13);
    const g = ctx.createLinearGradient(x, y, x, y + h);
    if (o.disabled) {
      g.addColorStop(0, "#475569");
      g.addColorStop(1, "#334155");
    } else if (o.primary) {
      g.addColorStop(0, hover ? "#f87171" : "#e23b3b");
      g.addColorStop(1, hover ? "#dc2626" : "#b91c1c");
    } else if (o.gold) {
      g.addColorStop(0, hover ? "#fde68a" : "#facc15");
      g.addColorStop(1, hover ? "#f59e0b" : "#d97706");
    } else {
      g.addColorStop(0, hover ? "#2c5f8a" : "#1d4a70");
      g.addColorStop(1, hover ? "#1d4a70" : "#123653");
    }
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
    roundRect(ctx, x, y, w, h, 13);
    ctx.strokeStyle = o.disabled
      ? "rgba(148,163,184,.4)" : "rgba(255,255,255,.65)";
    ctx.lineWidth = 2;
    ctx.stroke();
    sans(ctx, label, x + w / 2, y + h / 2 + 1, o.size || 20,
      o.disabled ? "#94a3b8" : o.gold ? "#451a03" : "#ffffff",
      "center", 900);
  }
}

function winterSky(ctx, time, boss) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  if (boss) {
    g.addColorStop(0, "#1e1b4b");
    g.addColorStop(0.6, "#312e81");
    g.addColorStop(1, "#0f2c4c");
  } else {
    g.addColorStop(0, "#0b2748");
    g.addColorStop(0.6, "#155e86");
    g.addColorStop(1, "#7fb8d8");
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Stars.
  const rng = seededRandom(4242);
  ctx.fillStyle = "rgba(255,255,255,.85)";
  for (let i = 0; i < 130; i++) {
    const x = rng() * W;
    const y = rng() * 330;
    const tw = 0.5 + Math.sin(time * 2 + i) * 0.5;
    ctx.globalAlpha = 0.35 + tw * 0.6;
    ctx.beginPath();
    ctx.arc(x, y, 1 + rng() * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Moon.
  const moon = ctx.createRadialGradient(1120, 92, 8, 1120, 92, 90);
  moon.addColorStop(0, "rgba(254,249,195,.95)");
  moon.addColorStop(0.35, "rgba(254,249,195,.35)");
  moon.addColorStop(1, "rgba(254,249,195,0)");
  ctx.fillStyle = moon;
  ctx.fillRect(1000, 0, 260, 220);
  ctx.fillStyle = "#fef9c3";
  ctx.beginPath();
  ctx.arc(1120, 92, 34, 0, Math.PI * 2);
  ctx.fill();
  // Aurora ribbons.
  for (let band = 0; band < 3; band++) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 24) {
      const y = 70 + band * 34 +
        Math.sin(x * 0.008 + time * 0.7 + band * 1.7) * 26;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = band === 1
      ? "rgba(74,222,128,.20)" : "rgba(56,189,248,.16)";
    ctx.lineWidth = 26 - band * 5;
    ctx.stroke();
  }
  // Snow hills and pines.
  ctx.fillStyle = "#e8f4fb";
  ctx.beginPath();
  ctx.moveTo(0, 560);
  for (let x = 0; x <= W; x += 40) {
    ctx.lineTo(x, 548 + Math.sin(x * 0.006 + 2) * 34);
  }
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();
  const pineRng = seededRandom(88);
  for (let i = 0; i < 34; i++) {
    const x = pineRng() * W;
    const y = 520 + pineRng() * 130;
    const s = 0.6 + pineRng() * 1.1;
    drawPine(ctx, x, y, s);
  }
  drawSnowfall(ctx, time);
}

function drawPine(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = "#5b4632";
  ctx.fillRect(-3, 0, 6, 16);
  for (let tier = 0; tier < 3; tier++) {
    const w = 34 - tier * 8;
    const top = -52 + tier * 18;
    ctx.fillStyle = tier % 2 ? "#166534" : "#14532d";
    ctx.beginPath();
    ctx.moveTo(-w / 2, top + 26);
    ctx.lineTo(0, top);
    ctx.lineTo(w / 2, top + 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.75)";
    ctx.beginPath();
    ctx.moveTo(-w / 4, top + 13);
    ctx.lineTo(0, top);
    ctx.lineTo(w / 4, top + 13);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawSnowfall(ctx, time) {
  const rng = seededRandom(2026);
  ctx.fillStyle = "rgba(255,255,255,.9)";
  for (let i = 0; i < 90; i++) {
    const baseX = rng() * W;
    const speed = 18 + rng() * 34;
    const y = (rng() * H + time * speed) % H;
    const x = baseX + Math.sin(time * 1.3 + i * 2.1) * 16;
    ctx.globalAlpha = 0.35 + rng() * 0.55;
    ctx.beginPath();
    ctx.arc(x, y, 1.2 + rng() * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ------------------------------------------------------------------ title
export function drawTitle(ctx, state, buttons, mouse) {
  winterSky(ctx, state.time, false);
  // A hero stone riding a glowing groove across the title.
  ctx.save();
  ctx.strokeStyle = "rgba(255,92,72,.65)";
  ctx.lineWidth = 17;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(90, 470);
  ctx.bezierCurveTo(420, 380, 760, 520, 1120, 402);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,.9)";
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = "#e23b3b";
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.restore();
  const t = (state.time * 0.09) % 1;
  const hx = 90 + (1120 - 90) * t;
  const hy = 470 - Math.sin(t * Math.PI) * 46 - t * 40;
  drawStone(ctx, {
    id: 777, team: 0, x: hx, y: hy,
    angle: state.time * 2.2, removed: false,
  }, { glow: true });
  drawStone(ctx, {
    id: 778, team: 1, x: 1032, y: 392, angle: 0.6, removed: false,
  }, { glow: true });
  // House rings behind the rival stone.
  ctx.save();
  ctx.globalAlpha = 0.9;
  const rings = [[96, "#2b6cb0"], [64, "#ffffff"], [38, "#c53030"], [17, "#ffffff"]];
  for (const [r, c] of rings) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(1032, 392, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  drawStone(ctx, {
    id: 778, team: 1, x: 1032, y: 392, angle: 0.6, removed: false,
  }, { glow: true });

  text(ctx, "LAST ROCK", W / 2, 168, 104, "#ffffff", "center", 900);
  ctx.save();
  ctx.shadowColor = "rgba(250,204,21,.8)";
  ctx.shadowBlur = 22;
  text(ctx, "LAST ROCK", W / 2, 168, 104, "rgba(255,255,255,.0)", "center", 900);
  ctx.restore();
  sans(ctx, "Every stone carves a groove. The next stone falls in and steers.",
    W / 2, 238, 26, "#fde68a", "center", 800);
  sans(ctx, "Sweep to melt the groove flat — or ride the rail into the house.",
    W / 2, 272, 21, "#e0f2fe", "center", 700);

  const bx = W / 2 - 170;
  const hover = (id) => {
    const b = buttons.items.find((i) => i.id === id);
    return b && mouse.x >= b.x && mouse.x <= b.x + b.w &&
      mouse.y >= b.y && mouse.y <= b.y + b.h;
  };
  buttons.drawButton(ctx, "play", bx, 330, 340, 64,
    state.save.unlocked > 1 ? "CONTINUE THE LADDER" : "PLAY THE LADDER",
    { primary: true, size: 24, hover: hover("play") });
  buttons.drawButton(ctx, "quick", bx, 408, 164, 52, "QUICK MATCH",
    { hover: hover("quick") });
  buttons.drawButton(ctx, "how", bx + 176, 408, 164, 52, "HOW TO PLAY",
    { hover: hover("how") });
  // Difficulty selector.
  sans(ctx, "DIFFICULTY", W / 2, 492, 14, "#bae6fd", "center", 800);
  DIFFICULTIES.forEach((d, i) => {
    const x = W / 2 - 255 + i * 176;
    const active = state.difficulty.id === d.id;
    buttons.drawButton(ctx, `diff:${d.id}`, x, 512, 164, 46, d.name,
      { gold: active, size: 17, hover: hover(`diff:${d.id}`) });
  });
  sans(ctx, state.difficulty.blurb, W / 2, 582, 17, "#e0f2fe", "center", 700);
  const stars = totalStars(state.save);
  sans(ctx,
    `★ ${stars} / 24   ·   ${state.save.wins} wins   ·   ${trophyLine(state.save)}`,
    W / 2, 624, 18, "#ffffff", "center", 800);
  sans(ctx, "Mouse aim · 1-6 shots · Enter throw · HOLD Space to sweep · M mute",
    W / 2, 668, 16, "rgba(224,242,254,.85)", "center", 700);
}

// -------------------------------------------------------------------- map
export function drawMap(ctx, state, buttons, mouse) {
  winterSky(ctx, state.time, state.save.unlocked >= RINKS.length);
  text(ctx, "THE LADDER OF RINKS", W / 2, 74, 46, "#ffffff", "center", 900);
  sans(ctx, "Beat each skip to open the next sheet. Vera Last waits at the top.",
    W / 2, 116, 19, "#fde68a", "center", 700);
  // The winding road.
  const road = mapRoadPoints();
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(91,70,50,.85)";
  ctx.lineWidth = 15;
  ctx.beginPath();
  road.forEach((p, i) => {
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,.75)";
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 14]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  RINKS.forEach((rink, i) => {
    const node = MAP_NODES[i];
    const st = rinkState(state.save, i);
    const skip = SKIPS[i];
    const selected = state.mapIndex === i;
    buttons.add(`rink:${i}`, node.x - 46, node.y - 46, 92, 92, rink.name,
      { data: i });
    ctx.save();
    if (selected) {
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(node.x, node.y, 50 + Math.sin(state.time * 5) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Rink building: a little hall with a coloured roof.
    ctx.fillStyle = st === "locked" ? "#64748b" : "#f8fafc";
    roundRect(ctx, node.x - 38, node.y - 16, 76, 44, 7);
    ctx.fill();
    ctx.fillStyle = st === "locked" ? "#475569" : rink.banner;
    ctx.beginPath();
    ctx.moveTo(node.x - 46, node.y - 14);
    ctx.lineTo(node.x, node.y - 44);
    ctx.lineTo(node.x + 46, node.y - 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.9)";
    ctx.beginPath();
    ctx.moveTo(node.x - 20, node.y - 29);
    ctx.lineTo(node.x, node.y - 44);
    ctx.lineTo(node.x + 20, node.y - 29);
    ctx.closePath();
    ctx.fill();
    // Door and glowing windows.
    ctx.fillStyle = "#5b4632";
    roundRect(ctx, node.x - 8, node.y + 2, 16, 26, 4);
    ctx.fill();
    ctx.fillStyle = st === "locked" ? "#334155" : "#fde68a";
    ctx.fillRect(node.x - 30, node.y - 4, 13, 13);
    ctx.fillRect(node.x + 17, node.y - 4, 13, 13);
    if (rink.boss) {
      sans(ctx, "👑", node.x, node.y - 62, 30, "#facc15", "center", 900);
    }
    if (st === "locked") {
      sans(ctx, "🔒", node.x, node.y + 8, 26, "#ffffff", "center", 900);
    }
    const stars = state.save.stars[rink.id] || 0;
    sans(ctx, "★★★".slice(0, stars) + "☆☆☆".slice(0, 3 - stars),
      node.x, node.y + 46, 19, "#f59e0b", "center", 900);
    ctx.fillStyle = "rgba(8,28,48,.78)";
    roundRect(ctx, node.x - 82, node.y + 56, 164, 42, 9);
    ctx.fill();
    sans(ctx, rink.name, node.x, node.y + 70, 15, "#ffffff", "center", 900);
    sans(ctx, `${rink.town} · ${rink.ends} ends`, node.x, node.y + 88, 12,
      "#bae6fd", "center", 700);
    ctx.restore();
    void skip;
  });
  // Selected rink card.
  const i = state.mapIndex;
  const rink = RINKS[i];
  const skip = SKIPS[i];
  const st = rinkState(state.save, i);
  panel(ctx, 330, 600, 620, 104, "rgba(8,28,48,.93)", "rgba(250,204,21,.7)");
  drawSkip(ctx, 386, 656, skip.coat, state.time, true);
  text(ctx, `${rink.name} — ${skip.name}`, 430, 630, 24, "#ffffff", "left", 900);
  sans(ctx, `${skip.title} · ${rink.ends} ends`,
    430, 658, 16, "#fde68a", "left", 700);
  sans(ctx, rink.note, 430, 684, 15, "#bae6fd", "left", 700);
  buttons.drawButton(ctx, "start-match", 1010, 616, 216, 62,
    st === "locked" ? "LOCKED" : rink.boss ? "FACE VERA LAST" : "PLAY THIS RINK",
    { primary: st !== "locked", disabled: st === "locked", size: 19 });
  buttons.drawButton(ctx, "back", 40, 616, 150, 54, "← TITLE", { size: 18 });
  void mouse;
}

// -------------------------------------------------------------------- how
export function drawHow(ctx, state, buttons) {
  winterSky(ctx, state.time, false);
  panel(ctx, 190, 56, 900, 608, "rgba(8,28,48,.94)", "rgba(250,204,21,.7)");
  text(ctx, "HOW TO PLAY", W / 2, 108, 44, "#ffffff", "center", 900);
  sans(ctx, "Real curling — with one rule the ice invented itself.",
    W / 2, 146, 19, "#fde68a", "center", 700);
  TUTORIAL.forEach((line, i) => {
    sans(ctx, `${i + 1}.`, 268, 192 + i * 34, 19, "#facc15", "center", 900);
    sans(ctx, line, 296, 192 + i * 34, 19, "#e2e8f0", "left", 700);
  });
  const y0 = 192 + TUTORIAL.length * 34 + 22;
  sans(ctx, "THE SIX SHOTS", W / 2, y0, 16, "#facc15", "center", 900);
  SHOT_TYPES.forEach((shot, i) => {
    const x = 252 + (i % 3) * 272;
    const y = y0 + 34 + Math.floor(i / 3) * 56;
    ctx.fillStyle = "rgba(255,255,255,.08)";
    roundRect(ctx, x, y, 256, 48, 10);
    ctx.fill();
    sans(ctx, `${shot.key}  ${shot.name}`, x + 14, y + 16, 17, "#ffffff", "left", 900);
    sans(ctx, shot.blurb, x + 14, y + 36, 13, "#bae6fd", "left", 700);
  });
  buttons.drawButton(ctx, "back", W / 2 - 110, 612, 220, 50, "← BACK",
    { primary: true, size: 19 });
}

// ---------------------------------------------------------------- results
export function drawResults(ctx, state, buttons) {
  winterSky(ctx, state.time, state.match.rink.boss);
  const match = state.match;
  const rows = scoreboardModel(match);
  const won = rows[0].total > rows[1].total;
  const tied = rows[0].total === rows[1].total;
  panel(ctx, 290, 70, 700, 540, "rgba(8,28,48,.95)", "rgba(250,204,21,.8)");
  text(ctx, tied ? "A DRAWN MATCH" : won ? "YOU TAKE THE RINK" : "THE SKIP HOLDS",
    W / 2, 138, 44, "#ffffff", "center", 900);
  sans(ctx, `${match.rink.name} · ${match.skip.name}, ${match.skip.title}`,
    W / 2, 182, 19, "#fde68a", "center", 700);
  text(ctx, `${rows[0].total} — ${rows[1].total}`, W / 2, 252, 76,
    won ? "#4ade80" : tied ? "#facc15" : "#f87171", "center", 900);
  // End-by-end table.
  const cellW = Math.min(52, 520 / match.endsTotal);
  const x0 = W / 2 - (cellW * match.endsTotal) / 2;
  for (let e = 0; e < match.endsTotal; e++) {
    sans(ctx, String(e + 1), x0 + e * cellW + cellW / 2, 318, 15,
      "#94a3b8", "center", 800);
  }
  rows.forEach((row, team) => {
    const y = 356 + team * 44;
    sans(ctx, team === 0 ? "YOU" : match.skip.name.split(" ")[0].toUpperCase(),
      x0 - 18, y, 17, "#ffffff", "right", 900);
    row.cells.forEach((v, e) => {
      sans(ctx, v === null ? "·" : v === 0 ? "–" : String(v),
        x0 + e * cellW + cellW / 2, y, 20,
        v > 0 ? "#facc15" : "#94a3b8", "center", 900);
    });
  });
  const changes = state.matchChanges || {};
  let note = tied
    ? "Level after the last end. Play it again, skip."
    : won
      ? changes.champion
        ? "Vera Last beaten. The groove is yours now, champion."
        : changes.newUnlock
          ? "A new rink opens on the ladder."
          : "The sheet is yours. Again, or climb?"
      : `“${match.skip.line}”`;
  sans(ctx, note, W / 2, 462, 19, "#e0f2fe", "center", 700);
  if (won && changes.stars) {
    sans(ctx, "★".repeat(changes.stars) + "☆".repeat(3 - changes.stars),
      W / 2, 500, 34, "#f59e0b", "center", 900);
  }
  buttons.drawButton(ctx, "rematch", W / 2 - 330, 532, 200, 56, "REMATCH",
    { size: 19 });
  buttons.drawButton(ctx, "to-map", W / 2 - 110, 532, 220, 56, "LADDER MAP",
    { primary: true, size: 19 });
  buttons.drawButton(ctx, "to-title", W / 2 + 130, 532, 200, 56, "TITLE",
    { size: 19 });
}

export function drawAchievements(ctx, state, buttons) {
  winterSky(ctx, state.time, false);
  panel(ctx, 290, 70, 700, 540, "rgba(8,28,48,.95)", "rgba(250,204,21,.7)");
  text(ctx, "TROPHY SHELF", W / 2, 130, 42, "#ffffff", "center", 900);
  ACHIEVEMENTS.forEach((a, i) => {
    const got = !!state.save.achievements[a.id];
    const y = 196 + i * 46;
    sans(ctx, got ? "🏆" : "·", 380, y, 24, "#facc15", "center", 900);
    sans(ctx, a.name, 420, y - 8, 20, got ? "#ffffff" : "#64748b", "left", 900);
    sans(ctx, a.note, 420, y + 14, 15, got ? "#bae6fd" : "#475569", "left", 700);
  });
  buttons.drawButton(ctx, "back", W / 2 - 110, 556, 220, 50, "← BACK",
    { primary: true, size: 19 });
}

export function drawPause(ctx, state, buttons) {
  ctx.fillStyle = "rgba(4,16,30,.72)";
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 240, 170, 480, 380, "rgba(8,28,48,.96)",
    "rgba(250,204,21,.7)");
  text(ctx, "PAUSED", W / 2, 232, 46, "#ffffff", "center", 900);
  sans(ctx, `${state.match.rink.name} · End ${state.match.endIndex + 1} of ${state.match.endsTotal}`,
    W / 2, 278, 18, "#fde68a", "center", 700);
  buttons.drawButton(ctx, "resume", W / 2 - 150, 316, 300, 56, "RESUME",
    { primary: true, size: 20 });
  buttons.drawButton(ctx, "restart-match", W / 2 - 150, 386, 300, 52,
    "RESTART MATCH", { size: 18 });
  buttons.drawButton(ctx, "quit-map", W / 2 - 150, 452, 300, 52,
    "QUIT TO LADDER", { size: 18 });
}

export function drawToast(ctx, toast, time) {
  if (!toast) return;
  const age = time - toast.born;
  const alpha = clamp(Math.min(age * 4, (3.6 - age) * 2), 0, 1);
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const w = Math.max(360, toast.text.length * 11 + 70);
  panel(ctx, W / 2 - w / 2, 128, w, 54, "rgba(69,26,3,.94)",
    "rgba(250,204,21,.85)");
  sans(ctx, toast.text, W / 2, 156, 20, "#fef3c7", "center", 900);
  ctx.restore();
}
