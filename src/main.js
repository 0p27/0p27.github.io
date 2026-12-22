// Page behaviour: shelf scroll, opening and closing books, chapters, the viewer and contact.
// Words and media live in content.js. After changing anything in src/, rebuild scene.js:
//   npm i --no-save three@0.188 esbuild
//   npx esbuild src/main.js --bundle --minify --format=esm --external:./content.js --outfile=scene.js
import { site, books } from './content.js';
import { createStage } from './stage.js';

const $ = (id) => document.getElementById(id);
const root = document.documentElement, reader = $('reader'), track = $('track'), chapterEl = $('chapter');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const link = (u) => /^https:\/\//.test(u) ? esc(u) : '#';

const icon = (id) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${{
  building: '<path d="M3 21v-7l4-3v10zM9 21V5l4-2v18zM15 4l4 3v2M17 10l4 3v8h-3v-6"/>',
  vfx: '<path d="M12 9c0-4 3-6 7-6M14.600 10.500c3.400-2 6.700-.500 8 2.500M14.600 13.500c3.400 2 4 5.600 2 8M12 15c0 4-3 6-7 6M9.400 13.500c-3.400 2-6.700.500-8-2.500M9.400 10.500c-3.400-2-4-5.600-2-8"/>',
  scripting: '<path d="m7 7-5 5 5 5M17 7l5 5-5 5M14 4l-4 16"/>',
  modelling: '<path d="m12 3 8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9"/><path stroke-width="4" d="M12 3h0M20 7.500h0M20 16.500h0M12 21h0M4 16.500h0M4 7.500h0M12 12h0"/>',
  animation: '<circle cx="17" cy="4.500" r="2"/><path d="m14 8.500-3 6.500 5 3-2 4M11 15l-3 4-4 2M14 9l-4-.500L8 12M13.500 10l3 3 4-1.500M2 9h3M2 12h4"/>',
}[id] || ''}</svg>`;

// ---------- Fill the page ----------
document.title = site.name;
$('name').textContent = site.name;
$('line').textContent = site.line;
$('dock').innerHTML = books.map((b) => `<button aria-label="${esc(b.title)}">${icon(b.id)}<span class="label"><span class="open">Open </span>${esc(b.title)}</span></button>`).join('');
const dock = [...$('dock').children];
track.innerHTML = '<div></div>'.repeat(books.length);

let stage = null;
try { stage = createStage($('scene'), books); } catch (e) { console.warn('3D is off:', e); document.body.classList.add('flat'); }

// Discord logo on its own small piece of glass
const discord = '<span class="chip glass"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.865-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.028C.533 9.046-.32 13.58.099 18.058a.082.082 0 0 0 .031.056 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.042-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.292a.074.074 0 0 1 .078-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .079.01c.12.099.246.198.373.292a.077.077 0 0 1-.007.128 12.299 12.299 0 0 1-1.873.891.077.077 0 0 0-.04.107c.36.698.771 1.363 1.225 1.993a.076.076 0 0 0 .084.029 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.055c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.029zM8.02 15.331c-1.182 0-2.157-1.085-2.157-2.419s.955-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419s.955-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/></svg></span>';
// ---------- Shelf ----------
let front = -1, current = null, chapter = 0;
const step = () => track.children[1].offsetTop - track.children[0].offsetTop;
function setFront(i) {
  if (i === front) return;
  front = i;
  dock.forEach((b, n) => {
    b.toggleAttribute('aria-current', n === i);
    b.setAttribute('aria-label', n === i ? `Open ${books[n].title}` : books[n].title);
  });
  root.style.setProperty('--leather', books[i].leather);
}
function onScroll() {
  if (current !== null) return;
  const p = Math.min(books.length - 1, Math.max(0, scrollY / step()));
  stage?.shelf(p);
  setFront(Math.round(p));
}
const goTo = (i, smooth = true) => scrollTo({ top: Math.min(books.length - 1, Math.max(0, i)) * step(), behavior: smooth && !still ? 'smooth' : 'instant' });
addEventListener('scroll', onScroll, { passive: true });
dock.forEach((b, i) => { b.onclick = () => i === front ? openBook(i) : goTo(i); });

let from = null;
track.addEventListener('pointerdown', (e) => { from = [e.clientX, e.clientY]; });
track.addEventListener('pointerup', (e) => {
  if (!from) return;
  const dx = e.clientX - from[0], dy = e.clientY - from[1]; from = null;
  if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy)) return goTo(front - Math.sign(dx));
  if (Math.hypot(dx, dy) > 8) return;
  const i = stage?.hit(e.clientX, e.clientY) ?? -1;
  if (i === front) openBook(i); else if (i >= 0) goTo(i);
});
track.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;
  stage?.aim(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1);
  track.style.cursor = (stage?.hit(e.clientX, e.clientY) ?? -1) >= 0 ? 'pointer' : '';
});

// ---------- Works ----------
const ytId = (s) => /^[\w-]{11}$/.test(s || '') ? s : null;
function thumb(w, id) {
  if (w.image) return `<img src="${esc(w.image)}" alt="" loading="lazy">`;
  if (w.video) return `<video src="${esc(w.video)}" ${still ? '' : 'autoplay'} muted loop playsinline preload="metadata"></video>`;
  if (ytId(w.youtube)) return `<img src="https://i.ytimg.com/vi/${w.youtube}/hqdefault.jpg" alt="" loading="lazy">`;
  return icon(id);
}
function full(w, id) {
  if (ytId(w.youtube)) return `<iframe src="https://www.youtube-nocookie.com/embed/${w.youtube}?autoplay=1&playsinline=1" title="${esc(w.title)}" allow="autoplay; fullscreen" allowfullscreen></iframe>`;
  if (w.video) return `<video src="${esc(w.video)}" autoplay loop controls playsinline></video>`;
  return thumb(w, id);
}
function worksOf(ch) {
  const list = [...ch.works];
  while (list.length < 3) list.push({ title: 'Coming soon' });
  return list;
}
function showChapter(i) {
  chapter = i;
  const b = books[current], ch = b.chapters[i];
  chapterEl.innerHTML = `<h3>${esc(ch.name)}</h3><p>${esc(ch.about)}</p><div class="works">${worksOf(ch).map((w) =>
    `<button class="work"><div class="thumb">${thumb(w, b.id)}</div><b>${esc(w.title)}</b>${w.note ? `<span>${esc(w.note)}</span>` : ''}</button>`).join('')}</div>`;
  chapterEl.querySelectorAll('.work').forEach((el, n) => { el.onclick = () => view(worksOf(ch)[n], b, el.querySelector('.thumb')); });
  [...$('chapters').children].forEach((el, n) => {
    el.toggleAttribute('aria-current', n === i);
    if (n === i && !reader.classList.contains('spread')) $('chapters').scrollTo({ left: el.offsetLeft - 40, behavior: 'smooth' });
  });
}
let turning = 0;
function turnTo(i) {
  if (i === chapter) return;
  stage?.turn(Math.sign(i - chapter));
  chapterEl.classList.add('turning');
  clearTimeout(turning);
  turning = setTimeout(() => {
    if (current === null) return;
    showChapter(i);
    chapterEl.scrollTop = 0;
    if (reader.classList.contains('single')) reader.scrollTop = Math.min(reader.scrollTop, $('chapters').offsetTop);
    chapterEl.classList.remove('turning');
  }, still ? 0 : 330);
}
const readScroll = () => stage?.scroll(chapterEl.scrollTop + reader.scrollTop);
reader.addEventListener('scroll', readScroll, { passive: true });
chapterEl.addEventListener('scroll', readScroll, { passive: true });

// ---------- Open and close a book. The address changes too, so the back button closes it. ----------
function openBook(i) { if (current === null && (!stage || stage.has(i))) { history.pushState({ book: i }, '', '#' + books[i].id); enter(i); } }
function enter(i) {
  const b = books[i];
  if (scrollY !== i * step()) goTo(i, false);
  setFront(i);
  current = i;
  $('book-title').textContent = b.title;
  $('book-line').textContent = b.line;
  $('chapters').innerHTML = b.chapters.map((c) => `<button>${esc(c.name)}</button>`).join('');
  [...$('chapters').children].forEach((el, n) => { el.onclick = () => turnTo(n); });
  reader.scrollTop = chapterEl.scrollTop = 0;
  showChapter(0);
  chapterEl.classList.remove('turning');
  document.body.classList.add('reading');
  root.classList.add('locked');
  $('home').inert = true;
  if (stage) stage.open(i); else reveal(true);
}
function reveal(on) {
  if (reader.classList.contains('shown') === on) return;
  reader.classList.toggle('shown', on);
  reader.inert = !on;
  if (on) $('book-close').focus({ preventScroll: true });
}
if (stage) stage.onProgress = (t, target) => {
  reveal(target === 1 && t > .8);
  if (t === 0) left();
};
function left() { // the camera is back at the shelf
  current = null;
  document.body.classList.remove('reading');
  root.classList.remove('locked');
  $('home').inert = false;
  chapterEl.innerHTML = '';
  dock[front].focus({ preventScroll: true });
}
function leave() {
  if (current === null) return;
  clearTimeout(turning);
  reveal(false);
  if (stage) stage.close(); else left();
}
function closeBook() { if (history.state?.book !== undefined) history.back(); else { history.replaceState(null, '', location.pathname); leave(); } }
addEventListener('popstate', () => {
  const i = books.findIndex((b) => '#' + b.id === location.hash);
  if (i < 0) leave(); else if (current === null) enter(i);
});
$('book-close').onclick = closeBook;

addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]')) return; // dialogs handle their own Escape
  if (e.key === 'Escape' && current !== null) closeBook();
  const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!d) return;
  if (current === null) goTo(front + d);
  else if (reader.classList.contains('shown') && books[current].chapters[chapter + d]) turnTo(chapter + d);
});

// ---------- Dialogs: a piece of work grows out of its own thumbnail and shrinks back into it ----------
const viewer = $('viewer');
function animate(el, box, out) {
  const r = el.getBoundingClientRect();
  const at = `translate(${box.left + box.width / 2 - r.left - r.width / 2}px, ${box.top + box.height / 2 - r.top - r.height / 2}px) scale(${box.width / r.width})`;
  const frames = [{ transform: at, opacity: 0 }, { opacity: 1, offset: .35 }, { transform: 'none', opacity: 1 }];
  return el.animate(frames, { duration: still ? 1 : out ? 320 : 460, easing: 'cubic-bezier(.3, 0, .1, 1)', direction: out ? 'reverse' : 'normal', fill: 'both' });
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
const closeButton = '<button class="glass pill" data-shut autofocus>Close <kbd>Esc</kbd></button>';
function view(w, b, source) {
  const empty = !(w.image || w.video || w.youtube || w.code);
  viewer.innerHTML = `${w.code && !(w.image || w.video || w.youtube) ? '' : `<div class="thumb">${full(w, b.id)}</div>`}
    ${w.code ? `<pre><code>${esc(w.code)}</code></pre>` : ''}
    <div class="dialog-foot"><div><h3 id="viewer-title">${esc(w.title)}</h3><p>${esc(empty ? 'This piece is not on the site yet.' : w.note)}</p></div>${closeButton}</div>`;
  openDialog(viewer, source);
}
$('contact-open').onclick = (e) => {
  const rows = (title, html) => html ? `<h3>${title}</h3>${html}` : '';
  const links = [site.roblox && ['Roblox profile', site.roblox], site.x && ['X', site.x]].filter(Boolean);
  const any = site.discord || links.length;
  $('contact').innerHTML = `<h2 id="contact-title">Contact</h2>
    ${site.discord ? `<p class="handle">${discord}<b>${esc(site.discord)}</b></p>` : any ? '' : '<p>Contact details are being added.</p>'}
    ${site.availability ? `<p>${esc(site.availability)}</p>` : ''}
    ${rows('Prices', site.prices.map((p) => `<div class="row">${esc(p.what)}<span>${esc(p.price)}</span></div>`).join(''))}
    ${rows('Games I worked on', site.games.map((g) => `<a class="row" href="${link(g.link)}">${g.icon ? `<img src="${esc(g.icon)}" alt="">` : ''}${esc(g.name)}<span>${esc(g.role)}</span></a>`).join(''))}
    <p class="more">More ways to reach me will be added later.</p>
    <div class="links">${links.map(([n, u]) => `<a class="glass pill" href="${link(u)}">${n}</a>`).join('')}${closeButton}</div>`;
  openDialog($('contact'), e.currentTarget);
};

// ---------- Start ----------
let size = '';
function layout() {
  // Phones resize the window when the address bar hides; the canvas keeps the large size and does not jump
  const w = innerWidth, h = $('scene').clientHeight, vh = innerHeight;
  const spread = w / vh >= 1.12 && vh >= 560;
  reader.className = `${spread ? 'spread' : 'single'}${reader.classList.contains('shown') ? ' shown' : ''}`;
  if (size !== (size = `${w}x${h}`)) stage?.resize(w, h, spread);
  const r = spread && (stage?.pageRect() || { x: w * .03, y: vh * .03, w: w * .47, h: vh * .94 });
  if (r) for (const [k, v] of Object.entries({ sx: r.x, sy: r.y, pw: r.w, ph: r.h })) reader.style.setProperty('--' + k, v + 'px');
}
addEventListener('resize', () => { layout(); if (current === null) onScroll(); });
history.scrollRestoration = 'manual';
layout();
const first = Math.max(0, books.findIndex((b) => '#' + b.id === location.hash));
goTo(first, false);
onScroll();
if (stage) {
  await Promise.race([document.fonts.load('100px Caprasimo'), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
  await stage.build(() => { stage.shelf(first); $('scene').classList.add('ready'); });
}
if (location.hash === '#' + books[first].id && current === null) enter(first);
