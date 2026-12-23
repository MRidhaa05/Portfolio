let context: AudioContext | null = null;

/** The knock of a piece set down on the board (made on the spot, no sound file). */
export function knock(heavy = false) {
  try {
    context ??= new AudioContext();
    const { currentTime: now, sampleRate } = context;
    const buffer = context.createBuffer(1, sampleRate * 0.09, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleRate * 0.008));
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = (heavy ? 520 : 820) * (0.94 + Math.random() * 0.12);
    filter.Q.value = 2.2;
    const gain = context.createGain();
    gain.gain.setValueAtTime(heavy ? 0.55 : 0.38, now);
    source.connect(filter).connect(gain).connect(context.destination);
    source.start();
  } catch {
    // No sound then.
  }
}
