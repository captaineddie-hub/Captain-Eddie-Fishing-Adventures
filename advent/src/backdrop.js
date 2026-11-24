import { THEMES } from "./data.js";

// Parallax layers for a theme. water(y) moves the surface with the tide.
export function backdrop(scene, theme, waterY = 560) {
  const th = THEMES[theme];
  const night = th.sun === "night";
  const L = {};
  L.sky = scene.add.image(640, 360, "sky_" + theme).setDepth(-100);
  L.far = scene.add.tileSprite(0, waterY - 300 + 40, 1600, 300, "far_" + th.far).setOrigin(0, 0).setDepth(-90);
  L.far.width = 1280;
  L.mid = scene.add.tileSprite(0, waterY - 120 + 26, 1280, 120, "mid_" + th.mid + (night ? "_n" : "")).setOrigin(0, 0).setDepth(-80);
  L.water = scene.add.tileSprite(0, waterY, 1280, 260, "water_" + theme).setOrigin(0, 0).setDepth(-70);
  L.front = scene.add.tileSprite(0, 690, 1280, 40, "wave_" + theme).setOrigin(0, 0).setDepth(40).setAlpha(0.9);
  L.gulls = [];
  if (!night) for (let i = 0; i < 3; i++) {
    const g = scene.add.image(200 + i * 400, 120 + i * 40, "gull").setDepth(-95).setScale(0.8 + i * 0.2);
    g.vx = -20 - i * 12; g.ph = i; L.gulls.push(g);
  }
  L.th = th;
  L.night = night;
  L.scroll = (dx, dt, t) => {
    L.far.tilePositionX += dx * 0.12;
    L.mid.tilePositionX += dx * 0.4;
    L.water.tilePositionX += dx * 1.0;
    L.front.tilePositionX += dx * 1.2 + dt * 30;
    L.water.tilePositionY = Math.sin(t * 0.8) * 3;
    for (const g of L.gulls) {
      g.x += g.vx * dt - dx * 0.05; g.y += Math.sin(t * 2 + g.ph) * 0.3;
      g.scaleY = (0.8 + g.ph * 0.2) * (0.75 + 0.25 * Math.sin(t * 8 + g.ph));
      if (g.x < -60) g.x = 1340;
    }
  };
  L.setWater = (y) => {
    L.water.y = y; L.mid.y = y - 120 + 26; L.far.y = y - 300 + 40;
  };
  return L;
}
