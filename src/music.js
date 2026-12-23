// Standard tuning. Triads are written from string 3 to string 1 (G, B, e).
const strings = [55, 59, 64];
const shapes = { D: [2, 3, 2], Dm: [2, 3, 1], E: [4, 5, 4], Em: [4, 5, 3], C: [5, 5, 3], G: [4, 3, 3] };
const roots = { D: 2, E: 4, C: 0, G: 7 };
const names = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const intervals = { 0: '1', 3: '♭3', 4: '3', 7: '5' };
const open = {
  D: [50, 57, 62, 66],
  C: [48, 52, 55, 60, 64],
  G: [43, 47, 50, 55, 59, 67],
  Am: [45, 52, 57, 60, 64],
  Em: [40, 47, 52, 55, 59, 64],
};

export function triad(name) {
  return shapes[name].map((fret, i) => {
    const midi = strings[i] + fret;
    const interval = intervals[(midi - roots[name[0]] + 12) % 12];
    return { midi, fret, interval, note: names[midi % 12], third: interval.endsWith('3') };
  });
}

export function position(loop, tick) {
  const bar = Math.floor(tick / 4);
  const index = Math.floor(bar / loop.bars) % loop.chords.length;
  const round = Math.floor(bar / (loop.bars * loop.chords.length));
  return { index, round, bar: bar % loop.bars, beat: tick % 4 };
}

export function accompaniment(loop, index, round) {
  const name = loop.chords[index];
  const mode = loop.voicing;
  const reduced = ['triad', 'thirds', 'memory'].includes(mode) || loop.passes?.[round].triads.includes(index);
  if (!reduced) return { notes: open[name], hint: loop.passes ? 'Abierto' : '' };
  const shape = triad(name),
    target = shape.find((n) => n.third);
  const hint = mode === 'thirds' ? target.note : shape.map((n) => n.fret).join('–');
  return {
    notes: shape.map((n) => n.midi),
    hint: mode === 'memory' ? '' : hint,
    third: mode === 'thirds' ? target.midi : null,
  };
}
