import art from './art/cover.svg?raw';
import { currentPractice, durationRange, progressSummary, remainingTime } from './course.js';
import { dialog, escape, exportPanel, header, icon, lesson, number, page, play, title } from './ui.js';

function sessionRow(s, record) {
  const { practiced, total, state, label } = progressSummary(record.progress);
  const done = practiced === total;
  return `<a class="button week-row course-session" href="${lesson(s)}">
  <svg class="cover" viewBox="0 0 72 72" aria-hidden="true"><use href="#gp-cover${s.number % 2 ? 3 : 4}"/></svg>
  <span class="wk-info"><span class="smallcaps ${state === 'started' ? 'current' : ''}"><span>Sesión ${number(s.number)}</span><i></i><span>${record.error ? 'Progreso no disponible' : label}</span></span>
  <strong>${escape(s.title)}</strong><span class="course-meta">${escape(s.estimatedDuration)} · ${record.error ? total + ' ejercicios' : practiced + ' de ' + total + ' practicados'}</span></span>
  <span class="wk-status ${state === 'started' ? 'playing' : ''}">${icon(done ? 'check' : state === 'started' ? 'play' : 'chevron-right')}</span>
 </a>`;
}

function exerciseLink(s, ex) {
  return `<a class="list-row" href="${play(s, ex)}"><span><small>Sesión ${number(s.number)} · ${escape(ex.approximateDuration)}</small>${escape(ex.title)}</span>${icon('play')}</a>`;
}

function briefPractice(sessions, records, current) {
  const pool = sessions
    .flatMap((s) =>
      s.exercises.map((ex) => {
        const { progress } = records[s.id];
        const rank =
          (progress.review?.includes(ex.id) ? 0 : progress.exercises[ex.id] === 'pending' ? 2 : 4) +
          (s === current ? 0 : 1);
        return { s, ex, rank };
      }),
    )
    .sort((a, b) => a.rank - b.rank);
  const choices = [5, 10, 15];
  const groups = choices.map((limit) => {
    const options = pool.filter((x) => durationRange(x.ex)[1] <= limit).slice(0, 5);
    return `<div data-choices="${limit}" ${limit !== 5 ? 'hidden' : ''}>${options.map(({ s, ex }) => exerciseLink(s, ex)).join('') || '<p>Sin ejercicios de esta duración.</p>'}</div>`;
  });
  return dialog(
    'brief',
    'Práctica breve',
    `<p>Elige un ejercicio que quepa en tu tiempo. Primero aparecen los que marcaste para repasar.</p>
 <div class="time-options">${choices.map((m) => `<button class="gp-button" aria-pressed="${m === 5}" data-budget="${m}">${m} min</button>`).join('')}</div>${groups.join('')}`,
  );
}

function memo(sessions, records, session, exercise) {
  const withNote = sessions.filter((s) => records[s.id].progress.note.trim());
  const dated = withNote
    .filter((s) => records[s.id].progress.noteAt)
    .sort((a, b) => records[b.id].progress.noteAt.localeCompare(records[a.id].progress.noteAt));
  const previous = dated[0] ?? (withNote.includes(session) ? session : withNote.at(-1));
  if (previous) {
    const progress = records[previous.id].progress;
    const marked = previous.exercises.find((ex) => ex.id === progress.review?.[0]);
    return `<aside class="memo"><div class="smallcaps">${icon('notebook-pen')} ${progress.noteAt ? 'Tu última nota' : 'Nota · Sesión ' + number(previous.number)}</div>
   <blockquote>«${escape(progress.note)}»</blockquote>
   <a class="button action-link" href="${marked ? play(previous, marked) : lesson(previous) + '#closing'}">${marked ? 'Repasar ejercicio' : 'Ver nota completa'}${icon('arrow-right')}</a></aside>`;
  }
  return `<aside class="memo"><div class="smallcaps">${icon('guitar')} ${escape(exercise.approximateDuration)} · A la guitarra</div>
  <blockquote>${escape(exercise.stand?.prompt || exercise.title)}</blockquote>
  <a class="button action-link" href="${lesson(session)}">Ver sesión completa ${icon('arrow-right')}</a></aside>`;
}

function home(sessions, records, session, exercise) {
  const { progress } = records[session.id];
  const { practiced, total } = progressSummary(progress);
  const repeat = progress.exercises[exercise.id] !== 'pending' || progress.review?.includes(exercise.id);
  const duration = repeat ? exercise.approximateDuration : remainingTime(session, progress);
  const week = sessions.filter(
    (s) => s.block.number === session.block.number && s.week.number === session.week.number,
  );
  const desc = escape(session.cover?.description || session.objective);
  return `<div class="lead">
  ${art}
  <div class="album">
   <div class="smallcaps kicker">Semana ${number(session.week.number)} <span class="separator">/</span> Sesión ${number(session.number)}</div>
   <h1>${title(session.title, session.cover?.accent)}</h1>
   <p>${desc}</p>
   <div class="hero-status"><span class="track" aria-hidden="true">${session.exercises.map((_, i) => `<i class="${i < practiced ? 'filled' : ''}"></i>`).join('')}</span>
    <span>${practiced} de ${total} ejercicios</span><small>·</small><span>${icon('clock-3')}${escape(duration)}${practiced && !repeat ? '<span class="remaining">restantes</span>' : ''}</span></div>
   <div class="hero-buttons">
    <a class="button gp-button gold" href="${play(session, exercise)}">${icon('play')}${repeat ? 'Repasar ejercicio' : practiced ? 'Continuar práctica' : 'Empezar práctica'}</a>
    <button class="action-link" data-open="brief">${icon('timer')}Tengo 5 min</button>
   </div>
  </div>
 </div>
 <div class="lower">
  <div><div class="week-head"><h2>Esta semana</h2><a class="button action-link" href="${page('course')}">Ver curso${icon('arrow-up-right')}</a></div>
    ${week.map((s) => sessionRow(s, records[s.id])).join('')}</div>
  ${memo(sessions, records, session, exercise)}
 </div>
 <div class="app-foot">
 <button class="offline-label" data-open="preferences" data-offline></button>
 <span data-install-box><button class="action-link" data-open="preferences">${icon('download')}Instalar</button></span>
 </div>${briefPractice(sessions, records, session)}`;
}

function course(catalog, sessions, records, active) {
  return `<h1 class="gp-heading">Índice del <em>curso</em></h1>
 <p class="intro">${sessions.length} sesiones disponibles. Elige una para leerla o entrar en el atril.</p>
 ${catalog.blocks
   .map(
     (block) => `<details class="course-block" ${active.block.number === block.number ? 'open' : ''}>
 <summary><span><span class="smallcaps">Bloque ${number(block.number)}</span>${escape(block.title)}</span>${icon('chevron-down')}</summary>
 ${block.weeks
   .map(
     (week) => `<details class="course-week" ${active.week.number === week.number ? 'open' : ''}>
  <summary>Semana ${week.number} · ${escape(week.title)} ${icon('chevron-down')}</summary>
  ${week.sessions
    .map(({ id }) =>
      sessionRow(
        sessions.find((s) => s.id === id),
        records[id],
      ),
    )
    .join('')}</details>`,
   )
   .join('')}
 </details>`,
   )
   .join('')}`;
}

function review(sessions, records) {
  const rows = sessions
    .map((s) => {
      const { progress } = records[s.id];
      return (progress.review || [])
        .map((id) =>
          exerciseLink(
            s,
            s.exercises.find((e) => e.id === id),
          ),
        )
        .join('');
    })
    .join('');
  return `<h1 class="gp-heading">Para <em>repasar</em></h1><p class="intro">${rows ? 'Puedes quitar una marca desde el ejercicio sin cambiar su estado.' : 'Pulsa «Volver a practicar» en cualquier ejercicio para encontrarlo aquí, aunque ya lo hayas practicado.'}</p>
 ${rows || `<a class="button gp-button" href="${page('course')}">Elegir una sesión ${icon('arrow-right')}</a>`}`;
}

function progressView(sessions, records) {
  const known = sessions.filter((s) => !records[s.id].error);
  const minutes = known.reduce((n, s) => n + (records[s.id].progress.actualDuration || 0), 0);
  const states = known.flatMap((s) => Object.values(records[s.id].progress.exercises));
  const count = states.filter((v) => v !== 'pending').length;
  const days = known
    .flatMap((s) => (records[s.id].progress.days || []).map((d) => ({ ...d, s })))
    .sort((a, b) => b.date.localeCompare(a.date));
  return `<h1 class="gp-heading">Tu <em>progreso</em></h1>
 <p class="intro">${count} de ${states.length} ejercicios practicados · ${states.filter((x) => x === 'comfortable').length} cómodos · ${minutes} min registrados</p>
 ${sessions
   .map((s) => {
     const { progress, error } = records[s.id];
     const { label } = progressSummary(progress);
     return `<a class="list-row" href="${lesson(s)}#closing"><span><small>Sesión ${number(s.number)} · ${error ? 'Progreso no disponible' : label}${progress.actualDuration ? ' · ' + progress.actualDuration + ' min' : ''}</small>${escape(s.title)}
 ${progress.note ? `<q>${escape(progress.note)}</q>` : ''}</span>${icon('chevron-right')}</a>`;
   })
   .join('')}
 ${days.length ? `<details class="history"><summary>Tiempo por día ${icon('chevron-down')}</summary>${days.map((d) => `<p>${d.date.split('-').reverse().join('/')} · Sesión ${number(d.s.number)} · ${d.minutes} min</p>`).join('')}</details>` : ''}
 <p class="field-help">«Cómodo» refleja tu percepción. El progreso se guarda en este navegador. Los tiempos antiguos sin fecha se incluyen en el total.</p>
 ${exportPanel()}`;
}

export function dashboard(view, catalog, sessions, records, missing) {
  const { session, exercise } = currentPractice(sessions, records);
  let body;
  switch (view) {
    case 'course':
      body = course(catalog, sessions, records, session);
      break;
    case 'review':
      body = review(sessions, records);
      break;
    case 'progress':
      body = progressView(sessions, records);
      break;
    default:
      body = home(sessions, records, session, exercise);
  }
  return `${header(view)}<main id="main" class="${view === 'today' ? 'home' : 'page'}" tabindex="-1">
 ${missing ? '<p role="status">La sesión solicitada no está disponible. Elige otra en el índice.</p>' : ''}${body}</main>`;
}
