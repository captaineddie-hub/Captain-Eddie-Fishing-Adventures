import { Boot, Title, Calendar, Tree, Board } from "./scenes.js";
import { Level } from "./level.js";

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  width: 1280, height: 720,
  backgroundColor: "#0b2a3a",
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  render: { antialias: true, roundPixels: false },
  input: { activePointers: 3 },
  scene: [Boot, Title, Calendar, Level, Tree, Board],
});
window.__game = game;
