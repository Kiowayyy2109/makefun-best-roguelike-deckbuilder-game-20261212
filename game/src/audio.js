// Procedural WebAudio: gamelan-tinged synth SFX and a slow ambient loop.
// No audio files, no network. M toggles mute. Starts on first user gesture.
let ctx = null;
let master = null;
let muted = false;
let ambientTimer = null;
let step = 0;

// slendro-ish pentatonic ladder for the ambient plucks
const SCALE = [196, 220, 261.63, 293.66, 392, 440, 523.25, 587.33];

export function initAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch { return; }
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startAmbient();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, dur, type, gain, slideTo) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type || "sine";
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain || 0.15, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, gain, freq) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq || 900;
  const g = ctx.createGain();
  g.gain.value = gain || 0.12;
  src.connect(filter).connect(g).connect(master);
  src.start(t);
}

// metallophone pluck: bright partials with a fast decay, like a saron key
function pluck(freq, gain) {
  tone(freq, 1.1, "sine", gain);
  tone(freq * 2.76, 0.35, "sine", gain * 0.35);
  tone(freq * 5.4, 0.12, "sine", gain * 0.12);
}

function startAmbient() {
  if (ambientTimer) return;
  const pattern = [0, 2, 4, 3, 5, 4, 2, 1, 0, 2, 4, 6, 5, 4, 3, 2];
  ambientTimer = setInterval(() => {
    if (!ctx || muted) return;
    const idx = pattern[step % pattern.length];
    pluck(SCALE[idx], 0.045);
    if (step % 8 === 0) tone(98, 2.4, "sine", 0.07); // low gong breath
    step++;
  }, 620);
}

export const sfx = {
  click: () => pluck(660, 0.08),
  draw: () => noise(0.08, 0.05, 2400),
  playCard: () => { noise(0.12, 0.1, 1600); pluck(523.25, 0.1); },
  hit: () => { noise(0.14, 0.16, 500); tone(140, 0.16, "triangle", 0.18, 70); },
  bigHit: () => { noise(0.25, 0.22, 350); tone(110, 0.3, "triangle", 0.24, 50); },
  block: () => { tone(320, 0.12, "square", 0.05, 240); noise(0.06, 0.06, 3000); },
  hurt: () => tone(220, 0.22, "sawtooth", 0.1, 110),
  poison: () => tone(480, 0.3, "sine", 0.08, 240),
  gold: () => { pluck(880, 0.09); setTimeout(() => pluck(1318, 0.08), 70); },
  heal: () => { pluck(392, 0.09); setTimeout(() => pluck(587.33, 0.09), 110); },
  victory: () => [0, 2, 4, 7].forEach((n, i) => setTimeout(() => pluck(SCALE[n], 0.13), i * 160)),
  defeat: () => [4, 3, 2, 0].forEach((n, i) => setTimeout(() => tone(SCALE[n] / 2, 0.7, "triangle", 0.12), i * 240)),
  turn: () => pluck(440, 0.07),
};
