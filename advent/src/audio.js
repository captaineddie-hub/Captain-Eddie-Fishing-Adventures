// Tiny Web Audio synth: an island steel-drum "Deck the Halls" (public domain) plus all the sound effects.
let ac = null, master = null, musicGain = null, sfxGain = null, noiseBuf = null;
let musicOn = true, sfxOn = true, playing = false, nextT = 0, step = 0, timer = null;

const N = (n) => 440 * Math.pow(2, (n - 69) / 12);
const NOTE = { R: -1, B3: 59, C4: 60, D4: 62, E4: 64, F4: 65, "F#4": 66, G4: 67, A4: 69, B4: 71, C5: 72, D5: 74 };
const A = [["G4", 1.5], ["F4", .5], ["E4", 1], ["D4", 1], ["C4", 1], ["D4", 1], ["E4", 1], ["C4", 1], ["D4", .5], ["E4", .5], ["F4", .5], ["D4", .5], ["E4", 1.5], ["D4", .5], ["C4", 1], ["B3", 1], ["C4", 2], ["R", 2]];
const B = [["D4", 1.5], ["E4", .5], ["F4", 1], ["D4", 1], ["E4", 1.5], ["F4", .5], ["G4", 1], ["D4", 1], ["E4", .5], ["F#4", .5], ["G4", 1], ["A4", .5], ["B4", .5], ["C5", 1], ["B4", 1], ["A4", 1], ["G4", 2], ["R", 2]];
const SONG = [...A, ...A, ...B, ...A];
const BASS = { A: [48, 43, 48, 43, 41, 43, 48, 48], B: [50, 43, 48, 43, 50, 45, 43, 43] };
const BPM = 128, BEAT = 60 / BPM;

export function initAudio() {
  if (ac) { if (ac.state === "suspended") ac.resume(); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  master = ac.createGain(); master.gain.value = 0.8; master.connect(ac.destination);
  musicGain = ac.createGain(); musicGain.gain.value = 0.32; musicGain.connect(master);
  sfxGain = ac.createGain(); sfxGain.gain.value = 0.7; sfxGain.connect(master);
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  try { musicOn = localStorage.getItem("tiki_music") !== "0"; sfxOn = localStorage.getItem("tiki_sfx") !== "0"; } catch (e) {}
}

function pan(t, f, dur, vol, out) {
  // steel pan: bright attack, a ringing octave and a soft fifth, quick decay
  for (const [m, v, d] of [[1, 1, 1], [2, 0.45, 0.6], [3, 0.18, 0.35], [4.2, 0.08, 0.2]]) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = "sine"; o.frequency.value = f * m;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0005, t + Math.max(0.25, dur * 1.6) * d);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur * 2 + 0.1);
  }
}
function pluck(t, f, dur, vol, out) {
  const o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter();
  o.type = "triangle"; o.frequency.value = f; lp.type = "lowpass"; lp.frequency.value = 600;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(lp); lp.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
}
function noise(t, dur, vol, out, freq = 6000, type = "highpass", q = 0.8) {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}

// melody notes laid out on a beat grid once
const EVENTS = (() => {
  const ev = []; let b = 0;
  SONG.forEach(([n, d], i) => { if (n !== "R") ev.push({ b, n: NOTE[n], d }); b += d; });
  return { ev, len: b };
})();

function schedule() {
  if (!ac || !playing) return;
  while (nextT < ac.currentTime + 0.25) {
    const beat = step / 2;            // half-beat grid
    const loopB = beat % EVENTS.len;
    for (const e of EVENTS.ev) if (Math.abs(e.b - loopB) < 1e-6) pan(nextT, N(e.n + 12), e.d * BEAT, 0.22, musicGain);
    // bass on every beat (the section decides the roots)
    if (step % 2 === 0) {
      const bar = Math.floor(loopB / 4) % 16;
      const sec = bar >= 8 && bar < 12 ? "B" : "A";
      const root = BASS[sec][Math.floor(loopB / 2) % 8];
      pluck(nextT, N(root - 12), BEAT * 0.9, 0.35, musicGain);
      if (step % 4 === 2) pan(nextT, N(root + 16), BEAT * 0.4, 0.05, musicGain); // offbeat chord tick
    }
    noise(nextT, 0.04, step % 2 ? 0.05 : 0.09, musicGain, 7000); // shaker
    if (step % 8 === 4) noise(nextT, 0.12, 0.12, musicGain, 1800, "bandpass", 3); // jingle
    nextT += BEAT / 2; step++;
  }
}

export function startMusic() {
  if (!ac || playing || !musicOn) return;
  playing = true; nextT = ac.currentTime + 0.1; step = 0;
  timer = setInterval(schedule, 60); schedule();
}
export function stopMusic() { playing = false; if (timer) clearInterval(timer); timer = null; }
export function setMusic(on) { musicOn = on; try { localStorage.setItem("tiki_music", on ? "1" : "0"); } catch (e) {} if (on) startMusic(); else stopMusic(); }
export function setSfx(on) { sfxOn = on; try { localStorage.setItem("tiki_sfx", on ? "1" : "0"); } catch (e) {} }
export function musicIsOn() { return musicOn; }
export function sfxIsOn() { return sfxOn; }

function tone(t, f0, f1, dur, vol, type = "sine") {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + dur + 0.02);
}

export function sfx(name) {
  if (!ac || !sfxOn) return;
  const t = ac.currentTime;
  switch (name) {
    case "hop": tone(t, 300, 620, 0.16, 0.25, "triangle"); noise(t, 0.12, 0.08, sfxGain, 2000); break;
    case "throw": noise(t, 0.18, 0.18, sfxGain, 1400, "bandpass", 1.2); tone(t, 500, 900, 0.1, 0.08); break;
    case "deliver": pan(t, N(84), 0.3, 0.35, sfxGain); pan(t + 0.08, N(91), 0.4, 0.3, sfxGain); noise(t, 0.25, 0.1, sfxGain, 5000); break;
    case "perfect": [84, 88, 91, 96].forEach((n, i) => pan(t + i * 0.06, N(n), 0.35, 0.3, sfxGain)); noise(t, 0.4, 0.12, sfxGain, 6000); break;
    case "coin": pan(t, N(96), 0.12, 0.18, sfxGain); break;
    case "hit": tone(t, 180, 50, 0.3, 0.5, "square"); noise(t, 0.3, 0.3, sfxGain, 400, "lowpass"); break;
    case "splash": noise(t, 0.4, 0.25, sfxGain, 900, "lowpass"); break;
    case "pickup": [79, 84, 88].forEach((n, i) => pan(t + i * 0.05, N(n), 0.2, 0.25, sfxGain)); break;
    case "orn": [84, 91, 96, 100, 103].forEach((n, i) => pan(t + i * 0.07, N(n), 0.5, 0.3, sfxGain)); break;
    case "boost": tone(t, 200, 900, 0.5, 0.15, "sawtooth"); noise(t, 0.5, 0.15, sfxGain, 3000); break;
    case "star": pan(t, N(88), 0.6, 0.4, sfxGain); pan(t + 0.05, N(95), 0.6, 0.25, sfxGain); break;
    case "click": noise(t, 0.08, 0.15, sfxGain, 2500, "bandpass", 4); pan(t, N(91), 0.1, 0.12, sfxGain); break;
    case "door": [72, 76, 79, 84].forEach((n, i) => pan(t + i * 0.05, N(n), 0.3, 0.22, sfxGain)); noise(t, 0.5, 0.12, sfxGain, 1800, "bandpass", 3); break;
    case "tick": tone(t, 1200, 1100, 0.05, 0.12, "square"); break;
    case "dolphin": tone(t, 900, 2400, 0.12, 0.12); tone(t + 0.13, 1400, 2800, 0.1, 0.1); break;
    case "fail": tone(t, 400, 150, 0.6, 0.25, "triangle"); break;
  }
}

// Marina's recorded lines (ElevenLabs), played over the music
const VOICE = {};
export function voice(name) {
  if (!sfxOn) return;
  try {
    for (const k in VOICE) VOICE[k].pause();
    const a = VOICE[name] || (VOICE[name] = new Audio("audio/" + name + ".mp3"));
    a.currentTime = 0; a.volume = 1; a.play().catch(() => {});
  } catch (e) {}
}
