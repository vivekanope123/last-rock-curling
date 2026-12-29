// Stone physics: slide, curl, collisions, and the groove field.
// THE MECHANIC: every moving stone carves a groove into the ice.
// A later stone that crosses an old groove falls in and is steered
// along it. Sweeping ahead of a stone melts grooves flat again.
import {
  SHEET, HOUSE, STONE_R, HACK, HOG_X, BACK_X, CENTER_Y, clamp, dist,
} from "./config.js";

let nextStoneId = 1;

export function makeStone(team, x, y) {
  return {
    id: nextStoneId++,
    team,
    x: x === undefined ? HACK.x : x,
    y: y === undefined ? HACK.y : y,
    vx: 0,
    vy: 0,
    angle: 0,          // handle rotation, spins as it curls
    spin: 0,           // -1 in-turn .. +1 out-turn, set at release
    moving: false,
    thrown: false,
    removed: false,
    crossedHog: false,
    touchedStone: false,
    grooveRide: 0,     // seconds spent steered by a groove this shot
    sweptFor: 0,       // seconds swept this shot
    trail: [],         // recent positions, for the brush-trail ribbon
    restX: 0,
    restY: 0,
  };
}

export function cloneStone(s) {
  return {
    ...s,
    trail: s.trail.map((p) => ({ ...p })),
  };
}

export function speedOf(s) {
  return Math.hypot(s.vx, s.vy);
}

export function isInHouse(s) {
  return dist(s.x, s.y, HOUSE.x, HOUSE.y) <= HOUSE.r + STONE_R * 0.4;
}

export function isGuard(s) {
  // A guard sits in front of the house, between hog line and rings.
  return !s.removed && s.x > HOG_X && s.x < HOUSE.x - HOUSE.r * 0.55 &&
    Math.abs(s.y - CENTER_Y) < HOUSE.r;
}

export function isInFreeGuardZone(s) {
  return isGuard(s) && !isInHouse(s);
}

export function distanceToButton(s) {
  return dist(s.x, s.y, HOUSE.x, HOUSE.y);
}

// ---------------------------------------------------------------- grooves
// A groove is a polyline of points with a depth. Depth fades slowly
// over an end and fast under a broom.
export function makeGrooveField() {
  return { lines: [], totalCarved: 0 };
}

export function carveGroove(field, stone, dt) {
  const sp = speedOf(stone);
  if (sp < 18) return;
  let line = field.lines[field.lines.length - 1];
  if (!line || line.stoneId !== stone.id || line.closed) {
    line = {
      stoneId: stone.id,
      team: stone.team,
      points: [],
      depth: 0,
      closed: false,
      born: performance.now(),
    };
    field.lines.push(line);
    if (field.lines.length > 40) field.lines.shift();
  }
  const last = line.points[line.points.length - 1];
  if (!last || dist(last.x, last.y, stone.x, stone.y) > 9) {
    // Deeper where the stone is slow: the end of a draw digs a trench.
    const depth = clamp(1.15 - sp / 520, 0.25, 1);
    line.points.push({ x: stone.x, y: stone.y, depth });
    if (line.points.length > 260) line.points.shift();
    line.depth = Math.max(line.depth, depth);
    field.totalCarved += dt;
  }
}

export function closeGroove(field, stone) {
  for (const line of field.lines) {
    if (line.stoneId === stone.id) line.closed = true;
  }
}

// Steering force a groove field applies to a moving stone.
// Returns {fx, fy, strength} — attraction into the groove plus a
// pull along its direction, like a tram falling into its rails.
export function grooveForce(field, stone, steerScale) {
  const sp = speedOf(stone);
  if (sp < 12) return { fx: 0, fy: 0, strength: 0 };
  let best = null;
  let bestD = 30; // capture radius in px
  for (const line of field.lines) {
    if (line.stoneId === stone.id && !line.closed) continue;
    const pts = line.points;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      const abx = b.x - a.x;
      const aby = b.y - a.y;
      const len2 = abx * abx + aby * aby;
      if (len2 < 1) continue;
      let t = ((stone.x - a.x) * abx + (stone.y - a.y) * aby) / len2;
      t = clamp(t, 0, 1);
      const px = a.x + abx * t;
      const py = a.y + aby * t;
      const d = dist(stone.x, stone.y, px, py);
      if (d < bestD) {
        const depth = (a.depth + b.depth) / 2;
        if (depth < 0.12) continue;
        bestD = d;
        const inv = 1 / Math.sqrt(len2);
        best = {
          px, py, depth,
          tx: abx * inv, ty: aby * inv,
          // Grooves remember direction: they steer toward the house end.
          forward: (stone.vx * abx + stone.vy * aby) >= 0 ? 1 : -1,
        };
      }
    }
  }
  if (!best) return { fx: 0, fy: 0, strength: 0 };
  const falloff = 1 - bestD / 30;
  const strength = falloff * best.depth * steerScale;
  // Attraction toward the groove centre-line.
  let fx = (best.px - stone.x) * 2.6 * strength;
  let fy = (best.py - stone.y) * 2.6 * strength;
  // Alignment: rotate velocity toward the groove's tangent.
  const tx = best.tx * best.forward;
  const ty = best.ty * best.forward;
  const along = stone.vx * tx + stone.vy * ty;
  const sideX = stone.vx - tx * along;
  const sideY = stone.vy - ty * along;
  fx += -sideX * 1.9 * strength;
  fy += -sideY * 1.9 * strength;
  // A deep groove also carries the stone a little farther.
  fx += tx * 7 * strength;
  fy += ty * 7 * strength;
  return { fx, fy, strength };
}

// Sweeping melts grooves inside the brush ellipse ahead of the stone.
export function meltGrooves(field, bx, by, radius, amount) {
  let melted = 0;
  for (const line of field.lines) {
    for (const p of line.points) {
      const d = dist(p.x, p.y, bx, by);
      if (d < radius && p.depth > 0) {
        const cut = amount * (1 - d / radius);
        p.depth = Math.max(0, p.depth - cut);
        melted += cut;
      }
    }
  }
  return melted;
}

export function fadeGrooves(field, dt, lifeScale) {
  for (const line of field.lines) {
    for (const p of line.points) {
      p.depth = Math.max(0, p.depth - dt * 0.004 * lifeScale);
    }
  }
  field.lines = field.lines.filter(
    (l) => l.points.some((p) => p.depth > 0.03),
  );
}

export function grooveDepthAt(field, x, y) {
  let best = 0;
  for (const line of field.lines) {
    for (const p of line.points) {
      const d = dist(p.x, p.y, x, y);
      if (d < 26) best = Math.max(best, p.depth * (1 - d / 26));
    }
  }
  return best;
}

// ---------------------------------------------------------------- stepping
export function launchStone(stone, angle, weight, curl) {
  stone.vx = Math.cos(angle) * weight;
  stone.vy = Math.sin(angle) * weight;
  stone.spin = curl;
  stone.moving = true;
  stone.thrown = true;
  stone.crossedHog = false;
  stone.touchedStone = false;
  stone.grooveRide = 0;
  stone.sweptFor = 0;
  stone.trail = [{ x: stone.x, y: stone.y }];
}

// One fixed physics step for every stone on the sheet.
// opts: { friction, curlPower, sweeping (bool for the thrown stone),
//         sweepPower, grooveSteer, field, events[] }
export function stepStones(stones, dt, opts) {
  const events = opts.events || [];
  for (const s of stones) {
    if (s.removed || !s.moving) continue;
    const sp = speedOf(s);
    if (sp <= 0.001) {
      s.moving = false;
      continue;
    }
    const ux = s.vx / sp;
    const uy = s.vy / sp;
    // Friction: sweeping polishes the ice, so the stone runs farther.
    let friction = opts.friction;
    const isThrown = opts.thrownId === s.id;
    if (isThrown && opts.sweeping) {
      friction *= 1 - 0.42 * (opts.sweepPower || 1);
      s.sweptFor += dt;
      // The brush works just ahead of the stone and melts grooves there.
      const bx = s.x + ux * (STONE_R + 16);
      const by = s.y + uy * (STONE_R + 16);
      meltGrooves(opts.field, bx, by, 44, dt * 2.4 * (opts.sweepPower || 1));
    }
    // Curl: the handle turn bends the stone sideways, more as it slows.
    // Sweeping straightens the line — that is the whole art of it.
    let curlAccel = opts.curlPower * s.spin * clamp(150 / (sp + 60), 0.35, 1.6);
    if (isThrown && opts.sweeping) curlAccel *= 0.45;
    const px = -uy;
    const py = ux;
    let ax = px * curlAccel;
    let ay = py * curlAccel;
    // Groove steering: old lines pull this stone into their rails.
    const g = grooveForce(opts.field, s, opts.grooveSteer || 1);
    if (g.strength > 0.04) {
      ax += g.fx;
      ay += g.fy;
      s.grooveRide += dt * g.strength;
      if (g.strength > 0.45 && !s.announcedGroove) {
        s.announcedGroove = true;
        events.push({ type: "groove", stone: s });
      }
    }
    s.vx += ax * dt;
    s.vy += ay * dt;
    // Apply friction along the direction of travel.
    const sp2 = speedOf(s);
    if (sp2 > 0) {
      const drop = Math.min(sp2, friction * dt);
      s.vx -= (s.vx / sp2) * drop;
      s.vy -= (s.vy / sp2) * drop;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.angle += s.spin * dt * clamp(sp / 160, 0.2, 2.2);
    if (s.x > HOG_X) s.crossedHog = true;
    // Brush trail ribbon points.
    const lastTrail = s.trail[s.trail.length - 1];
    if (!lastTrail || dist(lastTrail.x, lastTrail.y, s.x, s.y) > 7) {
      s.trail.push({ x: s.x, y: s.y, swept: !!(isThrown && opts.sweeping) });
      if (s.trail.length > 220) s.trail.shift();
    }
    carveGroove(opts.field, s, dt);
    // Out of play: past the back line or off the side of the sheet.
    if (s.x > BACK_X + 60 || s.y < SHEET.y - 30 || s.y > SHEET.y + SHEET.h + 30) {
      s.removed = true;
      s.moving = false;
      events.push({ type: "out", stone: s });
    }
    if (speedOf(s) < 4.5) {
      s.vx = 0;
      s.vy = 0;
      s.moving = false;
      s.restX = s.x;
      s.restY = s.y;
      closeGroove(opts.field, s);
      events.push({ type: "rest", stone: s });
    }
  }
  collideStones(stones, events);
  return events;
}

// Elastic stone-on-stone collisions with a little energy loss.
// Granite on granite is loud and nearly perfectly elastic.
export function collideStones(stones, events) {
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i];
    if (a.removed) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j];
      if (b.removed) continue;
      if (!a.moving && !b.moving) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const minD = STONE_R * 2;
      if (d >= minD || d === 0) continue;
      const nx = dx / d;
      const ny = dy / d;
      // Separate the overlap evenly.
      const overlap = (minD - d) / 2;
      a.x -= nx * overlap;
      a.y -= ny * overlap;
      b.x += nx * overlap;
      b.y += ny * overlap;
      // Exchange the velocity components along the normal.
      const van = a.vx * nx + a.vy * ny;
      const vbn = b.vx * nx + b.vy * ny;
      const restitution = 0.94;
      const impulse = (vbn - van) * restitution;
      if (impulse < 0) {
        a.vx += impulse * nx;
        a.vy += impulse * ny;
        b.vx -= impulse * nx;
        b.vy -= impulse * ny;
        a.moving = speedOf(a) > 4.5;
        b.moving = speedOf(b) > 4.5;
        a.touchedStone = true;
        b.touchedStone = true;
        // A struck stone keeps a whisper of the striker's turn.
        b.spin = clamp(b.spin + a.spin * 0.25, -1, 1);
        events.push({
          type: "clack",
          x: (a.x + b.x) / 2,
          y: (a.y + b.y) / 2,
          power: clamp(Math.abs(impulse) / 320, 0.1, 1),
          a, b,
        });
      }
    }
  }
}

export function anyMoving(stones) {
  return stones.some((s) => s.moving && !s.removed);
}

// Hog-line rule: a thrown stone that stops short of the far hog line
// without touching another stone is removed from play.
export function applyHogRule(stone) {
  if (stone.removed) return false;
  if (!stone.crossedHog && !stone.touchedStone && stone.x < HOG_X) {
    stone.removed = true;
    return true;
  }
  return false;
}

// ---------------------------------------------------------------- scoring
// Closest stone's team scores one per stone nearer the button than
// the opponent's best. Only stones in the house can score.
export function scoreEnd(stones) {
  const live = stones.filter((s) => !s.removed && isInHouse(s));
  if (!live.length) return { team: -1, points: 0, counting: [] };
  const sorted = [...live].sort(
    (a, b) => distanceToButton(a) - distanceToButton(b),
  );
  const winner = sorted[0].team;
  const counting = [];
  for (const s of sorted) {
    if (s.team !== winner) break;
    counting.push(s);
  }
  return { team: winner, points: counting.length, counting };
}

export function shotStanding(stones) {
  const live = stones.filter((s) => !s.removed && isInHouse(s));
  if (!live.length) return { leader: -1, count: 0, best: [null, null] };
  const best = [null, null];
  for (const s of live) {
    if (!best[s.team] || distanceToButton(s) < distanceToButton(best[s.team])) {
      best[s.team] = s;
    }
  }
  const result = scoreEnd(stones);
  return { leader: result.team, count: result.points, best };
}

// Predict a shot by simulating a clone. Used for the aim preview and
// by the AI to weigh candidate shots without touching the real sheet.
export function simulateShot(stones, field, launch, opts, maxSeconds) {
  const simStones = stones.map(cloneStone);
  const simField = {
    lines: field.lines.map((l) => ({
      ...l,
      points: l.points.map((p) => ({ ...p })),
    })),
    totalCarved: field.totalCarved,
  };
  const thrown = makeStone(launch.team);
  thrown.id = 999999;
  simStones.push(thrown);
  launchStone(thrown, launch.angle, launch.weight, launch.curl);
  const dt = 1 / 60;
  const steps = Math.floor((maxSeconds || 14) / dt);
  const path = [{ x: thrown.x, y: thrown.y }];
  let clacks = 0;
  for (let i = 0; i < steps; i++) {
    const events = stepStones(simStones, dt, {
      friction: opts.friction,
      curlPower: opts.curlPower,
      sweeping: launch.sweepAt && i * dt > launch.sweepAt,
      sweepPower: opts.sweepPower || 1,
      grooveSteer: opts.grooveSteer || 1,
      field: simField,
      thrownId: thrown.id,
      events: [],
    });
    for (const e of events) if (e.type === "clack") clacks++;
    if (i % 4 === 0) path.push({ x: thrown.x, y: thrown.y });
    if (!anyMoving(simStones)) break;
  }
  applyHogRule(thrown);
  path.push({ x: thrown.x, y: thrown.y });
  return { stones: simStones, thrown, path, clacks, field: simField };
}

// How far a plain draw of a given weight travels on this ice,
// ignoring curl and grooves. Calibrates AI weight choices.
export function drawDistance(weight, friction) {
  return (weight * weight) / (2 * friction);
}

export function weightForDistance(distance, friction) {
  return Math.sqrt(2 * friction * Math.max(0, distance));
}

export function snapshotStones(stones) {
  return stones.map((s) => ({
    id: s.id, x: s.x, y: s.y, removed: s.removed, team: s.team,
  }));
}

export function restoreStones(stones, snapshot) {
  for (const snap of snapshot) {
    const s = stones.find((x) => x.id === snap.id);
    if (s) {
      s.x = snap.x;
      s.y = snap.y;
      s.removed = snap.removed;
      s.vx = 0;
      s.vy = 0;
      s.moving = false;
    }
  }
}
