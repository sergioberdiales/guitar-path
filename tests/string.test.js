import assert from 'node:assert/strict';
import test from 'node:test';
import { pluck } from '../src/string.js';

// Estimate the period with normalized autocorrelation. Counting zero crossings
// would mistake the stronger overtones of some bass strings for the fundamental.
function pitch(samples, rate, hz) {
  const near = Math.round(rate / hz);
  const scores = [];
  const end = Math.floor(0.45 * rate);
  const start = Math.floor(0.08 * rate);
  for (let lag = near - 3; lag <= near + 3; lag++) {
    let dot = 0,
      rms = 0;
    for (let i = start; i < end; i++) {
      dot += samples[i] * samples[i + lag];
      rms += samples[i + lag] ** 2;
    }
    scores[lag] = dot / Math.sqrt(rms);
  }
  const best = scores.indexOf(Math.max(...scores.slice(near - 3)));
  const correction =
    (0.5 * (scores[best - 1] - scores[best + 1])) / (scores[best - 1] - 2 * scores[best] + scores[best + 1]);
  return rate / (best + correction);
}

for (const rate of [44100, 48000]) {
  test(`la cuerda sintetizada mantiene la afinación y decae a ${rate} Hz`, () => {
    for (const midi of [40, 43, 48, 55, 59, 64, 65, 66, 68]) {
      const samples = pluck(midi, rate);
      const hz = 440 * 2 ** ((midi - 69) / 12);
      const cents = 1200 * Math.log2(pitch(samples, rate, hz) / hz);
      assert.ok(Math.abs(cents) < 1, `MIDI ${midi} · ${cents} cents`);
      assert.ok(samples.every((x) => Number.isFinite(x) && Math.abs(x) <= 1));
      const energy = (second) =>
        samples.subarray(second * rate, second * rate + rate / 4).reduce((sum, x) => sum + x * x, 0);
      assert.ok(energy(0) > energy(1) * 10);
      assert.ok(samples.at(-1) === 0);
    }
  });
}
