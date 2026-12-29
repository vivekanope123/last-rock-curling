// LAST ROCK — a complete curling game where every stone carves a
// groove, later stones fall in and steer along it, and sweeping
// melts the groove flat. Eight rinks, eight skips, real ends,
// hammer, free guard zone, draws, guards, freezes and takeouts.
import {
  W, H, HOUSE, CENTER_Y, RINKS, SKIPS, DIFFICULTIES, SHOT_TYPES,
  CALLS, STONES_PER_END, FGZ_STONES, TEAMS, clamp, dist, shotById,
  seededRandom,
} from "./config.js";
import {
  makeStone, makeGrooveField, launchStone, stepStones, anyMoving,
  applyHogRule, scoreEnd, shotStanding, simulateShot, isInHouse,
  isGuard, isInFreeGuardZone, snapshotStones, restoreStones,
  grooveDepthAt, distanceToButton, fadeGrooves,
} from "./physics.js";
import { chooseAiShot, describeEnd } from "./ai.js";
import {
  drawArena, drawSheet, drawGrooves, drawBrushTrail, drawStones,
  drawSweepers, drawSkip, drawAim, Particles, drawScoreboard,
  drawBanner, drawCallout, countingStoneIds, drawBanners,
  sans, panel,
} from "./render.js";
import {
  Buttons, drawTitle, drawMap, drawHow, drawResults,
  drawAchievements, drawPause, drawToast,
} from "./screens.js";
import {
  loadSave, storeSave, recordMatch, unlockAchievement,
} from "./campaign.js";
import {
  drawControls, drawGrooveMeter, drawTopButtons,
  sliderWeightFromX, WEIGHT_MIN, WEIGHT_MAX,
} from "./ui.js";
import { RinkAudio } from "./audio.js";
import { applyShotParam } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");

export class Game {
  constructor() {
    this.save = loadSave();
    this.difficulty = DIFFICULTIES.find(
      (d) => d.id === this.save.difficulty,
    ) || DIFFICULTIES[1];
    this.audio = new RinkAudio();
    this.audio.muted = this.save.muted;
    this.buttons = new Buttons();
    this.particles = new Particles();
    this.screen = "title"; // title | map | how | match | results | trophies
    this.phase = "aim";    // aim | slide | settle | endbreak | done
    this.time = 0;
    this.mouse = { x: W / 2, y: H / 2, down: false };
    this.keys = new Set();
    this.mapIndex = Math.min(this.save.unlocked - 1, RINKS.length - 1);
    this.aim = {
      shotId: "draw", weight: 318, curl: 0.62,
      x: HOUSE.x, y: CENTER_Y, team: 0,
    };
    this.sweeping = false;
    this.sweepHeat = 0;
    this.thrownStone = null;
    this.prediction = null;
    this.callout = null;
    this.banner = null;
    this.toast = null;
    this.endRead = "";
    this.aiTimer = 0;
    this.aiShot = null;
    this.settleTimer = 0;
    this.endTimer = 0;
    this.paused = false;
    this.staged = false;
    this.rng = seededRandom(Date.now() % 100000);
    this.match = null;
    this.matchChanges = null;
    this.preShotSnapshot = null;
    this.removedThisShot = [];
    this.announce("Last Rock. Every stone carves a groove.");
  }

  announce(msg) {
    if (statusEl) statusEl.textContent = msg;
  }

  // ------------------------------------------------------------ match flow
  startMatch(rinkIndex, opts) {
    const o = opts || {};
    const rink = RINKS[rinkIndex];
    const skip = SKIPS[rinkIndex];
    this.match = {
      rinkIndex,
      rink,
      skip,
      endsTotal: rink.ends,
      endIndex: 0,
      endScores: [],
      hammer: this.rng() < 0.5 ? 0 : 1,
      turnTeam: 0,
      thrownCount: [0, 0],
      shotNumber: 0,
      stones: [],
      field: makeGrooveField(),
      guardsHeld: 0,
      quick: !!o.quick,
    };
    this.screen = "match";
    this.paused = false;
    this.beginEnd();
    if (!o.staged) {
      this.showBanner(
        rink.name.toUpperCase(),
        `${skip.name} · ${skip.title} · ${rink.ends} ends`,
      );
      this.announce(`Match at ${rink.name} against ${skip.name}.`);
    }
  }

  beginEnd() {
    const m = this.match;
    m.stones = [];
    m.field = makeGrooveField();
    m.thrownCount = [0, 0];
    m.shotNumber = 0;
    m.guardsHeld = 0;
    // Non-hammer throws first; hammer throws the last rock.
    m.turnTeam = 1 - m.hammer;
    this.thrownStone = null;
    this.phase = "aim";
    this.resetAim();
    this.updateEndRead();
    if (m.turnTeam === 1) this.scheduleAi();
  }

  resetAim() {
    const shot = shotById(this.aim.shotId);
    this.aim.weight = shot.weight;
    this.aim.curl = shot.curl;
    this.aim.team = 0;
    const target = this.defaultAimPoint(shot);
    this.aim.x = target.x;
    this.aim.y = target.y;
    this.prediction = null;
  }

  defaultAimPoint(shot) {
    const m = this.match;
    if (!m) return { x: HOUSE.x, y: CENTER_Y };
    const foes = m.stones.filter(
      (s) => !s.removed && s.team === 1 && isInHouse(s),
    ).sort((a, b) => distanceToButton(a) - distanceToButton(b));
    const guards = m.stones.filter(
      (s) => !s.removed && s.team === 1 && isGuard(s),
    );
    const mine = m.stones.filter(
      (s) => !s.removed && s.team === 0 && !isInHouse(s) && s.x > HOUSE.x - 340,
    );
    switch (shot.aim) {
      case "guard":
        return { x: HOUSE.x - 232, y: CENTER_Y };
      case "hit":
        if (foes.length) return { x: foes[0].x, y: foes[0].y };
        if (guards.length) return { x: guards[0].x, y: guards[0].y };
        return { x: HOUSE.x, y: CENTER_Y };
      case "freeze":
        if (foes.length) return { x: foes[0].x - 36, y: foes[0].y };
        return { x: HOUSE.x - 30, y: CENTER_Y };
      case "raise":
        if (mine.length) return { x: mine[0].x, y: mine[0].y };
        return { x: HOUSE.x - 160, y: CENTER_Y };
      default:
        return { x: HOUSE.x, y: CENTER_Y };
    }
  }

  selectShot(shotId) {
    this.aim.shotId = shotId;
    const shot = shotById(shotId);
    this.aim.weight = shot.weight;
    this.aim.curl = shot.curl;
    const target = this.defaultAimPoint(shot);
    this.aim.x = target.x;
    this.aim.y = target.y;
    this.prediction = null;
    this.audio.uiClick();
    this.announce(`${shot.name}. ${shot.blurb}`);
  }

  aimLaunch() {
    const angle = Math.atan2(this.aim.y - CENTER_Y, this.aim.x - 132);
    return {
      team: 0,
      angle,
      weight: this.aim.weight,
      curl: this.aim.curl,
    };
  }

  refreshPrediction() {
    if (this.phase !== "aim" || !this.match) {
      this.prediction = null;
      return;
    }
    const m = this.match;
    this.prediction = simulateShot(m.stones, m.field, this.aimLaunch(), {
      friction: m.rink.friction,
      curlPower: m.rink.curl,
      grooveSteer: this.difficulty.grooveSteer,
      sweepPower: this.difficulty.sweepPower,
    }, 13);
  }

  throwPlayerStone() {
    if (this.phase !== "aim" || this.match.turnTeam !== 0) return;
    const launch = this.aimLaunch();
    const shot = shotById(this.aim.shotId);
    this.launch(0, launch, shot.name);
    this.call(CALLS[this.aim.shotId], 0);
  }

  launch(team, launch, label) {
    const m = this.match;
    this.preShotSnapshot = snapshotStones(m.stones);
    this.removedThisShot = [];
    const stone = makeStone(team);
    m.stones.push(stone);
    launchStone(stone, launch.angle, launch.weight, launch.curl);
    this.thrownStone = stone;
    this.phase = "slide";
    this.slideTime = 0;
    this.sweepHeat = 0;
    m.thrownCount[team]++;
    m.shotNumber++;
    if (team === 0) this.save.stonesThrown++;
    this.audio.ensure();
    this.audio.throwWhoosh();
    this.audio.release();
    this.announce(`${team === 0 ? "You throw" : `${m.skip.name} throws`} ${label || "a stone"}.`);
  }

  scheduleAi() {
    this.phase = "ai-think";
    this.aiTimer = 1.15;
    this.aiShot = null;
  }

  takeAiShot() {
    const m = this.match;
    const context = {
      shotNumber: m.shotNumber,
      stonesLeft: STONES_PER_END - m.thrownCount[1] - 1,
      hammer: m.hammer,
    };
    const shot = chooseAiShot({
      stones: m.stones,
      field: m.field,
      rink: m.rink,
      skip: m.skip,
      difficulty: this.difficulty,
      aiTeam: 1,
      context,
      rng: this.rng,
    });
    this.aiShot = shot;
    this.launch(1, shot, shot.name);
    this.call([shot.name + "!"], 1);
  }

  call(lines, team) {
    if (!lines || !lines.length) return;
    const text = lines[Math.floor(this.rng() * lines.length)];
    this.callout = { text, team, born: this.time };
  }

  showBanner(title, subtitle) {
    this.banner = { title, subtitle, born: this.time };
  }

  showToast(text) {
    this.toast = { text, born: this.time };
  }

  award(id) {
    const got = unlockAchievement(this.save, id);
    if (got) this.showToast(`🏆 ${got.name} — ${got.note}`);
  }

  // -------------------------------------------------------- shot resolving
  updateSlide(dt) {
    const m = this.match;
    this.slideTime += dt;
    const thrown = this.thrownStone;
    const playerStone = m.turnTeam === 0;
    let sweeping = false;
    if (playerStone) {
      sweeping = this.keys.has(" ") || this.mouse.down;
    } else if (this.aiShot && this.aiShot.sweepPlan && thrown) {
      sweeping = this.aiShot.sweepPlan(thrown, this.slideTime);
    }
    this.sweeping = sweeping && thrown && thrown.moving;
    this.sweepHeat = clamp(
      this.sweepHeat + (this.sweeping ? dt * 0.55 : -dt * 0.8), 0, 1,
    );
    const steps = Math.max(1, Math.round(dt / (1 / 120)));
    const sub = dt / steps;
    for (let i = 0; i < steps; i++) {
      const events = stepStones(m.stones, sub, {
        friction: m.rink.friction,
        curlPower: m.rink.curl,
        sweeping: this.sweeping,
        sweepPower: this.difficulty.sweepPower,
        grooveSteer: this.difficulty.grooveSteer,
        field: m.field,
        thrownId: thrown ? thrown.id : -1,
        events: [],
      });
      this.handlePhysicsEvents(events);
    }
    fadeGrooves(m.field, dt, 1 / m.rink.grooveLife);
    const speed = thrown ? Math.hypot(thrown.vx, thrown.vy) : 0;
    this.audio.updateStone(
      speed, this.sweeping, thrown ? clamp(thrown.grooveRide, 0, 1) : 0,
    );
    if (thrown && thrown.moving && speed > 60 && this.rng() < 0.5) {
      this.particles.spray(
        thrown.x, thrown.y, -thrown.vx / speed, -thrown.vy / speed, 2,
      );
    }
    if (!anyMoving(m.stones)) {
      this.phase = "settle";
      this.settleTimer = 0.85;
      this.audio.updateStone(0, false, 0);
    }
  }

  handlePhysicsEvents(events) {
    for (const e of events) {
      if (e.type === "clack") {
        this.audio.clack(e.power);
        this.particles.burst(e.x, e.y, 10 + e.power * 16, "#e0f2fe", 150, 0.55);
        if (e.power > 0.55) this.call(CALLS.takeout, this.match.turnTeam);
      } else if (e.type === "groove") {
        this.audio.grooveCatch();
        this.call(CALLS.groove, e.stone.team);
        if (e.stone.team === 0) this.save.grooveRides++;
      } else if (e.type === "out") {
        this.removedThisShot.push(e.stone);
      }
    }
  }

  resolveShot() {
    const m = this.match;
    const thrown = this.thrownStone;
    // Hog-line rule.
    if (thrown && applyHogRule(thrown)) {
      this.showToast("Hogged! Short of the hog line — stone removed.");
      this.announce("Hogged stone removed.");
    }
    // Free guard zone: early in the end, an opponent guard removed
    // from the zone is restored and the thrown stone comes off.
    const earlyEnd = m.shotNumber <= FGZ_STONES;
    if (earlyEnd && this.preShotSnapshot) {
      const violated = this.preShotSnapshot.some((snap) => {
        if (snap.team === m.turnTeam || snap.removed) return false;
        const now = m.stones.find((s) => s.id === snap.id);
        const wasGuard = snap.x > 742 && snap.x < HOUSE.x - HOUSE.r * 0.55 &&
          Math.abs(snap.y - CENTER_Y) < HOUSE.r;
        return wasGuard && now && (now.removed || !isInFreeGuardZone(now));
      });
      if (violated) {
        restoreStones(m.stones, this.preShotSnapshot);
        if (thrown) thrown.removed = true;
        this.showToast("Free guard zone! Guard restored, stone removed.");
        this.announce("Free guard zone violation. Guard restored.");
      }
    }
    // Achievements and celebrations.
    if (thrown && !thrown.removed && thrown.team === 0) {
      if (distanceToButton(thrown) < 30) {
        this.award("first-button");
        this.audio.buttonChime();
        this.particles.confetti(thrown.x, thrown.y, 42);
      }
      if (thrown.sweptFor > 3) this.award("sweeper");
      const foeRemoved = this.removedThisShot.filter((s) => s.team === 1);
      if (foeRemoved.length >= 2) this.award("double");
    }
    const guards = m.stones.filter((s) => !s.removed && s.team === 0 && isGuard(s));
    if (guards.length >= 3) this.award("wall");
    this.updateEndRead();
    // Next stone, or score the end.
    const totalThrown = m.thrownCount[0] + m.thrownCount[1];
    if (totalThrown >= STONES_PER_END * 2) {
      this.scoreCurrentEnd();
      return;
    }
    m.turnTeam = 1 - m.turnTeam;
    this.thrownStone = null;
    if (m.turnTeam === 1) {
      this.scheduleAi();
    } else {
      this.phase = "aim";
      this.resetAim();
      this.refreshPrediction();
    }
  }

  scoreCurrentEnd() {
    const m = this.match;
    const result = scoreEnd(m.stones);
    const scores = [0, 0];
    if (result.team >= 0) scores[result.team] = result.points;
    m.endScores[m.endIndex] = scores;
    this.save.endsPlayed++;
    this.phase = "endbreak";
    this.endTimer = 3.4;
    if (result.team === -1) {
      this.showBanner("BLANK END", "No score — the hammer stays put.");
      this.audio.blankSting();
      this.call(CALLS.blank, m.hammer);
      if (m.hammer === 0) this.award("blank-master");
      // Hammer retained on a blank end.
    } else {
      const ours = result.team === 0;
      const steal = result.team !== m.hammer;
      this.showBanner(
        ours ? `YOU SCORE ${result.points}` : `${m.skip.name.split(" ")[0].toUpperCase()} SCORES ${result.points}`,
        steal ? "A steal — scored without the hammer!" :
          `End ${m.endIndex + 1} of ${m.endsTotal}`,
      );
      this.audio.scoreSting(result.points, ours);
      this.call(CALLS.score, result.team);
      if (ours && steal) this.award("steal");
      const rodeGroove = result.counting.some((s) => s.grooveRide > 0.5);
      if (ours && rodeGroove) this.award("groove-rider");
      if (ours) {
        const c = result.counting[0];
        if (c) this.particles.confetti(c.x, c.y, 70);
      }
      // Scoring team gives up the hammer.
      m.hammer = 1 - result.team;
    }
    this.announce(this.banner.title);
    storeSave(this.save);
  }

  advanceAfterEnd() {
    const m = this.match;
    m.endIndex++;
    if (m.endIndex >= m.endsTotal) {
      this.finishMatch();
      return;
    }
    this.beginEnd();
    this.showBanner(
      `END ${m.endIndex + 1}`,
      m.hammer === 0 ? "You hold the hammer 🔨" :
        `${m.skip.name} holds the hammer 🔨`,
    );
  }

  finishMatch() {
    const m = this.match;
    const totals = [0, 0];
    for (const s of m.endScores) {
      if (s) { totals[0] += s[0]; totals[1] += s[1]; }
    }
    this.matchChanges = recordMatch(
      this.save, m.rinkIndex, totals[0], totals[1],
    );
    this.phase = "done";
    this.screen = "results";
    if (totals[0] > totals[1]) this.audio.fanfare();
    else if (totals[0] < totals[1]) this.audio.defeat();
    this.announce(`Match over. ${totals[0]} to ${totals[1]}.`);
  }

  updateEndRead() {
    const m = this.match;
    if (!m) return;
    const standing = shotStanding(m.stones);
    const aiRead = describeEnd(m.stones, 1, {
      shotNumber: m.shotNumber,
      stonesLeft: STONES_PER_END - m.thrownCount[1],
      hammer: m.hammer,
    });
    const scoreText = standing.leader === -1
      ? "House empty."
      : standing.leader === 0
        ? `You sit ${standing.count}.`
        : `${m.skip.name.split(" ")[0]} sits ${standing.count}.`;
    this.endRead = `${scoreText} ${aiRead}`;
  }

  // ---------------------------------------------------------------- update
  update(dt) {
    this.time += dt;
    this.particles.update(dt);
    const inMenu = this.screen !== "match";
    this.audio.updateMusic(dt, inMenu);
    if (this.screen !== "match" || this.paused || this.staged) return;
    if (this.phase === "ai-think") {
      this.aiTimer -= dt;
      if (this.aiTimer <= 0) this.takeAiShot();
    } else if (this.phase === "slide") {
      this.updateSlide(dt);
    } else if (this.phase === "settle") {
      this.settleTimer -= dt;
      if (this.settleTimer <= 0) this.resolveShot();
    } else if (this.phase === "endbreak") {
      this.endTimer -= dt;
      if (this.endTimer <= 0) this.advanceAfterEnd();
    } else if (this.phase === "aim") {
      this.handleAimKeys(dt);
    }
  }

  handleAimKeys(dt) {
    let changed = false;
    if (this.keys.has("arrowleft")) {
      this.aim.weight = clamp(this.aim.weight - dt * 130, WEIGHT_MIN, WEIGHT_MAX);
      changed = true;
    }
    if (this.keys.has("arrowright")) {
      this.aim.weight = clamp(this.aim.weight + dt * 130, WEIGHT_MIN, WEIGHT_MAX);
      changed = true;
    }
    if (this.keys.has("arrowup")) {
      this.aim.y = clamp(this.aim.y - dt * 260, 140, 568);
      changed = true;
    }
    if (this.keys.has("arrowdown")) {
      this.aim.y = clamp(this.aim.y + dt * 260, 140, 568);
      changed = true;
    }
    if (this.keys.has("q")) {
      this.aim.curl = clamp(this.aim.curl - dt * 1.6, -1, 1);
      changed = true;
    }
    if (this.keys.has("e")) {
      this.aim.curl = clamp(this.aim.curl + dt * 1.6, -1, 1);
      changed = true;
    }
    if (changed) this.refreshPrediction();
  }

  // ------------------------------------------------------------------ draw
  draw() {
    this.buttons.clear();
    ctx.clearRect(0, 0, W, H);
    if (this.screen === "title") {
      drawTitle(ctx, this, this.buttons, this.mouse);
    } else if (this.screen === "map") {
      drawMap(ctx, this, this.buttons, this.mouse);
    } else if (this.screen === "how") {
      drawHow(ctx, this, this.buttons);
    } else if (this.screen === "results") {
      drawResults(ctx, this, this.buttons);
    } else if (this.screen === "trophies") {
      drawAchievements(ctx, this, this.buttons);
    } else if (this.screen === "match") {
      this.drawMatch();
    }
    drawToast(ctx, this.toast, this.time);
    if (this.paused && this.screen === "match") {
      drawPause(ctx, this, this.buttons);
    }
  }

  drawMatch() {
    const m = this.match;
    drawArena(ctx, m.rink, this.time, m.rinkIndex * 13 + 7);
    drawBanners(ctx, m.rink);
    drawSheet(ctx, m.rink, this.time);
    drawGrooves(ctx, m.field, this.time);
    if (this.thrownStone) drawBrushTrail(ctx, this.thrownStone, this.time);
    // The skip holding the broom at the far end, and the thrower.
    const skipTeam = m.turnTeam === 0 ? 1 : 0;
    drawSkip(ctx, HOUSE.x + 128, CENTER_Y - 128,
      skipTeam === 1 ? m.skip.coat : TEAMS[0].color, this.time, true);
    sans(ctx, skipTeam === 1 ? m.skip.name : "Your skip",
      HOUSE.x + 128, CENTER_Y - 178, 15, "#ffffff", "center", 800);
    if (this.phase === "aim") {
      drawAim(ctx, this.aim, this.prediction, this.time);
      const depth = grooveDepthAt(m.field, this.aim.x, this.aim.y);
      drawGrooveMeter(ctx, depth, 40, 516);
    }
    const result = scoreEnd(m.stones);
    drawStones(ctx, m.stones, countingStoneIds(m.stones, result),
      this.thrownStone ? this.thrownStone.id : -1);
    if (this.thrownStone && this.thrownStone.moving) {
      drawSweepers(ctx, this.thrownStone, this.sweeping, this.time,
        TEAMS[this.thrownStone.team].dark);
    }
    this.particles.draw(ctx);
    // Scoreboard top-left over the crowd: end, hammer, score — always.
    drawScoreboard(ctx, m, m.skip, 28, 14);
    panel(ctx, 566, 12, 500, 62, "rgba(8,28,48,.82)", "rgba(148,197,255,.4)");
    sans(ctx, `End ${m.endIndex + 1} of ${m.endsTotal} · Hammer: ` +
      `${m.hammer === 0 ? "YOU" : m.skip.name.split(" ")[0].toUpperCase()}`,
      816, 32, 20, "#ffffff", "center", 900);
    sans(ctx, m.rink.note, 816, 58, 15, "#bae6fd", "center", 700);
    drawTopButtons(ctx, this, this.buttons);
    drawControls(ctx, this, this.buttons);
    if (this.callout) {
      const age = this.time - this.callout.born;
      if (age < 2.6 || this.staged) {
        drawCallout(ctx, this.callout.text, this.callout.team,
          this.staged ? 1 : Math.min(1, age * 5, (2.6 - age) * 2));
      }
    }
    if (this.banner && !this.staged) {
      const age = this.time - this.banner.born;
      if (age < 2.8) {
        drawBanner(ctx, this.banner.title, this.banner.subtitle,
          Math.min(1, age * 4, (2.8 - age) * 1.6));
      }
    }
    if (this.phase === "ai-think") {
      panel(ctx, W / 2 - 230, 150, 460, 54, "rgba(8,28,48,.9)",
        "rgba(250,204,21,.6)");
      sans(ctx, `${m.skip.name} is reading the grooves…`,
        W / 2, 178, 20, "#fde68a", "center", 900);
    }
  }

  // ----------------------------------------------------------------- input
  onClick(mx, my) {
    this.audio.ensure();
    const hit = this.buttons.hit(mx, my);
    if (hit) {
      this.handleButton(hit);
      return;
    }
    if (this.screen === "match" && this.phase === "aim" && !this.paused) {
      // Clicking the sheet sets the broom target.
      if (my > 118 && my < 590 && mx > 200) {
        this.aim.x = clamp(mx, 300, 1210);
        this.aim.y = clamp(my, 140, 568);
        this.refreshPrediction();
        this.audio.uiClick();
      }
    }
  }

  handleButton(hit) {
    const id = hit.id;
    this.audio.uiClick();
    if (id === "play") {
      this.screen = "map";
      this.mapIndex = Math.min(this.save.unlocked - 1, RINKS.length - 1);
    } else if (id === "quick") {
      const idx = Math.min(this.save.unlocked - 1, RINKS.length - 1);
      this.startMatch(idx, { quick: true });
    } else if (id === "how") {
      this.screen = "how";
    } else if (id === "back") {
      this.screen = this.screen === "how" || this.screen === "trophies"
        ? "title" : "title";
    } else if (id.startsWith("diff:")) {
      const d = DIFFICULTIES.find((x) => x.id === id.slice(5));
      if (d) {
        this.difficulty = d;
        this.save.difficulty = d.id;
        storeSave(this.save);
      }
    } else if (id.startsWith("rink:")) {
      this.mapIndex = hit.data;
    } else if (id === "start-match") {
      if (this.mapIndex < this.save.unlocked) {
        this.startMatch(this.mapIndex);
      }
    } else if (id === "rematch") {
      this.startMatch(this.match.rinkIndex);
    } else if (id === "to-map") {
      this.screen = "map";
      this.mapIndex = Math.min(this.save.unlocked - 1, RINKS.length - 1);
    } else if (id === "to-title") {
      this.screen = "title";
    } else if (id === "pause") {
      this.paused = true;
    } else if (id === "resume") {
      this.paused = false;
    } else if (id === "restart-match") {
      this.paused = false;
      this.startMatch(this.match.rinkIndex);
    } else if (id === "quit-map") {
      this.paused = false;
      this.screen = "map";
    } else if (id === "mute") {
      this.save.muted = !this.save.muted;
      this.audio.setMuted(this.save.muted);
      storeSave(this.save);
    } else if (id.startsWith("shot:")) {
      if (this.phase === "aim") this.selectShot(id.slice(5));
    } else if (id === "throw") {
      this.throwPlayerStone();
    } else if (id === "curl-left") {
      this.aim.curl = clamp(this.aim.curl - 0.18, -1, 1);
      this.refreshPrediction();
    } else if (id === "curl-right") {
      this.aim.curl = clamp(this.aim.curl + 0.18, -1, 1);
      this.refreshPrediction();
    } else if (id === "weight-track") {
      this.aim.weight = sliderWeightFromX(this, this.mouse.x);
      this.refreshPrediction();
    }
  }

  onKeyDown(key) {
    const k = key.toLowerCase();
    this.keys.add(k);
    this.audio.ensure();
    if (k === "m") {
      this.save.muted = !this.save.muted;
      this.audio.setMuted(this.save.muted);
      storeSave(this.save);
      return;
    }
    if (this.screen === "title" && (k === "enter" || k === " ")) {
      this.screen = "map";
      return;
    }
    if (k === "escape") {
      if (this.screen === "match") this.paused = !this.paused;
      else if (this.screen !== "title") this.screen = "title";
      return;
    }
    if (this.screen !== "match" || this.paused) return;
    const shot = SHOT_TYPES.find((s) => s.key === k);
    if (shot && this.phase === "aim") this.selectShot(shot.id);
    if (k === "enter" && this.phase === "aim") this.throwPlayerStone();
    if (k === "t") this.screen = "trophies";
  }

  onKeyUp(key) {
    this.keys.delete(key.toLowerCase());
  }
}

// ------------------------------------------------------------------- boot
function fitCanvas() {
  canvas.width = W;
  canvas.height = H;
  canvas.style.width = "100vw";
  canvas.style.height = "100vh";
}

const game = new Game();
window.__lastRock = game;

const params = new URLSearchParams(window.location.search);
const staged = applyShotParam(game, params);
if (!staged && params.get("shot") === "title") {
  game.screen = "title";
  game.staged = true;
}
if (game.screen === "match" && game.phase === "aim") {
  game.refreshPrediction();
}

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (W / rect.width),
    y: (event.clientY - rect.top) * (H / rect.height),
  };
}

canvas.addEventListener("mousemove", (event) => {
  const p = toGameCoords(event);
  game.mouse.x = p.x;
  game.mouse.y = p.y;
  if (game.mouse.down && game.screen === "match" && game.phase === "aim") {
    const hit = game.buttons.hit(p.x, p.y);
    if (hit && hit.id === "weight-track") {
      game.aim.weight = sliderWeightFromX(game, p.x);
      game.refreshPrediction();
    }
  }
});
canvas.addEventListener("mousedown", (event) => {
  const p = toGameCoords(event);
  game.mouse.x = p.x;
  game.mouse.y = p.y;
  game.mouse.down = true;
  game.onClick(p.x, p.y);
});
window.addEventListener("mouseup", () => {
  game.mouse.down = false;
});
canvas.addEventListener("wheel", (event) => {
  if (game.screen === "match" && game.phase === "aim") {
    event.preventDefault();
    game.aim.weight = clamp(
      game.aim.weight - Math.sign(event.deltaY) * 9,
      WEIGHT_MIN, WEIGHT_MAX,
    );
    game.refreshPrediction();
  }
}, { passive: false });
window.addEventListener("keydown", (event) => {
  if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(
    event.key.toLowerCase(),
  )) {
    event.preventDefault();
  }
  if (!event.repeat) game.onKeyDown(event.key);
  else game.keys.add(event.key.toLowerCase());
});
window.addEventListener("keyup", (event) => game.onKeyUp(event.key));
window.addEventListener("resize", fitCanvas);
fitCanvas();

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  game.update(dt);
  game.draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A tiny self-check the smoke test can read from the console.
window.__lastRockCounts = {
  rinks: RINKS.length,
  skips: SKIPS.length,
  shots: SHOT_TYPES.length,
  difficulties: DIFFICULTIES.length,
  stonesPerEnd: STONES_PER_END,
};
