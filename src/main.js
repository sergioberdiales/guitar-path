import './cover.css';
import './practice.css';
import './style.css';
import { setupApplication, syncPractice, appPanel } from './application.js';
import icons from './art/icons.svg?raw';
import guitar from './art/guitar.svg?raw';
import {
  attachPlacement,
  catalogEntries,
  preference,
  setPreference,
  rememberPractice,
  resolveSession,
  resumePoint,
} from './course.js';
import {
  loadProgress,
  saveProgress,
  createProgressExport,
  storageKey,
  exerciseStates,
  setDayMinutes,
  toggleReview,
  totalMinutes,
} from './progress.js';
import { base, icon, play } from './ui.js';
import { dashboard } from './dashboard.js';
import { lessonView, followReading } from './lesson.js';
import { standView, mountStand } from './stand.js';

const app = document.querySelector('#app');
app.insertAdjacentHTML('beforebegin', icons + guitar);
const pages = { today: 'Hoy', course: 'Índice del curso', review: 'Repaso', progress: 'Progreso' };
const themeKey = 'guitar-path:theme:v1';
const contentPath = base + 'content/course/';

function theme(scheme) {
  document.documentElement.classList.toggle('dark', scheme === 'dark');
  const toggle = app.querySelector('[data-theme]');
  toggle.innerHTML = icon(scheme === 'dark' ? 'sun' : 'moon');
  toggle.setAttribute('aria-label', scheme === 'dark' ? 'Usar tema claro' : 'Usar tema oscuro');
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(
    document.documentElement,
  ).backgroundColor;
}

function download(sessions) {
  const exportFeedback = document.querySelector('#export-feedback');
  try {
    const data = createProgressExport(sessions);
    const blob = new Blob([JSON.stringify(data, null, 2) + '\n'], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `guitar-path-progress-${data.exportedAt.slice(0, 10)}.json`;
    link.hidden = true;
    document.body.append(link);
    try {
      link.click();
    } finally {
      link.remove();
      // Give the browser time to start the download before releasing the URL.
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    exportFeedback.textContent = data.sessions.length
      ? 'Archivo preparado. Revisa las descargas de tu navegador.'
      : 'Archivo preparado sin registros: todavía no hay progreso guardado.';
  } catch {
    exportFeedback.textContent =
      'No se ha podido exportar. Comprueba que el almacenamiento local está disponible y que el navegador permite la descarga. No se ha modificado tu progreso.';
  }
}

function launch(catalog, sessions) {
  const records = Object.fromEntries(sessions.map((s) => [s.id, loadProgress(s)]));
  let session, exercise, record, cleanup, schemeKey, route;

  function warning() {
    const issue = record ?? Object.values(records).find((r) => r.error || r.unsaved);
    const el = app.querySelector('#storage-warning');
    el.textContent = issue?.error || issue?.unsaved || '';
    el.hidden = !el.textContent;
  }
  function persist() {
    // Never overwrite an unreadable record, even on a subsequent visit in the same tab.
    if (!record.error) record.unsaved = saveProgress(session, record.progress).error;
    warning();
    const feedback = app.querySelector('#save-feedback');
    if (feedback)
      feedback.textContent =
        record.error || record.unsaved ? 'Cambios solo en esta pestaña.' : 'Guardado en este navegador.';
  }

  function render() {
    cleanup?.();
    app.querySelector('dialog[open]')?.close();
    route = location.search;
    const params = new URLSearchParams(route);
    session = resolveSession(sessions, route);
    exercise = session?.exercises.find((item) => item.id === params.get('play'));
    record = records[session?.id];
    const missing = params.has('session') && !session;
    const view = missing ? 'course' : Object.hasOwn(pages, params.get('view')) ? params.get('view') : 'today';
    const loop = exercise?.stand?.loop;
    schemeKey = themeKey + (loop ? ':loop' : '');
    document.documentElement.toggleAttribute('data-player', !!exercise);
    document.title = `${exercise?.title || session?.title || pages[view]} · Guitar Path`;
    const body = exercise
      ? standView(session, exercise, record.progress)
      : session
        ? lessonView(session, record.progress, sessions)
        : dashboard(view, catalog, sessions, records, missing);
    app.innerHTML = `<div class="screen"><div id="storage-warning" role="alert" hidden></div>${body}${exercise?'':appPanel()}</div>`;
    theme(preference(schemeKey, loop ? 'dark' : 'light') === 'dark' ? 'dark' : 'light');
    warning();
    syncPractice();
    if (exercise) rememberPractice(session, exercise.id);
    cleanup = exercise ? mountStand(exercise) : session ? followReading() : null;
    const target = document.getElementById(location.hash.slice(1));
    if (target) target.tabIndex = -1;
    (target || document.getElementById('main')).focus({ preventScroll: true });
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }

  function rate(id, state) {
    const p = record.progress;
    p.exercises[id] = state;
    for (const field of app.querySelectorAll('[data-exercise]')) {
      if (field.dataset.exercise !== id) continue;
      if (field.type === 'radio') field.checked = field.value === state;
      else field.value = state;
    }
    for (const button of app.querySelectorAll('[data-rate]'))
      button.setAttribute('aria-pressed', button.dataset.rate === state);
    const link = app.querySelector(`[data-nav-state="${id}"]`);
    if (link) {
      link.dataset.state = state;
      link.querySelector('.sr-only').textContent = exerciseStates[state];
    }
    const status = app.querySelector('#rate-feedback');
    if (status) status.textContent = exerciseStates[state];
    rememberPractice(session);
    updateStart();
    persist();
  }

  function updateStart() {
    const start = app.querySelector('#start');
    if (start) start.href = play(session, resumePoint(session, record.progress)).replace('&amp;', '&');
  }

  app.addEventListener('change', ({ target }) => {
    if (target.matches('[data-exercise]')) rate(target.dataset.exercise, target.value);
  });
  app.addEventListener('input', ({ target }) => {
    if (!record) return;
    const p = record.progress;
    if (target.id === 'session-note') {
      p.note = target.value;
      p.noteAt = new Date().toISOString();
    } else if (target.type === 'number') {
      target.setAttribute('aria-invalid', !target.validity.valid);
      const help = app.querySelector('#duration-help');
      if (!target.validity.valid) {
        help.textContent =
          'Introduce minutos enteros positivos o deja el campo vacío. Máximo diario de 1440. No se ha guardado este valor.';
        return;
      }
      help.textContent = 'Opcional. Si vuelves hoy, escribe el total de hoy para esta sesión.';
      const minutes = target.valueAsNumber || 0;
      if (target.id === 'today-minutes') setDayMinutes(p, target.dataset.date, minutes);
      else p.actualDuration = minutes + totalMinutes(p.days) || null;
      app.querySelector('#session-total').textContent = `${p.actualDuration || 0} min acumulados`;
    } else return;
    persist();
  });

  app.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (button) {
      const { open, close, budget, theme: change, rate: state, review } = button.dataset;
      if (open) document.getElementById(open).showModal();
      if (close !== undefined) button.closest('dialog').close();
      if (budget) {
        for (const b of app.querySelectorAll('[data-budget]')) b.setAttribute('aria-pressed', b === button);
        for (const group of app.querySelectorAll('[data-choices]'))
          group.hidden = group.dataset.choices !== budget;
      }
      if (change !== undefined) {
        const value = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
        theme(value);
        setPreference(schemeKey, value);
      }
      if (state) rate(exercise.id, record.progress.exercises[exercise.id] === state ? 'pending' : state);
      if (review) {
        toggleReview(record.progress, review);
        const marked = record.progress.review?.includes(review) ?? false;
        button.setAttribute('aria-pressed', marked);
        button.querySelector('span').textContent = marked ? 'En repaso' : 'Volver a practicar';
        updateStart();
        persist();
      }
      if (button.id === 'export-progress') download(sessions);
      return;
    }
    const link = event.target.closest('a[href]');
    if (
      !link ||
      link.target ||
      link.origin !== location.origin ||
      link.pathname !== base ||
      event.button !== 0 ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey ||
      link.getAttribute('href').startsWith('#')
    )
      return;
    event.preventDefault();
    history.pushState(null, '', link.href);
    render();
  });
  // Base the next edit on the latest saved data if another tab updated a session.
  window.addEventListener('storage', (event) => {
    for (const s of sessions) {
      if (event.key !== null && event.key !== storageKey(s.id)) continue;
      if (records[s.id].unsaved) continue;
      records[s.id] = loadProgress(s);
      if (s === session) record = records[s.id];
    }
  });
  window.addEventListener('popstate', () => {
    if (route !== location.search) render();
  });
  render();
}

async function fetchJSON(path) {
  const response = await fetch(contentPath + path);
  if (!response.ok) throw new Error('Course request failed ' + response.status);
  return response.json();
}
async function start() {
  try {
    const catalog = await fetchJSON('index.json');
    const sessions = await Promise.all(
      catalogEntries(catalog).map(async (entry) => attachPlacement(entry, await fetchJSON(entry.file))),
    );
    launch(catalog, sessions);
  } catch (error) {
    console.error('No se pudo abrir el curso.', error);
    app.innerHTML =
      '<main id="main" class="loading"><h1>No se ha podido abrir el curso.</h1><p>Comprueba tu conexión y vuelve a intentarlo. Tu progreso guardado no se ha modificado.</p><button class="gp-button" id="retry">Volver a intentar</button></main>';
    document.querySelector('#retry').onclick = () => location.reload();
  }
}
setupApplication();
start();
