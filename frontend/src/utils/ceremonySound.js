// Drum roll and fanfare made with the browser's Web Audio, so no sound files are needed.
let context = null;

function audio() {
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  if (!context) context = new Ctor();
  if (context.state === "suspended") context.resume();
  return context;
}

export function drumRoll(seconds) {
  const ctx = audio();
  if (!ctx) return () => {};
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.05), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;

  const master = ctx.createGain();
  master.connect(ctx.destination);
  for (let t = 0; t < seconds; t += 0.055) {
    const hit = ctx.createBufferSource();
    const gain = ctx.createGain();
    hit.buffer = buffer;
    gain.gain.value = 0.12 + 0.35 * (t / seconds);
    hit.connect(gain).connect(master);
    hit.start(ctx.currentTime + t);
  }
  return () => master.disconnect();
}

export function fanfare(isChampion) {
  const ctx = audio();
  if (!ctx) return () => {};
  const master = ctx.createGain();
  master.gain.value = 0.16;
  master.connect(ctx.destination);
  const notes = isChampion
    ? [[523, 0, 0.18], [523, 0.2, 0.18], [523, 0.4, 0.18], [659, 0.6, 0.5], [587, 1.15, 0.2], [659, 1.4, 0.2], [784, 1.65, 1.4], [523, 1.65, 1.4], [659, 1.65, 1.4]]
    : [[523, 0, 0.18], [659, 0.18, 0.18], [784, 0.36, 0.7]];

  for (const [frequency, start, length] of notes) {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = "sawtooth";
    oscillator.frequency.value = frequency;
    const from = ctx.currentTime + start;
    gain.gain.setValueAtTime(0, from);
    gain.gain.linearRampToValueAtTime(1, from + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, from + length);
    oscillator.connect(gain).connect(master);
    oscillator.start(from);
    oscillator.stop(from + length + 0.05);
  }
  return () => master.disconnect();
}
