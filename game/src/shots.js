// Screenshot staging (?shot=cover|map|boss|aim). Each scene is a
// real game state built through the same match machinery, frozen
// at the decisive moment so the cover shows the hook happening:
// a stone bending along a glowing groove into the house.
import { HOUSE, CENTER_Y } from "./config.js";
import { makeStone, carveGroove } from "./physics.js";

function placedStone(team, x, y, angle) {
  const s = makeStone(team, x, y);
  s.thrown = true;
  s.crossedHog = true;
  s.angle = angle || 0;
  s.restX = x;
  s.restY = y;
  return s;
}

// Carve a believable groove polyline through waypoints.
function carvePath(field, team, waypoints, depth) {
  const ghost = makeStone(team, waypoints[0].x, waypoints[0].y);
  ghost.vx = 120;
  ghost.vy = 0;
  for (let i = 1; i < waypoints.length; i++) {
    const a = waypoints[i - 1];
    const b = waypoints[i];
    const steps = Math.max(2, Math.floor(Math.hypot(b.x - a.x, b.y - a.y) / 11));
    for (let t = 0; t <= steps; t++) {
      ghost.x = a.x + (b.x - a.x) * (t / steps);
      ghost.y = a.y + (b.y - a.y) * (t / steps);
      // Slow near the house = deeper groove, like a real draw.
      const slow = 1 - (ghost.x / 1250) * 0.55;
      ghost.vx = 520 * (1 - depth) * slow + 40;
      carveGroove(field, ghost, 0.016);
    }
  }
  for (const line of field.lines) line.closed = true;
  return ghost;
}

// Cover: end 6, hammer to you, your last stone mid-slide riding a
// glowing red groove that bends around a yellow guard into the
// house, sweepers brushing, brush trail behind, score on screen.
export function stageCover(game) {
  game.startMatch(4, { staged: true }); // Aurora Dome
  const m = game.match;
  m.endIndex = 5;
  m.endScores = [
    [2, 0], [0, 1], [1, 0], [0, 2], [2, 0],
  ];
  m.hammer = 0;
  m.turnTeam = 0;
  m.thrownCount = [7, 8];
  m.shotNumber = 15;
  m.stones = [
    placedStone(1, HOUSE.x - 232, CENTER_Y - 18, 0.4),   // yellow guard
    placedStone(1, HOUSE.x - 196, CENTER_Y + 74, -0.7),  // corner guard
    placedStone(0, HOUSE.x - 58, CENTER_Y - 62, 1.1),    // red top house
    placedStone(1, HOUSE.x + 34, CENTER_Y + 40, 0.2),    // yellow counting
    placedStone(0, HOUSE.x + 72, CENTER_Y - 52, -0.4),   // red back house
    placedStone(1, HOUSE.x - 108, CENTER_Y + 96, 0.9),
    placedStone(0, HOUSE.x - 142, CENTER_Y - 118, 0.1),
  ];
  // The groove your earlier draw carved, bending round the guard.
  carvePath(m.field, 0, [
    { x: 150, y: CENTER_Y + 66 },
    { x: 420, y: CENTER_Y + 58 },
    { x: 660, y: CENTER_Y + 44 },
    { x: 830, y: CENTER_Y + 8 },
    { x: 940, y: CENTER_Y - 34 },
    { x: HOUSE.x - 30, y: CENTER_Y - 52 },
    { x: HOUSE.x + 6, y: CENTER_Y - 30 },
  ], 0.92);
  carvePath(m.field, 1, [
    { x: 150, y: CENTER_Y - 88 },
    { x: 480, y: CENTER_Y - 104 },
    { x: 760, y: CENTER_Y - 92 },
    { x: HOUSE.x - 232, y: CENTER_Y - 18 },
  ], 0.7);
  // The thrown stone, caught mid-ride on the groove, being swept.
  const thrown = makeStone(0, 868, CENTER_Y - 12);
  thrown.thrown = true;
  thrown.moving = true;
  thrown.crossedHog = true;
  thrown.vx = 232;
  thrown.vy = -46;
  thrown.spin = 0.72;
  thrown.angle = 2.4;
  thrown.grooveRide = 1.4;
  thrown.trail = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    thrown.trail.push({
      x: 470 + (868 - 470) * t,
      y: CENTER_Y + 56 - Math.sin(t * 2.2) * 30 - t * 44,
      swept: true,
    });
  }
  m.stones.push(thrown);
  game.thrownStone = thrown;
  game.phase = "slide";
  game.sweeping = true;
  game.sweepHeat = 0.82;
  game.callout = { text: "IT CAUGHT THE GROOVE!", team: 0, born: game.time };
  game.endRead = "Last rock — ride the rail.";
  game.staged = true;
}

// Aim scene: choosing a takeout with the prediction bending in.
export function stageAim(game) {
  game.startMatch(2, { staged: true }); // Granary Rink
  const m = game.match;
  m.endIndex = 2;
  m.endScores = [[1, 0], [0, 2]];
  m.hammer = 1;
  m.turnTeam = 0;
  m.thrownCount = [4, 4];
  m.shotNumber = 8;
  m.stones = [
    placedStone(0, HOUSE.x - 226, CENTER_Y + 6, 0.3),
    placedStone(1, HOUSE.x - 30, CENTER_Y - 24, -0.5),
    placedStone(1, HOUSE.x + 48, CENTER_Y + 58, 0.8),
    placedStone(0, HOUSE.x - 84, CENTER_Y + 82, 1.4),
    placedStone(1, HOUSE.x - 168, CENTER_Y - 96, 0.1),
  ];
  carvePath(m.field, 0, [
    { x: 150, y: CENTER_Y + 40 },
    { x: 520, y: CENTER_Y + 30 },
    { x: 800, y: CENTER_Y + 16 },
    { x: HOUSE.x - 226, y: CENTER_Y + 6 },
  ], 0.85);
  carvePath(m.field, 1, [
    { x: 150, y: CENTER_Y - 70 },
    { x: 560, y: CENTER_Y - 84 },
    { x: 860, y: CENTER_Y - 58 },
    { x: HOUSE.x - 30, y: CENTER_Y - 24 },
  ], 0.8);
  game.aim = {
    shotId: "takeout", weight: 448, curl: -0.62,
    x: HOUSE.x - 30, y: CENTER_Y - 24, team: 0,
  };
  game.phase = "aim";
  game.endRead = "They sit shot rock.";
  game.staged = true;
}

// Boss scene: the championship sheet, Vera Last, end 9, house full.
export function stageBoss(game) {
  game.startMatch(7, { staged: true });
  const m = game.match;
  m.endIndex = 8;
  m.endScores = [
    [0, 2], [2, 0], [0, 1], [3, 0], [0, 2], [1, 0], [0, 1], [2, 0],
  ];
  m.hammer = 1;
  m.turnTeam = 1;
  m.thrownCount = [8, 7];
  m.shotNumber = 15;
  m.stones = [
    placedStone(0, HOUSE.x - 14, CENTER_Y + 10, 0.5),
    placedStone(1, HOUSE.x + 40, CENTER_Y - 34, -0.9),
    placedStone(0, HOUSE.x - 66, CENTER_Y - 70, 1.2),
    placedStone(1, HOUSE.x - 238, CENTER_Y - 6, 0.2),
    placedStone(0, HOUSE.x + 84, CENTER_Y + 66, -0.3),
    placedStone(1, HOUSE.x - 120, CENTER_Y + 104, 0.7),
    placedStone(0, HOUSE.x - 206, CENTER_Y + 88, 1.8),
    placedStone(1, HOUSE.x + 96, CENTER_Y - 78, 0.4),
  ];
  carvePath(m.field, 1, [
    { x: 150, y: CENTER_Y - 96 },
    { x: 500, y: CENTER_Y - 118 },
    { x: 820, y: CENTER_Y - 70 },
    { x: HOUSE.x - 60, y: CENTER_Y - 20 },
    { x: HOUSE.x + 40, y: CENTER_Y - 34 },
  ], 0.95);
  carvePath(m.field, 0, [
    { x: 150, y: CENTER_Y + 82 },
    { x: 540, y: CENTER_Y + 66 },
    { x: 850, y: CENTER_Y + 34 },
    { x: HOUSE.x - 14, y: CENTER_Y + 10 },
  ], 0.9);
  const thrown = makeStone(1, 812, CENTER_Y - 62);
  thrown.thrown = true;
  thrown.moving = true;
  thrown.crossedHog = true;
  thrown.vx = 252;
  thrown.vy = 38;
  thrown.spin = -0.66;
  thrown.angle = -1.2;
  thrown.trail = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    thrown.trail.push({
      x: 430 + (812 - 430) * t,
      y: CENTER_Y - 112 + t * 50 + Math.sin(t * 3) * 8,
      swept: true,
    });
  }
  m.stones.push(thrown);
  game.thrownStone = thrown;
  game.phase = "slide";
  game.sweeping = true;
  game.sweepHeat = 0.66;
  game.callout = { text: "VERA LAST RIDES YOUR GROOVE!", team: 1, born: game.time };
  game.endRead = "End 9 of 10 — Vera's hammer.";
  game.staged = true;
}

export function stageMap(game) {
  game.screen = "map";
  game.save.unlocked = Math.max(game.save.unlocked, 6);
  game.save.stars = {
    millpond: 3, harbour: 2, granary: 2, foundry: 1, aurora: 1,
  };
  game.mapIndex = 5;
  game.staged = true;
}

export function applyShotParam(game, params) {
  const shot = params.get("shot");
  if (!shot) return false;
  if (shot === "cover" || shot === "play") stageCover(game);
  else if (shot === "aim") stageAim(game);
  else if (shot === "boss" || shot === "end") stageBoss(game);
  else if (shot === "map" || shot === "start") stageMap(game);
  else return false;
  return true;
}
