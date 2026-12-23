import { sessionHref } from './course.js';

export const base = import.meta.env.BASE_URL;
export const number = (value) => String(value).padStart(2, '0');
export const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[char],
  );

export const icon = (name) =>
  `<svg class="lucide lucide-${name}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#icon-${name}"/></svg>`;
export const page = (name) => (name === 'today' ? base : base + '?view=' + name);
export const lesson = (session) => sessionHref(session.id, base);
export const play = (session, exercise) => lesson(session) + '&amp;play=' + encodeURIComponent(exercise.id);
export const themeButton = () => '<button class="circle" data-theme aria-label="Cambiar tema"></button>';
export const title = (text, last) =>
  last && text.endsWith(last) ? escape(text.slice(0, -last.length)) + `<em>${escape(last)}</em>` : escape(text);

const navigation = [
  ['today', 'Hoy', 'house'],
  ['course', 'Curso', 'book-open'],
  ['review', 'Repaso', 'bookmark'],
  ['progress', 'Progreso', 'chart-no-axes-column'],
];
export function header(view) {
  return `<header class="mast site-header">
 <a href="${base}" class="brand" aria-label="Guitar Path, hoy"><svg class="pick" aria-hidden="true"><use href="#gp-plectrum"/></svg><span>Guitar<span>Path</span></span></a>
 <nav class="gp-nav" aria-label="Navegación principal">${navigation.map(([id, label, image]) => `<a class="${id === 'course' ? 'index-link' : ''}" href="${page(id)}" ${id === view ? 'aria-current="page"' : ''}>${icon(image)}${label}</a>`).join('')}</nav>
 <div class="mast-tools">${themeButton()}<button class="member" data-open="preferences" aria-label="Ajustes e instalación" title="Ajustes e instalación"><span class="initial">S</span><span class="handle">Sergio</span>${icon('chevron-down')}</button></div>
 </header>`;
}

export const exportPanel = () => `<div class="export-progress">
 <button class="gp-button ghost" id="export-progress" aria-describedby="export-help">${icon('download')} Exportar progreso</button>
 <p class="field-help" id="export-help">Copia JSON de todas las sesiones guardadas en este navegador. Incluye tus notas. Revísala antes de compartirla.</p>
 <p class="field-help" id="export-feedback" role="status"></p></div>`;

export const reviewButton = (ex, progress) => {
  const saved = progress.review?.includes(ex.id) || false;
  return `<button class="action-link mark-revisit" data-review="${escape(ex.id)}" aria-pressed="${saved}">${icon('bookmark')}<span>${saved ? 'En repaso' : 'Volver a practicar'}</span></button>`;
};
export const dialog = (id, name, body) => `<dialog id="${id}" aria-labelledby="${id}-title">
 <header><h2 id="${id}-title">${escape(name)}</h2><button data-close class="circle" aria-label="Cerrar">${icon('x')}</button></header>${body}</dialog>`;

const arrow = icon('arrow-up-right');
export function renderExamples(examples = []) {
  if (!examples.length) return '';
  return `<div class="examples" style="--columns: ${Math.min(examples.length, 3)}">${examples
    .map(
      (example) => `
    <div class="example">
      <span class="example-label">${escape(example.label)}</span>
      <p class="example-value">${escape(example.value)}</p>
      ${example.detail ? `<span class="example-detail">${escape(example.detail)}</span>` : ''}
    </div>`,
    )
    .join('')}</div>`;
}

export function renderStep(step) {
  return `<div class="exercise-step">
    ${step.title ? `<h3>${escape(step.title)}</h3>` : ''}
    ${step.text ? `<p>${escape(step.text)}</p>` : ''}
    ${step.instructions?.length ? `<ol class="instructions">${step.instructions.map((instruction) => `<li>${escape(instruction)}</li>`).join('')}</ol>` : ''}
    ${renderExamples(step.examples)}
    ${
      step.solution
        ? `<details class="solution">
      <summary>${escape(step.solution.label)}${icon('chevron-down')}</summary>
      <div class="solution-content">${renderExamples(step.solution.examples)}${step.solution.text ? `<p>${escape(step.solution.text)}</p>` : ''}</div>
    </details>`
        : ''
    }
  </div>`;
}

function resourceUrl(resource) {
  const value = resource.youtubeId
    ? `https://www.youtube.com/watch?v=${encodeURIComponent(resource.youtubeId)}`
    : resource.url;
  const url = new URL(value);
  if (!['https:', 'http:'].includes(url.protocol)) throw new Error('Invalid resource URL');
  return escape(url.href);
}

export function renderResource(resource) {
  return `<a class="resource" href="${resourceUrl(resource)}" target="_blank" rel="noopener noreferrer">
    <span class="resource-meta">${escape(resource.label || resource.type)} · ${resource.required ? 'Requerido' : 'Opcional'}</span>
    <span class="resource-title">${escape(resource.title)} ${arrow}</span>
    <span class="resource-author">${escape(resource.author)}${resource.approximateDuration ? ` · ${escape(resource.approximateDuration)}` : ''}</span>
    <span class="resource-purpose">${escape(resource.purpose)}</span>
    <span class="resource-open">Abrir en ${resource.youtubeId ? 'YouTube' : 'otra pestaña'} ${arrow}<span class="sr-only"> (nueva pestaña)</span></span>
  </a>`;
}
export function instructions(ex) {
  return `<p class="explanation">${escape(ex.explanation)}</p>${ex.steps.map(renderStep).join('')}
  ${ex.takeaway ? `<aside class="takeaway">${escape(ex.takeaway)}</aside>` : ''}
  <div class="completion"><h3>Antes de seguir</h3>${ex.completion.map((t) => `<p>${escape(t)}</p>`).join('')}</div>`;
}
export function resources(session) {
  if (!session.resources.length) return '';
  return `<details class="resources"><summary>Recursos opcionales (${session.resources.length}) ${icon('chevron-down')}</summary><div class="resource-grid">${session.resources.map(renderResource).join('')}</div></details>`;
}
