import { DAYS, THEMES, LINKS } from "./data.js";
import { makeArt } from "./art.js";
import { initAudio, startMusic, stopMusic, setMusic, setSfx, musicIsOn, sfxIsOn, sfx } from "./audio.js";
import { title, body, button, panel, snow, fadeTo, FONT, CREAM } from "./ui.js";
import { state, save, dayRec, isOpen, totals, today, todayDay, DEC_OF } from "./save.js";
import { backdrop } from "./backdrop.js";
import { track } from "./track.js";
import { board, entrant, signupForm, flushPending, PRIZE, BOARD_URL } from "./contest.js";

export class Boot extends Phaser.Scene {
  constructor() { super("Boot"); }
  preload() {
    this.load.image("marina_real", "img/marina.png");
  }
  create() {
    const t = this.add.text(640, 360, "Loading the Tiki Queen...", { fontFamily: "sans-serif", fontSize: "28px", color: "#ffe9b8" }).setOrigin(0.5);
    const go = () => {
      makeArt(this, THEMES);
      t.destroy();
      this.scene.start("Title");
    };
    const f = document.fonts;
    if (f && f.load) Promise.all([f.load("40px Lilita"), f.load("800 20px Nunito"), f.load("700 20px Nunito")]).then(go, go);
    else go();
  }
}

// a boat that bobs on the backdrop (title screen and calendar)
function showBoat(scene, x, y, s = 1) {
  const c = scene.add.container(x, y).setScale(s);
  const w = scene.add.image(-170, -34, "wheel").setScale(0.78);
  const b = scene.add.image(-10, -90, "boat0");
  c.add([w, b]);
  c.wheel = w; c.boat = b; c.baseY = y;
  return c;
}

function marinaVideo(src = "audio/marina_hello.mp4", onDone) {
  if (document.getElementById("marina-vid")) return;
  const w = document.createElement("div");
  w.id = "marina-vid";
  w.style.cssText = "position:fixed;inset:0;z-index:20;background:rgba(6,25,34,.8);display:flex;align-items:center;justify-content:center";
  w.innerHTML = `<div style="position:relative;height:88vh;aspect-ratio:9/16;max-width:92vw;border:6px solid #d9a441;border-radius:22px;overflow:hidden;background:#000">
    <video src="${src}" playsinline autoplay controls style="width:100%;height:100%;object-fit:cover"></video>
    <button style="position:absolute;top:8px;right:8px;font:20px Lilita,sans-serif;color:#fff;background:#e23b3b;border:0;border-radius:12px;padding:6px 14px">${onDone ? "SKIP ▶" : "X"}</button></div>`;
  document.body.appendChild(w);
  stopMusic();
  let done = false;
  const close = () => { if (done) return; done = true; w.remove(); startMusic(); onDone && onDone(); };
  w.querySelector("button").onclick = close;
  w.onclick = (e) => { if (e.target === w) close(); };
  w.querySelector("video").onended = close;
}

export class Title extends Phaser.Scene {
  constructor() { super("Title"); }
  create() {
    const ld = document.getElementById("load"); if (ld) ld.remove();
    this.cameras.main.fadeIn(400, 8, 26, 38);
    this.bd = backdrop(this, "sound", 560);
    this.t = 0;
    this.boat = showBoat(this, 470, 600, 1.15);
    this.boat.setDepth(10);
    snow(this, 60, 50);
    const logo = this.add.container(640, 170).setDepth(70);
    const l1 = title(this, 0, -46, "THE 18 DAY", 64, { color: "#ffd23f", stroke: "#7a2a10" });
    const l2 = title(this, 0, 24, "TIKI TOUR CHALLENGE", 82, { stroke: "#5a1f14" });
    const l3 = body(this, 0, 92, "A SURF CITY CHRISTMAS ADVENTURE", 24, { color: "#ffffff" }).setStroke("#1d4e5f", 6);
    logo.add([l1, l2, l3]);
    this.tweens.add({ targets: logo, scale: { from: 0.96, to: 1.02 }, yoyo: true, repeat: -1, duration: 1800, ease: "Sine.inOut" });
    track("title");
    const goPlay = () => {
      initAudio(); startMusic(); track("play");
      if (!state().seenIntro) { state().seenIntro = true; save(); marinaVideo("audio/intro.mp4", () => fadeTo(this, "Calendar")); }
      else fadeTo(this, "Calendar");
    };
    const play = button(this, 1000, 470, 300, 92, "PLAY", goPlay, { size: 48 }).setDepth(80);
    const story = body(this, 1000, 580, "▶ WATCH THE STORY", 18, { color: "#ffd23f" }).setStroke("#1d4e5f", 6).setDepth(80).setInteractive({ useHandCursor: true });
    story.on("pointerup", () => { initAudio(); marinaVideo("audio/intro.mp4"); });
    this.tweens.add({ targets: play, scale: { from: 1, to: 1.06 }, yoyo: true, repeat: -1, duration: 700, ease: "Sine.inOut" });
    const tk = today();
    const nextDoor = todayDay() ? `Day ${todayDay()} is open today!` : tk.m === 12 && tk.d > 24 ? "Merry Christmas from Topsail!" : "18 days. A new adventure every day until Christmas.";
    body(this, 1000, 545, nextDoor, 22, { color: "#ffffff" }).setStroke("#1d4e5f", 6).setDepth(80);
    // the Christmas Eve prize
    const rb = this.add.container(1000, 352).setDepth(80);
    const rg = this.add.graphics(); rg.fillStyle(0xc0392b, 1).fillRoundedRect(-250, -40, 500, 80, 18); rg.lineStyle(4, 0xffd23f, 1).strokeRoundedRect(-244, -34, 488, 68, 14);
    rb.add([rg, title(this, 0, -12, "WIN A 2-HOUR PONTOON TOUR FOR 6!", 24, { color: "#ffd23f", stroke: "#5a1f14" }), body(this, 0, 18, "Gift certificate · Christmas Eve contest · tap for the leaderboard", 16, { color: "#ffffff" })]);
    rb.setSize(500, 80).setInteractive({ useHandCursor: true }).on("pointerup", () => { initAudio(); startMusic(); fadeTo(this, "Board"); });
    this.tweens.add({ targets: rb, angle: { from: -1.5, to: 1.5 }, yoyo: true, repeat: -1, duration: 1400, ease: "Sine.inOut" });
    // sound toggles
    const mb = button(this, 1170, 40, 150, 50, musicIsOn() ? "MUSIC ON" : "MUSIC OFF", () => { setMusic(!musicIsOn()); mb.label.setText(musicIsOn() ? "MUSIC ON" : "MUSIC OFF"); }, { size: 20, color: 0x1f7f99, dark: 0x135566 }).setDepth(80);
    const sb = button(this, 1010, 40, 150, 50, sfxIsOn() ? "SOUND ON" : "SOUND OFF", () => { setSfx(!sfxIsOn()); sb.label.setText(sfxIsOn() ? "SOUND ON" : "SOUND OFF"); }, { size: 20, color: 0x1f7f99, dark: 0x135566 }).setDepth(80);
    // presented by
    const pb = this.add.container(640, 690).setDepth(80);
    const g = this.add.graphics(); g.fillStyle(0x0b2a3a, 0.75).fillRoundedRect(-330, -22, 660, 44, 22);
    const tx = body(this, 0, 0, "Presented by TIKI TOURS · Surf City, NC  ·  tap to book a tour", 19, { color: CREAM });
    pb.add([g, tx]); pb.setSize(660, 44).setInteractive({ useHandCursor: true }).on("pointerup", () => window.open(LINKS.tiki, "_blank"));
    this.input.once("pointerdown", () => { initAudio(); startMusic(); });
    this.input.keyboard.on("keydown-SPACE", goPlay);
    this.input.keyboard.on("keydown-ENTER", goPlay);
  }
  update(_, dms) {
    const dt = dms / 1000; this.t += dt;
    this.bd.scroll(60 * dt, dt, this.t);
    this.boat.y = this.boat.baseY + Math.sin(this.t * 2) * 4; this.boat.rotation = Math.sin(this.t * 1.6) * 0.02;
    this.boat.wheel.rotation -= dt * 2;
    this.boat.boat.setTexture(Math.floor(this.t * 2.6) % 2 ? "boat1" : "boat0");
  }
}

export class Calendar extends Phaser.Scene {
  constructor() { super("Calendar"); }
  create() {
    track("calendar");
    this.cameras.main.fadeIn(300, 8, 26, 38);
    flushPending();
    this.add.image(640, 360, "sky_night");
    this.add.tileSprite(0, 520, 1600, 300, "far_nightsound").setOrigin(0, 0).setAlpha(0.6).width = 1280;
    snow(this, 5, 70);
    title(this, 640, 52, "THE 18 DAY TIKI TOUR CHALLENGE", 50, { stroke: "#5a1f14" }).setDepth(10);
    const tt = totals(), tk = today();
    const streakOn = state().lastPlay && tt.streak;
    body(this, 640, 104, `★ ${tt.stars}/54 STARS   ·   ${tt.orns}/18 ORNAMENTS   ·   ${tt.chals}/18 CHALLENGES${streakOn ? `   ·   ${tt.streak}-DAY STREAK` : ""}`, 21, { color: "#ffe9b8" }).setDepth(10);
    // 6 x 3 doors
    const cols = ["door_r", "door_g", "door_b"];
    const order = [7, 13, 2, 16, 5, 10, 1, 18, 12, 4, 15, 9, 3, 11, 8, 17, 6, 14]; // advent calendars are shuffled
    order.forEach((d, i) => {
      const cx = 165 + (i % 6) * 190, cy = 222 + Math.floor(i / 6) * 162;
      const open = isOpen(d), rec = dayRec(d), cfg = DAYS[d - 1];
      const c = this.add.container(cx, cy).setDepth(10);
      const img = this.add.image(0, 0, open ? cols[d % 3] : "door_lock").setDisplaySize(138, 138);
      c.add(img);
      const isToday = todayDay() === d;
      if (open) {
        c.add(title(this, 0, -18, String(d), 58, { stroke: "#00000055", st: 6 }));
        if (rec.plays) {
          for (let s = 0; s < 3; s++) c.add(this.add.image(-34 + s * 34, 38, s < rec.stars ? "star" : "star_off").setScale(0.48));
          if (rec.orn) c.add(this.add.image(52, -48, "orn" + (d % 6)).setScale(0.55));
        } else {
          c.add(body(this, 0, 40, cfg.place.length > 18 ? cfg.place.slice(0, 17) + "…" : cfg.place, 14, { color: "#ffffff" }));
        }
        if (isToday) {
          const ring = this.add.graphics(); ring.lineStyle(6, 0xffd23f, 1).strokeRoundedRect(-72, -72, 144, 144, 18); c.add(ring);
          this.tweens.add({ targets: ring, alpha: { from: 1, to: 0.2 }, yoyo: true, repeat: -1, duration: 600 });
          c.add(body(this, 0, -64, "TODAY", 15, { color: "#ffd23f" }).setStroke("#000", 4));
        }
        c.setSize(138, 138).setInteractive({ useHandCursor: true });
        c.on("pointerover", () => this.tweens.add({ targets: c, scale: 1.07, duration: 120 }));
        c.on("pointerout", () => this.tweens.add({ targets: c, scale: 1, duration: 120 }));
        c.on("pointerup", () => this.openDoor(c, d));
      } else {
        c.add(title(this, 0, -14, String(d), 46, { color: "#c9ced6", stroke: "#2a3038", st: 5 }));
        c.add(body(this, 0, 36, `Opens Dec ${DEC_OF(d)}`, 15, { color: "#e3e7ec" }));
      }
    });
    button(this, 110, 664, 180, 64, "◀ HOME", () => fadeTo(this, "Title"), { size: 26, color: 0x1f7f99, dark: 0x135566 }).setDepth(20);
    button(this, 1150, 664, 220, 64, "MY TREE", () => fadeTo(this, "Tree"), { size: 26, color: 0x2f9e5b, dark: 0x1f6e3f }).setDepth(20);
    const nxt = todayDay() && todayDay() < 18 ? `Day ${todayDay() + 1} opens tomorrow` : todayDay() === 18 || (tk.m === 12 && tk.d > 24) ? "Every day is open. Merry Christmas!" : "A new day opens every day until Christmas!";
    button(this, 640, 664, 330, 64, "CHRISTMAS EVE CONTEST", () => fadeTo(this, "Board"), { size: 24, color: 0xd9a441, dark: 0x9a6a1c }).setDepth(20);
    body(this, 640, 616, nxt + "  ·  3 stars on Days 5, 10 & 15 unlock Salt & Sound Apparel codes", 16, { color: "#ffe9b8" }).setDepth(20);
  }
  openDoor(c, d) {
    sfx("door");
    this.input.enabled = false;
    this.tweens.add({ targets: c, scale: 1.25, duration: 200, ease: "Back.out", onComplete: () => {
      this.tweens.add({ targets: c, scaleX: 0, duration: 220, ease: "Sine.in", onComplete: () => fadeTo(this, "Level", { day: d }) });
    } });
  }
}

export class Tree extends Phaser.Scene {
  constructor() { super("Tree"); }
  create() {
    this.cameras.main.fadeIn(300, 8, 26, 38);
    this.add.image(640, 360, "sky_night");
    snow(this, 5, 60);
    const tt = totals();
    const tree = this.add.image(640, 395, tt.orns >= 1 ? "bigtree1" : "bigtree0").setScale(1.45);
    title(this, 640, 52, "YOUR TIKI TREE", 54).setDepth(10);
    body(this, 640, 104, `${tt.orns} of 18 ornaments found · each day hides one!`, 22, { color: "#ffe9b8" }).setDepth(10);
    // ornament slots on the tree
    for (let d = 1; d <= 18; d++) {
      const row = Math.floor((d - 1) / 4), k = (d - 1) % 4;
      const y = 250 + row * 80, w = 40 + row * 40;
      const x = 640 + (k - 1.5) * (w / 1.8) + (row % 2 ? 12 : -12);
      if (dayRec(d).orn) {
        const o = this.add.image(x, y, "orn" + (d % 6)).setScale(0.8);
        this.tweens.add({ targets: o, angle: { from: -6, to: 6 }, yoyo: true, repeat: -1, duration: 1200 + d * 37, ease: "Sine.inOut" });
      } else {
        this.add.circle(x, y + 6, 8, 0xffffff, 0.18);
      }
    }
    for (const [x, y] of [[480, 640], [560, 650], [720, 650], [800, 640]]) this.add.image(x, y, "present" + (x % 4)).setScale(1.3);
    button(this, 110, 664, 200, 64, "◀ DOORS", () => fadeTo(this, "Calendar"), { size: 26, color: 0x1f7f99, dark: 0x135566 });
  }
}

export class Board extends Phaser.Scene {
  constructor() { super("Board"); }
  create() {
    this.cameras.main.fadeIn(300, 8, 26, 38);
    this.add.image(640, 360, "sky_night");
    snow(this, 5, 50);
    panel(this, 640, 385, 1180, 470);
    title(this, 640, 52, "TIKI TOURS CHRISTMAS EVE CONTEST", 44).setDepth(10);
    body(this, 640, 108, `Grand prize: ${PRIZE}! Your total = your best score on every day added together. Entries close Christmas Eve at 11:59 PM ET.`, 18, { color: "#ffe9b8", wrap: 1100 }).setDepth(10);
    this.status = body(this, 640, 380, "Loading the leaderboard...", 22, { color: "#3b4c57" });
    this.me = body(this, 640, 588, "", 20, { color: "#1f7f99" });
    body(this, 640, 622, "No purchase necessary · Official Rules", 15, { color: "#ffe9b8" }).setDepth(20).setInteractive({ useHandCursor: true }).on("pointerup", () => window.open("rules.html", "_blank"));
    button(this, 110, 664, 200, 64, "◀ DOORS", () => fadeTo(this, "Calendar"), { size: 26, color: 0x1f7f99, dark: 0x135566 }).setDepth(20);
    this.enterBtn = button(this, 640, 664, 300, 64, entrant() ? "CHANGE MY ENTRY" : "ENTER TO WIN", () => signupForm((ok) => { if (ok) this.scene.restart(); }), { size: 26, color: 0x2f9e5b, dark: 0x1f6e3f }).setDepth(20);
    button(this, 1150, 664, 220, 64, "BOOK A TOUR", () => window.open(LINKS.tiki, "_blank"), { size: 24, color: 0xd9a441, dark: 0x9a6a1c }).setDepth(20);
    board().then((j) => this.show(j)).catch(() => this.status.setText("Couldn't reach the leaderboard. Check your connection and try again."));
  }
  show(j) {
    if (!this.sys.isActive()) return;
    const top = j.top || [];
    this.status.setText(top.length ? "" : (j.closed ? "The contest has closed." : "No scores yet. Be the first on the board!"));
    top.slice(0, 20).forEach((r, i) => {
      const col = i < 10 ? 0 : 1, row = i % 10;
      const x = col ? 700 : 140, y = 182 + row * 38;
      const gold = r.rank === 1;
      body(this, x, y, `#${r.rank}`, 22, { ox: 0, color: gold ? "#c0392b" : "#1f7f99" });
      body(this, x + 62, y, String(r.name), 22, { ox: 0, color: "#20323d" });
      body(this, x + 440, y, Number(r.total).toLocaleString(), 22, { ox: 1, color: "#20323d" });
      body(this, x + 444, y, `  ${r.days_played}d`, 15, { ox: 0, color: "#6b7a86" });
    });
    if (j.me) this.me.setText(`You: #${j.me.rank} · ${Number(j.me.total).toLocaleString()} points over ${j.me.days_played} days`);
    else this.me.setText(entrant() ? "Finish a day to get on the board!" : "Enter the contest, then every day you finish counts toward your total.");
  }
}
