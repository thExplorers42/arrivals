// The delivery timeline: our own component, shown inside the UI Kit screens with <Frame>.
// It draws what the screen sends it (dates and words from view.js) and fetches nothing itself.
// Plain DOM and SVG: no inline styles or scripts, so it needs no content permissions.
import { events, view } from '@forge/bridge';
import { scale, ticks } from './scale.js';

const NS = 'http://www.w3.org/2000/svg';
const root = document.getElementById('root');
let data = null;
let drawnWidth = 0;

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
function svg(tag, attrs = {}, cls) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (cls) e.setAttribute('class', cls);
  return e;
}
const line = (x1, y1, x2, y2, cls) => svg('line', { x1, y1, x2, y2 }, cls);
const diamond = (x, y, r) => svg('path', { d: `M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z` }, 'promise');

const sentence = (r) => [
  `${[r.label, r.sub].filter(Boolean).join(', ')}: ${r.status}`,
  `Needed ${r.text.need}`,
  r.text.promised ? `Promised ${r.text.promised}` : 'No date promised yet',
  r.text.expected ? `Expected ${r.text.expected}${r.text.high ? `, up to ${r.text.high}` : ''}` : 'No expected date yet',
].join('\n');

function track(r, s, width, h) {
  const g = svg('svg', { width, height: h, 'aria-hidden': 'true' });
  const y = h / 2;
  for (const t of ticks(s, data.today, width)) g.append(line(t.x, 0, t.x, h, 'tick'));
  g.append(line(s.x(r.need), 0, s.x(r.need), h, 'need'));
  if (r.expected) {
    const x = s.x(r.expected);
    const low = s.x(r.low || r.expected);
    const high = s.x(r.high || r.expected);
    if (high - low > 2) g.append(line(low, y, high, y, `range ${r.risk}`));
    if (r.risk === 'late') g.append(line(s.x(r.need), y, x, y, 'gap late'));
    if (r.promised && Math.abs(s.x(r.promised) - x) > 3) g.append(diamond(s.x(r.promised), y, 5));
    g.append(svg('circle', { cx: x, cy: y, r: 7 }, `dot ${r.risk}`));
  } else {
    const t = svg('text', { x: 0, y: y + 4 }, 'nodate');
    t.textContent = 'No date yet';
    g.append(t);
  }
  return g;
}

function axis(s, width) {
  const g = svg('svg', { width, height: 18, 'aria-hidden': 'true' });
  for (const t of ticks(s, data.today, width)) {
    const e = svg('text', { x: t.x, y: 12, 'text-anchor': t.x < 16 ? 'start' : t.x > width - 16 ? 'end' : 'middle' });
    e.textContent = t.label;
    g.append(e);
  }
  return g;
}

function legend(rows) {
  const box = el('div', 'legend');
  const add = (label, draw) => {
    const k = el('span', 'key');
    const g = svg('svg', { width: 14, height: 14, 'aria-hidden': 'true' });
    draw(g);
    k.append(g, el('span', null, label));
    box.append(k);
  };
  add('Needed', (g) => g.append(line(7, 0, 7, 14, 'need')));
  if (rows.some((r) => r.promised && r.promised !== r.expected)) add('Promised', (g) => g.append(diamond(7, 7, 5)));
  if (rows.some((r) => r.expected)) add('Expected', (g) => g.append(svg('circle', { cx: 7, cy: 7, r: 5 }, 'dot unknown')));
  if (rows.some((r) => r.high && r.low !== r.high)) add('Likely range', (g) => g.append(line(3, 7, 11, 7, 'range unknown')));
  return box;
}

function draw() {
  const width = Math.floor(root.clientWidth);
  if (!data?.rows?.length || !width) return;
  drawnWidth = width;
  const wide = width >= 560;
  const w = wide ? width - 220 - 124 - 32 - 16 : width;
  const s = scale(data, w, 9);
  const box = el('div', wide ? 'wide' : 'narrow');
  const tip = el('div', 'tip');
  const top = el('div', 'axis');
  if (wide) top.append(el('span'), axis(s, w), el('span')); else top.append(axis(s, w));
  box.append(top);
  const list = el('ul', 'rows');
  for (const r of data.rows) {
    const item = el('li');
    const row = el(r.key ? 'button' : 'div', 'row');
    if (r.key) {
      row.type = 'button';
      row.addEventListener('click', () => events.emit('arrivals.timeline.open', { key: r.key }));
    } else {
      row.tabIndex = 0;
      row.setAttribute('role', 'img');
    }
    row.setAttribute('aria-label', sentence(r).replace(/\n/g, '. '));
    const when = r.text.expected || 'No date';
    if (wide) {
      const a = el('div', 'cell');
      a.append(el('div', 'name', r.label), el('div', 'sub', r.sub));
      const b = el('div', 'cell');
      b.append(el('div', 'when', when), el('div', 'sub', r.status));
      row.append(a, track(r, s, w, 40), b);
    } else {
      const head = el('div', 'head');
      head.append(el('span', 'name', r.label), el('span', 'when', when));
      row.append(head, track(r, s, w, 24));
    }
    const show = () => {
      tip.textContent = sentence(r);
      const y = row.offsetTop + row.offsetHeight;
      const x = wide ? 236 + Math.min(Math.max(s.x(r.expected || r.need) - 100, 0), Math.max(w - 240, 0)) : 0;
      tip.style.left = `${x}px`;
      tip.style.top = `${y + tip.offsetHeight > root.clientHeight ? Math.max(row.offsetTop - tip.offsetHeight, 0) : y}px`;
      tip.style.visibility = 'visible';
    };
    const hide = () => { tip.style.visibility = 'hidden'; };
    row.addEventListener('pointerenter', show);
    row.addEventListener('pointerleave', hide);
    row.addEventListener('focus', () => { if (row.matches(':focus-visible')) show(); });
    row.addEventListener('blur', hide);
    item.append(row);
    list.append(item);
  }
  box.append(list, legend(data.rows), tip);
  root.replaceChildren(box);
}

new ResizeObserver(() => { if (Math.floor(root.clientWidth) !== drawnWidth) draw(); }).observe(root);
Promise.resolve().then(() => view.theme.enable()).catch(() => {});
events.on('arrivals.timeline.data', (d) => { data = d; draw(); }).then(() => events.emit('arrivals.timeline.ready'));
