// ?tune panel: live sliders for the feel parameters, plus "Copy JSON". Only loaded when the URL has ?tune.
import { SCHEMA } from './params.js';

const CSS = `
#tune{position:fixed;z-index:50;top:10px;right:10px;width:292px;max-height:calc(100vh - 20px);overflow:auto;background:rgba(20,16,58,.94);
  color:#ffe9cf;font:12px/1.3 ui-sans-serif,system-ui,"Avenir Next",Arial,sans-serif;border-radius:14px;padding:10px 12px 12px;box-shadow:0 10px 30px rgba(0,0,0,.35);
  -webkit-user-select:none;user-select:none;touch-action:pan-y}
#tune header{display:flex;align-items:center;justify-content:space-between;cursor:pointer;font-weight:700;font-size:13px;letter-spacing:.02em}
#tune h4{margin:12px 0 4px;font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:#ff9ecb}
#tune label{display:grid;grid-template-columns:1fr 54px;gap:2px 8px;align-items:center;margin:5px 0}
#tune label span{grid-column:1}
#tune label output{grid-column:2;text-align:right;font-variant-numeric:tabular-nums;color:#c9f13d}
#tune input[type=range]{grid-column:1 / 3;width:100%;accent-color:#ff9ecb;margin:0}
#tune .row{display:flex;gap:8px;margin-top:12px}
#tune button{flex:1;font:700 12px inherit;font-family:inherit;border:0;border-radius:999px;padding:8px 10px;cursor:pointer;background:#ffe9cf;color:#14103a}
#tune button.ghost{background:transparent;color:#ffe9cf;border:1px solid rgba(255,233,207,.4)}
#tune small{display:block;margin-top:8px;opacity:.7}
#tune.collapsed .body{display:none}
`;

export function mountTune({ values, defaults, onChange }) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const root = document.createElement('aside');
  root.id = 'tune';
  if (window.innerWidth < 700) root.classList.add('collapsed');
  root.innerHTML = '<header><span>Feel tuning</span><span class="chev">hide</span></header><div class="body"></div>';
  const body = root.querySelector('.body');
  const inputs = new Map();

  let group = null;
  for (const [key, label, min, max, step, g] of SCHEMA) {
    if (g !== group) { group = g; const h = document.createElement('h4'); h.textContent = g; body.appendChild(h); }
    const row = document.createElement('label');
    const out = document.createElement('output');
    const inp = document.createElement('input');
    inp.type = 'range'; inp.min = min; inp.max = max; inp.step = step; inp.value = values[key];
    const show = () => { out.textContent = (+inp.value).toFixed(step < 0.1 ? 2 : step < 1 ? 1 : 0); };
    show();
    inp.addEventListener('input', () => { show(); values[key] = +inp.value; onChange({ [key]: +inp.value }); });
    row.innerHTML = `<span>${label}</span>`;
    row.append(out, inp);
    body.appendChild(row);
    inputs.set(key, { inp, show });
  }

  const row = document.createElement('div');
  row.className = 'row';
  const copy = document.createElement('button');
  copy.textContent = 'Copy JSON';
  const reset = document.createElement('button');
  reset.textContent = 'Defaults';
  reset.className = 'ghost';
  row.append(copy, reset);
  body.appendChild(row);
  const note = document.createElement('small');
  note.textContent = 'Changes apply live. Copy JSON gives every value; paste it back to ship it as the new defaults (src/params.js).';
  body.appendChild(note);

  const json = () => JSON.stringify(Object.fromEntries(SCHEMA.map(([k]) => [k, +(+values[k]).toFixed(4)])), null, 2);
  copy.addEventListener('click', async () => {
    const text = json();
    try { await navigator.clipboard.writeText(text); }
    catch (e) {
      const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    }
    copy.textContent = 'Copied';
    setTimeout(() => { copy.textContent = 'Copy JSON'; }, 1200);
  });
  reset.addEventListener('click', () => {
    const patch = {};
    for (const [k] of SCHEMA) { patch[k] = defaults[k]; values[k] = defaults[k]; const it = inputs.get(k); it.inp.value = defaults[k]; it.show(); }
    onChange(patch);
  });
  root.querySelector('header').addEventListener('click', () => {
    root.classList.toggle('collapsed');
    root.querySelector('.chev').textContent = root.classList.contains('collapsed') ? 'show' : 'hide';
  });
  document.body.appendChild(root);
  window.__tune = { json };
  return () => { root.remove(); style.remove(); delete window.__tune; };
}
