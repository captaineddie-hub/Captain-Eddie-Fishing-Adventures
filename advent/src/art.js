// All game art is painted at load time onto canvases (no image downloads), in one soft coastal-Christmas style:
// flat shapes, gentle gradients, a darker tint of each colour for edges, warm light from the upper left.

const TAU = Math.PI * 2;

function cv(scene, key, w, h) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const t = scene.textures.createCanvas(key, w, h);
  const c = t.getContext();
  c.lineJoin = "round"; c.lineCap = "round";
  return { t, c };
}
function rr(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function lg(c, x0, y0, x1, y1, stops) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((s, i) => g.addColorStop(Array.isArray(s) ? s[0] : i / (stops.length - 1), Array.isArray(s) ? s[1] : s));
  return g;
}
function rg(c, x, y, r0, r1, stops) {
  const g = c.createRadialGradient(x, y, r0, x, y, r1);
  stops.forEach((s, i) => g.addColorStop(Array.isArray(s) ? s[0] : i / (stops.length - 1), Array.isArray(s) ? s[1] : s));
  return g;
}
function circ(c, x, y, r, fill, stroke, lw) {
  c.beginPath(); c.arc(x, y, r, 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 2; c.stroke(); }
}
function ell(c, x, y, rx, ry, fill, rot) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); c.fillStyle = fill; c.fill();
}
// seeded random so every load paints the same scenery
function rnd(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

const LIGHTS = ["#ff4d4d", "#ffd23f", "#3ddc84", "#4db8ff", "#ff8de1"];

function bulbs(c, pts, phase, r = 3.4) {
  // a sagging string of Christmas lights through pts
  c.strokeStyle = "#2b3a2a"; c.lineWidth = 1.4; c.beginPath();
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + 7, x1, y1);
  }
  c.stroke();
  let k = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    for (let s = 0.12; s < 1; s += 0.25) {
      const mx = (x0 + x1) / 2, my = Math.max(y0, y1) + 7;
      const x = (1 - s) * (1 - s) * x0 + 2 * (1 - s) * s * mx + s * s * x1;
      const y = (1 - s) * (1 - s) * y0 + 2 * (1 - s) * s * my + s * s * y1 + 3;
      const col = LIGHTS[(k + phase) % LIGHTS.length]; k++;
      c.fillStyle = rg(c, x, y, 0, r * 3, [[0, col + "aa"], [1, col + "00"]]);
      c.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
      circ(c, x, y, r, col);
      circ(c, x - r * 0.35, y - r * 0.35, r * 0.35, "#ffffffcc");
    }
  }
}

function wreath(c, x, y, r) {
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * TAU;
    ell(c, x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.42, r * 0.28, i % 2 ? "#2e7d46" : "#3f9a57", a + 1.2);
  }
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; circ(c, x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.16, "#e23b3b"); }
  c.fillStyle = "#d92f3a"; c.beginPath(); c.moveTo(x, y + r * 0.8); c.lineTo(x - r * 0.5, y + r * 1.5); c.lineTo(x - r * 0.15, y + r * 1.45); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(x, y + r * 0.8); c.lineTo(x + r * 0.5, y + r * 1.5); c.lineTo(x + r * 0.15, y + r * 1.45); c.closePath(); c.fill();
  ell(c, x - r * 0.3, y + r * 0.85, r * 0.32, r * 0.2, "#e9414b", -0.3); ell(c, x + r * 0.3, y + r * 0.85, r * 0.32, r * 0.2, "#e9414b", 0.3);
}

// ------------------------------------------------------------------ the Tiki Queen
function drawBoat(scene) {
  // the real Tiki Queen: black flat hull with a red pinstripe, white two-tier "riverboat" railings with
  // gingerbread fretwork, orange bamboo signs, two black stacks with red crowns, red stern paddlewheel,
  // US + NC flags at the stern. Dressed for Christmas: lights, garland, wreath, the captain in a Santa hat.
  const W = 380, H = 220, wl = 200;
  const WHITE = "#fbfbf7", SHADE = "#d9dde0";
  for (const ph of [0, 1]) {
    const { t, c } = cv(scene, "boat" + ph, W, H);
    ell(c, 205, wl + 4, 170, 7, "rgba(0,30,40,0.25)");
    // paddlewheel frame (the wheel itself is a separate spinning sprite behind)
    c.strokeStyle = "#b3202a"; c.lineWidth = 5;
    c.beginPath(); c.moveTo(66, 150); c.lineTo(22, 160); c.moveTo(66, 172); c.lineTo(22, 166); c.stroke();
    c.fillStyle = "#c8282f"; c.beginPath(); c.moveTo(4, 150); c.quadraticCurveTo(30, 128, 58, 140); c.lineTo(58, 150); c.lineTo(4, 156); c.closePath(); c.fill();
    // flags on the stern pole
    c.strokeStyle = "#e6e6e6"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(62, 140); c.lineTo(44, 34); c.stroke();
    c.save(); c.translate(46, 40); c.rotate(-0.15);
    for (let i = 0; i < 7; i++) { c.fillStyle = i % 2 ? "#ffffff" : "#c8282f"; c.fillRect(0, i * 3, 30, 3); }
    c.fillStyle = "#24407a"; c.fillRect(0, 0, 12, 10); c.restore();
    c.save(); c.translate(40, 66); c.rotate(-0.2);
    c.fillStyle = "#24407a"; c.fillRect(0, 0, 9, 18); c.fillStyle = "#c8282f"; c.fillRect(9, 0, 18, 9); c.fillStyle = "#ffffff"; c.fillRect(9, 9, 18, 9); c.restore();
    // hull: black, red pinstripe, blue boot stripe
    c.fillStyle = lg(c, 0, 168, 0, wl, ["#2b2f36", "#111418"]);
    c.beginPath(); c.moveTo(58, 168); c.lineTo(352, 168); c.lineTo(376, 160); c.quadraticCurveTo(366, 190, 350, wl - 1); c.lineTo(66, wl - 1); c.quadraticCurveTo(58, 190, 58, 168); c.closePath(); c.fill();
    c.fillStyle = "#d8313b"; c.beginPath(); c.moveTo(60, 182); c.lineTo(362, 182); c.lineTo(360, 186); c.lineTo(61, 186); c.closePath(); c.fill();
    c.fillStyle = "#2b63b8"; c.fillRect(64, 194, 288, 5);
    // white main deck side + orange bamboo signs
    c.fillStyle = WHITE; c.fillRect(60, 142, 296, 26);
    c.fillStyle = SHADE; c.fillRect(60, 164, 296, 4);
    for (const [x, txt] of [[86, "TIKITOURSNC.com"], [228, "MERRY CHRISTMAS!"]]) {
      c.fillStyle = lg(c, 0, 144, 0, 164, ["#e9873a", "#c4621e"]); rr(c, x, 144, 118, 19, 3); c.fill();
      c.strokeStyle = "rgba(120,60,10,0.45)"; c.lineWidth = 1; for (let k = x + 8; k < x + 118; k += 9) { c.beginPath(); c.moveTo(k, 145); c.lineTo(k, 162); c.stroke(); }
      circ(c, x + 10, 153.5, 6.5, "#f6e7c8", "#7a3e12", 1.2);
      c.fillStyle = "#ffffff"; c.font = "11.5px Lilita, sans-serif"; c.textAlign = "left"; c.fillText(txt, x + 19, 158, 96);
    }
    // cabin back wall (shade behind the open sides)
    c.fillStyle = lg(c, 0, 82, 0, 142, ["#b98c5a", "#9c7246"]); c.fillRect(66, 84, 282, 58);
    c.strokeStyle = "rgba(90,60,30,0.35)"; c.lineWidth = 1; for (let x = 72; x < 346; x += 10) { c.beginPath(); c.moveTo(x, 84); c.lineTo(x, 140); c.stroke(); }
    // posts and gingerbread brackets
    const posts = [64, 112, 160, 208, 256, 304, 350];
    for (const x of posts) { c.fillStyle = WHITE; c.fillRect(x - 3, 80, 6, 62); }
    c.strokeStyle = WHITE; c.lineWidth = 2.2;
    for (let i = 0; i < posts.length - 1; i++) {
      const a = posts[i] + 3, b = posts[i + 1] - 3, m = (a + b) / 2;
      c.beginPath(); c.moveTo(a, 96); c.quadraticCurveTo(a + 4, 86, a + 16, 84); c.stroke();
      c.beginPath(); c.moveTo(b, 96); c.quadraticCurveTo(b - 4, 86, b - 16, 84); c.stroke();
      c.beginPath(); c.arc(m, 86, 6, 0, Math.PI); c.stroke();
      circ(c, a + 6, 90, 2.4, null, WHITE, 1.6); circ(c, b - 6, 90, 2.4, null, WHITE, 1.6);
    }
    // lower railing (balusters)
    c.fillStyle = WHITE; c.fillRect(60, 120, 296, 5); c.fillRect(60, 138, 296, 4);
    for (let x = 64; x < 354; x += 7) { c.fillRect(x, 125, 3, 13); }
    // Captain Alex on the bow deck, in a Santa hat
    const ex = 360, ey = 120;
    c.fillStyle = "#2f7fd6"; rr(c, ex - 9, ey + 8, 18, 28, 6); c.fill();
    c.fillStyle = "#2b3a55"; c.fillRect(ex - 7, ey + 34, 6, 10); c.fillRect(ex + 1, ey + 34, 6, 10);
    circ(c, ex, ey, 8.5, "#e9b48b");
    circ(c, ex + 3, ey - 2, 1.4, "#222"); c.strokeStyle = "#a8613e"; c.lineWidth = 1.4; c.beginPath(); c.arc(ex + 2, ey + 2, 3.5, 0.3, Math.PI - 0.6); c.stroke();
    c.fillStyle = "#d42d3a"; c.beginPath(); c.moveTo(ex - 9, ey - 5); c.lineTo(ex + 9, ey - 5); c.quadraticCurveTo(ex + 4, ey - 22, ex - 10, ey - 18); c.closePath(); c.fill();
    circ(c, ex - 11, ey - 18, 3, "#fff"); c.fillStyle = "#fff"; rr(c, ex - 10, ey - 8, 20, 5, 2); c.fill();
    // roof / upper deck with its railing
    c.fillStyle = WHITE; c.fillRect(56, 76, 304, 7);
    c.fillRect(58, 56, 300, 4); for (let x = 62; x < 356; x += 7) c.fillRect(x, 60, 3, 16);
    // smokestacks with red crowns
    for (const x of [300, 322]) {
      c.fillStyle = lg(c, x - 9, 0, x + 9, 0, ["#24272c", "#3b4048", "#1a1c20"]); c.fillRect(x - 9, 18, 18, 60);
      c.fillStyle = "#f2f2f2"; c.fillRect(x - 9, 26, 18, 8);
      c.fillStyle = "#d8313b"; c.fillRect(x - 11, 10, 22, 9);
      for (let k = 0; k < 4; k++) c.fillRect(x - 11 + k * 6, 4, 4, 7);
    }
    // TIKI QUEEN sign on the top rail
    c.fillStyle = lg(c, 0, 34, 0, 66, ["#ee9244", "#c4621e"]); c.beginPath(); c.ellipse(186, 52, 66, 15, 0, 0, TAU); c.fill();
    c.strokeStyle = WHITE; c.lineWidth = 2.5; c.stroke();
    c.fillStyle = "#ffffff"; c.font = "16px Lilita, sans-serif"; c.textAlign = "center"; c.fillText("TIKI  QUEEN", 186, 58);
    ell(c, 186, 52, 4, 6, "#f2c230"); c.fillStyle = "#3f9a57"; c.beginPath(); c.moveTo(183, 46); c.lineTo(186, 40); c.lineTo(189, 46); c.fill();
    // Christmas: garland + lights on the top rail, lights on the lower rail, strings off the stacks, wreaths
    c.strokeStyle = "#2e7d46"; c.lineWidth = 5; c.beginPath();
    for (let x = 58; x <= 356; x += 12) c.lineTo(x, 58 + (x / 12 % 2 ? 3 : -1)); c.stroke();
    bulbs(c, [[58, 58], [118, 58], [178, 58], [238, 58], [298, 58], [356, 58]], ph * 2, 3);
    bulbs(c, [[60, 122], [120, 122], [180, 122], [240, 122], [300, 122], [356, 122]], ph * 2 + 1, 3);
    bulbs(c, [[311, 8], [376, 156]], ph, 2.8);
    bulbs(c, [[300, 10], [60, 140]], ph + 2, 2.8);
    wreath(c, 186, 104, 9);
    wreath(c, 358, 156, 7);
    t.refresh();
  }
  // stern paddlewheel (red, like the real boat)
  const { t, c } = cv(scene, "wheel", 100, 100);
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * TAU;
    c.strokeStyle = "#5a1a1e"; c.lineWidth = 3; c.beginPath(); c.moveTo(50, 50); c.lineTo(50 + Math.cos(a) * 44, 50 + Math.sin(a) * 44); c.stroke();
    c.save(); c.translate(50 + Math.cos(a) * 36, 50 + Math.sin(a) * 36); c.rotate(a);
    c.fillStyle = "#d8313b"; c.fillRect(-6, -10, 16, 20); c.strokeStyle = "#8f1d24"; c.lineWidth = 1.5; c.strokeRect(-6, -10, 16, 20); c.restore();
  }
  circ(c, 50, 50, 44, null, "#8f1d24", 3);
  circ(c, 50, 50, 7, "#2b2f36");
  t.refresh();
}

// ------------------------------------------------------------------ presents & pickups
function drawPresents(scene) {
  const cols = [["#e23b3b", "#b32630", "#ffd23f"], ["#2f9e5b", "#21774a", "#ffffff"], ["#2f7fd6", "#225fa3", "#ffd23f"], ["#f2b632", "#c48a1c", "#e23b3b"]];
  cols.forEach(([a, b, rib], i) => {
    const { t, c } = cv(scene, "present" + i, 40, 42);
    c.fillStyle = lg(c, 0, 10, 40, 42, [a, b]); rr(c, 4, 12, 32, 28, 4); c.fill();
    c.fillStyle = b; rr(c, 2, 10, 36, 8, 3); c.fill();
    c.fillStyle = rib; c.fillRect(17, 10, 6, 30); c.fillRect(2, 13, 36, 4);
    ell(c, 13, 7, 7, 4.5, rib, -0.5); ell(c, 27, 7, 7, 4.5, rib, 0.5); circ(c, 20, 9, 3, rib);
    c.fillStyle = "rgba(255,255,255,0.25)"; rr(c, 7, 19, 6, 16, 3); c.fill();
    t.refresh();
  });
  // floating crate of presents (refill)
  { const { t, c } = cv(scene, "crate", 56, 50);
    c.fillStyle = lg(c, 0, 14, 0, 50, ["#c08a4a", "#8e5e2a"]); rr(c, 4, 18, 48, 30, 4); c.fill();
    c.strokeStyle = "#6e4519"; c.lineWidth = 2; for (const y of [27, 37]) { c.beginPath(); c.moveTo(6, y); c.lineTo(50, y); c.stroke(); }
    c.fillStyle = "#e23b3b"; rr(c, 10, 6, 16, 14, 2); c.fill(); c.fillStyle = "#2f9e5b"; rr(c, 28, 2, 18, 18, 2); c.fill();
    c.fillStyle = "#ffd23f"; c.fillRect(16, 6, 4, 14); c.fillRect(35, 2, 4, 18);
    c.fillStyle = "#fff"; c.font = "11px Lilita"; c.textAlign = "center"; c.fillText("+2", 28, 44); t.refresh(); }
  // sand dollar
  { const { t, c } = cv(scene, "coin", 34, 34);
    circ(c, 17, 17, 15, lg(c, 0, 2, 0, 32, ["#fbf1d7", "#e6d3a8"]), "#c9b07a", 2);
    c.strokeStyle = "#bfa36a"; c.lineWidth = 1.6;
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - Math.PI / 2; c.beginPath(); c.ellipse(17 + Math.cos(a) * 6, 17 + Math.sin(a) * 6, 4.5, 1.8, a, 0, TAU); c.stroke(); }
    circ(c, 17, 17, 1.8, "#bfa36a"); t.refresh(); }
  // ornaments (the hidden collectible)
  ["#e23b3b", "#2f7fd6", "#f2b632", "#2f9e5b", "#b04ad6", "#ff7a3d"].forEach((col, i) => {
    const { t, c } = cv(scene, "orn" + i, 48, 56);
    c.fillStyle = rg(c, 24, 32, 0, 24, [[0, "#fff6c899"], [1, "#fff6c800"]]); c.fillRect(0, 8, 48, 48);
    circ(c, 24, 32, 15, rg(c, 19, 26, 2, 18, ["#ffffff", col, col]));
    c.strokeStyle = "rgba(255,255,255,0.7)"; c.lineWidth = 2; c.beginPath(); c.arc(24, 32, 15, 0.2, 1.1); c.stroke();
    c.fillStyle = "#d9b44a"; rr(c, 19, 13, 10, 6, 2); c.fill();
    circ(c, 24, 10, 3.5, null, "#d9b44a", 2);
    t.refresh();
  });
  // trade-wind conch (speed boost)
  { const { t, c } = cv(scene, "conch", 56, 44);
    c.fillStyle = rg(c, 28, 22, 0, 26, [[0, "#ffffffaa"], [1, "#ffffff00"]]); c.fillRect(0, 0, 56, 44);
    c.fillStyle = lg(c, 0, 8, 0, 38, ["#ffd9c7", "#f4a28a"]);
    c.beginPath(); c.moveTo(6, 22); c.quadraticCurveTo(16, 4, 36, 8); c.lineTo(52, 14); c.lineTo(44, 22); c.lineTo(52, 30);
    c.quadraticCurveTo(30, 42, 6, 22); c.fill();
    c.strokeStyle = "#d9765c"; c.lineWidth = 1.5; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(16 + i * 7, 22, 6, -1.2, 1.2); c.stroke(); }
    c.fillStyle = "#ffece2"; ell(c, 12, 22, 5, 3, "#ffece2"); t.refresh(); }
}

// ------------------------------------------------------------------ hazards & wildlife
function drawHazards(scene) {
  { const { t, c } = cv(scene, "buoy", 40, 64);
    c.strokeStyle = "#5a4a3a"; c.lineWidth = 3; c.beginPath(); c.moveTo(20, 6); c.lineTo(20, 26); c.stroke();
    c.fillStyle = "#e23b3b"; c.beginPath(); c.moveTo(20, 6); c.lineTo(32, 10); c.lineTo(20, 14); c.fill();
    c.fillStyle = lg(c, 6, 0, 34, 0, ["#ff8c2a", "#ffb347", "#e0701a"]); rr(c, 7, 22, 26, 38, 12); c.fill();
    c.fillStyle = "#ffffff"; c.fillRect(7, 34, 26, 7); c.fillRect(7, 47, 26, 4);
    c.strokeStyle = "#b85a14"; c.lineWidth = 1.5; rr(c, 7, 22, 26, 38, 12); c.stroke(); t.refresh(); }
  { const { t, c } = cv(scene, "log", 120, 34);
    c.fillStyle = lg(c, 0, 4, 0, 30, ["#9a6a3c", "#6e4520"]); rr(c, 6, 6, 108, 22, 11); c.fill();
    ell(c, 110, 17, 7, 11, "#c9965e"); c.strokeStyle = "#8a5a2b"; c.lineWidth = 1.2; circ(c, 110, 17, 4, null, "#8a5a2b", 1.2);
    c.strokeStyle = "rgba(60,35,15,0.5)"; c.lineWidth = 1.5; for (const x of [24, 48, 74]) { c.beginPath(); c.moveTo(x, 9); c.quadraticCurveTo(x + 8, 17, x, 26); c.stroke(); }
    c.strokeStyle = "#6e4520"; c.lineWidth = 4; c.beginPath(); c.moveTo(40, 8); c.lineTo(32, -2); c.stroke(); t.refresh(); }
  { const { t, c } = cv(scene, "jetski", 130, 80);
    c.fillStyle = lg(c, 0, 40, 0, 74, ["#ffffff", "#d7e2e6"]);
    c.beginPath(); c.moveTo(8, 56); c.quadraticCurveTo(10, 42, 40, 42); c.lineTo(96, 42); c.quadraticCurveTo(118, 44, 126, 56); c.quadraticCurveTo(80, 74, 14, 68); c.closePath(); c.fill();
    c.fillStyle = "#e23b3b"; c.beginPath(); c.moveTo(14, 56); c.lineTo(122, 56); c.quadraticCurveTo(86, 64, 18, 62); c.closePath(); c.fill();
    c.fillStyle = "#1f2a33"; rr(c, 44, 34, 34, 10, 4); c.fill();
    // rider (red santa-ish hat)
    c.fillStyle = "#ffb300"; rr(c, 50, 8, 22, 28, 7); c.fill(); // life vest
    circ(c, 61, 2, 9, "#e9b48b"); c.fillStyle = "#1f2a33"; rr(c, 54, -6, 16, 8, 3); c.fill();
    c.strokeStyle = "#e9b48b"; c.lineWidth = 5; c.beginPath(); c.moveTo(68, 18); c.lineTo(86, 30); c.stroke();
    c.strokeStyle = "#1f2a33"; c.lineWidth = 3; c.beginPath(); c.moveTo(84, 32); c.lineTo(90, 22); c.stroke();
    t.refresh(); }
  for (const f of [0, 1]) {
    const { t, c } = cv(scene, "pelican" + f, 110, 70);
    const up = f === 0;
    c.fillStyle = "#8a7c6e";
    c.beginPath(); c.moveTo(40, 38); c.quadraticCurveTo(18, up ? 0 : 60, 2, up ? 6 : 62); c.quadraticCurveTo(30, up ? 22 : 46, 58, 40); c.fill();
    ell(c, 52, 40, 24, 11, "#9a8d80");
    c.beginPath(); c.moveTo(62, 38); c.quadraticCurveTo(84, up ? 4 : 66, 104, up ? 10 : 64); c.quadraticCurveTo(80, up ? 26 : 48, 54, 42); c.fillStyle = "#7a6d60"; c.fill();
    circ(c, 76, 30, 7, "#fff6e0"); c.fillStyle = "#f2c230"; ell(c, 76, 25, 5, 2.5, "#f2c230");
    c.fillStyle = "#c98f4a"; c.beginPath(); c.moveTo(80, 30); c.lineTo(108, 36); c.lineTo(82, 36); c.closePath(); c.fill();
    circ(c, 78, 29, 1.6, "#222");
    t.refresh();
  }
  { const { t, c } = cv(scene, "pelicandive", 60, 100);
    c.fillStyle = "#7a6d60"; c.beginPath(); c.moveTo(30, 4); c.quadraticCurveTo(52, 30, 36, 64); c.lineTo(24, 64); c.quadraticCurveTo(8, 30, 30, 4); c.fill();
    circ(c, 30, 66, 8, "#fff6e0"); c.fillStyle = "#c98f4a"; c.beginPath(); c.moveTo(26, 70); c.lineTo(30, 98); c.lineTo(34, 70); c.fill(); t.refresh(); }
  { const { t, c } = cv(scene, "turtle", 100, 56);
    for (const [x, y, a] of [[24, 40, 0.8], [70, 40, -0.8], [22, 16, -0.6], [72, 16, 0.6]]) ell(c, x, y, 14, 6, "#6f9e6a", a);
    ell(c, 86, 28, 11, 9, "#7fae78"); circ(c, 91, 25, 2, "#1d2a22");
    c.fillStyle = rg(c, 44, 22, 4, 34, ["#c07a3c", "#8a4f22"]); c.beginPath(); c.ellipse(46, 28, 32, 20, 0, 0, TAU); c.fill();
    c.strokeStyle = "#6b3a17"; c.lineWidth = 2;
    for (const [x, y] of [[46, 28], [30, 22], [62, 22], [30, 35], [62, 35]]) { c.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; c.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 7); } c.closePath(); c.stroke(); }
    t.refresh(); }
  { const { t, c } = cv(scene, "dolphin", 150, 80);
    c.fillStyle = lg(c, 0, 10, 0, 70, ["#7d94a8", "#5d7489", "#c7d3dc"]);
    c.beginPath(); c.moveTo(8, 56); c.quadraticCurveTo(50, 2, 120, 26); c.quadraticCurveTo(140, 30, 146, 38); c.lineTo(126, 38);
    c.quadraticCurveTo(80, 36, 30, 66); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(70, 18); c.lineTo(62, 0); c.lineTo(86, 16); c.fill();
    c.beginPath(); c.moveTo(14, 54); c.lineTo(0, 44); c.lineTo(4, 66); c.lineTo(22, 62); c.fill();
    circ(c, 116, 28, 2.2, "#1b2630"); c.fillStyle = "#c62828"; rr(c, 98, 14, 18, 7, 3); c.fill(); circ(c, 99, 12, 3, "#fff"); // santa hat band
    t.refresh(); }
  { const { t, c } = cv(scene, "gull", 44, 22);
    c.strokeStyle = "#ffffff"; c.lineWidth = 3; c.beginPath(); c.moveTo(2, 8); c.quadraticCurveTo(12, 0, 22, 12); c.quadraticCurveTo(32, 0, 42, 8); c.stroke(); t.refresh(); }
}

// ------------------------------------------------------------------ drop-off targets
const HOUSE_COLS = [["#9fd8cb", "#7cbfb0"], ["#f7a399", "#e2857a"], ["#a9cdf0", "#85b0da"], ["#f8dc8c", "#e3c26a"]];

function drawTargets(scene) {
  // soundfront dock with a kid and a stocking
  { const { t, c } = cv(scene, "dock", 240, 170);
    for (const x of [16, 76, 136, 196, 226]) { c.fillStyle = lg(c, x, 0, x + 12, 0, ["#7a5530", "#a37548", "#6a4626"]); c.fillRect(x, 92, 12, 78); }
    c.fillStyle = lg(c, 0, 86, 0, 104, ["#c9955c", "#9a6a3c"]); rr(c, 4, 86, 234, 16, 3); c.fill();
    c.strokeStyle = "rgba(80,50,20,0.5)"; c.lineWidth = 1; for (let x = 18; x < 236; x += 18) { c.beginPath(); c.moveTo(x, 87); c.lineTo(x, 101); c.stroke(); }
    // posts with lights
    for (const x of [10, 230]) { c.fillStyle = "#8a6036"; c.fillRect(x - 4, 40, 8, 48); }
    bulbs(c, [[10, 44], [120, 50], [230, 44]], 1, 3);
    // kid waving
    c.fillStyle = "#e23b3b"; rr(c, 96, 52, 22, 30, 8); c.fill();
    circ(c, 107, 42, 10, "#c98d63"); c.fillStyle = "#3a2618"; c.beginPath(); c.arc(107, 39, 10, Math.PI, 0); c.fill();
    c.fillStyle = "#e23b3b"; c.beginPath(); c.moveTo(97, 36); c.lineTo(117, 36); c.lineTo(124, 22); c.closePath(); c.fill(); circ(c, 125, 21, 3.5, "#fff"); c.fillStyle = "#fff"; c.fillRect(96, 33, 22, 5);
    c.strokeStyle = "#c98d63"; c.lineWidth = 5; c.beginPath(); c.moveTo(116, 58); c.lineTo(128, 40); c.stroke();
    c.fillStyle = "#2b3a55"; c.fillRect(98, 80, 7, 8); c.fillRect(109, 80, 7, 8);
    // mailbox with a stocking
    c.fillStyle = "#6a4626"; c.fillRect(178, 54, 6, 34); c.fillStyle = "#3b6aa0"; rr(c, 166, 42, 30, 16, 7); c.fill();
    c.fillStyle = "#e23b3b"; c.beginPath(); c.moveTo(150, 60); c.lineTo(162, 60); c.lineTo(162, 76); c.lineTo(156, 82); c.lineTo(146, 80); c.lineTo(150, 74); c.closePath(); c.fill(); c.fillStyle = "#fff"; c.fillRect(149, 58, 15, 5);
    t.refresh(); }
  // soundfront houses on pilings
  HOUSE_COLS.forEach(([a, b], i) => {
    const { t, c } = cv(scene, "house" + i, 250, 320);
    for (const x of [22, 78, 150, 214]) { c.fillStyle = "#8f8574"; c.fillRect(x, 230, 12, 90); }
    c.fillStyle = lg(c, 0, 120, 0, 232, [a, b]); c.fillRect(18, 118, 214, 114);
    c.strokeStyle = "rgba(0,0,0,0.08)"; c.lineWidth = 1; for (let y = 124; y < 232; y += 8) { c.beginPath(); c.moveTo(18, y); c.lineTo(232, y); c.stroke(); }
    // roof + chimney
    c.fillStyle = "#58616e"; c.fillRect(172, 54, 24, 46); c.fillStyle = "#454c57"; c.fillRect(168, 50, 32, 9);
    c.fillStyle = lg(c, 0, 66, 0, 122, ["#7b8592", "#5c6572"]); c.beginPath(); c.moveTo(4, 122); c.lineTo(125, 64); c.lineTo(246, 122); c.closePath(); c.fill();
    c.fillStyle = "#fff"; c.fillRect(4, 118, 242, 6);
    bulbs(c, [[6, 120], [66, 92], [125, 64], [186, 92], [244, 120]], i, 3);
    // windows
    for (const x of [44, 176]) { c.fillStyle = "#fff"; rr(c, x - 4, 140, 38, 42, 3); c.fill(); c.fillStyle = "#ffe08a"; c.fillRect(x, 144, 30, 34); c.fillStyle = "#fff"; c.fillRect(x + 13, 144, 3, 34); c.fillRect(x, 159, 30, 3); }
    // door + wreath
    c.fillStyle = "#fff"; rr(c, 106, 146, 40, 72, 3); c.fill(); c.fillStyle = "#2e6d8a"; c.fillRect(111, 151, 30, 67); wreath(c, 126, 172, 9);
    // porch deck (the drop zone)
    c.fillStyle = lg(c, 0, 216, 0, 236, ["#d8b27e", "#a87d4a"]); c.fillRect(0, 216, 250, 18);
    c.strokeStyle = "#ffffff"; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 200); c.lineTo(250, 200); c.stroke();
    for (let x = 6; x < 250; x += 16) { c.beginPath(); c.moveTo(x, 200); c.lineTo(x, 216); c.stroke(); }
    t.refresh();
  });
  // anchored sailboat with a light-string Christmas tree up the mast
  { const { t, c } = cv(scene, "sailboat", 170, 230);
    c.fillStyle = "#e9e2d0"; c.fillRect(82, 10, 5, 170);
    c.strokeStyle = "#3a3a3a"; c.lineWidth = 1; c.beginPath(); c.moveTo(85, 12); c.lineTo(18, 176); c.moveTo(85, 12); c.lineTo(152, 176); c.stroke();
    for (let k = 0; k < 2; k++) for (let i = 0; i < 16; i++) { const s = (i + 0.5) / 16; const x = 85 + (k ? 1 : -1) * s * 64; const y = 14 + s * 160; circ(c, x, y, 3, LIGHTS[(i + k) % 5]); }
    c.fillStyle = "#ffd23f"; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, rr2 = i % 2 ? 5 : 11; c.lineTo(85 + Math.cos(a) * rr2, 10 + Math.sin(a) * rr2); } c.fill();
    c.fillStyle = lg(c, 0, 176, 0, 222, ["#1d4e7a", "#123553"]); c.beginPath(); c.moveTo(6, 178); c.lineTo(166, 178); c.quadraticCurveTo(152, 222, 120, 224); c.lineTo(40, 224); c.quadraticCurveTo(16, 214, 6, 178); c.fill();
    c.fillStyle = "#fff"; c.fillRect(8, 182, 154, 4);
    t.refresh(); }
  // pier section with an angler
  { const { t, c } = cv(scene, "pier", 320, 230);
    for (let x = 10; x < 320; x += 50) { c.fillStyle = lg(c, x, 0, x + 12, 0, ["#6d5a45", "#8d775e", "#5d4b38"]); c.fillRect(x, 96, 12, 134); c.strokeStyle = "rgba(60,45,30,0.6)"; c.lineWidth = 2; c.beginPath(); c.moveTo(x, 130); c.lineTo(x + 50, 200); c.stroke(); }
    c.fillStyle = lg(c, 0, 82, 0, 104, ["#b99a72", "#8d724f"]); c.fillRect(0, 84, 320, 18);
    c.strokeStyle = "#e9dcc5"; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 60); c.lineTo(320, 60); c.stroke();
    for (let x = 4; x < 320; x += 26) { c.beginPath(); c.moveTo(x, 60); c.lineTo(x, 84); c.stroke(); }
    c.fillStyle = "#3a6ea5"; rr(c, 150, 30, 22, 32, 8); c.fill(); circ(c, 161, 22, 9, "#e2b08a");
    c.fillStyle = "#c62828"; c.beginPath(); c.moveTo(151, 18); c.lineTo(171, 18); c.lineTo(178, 4); c.closePath(); c.fill(); circ(c, 179, 3, 3.5, "#fff"); c.fillStyle = "#fff"; c.fillRect(150, 15, 22, 5);
    c.strokeStyle = "#333"; c.lineWidth = 2; c.beginPath(); c.moveTo(170, 46); c.lineTo(250, -4); c.stroke();
    c.fillStyle = "#e9e9e9"; rr(c, 222, 66, 34, 18, 3); c.fill(); c.fillStyle = "#2f7fd6"; c.fillRect(222, 70, 34, 4);
    bulbs(c, [[0, 58], [80, 58], [160, 58], [240, 58], [320, 58]], 2, 3);
    t.refresh(); }
  // sea turtle hospital with its dock
  { const { t, c } = cv(scene, "hospital", 330, 230);
    c.fillStyle = lg(c, 0, 40, 0, 150, ["#eef4f1", "#cfdcd6"]); c.fillRect(20, 40, 290, 110);
    c.fillStyle = "#4d8a6e"; c.beginPath(); c.moveTo(6, 44); c.lineTo(165, 4); c.lineTo(324, 44); c.closePath(); c.fill();
    bulbs(c, [[8, 44], [86, 24], [165, 6], [244, 24], [322, 44]], 3, 3);
    c.fillStyle = "#1f5a7a"; rr(c, 60, 58, 210, 34, 8); c.fill();
    c.fillStyle = "#fff"; c.font = "17px Lilita"; c.textAlign = "center"; c.fillText("SEA TURTLE HOSPITAL", 165, 82);
    for (const x of [42, 120, 196, 268]) { c.fillStyle = "#9ec9e0"; c.fillRect(x, 102, 30, 30); c.fillStyle = "#fff"; c.fillRect(x + 13, 102, 3, 30); }
    c.save(); c.translate(165, 120); c.scale(0.5, 0.5); c.drawImage(scene.textures.get("turtle").getSourceImage(), -50, -28); c.restore();
    for (const x of [30, 110, 190, 270]) { c.fillStyle = "#7a5530"; c.fillRect(x, 168, 12, 62); }
    c.fillStyle = lg(c, 0, 158, 0, 176, ["#c9955c", "#9a6a3c"]); c.fillRect(10, 158, 310, 16);
    c.fillStyle = "#8f8574"; c.fillRect(20, 150, 290, 8);
    t.refresh(); }
  // pirate ship (with a santa-hat jolly roger)
  { const { t, c } = cv(scene, "pirate", 280, 260);
    c.fillStyle = "#5a3b22"; c.fillRect(132, 20, 8, 180); c.fillRect(70, 60, 6, 140);
    c.fillStyle = "#efe3c8"; c.beginPath(); c.moveTo(140, 30); c.quadraticCurveTo(200, 80, 140, 160); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(76, 70); c.quadraticCurveTo(120, 110, 76, 170); c.closePath(); c.fill();
    c.fillStyle = "#1b1b1b"; c.fillRect(140, 20, 46, 30); circ(c, 163, 34, 7, "#f2f2f2"); c.fillStyle = "#c62828"; c.beginPath(); c.moveTo(155, 30); c.lineTo(171, 30); c.lineTo(176, 20); c.closePath(); c.fill();
    c.fillStyle = lg(c, 0, 180, 0, 250, ["#7a4a24", "#4e2e15"]); c.beginPath(); c.moveTo(8, 182); c.lineTo(272, 182); c.lineTo(250, 246); c.lineTo(36, 246); c.closePath(); c.fill();
    c.fillStyle = "#d9a441"; c.fillRect(10, 186, 260, 5);
    for (const x of [60, 110, 160, 210]) circ(c, x, 214, 7, "#2a1a0e", "#d9a441", 2);
    bulbs(c, [[8, 182], [70, 64], [136, 22], [200, 90], [272, 182]], 4, 3);
    t.refresh(); }
  // Operation Bumblebee observation tower
  { const { t, c } = cv(scene, "tower", 140, 300);
    c.fillStyle = lg(c, 0, 0, 140, 0, ["#c9c3b5", "#e6e0d2", "#b2ab9c"]); c.fillRect(20, 40, 100, 260);
    c.fillStyle = "#a59e8f"; c.fillRect(14, 30, 112, 14);
    for (let y = 70; y < 280; y += 60) for (const x of [34, 84]) { c.fillStyle = "#4a5560"; c.fillRect(x, y, 22, 26); }
    wreath(c, 70, 60, 10);
    bulbs(c, [[14, 32], [70, 34], [126, 32]], 1, 3);
    t.refresh(); }
  // Missiles and More Museum + Talos missile
  { const { t, c } = cv(scene, "museum", 330, 230);
    c.fillStyle = lg(c, 0, 60, 0, 160, ["#f0e6d2", "#d6c9ad"]); c.fillRect(40, 60, 250, 100);
    c.fillStyle = "#7f6a52"; c.fillRect(30, 50, 270, 14);
    c.fillStyle = "#1f5a7a"; rr(c, 70, 74, 190, 30, 6); c.fill(); c.fillStyle = "#fff"; c.font = "16px Lilita"; c.textAlign = "center"; c.fillText("MISSILES & MORE", 165, 95);
    for (const x of [60, 140, 220]) { c.fillStyle = "#9ec9e0"; c.fillRect(x, 116, 40, 30); }
    c.fillStyle = "#e9e9e9"; c.beginPath(); c.moveTo(304, 20); c.lineTo(312, 50); c.lineTo(312, 150); c.lineTo(296, 150); c.lineTo(296, 50); c.closePath(); c.fill();
    c.fillStyle = "#c62828"; c.fillRect(296, 70, 16, 6); c.fillStyle = "#9aa"; c.beginPath(); c.moveTo(296, 140); c.lineTo(286, 156); c.lineTo(296, 150); c.fill(); c.beginPath(); c.moveTo(312, 140); c.lineTo(322, 156); c.lineTo(312, 150); c.fill();
    bulbs(c, [[30, 52], [165, 52], [300, 52]], 0, 3);
    for (const x of [30, 110, 190, 270]) { c.fillStyle = "#7a5530"; c.fillRect(x, 168, 12, 62); }
    c.fillStyle = lg(c, 0, 158, 0, 176, ["#c9955c", "#9a6a3c"]); c.fillRect(10, 158, 310, 16);
    t.refresh(); }
  // flotilla boats: dark until you toss them their lights
  for (const on of [0, 1]) {
    const { t, c } = cv(scene, "fleet" + on, 220, 200);
    c.fillStyle = on ? "#e9e2d0" : "#3d4a5c"; c.fillRect(106, 6, 5, 140);
    c.fillStyle = lg(c, 0, 140, 0, 196, on ? ["#f4f1ea", "#c9cdd3"] : ["#4a5568", "#2d3748"]);
    c.beginPath(); c.moveTo(10, 146); c.lineTo(212, 146); c.quadraticCurveTo(196, 196, 160, 196); c.lineTo(50, 196); c.quadraticCurveTo(20, 186, 10, 146); c.fill();
    c.fillStyle = on ? "#2b6cb0" : "#2d3748"; rr(c, 60, 112, 90, 34, 6); c.fill();
    if (on) {
      for (let i = 0; i < 18; i++) { const s = (i + 0.5) / 18; circ(c, 108 - s * 96, 8 + s * 136, 3.2, LIGHTS[i % 5]); circ(c, 108 + s * 96, 8 + s * 136, 3.2, LIGHTS[(i + 2) % 5]); }
      bulbs(c, [[12, 146], [70, 146], [140, 146], [210, 146]], 0, 3.4);
      c.fillStyle = "#ffd23f"; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, r2 = i % 2 ? 6 : 13; c.lineTo(108 + Math.cos(a) * r2, 6 + Math.sin(a) * r2); } c.fill();
      c.fillStyle = "#ffe08a"; for (const x of [70, 100, 128]) c.fillRect(x, 120, 16, 14);
    } else {
      c.strokeStyle = "#5a6577"; c.lineWidth = 1; c.beginPath(); c.moveTo(108, 8); c.lineTo(12, 144); c.moveTo(108, 8); c.lineTo(204, 144); c.stroke();
    }
    t.refresh();
  }
  // Soundside Park Christmas tree
  for (const on of [0, 1]) {
    const { t, c } = cv(scene, "bigtree" + on, 240, 380);
    c.fillStyle = "#6a4626"; c.fillRect(108, 330, 24, 50);
    for (let k = 0; k < 5; k++) {
      const y0 = 40 + k * 60, w = 40 + k * 22;
      c.fillStyle = lg(c, 0, y0, 0, y0 + 90, ["#2f8a4e", "#1d6b3a"]);
      c.beginPath(); c.moveTo(120, y0); c.lineTo(120 + w, y0 + 96); c.quadraticCurveTo(120, y0 + 84, 120 - w, y0 + 96); c.closePath(); c.fill();
    }
    if (on) {
      const r = rnd(3);
      for (let i = 0; i < 70; i++) { const y = 70 + r() * 250, w = 30 + (y - 40) * 0.42; const x = 120 + (r() * 2 - 1) * w * 0.85; const col = LIGHTS[i % 5];
        c.fillStyle = rg(c, x, y, 0, 10, [[0, col + "cc"], [1, col + "00"]]); c.fillRect(x - 10, y - 10, 20, 20); circ(c, x, y, 3.2, col); }
    }
    c.fillStyle = on ? "#ffd23f" : "#8a8a6a"; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, r2 = i % 2 ? 11 : 26; c.lineTo(120 + Math.cos(a) * r2, 30 + Math.sin(a) * r2); } c.fill();
    if (on) { c.fillStyle = rg(c, 120, 30, 0, 60, [[0, "#fff4b0aa"], [1, "#fff4b000"]]); c.fillRect(60, -30, 120, 120); }
    t.refresh();
  }
}

// ------------------------------------------------------------------ scenery layers
function drawSky(scene, key, th) {
  const { t, c } = cv(scene, "sky_" + key, 1280, 720);
  c.fillStyle = lg(c, 0, 0, 0, 560, th.sky); c.fillRect(0, 0, 1280, 720);
  const r = rnd(key.length * 31);
  if (th.sun === "night") {
    for (let i = 0; i < 180; i++) { const x = r() * 1280, y = r() * 420, s = r() * 1.6 + 0.4; circ(c, x, y, s, `rgba(255,255,255,${0.4 + r() * 0.6})`); }
    c.fillStyle = rg(c, 1020, 120, 0, 140, [[0, "#fffbe6aa"], [1, "#fffbe600"]]); c.fillRect(880, -20, 280, 280);
    circ(c, 1020, 120, 44, rg(c, 1008, 108, 4, 48, ["#fffdf0", "#fff1c4", "#f3dfa0"]));
    for (const [x, y, r2] of [[1006, 104, 8], [1034, 130, 6], [1026, 100, 4], [1010, 138, 5]]) circ(c, x, y, r2, "rgba(214,190,130,0.45)");
  } else {
    const sx = th.sun === "sunset" ? 980 : 1040, sy = th.sun === "sunset" ? 470 : 130;
    c.fillStyle = rg(c, sx, sy, 0, 260, [[0, "#fff6d8ee"], [0.25, "#ffe7a860"], [1, "#ffe7a800"]]); c.fillRect(sx - 280, sy - 280, 560, 560);
    circ(c, sx, sy, th.sun === "sunset" ? 70 : 46, th.sun === "sunset" ? "#ffe29a" : "#fff9e0");
    for (let i = 0; i < 7; i++) {
      const x = r() * 1280, y = 60 + r() * 260, s = 0.6 + r() * 0.9;
      c.fillStyle = th.sun === "sunset" ? "rgba(255,236,214,0.75)" : "rgba(255,255,255,0.85)";
      for (let k = 0; k < 5; k++) ell(c, x + k * 26 * s, y - Math.sin(k / 4 * Math.PI) * 16 * s, 34 * s, 16 * s, c.fillStyle);
    }
  }
  t.refresh();
}

function drawFar(scene, kind) {
  const W = 1600, H = 300;
  const { t, c } = cv(scene, "far_" + kind, W, H);
  const r = rnd(kind.length * 97);
  const night = kind === "nightsound";
  const base = night ? "#1a2a4a" : kind === "beach" || kind === "towers" ? "#d9c7a0" : "#5f8a74";
  // distant tree line / dunes
  c.fillStyle = night ? "#15223d" : kind === "beach" || kind === "towers" ? "#e8d8b4" : "#4f7a64";
  c.beginPath(); c.moveTo(0, H);
  for (let x = 0; x <= W; x += 20) c.lineTo(x, 230 - Math.sin(x * 0.01) * 10 - r() * 14);
  c.lineTo(W, H); c.closePath(); c.fill();
  if (kind === "bridge") {
    c.strokeStyle = "#d9d4cc"; c.lineWidth = 16; c.beginPath(); c.moveTo(0, 210); c.quadraticCurveTo(W / 2, 40, W, 210); c.stroke();
    c.strokeStyle = "#b8b2a8"; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 220); c.quadraticCurveTo(W / 2, 50, W, 220); c.stroke();
    for (let x = 80; x < W; x += 120) { const y = 210 - Math.sin(x / W * Math.PI) * 170 * 0.98; c.fillStyle = "#c9c3b8"; c.fillRect(x - 9, y, 18, 300 - y); }
  }
  // buildings
  const n = kind === "wild" ? 0 : 14;
  for (let i = 0; i < n; i++) {
    const x = 40 + i * 112 + r() * 40, w = 60 + r() * 40, h = 46 + r() * 40, y = 232 - h;
    const col = night ? "#22345a" : ["#a7d3c7", "#f2b2a6", "#b6d4ef", "#f5df9c", "#e9e4dc"][i % 5];
    c.fillStyle = col; c.fillRect(x, y, w, h);
    c.fillStyle = night ? "#2b3f6a" : "#7a8490"; c.beginPath(); c.moveTo(x - 6, y); c.lineTo(x + w / 2, y - 22); c.lineTo(x + w + 6, y); c.fill();
    c.fillStyle = night ? "#ffd98a" : "rgba(255,255,255,0.7)"; for (let k = 0; k < 2; k++) c.fillRect(x + 10 + k * (w - 30), y + 12, 12, 12);
    if (night) bulbs(c, [[x - 6, y + 2], [x + w / 2, y - 18], [x + w + 6, y + 2]], i, 2);
    c.fillStyle = night ? "#1a2848" : "#8f8574"; for (const px of [x + 4, x + w - 8]) c.fillRect(px, y + h, 4, 12);
  }
  if (kind === "sound" || kind === "nightsound" || kind === "hospital") {
    // the Surf City water tower
    const x = 760;
    c.fillStyle = night ? "#2b3f6a" : "#d8dde2"; for (const dx of [-26, 26]) { c.fillRect(x + dx - 3, 120, 6, 110); }
    c.fillStyle = night ? "#34507e" : "#eef2f5"; ell(c, x, 108, 48, 30, c.fillStyle);
    c.fillStyle = night ? "#ffd98a" : "#1f5a7a"; c.font = "15px Lilita"; c.textAlign = "center"; c.fillText("SURF CITY", x, 114);
  }
  if (kind === "towers") {
    for (const x of [300, 1050]) { c.fillStyle = "#cfc8b8"; c.fillRect(x, 120, 50, 112); c.fillStyle = "#a59e8f"; c.fillRect(x - 4, 114, 58, 8); c.fillStyle = "#4a5560"; c.fillRect(x + 14, 140, 20, 18); c.fillRect(x + 14, 180, 20, 18); }
  }
  if (kind === "beach" || kind === "towers") {
    // sea oats on the dune tops
    c.strokeStyle = "#a8915a"; c.lineWidth = 2; for (let i = 0; i < 120; i++) { const x = r() * W; c.beginPath(); c.moveTo(x, 236); c.quadraticCurveTo(x + 4, 220, x + 2 + r() * 6, 206 + r() * 10); c.stroke(); }
  }
  t.refresh();
}

function drawMid(scene, kind, night) {
  const W = 1600, H = 120;
  const key = "mid_" + kind + (night ? "_n" : "");
  const { t, c } = cv(scene, key, W, H);
  const r = rnd(kind.length * 13 + (night ? 5 : 0));
  if (kind === "dunes") {
    c.fillStyle = lg(c, 0, 20, 0, 120, ["#f3e2bb", "#e3cb98"]); c.beginPath(); c.moveTo(0, H);
    for (let x = 0; x <= W; x += 16) c.lineTo(x, 60 - Math.sin(x * 0.006) * 22 - Math.sin(x * 0.021) * 8); c.lineTo(W, H); c.closePath(); c.fill();
    c.strokeStyle = "#9c8a55"; c.lineWidth = 2; for (let i = 0; i < 160; i++) { const x = r() * W, y = 50 - Math.sin(x * 0.006) * 22; c.beginPath(); c.moveTo(x, y + 6); c.quadraticCurveTo(x + 3, y - 10, x + r() * 10 - 2, y - 22 - r() * 10); c.stroke(); }
    // dune fence
    c.strokeStyle = "#8a6a44"; c.lineWidth = 3; for (let x = 20; x < W; x += 34) { c.beginPath(); c.moveTo(x, 84); c.lineTo(x + 3, 62); c.stroke(); }
  } else {
    const g1 = night ? "#26402e" : "#7da35a", g2 = night ? "#1b3022" : "#5d8442";
    c.fillStyle = lg(c, 0, 30, 0, 120, [g1, g2]); c.beginPath(); c.moveTo(0, H);
    for (let x = 0; x <= W; x += 12) c.lineTo(x, 66 - r() * 10 - Math.sin(x * 0.008) * 8); c.lineTo(W, H); c.closePath(); c.fill();
    c.strokeStyle = night ? "#30503a" : "#94b86a"; c.lineWidth = 2; for (let i = 0; i < 300; i++) { const x = r() * W; c.beginPath(); c.moveTo(x, 90); c.lineTo(x + r() * 6 - 3, 54 - r() * 16); c.stroke(); }
    if (!night) for (let i = 0; i < 6; i++) { const x = 100 + r() * (W - 200); // egrets
      ell(c, x, 52, 7, 9, "#ffffff"); c.strokeStyle = "#fff"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x + 2, 44); c.quadraticCurveTo(x + 8, 34, x + 4, 28); c.stroke(); c.strokeStyle = "#e0b400"; c.beginPath(); c.moveTo(x + 4, 28); c.lineTo(x + 12, 30); c.stroke(); }
  }
  t.refresh();
}

function drawWater(scene, key, cols) {
  const { t, c } = cv(scene, "water_" + key, 512, 260);
  c.fillStyle = lg(c, 0, 0, 0, 260, cols); c.fillRect(0, 0, 512, 260);
  const r = rnd(11);
  for (let i = 0; i < 90; i++) {
    const y = 8 + Math.pow(r(), 1.6) * 240, x = r() * 512, w = 14 + r() * 40 * (1 - y / 300);
    c.strokeStyle = `rgba(255,255,255,${0.08 + (1 - y / 260) * 0.28})`; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w / 2, y - 3, x + w, y); c.stroke();
    if (x + w > 512) { c.beginPath(); c.moveTo(x - 512, y); c.quadraticCurveTo(x - 512 + w / 2, y - 3, x - 512 + w, y); c.stroke(); }
  }
  t.refresh();
  const s = cv(scene, "wave_" + key, 256, 40);
  s.c.fillStyle = cols[0];
  s.c.beginPath(); s.c.moveTo(0, 40); for (let x = 0; x <= 256; x += 4) s.c.lineTo(x, 14 + Math.sin(x / 256 * TAU * 2) * 6); s.c.lineTo(256, 40); s.c.closePath(); s.c.fill();
  s.c.strokeStyle = "rgba(255,255,255,0.55)"; s.c.lineWidth = 3; s.c.beginPath(); for (let x = 0; x <= 256; x += 4) s.c.lineTo(x, 14 + Math.sin(x / 256 * TAU * 2) * 6); s.c.stroke();
  s.t.refresh();
}

// ------------------------------------------------------------------ UI pieces
function drawUI(scene) {
  { const { t, c } = cv(scene, "star", 64, 64);
    c.fillStyle = rg(c, 32, 30, 2, 30, ["#fff6b0", "#ffd23f", "#e8a500"]); c.beginPath();
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, r2 = i % 2 ? 13 : 30; c.lineTo(32 + Math.cos(a) * r2, 34 + Math.sin(a) * r2); } c.closePath(); c.fill();
    c.strokeStyle = "#b37b00"; c.lineWidth = 2.5; c.stroke(); t.refresh(); }
  { const { t, c } = cv(scene, "star_off", 64, 64);
    c.fillStyle = "rgba(255,255,255,0.18)"; c.beginPath();
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, r2 = i % 2 ? 13 : 30; c.lineTo(32 + Math.cos(a) * r2, 34 + Math.sin(a) * r2); } c.closePath(); c.fill();
    c.strokeStyle = "rgba(255,255,255,0.45)"; c.lineWidth = 2.5; c.stroke(); t.refresh(); }
  { const { t, c } = cv(scene, "ring", 100, 90);
    // drop marker: a gold ring on the deck line with a bobbing arrow above it
    c.strokeStyle = "rgba(0,0,0,0.35)"; c.lineWidth = 9; c.beginPath(); c.ellipse(50, 72, 40, 12, 0, 0, TAU); c.stroke();
    c.strokeStyle = "#ffd23f"; c.lineWidth = 5; c.beginPath(); c.ellipse(50, 72, 40, 12, 0, 0, TAU); c.stroke();
    c.fillStyle = "#ffd23f"; c.strokeStyle = "rgba(0,0,0,0.4)"; c.lineWidth = 3;
    c.beginPath(); c.moveTo(38, 8); c.lineTo(62, 8); c.lineTo(62, 30); c.lineTo(74, 30); c.lineTo(50, 52); c.lineTo(26, 30); c.lineTo(38, 30); c.closePath(); c.stroke(); c.fill();
    t.refresh(); }
  { const { t, c } = cv(scene, "snow", 8, 8); circ(c, 4, 4, 3, "rgba(255,255,255,0.9)"); t.refresh(); }
  { const { t, c } = cv(scene, "spark", 16, 16); c.fillStyle = rg(c, 8, 8, 0, 8, ["#ffffff", "#fff3a0aa", "#fff3a000"]); c.fillRect(0, 0, 16, 16); t.refresh(); }
  { const { t, c } = cv(scene, "drop", 10, 10); circ(c, 5, 5, 4, "rgba(220,245,255,0.95)"); t.refresh(); }
  // advent door (two leaves are drawn per-door in the calendar; this is the panel)
  for (const [k, a, b] of [["door_r", "#c62f3a", "#93202a"], ["door_g", "#2f7d4f", "#1f5a38"], ["door_b", "#2b5d8a", "#1c4266"], ["door_lock", "#5b6470", "#424a55"]]) {
    const { t, c } = cv(scene, k, 150, 150);
    c.fillStyle = lg(c, 0, 0, 0, 150, [a, b]); rr(c, 4, 4, 142, 142, 16); c.fill();
    c.strokeStyle = "rgba(255,255,255,0.35)"; c.lineWidth = 3; rr(c, 12, 12, 126, 126, 11); c.stroke();
    c.fillStyle = "#f2c230"; c.fillRect(71, 4, 8, 142); c.fillRect(4, 71, 142, 8);
    t.refresh();
  }
  // Marina: the real one (frame from her ElevenLabs avatar clip) when it loaded, else the drawn stand-in
  if (scene.textures.exists("marina_real")) {
    const { t, c } = cv(scene, "marina", 240, 240);
    c.drawImage(scene.textures.get("marina_real").getSourceImage(), 0, 0, 240, 240);
    t.refresh();
  } else { const { t, c } = cv(scene, "marina", 240, 240);
    circ(c, 120, 120, 116, lg(c, 0, 0, 0, 240, ["#4fc3c9", "#1f7f99"]));
    c.save(); c.beginPath(); c.arc(120, 120, 114, 0, TAU); c.clip();
    // bubbles
    for (const [x, y, r2] of [[40, 70, 8], [56, 40, 5], [196, 60, 7], [206, 96, 4]]) circ(c, x, y, r2, null, "rgba(255,255,255,0.6)", 2);
    // tail
    c.fillStyle = lg(c, 100, 160, 160, 240, ["#3fd1a8", "#1b9e8a"]); c.beginPath(); c.moveTo(80, 190); c.quadraticCurveTo(120, 170, 170, 196); c.lineTo(170, 260); c.lineTo(80, 260); c.closePath(); c.fill();
    // hair back
    c.fillStyle = "#b5432e"; c.beginPath(); c.moveTo(70, 90); c.quadraticCurveTo(60, 180, 84, 200); c.lineTo(160, 200); c.quadraticCurveTo(184, 170, 170, 90); c.closePath(); c.fill();
    // body/face
    c.fillStyle = "#f2c4a2"; rr(c, 100, 150, 40, 40, 14); c.fill();
    ell(c, 120, 112, 42, 46, "#f6cfae");
    c.fillStyle = "#e88aa0"; ell(c, 96, 126, 9, 6, "rgba(232,120,140,0.45)"); ell(c, 144, 126, 9, 6, "rgba(232,120,140,0.45)");
    for (const x of [104, 136]) { ell(c, x, 110, 9, 11, "#ffffff"); circ(c, x + 1, 112, 6.5, "#2c8a8a"); circ(c, x + 1, 112, 3.3, "#123"); circ(c, x + 3, 109, 2, "#fff"); }
    c.strokeStyle = "#a3442f"; c.lineWidth = 3; c.beginPath(); c.moveTo(94, 96); c.quadraticCurveTo(104, 90, 113, 95); c.moveTo(127, 95); c.quadraticCurveTo(136, 90, 146, 96); c.stroke();
    c.strokeStyle = "#c2485a"; c.lineWidth = 3.5; c.beginPath(); c.arc(120, 128, 12, 0.25, Math.PI - 0.25); c.stroke();
    // shell top
    for (const x of [106, 134]) { c.fillStyle = "#c79bf2"; c.beginPath(); c.arc(x, 190, 13, Math.PI, 0); c.fill(); }
    // hair front waves
    c.fillStyle = "#c8523a"; c.beginPath(); c.moveTo(74, 100); c.quadraticCurveTo(84, 56, 120, 60); c.quadraticCurveTo(160, 56, 168, 104); c.quadraticCurveTo(150, 76, 128, 80); c.quadraticCurveTo(102, 74, 74, 100); c.fill();
    c.beginPath(); c.moveTo(78, 96); c.quadraticCurveTo(66, 150, 86, 190); c.quadraticCurveTo(70, 150, 90, 104); c.fill();
    c.beginPath(); c.moveTo(162, 96); c.quadraticCurveTo(178, 150, 156, 190); c.quadraticCurveTo(172, 150, 152, 104); c.fill();
    // starfish clip
    c.fillStyle = "#ffb347"; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, r2 = i % 2 ? 4 : 10; c.lineTo(156 + Math.cos(a) * r2, 84 + Math.sin(a) * r2); } c.fill();
    // santa hat
    c.fillStyle = "#d42d3a"; c.beginPath(); c.moveTo(80, 70); c.quadraticCurveTo(110, 10, 160, 22); c.quadraticCurveTo(190, 30, 196, 62); c.lineTo(160, 66); c.closePath(); c.fill();
    circ(c, 196, 64, 11, "#ffffff"); c.fillStyle = "#ffffff"; rr(c, 74, 62, 98, 18, 9); c.fill();
    c.restore();
    circ(c, 120, 120, 114, null, "#ffe9b8", 6);
    t.refresh(); }
}

export function makeArt(scene, THEMES) {
  drawBoat(scene);
  drawPresents(scene);
  drawHazards(scene);
  drawTargets(scene);
  drawUI(scene);
  const fars = new Set(), mids = new Set();
  for (const [k, th] of Object.entries(THEMES)) {
    drawSky(scene, k, th);
    drawWater(scene, k, th.water);
    fars.add(th.far); mids.add(th.mid + (th.sun === "night" ? "_n" : ""));
  }
  for (const f of fars) drawFar(scene, f);
  for (const m of mids) drawMid(scene, m.replace("_n", ""), m.endsWith("_n"));
}
