export const exerciseStates = {
  pending: 'Pendiente',
  practiced: 'Practicado',
  comfortable: 'Cómodo',
};

export function storageKey(sessionId) {
  return `guitar-path:progress:v1:${sessionId}`;
}

export function emptyProgress(session) {
  return {
    exercises: Object.fromEntries(session.exercises.map(({ id }) => [id, 'pending'])),
    actualDuration: null,
    note: '',
  };
}

export function normalizeProgress(value, session) {
  const progress = emptyProgress(session);
  if (!value || typeof value !== 'object') return progress;

  for (const id of Object.keys(progress.exercises)) {
    const state = value.exercises?.[id];
    if (Object.hasOwn(exerciseStates, state)) progress.exercises[id] = state;
  }
  if (Number.isInteger(value.actualDuration) && value.actualDuration > 0) {
    progress.actualDuration = value.actualDuration;
  }
  if (typeof value.note === 'string') progress.note = value.note;
  const valid = (id) => typeof id === 'string' && Object.hasOwn(progress.exercises, id);
  if (Array.isArray(value.review)) {
    const ids = [...new Set(value.review.filter(valid))];
    if (ids.length) progress.review = ids;
  }
  if (typeof value.noteAt === 'string' && Number.isFinite(Date.parse(value.noteAt)))
    progress.noteAt = value.noteAt;
  // Old totals have no reliable date. Never assign them to the day of migration.
  if (Array.isArray(value.days)) {
    const days = value.days
      .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d?.date) && Number.isSafeInteger(d.minutes) && d.minutes > 0)
      .map(({ date, minutes }) => ({ date, minutes }));
    if (days.length && totalMinutes(days) <= progress.actualDuration) progress.days = days;
  }
  return progress;
}

// Access localStorage inside try/catch: browsers may also throw on the getter.
export function loadProgress(session, getStorage = () => window.localStorage) {
  try {
    const raw = getStorage().getItem(storageKey(session.id));
    return {
      progress: normalizeProgress(raw === null ? null : JSON.parse(raw), session),
      error: null,
    };
  } catch {
    return {
      progress: emptyProgress(session),
      error:
        'No se ha podido recuperar el progreso local. Puedes practicar, pero los datos anteriores no están disponibles.',
    };
  }
}

export function saveProgress(session, progress, getStorage = () => window.localStorage) {
  try {
    getStorage().setItem(storageKey(session.id), JSON.stringify(normalizeProgress(progress, session)));
    return { error: null };
  } catch {
    return {
      error:
        'No se ha podido guardar. Los cambios se conservan solo mientras esta página siga abierta. Revisa el almacenamiento de tu navegador.',
    };
  }
}

// Read only known session keys; never enumerate or write browser storage.
// Let read/parse errors reach the caller instead of exporting a false empty copy.
export function createProgressExport(sessions, getStorage = () => window.localStorage, exportedAt = new Date()) {
  const storage = getStorage();
  return {
    format: 'guitar-path-progress',
    schemaVersion: 1,
    exportedAt: exportedAt.toISOString(),
    sessions: sessions.flatMap((session) => {
      const raw = storage.getItem(storageKey(session.id));
      if (raw === null) return [];
      return [
        {
          sessionId: session.id,
          title: session.title,
          block: { number: session.block.number, title: session.block.title },
          week: { number: session.week.number, title: session.week.title },
          sessionNumber: session.number,
          progress: normalizeProgress(JSON.parse(raw), session),
        },
      ];
    }),
  };
}
export function totalMinutes(days = []) {
  return days.reduce((sum, day) => sum + day.minutes, 0);
}

export function localDate(date = new Date()) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function setDayMinutes(progress, date, minutes) {
  const undated = (progress.actualDuration || 0) - totalMinutes(progress.days);
  const days = (progress.days || []).filter((d) => d.date !== date);
  if (minutes > 0) days.push({ date, minutes });
  if (days.length) progress.days = days;
  else delete progress.days;
  progress.actualDuration = undated + totalMinutes(days) || null;
}

export function toggleReview(progress, id) {
  const ids = progress.review || [];
  if (!Object.hasOwn(progress.exercises, id)) return;
  progress.review = ids.includes(id) ? ids.filter((key) => key !== id) : [id, ...ids];
  if (!progress.review.length) delete progress.review;
}
