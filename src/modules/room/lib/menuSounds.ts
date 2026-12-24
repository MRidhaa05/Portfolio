/**
 * Small synthesised chimes for the system menu (Web Audio, no sound files).
 * The audio context starts on the first menu interaction, which is always a
 * user gesture, so browsers allow it.
 */
export type MenuSound = "open" | "close" | "select" | "hover" | "confirm" | "back" | "equip" | "quest" | "levelup";

let context: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    context ??= new AudioContext();
    if (context.state === "suspended") void context.resume();
    return context;
  } catch {
    return null;
  }
}

function tone(ctx: AudioContext, frequency: number, at: number, duration: number, volume: number, type: OscillatorType = "sine") {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, at);
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + duration + 0.02);
}

export function playMenuSound(sound: MenuSound) {
  const ctx = audio();
  if (!ctx) return;
  const t = ctx.currentTime + 0.005;
  switch (sound) {
    case "open":
      tone(ctx, 987.8, t, 0.22, 0.12);
      tone(ctx, 1318.5, t + 0.07, 0.3, 0.11);
      tone(ctx, 2637, t + 0.07, 0.25, 0.025, "triangle");
      break;
    case "close":
      tone(ctx, 1318.5, t, 0.16, 0.09);
      tone(ctx, 880, t + 0.06, 0.22, 0.08);
      break;
    case "select":
      tone(ctx, 1760, t, 0.09, 0.08);
      tone(ctx, 3520, t, 0.06, 0.015, "triangle");
      break;
    case "hover":
      tone(ctx, 2349, t, 0.035, 0.018);
      break;
    case "back":
      tone(ctx, 1174.7, t, 0.08, 0.06);
      break;
    case "equip":
      tone(ctx, 784, t, 0.1, 0.07, "triangle");
      tone(ctx, 1568, t + 0.05, 0.22, 0.07);
      break;
    case "quest":
      tone(ctx, 740, t, 0.5, 0.07);
      tone(ctx, 1108.7, t + 0.1, 0.5, 0.07);
      tone(ctx, 2217.5, t + 0.1, 0.35, 0.02, "triangle");
      break;
    case "levelup":
      [523.3, 659.3, 784, 1046.5, 1318.5].forEach((f, i) => tone(ctx, f, t + i * 0.09, 0.5, 0.08));
      tone(ctx, 2093, t + 0.45, 0.8, 0.03, "triangle");
      break;
    case "confirm":
      tone(ctx, 1046.5, t, 0.14, 0.08);
      tone(ctx, 1318.5, t + 0.06, 0.14, 0.08);
      tone(ctx, 1568, t + 0.12, 0.26, 0.09);
      break;
  }
}
