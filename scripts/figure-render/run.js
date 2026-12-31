import { buildExpression, EXPRESSIONS } from './figure-render.js';
import { buildModel, exportModel, loadModel } from './model.js';
import { disposeFigure, makeStudio, png, VIEWS } from './studio.js';

async function post(path, body) {
  const response = await fetch(path, { method: 'POST', body });
  if (!response.ok) throw new Error(`Could not save ${path}: ${response.status}`);
}

const save = (name, data) => post(`/save?name=${encodeURIComponent(name)}`, data);
let studio;

async function render({ name, expression = 'smile', hat = 'cap', arms = 'short', view = 'bust', turn = 0, size = 1024, background = null }) {
  if (!Object.hasOwn(EXPRESSIONS, expression)) throw new Error(`Unknown expression: ${expression}`);
  if (!Object.hasOwn(VIEWS, view)) throw new Error(`Unknown view: ${view}`);
  if (![null, 'cap', 'bucket'].includes(hat)) throw new Error(`Unknown hat: ${hat}`);
  if (!['short', 'full'].includes(arms)) throw new Error(`Unknown glasses arms: ${arms}`);
  if (!Number.isFinite(turn)) throw new Error('Turn must be a number in radians');
  if (!Number.isInteger(size) || size < 64 || size > 2048) throw new Error('Size must be an integer from 64 to 2048');
  if (background !== null && !['orange', 'cream'].includes(background) && !/^#[\da-f]{6}$/i.test(background)) {
    throw new Error('Use transparent, orange, cream, or a six-digit hex background');
  }
  const model = buildExpression(expression, hat, view, arms);
  model.rotation.y = turn;
  await save(`${name}.png`, await png(studio.draw(model, { view, width: size, background })));
  disposeFigure(model);
}

async function exportHat({ name, hat, arms, preview }) {
  const bytes = await exportModel(hat, arms);
  await save(`${name}.glb`, bytes);
  if (!preview) return;

  const before = buildModel(hat, arms);
  const after = await loadModel(bytes);
  const options = { center: 1.83, width: 960, background: 'cream' };
  await save(`${name}-original.png`, await png(studio.draw(before, options)));
  await save(`${name}-round-trip.png`, await png(studio.draw(after, options)));
  disposeFigure(before);
  disposeFigure(after);
}

try {
  studio = makeStudio();
  const { mode, jobs } = await (await fetch('/jobs')).json();
  for (const job of jobs) await (mode === 'export' ? exportHat(job) : render(job));
  await post('/done');
} catch (error) {
  await post('/done', String(error.stack || error));
}
