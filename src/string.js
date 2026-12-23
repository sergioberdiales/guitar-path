// Karplus–Strong string, seeded with a pluck and a short pick transient.
// A fractional delay compensates for the 1/2 sample used by the damping filter.
export function pluck(midi, rate) {
  const frequency = 440 * 2 ** ((midi - 69) / 12);
  const period = rate / frequency;
  const delay = Math.floor(period - 0.5);
  const blend = period - 0.5 - delay;
  const out = new Float32Array(Math.round(rate * 2.6));
  const loss = Math.exp(-2.2 / frequency);
  const pick = 0.17 + 0.02 * (midi % 4);
  let seed = midi * 173,
    peak = 0.001,
    noise = 0,
    previous = 0;
  for (let i = 0; i < delay + 2; i++) {
    seed = (seed * 16807) % 2147483647;
    noise = noise * 0.69 + (seed / 2147483647 - 0.5) * 0.31;
    const phase = i / period;
    const displacement = phase < pick ? phase / pick : (1 - phase) / (1 - pick);
    out[i] = 2 * displacement - 1 + noise * 0.58;
  }
  // Remove any DC component before feeding the string back on itself.
  const mean = out.subarray(0, delay).reduce((a, b) => a + b, 0) / delay;
  for (let i = 0; i < delay + 2; i++) out[i] -= mean;
  previous = out[1] * (1 - blend) + out[0] * blend;
  for (let i = delay + 2; i < out.length; i++) {
    const j = i - delay;
    const current = out[j] * (1 - blend) + out[j - 1] * blend;
    out[i] = (current + previous) * 0.5 * loss;
    previous = current;
  }
  for (let i = 0; i < out.length; i++) {
    out[i] *= Math.min(1, i / (0.002 * rate), (out.length - 1 - i) / (0.08 * rate));
    peak = Math.max(peak, Math.abs(out[i]));
  }
  for (let i = 0; i < out.length; i++) out[i] /= peak;
  return out;
}
