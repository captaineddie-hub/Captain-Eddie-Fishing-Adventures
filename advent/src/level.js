import { DAYS, PRIZES, LINKS } from "./data.js";
import { sfx, startMusic, initAudio, setMusic, setSfx, musicIsOn, sfxIsOn, voice } from "./audio.js";
import { title, body, button, panel, snow, fadeTo, FONT, BODY, CREAM } from "./ui.js";
import { record, dayRec, isOpen, markShared, SHARE_BONUS, streakNow, todayDay, STREAK_BONUS, STREAK_CAP } from "./save.js";
import { backdrop } from "./backdrop.js";
import { track } from "./track.js";
import { submit, entrant, signupForm, PRIZE } from "./contest.js";

const BOAT_X = 300;          // the boat's screen x (the world scrolls past it)
const SPEED = 300;           // px/s base
const GRAV = 1500, HOP_V = -820;   // floaty hops: about 0.9 s in the air, enough to clear anything
const THROW_VX = 420, THROW_VY = -720, THROW_G = 1500;   // present flight (relative to the water)
const BASE_WATER = 566;      // water line at mid tide
const TIDE_SPAN = 34;        // px of water level between low and high

// where each drop-off takes a present (texture px): y of the surface, x range
const ZONES = {
  dock: { y: 86, x0: 8, x1: 236, bottom: 20 }, house0: { y: 216, x0: 4, x1: 246, bottom: 22 },
  sailboat: { y: 178, x0: 10, x1: 160, bottom: 14 }, pier: { y: 84, x0: 0, x1: 320, bottom: 24 },
  hospital: { y: 158, x0: 12, x1: 318, bottom: 24 }, museum: { y: 158, x0: 12, x1: 318, bottom: 24 },
  pirate: { y: 182, x0: 14, x1: 266, bottom: 20 }, tower: { y: 30, x0: 14, x1: 126, bottom: 18 },
  fleet0: { y: 146, x0: 12, x1: 210, bottom: 10 }, bigtree0: { y: 316, x0: 30, x1: 210, bottom: 24 },
};
const HAZ = { // collision boxes (screen px, relative to the object's water-line origin)
  buoy: { w: 26, h: 44 }, log: { w: 96, h: 18 }, jetski: { w: 104, h: 54 }, pelicanSit: { w: 70, h: 40 },
  turtle: { w: 80, h: 16 }, sandbar: { w: 0, h: 0 },
};

function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export class Level extends Phaser.Scene {
  constructor() { super("Level"); }
  init(data) { this.day = data.day || 1; this.cfg = DAYS[this.day - 1]; }

  create() {
    track("level_start", { day: this.day });
    const cfg = this.cfg;
    this.cameras.main.fadeIn(300, 8, 26, 38);
    this.rng = mulberry(this.day * 7919);
    this.t = 0; this.dist = 0; this.L = cfg.len * SPEED;
    this.grace = Math.round(cfg.len * 0.25); // extra cushion so new players can finish; scoring and stars ignore it
    this.timeLeft = Math.round(cfg.len * (this.day <= 3 ? 1.3 : 1.2)) + this.grace; this.extraT = this.timeLeft - Math.round(cfg.len * (this.day <= 2 ? 0.92 : 0.84 - this.day * 0.006)); this.score = 0; this.combo = 0; this.bestCombo = 0;
    this.delivered = 0; this.perfects = 0; this.coins = 0; this.hits = 0; this.turtlesSaved = 0; this.dolphinBonus = 0;
    this.gotOrn = false; this.state = "intro";
    let tutDone = false; try { tutDone = localStorage.getItem("tiki_tut_done") === "1"; } catch (e) {}
    this.tut = this.day === 1 && !tutDone ? 0 : -1; this.boost = 0; this.inv = 0;
    this.jy = 0; this.vy = 0; this.holdT = 0; this.holding = false; this.onWater = true;
    this.tide = cfg.tide[0]; this.waterY = this.waterAt(0);
    this.bd = backdrop(this, cfg.theme, this.waterY);
    if (this.bd.night) snow(this, 45, 40);
    this.objs = []; this.presentsAir = [];
    this.buildCourse();
    this.stock = this.targetsTotal + 4;
    this.makeBoat();
    this.makeHud();
    this.ring = this.add.image(0, 0, "ring").setDepth(30).setAlpha(0.85);
    this.fx = this.add.particles(0, 0, "spark", { lifespan: 600, speed: { min: 80, max: 240 }, scale: { start: 1.2, end: 0 }, emitting: false }).setDepth(60);
    this.splash = this.add.particles(0, 0, "drop", { lifespan: 700, speedY: { min: -320, max: -140 }, speedX: { min: -120, max: 120 }, gravityY: 900, scale: { start: 1, end: 0.3 }, emitting: false }).setDepth(41);
    this.wake = this.add.particles(0, 0, "drop", { lifespan: 900, speedX: { min: -260, max: -160 }, speedY: { min: -40, max: 10 }, gravityY: 120, scale: { start: 1.1, end: 0 }, alpha: { start: 0.8, end: 0 }, frequency: 40, follow: null }).setDepth(19);
    this.setupInput();
    this.showIntro();
    startMusic();
  }

  waterAt(p) { // tide moves from start to end over the course
    const t = this.cfg.tide[0] + (this.cfg.tide[1] - this.cfg.tide[0]) * Phaser.Math.Clamp(p, 0, 1);
    this.tide = t;
    return BASE_WATER + (0.5 - t) * TIDE_SPAN * 2;
  }

  // ------------------------------------------------------------ course
  buildCourse() {
    const cfg = this.cfg, R = this.rng, L = this.L;
    // drop-offs
    const n = Math.round(cfg.len / 4.3);
    this.targetsTotal = 0;
    let x = 900;
    const specialAt = cfg.special === "tree" ? Math.floor(n / 2) : -1;
    for (let i = 0; i < n && x < L - 700; i++) {
      let kind = cfg.targets[Math.floor(R() * cfg.targets.length)];
      if (i === specialAt) kind = "bigtree";
      this.addTarget(kind, x);
      x += SPEED * (3.6 + R() * 1.6);
    }
    // hazards, spaced so there is always a clean landing between them
    const kinds = Object.keys(cfg.mix), total = kinds.reduce((a, k) => a + cfg.mix[k], 0);
    let hx = 1100;
    const ornAt = L * (0.35 + R() * 0.4);
    let ornPlaced = false, crateEvery = SPEED * 14, nextCrate = SPEED * 10, boostAt = [L * (0.3 + R() * 0.15), L * (0.7 + R() * 0.1)];
    while (hx < L - 500) {
      let r = R() * total, kind = kinds[0];
      for (const k of kinds) { r -= cfg.mix[k]; if (r <= 0) { kind = k; break; } }
      if (kind === "dolphin") { this.objs.push({ type: "dolphin", x: hx, t0: -1 }); hx += SPEED * 1.2; continue; }
      if (this.day === 1 && !this.objs.some(o => o.type === "haz")) kind = "buoy";
      this.addHazard(kind, hx);
      // sand dollars: an arc over the hazard (rewarding the hop) or a line after it
      if (R() < 0.55) for (let k = 0; k < 5; k++) this.objs.push({ type: "coin", x: hx - 120 + k * 60, y: -40 - Math.sin(k / 4 * Math.PI) * 120 });
      else for (let k = 0; k < 4; k++) this.objs.push({ type: "coin", x: hx + 220 + k * 50, y: -30 });
      if (!ornPlaced && hx > ornAt) { this.objs.push({ type: "orn", x: hx, y: -235 }); ornPlaced = true; }
      if (hx > nextCrate) { this.objs.push({ type: "crate", x: hx + 260, y: -8 }); nextCrate += crateEvery; }
      for (let b = 0; b < boostAt.length; b++) if (boostAt[b] && hx > boostAt[b]) { this.objs.push({ type: "conch", x: hx + 330, y: -150 }); boostAt[b] = 0; }
      const gap = 1.25 + R() * 1.1 - Math.min(0.35, this.day * 0.014);
      hx += SPEED * gap * (kind === "jetski" ? 1.4 : 1);
    }
    if (!ornPlaced) this.objs.push({ type: "orn", x: L * 0.6, y: -235 });
    this.objs.push({ type: "finish", x: L });
    // sprites are created lazily when they come near the screen
    this.objs.sort((a, b) => a.x - b.x);
  }

  addTarget(kind, x) {
    let tex = kind, zk = kind;
    if (kind === "house") { tex = "house" + Math.floor(this.rng() * 4); zk = "house0"; }
    if (kind === "fleet") { tex = "fleet0"; zk = "fleet0"; }
    if (kind === "bigtree") { tex = "bigtree0"; zk = "bigtree0"; }
    const z = ZONES[zk];
    this.objs.push({ type: "target", kind, tex, x, z, done: false });
    this.targetsTotal++;
  }
  addHazard(kind, x) {
    const o = { type: "haz", kind, x, passed: false };
    if (kind === "jetski") o.vx = -170 - this.rng() * 80;
    if (kind === "pelican") { o.kind = "pelican"; o.phase = "fly"; }
    if (kind === "turtle") o.vx = -30;
    if (kind === "sandbar") { o.w = 160 + this.rng() * 120; o.top = BASE_WATER + 2; }
    this.objs.push(o);
  }

  spawn(o) {
    const d = (k, depth) => this.add.image(0, 0, k).setDepth(depth);
    switch (o.type) {
      case "target": o.spr = d(o.tex, o.kind === "bigtree" ? -60 : -50).setOrigin(0, 1); break;
      case "haz":
        if (o.kind === "pelican") { o.spr = d("pelican0", 35); o.shadow = this.add.ellipse(0, 0, 70, 14, 0x000000, 0.25).setDepth(18); }
        else if (o.kind === "sandbar") { o.spr = this.add.graphics().setDepth(17); this.drawSandbar(o); }
        else o.spr = d(o.kind, 22).setOrigin(0.5, 1);
        break;
      case "coin": o.spr = d("coin", 26); break;
      case "crate": o.spr = d("crate", 24); break;
      case "conch": o.spr = d("conch", 26); this.tweens.add({ targets: o.spr, scale: { from: 0.9, to: 1.15 }, yoyo: true, repeat: -1, duration: 400 }); break;
      case "orn": o.spr = d("orn" + (this.day % 6), 27).setScale(1.1); this.tweens.add({ targets: o.spr, angle: { from: -10, to: 10 }, yoyo: true, repeat: -1, duration: 700 }); break;
      case "dolphin": o.spr = d("dolphin", 16).setVisible(false); break;
      case "finish": {
        o.spr = this.add.container(0, 0).setDepth(21);
        const pole = this.add.rectangle(0, -120, 8, 240, 0xffffff).setOrigin(0.5, 0.5);
        const flag = this.add.graphics(); flag.fillStyle(0xe23b3b, 1).fillRect(4, -236, 120, 60);
        const tx = this.add.text(64, -206, "TIKI DOCK", { fontFamily: FONT, fontSize: "22px", color: "#fff" }).setOrigin(0.5);
        const buoy = this.add.image(0, 0, "buoy").setOrigin(0.5, 1).setScale(1.4);
        o.spr.add([pole, flag, tx, buoy]);
        break;
      }
    }
  }
  drawSandbar(o) {
    const g = o.spr; g.clear();
    g.fillStyle(0xe8d3a2, 1); g.fillEllipse(0, 0, o.w, 40);
    g.fillStyle(0xf6e6bf, 1); g.fillEllipse(-o.w * 0.1, -6, o.w * 0.7, 18);
    g.fillStyle(0xffffff, 0.9); for (let i = 0; i < 4; i++) g.fillCircle(-o.w / 3 + i * o.w / 5, -4 + (i % 2) * 4, 3);
  }

  // ------------------------------------------------------------ boat
  makeBoat() {
    this.boat = this.add.container(BOAT_X, this.waterY).setDepth(20);
    this.wheel = this.add.image(-170, -34, "wheel").setScale(0.78);
    this.hull = this.add.image(-10, -90, "boat0");
    this.stack = this.add.container(-128, -134);
    this.boat.add([this.wheel, this.hull, this.stack]);
    this.refreshStack();
  }
  refreshStack() {
    this.stack.removeAll(true);
    const n = Math.min(this.stock, 7);
    for (let i = 0; i < n; i++) {
      const p = this.add.image((i % 4) * 22 - 33 + (Math.floor(i / 4) ? 11 : 0), -Math.floor(i / 4) * 22, "present" + (i % 4)).setScale(0.62);
      this.stack.add(p);
    }
  }

  // ------------------------------------------------------------ HUD
  makeHud() {
    const D = 90;
    const g = this.add.graphics().setDepth(D);
    g.fillStyle(0x0b2a3a, 0.72).fillRoundedRect(14, 12, 360, 70, 18).fillRoundedRect(1280 - 314, 12, 300, 70, 18).fillRoundedRect(520, 10, 240, 82, 22);
    this.hudDay = title(this, 30, 34, `DAY ${this.day}`, 26, { ox: 0, color: "#ffd23f", stroke: "#000", st: 4 }).setDepth(D);
    this.hudPlace = body(this, 30, 62, this.cfg.place, 16, { ox: 0, color: "#ffffff" }).setDepth(D);
    this.hudTide = body(this, 362, 34, "", 15, { ox: 1, color: "#9fe4ff" }).setDepth(D);
    this.hudTime = title(this, 640, 50, "0", 54, { color: "#ffffff", stroke: "#000", st: 5 }).setDepth(D);
    this.hudTimeLbl = body(this, 640, 84, "SECONDS", 12, { color: "#ffe9b8" }).setDepth(D);
    this.hudScore = title(this, 1250, 30, "0", 30, { ox: 1, color: "#ffffff", stroke: "#000", st: 4 }).setDepth(D);
    this.hudPres = this.add.image(990, 58, "present0").setScale(0.7).setDepth(D);
    this.hudPresN = title(this, 1012, 58, "x0", 24, { ox: 0, stroke: "#000", st: 4 }).setDepth(D);
    this.hudDel = body(this, 1250, 62, "", 16, { ox: 1, color: "#ffe9b8" }).setDepth(D);
    this.hudCombo = title(this, 640, 122, "", 28, { color: "#ffd23f", stroke: "#7a2a10" }).setDepth(D);
    // progress line to the finish
    this.prog = this.add.graphics().setDepth(D);
    this.progBoat = this.add.image(0, 0, "boat0").setScale(0.13).setDepth(D + 1);
    // touch hints
    this.hintL = this.add.container(110, 640).setDepth(D).setAlpha(0.8);
    this.hintL.add([this.add.circle(0, 0, 56, 0x000000, 0.28), title(this, 0, -4, "HOP", 28)]);
    this.hintR = this.add.container(1170, 640).setDepth(D).setAlpha(0.8);
    this.hintR.add([this.add.circle(0, 0, 56, 0x000000, 0.28), title(this, 0, -4, "TOSS", 26)]);
    if (this.day > 3) { this.hintL.setAlpha(0.35); this.hintR.setAlpha(0.35); }
    const pause = button(this, 1236, 120, 64, 52, "II", () => this.pause(), { size: 24, color: 0x1f7f99, dark: 0x135566 }).setDepth(D);
    this.pauseBtn = pause;
  }
  updateHud() {
    const tl = Math.max(0, this.timeLeft);
    this.hudTime.setText(String(Math.ceil(tl))); const tc = tl < 10 ? "#ff6b6b" : "#ffffff"; if (this.hudTimeC !== tc) { this.hudTimeC = tc; this.hudTime.setColor(tc); }
    this.hudScore.setText(this.score.toLocaleString());
    this.hudPresN.setText("x" + this.stock);
    this.hudDel.setText(`${this.delivered}/${this.targetsTotal} delivered`);
    const rising = this.cfg.tide[1] > this.cfg.tide[0] + 0.02, falling = this.cfg.tide[1] < this.cfg.tide[0] - 0.02;
    this.hudTide.setText(`TIDE ${this.tide < 0.33 ? "LOW" : this.tide > 0.66 ? "HIGH" : "MID"} ${rising ? "▲" : falling ? "▼" : "•"}`);
    this.hudCombo.setText(this.combo >= 2 ? `COMBO x${Math.min(this.combo, 10)}` : "");
    const p = Phaser.Math.Clamp(this.dist / this.L, 0, 1);
    this.prog.clear().lineStyle(6, 0xffffff, 0.35).lineBetween(400, 104, 880, 104).lineStyle(6, 0xffd23f, 1).lineBetween(400, 104, 400 + 480 * p, 104);
    this.prog.fillStyle(0xe23b3b, 1).fillCircle(880, 104, 7);
    this.progBoat.setPosition(400 + 480 * p, 96);
  }

  // ------------------------------------------------------------ input
  setupInput() {
    this.input.addPointer(2);
    this.input.on("pointerdown", (p) => {
      initAudio();
      const left = p.x < 1280 * 0.55;
      if (this.state === "tut") { if (left === (this.tutKind === "hop")) this.tutResume(); else return; }
      if (this.state !== "play") return;
      if (left) { this.jumpPress(); this.jumpPtr = p.id; } else this.toss();
    });
    this.input.on("pointerup", (p) => { if (p.id === this.jumpPtr) this.holding = false; });
    const K = this.input.keyboard;
    K.on("keydown", (e) => {
      const isHop = ["Space", "ArrowUp", "KeyW"].includes(e.code), isToss = ["KeyF", "ArrowRight", "KeyD", "Enter", "KeyJ"].includes(e.code);
      if (this.state === "tut" && ((this.tutKind === "hop" && isHop) || (this.tutKind === "toss" && isToss))) this.tutResume();
      if (this.state !== "play") { if ((e.code === "Space" || e.code === "Enter") && this.state === "intro") this.go(); return; }
      if (["Space", "ArrowUp", "KeyW"].includes(e.code)) { if (!this.keyHeld) { this.jumpPress(); this.keyHeld = true; } }
      if (["KeyF", "ArrowRight", "KeyD", "Enter", "KeyJ"].includes(e.code)) this.toss();
      if (e.code === "Escape" || e.code === "KeyP") this.pause();
    });
    K.on("keyup", (e) => { if (["Space", "ArrowUp", "KeyW"].includes(e.code)) { this.keyHeld = false; this.holding = false; } });
  }
  jumpPress() {
    if (this.jy >= -2 && this.vy >= 0) { this.vy = HOP_V; this.holding = true; this.holdT = 0; sfx("hop"); this.splash.explode(8, BOAT_X - 40, this.waterY); }
  }
  toss() {
    if (this.stock <= 0) { this.floatText(BOAT_X + 60, this.waterY - 200, "OUT OF PRESENTS!\ngrab a crate", "#ff9b9b", 22); sfx("fail"); return; }
    if (this.tossCd > 0) return;
    this.tossCd = 0.22;
    this.stock--; this.refreshStack();
    const spr = this.add.image(BOAT_X + 10, this.waterY + this.jy - 150, "present" + Math.floor(Math.random() * 4)).setDepth(32);
    this.presentsAir.push({ spr, x: spr.x, y: spr.y, vx: THROW_VX, vy: THROW_VY + Math.min(0, this.vy * 0.3), spin: (Math.random() * 2 - 1) * 6 });
    sfx("throw");
  }

  // ------------------------------------------------------------ flow
  showIntro() {
    const D = 120, cfg = this.cfg;
    const c = this.add.container(0, 0).setDepth(D);
    const dim = this.add.rectangle(640, 360, 1280, 720, 0x061922, 0.55);
    const pg = panel(this, 640, 360, 760, 470);
    const t1 = title(this, 640, 176, `DAY ${this.day}: ${cfg.title.toUpperCase()}`, 40);
    const t2 = body(this, 640, 222, cfg.place, 22, { color: "#1f7f99" });
    const ch = body(this, 640, 282, "CAPTAIN'S CHALLENGE", 18, { color: "#c0392b" });
    const ch2 = title(this, 640, 314, cfg.challenge.text, 30, { color: "#ffd23f", stroke: "#7a2a10" });
    const g1 = body(this, 640, 384, `★ Reach the Tiki Dock    ★★ Deliver ${Math.ceil(this.targetsTotal * cfg.goal[0])} presents    ★★★ Finish with ${cfg.goal[1] + this.extraT}+ seconds left`, 17, { color: "#20323d", wrap: 700 });
    const tip = body(this, 640, 440, cfg.tip, 19, { color: "#3b4c57", wrap: 660, weight: "700" });
    const go = button(this, 640, 528, 260, 78, "SET SAIL!", () => this.go(), { size: 36, color: 0x2f9e5b, dark: 0x1f6e3f });
    c.add([dim, pg, t1, t2, ch, ch2, g1, tip, go]);
    this.intro = c;
  }
  go() {
    if (this.state !== "intro") return;
    initAudio(); startMusic();
    this.intro.destroy();
    this.state = "count";
    let n = 3;
    const txt = title(this, 640, 330, "3", 140).setDepth(120);
    sfx("tick");
    this.time.addEvent({ delay: 650, repeat: 3, callback: () => {
      n--;
      if (n > 0) { txt.setText(n); sfx("tick"); txt.setScale(1.3); this.tweens.add({ targets: txt, scale: 1, duration: 300 }); }
      else if (n === 0) { txt.setText("GO!").setColor("#ffd23f"); sfx("star"); if (this.state === "count") this.state = "play"; }
      else txt.destroy();
    } });
  }
  pause() {
    if (this.state !== "play") return;
    this.state = "paused";
    const c = this.add.container(0, 0).setDepth(130);
    c.add([this.add.rectangle(640, 360, 1280, 720, 0x061922, 0.6), panel(this, 640, 360, 520, 420), title(this, 640, 200, "PAUSED", 48)]);
    c.add(button(this, 640, 285, 300, 64, "RESUME", () => { c.destroy(); this.state = "play"; }, { color: 0x2f9e5b, dark: 0x1f6e3f }));
    c.add(button(this, 640, 365, 300, 64, "RESTART", () => this.scene.restart({ day: this.day })));
    c.add(button(this, 640, 445, 300, 64, "DOORS", () => fadeTo(this, "Calendar"), { color: 0x1f7f99, dark: 0x135566 }));
    const mb = button(this, 560, 520, 150, 46, musicIsOn() ? "MUSIC ON" : "MUSIC OFF", () => { setMusic(!musicIsOn()); mb.label.setText(musicIsOn() ? "MUSIC ON" : "MUSIC OFF"); }, { size: 18, color: 0x6b7a86, dark: 0x46525b });
    const sb = button(this, 720, 520, 150, 46, sfxIsOn() ? "SOUND ON" : "SOUND OFF", () => { setSfx(!sfxIsOn()); sb.label.setText(sfxIsOn() ? "SOUND ON" : "SOUND OFF"); }, { size: 18, color: 0x6b7a86, dark: 0x46525b });
    c.add([mb, sb]);
  }

  floatText(x, y, s, col = "#ffffff", size = 26) {
    const t = title(this, x, y, s, size, { color: col, stroke: "#000", st: 5 }).setDepth(95);
    this.tweens.add({ targets: t, y: y - 70, alpha: 0, duration: 1100, ease: "Cubic.out", onComplete: () => t.destroy() });
  }
  addTime(s, x, y) {
    this.timeLeft += s;
    const t = title(this, 640 + 70, 50, (s > 0 ? "+" : "") + s, 30, { color: s > 0 ? "#7dff9a" : "#ff6b6b", stroke: "#000", st: 5 }).setDepth(95);
    this.tweens.add({ targets: t, y: 20, alpha: 0, duration: 900, onComplete: () => t.destroy() });
    this.tweens.add({ targets: this.hudTime, scale: { from: 1.3, to: 1 }, duration: 250 });
  }

  // ------------------------------------------------------------ main loop
  update(_, dms) {
    const dt = Math.min(dms / 1000, 1 / 20);
    this.t += dt;
    const playing = this.state === "play";
    const spd = playing || this.state === "count" || this.state === "intro" ? SPEED * (this.boost > 0 ? 1.45 : 1) * (playing ? 1 : 0.35) : (this.state === "done" ? SPEED * 0.4 : 0);
    if (this.state === "paused") return;
    const dx = spd * dt;
    if (playing) { this.dist += dx; this.timeLeft -= dt; this.boost = Math.max(0, this.boost - dt); this.inv = Math.max(0, this.inv - dt); this.tossCd = Math.max(0, (this.tossCd || 0) - dt); }
    this.waterY = this.waterAt(this.dist / this.L);
    this.bd.setWater(this.waterY);
    this.bd.scroll(dx, dt, this.t);
    // boat physics
    if (this.holding) { this.holdT += dt; if (this.holdT > 0.2) this.holding = false; }
    this.vy += GRAV * (this.holding && this.vy < 0 ? 0.6 : 1) * dt;
    this.jy += this.vy * dt;
    if (this.jy >= 0) { if (this.vy > 300) this.splash.explode(10, BOAT_X - 20, this.waterY); this.jy = 0; this.vy = 0; }
    const bob = this.jy === 0 ? Math.sin(this.t * 3.2) * 3 : 0;
    this.boat.setPosition(BOAT_X, this.waterY + this.jy + bob);
    this.boat.rotation = this.jy < 0 ? Phaser.Math.Clamp(this.vy * 0.00012, -0.08, 0.08) : Math.sin(this.t * 2.4) * 0.015;
    this.wheel.rotation -= dt * (spd / 40);
    this.hull.setTexture(Math.floor(this.t * 2.8) % 2 ? "boat1" : "boat0");
    this.boat.alpha = this.inv > 0 ? (Math.floor(this.t * 16) % 2 ? 0.45 : 1) : 1;
    this.wake.setPosition(BOAT_X - 150, this.waterY - 4); this.wake.emitting = this.jy === 0 && spd > 0;
    // landing ring: where a present tossed now comes down at dock height
    const y0 = this.waterY + this.jy - 150, h = (this.waterY - 66) - y0;
    const tf = (-THROW_VY + Math.sqrt(THROW_VY * THROW_VY + 2 * THROW_G * h)) / THROW_G;
    // relative to the water the present travels THROW_VX*tf, and the drop-offs ride on the water: the ring stays put
    this.ring.setPosition(BOAT_X + 10 + THROW_VX * tf, this.waterY - 62 - 30 + Math.sin(this.t * 6) * 3);
    this.ring.setAlpha(this.stock > 0 && playing ? 0.85 : 0.25);

    this.stepObjects(dt, spd, playing);
    this.stepPresents(dt, spd);
    if (playing && this.tut >= 0) this.tutCheck();
    if (playing) {
      if (this.dist >= this.L) this.finish(true);
      else if (this.timeLeft <= 0) this.finish(false);
    }
    this.updateHud();
  }

  sx(o) { return o.x - this.dist + BOAT_X; }

  stepObjects(dt, spd, playing) {
    const W = this.waterY, boatTop = W + this.jy - 70, boatBot = W + this.jy;
    const bx0 = BOAT_X - 100, bx1 = BOAT_X + 120;   // the hull, not the roof overhang
    for (const o of this.objs) {
      if (o.gone) continue;
      if (o.vx && playing) o.x += o.vx * dt;
      const x = this.sx(o);
      if (x > 1600) break;
      if (x < -500) { if (o.spr) { o.spr.destroy(); if (o.shadow) o.shadow.destroy(); } o.gone = true; continue; }
      if (!o.spr) this.spawn(o);
      switch (o.type) {
        case "target": {
          o.spr.setPosition(x, W + o.z.bottom);
          if (o.kind === "fleet" || o.kind === "sailboat") o.spr.y += Math.sin(this.t * 2 + o.x) * 3;
          break;
        }
        case "coin": case "crate": case "conch": case "orn": {
          const y = W + o.y + (o.type === "crate" ? Math.sin(this.t * 3 + o.x) * 4 : 0);
          o.spr.setPosition(x, y);
          if (o.type === "coin") o.spr.scaleX = Math.cos(this.t * 5 + o.x * 0.01);
          if (playing && Math.abs(x - (BOAT_X + 10)) < (o.type === "orn" ? 110 : 120) && y > boatTop - 90 && y < boatBot + 10) this.collect(o, x, y);
          break;
        }
        case "haz": this.stepHazard(o, x, W, dt, playing, bx0, bx1, boatBot); break;
        case "dolphin": this.stepDolphin(o, x, W, dt); break;
        case "finish": o.spr.setPosition(x, W + 8); break;
      }
    }
  }

  stepHazard(o, x, W, dt, playing, bx0, bx1, boatBot) {
    let top = W - (HAZ[o.kind] ? HAZ[o.kind].h : 30), hw = HAZ[o.kind] ? HAZ[o.kind].w / 2 : 30, active = true;
    switch (o.kind) {
      case "buoy": case "log": case "jetski": case "turtle":
        o.spr.setPosition(x, W + (o.kind === "buoy" ? 12 : o.kind === "turtle" ? 18 : 8) + Math.sin(this.t * 3 + o.x) * 3);
        if (o.kind === "jetski" && playing && Math.random() < 0.5) this.splash.emitParticle(1, x + 60, W);
        if (o.kind === "turtle") o.spr.rotation = Math.sin(this.t * 2 + o.x) * 0.06;
        break;
      case "pelican": {
        // flies in high, its shadow marks the spot, then it dives and sits on the water
        const lead = x - BOAT_X;
        if (o.phase === "fly") {
          o.spr.setTexture(Math.floor(this.t * 6) % 2 ? "pelican0" : "pelican1").setPosition(x + 80, W - 330 + Math.sin(this.t * 2) * 10);
          o.shadow.setPosition(x, W + 4).setAlpha(lead < 900 ? 0.3 : 0);
          if (lead < 640) { o.phase = "dive"; o.dy = W - 330; }
          active = false;
        } else if (o.phase === "dive") {
          o.dy += 900 * dt; o.spr.setTexture("pelicandive").setPosition(x, o.dy);
          o.shadow.setPosition(x, W + 4).setScale(1 + (o.dy - W + 330) / 300);
          if (o.dy >= W - 20) { o.phase = "sit"; this.splash.explode(16, x, W); sfx("splash"); o.shadow.setVisible(false); o.spr.setTexture("pelican1").setScale(0.8); }
          active = false;
        } else { o.spr.setPosition(x, W - 18 + Math.sin(this.t * 3) * 2); }
        top = W - 40; hw = 35;
        break;
      }
      case "sandbar": {
        // the bar only bites when the tide is low enough to uncover it
        const showing = o.top < W - 6;
        o.spr.setPosition(x, Math.max(o.top, W - 22) + 14);
        o.spr.setAlpha(showing ? 1 : 0.35);
        active = showing; top = o.top - 2; hw = o.w / 2 - 10;
        break;
      }
    }
    if (!playing || !active) return;
    const overlapX = x + hw > bx0 + 20 && x - hw < bx1 - 30;
    if (overlapX && boatBot > top + 6 && this.inv <= 0 && !o.hit) {
      o.hit = true;
      this.bump(o);
    } else if (!o.passed && x < bx0) {
      o.passed = true;
      if (!o.hit && o.kind === "turtle") { this.turtlesSaved++; this.score += 150; this.floatText(x + 60, W - 80, "TURTLE SAFE! +150", "#7dff9a", 22); sfx("pickup"); }
      else if (!o.hit) { this.score += 25; }
    }
  }

  stepDolphin(o, x, W, dt) {
    if (o.t0 < 0 && x < BOAT_X + 420) { o.t0 = this.t; o.spr.setVisible(true); sfx("dolphin"); o.bonusGiven = false; }
    if (o.t0 < 0) return;
    const k = (this.t - o.t0) / 1.4;
    if (k > 1) { o.spr.setVisible(false); return; }
    const dxs = x + 60 + k * 120, yy = W + 10 - Math.sin(k * Math.PI) * 170;
    o.spr.setPosition(dxs, yy).setRotation((0.5 - k) * -1.4).setDepth(16);
    if (k > 0.3 && k < 0.7 && this.jy < -80 && !o.bonusGiven && Math.abs(dxs - BOAT_X) < 360) {
      o.bonusGiven = true; this.dolphinBonus++; this.score += 250; this.floatText(BOAT_X, W - 300, "DOLPHIN BONUS! +250", "#9fe4ff", 26); sfx("perfect");
    }
  }

  collect(o, x, y) {
    o.gone = true; o.spr.destroy();
    switch (o.type) {
      case "coin": this.coins++; this.score += 10; sfx("coin"); break;
      case "crate": this.stock += 2; this.refreshStack(); this.floatText(x, y - 50, "+2 PRESENTS", "#ffe08a", 24); sfx("pickup"); break;
      case "conch": this.boost = 3.2; this.floatText(x, y - 50, "TRADE WIND!", "#9fe4ff", 30); sfx("boost"); break;
      case "orn": this.gotOrn = true; this.score += 500; this.floatText(x, y - 60, "ORNAMENT FOUND! +500", "#ffd23f", 32); sfx("orn"); this.fx.explode(30, x, y); break;
    }
  }

  bump(o) {
    this.hits++; this.combo = 0; this.inv = 1.3;
    this.cameras.main.shake(260, 0.01);
    sfx("hit");
    this.addTime(-2);
    if (this.stock > 0) { this.stock--; this.refreshStack(); }
    this.vy = -360; this.jy = Math.min(this.jy, -2);
    const msg = o.kind === "turtle" ? "EASY! MIND THE TURTLES" : o.kind === "sandbar" ? "RAN AGROUND!" : o.kind === "pelican" ? "PELICAN!" : "BUMP!";
    this.floatText(BOAT_X, this.waterY - 230, msg, "#ff8a8a", 28);
  }

  stepPresents(dt, spd) {
    const W = this.waterY;
    for (const p of this.presentsAir) {
      if (p.done) continue;
      const py = p.y;
      p.vy += THROW_G * dt;
      p.x += (p.vx - spd) * dt; p.y += p.vy * dt;
      p.spr.setPosition(p.x, p.y).setRotation(p.spr.rotation + p.spin * dt);
      if (p.vy > 0) {
        for (const o of this.objs) {
          if (o.type !== "target" || o.done || !o.spr || o.gone) continue;
          const zx0 = o.spr.x + o.z.x0, zx1 = o.spr.x + o.z.x1;
          if (p.x < zx0 - 6 || p.x > zx1 + 6) continue;
          const zy = o.spr.y - o.spr.height + o.z.y;
          if (py <= zy && p.y >= zy) { this.deliver(o, p, zx0, zx1, zy); break; }
        }
      }
      if (!p.done && p.y > W + 10) {
        p.done = true; p.spr.destroy(); this.splash.explode(12, p.x, W); sfx("splash");
        if (this.combo >= 2) this.floatText(p.x, W - 60, "SPLASH! combo lost", "#9fe4ff", 20);
        this.combo = 0;
      }
    }
    this.presentsAir = this.presentsAir.filter(p => !p.done);
  }

  deliver(o, p, zx0, zx1, zy) {
    if (this.tut === 2) this.tutDone();
    p.done = true;
    o.done = true;
    this.delivered++; this.combo++; this.bestCombo = Math.max(this.bestCombo, this.combo);
    const mid = (zx0 + zx1) / 2, perfect = Math.abs(p.x - mid) < (zx1 - zx0) * 0.16;
    const mult = Math.min(this.combo, 10);
    let pts = 100 * mult;
    if (perfect) { this.perfects++; pts += 150; }
    this.score += pts;
    this.addTime(perfect ? 5 : 3);
    // the present settles on the deck
    this.tweens.add({ targets: p.spr, y: zy - 14, rotation: 0, duration: 120 });
    const settle = p.spr;
    const attach = () => { if (!o.spr || !settle.active) return; settle.x = o.spr.x + (settle.relX ?? (settle.relX = settle.x - o.spr.x)); };
    settle.relX = p.x - o.spr.x;
    this.events.on("postupdate", attach);
    this.time.delayedCall(4000, () => { this.events.off("postupdate", attach); if (settle.active) settle.destroy(); });
    if (o.kind === "fleet") o.spr.setTexture("fleet1");
    if (o.kind === "bigtree") { o.spr.setTexture("bigtree1"); this.floatText(p.x, zy - 260, "THE TREE IS LIT!", "#ffd23f", 34); }
    this.fx.explode(perfect ? 34 : 18, p.x, zy - 10);
    sfx(perfect ? "perfect" : "deliver");
    this.floatText(p.x, zy - 50, (perfect ? "PERFECT! " : "") + "+" + pts, perfect ? "#ffd23f" : "#ffffff", perfect ? 30 : 26);
  }

  // ------------------------------------------------------------ Marina's Day 1 tutorial
  tutCheck() {
    if (this.tut === 0) {
      const h = this.objs.find(o => o.type === "haz" && !o.gone && o.spr && o.kind === "buoy" && o.spr.x > BOAT_X + 150);
      if (h && h.spr.x < BOAT_X + 360) this.tutPause("hop", "Ahoy! I'm Marina! A buoy is coming up.\nTap the LEFT side of the screen to HOP over it!", "tut1");
    } else if (this.tut === 1) {
      const t = this.objs.find(o => o.type === "target" && !o.done && !o.gone && o.spr && Math.abs(o.spr.x + (o.z.x0 + o.z.x1) / 2 - this.ring.x) < 40);
      if (t && this.stock > 0) this.tutPause("toss", "Nice hop! See the gold arrow? When a dock slides under it,\ntap the RIGHT side to TOSS a present!", "tut2");
    }
  }
  tutPause(kind, text, clip) {
    this.state = "tut"; this.tutKind = kind;
    const D = 115, c = this.add.container(0, 0).setDepth(D);
    const left = kind === "hop";
    const glow = this.add.rectangle(left ? 352 : 992, 360, left ? 704 : 576, 720, 0xffd23f, 0.16);
    this.tweens.add({ targets: glow, alpha: { from: 0.05, to: 0.28 }, yoyo: true, repeat: -1, duration: 500 });
    const bub = this.add.graphics();
    bub.fillStyle(0x000000, 0.25).fillRoundedRect(206, 150, 880, 132, 26);
    bub.fillStyle(0xfff4d6, 1).fillRoundedRect(200, 142, 880, 132, 26).lineStyle(5, 0xd9a441, 1).strokeRoundedRect(206, 148, 868, 120, 20);
    const face = this.add.image(220, 208, "marina").setScale(0.62);
    const tx = body(this, 690, 192, text, 24, { color: "#20323d", wrap: 760 });
    const cta = title(this, left ? 352 : 992, 470, left ? "TAP HERE TO HOP!" : "TAP HERE TO TOSS!", 44, { color: "#ffd23f", stroke: "#5a1f14" });
    this.tweens.add({ targets: cta, scale: { from: 0.95, to: 1.1 }, yoyo: true, repeat: -1, duration: 420 });
    c.add([glow, bub, face, tx, cta]);
    this.tutUI = c;
    voice(clip);
  }
  tutResume() {
    if (this.tutUI) { this.tutUI.destroy(); this.tutUI = null; }
    this.state = "play";
    this.tut++;
  }
  tutDone() {
    this.tut = -1;
    try { localStorage.setItem("tiki_tut_done", "1"); } catch (e) {}
    const c = this.add.container(640, 200).setDepth(115);
    const g = this.add.graphics(); g.fillStyle(0xfff4d6, 1).fillRoundedRect(-380, -48, 760, 96, 24).lineStyle(5, 0xd9a441, 1).strokeRoundedRect(-374, -42, 748, 84, 18);
    c.add([g, this.add.image(-330, 0, "marina").setScale(0.4), body(this, 40, 0, "You got it! Every delivery adds time to the clock.\nLet's save Christmas, Captain!", 22, { color: "#20323d", wrap: 620 })]);
    voice("tut3");
    this.time.delayedCall(4200, () => this.tweens.add({ targets: c, alpha: 0, duration: 400, onComplete: () => c.destroy() }));
  }

  // ------------------------------------------------------------ end of the run
  finish(made) {
    this.state = "done";
    track(made ? "level_win" : "level_fail", { day: this.day });
    this.holding = false;
    const cfg = this.cfg;
    const need2 = Math.ceil(this.targetsTotal * cfg.goal[0]);
    const tl = Math.max(0, Math.ceil(this.timeLeft));
    let stars = 0;
    if (made) { stars = 1; if (this.delivered >= need2) stars = 2; if (stars === 2 && tl >= cfg.goal[1] + this.extraT) stars = 3; }
    if (made) this.score += Math.max(0, tl - this.grace) * 50; // same time bonus as before the cushion, so scores stay fair
    const ch = cfg.challenge;
    const chal = made && ({ nohit: this.hits === 0, perfect: this.perfects >= (ch.n || 0), coins: this.coins >= (ch.n || 0), combo: this.bestCombo >= (ch.n || 0),
      ornament: this.gotOrn, turtles: this.turtlesSaved >= (ch.n || 0), deliver: this.delivered >= (ch.n || 0) })[ch.kind];
    if (chal) this.score += 1000;
    this.shareBonus = dayRec(this.day).shared ? SHARE_BONUS : 0;
    this.score += this.shareBonus;
    // daily streak: playing the day that opened today earns +250 for every day in a row you've played (max +2,500)
    this.streak = streakNow();
    this.streakBonus = this.day === todayDay() ? STREAK_BONUS * Math.min(this.streak, STREAK_CAP) : 0;
    this.score += this.streakBonus;
    const newBest = record(this.day, { score: this.score, stars, orn: this.gotOrn, chal: !!chal });
    sfx(made ? "star" : "fail");
    const res = { made, stars, tl, chal, newBest, need2 };
    if (this.score > 0) {
      res.contest = submit(this.day, { score: this.score, stars, delivered: this.delivered, targets: this.targetsTotal, tl, coins: this.coins })
        .catch((e) => ({ error: e.message }));
    }
    this.time.delayedCall(made ? 900 : 600, () => this.showResults(res));
    if (made) this.floatText(BOAT_X + 100, this.waterY - 260, "TIKI DOCK!", "#ffd23f", 48);
    else this.floatText(640, 300, "OUT OF TIME!", "#ff8a8a", 56);
  }

  showResults(r) {
    const D = 140, cfg = this.cfg;
    const c = this.add.container(0, 0).setDepth(D);
    c.add([this.add.rectangle(640, 360, 1280, 720, 0x061922, 0.62), panel(this, 640, 372, 1140, 610)]);
    c.add(title(this, 640, 118, r.made ? `DAY ${this.day} COMPLETE!` : "SO CLOSE!", 46));
    // stars
    for (let i = 0; i < 3; i++) {
      const s = this.add.image(420 + i * 90, 196, "star_off").setScale(1.25);
      c.add(s);
      if (i < r.stars) {
        const on = this.add.image(420 + i * 90, 196, "star").setScale(0);
        c.add(on);
        this.tweens.add({ targets: on, scale: 1.25, delay: 300 + i * 320, duration: 380, ease: "Back.out", onStart: () => sfx("star") });
      }
    }
    const rows = [
      ["Score", this.score.toLocaleString() + (r.newBest ? "  NEW BEST!" : "")],
      ["Presents delivered", `${this.delivered} / ${this.targetsTotal}`],
      ["Perfect drops", this.perfects], ["Best combo", "x" + this.bestCombo], ["Sand dollars", this.coins],
      ["Time left", r.made ? r.tl + "s" : "-"],
      ["Share bonus", this.shareBonus ? "+" + SHARE_BONUS : `share for +${SHARE_BONUS}`],
      [`Daily streak (${this.streak || 1} day${(this.streak || 1) > 1 ? "s" : ""})`, this.streakBonus ? "+" + this.streakBonus : "play today's day"],
    ];
    rows.forEach(([k, v], i) => {
      c.add(body(this, 300, 250 + i * 27, k, 20, { ox: 0, color: "#3b4c57", weight: "700" }));
      c.add(body(this, 630, 250 + i * 27, String(v), 20, { ox: 1, color: "#20323d" }));
    });
    c.add(body(this, 300, 470, `Challenge: ${cfg.challenge.text}`, 17, { ox: 0, oy: 0, color: r.chal ? "#2f9e5b" : "#9a6a3c", wrap: 360, align: "left" }));
    c.add(body(this, 300, 522, r.chal ? "DONE! +1000" : "Not this time", 17, { ox: 0, color: r.chal ? "#2f9e5b" : "#9a6a3c" }));
    c.add(body(this, 300, 550, this.gotOrn ? "Ornament found: it's on your tree!" : "The hidden ornament is still out there...", 17, { ox: 0, color: this.gotOrn ? "#c0392b" : "#6b7a86" }));
    // Marina's fact card
    c.add(this.add.image(780, 250, "marina").setScale(0.6));
    c.add(body(this, 860, 210, "MARINA SAYS...", 18, { ox: 0, color: "#1f7f99" }));
    c.add(body(this, 860, 238, "Did you know?", 24, { ox: 0, color: "#c0392b" }));
    c.add(body(this, 700, 292, cfg.facts.join("\n\n"), 19, { ox: 0, oy: 0, color: "#20323d", wrap: 480, align: "left", weight: "700", ls: 3 }));
    // contest status
    const ct = body(this, 940, 552, "", 16, { color: "#1f7f99", wrap: 470 });
    c.add(ct);
    if (!entrant()) {
      ct.setText(`Enter the Christmas Eve Contest to win ${PRIZE}!`).setColor("#c0392b").setInteractive({ useHandCursor: true })
        .on("pointerup", () => signupForm((ok) => { if (ok) ct.setText("You're entered! This score is on the board.").setColor("#2f9e5b"); }));
      this.tweens.add({ targets: ct, scale: { from: 1, to: 1.05 }, yoyo: true, repeat: -1, duration: 600 });
      let asked = false; try { asked = sessionStorage.getItem("tiki_asked") === "1"; sessionStorage.setItem("tiki_asked", "1"); } catch (e) {}
      if (!asked) this.time.delayedCall(1400, () => { if (ct.active && !entrant()) signupForm((ok) => { if (ok && ct.active) ct.setText("You're entered! This score is on the board.").setColor("#2f9e5b"); }, `You scored ${this.score.toLocaleString()}! Enter your email to save your score. Highest total on Christmas Eve wins, so play every day!`); });
    } else {
      if (!r.contest) { ct.setText("Grab some presents and coins to post a score!"); } else {
      ct.setText("Posting to the contest...");
      Promise.resolve(r.contest).then((j) => {
        if (!ct.active) return;
        if (j && j.ok) ct.setText(`Contest total ${Number(j.total).toLocaleString()} · you're #${j.rank} on the board`).setColor("#2f9e5b");
        else ct.setText(j && j.error === "contest_closed" ? "The contest has closed. Merry Christmas!" : "Couldn't reach the contest board. Your best score will post next time.").setColor("#9a6a3c");
      });
      }
    }
    const prize = PRIZES[this.day];
    if (prize && r.stars === 3) {
      c.add(body(this, 940, 500, `3-STAR PRIZE! Code ${prize.code}: ${prize.off} off at saltandsoundapparel.com`, 16, { color: "#c0392b", wrap: 470 }));
    } else if (prize) {
      c.add(body(this, 940, 500, `Get 3 stars on Day ${this.day} to unlock a Salt & Sound Apparel discount code!`, 16, { color: "#6b7a86", wrap: 470 }));
    }
    // buttons
    const by = 620;
    c.add(button(this, 300, by, 200, 64, "RETRY", () => this.scene.restart({ day: this.day }), { size: 28 }));
    c.add(button(this, 520, by, 200, 64, "DOORS", () => fadeTo(this, "Calendar"), { size: 28, color: 0x1f7f99, dark: 0x135566 }));
    c.add(button(this, 760, by, 240, 64, !this.shareBonus ? `SHARE +${SHARE_BONUS}` : "SHARE", () => this.share(r), { size: 26, color: 0xd9a441, dark: 0x9a6a1c }));
    const nextOpen = this.day < 18 && isOpen(this.day + 1);
    c.add(button(this, 1000, by, 220, 64, nextOpen ? "NEXT DAY ▶" : "BOOK A TOUR", () => {
      if (nextOpen) fadeTo(this, "Level", { day: this.day + 1 }); else window.open(LINKS.tiki, "_blank");
    }, { size: 26, color: 0x2f9e5b, dark: 0x1f6e3f }));
    c.setAlpha(0); this.tweens.add({ targets: c, alpha: 1, duration: 300 });
  }

  share(r) {
    const stars = "★".repeat(r.stars) + "☆".repeat(3 - r.stars);
    const url = new URLSearchParams(location.search).get("host") === "floot" ? "https://tiki24days.floot.app" : location.href.split("?")[0];
    const text = `I scored ${this.score.toLocaleString()} on Day ${this.day} of the 18 Day Tiki Tour Challenge ${stars} Win a 2-hour Tiki Tours pontoon tour for 6! Tag a friend and @Tiki Tours. #TikiTourChallenge #SurfCityNC`;
    const done = () => {
      // the share bonus counts once per day
      track("share", { day: this.day });
      if (!markShared(this.day)) return;
      this.score += SHARE_BONUS; this.shareBonus = SHARE_BONUS;
      this.floatText(760, 560, `SHARE BONUS +${SHARE_BONUS}!`, "#2f9e5b", 26); sfx("pickup");
      submit(this.day, { score: dayRec(this.day).best, stars: r.stars, delivered: this.delivered, targets: this.targetsTotal, tl: r.tl, coins: this.coins }).catch(() => {});
    };
    if (navigator.share) navigator.share({ title: "The 18 Day Tiki Tour Challenge", text, url }).then(done).catch(() => {});
    else { try { navigator.clipboard.writeText(text + " " + url).then(() => { this.floatText(760, 520, "Copied! Paste it on Facebook", "#1f7f99", 22); done(); }); } catch (e) {} }
  }

}
