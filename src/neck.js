import timber from './art/timber.svg?raw';
import { triad } from './music.js';
import { listen, stopSound } from './audio.js';
import { escape, icon } from './ui.js';

const layers = { note: 'Notas', interval: 'Intervalos', fret: 'Trastes' };
function chordLabel(name) {
  return name.endsWith('m') ? name.slice(0, -1) + ' menor' : name + ' mayor';
}

export function neckView(neck) {
  const changed = neck.compare && neck.shapes.map((name) => triad(name).find((n) => n.third).note);
  const comparison = neck.compare
    ? `<div class="explain">
 <div class="compare"><div class="move">${changed[0]} ${icon('arrow-right')} ${changed[1]}</div><div class="meaning"><strong>${escape(neck.compare.change)}</strong><span>${escape(neck.compare.fixed)}</span></div></div>
 <button class="gp-button listen" id="compare">${icon('audio-lines')}<span>Escuchar el cambio</span></button></div>`
    : '';
  return `<div class="fretbox ${neck.compare ? 'compact-neck' : ''}">
  <div class="fret-tools">
   ${neck.shapes.length > 1 ? `<div class="segmented" role="group" aria-label="Tríada">${neck.shapes.map((name, i) => `<button data-shape="${i}">${escape(chordLabel(name))}</button>`).join('')}</div>` : `<strong>${escape(chordLabel(neck.shapes[0]))}</strong>`}
   <div class="layers" role="group" aria-label="Etiquetas del diapasón">${Object.entries(layers)
     .map(([id, label]) => `<button data-layer="${id}">${label}</button>`)
     .join('')}</div>
  </div>
  <div class="fretboard" role="group" aria-label="Pulsa una nota para escucharla">
   <div class="fret-labels">${[1, 2, 3, 4, 5].map((n) => `<span>${n}</span>`).join('')}</div>
   <div class="fb-surface">${timber}
    <i class="pearl" style="--l:50%"></i><i class="pearl" style="--l:90%"></i>
    ${[0, 1, 2, 3, 4, 5].map((n) => `<i class="wire ${n ? '' : 'nut'}" data-wire="${n}" style="--x:${n}"></i>`).join('')}
    ${['e', 'B', 'G'].map((string, i) => `<div class="string" style="--h:${((i + 0.5) * 100) / 3}%;--g:${1.5 + i * 0.55}px"><span>${string}</span></div>`).join('')}
    ${neck.compare ? '<div class="ghost-note" aria-hidden="true" style="--h:16.667%"></div><div class="path-arrow"></div>' : ''}
    ${[2, 1, 0].map((i) => `<button class="note-button" data-string="${i}" style="--h:${((2.5 - i) * 100) / 3}%"></button>`).join('')}
   </div>
  </div>
  <div class="fb-legend"><div class="fb-tones" aria-live="polite"></div><button class="action-link" id="listen">${icon('volume-2')}Escuchar</button></div>
 </div>${comparison}`;
}

export function mountNeck(neck, root) {
  let shape = 0,
    layer = 'note',
    timer,
    end;
  const compare = root.querySelector('#compare');
  const buttonLabel = compare?.querySelector('span');
  const noteButtons = root.querySelectorAll('[data-string]');
  const chords = neck.shapes.map(triad);
  function draw() {
    const notes = chords[shape];
    root
      .querySelectorAll('[data-shape]')
      .forEach((el) => el.setAttribute('aria-pressed', +el.dataset.shape === shape));
    root
      .querySelectorAll('[data-layer]')
      .forEach((el) => el.setAttribute('aria-pressed', el.dataset.layer === layer));
    for (const el of noteButtons) {
      const i = +el.dataset.string,
        n = notes[i];
      el.classList.toggle('third', n.third);
      el.style.setProperty('--x', n.fret - 0.5);
      el.textContent = n[layer];
      el.setAttribute('aria-label', `Escuchar ${n.note}, cuerda ${3 - i}, traste ${n.fret}`);
    }
    if (neck.compare) {
      const ghost = root.querySelector('.ghost-note'),
        other = chords[1 - shape][2];
      ghost.style.setProperty('--x', other.fret - 0.5);
      ghost.textContent = other[layer];
    }
    root.querySelector('.fb-tones').innerHTML = ['Fundamental', 'Tercera', 'Quinta']
      .map((label, i) => {
        const n = notes.find((x) => x.interval.endsWith(String(2 * i + 1)));
        return `<span class="${n.third ? 'varied' : ''}"><b>${n.note}</b>${label}</span>`;
      })
      .join('');
  }
  function playShape(index) {
    shape = index;
    draw();
    listen(chords[shape].map((n) => n.midi));
  }
  function stop() {
    clearTimeout(timer);
    clearTimeout(end);
    timer = null;
    stopSound();
    if (buttonLabel) buttonLabel.textContent = 'Escuchar el cambio';
  }
  root.querySelectorAll('[data-shape]').forEach(
    (el) =>
      (el.onclick = () => {
        stop();
        playShape(+el.dataset.shape);
      }),
  );
  root.querySelectorAll('[data-layer]').forEach(
    (el) =>
      (el.onclick = () => {
        layer = el.dataset.layer;
        draw();
      }),
  );
  for (const el of noteButtons) {
    el.onclick = () => {
      stop();
      listen([chords[shape][+el.dataset.string].midi]);
      el.classList.add('pulse');
      setTimeout(() => el.classList.remove('pulse'), 360);
    };
  }
  root.querySelector('#listen').onclick = () => {
    stop();
    playShape(shape);
  };
  if (compare)
    compare.onclick = () => {
      if (timer) {
        stop();
        return;
      }
      buttonLabel.textContent = 'Detener';
      playShape(0);
      timer = setTimeout(() => playShape(1), 1450);
      end = setTimeout(stop, 3200);
    };
  draw();
  return stop;
}
