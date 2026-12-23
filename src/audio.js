import { pluck } from './string.js';
import { accompaniment, position } from './music.js';

let context;
let output;

export function stopSound() {
  if (!output) return;
  const old = output;
  old.gain.setTargetAtTime(0, context.currentTime, 0.008);
  setTimeout(() => old.disconnect(), 95);
  output = null;
}

// Only called on a user gesture. The visual pulse still runs without Web Audio.
function unlock() {
  try {
    context ??= new AudioContext();
    if (context.state !== 'running') context.resume().catch(unavailable);
    if (!output) {
      output = context.createGain();
      output.gain.value = 0.78;
      output.connect(context.destination);
    }
    return context;
  } catch {
    unavailable();
    return null;
  }
}

function unavailable() {
  const notice = document.querySelector('#audio-warning');
  if (notice) notice.textContent = 'Audio no disponible. Puedes continuar con la referencia visual.';
}

function tone(hz, time, volume, length) {
  const oscillator = context.createOscillator(),
    envelope = context.createGain();
  oscillator.frequency.value = hz;
  envelope.gain.setValueAtTime(0.0001, time);
  envelope.gain.exponentialRampToValueAtTime(volume, time + 0.004);
  envelope.gain.exponentialRampToValueAtTime(0.0001, time + length);
  oscillator.connect(envelope);
  envelope.connect(output);
  oscillator.start(time);
  oscillator.stop(time + length + 0.02);
}

// Synthesize each pitch once. Each string then needs just a buffer source and a gain.
const samples = new Map();
function sample(midi) {
  if (!samples.has(midi)) {
    const data = pluck(midi, context.sampleRate);
    const buffer = context.createBuffer(1, data.length, context.sampleRate);
    buffer.copyToChannel(data, 0);
    samples.set(midi, buffer);
  }
  return samples.get(midi);
}

function chord(notes, time, volume, spacing = 0.018) {
  notes.forEach((midi, i) => {
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = sample(midi);
    gain.gain.value = (1.68 - i * 0.07) * volume;
    source.connect(gain);
    gain.connect(output);
    source.start(time + i * spacing);
  });
}

export function listen(notes, spacing) {
  stopSound();
  const ctx = unlock();
  if (ctx) chord(notes, ctx.currentTime + 0.012, 0.088, spacing);
}

// Schedule sounds on the audio clock; use the timer only to refill a short queue.
export function metronome(loop, options, onTick, onStop) {
  const count = loop ? loop.chords.length * 4 * loop.bars * loop.rounds : Infinity;
  let timer = null,
    step = 0,
    counting = false,
    fresh = true;
  function pause() {
    clearInterval(timer);
    timer = null;
    stopSound();
    if (counting) onTick(step);
    counting = false;
    onStop();
  }
  function seek(tick) {
    const wasRunning = timer !== null;
    pause();
    step = tick;
    fresh = !wasRunning;
    onTick(step);
    if (wasRunning) start();
  }
  function start() {
    if (timer !== null) return;
    if (step >= count) {
      step = 0;
      fresh = true;
    }
    const ctx = unlock();
    counting = !!(fresh && options.countIn);
    let next = counting ? -4 : step,
      time;
    const queue = [];
    const started = performance.now();
    let useAudio;
    function schedule() {
      if (useAudio === undefined) {
        if (ctx && ctx.state !== 'running' && performance.now() - started < 350) return;
        useAudio = ctx?.state === 'running';
        if (ctx && !useAudio) unavailable();
      }
      const now = useAudio ? ctx.currentTime : performance.now() / 1000;
      time ??= now + 0.02;
      // Do not play any accumulated beats after a browser suspension.
      if (time < now - 0.2) time = now + 0.02;
      if (next === count && options.repeat && time < now + 0.09) next = 0;
      while (next < count && time < now + 0.09) {
        if (useAudio && options.sound) {
          const beat = next % 4;
          tone(beat === 0 ? 1220 : 835, time, beat === 0 ? 0.077 : 0.047, 0.048);
          if (next >= 0 && loop && (beat === 0 || beat === 2)) {
            const { index, round } = position(loop, next);
            const arrangement = accompaniment(loop, index, round);
            if (beat === 0) chord(arrangement.notes, time, 0.045);
            else if (arrangement.third) chord([arrangement.third], time, 0.078);
          }
        }
        queue.push({ time, tick: next });
        next = next === -1 ? step : next + 1;
        time += 60 / options.tempo;
      }
      while (queue.length && queue[0].time <= now + 0.012) {
        const { tick } = queue.shift();
        if (tick < 0) onTick(step, -tick);
        else {
          counting = false;
          fresh = false;
          step = tick;
          onTick(step);
        }
      }
      if (next === count && now >= time) {
        step = count;
        pause();
        onTick(count);
      }
    }
    timer = setInterval(schedule, 20);
    schedule();
  }
  return {
    start,
    pause,
    seek,
    mute(muted) {
      options.sound = !muted;
      if (output) output.gain.setTargetAtTime(muted ? 0 : 0.78, context.currentTime, 0.007);
    },
    get playing() {
      return timer !== null;
    },
    count,
  };
}
