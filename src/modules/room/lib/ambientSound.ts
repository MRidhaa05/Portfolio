/**
 * The room's ambient sound, synthesised with Web Audio (no sound files): a soft room
 * tone, the PC's fan hum (louder close to it) and crickets at night. Browsers only
 * allow sound after the visitor clicks or presses a key, so it starts then.
 */
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let pcGain: GainNode | null = null;
let night = 0;
let cricketTimer: number | null = null;

function noiseBuffer(context: AudioContext, seconds: number, brown: boolean) {
  const buffer = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    if (brown) {
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    } else data[i] = white;
  }
  return buffer;
}

function loop(context: AudioContext, buffer: AudioBuffer) {
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.start();
  return source;
}

function chirp() {
  if (!ctx || !master || night < 0.3) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.frequency.value = 4100 + Math.random() * 500;
  env.gain.value = 0;
  // Three quick pulses, like a cricket.
  for (let p = 0; p < 3; p++) {
    const t = now + p * 0.06;
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(0.012 * night, t + 0.012);
    env.gain.linearRampToValueAtTime(0, t + 0.04);
  }
  osc.connect(env).connect(master);
  osc.start(now);
  osc.stop(now + 0.25);
}

function build() {
  const context = new AudioContext();
  const out = context.createGain();
  out.gain.value = 0;
  out.connect(context.destination);

  // Room tone: deep, quiet brown noise.
  const tone = context.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 350;
  const toneGain = context.createGain();
  toneGain.gain.value = 0.06;
  loop(context, noiseBuffer(context, 4, true)).connect(tone).connect(toneGain).connect(out);

  // PC: a low hum plus soft fan "air".
  const pc = context.createGain();
  pc.gain.value = 0;
  const hum = context.createOscillator();
  hum.frequency.value = 100;
  const humGain = context.createGain();
  humGain.gain.value = 0.25;
  hum.connect(humGain).connect(pc);
  hum.start();
  const air = context.createBiquadFilter();
  air.type = "bandpass";
  air.frequency.value = 900;
  air.Q.value = 0.6;
  loop(context, noiseBuffer(context, 3, false)).connect(air).connect(pc);
  pc.connect(out);

  ctx = context;
  master = out;
  pcGain = pc;
}

export const ambientSound = {
  /** Starts (or resumes) the sound and fades it in. Call from a click or key press. */
  start() {
    try {
      if (!ctx) build();
      if (!ctx || !master) return;
      void ctx.resume();
      master.gain.setTargetAtTime(0.5, ctx.currentTime, 0.8);
      if (cricketTimer === null) {
        const next = () => {
          chirp();
          cricketTimer = window.setTimeout(next, 500 + Math.random() * 1400);
        };
        next();
      }
    } catch {
      // No Web Audio (old browser): the room just stays quiet.
    }
  },
  /** Fades the sound out and pauses it. */
  stop() {
    if (cricketTimer !== null) window.clearTimeout(cricketTimer);
    cricketTimer = null;
    if (!ctx || !master) return;
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
    const context = ctx;
    window.setTimeout(() => {
      if (master && master.gain.value < 0.01) void context.suspend();
    }, 1500);
  },
  /** Per-frame mix: how close the camera is to the PC (0–1) and how dark it is (0 day – 1 night). */
  mix(pcNear: number, darkness: number) {
    night = darkness;
    if (ctx && pcGain) pcGain.gain.setTargetAtTime(0.09 * pcNear, ctx.currentTime, 0.2);
  },
};
