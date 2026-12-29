// LAST ROCK — shared constants, rinks, skips, shot types and words.
// The sheet is drawn left (hack) to right (house) so a whole end fits
// one glance: sheet, house, both teams, brush trail, end/hammer/score.
export const W = 1280;
export const H = 720;
export const SHEET = { x: 56, y: 118, w: 1168, h: 472 };
export const HOUSE = { x: 1032, y: 354, r: 152 };
export const BUTTON_R = 26;
export const STONE_R = 17;
export const HACK = { x: 132, y: 354 };
export const HOG_X = 742;          // far hog line: a stone must cross it
export const TEE_X = HOUSE.x;
export const BACK_X = HOUSE.x + HOUSE.r + 34;
export const CENTER_Y = HOUSE.y;
export const STONES_PER_END = 8;   // per team, alternating
export const FGZ_STONES = 5;       // free guard zone protects early guards
export const TEAMS = [
  { id: 0, name: "YOU", short: "YOU", color: "#e23b3b", dark: "#8f1d22",
    light: "#ff8a7a", handle: "#ffd9d2", glow: "rgba(255,92,72,.55)" },
  { id: 1, name: "RIVAL", short: "RIV", color: "#f2c230", dark: "#9a7410",
    light: "#ffe08a", handle: "#fff3cf", glow: "rgba(255,205,64,.55)" },
];
export const DIFFICULTIES = [
  { id: "club", name: "Club Night", aiError: 26, aiThink: 0.55,
    sweepPower: 1.25, grooveSteer: 1.15, blurb: "Friendly ice, honest mistakes." },
  { id: "provincial", name: "Provincial", aiError: 15, aiThink: 0.8,
    sweepPower: 1.0, grooveSteer: 1.0, blurb: "Skips who call a real end." },
  { id: "world", name: "World Final", aiError: 7, aiThink: 1.0,
    sweepPower: 0.85, grooveSteer: 0.9, blurb: "Every groove is a weapon." },
];
// Six named shots. weight is launch speed, curl is handle turn strength.
export const SHOT_TYPES = [
  { id: "draw", name: "Draw", key: "1", weight: 318, curl: 0.62,
    aim: "house", blurb: "Slide it into the rings and sit." },
  { id: "guard", name: "Guard", key: "2", weight: 268, curl: 0.5,
    aim: "guard", blurb: "Park a stone in front of the house." },
  { id: "freeze", name: "Freeze", key: "3", weight: 330, curl: 0.7,
    aim: "freeze", blurb: "Kiss a stone and stop touching it." },
  { id: "takeout", name: "Takeout", key: "4", weight: 452, curl: 0.34,
    aim: "hit", blurb: "Remove their stone, stay if you can." },
  { id: "peel", name: "Peel", key: "5", weight: 505, curl: 0.26,
    aim: "hit", blurb: "Blast the guard and roll away clean." },
  { id: "raise", name: "Raise", key: "6", weight: 392, curl: 0.44,
    aim: "raise", blurb: "Tap your own stone deeper into the house." },
];
// Eight rinks on the ladder. Ice changes: friction, curl, groove memory.
export const RINKS = [
  { id: "millpond", name: "Millpond Hall", town: "Two Rivers", ends: 4,
    friction: 62, curl: 30, grooveLife: 1.0, boss: false,
    ice: ["#dceef7", "#b9d9ea", "#8fbcd6"], ring: ["#2b6cb0", "#ffffff", "#c53030"],
    crowd: "#31556e", banner: "#2b6cb0",
    note: "Slow club ice. Grooves hold all end." },
  { id: "harbour", name: "Harbour Lights", town: "Port Sable", ends: 4,
    friction: 56, curl: 34, grooveLife: 0.95, boss: false,
    ice: ["#e2f0f4", "#bcdde6", "#8fc0cf"], ring: ["#0e7490", "#ffffff", "#be123c"],
    crowd: "#164e63", banner: "#0e7490",
    note: "Sea air. Stones curl late and hard." },
  { id: "granary", name: "Granary Rink", town: "Wheatfield", ends: 6,
    friction: 58, curl: 27, grooveLife: 1.1, boss: false,
    ice: ["#eef3e4", "#d3e2c2", "#aec79b"], ring: ["#3f6212", "#ffffff", "#b91c1c"],
    crowd: "#3f4a2a", banner: "#4d7c0f",
    note: "Deep grooves. Old lines steer like rails." },
  { id: "foundry", name: "Foundry Ice", town: "Ironbridge", ends: 6,
    friction: 50, curl: 31, grooveLife: 0.85, boss: false,
    ice: ["#e8e6df", "#c9c4b4", "#a39c88"], ring: ["#44403c", "#ffffff", "#b91c1c"],
    crowd: "#292524", banner: "#78716c",
    note: "Fast, keen ice. Weight is everything." },
  { id: "aurora", name: "Aurora Dome", town: "Northlight", ends: 6,
    friction: 54, curl: 38, grooveLife: 1.0, boss: false,
    ice: ["#e0e7ff", "#b6c4f2", "#8aa0e0"], ring: ["#4338ca", "#ffffff", "#dc2626"],
    crowd: "#1e1b4b", banner: "#4338ca",
    note: "Big curl under green sky. Play the bend." },
  { id: "cathedral", name: "Cathedral Sheet", town: "St. Veran", ends: 8,
    friction: 52, curl: 29, grooveLife: 0.9, boss: false,
    ice: ["#f3ead8", "#e0d0ae", "#c2ab7d"], ring: ["#7c2d12", "#ffffff", "#1d4ed8"],
    crowd: "#451a03", banner: "#9a3412",
    note: "Quiet building, loud takeouts." },
  { id: "glacier", name: "Glacier Bowl", town: "Whitepass", ends: 8,
    friction: 46, curl: 35, grooveLife: 1.2, boss: false,
    ice: ["#e6fbff", "#b8ecf7", "#7fd4ea"], ring: ["#0369a1", "#ffffff", "#dc2626"],
    crowd: "#082f49", banner: "#0284c7",
    note: "The fastest sheet on the ladder." },
  { id: "lastrock", name: "The Last Rock", town: "Championship", ends: 10,
    friction: 49, curl: 36, grooveLife: 1.15, boss: true,
    ice: ["#ece9ff", "#c7bfff", "#9d8ff2"], ring: ["#5b21b6", "#ffffff", "#e11d48"],
    crowd: "#2e1065", banner: "#6d28d9",
    note: "Champion's ice. She reads every groove." },
];
// Eight skips, one per rink, each with a distinct way of calling an end.
export const SKIPS = [
  { name: "Marta Venn", title: "The Millpond Regular", style: "draw",
    aggression: 0.25, guardLove: 0.35, grooveLove: 0.4, error: 1.25,
    coat: "#2b6cb0", skin: "#e8b08a", hair: "#5b3a29",
    line: "Nice and easy. The ice remembers kindness." },
  { name: "Jonas Pike", title: "Harbour Gunner", style: "takeout",
    aggression: 0.85, guardLove: 0.1, grooveLove: 0.3, error: 1.1,
    coat: "#0e7490", skin: "#c98a5e", hair: "#1c1917",
    line: "If it sits in my house, it leaves my house." },
  { name: "Ada Wheat", title: "Granary Architect", style: "guard",
    aggression: 0.35, guardLove: 0.9, grooveLove: 0.8, error: 1.0,
    coat: "#4d7c0f", skin: "#f0c297", hair: "#a16207",
    line: "First the wall. Then the garden behind it." },
  { name: "Ruth Calder", title: "Foundry Weight", style: "weight",
    aggression: 0.55, guardLove: 0.3, grooveLove: 0.5, error: 0.85,
    coat: "#57534e", skin: "#8a5a3b", hair: "#292524",
    line: "Hit the broom. Trust the weight. Nothing else." },
  { name: "Sanna Ilves", title: "Aurora Bender", style: "curl",
    aggression: 0.45, guardLove: 0.45, grooveLove: 1.0, error: 0.8,
    coat: "#4338ca", skin: "#f5d0b0", hair: "#e7e5e4",
    line: "Straight lines are for people with no imagination." },
  { name: "Father Luc", title: "Cathedral Patient", style: "freeze",
    aggression: 0.3, guardLove: 0.6, grooveLove: 0.65, error: 0.7,
    coat: "#9a3412", skin: "#d99e73", hair: "#78716c",
    line: "We do not chase. We arrive, and we stay." },
  { name: "Kira Snow", title: "Glacier Sprinter", style: "peel",
    aggression: 0.95, guardLove: 0.05, grooveLove: 0.45, error: 0.65,
    coat: "#0284c7", skin: "#f0c297", hair: "#0c4a6e",
    line: "Open ice. Open end. Watch this." },
  { name: "Vera Last", title: "Champion of the Groove", style: "groove",
    aggression: 0.7, guardLove: 0.7, grooveLove: 1.3, error: 0.45,
    coat: "#6d28d9", skin: "#e8b08a", hair: "#111827",
    line: "Every stone you threw is still playing. For me." },
];
export const CALLS = {
  draw: ["Draw to the button!", "Nice weight, sit it down!", "In the rings, stay there!"],
  guard: ["Guard the front door!", "Park it, park it!", "Wall up, wall up!"],
  freeze: ["Freeze right on it!", "Kiss it and stop!", "Touching! Beautiful!"],
  takeout: ["Take it out!", "Hit and stay!", "Remove that stone!"],
  peel: ["Peel the guard!", "Blast it clean!", "Open the house up!"],
  raise: ["Raise your own!", "Tap it deeper!", "Promote that stone!"],
  sweep: ["SWEEP! SWEEP! SWEEP!", "Brush it home!", "Melt the groove flat!"],
  groove: ["It caught the groove!", "The old line is steering it!", "Railroad! Right on the rail!"],
  score: ["Count them up!", "That end is yours!", "Hammer well spent!"],
  blank: ["Blank end. Hammer stays.", "Nobody scores. Again.", "A chess end. No points."],
};
export const ACHIEVEMENTS = [
  { id: "first-button", name: "Buttoned", note: "Finish a stone on the button." },
  { id: "groove-rider", name: "Groove Rider", note: "Score after riding an old groove." },
  { id: "double", name: "Double Takeout", note: "Remove two stones with one shot." },
  { id: "steal", name: "The Steal", note: "Score without the hammer." },
  { id: "blank-master", name: "Blank Master", note: "Blank an end on purpose, hammer kept." },
  { id: "champion", name: "Last Rock Champion", note: "Beat Vera Last in the final." },
  { id: "sweeper", name: "Broom of Fire", note: "Sweep one stone for three seconds." },
  { id: "wall", name: "The Wall", note: "Hold three guards in one end." },
];
export const TUTORIAL = [
  "Aim with the mouse. The dotted line is your stone's first path.",
  "Weight: Left / Right arrows or the slider. Curl: Q / E turn the handle.",
  "Pick a shot with keys 1-6: draw, guard, freeze, takeout, peel, raise.",
  "Press Enter or click THROW. Then HOLD Space to sweep.",
  "Every stone carves a groove. Later stones fall in and steer along it.",
  "Sweeping melts a groove flat and carries the stone farther, straighter.",
  "Closest stone scores: one point for each of yours nearer than theirs.",
  "Last stone of the end is the hammer. Score and you give it away.",
];
export function rinkById(id) {
  return RINKS.find((r) => r.id === id) || RINKS[0];
}
export function skipForRink(index) {
  return SKIPS[Math.max(0, Math.min(SKIPS.length - 1, index))];
}
export function shotById(id) {
  return SHOT_TYPES.find((s) => s.id === id) || SHOT_TYPES[0];
}
export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
export function lerp(a, b, t) {
  return a + (b - a) * t;
}
export function dist(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.hypot(dx, dy);
}
export function angleLerp(a, b, t) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}
export function seededRandom(seed) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
export function formatScoreLine(scores, ends) {
  const cells = [];
  for (let i = 0; i < ends; i++) {
    const v = scores[i];
    cells.push(v === undefined ? "·" : String(v));
  }
  return cells.join(" ");
}
