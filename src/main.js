// Page behaviour: opening one category at a time, the frames, the viewer and contact.
// Words and media live in content.js. After changing anything in src/, rebuild scene.js:
//   npm i --no-save three@0.188 esbuild
//   npx esbuild src/main.js --bundle --minify --format=esm --external:./content.js --outfile=scene.js
import { site, categories } from './content.js';
import { createStage } from './stage.js';

const $ = (id) => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const link = (u) => /^https:\/\//.test(u) ? esc(u) : '#';

document.title = site.name;
$('name').textContent = site.name;
// Real buttons lie invisibly over the 3D words and frames, so taps, keyboards and screen readers all work
$('spots').innerHTML = categories.map((c, i) => `<section><button class="cat" data-i="${i}">${esc(c.title)}</button>${c.frames.map((f, j) =>
  `<button class="frame" data-i="${i}" data-j="${j}" hidden>${f.number ? `<b aria-hidden="true">${f.number}</b>` : ''}${esc(f.name)}${f.under ? `, ${esc(f.under)}` : ''}</button>`).join('')}</section>`).join('');
const cats = [...document.querySelectorAll('.cat')], frames = [...document.querySelectorAll('.frame')];

let stage = null, current = -1, pushed = false;
const flat = (e) => { console.warn('3D is off:', e); stage = null; document.body.classList.add('flat'); document.body.classList.remove('scene'); for (const b of [...cats, ...frames]) b.removeAttribute('style'); };
try { stage = createStage($('scene'), categories, still); document.body.classList.add('scene'); } catch (e) { flat(e); }

// ---------- One category at a time. The address changes too, so the back button closes it. ----------
function show(i, focus = true) {
  if (i === current) return;
  const was = current; current = i;
  cats.forEach((b, n) => { b.hidden = i >= 0 && n !== i; b.setAttribute('aria-expanded', n === i); });
  frames.forEach((b) => { b.hidden = +b.dataset.i !== i; });
  $('back').hidden = i < 0; $('name').hidden = i >= 0;
  stage?.hot(-1); stage?.open(i);
  if (!focus) return;
  if (i >= 0) $('back').focus({ preventScroll: true }); else if (was >= 0) cats[was].focus({ preventScroll: true });
}
const fromHash = (focus) => show(categories.findIndex((c) => '#' + c.id === location.hash), focus !== false);
addEventListener('hashchange', fromHash);
function close() { if (pushed) { pushed = false; history.back(); } else { history.replaceState(null, '', location.pathname + location.search); show(-1); } }
cats.forEach((b, i) => {
  b.onclick = () => { if (current === i) return close(); pushed = true; location.hash = categories[i].id; show(i); };
  b.onpointerenter = (e) => { if (e.pointerType === 'mouse') stage?.hot(i); };
  b.onpointerleave = () => stage?.hot(-1);
});
frames.forEach((b) => { b.onclick = () => view(+b.dataset.i, +b.dataset.j, b); });
$('back').onclick = close;
addEventListener('keydown', (e) => { if (e.key === 'Escape' && current >= 0 && !document.querySelector('dialog[open]')) close(); });

// ---------- Look around: follow the mouse, or drag a finger ----------
let drag = null;
addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') drag = [e.clientX, e.clientY]; });
addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') stage?.sway(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1);
  else if (drag) stage?.sway(Math.max(-1, Math.min(1, (drag[0] - e.clientX) / innerWidth * 2.2)), Math.max(-1, Math.min(1, (e.clientY - drag[1]) / innerHeight * 2)));
});
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (e.pointerType !== 'mouse') { drag = null; stage?.sway(0, 0); } });
document.documentElement.addEventListener('pointerleave', () => stage?.sway(0, 0));

// ---------- Dialogs: grow out of what was tapped and shrink back into it ----------
const ytId = (s) => /^[\w-]{11}$/.test(s || '') ? s : null;
const full = (w) => ytId(w.youtube) ? `<iframe src="https://www.youtube-nocookie.com/embed/${w.youtube}?playsinline=1" title="${esc(w.title)}" allow="autoplay; fullscreen" allowfullscreen></iframe>`
  : w.video ? `<video src="${esc(w.video)}" ${w.image ? `poster="${esc(w.image)}"` : ''} autoplay muted loop controls playsinline></video>`
    : w.image ? `<img src="${esc(w.image)}" alt="${esc(w.title)}">` : '';
function animate(el, box, out) {
  const r = el.getBoundingClientRect();
  const at = `translate(${box.left + box.width / 2 - r.left - r.width / 2}px, ${box.top + box.height / 2 - r.top - r.height / 2}px) scale(${box.width / r.width})`;
  return el.animate([{ transform: at, opacity: 0 }, { opacity: 1, offset: .35 }, { transform: 'none', opacity: 1 }],
    { duration: still ? 1 : out ? 320 : 460, easing: 'cubic-bezier(.3, 0, .1, 1)', direction: out ? 'reverse' : 'normal', fill: 'both' });
}
function openDialog(el, source) {
  el.showModal();
  requestAnimationFrame(() => el.classList.add('in'));
  const intro = animate(el, source.getBoundingClientRect());
  intro.onfinish = () => intro.cancel();
  let closing = false;
  el.shut = () => {
    if (closing) return;
    closing = true;
    el.classList.remove('in');
    const a = animate(el, source.getBoundingClientRect(), true);
    a.onfinish = () => { el.close(); el.innerHTML = ''; a.cancel(); };
  };
  el.oncancel = (e) => { e.preventDefault(); el.shut(); };
  el.onclick = (e) => { if (e.target === el || e.target.closest('[data-shut]')) el.shut(); };
}
const closeButton = '<button class="pill" data-shut autofocus>Close</button>';
function view(i, j, source) {
  const c = categories[i], f = c.frames[j];
  $('viewer').innerHTML = `<div class="dialog-head"><h2 id="viewer-title">${esc(f.name)}</h2>${closeButton}</div>
    ${f.works.map((w) => `<figure>${full(w) ? `<div class="wood">${full(w)}</div>` : ''}${w.code ? `<pre><code>${esc(w.code)}</code></pre>` : ''}
      <figcaption><b>${esc(w.title)}</b>${w.note ? ` ${esc(w.note)}` : ''}${w.after ? ` Recreated from a reference by <a href="${link(w.after[1])}">${esc(w.after[0])}</a>.` : ''}</figcaption></figure>`).join('')
    || `<div class="wood empty"><span>${esc(f.number)}</span></div><p>${esc(c.title)} work is coming soon.</p>`}`;
  openDialog($('viewer'), source);
}
const discord = '<span class="chip"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.865-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.028C.533 9.046-.32 13.58.099 18.058a.082.082 0 0 0 .031.056 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.042-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.292a.074.074 0 0 1 .078-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .079.01c.12.099.246.198.373.292a.077.077 0 0 1-.007.128 12.299 12.299 0 0 1-1.873.891.077.077 0 0 0-.04.107c.36.698.771 1.363 1.225 1.993a.076.076 0 0 0 .084.029 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.055c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.029zM8.02 15.331c-1.182 0-2.157-1.085-2.157-2.419s.955-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419s.955-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/></svg></span>';
$('contact-open').onclick = (e) => {
  const rows = (title, html) => html ? `<h3>${title}</h3>${html}` : '';
  const links = [site.roblox && ['Roblox profile', site.roblox], site.x && ['X', site.x]].filter(Boolean);
  $('contact').innerHTML = `<h2 id="contact-title">Contact</h2>
    ${site.discord ? `<p class="handle">${discord}<b>${esc(site.discord)}</b></p>` : ''}
    ${site.availability ? `<p>${esc(site.availability)}</p>` : ''}
    ${rows('Prices', site.prices.map((p) => `<div class="row">${esc(p.what)}<span>${esc(p.price)}</span></div>`).join(''))}
    ${rows('Games I worked on', site.games.map((g) => `<a class="row" href="${link(g.link)}">${g.icon ? `<img src="${esc(g.icon)}" alt="">` : ''}${esc(g.name)}<span>${esc(g.role)}</span></a>`).join(''))}
    <p class="more">More ways to reach me will be added later.</p>
    <div class="links">${links.map(([n, u]) => `<a class="pill" href="${link(u)}">${n}</a>`).join('')}${closeButton}</div>`;
  openDialog($('contact'), e.currentTarget);
};

// ---------- Start ----------
if (stage) {
  let size = '';
  const layout = () => { const c = $('scene'), s = `${c.clientWidth}x${c.clientHeight}`; if (s !== size) { size = s; stage?.resize(c.clientWidth, c.clientHeight); } };
  const put = (el, r) => { for (const k in r) el.style[k] = r[k] + 'px'; };
  addEventListener('resize', layout);
  layout();
  stage.lost((e) => flat(e.type));
  stage.onFrame = () => {
    cats.forEach((b, i) => { if (!b.hidden) put(b, stage.nameRect(i)); });
    frames.forEach((b) => { if (!b.hidden) put(b, stage.frameRect(+b.dataset.i, +b.dataset.j)); });
  };
  try { await stage.start(); $('scene').classList.add('ready'); } catch (e) { flat(e); }
}
fromHash(false);
