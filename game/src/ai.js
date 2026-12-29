// The rival skips. Each one reads the end, names a plan in the
// language of the sport, then weighs candidate shots by simulating
// them on a cloned sheet — grooves included. Style bends the choice.
import {
  HOUSE, HACK, CENTER_Y, STONE_R, clamp, dist,
} from "./config.js";
import {
  simulateShot, scoreEnd, isInHouse, isGuard, distanceToButton,
  weightForDistance, grooveDepthAt,
} from "./physics.js";

function angleTo(x, y) {
  return Math.atan2(y - HACK.y, x - HACK.x);
}

// Judge a simulated end position from the AI team's point of view.
// Positive is good for the AI. This is the skip's whole brain.
export function evaluatePosition(stones, aiTeam, context) {
  const result = scoreEnd(stones);
  let value = 0;
  if (result.team === aiTeam) value += 100 + result.points * 55;
  if (result.team === 1 - aiTeam) value -= 100 + result.points * 55;
  for (const s of stones) {
    if (s.removed) continue;
    const d = distanceToButton(s);
    if (isInHouse(s)) {
      // Stones near the button are precious, whoever owns them.
      const worth = clamp(70 - d * 0.42, 4, 70);
      value += s.team === aiTeam ? worth : -worth;
    } else if (isGuard(s)) {
      // A guard is worth more when it shelters a counting stone.
      const shelters = stones.some(
        (o) => !o.removed && o.team === s.team && isInHouse(o) &&
          Math.abs(o.y - s.y) < 70,
      );
      const worth = shelters ? 26 : 11;
      value += s.team === aiTeam ? worth : -worth * 0.8;
    }
  }
  // Hammer arithmetic: late in the end, one point with hammer is
  // worth less than forcing the opponent to take one.
  if (context && context.stonesLeft <= 2 && context.hammer === aiTeam) {
    if (result.team === aiTeam && result.points === 1) value -= 18;
    if (result.team === aiTeam && result.points >= 2) value += 30;
  }
  if (context && context.stonesLeft <= 2 && context.hammer !== aiTeam) {
    if (result.team === aiTeam) value += 34; // the steal
  }
  return value;
}

function candidateDraws(stones, aiTeam, rink, skip) {
  const out = [];
  const targets = [
    { x: HOUSE.x, y: HOUSE.y, name: "Draw to the button" },
    { x: HOUSE.x - 40, y: HOUSE.y - 46, name: "Draw top of the house" },
    { x: HOUSE.x - 40, y: HOUSE.y + 46, name: "Draw top of the house" },
    { x: HOUSE.x + 52, y: HOUSE.y - 30, name: "Draw behind the tee" },
    { x: HOUSE.x + 52, y: HOUSE.y + 30, name: "Draw behind the tee" },
    { x: HOUSE.x - 96, y: HOUSE.y, name: "Draw to the top twelve" },
  ];
  for (const t of targets) {
    for (const curl of [-0.65, 0.65]) {
      // Aim off-line by the expected curl so the bend lands on target.
      const aimY = t.y - curl * 88;
      const travel = dist(HACK.x, HACK.y, t.x, t.y);
      out.push({
        kind: "draw", name: t.name, team: aiTeam,
        angle: angleTo(t.x, aimY),
        weight: weightForDistance(travel, rink.friction) * 1.01,
        curl,
        styleBonus: skip.style === "draw" ? 14 : 0,
      });
    }
  }
  return out;
}

function candidateGuards(stones, aiTeam, rink, skip) {
  const out = [];
  const spots = [
    { x: HOUSE.x - 238, y: CENTER_Y, name: "Centre guard" },
    { x: HOUSE.x - 218, y: CENTER_Y - 64, name: "Corner guard" },
    { x: HOUSE.x - 218, y: CENTER_Y + 64, name: "Corner guard" },
    { x: HOUSE.x - 196, y: CENTER_Y - 30, name: "Tight guard" },
    { x: HOUSE.x - 196, y: CENTER_Y + 30, name: "Tight guard" },
  ];
  for (const t of spots) {
    for (const curl of [-0.5, 0.5]) {
      const travel = dist(HACK.x, HACK.y, t.x, t.y);
      out.push({
        kind: "guard", name: t.name, team: aiTeam,
        angle: angleTo(t.x, t.y - curl * 62),
        weight: weightForDistance(travel, rink.friction) * 1.0,
        curl,
        styleBonus: 22 * skip.guardLove,
      });
    }
  }
  return out;
}

function candidateHits(stones, aiTeam, rink, skip) {
  const out = [];
  const foes = stones.filter(
    (s) => !s.removed && s.team !== aiTeam && (isInHouse(s) || isGuard(s)),
  );
  foes.sort((a, b) => distanceToButton(a) - distanceToButton(b));
  for (const foe of foes.slice(0, 4)) {
    const guardShot = isGuard(foe) && !isInHouse(foe);
    for (const pace of [1.28, 1.5, 1.78]) {
      for (const curl of [-0.3, 0.3]) {
        const travel = dist(HACK.x, HACK.y, foe.x, foe.y);
        const base = weightForDistance(travel, rink.friction);
        // Hit slightly on the side the curl will bend away from,
        // so the shooter rolls toward the middle after contact.
        const side = curl > 0 ? -STONE_R * 0.35 : STONE_R * 0.35;
        out.push({
          kind: guardShot ? "peel" : "takeout",
          name: guardShot ? "Peel the guard" : "Takeout, hit and stay",
          team: aiTeam,
          angle: angleTo(foe.x, foe.y + side - curl * 40),
          weight: base * pace,
          curl,
          styleBonus: (guardShot ? 16 : 20) * skip.aggression,
        });
      }
    }
    // The freeze: arrive dead against their counting stone.
    if (isInHouse(foe)) {
      for (const curl of [-0.6, 0.6]) {
        const travel = dist(HACK.x, HACK.y, foe.x - STONE_R * 2, foe.y);
        out.push({
          kind: "freeze", name: "Freeze on their shot stone", team: aiTeam,
          angle: angleTo(foe.x, foe.y - curl * 80),
          weight: weightForDistance(travel, rink.friction) * 1.02,
          curl,
          styleBonus: skip.style === "freeze" ? 20 : 4,
        });
      }
    }
  }
  return out;
}

function candidateRaises(stones, aiTeam, rink, skip) {
  const out = [];
  const mine = stones.filter(
    (s) => !s.removed && s.team === aiTeam && !isInHouse(s) && s.x > HOUSE.x - 320,
  );
  for (const own of mine.slice(0, 3)) {
    const travel = dist(HACK.x, HACK.y, own.x, own.y);
    out.push({
      kind: "raise", name: "Raise our own into the house", team: aiTeam,
      angle: angleTo(own.x, own.y),
      weight: weightForDistance(travel, rink.friction) * 1.22,
      curl: 0.35,
      styleBonus: 8 + 10 * skip.grooveLove,
    });
  }
  return out;
}

// Groove-aware candidates: aim a draw so it falls into the deepest
// existing groove and rides the rail into the house. Vera's trick.
function candidateGrooveRides(stones, field, aiTeam, rink, skip) {
  const out = [];
  let deepest = null;
  for (const line of field.lines) {
    for (const p of line.points) {
      if (p.x > HOUSE.x - 420 && p.x < HOUSE.x - 60) {
        if (!deepest || p.depth > deepest.depth) deepest = p;
      }
    }
  }
  if (!deepest || deepest.depth < 0.35) return out;
  for (const curl of [-0.55, 0.55]) {
    const travel = dist(HACK.x, HACK.y, HOUSE.x, HOUSE.y);
    out.push({
      kind: "draw", name: "Ride the old groove home", team: aiTeam,
      angle: angleTo(deepest.x, deepest.y - curl * 30),
      weight: weightForDistance(travel, rink.friction) * 1.03,
      curl,
      styleBonus: 26 * skip.grooveLove,
      grooveRide: true,
    });
  }
  return out;
}

// Pick the AI's shot. Simulates every candidate (bounded by think
// level), adds style bias, then applies human error scaled by the
// skip, the rink and the chosen difficulty.
export function chooseAiShot(state) {
  const { stones, field, rink, skip, difficulty, aiTeam, context, rng } = state;
  let candidates = [
    ...candidateDraws(stones, aiTeam, rink, skip),
    ...candidateGuards(stones, aiTeam, rink, skip),
    ...candidateHits(stones, aiTeam, rink, skip),
    ...candidateRaises(stones, aiTeam, rink, skip),
    ...candidateGrooveRides(stones, field, aiTeam, rink, skip),
  ];
  // Early stones: guards and draws only, unless the skip is a gunner.
  if (context.shotNumber <= 2 && skip.aggression < 0.8) {
    candidates = candidates.filter((c) => c.kind === "guard" || c.kind === "draw");
  }
  // Last stone with hammer: never peel, the end is there to score.
  if (context.stonesLeft === 0 && context.hammer === aiTeam) {
    candidates = candidates.filter((c) => c.kind !== "peel");
  }
  const before = evaluatePosition(stones, aiTeam, context);
  const thinkBudget = Math.floor(candidates.length * difficulty.aiThink) + 6;
  const pool = candidates.slice(0, Math.max(8, thinkBudget));
  let best = null;
  for (const cand of pool) {
    const sim = simulateShot(stones, field, cand, {
      friction: rink.friction,
      curlPower: rink.curl,
      grooveSteer: difficulty.grooveSteer,
      sweepPower: 1,
    }, 13);
    let value = evaluatePosition(sim.stones, aiTeam, context);
    value += cand.styleBonus || 0;
    // Reward riding a groove: it is this game's signature shot.
    value += clamp(sim.thrown.grooveRide, 0, 2.5) * 9 * skip.grooveLove;
    // A thrown stone lost over the back line is a small disaster.
    if (sim.thrown.removed && cand.kind !== "peel") value -= 22;
    // Prefer shots that change the scoreboard over pretty failures.
    value += (value - before) * 0.15;
    if (!best || value > best.value) best = { ...cand, value };
  }
  if (!best) {
    best = {
      kind: "draw", name: "Draw to the button", team: aiTeam,
      angle: angleTo(HOUSE.x, HOUSE.y - 50),
      weight: weightForDistance(900, rink.friction), curl: 0.6, value: 0,
    };
  }
  // Human error: angle and weight wobble, less for better skips.
  const err = difficulty.aiError * skip.error;
  const angleErr = (rng() - 0.5) * 2 * (err / 5200);
  const weightErr = 1 + (rng() - 0.5) * 2 * (err / 900);
  best.angle += angleErr;
  best.weight *= weightErr;
  // The AI sweeps when its stone is light or drifting off line.
  best.sweepPlan = planAiSweep(best, skip, rng);
  return best;
}

function planAiSweep(shot, skip, rng) {
  // Returns a function of (stone, elapsed) -> sweeping boolean.
  const eagerness = 0.35 + skip.grooveLove * 0.3;
  return function shouldSweep(stone, elapsed) {
    if (elapsed < 0.7) return false;
    const speed = Math.hypot(stone.vx, stone.vy);
    const shortOfHouse = stone.x < HOUSE.x - 120;
    if (shot.kind === "draw" || shot.kind === "freeze") {
      return shortOfHouse && speed < 210 && rng() < eagerness + 0.4;
    }
    if (shot.kind === "guard") return stone.x < HOUSE.x - 330 && speed < 150;
    return false;
  };
}

// A one-line read of the end, shown as the skip's call.
export function describeEnd(stones, aiTeam, context) {
  const result = scoreEnd(stones);
  const mine = stones.filter((s) => !s.removed && s.team === aiTeam);
  const theirs = stones.filter((s) => !s.removed && s.team !== aiTeam);
  const guards = stones.filter((s) => isGuard(s));
  if (context.shotNumber === 0) return "First stone. Set the table.";
  if (result.team === aiTeam && result.points >= 2) {
    return "Sitting two. Protect them.";
  }
  if (result.team !== aiTeam && result.points >= 2) {
    return "They sit two. Something must go.";
  }
  if (guards.length >= 2) return "A wall of guards. Play around it.";
  if (mine.length && !theirs.length) return "Our house. Keep it clean.";
  if (context.stonesLeft === 0) return "Last rock. This is the end.";
  if (result.team === -1) return "Empty house. First one in counts.";
  return "One shot stone. The end turns on this.";
}

export function grooveReport(field) {
  let deepest = 0;
  let points = 0;
  for (const line of field.lines) {
    for (const p of line.points) {
      points++;
      if (p.depth > deepest) deepest = p.depth;
    }
  }
  return { lines: field.lines.length, points, deepest };
}

export { grooveDepthAt };
