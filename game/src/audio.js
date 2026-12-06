// Pippa and the Paper Moon — synthesised WebAudio: soft paper-and-lantern
// sound effects and a quiet night bed. No audio files, no network. The
// context unlocks on the first click; mute is one key (M) or one button.

let ctx = null;
let master = null;
let muted = false;
let bedTimer = null;
let bedStep = 0;

// A slow pentatonic drift for the night bed, scheduled look-ahead style.
const BED_NOTES = [220.0, 261.63, 329.63, 392.0, 329.63, 261.63, 196.0, 246.94];

export function unlockAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startBed();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(gain, t + 0.015);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(env).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function noise(dur, filterFreq, gain = 0.08, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  filter.Q.value = 0.8;
  const env = ctx.createGain();
  env.gain.setValueAtTime(gain, t);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(env).connect(master);
  src.start(t);
}

function startBed() {
  if (bedTimer) return;
  const playStep = () => {
    if (!muted) {
      const note = BED_NOTES[bedStep % BED_NOTES.length];
      tone(note, 2.6, 'triangle', 0.035);
      tone(note * 2, 1.8, 'sine', 0.012);
    }
    bedStep += 1;
    bedTimer = setTimeout(playStep, 2400);
  };
  playStep();
}

export function playSfx(name) {
  if (!ctx || muted) return;
  switch (name) {
    case 'step': noise(0.07, 500, 0.03); break;
    case 'pickup': tone(660, 0.14, 'triangle', 0.1, 880); break;
    case 'pour': noise(0.5, 900, 0.05); break;
    case 'flare': noise(0.35, 2400, 0.09); tone(440, 0.4, 'sine', 0.06, 660, 0.05); break;
    case 'splash': noise(0.45, 700, 0.1); tone(300, 0.3, 'sine', 0.05, 180); break;
    case 'chime': tone(880, 0.5, 'sine', 0.09); tone(1318, 0.6, 'sine', 0.07, null, 0.09); break;
    case 'thud': tone(120, 0.18, 'sine', 0.12, 70); break;
    case 'tick': tone(990, 0.08, 'square', 0.03); break;
    case 'launch':
      noise(1.4, 1200, 0.06);
      tone(392, 1.6, 'triangle', 0.08, 784);
      tone(784, 1.8, 'sine', 0.06, 1175, 0.35);
      break;
    default: break;
  }
}
