import { preference, setPreference } from './course.js';
import {
  escape,
  number,
  icon,
  lesson,
  play,
  dialog,
  instructions,
  resources,
  reviewButton,
  renderExamples,
  themeButton,
} from './ui.js';
import { wakeSetting } from './application.js';
import { neckView, mountNeck } from './neck.js';
import { accompaniment, position } from './music.js';
import { metronome, listen } from './audio.js';

function transport(loop) {
  return `<div class="transport">
 <div class="speed" role="group" aria-label="Tempo">
 <button data-speed="-4" aria-label="Bajar tempo">${icon('minus')}</button>
 <span><b id="tempo" aria-live="polite"></b> <small>BPM</small></span>
 <button data-speed="4" aria-label="Subir tempo">${icon('plus')}</button>
 </div>
 <button class="main-play" id="pulse"></button>
 <div class="audio-options">
 <button id="restart" aria-label="Volver al primer compás">${icon('rotate-ccw')}</button>
 <button id="audio"></button></div></div>
 <div class="play-choices">
 <button id="intro-beats" aria-label="Cuenta de entrada de cuatro pulsos">${icon('timer')}Entrada · 4<span class="option-light"></span></button>
 ${loop ? `<button id="repeat" aria-label="Repetir todas las vueltas">${icon('repeat')}Repetir<span class="option-light"></span></button>` : ''}
 </div>`;
}

function sequence(loop) {
  return `<div class="workbench">
 <div class="reading"><div class="measure-info"><span class="signature">4/4</span><span id="round"></span></div>
 <button class="action-link" id="hints"></button></div>
 <div class="bar-grid" role="group" aria-label="Compases">${loop.chords
   .map(
     (name, i) => `<button class="panel" data-bar="${i}">
 <span class="big-note">${escape(name)}</span><span class="target-note"></span>
 <span class="beat-seq" aria-hidden="true"><i>1</i><i>2</i><i>3</i><i>4</i></span></button>`,
   )
   .join('')}</div>
 ${transport(loop)}
 <div class="guide-line">${loop.beats.map((text, i) => `<span><b>${i + 1}</b>${escape(text)}</span>`).join('')}</div>
 </div>`;
}

function solo(ex) {
  const { reference, sounds } = ex.stand || {};
  const solutions = ex.steps.filter((s) => s.solution);
  const examples = ex.steps.flatMap((step) => step.examples || []);
  const cards = sounds
    ? `<div class="sound-cards">${examples.map((item, i) => `<button data-listen="${i}">${icon('volume-2')}${renderExamples([item])}</button>`).join('')}</div>`
    : renderExamples(examples);
  return `<div class="solo">
 ${reference ? `<div class="reference">${escape(reference)}</div>` : cards}
 ${solutions
   .map(
     (step) => `<details class="solution"><summary>${escape(step.solution.label)} ${icon('chevron-down')}</summary>
 ${renderExamples(step.solution.examples)}${escape(step.solution.text || '')}</details>`,
   )
   .join('')}
 <div class="completion">${escape(ex.completion.join(' '))}</div>
 <details class="click-track"><summary>Metrónomo ${icon('chevron-down')}</summary>${transport()}<div class="guide-line">${[1, 2, 3, 4].map((n) => `<span><b>${n}</b></span>`).join('')}</div></details>
 </div>`;
}

function heading(ex) {
  const heading = escape(ex.title);
  if (ex.stand?.neck?.compare) return heading.replace(/la tercera$/, '<em>la tercera</em>');
  if (ex.stand?.loop?.voicing === 'thirds') return heading.replace(/[13]/g, '<em>$&</em>');
  return heading;
}

export function standView(s, ex, p) {
  const i = s.exercises.indexOf(ex);
  const { loop, neck, prompt } = ex.stand || {};
  const previous = s.exercises[i - 1],
    next = s.exercises[i + 1];
  const menu = s.exercises
    .map(
      (item, j) => `<a class="list-row" ${ex === item ? 'aria-current="step"' : ''} href="${play(s, item)}">
 <span><small>${number(j + 1)} · ${escape(item.approximateDuration)}</small>${escape(item.title)}</span>${icon(ex === item ? 'play' : p.exercises[item.id] === 'pending' ? 'chevron-right' : 'check')}</a>`,
    )
    .join('');
  return `<main class="practice ${loop ? 'atril' : ''}" id="main" tabindex="-1">
 <header class="head-strip">
 <div class="left"><a class="button return" href="${lesson(s)}#${ex.id}">${icon('arrow-left')} Salir</a></div>
 <button class="step-info" data-open="parts" aria-label="Ver ejercicios de la sesión">
 <span class="steps" aria-hidden="true">${s.exercises.map((e, j) => `<i class="${j === i ? 'at' : p.exercises[e.id] !== 'pending' ? 'done' : ''}"></i>`).join('')}</span>
 <span class="smallcaps">Sesión ${number(s.number)} / ${i + 1} de ${s.exercises.length} ${icon('chevron-down')}</span></button>
 <div class="right"><span class="duration">${icon('clock-3')}${escape(ex.approximateDuration)}</span>${themeButton()}
 <button id="fullscreen" class="circle" aria-label="Pantalla completa" hidden></button></div></header>
 <p class="field-help screen-notice" id="screen-notice" role="status" hidden></p>
 <div class="headline"><h1 class="gp-heading">${heading(ex)}</h1>
 <p id="prompt">${escape(neck?.challenge || prompt || ex.explanation)}</p></div>
 ${neck?.challenge ? `<div class="challenge"><button class="gp-button" id="reveal">${icon('eye')}Mostrar el diapasón</button></div>` : ''}
 <div id="music" ${neck?.challenge ? 'hidden' : ''}>${neck ? neckView(neck) : loop ? sequence(loop) : solo(ex)}</div>
 <p id="audio-warning" role="status"></p>
 <p class="sr-only" role="status" id="rate-feedback"></p><footer class="exercise-end">
 ${reviewButton(ex, p)}
 <div class="response-actions" role="group" aria-label="¿Cómo te ha salido?">
 <button class="gp-button ghost" data-rate="practiced" aria-pressed="${p.exercises[ex.id] === 'practiced'}">Practicado</button>
 <button class="gp-button" data-rate="comfortable" aria-pressed="${p.exercises[ex.id] === 'comfortable'}">Cómodo ${icon('check')}</button></div>
 </footer>
 <nav class="stand-nav">
 ${previous ? `<a class="button action-link" rel="prev" href="${play(s, previous)}">${icon('chevron-left')}Anterior</a>` : `<a class="button action-link" href="${lesson(s)}">Sesión</a>`}
 <button class="action-link" data-open="details">${icon('book-open')}Guía</button>
 <a class="button action-link" rel="next" href="${next ? play(s, next) : lesson(s) + '#closing'}">${next ? 'Siguiente' : 'Cierre'}${icon('chevron-right')}</a>
 </nav>
 ${dialog('parts', s.title, menu + `<a class="list-row" href="${lesson(s)}#closing">Cierre de sesión ${icon('notebook-pen')}</a>${wakeSetting()}`)}
 ${dialog('details', ex.title, `<div class="exercise-body">${instructions(ex)}${resources(s)}<p class="field-help">${escape(s.closing.statusHelp)}</p></div>`)}
 </main>`;
}

function mountRhythm(root, loop) {
  const el = (s) => root.querySelector(s);
  const bars = [...root.querySelectorAll('.panel')];
  const guide = root.querySelectorAll('.guide-line span');
  const tempoKey = 'guitar-path:tempo:v1';
  const countKey = 'guitar-path:count-in:v1';
  const repeatKey = 'guitar-path:repeat:v1';
  let remaining = 0;
  const options = {
    countIn: preference(countKey, 'on') === 'on',
    repeat: !!loop && preference(repeatKey) === 'on',
    tempo: Math.max(40, Math.min(156, Number(preference(tempoKey)) || 72)),
    sound: true,
  };
  let hints = true,
    currentRound = -1;
  const player = metronome(loop, options, tick, controls);
  function controls() {
    if (!player.playing) remaining = 0;
    el('#pulse').innerHTML = remaining
      ? `<span class="count-digit">${remaining}</span>`
      : icon(player.playing ? 'pause' : 'play');
    el('#intro-beats').disabled = player.playing;
    el('#intro-beats').setAttribute('aria-pressed', options.countIn);
    if (loop) el('#repeat').setAttribute('aria-pressed', options.repeat);
    el('#pulse').setAttribute('aria-label', player.playing ? 'Pausar pulso' : 'Iniciar pulso');
    el('#tempo').textContent = options.tempo;
    el('[data-speed="-4"]').disabled = options.tempo <= 40;
    el('[data-speed="4"]').disabled = options.tempo >= 156;
    el('#audio').innerHTML = icon(options.sound ? 'volume-2' : 'volume-x');
    el('#audio').setAttribute('aria-label', options.sound ? 'Silenciar' : 'Activar sonido');
    el('#audio').classList.toggle('picked', options.sound);
  }
  function tick(n, left = 0) {
    if (remaining !== left) {
      remaining = left;
      controls();
    }
    const done = n >= player.count;
    guide.forEach((g, i) => g.classList.toggle('next-beat', !left && !done && i === n % 4));
    if (!loop) return;
    const { index, round, beat, bar } = position(loop, n);
    let caption = `Vuelta ${round + 1} de ${loop.rounds}`;
    if (loop.bars > 1) caption += ` · ${bar + 1}/${loop.bars}`;
    el('#round').textContent = left ? `Entrada · ${left}` : done ? 'Vueltas completas' : caption;
    if (!done && round !== currentRound) {
      currentRound = round;
      references();
    }
    if (loop.passes)
      el('#prompt').textContent = done
        ? root.dataset.prompt
        : loop.passes[round].label + ' · ' + root.dataset.prompt;
    bars.forEach((b, i) => {
      const current = !done && i === index;
      if (current) b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
      b.querySelectorAll('i').forEach((item, j) =>
        item.classList.toggle('beat-on', !left && current && j === beat),
      );
    });
  }
  function references() {
    const toggle = el('#hints');
    const label = loop.voicing === 'thirds' ? 'terceras' : 'posiciones';
    toggle.hidden = !loop.passes && !['thirds', 'triad'].includes(loop.voicing);
    toggle.innerHTML = icon(hints ? 'eye-off' : 'eye') + (hints ? 'Ocultar ' : 'Mostrar ') + label;
    bars.forEach((bar, i) => {
      const { hint, third } = accompaniment(loop, i, currentRound);
      const target = bar.querySelector('.target-note');
      target.hidden = !hint;
      target.innerHTML = hints ? (third ? '<span class="tag">3ª</span>' : '') + escape(hint) : '?';
      bar.onclick = () => {
        const selected = player.playing || el('.panel[aria-current]') ? currentRound : 0;
        player.seek((selected * bars.length + i) * 4 * loop.bars);
        controls();
        if (!player.playing && options.sound) listen(accompaniment(loop, i, selected).notes);
      };
    });
  }
  if (loop) {
    root.dataset.prompt = el('#prompt').textContent;
    el('#hints').onclick = () => {
      hints = !hints;
      references();
    };
  } else {
    el('.click-track').ontoggle = (e) => {
      if (!e.target.open) player.pause();
    };
  }
  root.querySelectorAll('[data-speed]').forEach(
    (b) =>
      (b.onclick = () => {
        options.tempo = Math.min(156, Math.max(40, options.tempo + Number(b.dataset.speed)));
        setPreference(tempoKey, String(options.tempo));
        controls();
      }),
  );
  el('#audio').onclick = () => {
    player.mute(options.sound);
    controls();
  };
  el('#intro-beats').onclick = () => {
    options.countIn = !options.countIn;
    setPreference(countKey, options.countIn ? 'on' : 'off');
    controls();
  };
  if (loop)
    el('#repeat').onclick = () => {
      options.repeat = !options.repeat;
      setPreference(repeatKey, options.repeat ? 'on' : 'off');
      controls();
    };
  el('#restart').onclick = () => {
    player.pause();
    player.seek(0);
  };
  el('#pulse').onclick = () => {
    if (player.playing) player.pause();
    else player.start();
    controls();
  };
  tick(0);
  controls();
  return player.pause;
}

function fullscreen(root) {
  const button = root.querySelector('#fullscreen');
  if (!document.fullscreenEnabled) return () => {};
  button.hidden = false;
  function update() {
    const expanded = !!document.fullscreenElement;
    button.setAttribute('aria-label', expanded ? 'Salir de pantalla completa' : 'Pantalla completa');
    button.title = button.getAttribute('aria-label');
    button.innerHTML = icon(expanded ? 'minimize-2' : 'maximize-2');
  }
  button.onclick = async () => {
    const notice = root.querySelector('#screen-notice');
    notice.hidden = true;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      notice.textContent = 'El navegador no ha permitido usar la pantalla completa.';
      notice.hidden = false;
    }
  };
  update();
  document.addEventListener('fullscreenchange', update);
  return () => document.removeEventListener('fullscreenchange', update);
}

export function mountStand(ex) {
  const root = document.querySelector('.practice');
  const { neck, loop, sounds, prompt } = ex.stand || {};
  const removeScreenListener = fullscreen(root);
  const stop = neck ? mountNeck(neck, root) : mountRhythm(root, loop);
  if (neck?.challenge)
    root.querySelector('#reveal').onclick = (e) => {
      root.querySelector('#prompt').textContent = prompt;
      e.currentTarget.parentElement.hidden = true;
      root.querySelector('#music').hidden = false;
      root.querySelector('[data-shape]').focus({ preventScroll: true });
    };
  root.querySelectorAll('[data-listen]').forEach(
    (btn) =>
      (btn.onclick = () => {
        stop();
        listen(sounds[+btn.dataset.listen], 0.32);
      }),
  );
  function key(e) {
    if (e.metaKey || e.altKey || e.ctrlKey || document.querySelector('dialog[open]')) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      root.querySelector(e.key === 'ArrowRight' ? '[rel=next]' : '[rel=prev]')?.click();
    }
    if (loop && e.code === 'Space' && !e.target.closest('button,a')) {
      e.preventDefault();
      root.querySelector('#pulse').click();
    }
  }
  const hide = () => {
    if (document.hidden) stop();
  };
  document.addEventListener('keydown', key);
  document.addEventListener('visibilitychange', hide);
  window.addEventListener('pagehide', stop);
  root.querySelectorAll('[data-open]').forEach((btn) => (btn.onclick = stop));
  return () => {
    stop();
    removeScreenListener();
    document.removeEventListener('keydown', key);
    document.removeEventListener('visibilitychange', hide);
    window.removeEventListener('pagehide', stop);
  };
}
