// One entry in demos.json makes one piece in the gallery. README.md says how to add one.
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

function piece(d, first) {
  const base = `demos/${d.folder}/`;
  const picture = (name, alt) => el('img', { sizes: '100vw', srcset: `${base}${name}-1200.webp 1200w, ${base}${name}.webp 2400w`, src: `${base}${name}.webp`, alt, width: 2400, height: 1350, loading: first ? 'eager' : 'lazy', draggable: false });
  const mesh = picture('quads', ''); mesh.className = 'mesh';
  const range = el('input', { type: 'range', min: 0, max: 100, step: 1, value: 46 }); range.setAttribute('aria-label', `${d.title}: how much of the picture is finished, the rest is mesh`);
  const line = el('span', { className: 'line' }), view = el('div', { className: 'view' }, picture('finished', d.alt), mesh, line, range);
  const move = () => { view.style.setProperty('--cut', `${range.value}%`); range.setAttribute('aria-valuetext', `${range.value}% finished`); };
  range.addEventListener('input', move); move();
  const open = el('a', { className: 'open', href: base }, `Open the demo`); open.setAttribute('aria-label', `Open the demo: ${d.title}`);
  return el('article', {}, view, el('div', { className: 'about' }, el('h2', {}, d.title), el('p', {}, d.text), el('div', { className: 'go' }, open, el('span', {}, `Loads ${d.load}`))));
}

const works = document.getElementById('works');
try {
  const r = await fetch('demos.json'); if (!r.ok) throw Error(r.status);
  works.replaceChildren(...(await r.json()).map((d, i) => piece(d, i === 0)));
} catch { works.replaceChildren(el('p', { className: 'note' }, 'The list of demos did not load. Reload the page to try again.')); }
