// Pedagogical placement comes only from the catalog, never from historical IDs/paths.
export function catalogEntries(catalog) {
  if (catalog.schemaVersion !== 1 || !catalog.blocks?.length) throw new Error('Invalid course catalog');
  const entries = catalog.blocks.flatMap(({ weeks, ...block }) =>
    weeks.flatMap(({ sessions, ...week }) => {
      if (sessions.length !== 2) throw new Error('Each week needs two sessions');
      return sessions.map((entry) => ({ ...entry, block, week }));
    }),
  );
  if (!entries.length || new Set(entries.map(({ id }) => id)).size !== entries.length) {
    throw new Error('Invalid session IDs');
  }
  return entries;
}

export function attachPlacement(entry, content) {
  if (entry.id !== content.id) throw new Error('Session ID does not match catalog');
  return { ...content, block: entry.block, week: entry.week };
}

export function resolveSession(sessions, search = '') {
  const requestedId = new URLSearchParams(search).get('session');
  return sessions.find(({ id }) => id === requestedId) ?? null;
}

export function sessionHref(sessionId, basePath = '/') {
  return `${basePath}?session=${encodeURIComponent(sessionId)}`;
}

export function sessionNeighbors(sessions, sessionId) {
  const index = sessions.findIndex(({ id }) => id === sessionId);
  return {
    previous: index > 0 ? sessions[index - 1] : null,
    next: index >= 0 ? (sessions[index + 1] ?? null) : null,
  };
}

export function progressSummary(progress) {
  const states = Object.values(progress.exercises);
  const practiced = states.filter((state) => state !== 'pending').length;
  const total = states.length;
  const state = !practiced
    ? 'pending'
    : practiced < total
      ? 'started'
      : states.every((value) => value === 'comfortable')
        ? 'comfortable'
        : 'practiced';
  const label = { pending: 'Pendiente', started: 'En curso', practiced: 'Practicada', comfortable: 'Cómoda' }[
    state
  ];
  return { state, label, practiced, total };
}

export const lastSessionKey = 'guitar-path:last-session:v1';

const playKey = 'guitar-path:practice:v1';

export function preference(key, fallback = '') {
  try {
    return window.localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

export function setPreference(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* Optional, independent of progress. */
  }
}

export function resumePoint(session, progress, active = '') {
  const lookup = (id) => session.exercises.find((ex) => ex.id === id);
  return (
    lookup(active) ??
    session.exercises.find((ex) => progress.exercises[ex.id] === 'pending') ??
    lookup(progress.review?.[0]) ??
    session.exercises.find((ex) => progress.exercises[ex.id] === 'practiced') ??
    session.exercises[0]
  );
}

export function continuation(sessions, records, getStorage = () => window.localStorage) {
  let lastId;
  try {
    lastId = getStorage().getItem(lastSessionKey);
  } catch {
    /* Use the exercise states. */
  }
  const available = sessions.filter((s) => !records[s.id].error);
  const status = (s) => progressSummary(records[s.id].progress).state;
  const last = available.find((s) => s.id === lastId);
  if (last && ['pending', 'started'].includes(status(last))) return last;
  return (
    available.find((s) => status(s) === 'started') ??
    available.find((s) => status(s) === 'pending') ??
    available.find((s) => records[s.id].progress.review?.length) ??
    last ??
    available[0] ??
    sessions[0]
  );
}

export function rememberSession(id, getStorage = () => window.localStorage) {
  try {
    getStorage().setItem(lastSessionKey, id);
  } catch {
    /* Optional navigation preference. */
  }
}

export function rememberPractice(session, exerciseId = '') {
  rememberSession(session.id);
  setPreference(playKey, exerciseId);
}

export function currentPractice(sessions, records) {
  const active = preference(playKey);
  const session =
    sessions.find((s) => !records[s.id].error && s.exercises.some((e) => e.id === active)) ??
    continuation(sessions, records);
  return { session, exercise: resumePoint(session, records[session.id].progress, active) };
}

export function durationRange(exercise) {
  const [min, max = min] = exercise.approximateDuration.match(/\d+/g).map(Number);
  return [min, max];
}

export function remainingTime(session, progress) {
  const pending = session.exercises.filter((e) => progress.exercises[e.id] === 'pending');
  if (pending.length === session.exercises.length) return session.estimatedDuration;
  const [min, max] = pending.reduce(
    ([a, b], e) => {
      const [low, high] = durationRange(e);
      return [a + low, b + high];
    },
    [0, 0],
  );
  return min === max ? min + ' min' : min + '–' + max + ' min';
}
