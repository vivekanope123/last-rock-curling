// In-match controls drawn under the sheet: shot choice, weight,
// curl handle, throw and sweep. Mouse and keyboard both drive them.
import {
  W, H, SHOT_TYPES, TEAMS, clamp,
} from "./config.js";
import { panel, sans, roundRect, drawStonesRemaining } from "./render.js";

export const CONTROL_Y = 604;
export const WEIGHT_MIN = 210;
export const WEIGHT_MAX = 560;

export function weightLabel(weight) {
  if (weight < 255) return "Guard weight";
  if (weight < 300) return "Draw weight";
  if (weight < 345) return "Hack weight";
  if (weight < 405) return "Firm takeout";
  if (weight < 475) return "Peel weight";
  return "Blast weight";
}

export function curlLabel(curl) {
  if (curl < -0.55) return "In-turn, big bend";
  if (curl < -0.15) return "In-turn";
  if (curl <= 0.15) return "Nearly straight";
  if (curl < 0.55) return "Out-turn";
  return "Out-turn, big bend";
}

// Draws the whole control bar and registers its buttons.
// state.aim: { shotId, weight, curl, x, y, team }
export function drawControls(ctx, state, buttons) {
  const match = state.match;
  panel(ctx, 28, CONTROL_Y, W - 56, 104, "rgba(8,28,48,.90)",
    "rgba(148,197,255,.45)");
  const aiming = state.phase === "aim";
  const sliding = state.phase === "slide";
  // Whose stone, and what the end needs.
  const turnTeam = match.turnTeam;
  ctx.fillStyle = TEAMS[turnTeam].color;
  ctx.beginPath();
  ctx.arc(66, CONTROL_Y + 34, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = TEAMS[turnTeam].handle;
  roundRect(ctx, 56, CONTROL_Y + 31, 20, 6, 3);
  ctx.fill();
  const headline = aiming
    ? `Your stone · End ${match.endIndex + 1} · Hammer ${match.hammer === 0 ? "YOU" : match.skip.name.split(" ")[0].toUpperCase()}`
    : sliding
      ? match.turnTeam === 0
        ? "HOLD Space to SWEEP!"
        : `${match.skip.name.split(" ")[0]} is playing…`
      : state.phase === "endbreak"
        ? "End complete — counting."
        : "…";
  sans(ctx, headline, 92, CONTROL_Y + 26, 19, "#ffffff", "left", 900);
  sans(ctx, state.endRead || "", 92, CONTROL_Y + 52, 14, "#bae6fd", "left", 700);
  drawStonesRemaining(ctx, match, 100, CONTROL_Y + 72);
  if (!aiming) {
    if (sliding && match.turnTeam === 0) {
      sans(ctx, "Sweeping melts the groove flat — farther, straighter.",
        428, CONTROL_Y + 40, 19, "#fde68a", "left", 800);
      ctx.fillStyle = "rgba(255,255,255,.16)";
      roundRect(ctx, 428, CONTROL_Y + 66, 560, 12, 6);
      ctx.fill();
      ctx.fillStyle = "#facc15";
      roundRect(ctx, 428, CONTROL_Y + 66, 560 * clamp(state.sweepHeat, 0, 1), 12, 6);
      ctx.fill();
      buttons.drawButton(ctx, "sweep", 1106, CONTROL_Y + 14, 128, 76,
        state.sweeping ? "SWEEPING!" : "HOLD: SWEEP",
        { gold: state.sweeping, size: 18 });
    } else if (sliding) {
      sans(ctx, "Watch the groove steer it — every old line is still playing.",
        428, CONTROL_Y + 52, 19, "#fde68a", "left", 800);
    }
    return;
  }

  // Six shot buttons.
  SHOT_TYPES.forEach((shot, i) => {
    const x = 428 + i * 104;
    const active = state.aim.shotId === shot.id;
    buttons.drawButton(ctx, `shot:${shot.id}`, x, CONTROL_Y + 14, 96, 44,
      `${shot.key} ${shot.name}`,
      { gold: active, size: 15, disabled: !aiming });
  });
  const shot = SHOT_TYPES.find((s) => s.id === state.aim.shotId);
  if (shot) {
    sans(ctx, shot.blurb, 428, CONTROL_Y + 68, 14, "#fde68a", "left", 700);
  }

  drawWeightSlider(ctx, state, buttons, aiming);
  drawCurlDial(ctx, state, buttons, aiming);

  buttons.drawButton(ctx, "throw", 1106, CONTROL_Y + 14, 128, 76,
    "THROW ⏎", { primary: true, size: 22 });
}

function drawWeightSlider(ctx, state, buttons, aiming) {
  const x = 428;
  const y = CONTROL_Y + 88;
  const w = 372;
  sans(ctx, `WEIGHT ${weightLabel(state.aim.weight)}`, x, y, 12,
    "#bae6fd", "left", 800);
  const trackY = y;
  ctx.fillStyle = "rgba(255,255,255,.18)";
  roundRect(ctx, x + 150, trackY - 5, w - 150, 10, 5);
  ctx.fill();
  const t = (state.aim.weight - WEIGHT_MIN) / (WEIGHT_MAX - WEIGHT_MIN);
  const grad = ctx.createLinearGradient(x + 150, 0, x + w, 0);
  grad.addColorStop(0, "#38bdf8");
  grad.addColorStop(0.55, "#4ade80");
  grad.addColorStop(0.82, "#facc15");
  grad.addColorStop(1, "#ef4444");
  ctx.fillStyle = grad;
  roundRect(ctx, x + 150, trackY - 5, (w - 150) * clamp(t, 0, 1), 10, 5);
  ctx.fill();
  const knobX = x + 150 + (w - 150) * clamp(t, 0, 1);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(knobX, trackY, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#0f2c4c";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  if (aiming) {
    buttons.add("weight-track", x + 140, trackY - 14, w - 130, 28, "weight");
  }
  state.weightTrack = { x: x + 150, w: w - 150 };
}

function drawCurlDial(ctx, state, buttons, aiming) {
  const cx = 880;
  const cy = CONTROL_Y + 78;
  sans(ctx, `HANDLE ${curlLabel(state.aim.curl)}`, cx + 44, cy - 12, 13,
    "#bae6fd", "left", 800);
  // Dial: a stone top with the handle rotated by the chosen turn.
  ctx.fillStyle = "#e23b3b";
  ctx.beginPath();
  ctx.arc(cx, cy + 6, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(cx, cy + 6);
  ctx.rotate(state.aim.curl * 1.15);
  ctx.fillStyle = "#ffd9d2";
  roundRect(ctx, -13, -3.5, 26, 7, 3.5);
  ctx.fill();
  ctx.restore();
  // Bend arrow showing which way the stone will curl.
  const dir = state.aim.curl >= 0 ? 1 : -1;
  const bend = Math.abs(state.aim.curl);
  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx + 44, cy + 16);
  ctx.quadraticCurveTo(
    cx + 92, cy + 16,
    cx + 118, cy + 16 + dir * (6 + bend * 16),
  );
  ctx.stroke();
  if (aiming) {
    buttons.drawButton(ctx, "curl-left", cx - 58, cy - 12, 34, 36, "Q ◀",
      { size: 14 });
    buttons.drawButton(ctx, "curl-right", cx + 128, cy - 12, 34, 36, "▶ E",
      { size: 14 });
  }
}

// Groove meter: how deep the ice's memory is under the aim point.
export function drawGrooveMeter(ctx, depth, x, y) {
  panel(ctx, x, y, 208, 58, "rgba(8,28,48,.88)", "rgba(255,92,72,.55)");
  sans(ctx, "GROOVE MEMORY", x + 14, y + 17, 12, "#fca5a5", "left", 900);
  ctx.fillStyle = "rgba(255,255,255,.16)";
  roundRect(ctx, x + 14, y + 30, 180, 12, 6);
  ctx.fill();
  const g = ctx.createLinearGradient(x + 14, 0, x + 194, 0);
  g.addColorStop(0, "#facc15");
  g.addColorStop(1, "#ef4444");
  ctx.fillStyle = g;
  roundRect(ctx, x + 14, y + 30, 180 * clamp(depth, 0, 1), 12, 6);
  ctx.fill();
  const label = depth < 0.15 ? "fresh ice"
    : depth < 0.45 ? "a line to ride"
      : depth < 0.75 ? "deep rail!" : "trench — it will steer";
  sans(ctx, label, x + 14, y + 52, 12, "#e0f2fe", "left", 700);
}

export function drawTopButtons(ctx, state, buttons) {
  buttons.drawButton(ctx, "pause", W - 196, 122, 82, 40, "❚❚", { size: 17 });
  buttons.drawButton(ctx, "mute", W - 104, 122, 82, 40,
    state.save.muted ? "MUTED" : "SOUND", { size: 13 });
}

export function drawSweepMeter(ctx, state) {
  if (state.phase !== "slide" || state.match.turnTeam !== 0) return;
  const w = 420;
  const x = W / 2 - w / 2;
  const y = 168;
  panel(ctx, x, y, w, 46, "rgba(8,28,48,.85)", "rgba(250,204,21,.6)");
  sans(ctx, state.sweeping ? "SWEEP! SWEEP! SWEEP!" : "HOLD SPACE TO SWEEP",
    W / 2, y + 16, 17, state.sweeping ? "#facc15" : "#e0f2fe", "center", 900);
  ctx.fillStyle = "rgba(255,255,255,.16)";
  roundRect(ctx, x + 18, y + 30, w - 36, 8, 4);
  ctx.fill();
  ctx.fillStyle = "#facc15";
  roundRect(ctx, x + 18, y + 30, (w - 36) * clamp(state.sweepHeat, 0, 1), 8, 4);
  ctx.fill();
}

export function sliderWeightFromX(state, mx) {
  const track = state.weightTrack || { x: 578, w: 222 };
  const t = clamp((mx - track.x) / track.w, 0, 1);
  return WEIGHT_MIN + t * (WEIGHT_MAX - WEIGHT_MIN);
}

export { H };
