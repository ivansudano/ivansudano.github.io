(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const IG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" stroke="none"/></svg>';
const hdl = u => String(u || '').replace(/[?#].*$/, '').replace(/\/$/, '').split('/').pop().replace(/^@/, '');

let D = null, byId = {}, G = {}, view = $('#view');

async function load() {
  const r = await fetch('data/photos.json', {cache: 'no-cache'});
  D = await r.json();
  byId = Object.fromEntries(D.photos.map(p => [p.id, p]));
}
const catPhotos = id => D.photos.filter(p => p.category === id);
const subPhotos = (c, sb) => D.photos.filter(p => p.category === c.id && p.sub === sb.id);
const coverOf = (cat, sub) => {
  if (sub) return byId[sub.cover] || subPhotos(cat, sub)[0];
  return byId[cat.cover] || catPhotos(cat.id)[0];
};
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const nFoto = n => plural(n, 'foto', 'foto');

/* ---------- immagini ---------- */
const tw = p => Math.round(p.w >= p.h ? 800 : 800 * p.w / p.h);
const pimg = (p, sizes, eager) =>
  `<img src="${esc(p.thumb)}" srcset="${esc(p.thumb)} ${tw(p)}w, ${esc(p.src)} ${p.w}w" sizes="${sizes}" width="${p.w}" height="${p.h}" alt="${esc(p.title || '')}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" style="--focus:${esc(p.focus || '50% 50%')}">`;
const grp = (name, list) => (G[name] = list);
// Una foto che si apre a schermo intero. g = nome del gruppo, i = posizione nel gruppo.
const fig = (p, g, i, sizes, {cap = true, cls = ''} = {}) =>
  `<figure class="fig rv ${cls}"><button class="pic" data-g="${g}" data-i="${i}" style="aspect-ratio:${p.w}/${p.h};background:${esc(p.color)}" aria-label="Apri la foto${p.title ? ': ' + esc(p.title) : ''}">${pimg(p, sizes)}</button>${cap && p.title ? `<figcaption>${esc(p.title)}</figcaption>` : ''}</figure>`;
const figs = (g, list, sizes, opt) => grp(g, list) && list.map((p, i) => fig(p, g, i, sizes, opt)).join('');
const more = (href, label) => `<a class="more rv" href="${href}">${esc(label)}<span aria-hidden="true"> →</span></a>`;
const stripName = t => String(t || '').replace(/^.*·\s*/, '');

/* ---------- chrome ---------- */
function chrome() {
  const s = D.site;
  const full = s.fullName || 'Ivan Sudano';
  const links = [`<a href="#/" rel="home">${esc(full)}</a>`,
    ...D.categories.filter(c => catPhotos(c.id).length).map(c => `<a href="#/c/${esc(c.id)}">${esc(c.name)}</a>`),
    `<a href="${esc(s.instagram)}" target="_blank" rel="noopener" data-ts-keep>Instagram</a>`];
  $('#menu').innerHTML = links.join('');
  $('#copy').textContent = `© ${new Date().getFullYear()} ${full}`;
  $('#flinks').innerHTML = `<a href="${esc(s.instagram)}" target="_blank" rel="noopener">Instagram @${esc(hdl(s.instagram))}</a>${s.tiktok ? ` <a href="${esc(s.tiktok)}" target="_blank" rel="noopener">TikTok</a>` : ''}`;
  const m = document.createElement('script'); m.src = 'js/menu.js?v=12'; document.body.append(m);
}
function markNav(hash) {
  document.querySelectorAll('nav[data-ts-menu] a[href^="#/"]').forEach(a => {
    const h = a.getAttribute('href');
    if (h !== '#/' && hash.startsWith(h)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}

/* ---------- comparsa ---------- */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {rootMargin: '0px 0px -6% 0px'});
function arm(root) {
  root.querySelectorAll('.rv, .ph').forEach(el => io.observe(el));
  root.querySelectorAll('.pic img').forEach(im => {
    const done = () => im.classList.add('ld');
    im.complete && im.naturalWidth ? done() : im.addEventListener('load', done, {once: true});
  });
}

/* ---------- home ---------- */
function opening() {
  const s = D.site;
  const p = byId[s.hero] || D.photos[0];
  const [first, ...rest] = (s.fullName || 'Ivan Sudano').split(' ');
  const ig = s.instagram;
  grp('hero', [p]);
  return `<section class="open">
    <h1 class="title ts-title">${esc(first)}${rest.length ? `<br>${esc(rest.join(' '))}` : ''}</h1>
    <p class="context">${esc(s.tagline || '')}</p>
    <div class="work"><button class="pic" data-g="hero" data-i="0" style="aspect-ratio:${p.w}/${p.h};background:${esc(p.color)}" aria-label="Apri la foto: ${esc(p.title || '')}">${pimg(p, '(max-width:760px) 100vw, 58vw', true)}</button>${p.title ? `<p class="credit">${esc(p.title)}</p>` : ''}</div>
    <div class="action"><a class="ts-button" href="#lavori" data-scroll>Guarda i lavori</a><a class="plain" href="${esc(ig)}" target="_blank" rel="noopener">Scrivimi su Instagram</a></div>
  </section>`;
}

// Serie con nome (sub): una riga di foto da scorrere di lato.
function strip(c, sb, id) {
  const l = subPhotos(c, sb); if (!l.length) return '';
  return `<section class="sec strip" ${id ? `id="${id}"` : ''}>
    <header class="sh"><h2 class="ts-title rv">${esc(sb.name)}</h2>${sb.description ? `<p class="rv">${esc(sb.description)}</p>` : ''}</header>
    <div class="rail" tabindex="0" role="group" aria-label="${esc(sb.name)}: foto da scorrere">${figs('s-' + sb.id, l, '(max-width:760px) 82vw, 46vw', {})}</div>
    <div class="sh">${more(`#/c/${c.id}/${sb.id}`, `Tutte le foto di ${sb.name} (${l.length})`)}</div></section>`;
}

// Cielo stellato: tre foto verticali, quella centrale piu' grande.
function sky(c, sb) {
  const l = subPhotos(c, sb); if (!l.length) return '';
  const mid = l.length > 1 ? [l[1], l[0], ...l.slice(2)] : l;
  return `<section class="sec sky">
    <header class="sh"><h2 class="ts-title rv">${esc(sb.name)}</h2>${sb.description ? `<p class="rv">${esc(sb.description)}</p>` : ''}</header>
    <div class="skyrow">${figs('s-' + sb.id, mid, '(max-width:760px) 90vw, 40vw', {cap: false})}</div>
    <div class="sh">${more(`#/c/${c.id}/${sb.id}`, `Tutte le foto del cielo stellato (${l.length})`)}</div></section>`;
}

// Stessa macchina, due distanze: la foto piu' larga e quella piu' stretta della stessa auto.
function compare() {
  const groups = {};
  D.photos.filter(p => p.category === 'macchine' && p.sub === '' && p.title).forEach(p => (groups[p.title] ||= []).push(p));
  const best = Object.entries(groups).sort((a, b) => b[1].length - a[1].length)[0];
  if (!best || best[1].length < 2) return '';
  const l = best[1].slice().sort((a, b) => b.w / b.h - a.w / a.h);
  const wide = l[0], tall = l[l.length - 1];
  grp('cmp', [wide, tall]);
  return `<section class="sec cmp">
    <header class="sh"><h2 class="ts-title rv">Una macchina, due distanze</h2><p class="rv">${esc(best[0])}: l’auto intera nella strada e un dettaglio del muso.</p></header>
    <div class="cmprow">${fig(wide, 'cmp', 0, '(max-width:760px) 100vw, 62vw', {cap: false, cls: 'a'})}${fig(tall, 'cmp', 1, '(max-width:760px) 70vw, 30vw', {cap: false, cls: 'b'})}</div>
    <div class="sh">${more('#/c/macchine', `Tutte le macchine (${catPhotos('macchine').length})`)}</div></section>`;
}

function portraits(c) {
  const l = catPhotos(c.id).filter(p => !p.sub); if (l.length < 2) return '';
  const big = l[2] || l[0], small = l.find(p => p !== big);
  grp('rit', [big, small]);
  const who = (l.find(p => p.title) || {}).title;
  return `<section class="sec port">
    <header class="sh"><h2 class="ts-title rv">${esc(c.name)}</h2><p class="rv">${esc(who ? `${plural(l.length, 'scatto', 'scatti')} con ${who}.` : `${plural(l.length, 'scatto', 'scatti')}.`)}</p></header>
    <div class="portrow">${fig(big, 'rit', 0, '(max-width:760px) 80vw, 36vw', {cap: false, cls: 'a'})}${fig(small, 'rit', 1, '(max-width:760px) 60vw, 24vw', {cap: false, cls: 'b'})}</div>
    <div class="sh">${more(`#/c/${c.id}`, `Tutti i ritratti (${l.length})`)}</div></section>`;
}

// Natura: mosaico con foto di misure diverse.
function nature(c) {
  const l = catPhotos(c.id).filter(p => !p.sub && p.category === c.id && !/^macchine/.test(p.id));
  if (l.length < 3) return '';
  const wide = l.filter(p => p.w / p.h > 1.2), tall = l.filter(p => p.w / p.h <= 1.2);
  const pick = [wide[0], tall[0], tall[1], wide[1], tall[2], wide[2]].filter(Boolean);
  const names = ['n1', 'n2', 'n3', 'n4', 'n5', 'n6'];
  grp('nat', pick);
  return `<section class="sec nat">
    <header class="sh"><h2 class="ts-title rv">${esc(c.name)}</h2><p class="rv">Montagna, bosco e acqua, con la luce che c’è.</p></header>
    <div class="mosaic">${pick.map((p, i) => fig(p, 'nat', i, i % 3 === 0 ? '(max-width:760px) 100vw, 56vw' : '(max-width:760px) 50vw, 28vw', {cap: false, cls: names[i]})).join('')}</div>
    <div class="sh">${more(`#/c/${c.id}`, `Tutte le foto di natura (${catPhotos(c.id).length})`)}</div></section>`;
}

// Architettura: colonne sfalsate.
function architecture(c) {
  const l = catPhotos(c.id); if (l.length < 3) return '';
  const tall = l.filter(p => p.h > p.w), pick = (tall.length >= 4 ? tall : l).slice(0, 4);
  grp('arc', pick);
  return `<section class="sec arch">
    <header class="sh"><h2 class="ts-title rv">${esc(c.name)}</h2><p class="rv">Barcellona, Londra e le linee che si incontrano.</p></header>
    <div class="archrow">${figs('arc', pick, '(max-width:760px) 46vw, 23vw', {})}</div>
    <div class="sh">${more(`#/c/${c.id}`, `Tutta l’architettura (${l.length})`)}</div></section>`;
}

// Street: foto larghe, una sotto l'altra con ritmo diverso.
function street(c) {
  const l = catPhotos(c.id); if (!l.length) return '';
  grp('str', l);
  return `<section class="sec str">
    <header class="sh"><h2 class="ts-title rv">${esc(c.name)}</h2><p class="rv">Persone in movimento, luci di notte, musei in bianco e nero.</p></header>
    <div class="strrow">${l.map((p, i) => fig(p, 'str', i, '(max-width:760px) 100vw, 50vw', {cap: false, cls: 's' + (i % 4)})).join('')}</div>
    <div class="sh">${more(`#/c/${c.id}`, `Tutte le foto street (${l.length})`)}</div></section>`;
}

function generic(c) {
  const l = catPhotos(c.id).filter(p => !p.sub).slice(0, 4); if (!l.length) return '';
  return `<section class="sec gen"><header class="sh"><h2 class="ts-title rv">${esc(c.name)}</h2></header>
    <div class="genrow">${figs('g-' + c.id, l, '(max-width:760px) 50vw, 25vw', {})}</div>
    <div class="sh">${more(`#/c/${c.id}`, `Tutte le foto di ${c.name} (${catPhotos(c.id).length})`)}</div></section>`;
}

function indexList() {
  const rows = [];
  D.categories.forEach(c => {
    const n = catPhotos(c.id).length; if (!n) return;
    rows.push({href: `#/c/${c.id}`, name: c.name, n, p: coverOf(c), sub: false});
    (c.subs || []).forEach(sb => { const l = subPhotos(c, sb); if (l.length) rows.push({href: `#/c/${c.id}/${sb.id}`, name: sb.name, n: l.length, p: coverOf(c, sb), sub: true}); });
  });
  rows.push({href: '#/c/all', name: 'Tutte le foto', n: D.photos.length, p: null, sub: false});
  return `<section class="sec index" id="indice"><header class="sh"><h2 class="ts-title rv">Tutti i lavori</h2><p class="rv">Per nome, con il numero di foto.</p></header>
    <ul class="list">${rows.map(r => `<li class="rv"><a class="row${r.sub ? ' sub' : ''}" href="${r.href}"><span class="nm ts-title">${esc(r.name)}</span><span class="ct">${nFoto(r.n)}</span>${r.p ? `<img src="${esc(r.p.thumb)}" alt="" width="${Math.round(56 * r.p.w / r.p.h)}" height="56" loading="lazy">` : '<span class="nothumb"></span>'}</a></li>`).join('')}</ul></section>`;
}

function about() {
  const s = D.site;
  return `<section class="sec about" id="chi-sono"><div class="ab">
    <h2 class="ts-title rv">${esc(s.aboutTitle || 'Dietro l’obiettivo')}</h2>
    <div class="rv"><p class="big">${esc(s.about || '')}</p><p class="facts">${esc(s.facts || 'Classe 2005. Fotografo dal 2022.')}</p></div></div></section>`;
}
function contact() {
  const s = D.site;
  return `<section class="sec contact" id="contatti"><div class="ab">
    <h2 class="ts-title rv">Lavoriamo insieme?</h2>
    <div class="rv"><p class="big">Scrivimi su Instagram per shooting e collaborazioni.</p>
    <p class="act"><a class="ts-button" href="${esc(s.instagram)}" target="_blank" rel="noopener">@${esc(hdl(s.instagram))}</a>${s.tiktok ? `<a class="plain" href="${esc(s.tiktok)}" target="_blank" rel="noopener">TikTok @${esc(hdl(s.tiktok))}</a>` : ''}</p></div></div></section>`;
}

function home() {
  G = {};
  const s = D.site;
  const cats = D.categories;
  const out = [opening()];
  // Progetti (sub) e categorie nell'ordine delle serie del sito.
  const monza = [];
  cats.forEach(c => (c.subs || []).forEach(sb => { if (sb.id !== 'cielo-stellato') monza.push([c, sb]); }));
  monza.forEach(([c, sb], i) => out.push(strip(c, sb, i === 0 ? 'lavori' : '')));
  if (!monza.length) out.push('<span id="lavori"></span>');
  out.push(compare());
  const find = id => cats.find(c => c.id === id);
  const done = new Set(['macchine']);
  const rit = find('ritratti'); if (rit) { out.push(portraits(rit)); done.add('ritratti'); }
  const nat = find('natura'); if (nat) { const sb = (nat.subs || []).find(x => x.id === 'cielo-stellato'); if (sb) out.push(sky(nat, sb)); out.push(nature(nat)); done.add('natura'); }
  const arc = find('architettura'); if (arc) { out.push(architecture(arc)); done.add('architettura'); }
  const str = find('street'); if (str) { out.push(street(str)); done.add('street'); }
  cats.filter(c => !done.has(c.id)).forEach(c => out.push(generic(c)));
  out.push(indexList(), about(), contact());
  view.innerHTML = out.join('');
  const sc = view.querySelector('[data-scroll]');
  if (sc) sc.onclick = e => { e.preventDefault(); ($('#lavori') || $('#indice')).scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'}); };
  document.title = `${s.fullName || 'Ivan Sudano'} · Fotografia`;
  arm(view);
}

/* ---------- pagina di una categoria ---------- */
let cur = {list: [], label: ''};
function gallery(catId, subId, keepScroll) {
  const all = catId === 'all';
  const cat = all ? null : D.categories.find(c => c.id === catId);
  if (!all && !cat) return notFound();
  const groups = all ? D.categories.filter(c => catPhotos(c.id).length) : (cat.subs || []);
  const base = all ? D.photos : catPhotos(catId);
  const inGroup = p => !subId || (all ? p.category === subId : p.sub === subId);
  const list = base.filter(inGroup);
  const grpSel = groups.find(g => g.id === subId);
  const title = all ? 'Tutte le foto' : cat.name;
  const hrefFor = id => all ? `#/c/all${id ? '/' + id : ''}` : `#/c/${catId}${id ? '/' + id : ''}`;
  const cnt = g => all ? catPhotos(g.id).length : base.filter(p => p.sub === g.id).length;
  const chips = groups.length ? `<div class="chips"><a class="chip ${!subId ? 'on' : ''}" href="${hrefFor('')}">Tutte <span>${base.length}</span></a>` +
    groups.map(g => `<a class="chip ${subId === g.id ? 'on' : ''}" href="${hrefFor(g.id)}">${esc(g.name)} <span>${cnt(g)}</span></a>`).join('') + '</div>' : '';
  const subline = grpSel && grpSel.description ? grpSel.description : `${nFoto(list.length)}`;
  grp('gal', list);
  const items = list.map((p, i) => `<button class="pic ph" data-g="gal" data-i="${i}" style="aspect-ratio:${p.w}/${p.h};background:${esc(p.color)}" aria-label="${esc(p.title || 'Apri foto')}">${pimg(p, '(max-width:760px) 50vw, 33vw')}${p.title ? `<span class="cap">${esc(p.title)}</span>` : ''}</button>`).join('');
  const head = `<a class="back" href="#/">← Portfolio</a><h1 class="ts-title">${esc(grpSel && !all ? grpSel.name : title)}</h1><p class="sub">${esc(subline)}</p>`;
  if (keepScroll && $('.page')) {
    $('.page .headblk').innerHTML = head + chips;
    $('.gallery').innerHTML = items || '<p class="empty">Nessuna foto ancora.</p>';
  } else {
    view.innerHTML = `<section class="page fade-view"><div class="headblk">${head}${chips}</div><div class="gallery">${items || '<p class="empty">Nessuna foto ancora.</p>'}</div></section>`;
  }
  cur = {list, label: title};
  document.title = `${grpSel && !all ? grpSel.name + ' · ' : ''}${title} · ${D.site.fullName || 'Ivan Sudano'}`;
  arm(view);
}
function notFound() {
  view.innerHTML = `<section class="page"><div class="headblk"><h1 class="ts-title">Pagina non trovata</h1><p class="sub"><a href="#/">Torna alla home</a></p></div></section>`;
}

view.addEventListener('click', e => {
  const b = e.target.closest('.pic'); if (!b || !G[b.dataset.g]) return;
  cur = {list: G[b.dataset.g], label: ''};
  openLB(+b.dataset.i);
});

/* ---------- router ---------- */
let lastCat = null;
function route() {
  if (lbOpen()) closeLB(true);
  const h = location.hash || '#/';
  const parts = h.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  markNav(parts[0] === 'c' ? `#/c/${parts[1]}` : '#/');
  if (parts[0] === 'c' && parts[1]) {
    const same = lastCat === parts[1] && $('.page');
    gallery(parts[1], parts[2], !!same);
    if (!same) scrollTo(0, 0);
    lastCat = parts[1];
  } else { lastCat = null; home(); scrollTo(0, 0); }
}
addEventListener('hashchange', route);

/* ---------- lightbox ---------- */
const lb = $('#lb'), img = $('#lbimg'), stage = $('#lbstage');
let idx = 0, pushed = false, tok = 0;
const lbOpen = () => lb.classList.contains('open');
function show(i, dir = 0) {
  const L = cur.list; if (!L.length) return;
  idx = (i + L.length) % L.length;
  const p = L[idx], my = ++tok;
  $('#lbcnt').textContent = `${idx + 1} / ${L.length}`;
  $('#lbttl').textContent = p.title || '';
  $('#lbcat').textContent = (D.categories.find(c => c.id === p.category) || {}).name || '';
  img.alt = p.title || '';
  lb.classList.add('loading');
  img.style.opacity = .0; img.classList.add('drag'); img.style.transform = dir ? `translateX(${dir * 60}px)` : 'none';
  const f = new Image(); f.decoding = 'async';
  f.onload = () => { if (my !== tok) return; img.src = p.src; lb.classList.remove('loading'); requestAnimationFrame(() => { img.classList.remove('drag'); img.style.opacity = 1; img.style.transform = 'none'; }); };
  f.onerror = f.onload;
  f.src = p.src;
  [1, -1].forEach(d => { const q = L[(idx + d + L.length) % L.length]; if (q) { const pre = new Image(); pre.src = q.src; } });
}
function openLB(i) {
  lb.classList.add('open'); document.body.classList.add('lock');
  history.pushState({lb: 1}, ''); pushed = true;
  show(i); $('#lbclose').focus({preventScroll: true});
}
function closeLB(fromRoute) {
  lb.classList.remove('open'); document.body.classList.remove('lock'); img.removeAttribute('src');
  if (pushed && !fromRoute) { pushed = false; history.back(); } else pushed = false;
}
addEventListener('popstate', () => { if (lbOpen()) { pushed = false; closeLB(true); } });
$('#lbclose').onclick = () => closeLB();
$('#lbprev').onclick = () => show(idx - 1, -1);
$('#lbnext').onclick = () => show(idx + 1, 1);
addEventListener('keydown', e => {
  if (!lbOpen()) return;
  if (e.key === 'Escape') closeLB(); else if (e.key === 'ArrowLeft') show(idx - 1, -1); else if (e.key === 'ArrowRight') show(idx + 1, 1);
});
// swipe: orizzontale = cambia foto, verso il basso = chiudi
let sx = 0, sy = 0, dx = 0, dy = 0, drag = false;
stage.addEventListener('pointerdown', e => { drag = true; sx = e.clientX; sy = e.clientY; dx = dy = 0; img.classList.add('drag'); stage.setPointerCapture(e.pointerId); });
stage.addEventListener('pointermove', e => {
  if (!drag) return; dx = e.clientX - sx; dy = e.clientY - sy;
  if (Math.abs(dx) > Math.abs(dy)) img.style.transform = `translateX(${dx}px)`;
  else { img.style.transform = `translateY(${Math.max(0, dy)}px) scale(${1 - Math.min(Math.max(dy, 0) / 900, .2)})`; img.style.opacity = 1 - Math.min(Math.max(dy, 0) / 500, .6); }
});
const end = () => {
  if (!drag) return; drag = false; img.classList.remove('drag');
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) show(idx + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  else if (dy > 110) closeLB();
  else { img.style.transform = 'none'; img.style.opacity = 1; }
};
stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
stage.addEventListener('click', e => { if (e.target === stage && Math.abs(dx) < 5) closeLB(); });


/* ---------- card "ultimo post Instagram": compare, resta un po' e scompare ---------- */
function igCard() {
  const ip = (D.site || {}).igPost || {};
  const p = byId[ip.photo];
  let host = ''; try { host = new URL(ip.url).hostname; } catch {}
  if (!ip.enabled || !p || !/(^|\.)instagram\.com$/.test(host)) return;
  try { if (sessionStorage.getItem('igcard') === (ip.url + p.id)) return; } catch {}
  const el = document.createElement('div'); el.className = 'igc'; el.setAttribute('role', 'complementary'); el.setAttribute('aria-label', 'Ultimo post su Instagram');
  el.innerHTML = `<a class="cv" href="${esc(ip.url)}" target="_blank" rel="noopener"><img src="${esc(p.thumb)}" alt=""><span class="tx"><span class="t">${IG} Ultimo post</span><span class="cp">${esc(ip.caption || 'Guarda il mio ultimo post su Instagram')}</span><span class="go">Apri su Instagram →</span></span></a><button class="x" aria-label="Chiudi">×</button><i class="bar"></i>`;
  document.body.append(el);
  const hide = () => { el.classList.remove('show'); try { sessionStorage.setItem('igcard', ip.url + p.id); } catch {} setTimeout(() => el.remove(), 900); };
  el.querySelector('.x').onclick = hide;
  el.querySelector('.bar').addEventListener('animationend', hide);
  setTimeout(() => requestAnimationFrame(() => el.classList.add('show')), 3500);
}


/* ---------- protezione base contro il salvataggio delle foto ---------- */
document.addEventListener('contextmenu', e => { if (e.target.closest('img,.pic,.lb')) e.preventDefault(); });
document.addEventListener('dragstart', e => { if (e.target.tagName === 'IMG') e.preventDefault(); });

/* ---------- start ---------- */
load().then(() => { chrome(); route(); igCard(); }).catch(err => {
  view.innerHTML = '<section class="page"><div class="headblk"><h1 class="ts-title">Ops</h1><p class="sub">Non riesco a caricare le foto. Riprova tra poco.</p></div></section>'; console.error(err);
});
})();
