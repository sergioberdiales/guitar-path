import { resumePoint, sessionNeighbors } from './course.js';
import { exerciseStates, localDate, totalMinutes } from './progress.js';
import {
  escape,
  number,
  icon,
  header,
  lesson,
  page,
  play,
  exportPanel,
  reviewButton,
  instructions,
  resources,
  renderExamples,
  title,
} from './ui.js';

function sessionLinks(session, sessions) {
  const { previous, next } = sessionNeighbors(sessions, session.id);
  const link = (s, label) =>
    s
      ? `<a href="${lesson(s)}"><span class="smallcaps">${label} · Sesión ${number(s.number)}</span>${escape(s.title)}</a>`
      : '';
  return `<nav class="session-pagination" aria-label="Sesiones">
 ${link(previous, '← Anterior')}<a href="${page('course')}">Índice del curso</a>${link(next, 'Siguiente →')}</nav>`;
}

function statusOptions(ex, p) {
  return Object.entries(exerciseStates)
    .map(([v, label]) => `<option value="${v}" ${p.exercises[ex.id] === v ? 'selected' : ''}>${label}</option>`)
    .join('');
}

function closing(session, p) {
  const today = localDate();
  const minutes = p.days?.find((d) => d.date === today)?.minutes;
  const previous = (p.actualDuration || 0) - totalMinutes(p.days);
  return `<section class="closing" id="closing">
  <p class="smallcaps">Cierre de sesión</p><h2>${escape(session.closing.title)}</h2>
  <div class="duration-input"><label for="today-minutes">Minutos de hoy</label>
   <input id="today-minutes" type="number" inputmode="numeric" min="1" max="1440" step="1" placeholder="—" value="${minutes ?? ''}" aria-describedby="duration-help" data-date="${today}">
   <span id="session-total">${p.actualDuration || 0} min acumulados</span>
  </div>
  <p class="field-help" id="duration-help">Opcional. Si vuelves hoy, escribe el total de hoy para esta sesión.</p>
  <label for="session-note">${escape(session.closing.noteQuestion)}</label>
  <textarea id="session-note" rows="3" placeholder="Algo que quieras recordar para la próxima vez…">${escape(p.note)}</textarea>
  <p id="save-feedback" role="status" class="field-help">Se guarda automáticamente en este navegador.</p>
  <details><summary>Revisar ejercicios ${icon('chevron-down')}</summary>
  ${session.exercises
    .map(
      (ex) => `<div class="closing-state"><label for="state-${ex.id}">${escape(ex.title)}</label>
    <select id="state-${ex.id}" data-exercise="${ex.id}">${statusOptions(ex, p)}</select></div>`,
    )
    .join('')}
  <p class="field-help">${escape(session.closing.statusHelp)}</p>
  ${previous ? `<div class="duration-input"><label for="actual-duration">Minutos anteriores sin fecha</label><input id="actual-duration" type="number" min="1" step="1" value="${previous}"></div>` : ''}
  </details>
  ${exportPanel()}
  <a class="button gp-button" href="${page('today')}">Volver a Hoy ${icon('arrow-right')}</a>
 </section>`;
}

function article(s, ex, i, p) {
  return `<article class="exercise-card" id="${escape(ex.id)}">
 <span class="smallcaps">Ejercicio ${number(i + 1)} · ${escape(ex.approximateDuration)}</span>
 <h2>${escape(ex.title)}</h2>
 <a class="button action-link" href="${play(s, ex)}">${icon('play')} Abrir en el atril</a>
 ${instructions(ex)}
 <footer>${reviewButton(ex, p)}
 <fieldset class="status-options"><legend class="sr-only">Estado de ${escape(ex.title)}</legend>${Object.entries(
   exerciseStates,
 )
   .map(
     ([v, label]) => `<label>
  <input type="radio" name="status-${ex.id}" value="${v}" data-exercise="${ex.id}" ${p.exercises[ex.id] === v ? 'checked' : ''}><span>${label}</span></label>`,
   )
   .join('')}</fieldset>
 </footer></article>`;
}

export function lessonView(s, p, sessions) {
  const intro = s.introduction;
  const nav = s.exercises
    .map(
      (ex, i) =>
        `<a href="#${ex.id}" data-nav-state="${ex.id}" data-state="${p.exercises[ex.id]}"><small>${number(i + 1)}</small>${escape(ex.title)}<span class="sr-only">${exerciseStates[p.exercises[ex.id]]}</span></a>`,
    )
    .join('');
  const start = resumePoint(s, p);
  return `${header('course')}<main id="main" class="lesson" tabindex="-1">
 <header class="session-hero">
 <p class="smallcaps week-label">Semana ${s.week.number} · ${escape(s.week.title)}</p>
 <h1 class="gp-heading" id="session-title">${title(s.title, s.cover?.accent)}</h1><p>${escape(s.objective)}</p>
 <div class="hero-actions"><a class="button gp-button" id="start" href="${play(s, start)}">${icon('play')} Abrir el atril</a>
 <span>Sesión ${number(s.number)} · ${escape(s.estimatedDuration)}</span></div></header>
 <aside class="session-sidebar"><div>
 <p class="smallcaps">En esta sesión</p>
 <nav aria-label="Ejercicios">${nav}<a href="#closing">${icon('notebook-pen')} Cierre de sesión</a></nav>
 </div></aside>
 <div class="reading-column"><section class="introduction">
 <h2>${escape(intro.title)}</h2><p>${escape(intro.text)}</p>${renderExamples(intro.examples)}<p>${escape(intro.takeaway)}</p>
 </section>${resources(s)}
 ${s.exercises.map((ex, i) => article(s, ex, i, p)).join('')}
 ${closing(s, p)}
 ${sessionLinks(s, sessions)}
 </div></main>`;
}

export function followReading() {
  const entries = [...document.querySelectorAll('.session-sidebar nav a')].map((a) => [
    a,
    document.getElementById(a.hash.slice(1)),
  ]);
  function update() {
    const current = entries.filter(([, el]) => el.getBoundingClientRect().top <= innerHeight * 0.32).at(-1)?.[0];
    for (const [a] of entries) {
      if (a === current) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    }
  }
  update();
  window.addEventListener('scroll', update, { passive: true });
  return () => window.removeEventListener('scroll', update);
}
