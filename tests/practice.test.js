import test from 'node:test';
import assert from 'node:assert/strict';
import { sessions } from './helpers/course.js';
import { continuation, remainingTime, resumePoint } from '../src/course.js';
import { emptyProgress, normalizeProgress, setDayMinutes, toggleReview } from '../src/progress.js';
import { accompaniment, position, triad } from '../src/music.js';

const exercises = sessions.flatMap((s) => s.exercises);
const loopOf = (id) => exercises.find((ex) => ex.id === id).stand.loop;

test('el tiempo de hoy sustituye solo el de la misma fecha y conserva los minutos antiguos', () => {
  const session = sessions[1];
  const p = { ...emptyProgress(session), actualDuration: 32 };
  setDayMinutes(p, '2026-09-10', 10);
  setDayMinutes(p, '2026-09-11', 6);
  setDayMinutes(p, '2026-09-10', 12);
  assert.deepEqual(normalizeProgress(p, session), p);
  assert.equal(p.actualDuration, 50);
  setDayMinutes(p, '2026-09-11', 0);
  assert.equal(p.actualDuration, 44);
  setDayMinutes(p, '2026-09-10', 0);
  assert.equal(p.actualDuration, 32);
  assert.equal(p.days, undefined);
});

test('la marca de repaso es independiente del estado y se puede deshacer', () => {
  const s = sessions[0],
    p = emptyProgress(s),
    id = s.exercises[0].id;
  p.exercises[id] = 'comfortable';
  toggleReview(p, id);
  assert.equal(resumePoint(s, p), s.exercises[1]);
  assert.equal(resumePoint(s, p, id), s.exercises[0]);
  assert.deepEqual(normalizeProgress({ ...p, review: [id, id, 'bad'] }, s).review, [id]);
  toggleReview(p, id);
  assert.equal(p.review, undefined);
  assert.equal(p.exercises[id], 'comfortable');
});

test('al acabar una sesión se ofrece práctica pendiente aunque queden marcas', () => {
  const records = Object.fromEntries(sessions.map((s) => [s.id, { progress: emptyProgress(s) }]));
  const s = sessions[0],
    p = records[s.id].progress;
  for (const ex of s.exercises) p.exercises[ex.id] = 'practiced';
  toggleReview(p, s.exercises[0].id);
  const storage = () => ({ getItem: () => s.id });
  assert.equal(continuation(sessions, records, storage), sessions[1]);
  records[sessions[1].id].error = 'No disponible';
  assert.equal(continuation(sessions, records, storage), sessions[2]);
});

test('la duración restante se calcula con los intervalos reales de los ejercicios', () => {
  const s = sessions[3],
    p = emptyProgress(s);
  assert.equal(remainingTime(s, p), s.estimatedDuration);
  for (const ex of s.exercises.slice(0, 2)) p.exercises[ex.id] = 'practiced';
  assert.equal(remainingTime(s, p), '15–17 min');
});

test('las tríadas D y Dm comparten quinta y fundamental, solo cambia la primera cuerda', () => {
  const major = triad('D'),
    minor = triad('Dm');
  assert.deepEqual(
    major.map((n) => n.note),
    ['A', 'D', 'F♯'],
  );
  assert.deepEqual(
    minor.map((n) => n.interval),
    ['5', '1', '♭3'],
  );
  assert.deepEqual(major.slice(0, 2), minor.slice(0, 2));
  assert.equal(major[2].midi - minor[2].midi, 1);
});

test('las ayudas y el audio usan la misma tercera en cada acorde', () => {
  const loop = loopOf('sweet-child-target-thirds');
  const parts = loop.chords.map((_, i) => accompaniment(loop, i, 0));
  assert.deepEqual(
    parts.map((p) => p.hint),
    ['F♯', 'E', 'B', 'F♯'],
  );
  assert.deepEqual(
    parts.map((p) => p.third),
    [66, 64, 59, 66],
  );
  assert.ok(parts.every((p) => p.notes.includes(p.third)));
  assert.deepEqual(position(loop, 16), { index: 0, round: 1, bar: 0, beat: 0 });
});

test('la canción mantiene dos compases por acorde y distingue las tres vueltas', () => {
  const loop = loopOf('sweet-child-full-and-triads');
  assert.deepEqual(position(loop, 7), { index: 0, round: 0, bar: 1, beat: 3 });
  assert.equal(position(loop, 8).index, 1);
  assert.equal(position(loop, 32).round, 1);
  const parts = (round) => loop.chords.map((_, i) => accompaniment(loop, i, round).notes.length === 3);
  assert.deepEqual(parts(0), [false, false, false, false]);
  assert.deepEqual(parts(1), [true, true, true, true]);
  assert.deepEqual(parts(2), [false, true, false, true]);
  assert.equal(accompaniment(loopOf('d-c-g-from-memory'), 1, 0).hint, '');
});

test('todos los ejercicios tienen una consigna y cada vuelta y posición se pueden reproducir', () => {
  for (const { stand, steps } of exercises) {
    assert.ok(stand.prompt.trim());
    if (stand.sounds) assert.equal(stand.sounds.length, steps.flatMap((s) => s.examples || []).length);
    for (const name of stand.neck?.shapes || []) {
      const notes = triad(name);
      assert.equal(notes.filter((n) => n.third).length, 1);
      assert.ok(notes.every((n) => n.fret >= 1 && n.fret <= 5));
    }
    const { loop } = stand;
    if (!loop) continue;
    assert.equal(loop.chords.length, 4);
    assert.equal(loop.beats.length, 4);
    if (loop.passes) assert.equal(loop.passes.length, loop.rounds);
    for (let round = 0; round < loop.rounds; round++) {
      for (const i of loop.chords.keys()) assert.ok(accompaniment(loop, i, round).notes.every(Number.isInteger));
    }
  }
});
