/**
 * The room's ambient sound, synthesised with Web Audio (no sound files): a soft room
 * tone, and the PC's fan hum (louder close to it). Browsers only allow sound after the
 * visitor clicks or presses a key, so it starts then.
 */

/**
 * How loud the PC is right beside it. It used to be 0.09, which faded into the room tone at
 * about 0.0045 (3.9 m away). That quietest level you could still hear is now the loudest.
 */
const PC_LOUDEST = 0.0045;
/** Metres from the PC: full volume up to `near`, fading evenly to silence at `far`. */
const PC_REACH = { near: 0.6, far: 4.1 };

/** The PC's volume from this far away (metres). */
export function pcVolume(distance: number) {
  const fade = (PC_REACH.far - distance) / (PC_REACH.far - PC_REACH.near);
  return PC_LOUDEST * Math.min(1, Math.max(0, fade));
}

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let pcGain: GainNode | null = null;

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
    } catch {
      // No Web Audio (old browser): the room just stays quiet.
    }
  },
  /** Fades the sound out and pauses it. */
  stop() {
    if (!ctx || !master) return;
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
    const context = ctx;
    window.setTimeout(() => {
      if (master && master.gain.value < 0.01) void context.suspend();
    }, 1500);
  },
  /** Per-frame mix: how far the camera is from the PC (metres). */
  mix(pcDistance: number) {
    if (ctx && pcGain) pcGain.gain.setTargetAtTime(pcVolume(pcDistance), ctx.currentTime, 0.2);
  },
};
