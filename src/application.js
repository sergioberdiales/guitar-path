import { base, dialog, icon } from './ui.js';
import { preference, setPreference } from './course.js';

let installEvent, registration;
let installed = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let offline = 'Preparando el curso sin conexión…';
let ready = false;
const wakeKey = 'guitar-path:stay-awake:v1';
let awake = preference(wakeKey, 'on') === 'on';
let lock;
let pending = false;

export function wakeSetting() {
  return `<label class="wake-setting"><span>Mantener la pantalla encendida en el atril</span>
 <input data-awake type="checkbox" role="switch" ${awake ? 'checked' : ''} ${navigator.wakeLock ? '' : 'disabled'}></label>
 <p class="field-help" data-lock-state></p>`;
}

export function appPanel() {
  return dialog(
    'preferences',
    'Guitar Path',
    `
 ${wakeSetting()}
 <section class="offline-info">
 <h3 data-offline aria-live="polite"></h3>
 <p class="field-help">La copia local incluye las sesiones, el diapasón y el sonido. Los vídeos externos necesitan conexión.</p>
 <div data-install-box>
 <button class="gp-button" data-install>${icon('download')}Instalar Guitar Path</button>
 <p class="field-help" data-instructions>En Android, abre el menú de Chrome y busca «Instalar aplicación» o «Añadir a pantalla de inicio». En iPhone, usa «Compartir» y «Añadir a pantalla de inicio» en Safari.</p>
 </div>
 <p id="edition" class="field-help" hidden>Hay una versión nueva. Cierra las ventanas de Guitar Path y vuelve a abrir la aplicación para actualizarla.</p>
 </section>`,
  );
}

export function syncApplication() {
  const edition = document.getElementById('edition');
  if (edition) edition.hidden = !registration?.waiting;
  document.querySelectorAll('[data-offline]').forEach((label) => {
    label.textContent = ready && !navigator.onLine ? 'Sin conexión · Curso disponible' : offline;
    label.classList.toggle('ready', ready);
  });
  document.querySelectorAll('[data-install-box]').forEach((box) => (box.hidden = installed));
  document.querySelectorAll('[data-install]').forEach((button) => (button.hidden = !installEvent));
  document.querySelectorAll('[data-instructions]').forEach((text) => (text.hidden = !!installEvent));
  document.querySelectorAll('[data-lock-state]').forEach((text) => {
    text.textContent = !navigator.wakeLock
      ? 'Este navegador no permite mantener la pantalla encendida.'
      : !awake
        ? 'Se usará el tiempo de espera del dispositivo.'
        : lock
          ? 'La pantalla se mantendrá encendida mientras estés en el atril.'
          : document.querySelector('.practice') && !pending
            ? 'El dispositivo no ha podido mantener la pantalla encendida.'
            : 'El ahorro de batería puede desactivar esta función.';
  });
}

async function screenPower() {
  const needed = () => awake && !document.hidden && document.querySelector('.practice');
  if (!needed()) {
    const previous = lock;
    lock = null;
    previous?.release().catch(() => {});
  } else if (!lock && !pending && navigator.wakeLock) {
    pending = true;
    try {
      const current = await navigator.wakeLock.request('screen');
      if (!needed()) await current.release();
      else {
        lock = current;
        current.addEventListener(
          'release',
          () => {
            if (lock === current) lock = null;
            syncApplication();
          },
          { once: true },
        );
      }
    } catch {
      /* The browser or low battery mode can refuse this request. */
    } finally {
      pending = false;
    }
  }
  syncApplication();
}

export function syncPractice() {
  if (!document.querySelector('.practice') && document.fullscreenElement === document.documentElement)
    document.exitFullscreen().catch(() => {});
  screenPower();
}

export function setupApplication() {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    installEvent = event;
    syncApplication();
  });
  window.addEventListener('appinstalled', () => {
    installed = true;
    installEvent = null;
    syncApplication();
  });
  document.addEventListener('click', async (event) => {
    if (!event.target.closest('[data-install]') || !installEvent) return;
    const prompt = installEvent;
    installEvent = null;
    try {
      await prompt.prompt();
      if ((await prompt.userChoice).outcome === 'accepted') installed = true;
    } catch {
      /* Fall back to the browser menu. */
    }
    syncApplication();
  });
  document.addEventListener('change', (event) => {
    if (!event.target.matches('[data-awake]')) return;
    awake = event.target.checked;
    setPreference(wakeKey, awake ? 'on' : 'off');
    screenPower();
  });
  document.addEventListener('visibilitychange', screenPower);
  window.addEventListener('pageshow', screenPower);
  for (const name of ['online', 'offline']) window.addEventListener(name, syncApplication);
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) {
    offline = 'Conexión necesaria';
    return;
  }
  const fail = () => {
    if (!ready) offline = 'Copia sin conexión no disponible';
    syncApplication();
  };
  navigator.serviceWorker
    .register(base + 'sw.js', { scope: base, updateViaCache: 'none' })
    .then((reg) => {
      registration = reg;
      function observe() {
        const installing = reg.installing;
        installing?.addEventListener('statechange', () => {
          if (installing.state === 'redundant' && !reg.active) fail();
          syncApplication();
        });
        syncApplication();
      }
      reg.addEventListener('updatefound', observe);
      observe();
      return navigator.serviceWorker.ready;
    })
    .then(() => {
      ready = true;
      offline = 'Disponible sin conexión';
      syncApplication();
    })
    .catch(fail);
}
