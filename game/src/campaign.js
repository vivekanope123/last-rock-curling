// The ladder: eight rinks from Millpond Hall to Vera Last's sheet.
// Progress, stars and achievements persist between visits.
import { RINKS, ACHIEVEMENTS } from "./config.js";

const SAVE_KEY = "last-rock-curling-save-v1";

export function freshSave() {
  return {
    unlocked: 1,               // rinks available on the map
    stars: {},                 // rinkId -> 0..3
    bestMargin: {},            // rinkId -> best winning margin
    wins: 0,
    losses: 0,
    endsPlayed: 0,
    stonesThrown: 0,
    grooveRides: 0,
    achievements: {},
    difficulty: "provincial",
    muted: false,
    champion: false,
  };
}

export function loadSave() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return freshSave();
    const parsed = JSON.parse(raw);
    return { ...freshSave(), ...parsed };
  } catch (err) {
    return freshSave();
  }
}

export function storeSave(save) {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch (err) {
    // Private mode or a hosted sandbox: play on without saving.
  }
}

export function totalStars(save) {
  return Object.values(save.stars).reduce((a, b) => a + b, 0);
}

export function rinkState(save, index) {
  const rink = RINKS[index];
  if (index >= save.unlocked) return "locked";
  if ((save.stars[rink.id] || 0) > 0) return "won";
  return "open";
}

// Record a finished match. Returns what changed, for the results card.
export function recordMatch(save, rinkIndex, playerScore, rivalScore) {
  const rink = RINKS[rinkIndex];
  const won = playerScore > rivalScore;
  const margin = playerScore - rivalScore;
  const changes = { won, margin, newUnlock: false, stars: 0, champion: false };
  if (won) {
    save.wins++;
    const stars = margin >= 6 ? 3 : margin >= 3 ? 2 : 1;
    changes.stars = stars;
    if (stars > (save.stars[rink.id] || 0)) save.stars[rink.id] = stars;
    if (margin > (save.bestMargin[rink.id] || 0)) {
      save.bestMargin[rink.id] = margin;
    }
    if (rinkIndex + 1 < RINKS.length && save.unlocked < rinkIndex + 2) {
      save.unlocked = rinkIndex + 2;
      changes.newUnlock = true;
    }
    if (rink.boss) {
      save.champion = true;
      changes.champion = true;
      unlockAchievement(save, "champion");
    }
  } else {
    save.losses++;
  }
  storeSave(save);
  return changes;
}

export function unlockAchievement(save, id) {
  if (save.achievements[id]) return null;
  save.achievements[id] = Date.now();
  storeSave(save);
  return ACHIEVEMENTS.find((a) => a.id === id) || null;
}

// Map node positions: a winding road of rinks across a winter valley.
export const MAP_NODES = [
  { x: 150, y: 486 }, { x: 300, y: 392 }, { x: 438, y: 478 },
  { x: 566, y: 356 }, { x: 700, y: 454 }, { x: 826, y: 332 },
  { x: 958, y: 434 }, { x: 1108, y: 292 },
];

export function mapRoadPoints() {
  const pts = [];
  for (let i = 0; i < MAP_NODES.length - 1; i++) {
    const a = MAP_NODES[i];
    const b = MAP_NODES[i + 1];
    for (let t = 0; t <= 1; t += 0.05) {
      // A gentle S-curve between neighbouring rinks.
      const bend = Math.sin(t * Math.PI) * 34 * (i % 2 ? -1 : 1);
      pts.push({
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t + bend * (1 - Math.abs(t - 0.5) * 2),
      });
    }
  }
  return pts;
}

// End-by-end scoreboard model shared by render and results.
export function scoreboardModel(match) {
  const rows = [0, 1].map((team) => {
    const cells = [];
    let total = 0;
    for (let e = 0; e < match.endsTotal; e++) {
      const v = match.endScores[e]
        ? match.endScores[e][team]
        : null;
      cells.push(v);
      if (v) total += v;
    }
    return { team, cells, total };
  });
  return rows;
}

export function matchWinner(match) {
  const rows = scoreboardModel(match);
  if (rows[0].total === rows[1].total) return -1;
  return rows[0].total > rows[1].total ? 0 : 1;
}

export function endsRemaining(match) {
  return match.endsTotal - match.endIndex;
}

// Can the trailing team still catch up? Used for concede prompts
// and for the skip's late-match aggression.
export function matchIsAlive(match) {
  const rows = scoreboardModel(match);
  const diff = Math.abs(rows[0].total - rows[1].total);
  const left = endsRemaining(match);
  return diff <= left * 4;
}

export function trophyLine(save) {
  if (save.champion) return "Champion of the Groove — Vera Last, beaten.";
  const stars = totalStars(save);
  if (stars >= 12) return "A skip the whole valley talks about.";
  if (stars >= 6) return "Provincial contender. The road continues.";
  if (stars >= 1) return "First rink taken. Seven sheets to go.";
  return "The ladder starts at Millpond Hall.";
}
