import { sfx, initAudio } from "./audio.js";

export const FONT = "Lilita, 'Arial Rounded MT Bold', sans-serif";
export const BODY = "Nunito, 'Trebuchet MS', sans-serif";
export const CREAM = "#fff4d6";

export function title(scene, x, y, text, size, opts = {}) {
  const t = scene.add.text(x, y, text, {
    fontFamily: FONT, fontSize: size + "px", color: opts.color || CREAM, align: "center",
    stroke: opts.stroke || "#5a1f14", strokeThickness: opts.st ?? Math.max(4, size * 0.14),
    shadow: { offsetX: 0, offsetY: size * 0.08, color: "rgba(0,0,0,0.35)", blur: 0, fill: true, stroke: true },
    wordWrap: opts.wrap ? { width: opts.wrap } : undefined,
  }).setOrigin(opts.ox ?? 0.5, opts.oy ?? 0.5);
  return t;
}

export function body(scene, x, y, text, size, opts = {}) {
  return scene.add.text(x, y, text, {
    fontFamily: BODY, fontStyle: opts.weight || "800", fontSize: size + "px", color: opts.color || "#20323d",
    align: opts.align || "center", wordWrap: opts.wrap ? { width: opts.wrap, useAdvancedWrap: true } : undefined, lineSpacing: opts.ls ?? 4,
  }).setOrigin(opts.ox ?? 0.5, opts.oy ?? 0.5);
}

// Chunky rounded button with a press animation
export function button(scene, x, y, w, h, label, onClick, opts = {}) {
  const c = scene.add.container(x, y);
  const col = opts.color ?? 0xe23b3b, dark = opts.dark ?? 0x9a1f28;
  const g = scene.add.graphics();
  const draw = (down) => {
    g.clear();
    g.fillStyle(dark, 1).fillRoundedRect(-w / 2, -h / 2 + 6, w, h, h * 0.32);
    g.fillStyle(col, 1).fillRoundedRect(-w / 2, -h / 2 + (down ? 5 : 0), w, h, h * 0.32);
    g.fillStyle(0xffffff, 0.22).fillRoundedRect(-w / 2 + 8, -h / 2 + 5 + (down ? 5 : 0), w - 16, h * 0.32, h * 0.16);
  };
  draw(false);
  const t = scene.add.text(0, -2, label, { fontFamily: FONT, fontSize: (opts.size || Math.round(h * 0.46)) + "px", color: "#ffffff", stroke: "#00000044", strokeThickness: 3 }).setOrigin(0.5);
  c.add([g, t]);
  c.setSize(w, h + 6);
  c.setInteractive({ useHandCursor: true });
  c.on("pointerdown", (p, lx, ly, ev) => { ev && ev.stopPropagation && ev.stopPropagation(); initAudio(); draw(true); t.y = 3; });
  c.on("pointerout", () => { draw(false); t.y = -2; });
  c.on("pointerup", (p, lx, ly, ev) => { ev && ev.stopPropagation && ev.stopPropagation(); draw(false); t.y = -2; sfx("click"); onClick(); });
  c.label = t;
  return c;
}

export function panel(scene, x, y, w, h, opts = {}) {
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.25).fillRoundedRect(x - w / 2 + 4, y - h / 2 + 10, w, h, 26);
  g.fillStyle(opts.fill ?? 0xfff4d6, 1).fillRoundedRect(x - w / 2, y - h / 2, w, h, 26);
  g.lineStyle(6, opts.edge ?? 0xd9a441, 1).strokeRoundedRect(x - w / 2 + 8, y - h / 2 + 8, w - 16, h - 16, 20);
  return g;
}

export function snow(scene, depth = 50, n = 60) {
  const p = scene.add.particles(0, 0, "snow", {
    x: { min: -100, max: 1380 }, y: -10, lifespan: 9000, speedY: { min: 40, max: 90 }, speedX: { min: -25, max: 10 },
    scale: { min: 0.5, max: 1.3 }, alpha: { min: 0.5, max: 0.95 }, frequency: Math.round(9000 / n), quantity: 1,
  });
  p.setDepth(depth);
  return p;
}

export function fadeTo(scene, key, data) {
  scene.cameras.main.fadeOut(260, 8, 26, 38);
  scene.cameras.main.once("camerafadeoutcomplete", () => scene.scene.start(key, data));
}
