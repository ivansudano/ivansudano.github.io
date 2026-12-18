(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const IG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" stroke="none"/></svg>';
const TT = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.6 2h-3.2v13.4a2.900 2.900 0 1 1-2.900-2.900c.3 0 .6 0 .8.100V9.300a6.200 6.200 0 1 0 5.300 6.100V8.600a7.800 7.800 0 0 0 4.400 1.400V6.800a4.600 4.600 0 0 1-4.400-4.800z"/></svg>';
const hdl = u => String(u || '').replace(/[?#].*$/, '').replace(/\/$/, '').split('/').pop().replace(/^@/, '');

let D = null, byId = {}, view = $('#view');

async function load() {
  const r = await fetch('data/photos.json', {cache: 'no-cache'});
  D = await r.json();
  byId = Object.fromEntries(D.photos.map(p => [p.id, p]));
}
const catPhotos = id => D.photos.filter(p => p.category === id);
const focusAttr = p => p && p.focus ? `style="--focus:${esc(p.focus)}"` : '';
const isLand = p => p.w / p.h >= 1.3;
const isPort = p => p.h / p.w >= 1.3;
const srcset = p => `${esc(p.thumb)} 800w, ${esc(p.src)} 2200w`;
const coverOf = (cat, sub) => sub ? (byId[sub.cover] || D.photos.find(x => x.category === cat.id && x.sub === sub.id)) : (byId[cat.cover] || catPhotos(cat.id)[0]);
const project = (catId, subId) => {
  const c = D.categories.find(x => x.id === catId); if (!c) return null;
  const s = (c.subs || []).find(x => x.id === subId); if (!s) return null;
  const list = D.photos.filter(p => p.category === catId && p.sub === subId);
  return list.length ? {c, s, list} : null;
};
const unique = a => [...new Set(a.filter(Boolean))];

/* ---------- intestazione ---------- */
function chrome() {
  const s = D.site;
  const cats = D.categories.filter(c => catPhotos(c.id).length);
  $('#menu').innerHTML = `<a href="#/" rel="home" data-ts-home aria-label="Home"><img src="logo.png" alt="Ivan Sudano" width="32" height="44"></a>` +
    cats.map(c => `<a href="#/c/${esc(c.id)}">${esc(c.name)}</a>`).join('') +
    `<a href="#/contatti">Contatti</a>`;
  $('#copy').textContent = `© ${new Date().getFullYear()} ${s.name === 'Ivan' ? 'Ivan Sudano' : s.name} · @${hdl(s.instagram)}`;
  $('#flinks').innerHTML = `<a class="t-link" href="${esc(s.instagram)}" target="_blank" rel="noopener">Instagram</a> &nbsp; <a class="t-link" href="${esc(s.tiktok)}" target="_blank" rel="noopener">TikTok</a>`;
  const m = document.createElement('script'); m.src = 'js/menu.js'; document.body.append(m);
}
function markNav(hash) {
  document.querySelectorAll('nav#menu a[href], nav#menu .ts-routes a[href]').forEach(a => {
    const h = a.getAttribute('href');
    if (h === hash) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}
const header = $('#top');
addEventListener('scroll', () => header.classList.toggle('solid', scrollY > 40), {passive: true});

/* ---------- comparsa e caricamento ---------- */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {rootMargin: '0px 0px -6% 0px'});
function arm(root) {
  root.querySelectorAll('.ph').forEach((el, i) => { el.style.transitionDelay = (i % 6) * 60 + 'ms'; io.observe(el); });
  root.querySelectorAll('img[data-ld]').forEach(img => {
    const done = () => img.classList.add('ld');
    img.complete && img.naturalWidth ? done() : img.addEventListener('load', done, {once: true});
  });
}

/* gruppi di foto apribili a schermo intero dalla home */
let groups = {};
const lbBtn = (g, i, p, extra = '') => `<button class="pic-btn" ${extra} data-g="${g}" data-i="${i}" aria-label="Apri: ${esc(p.title || 'foto')}" ${focusAttr(p)}><img src="${esc(p.thumb)}" srcset="${srcset(p)}" sizes="(max-width:760px) 90vw, 40vw" width="${p.w}" height="${p.h}" alt="${esc(p.title || '')}" loading="lazy" decoding="async"></button>`;
const fig = (g, i, p, cap = '', extra = '') => `<figure>${lbBtn(g, i, p, extra)}${cap ? `<figcaption class="cap">${esc(cap)}</figcaption>` : ''}</figure>`;

/* ---------- home ---------- */
function home() {
  const s = D.site;
  groups = {};
  const cats = D.categories.filter(c => catPhotos(c.id).length);

  // indice dei lavori
  const rows = cats.map((c, i) => {
    const p = coverOf(c);
    return `<li><a href="#/c/${esc(c.id)}" data-peek="${i}">${esc(c.name)}<img class="thumb" src="${esc(p.thumb)}" alt="" loading="lazy" ${focusAttr(p)}><small>${catPhotos(c.id).length} foto</small></a></li>`;
  }).join('') + `<li><a href="#/c/all" data-peek="-1">Tutte le foto<small>${D.photos.length} foto</small></a></li>`;
  const peekPics = cats.map(c => coverOf(c));

  // Monza GT Open
  const mz = project('macchine', 'monza-gt-open');
  let monza = '';
  if (mz) {
    groups.monza = mz.list;
    monza = `<section class="sec s-monza" id="monza"><div class="wrap sec-head"><div><h2>${esc(mz.s.name)}</h2><p class="lead">${esc(mz.s.description || '')}</p></div><a class="go t-link" href="#/c/macchine/monza-gt-open">Tutte le foto di ${esc(mz.s.name)}</a></div>
      <div class="rail" tabindex="0" role="region" aria-label="Foto di ${esc(mz.s.name)}">${mz.list.map((p, i) => fig('monza', i, p, (p.title || '').replace(/^Monza GT Open · /, ''))).join('')}</div></section>`;
  }

  // come ho scattato una foto
  const hp = byId[(s.how && s.how.photo) || 'macchine-18'];
  const HOW = (s.how && s.how.rows) || [['Fotocamera', 'Sony A5000'], ['Obiettivo', 'Tamron 70-300, attacco Canon'], ['Adattatore', 'K&F Concept, messa a fuoco manuale'], ['Tempo', '1/400'], ['ISO', '100']];
  let how = '';
  if (hp) {
    groups.how = [hp];
    how = `<section class="sec s-how" id="come"><div class="wrap how"><div>${lbBtn('how', 0, hp)}<span class="cap">${esc(hp.title || '')}</span></div>
      <div><h2>Come ho scattato questa foto</h2><dl>${HOW.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></div></div></section>`;
  }

  // cielo stellato
  const ns = project('natura', 'cielo-stellato');
  let night = '';
  if (ns) {
    const l = ns.list.slice(0, 3); groups.night = l;
    night = `<section class="sec s-night" id="cielo"><div class="wrap"><div class="sec-head"><div><h2>${esc(ns.s.name)}</h2><p class="lead">${esc(ns.s.description || '')}</p></div><a class="go t-link" href="#/c/natura/cielo-stellato">Tutte le foto di ${esc(ns.s.name)}</a></div>
      <div class="night">${l.map((p, i) => fig('night', i, p)).join('')}</div></div></section>`;
  }

  // ritratti
  const rp = catPhotos('ritratti').slice(0, 5);
  let portr = '';
  if (rp.length) {
    groups.portr = rp;
    const names = unique(rp.map(p => p.title)).join(', ');
    portr = `<section class="sec" id="ritratti"><div class="wrap"><div class="sec-head"><div><h2>Ritratti</h2>${names ? `<p class="lead">${esc(names)}</p>` : ''}</div><a class="go t-link" href="#/c/ritratti">Tutti i ritratti</a></div>
      <div class="portr">${rp.map((p, i) => fig('portr', i, p)).join('')}</div></div></section>`;
  }

  // città
  const ar = catPhotos('architettura'), st = catPhotos('street');
  const cp = [ar.find(isLand), ar.find(isPort), st.find(isLand), st.filter(isLand)[1]].filter(Boolean);
  let city = '';
  if (cp.length >= 2) {
    groups.city = cp;
    city = `<section class="sec" id="citta"><div class="wrap"><div class="sec-head"><div><h2>Città</h2></div><div class="cats-links"><a class="go t-link" href="#/c/architettura">Architettura</a><a class="go t-link" href="#/c/street">Street</a></div></div>
      <div class="city">${cp.map((p, i) => fig('city', i, p, '', `style="--ar:${p.w}/${p.h}"`)).join('')}</div></div></section>`;
  }

  view.innerHTML = `
  <section class="ts-salon" id="apertura">
    <div class="work"><div class="pic" aria-hidden="true"><img class="on" alt=""><img alt=""></div><span class="cred"></span></div>
    <h1 class="title"></h1>
    <div class="context"><p class="ctx"></p><div class="dots" role="tablist" aria-label="Presentazione"></div></div>
    <div class="other"><div class="pic" aria-hidden="true"><img class="on" alt=""><img alt=""></div></div>
  </section>
  <section class="sec" id="lavori"><div class="wrap"><div class="sec-head"><h2>Lavori</h2></div>
    <div class="idx"><ul>${rows}</ul><div class="peek" aria-hidden="true"><img class="on" alt="" ${focusAttr(peekPics[0])} src="${esc(peekPics[0].thumb)}"></div></div></div></section>
  ${monza}${how}${night}${portr}${city}
  <section class="sec s-contact" id="contatti"><div class="wrap contact">
    <div><h2>${esc(s.aboutTitle || "Dietro l'obiettivo")}</h2><p>${esc(s.about || '')}</p></div>
    <div class="links">
      <a href="${esc(s.instagram)}" target="_blank" rel="noopener"><span>Instagram<small>@${esc(hdl(s.instagram))}</small></span>${IG}</a>
      <a href="${esc(s.tiktok)}" target="_blank" rel="noopener"><span>TikTok<small>@${esc(hdl(s.tiktok))}</small></span>${TT}</a>
    </div></div></section>`;

  // indice: anteprima che cambia con il passaggio o il focus
  const peek = $('.peek img', view);
  view.querySelectorAll('[data-peek]').forEach(a => {
    const show = () => {
      const i = +a.dataset.peek, p = i < 0 ? peekPics[Math.floor(Math.random() * peekPics.length)] : peekPics[i];
      view.querySelectorAll('[data-peek]').forEach(x => x.classList.toggle('on', x === a));
      if (!p || peek.src.endsWith(p.thumb)) return;
      const f = new Image(); f.onload = () => { peek.classList.remove('on'); setTimeout(() => { peek.src = p.thumb; peek.style.setProperty('--focus', p.focus || '50% 50%'); peek.classList.add('on'); }, 160); }; f.src = p.thumb;
    };
    a.addEventListener('mouseenter', show); a.addEventListener('focus', show);
  });
  view.onclick = e => {
    const b = e.target.closest('[data-g]'); if (!b) return;
    cur = {list: groups[b.dataset.g] || [], label: ''}; openLB(+b.dataset.i);
  };
  startHero();
  document.title = `${s.name === 'Ivan' ? 'Ivan Sudano' : s.name} · Fotografia`;
  arm(view);
}

let cur = {list: [], label: ''};
function gallery(catId, subId, keepScroll) {
  const all = catId === 'all';
  const cat = all ? null : D.categories.find(c => c.id === catId);
  if (!all && !cat) return notFound();
  const grps = all ? D.categories.filter(c => catPhotos(c.id).length) : (cat.subs || []);
  const base = all ? D.photos : catPhotos(catId);
  const inGroup = p => !subId || (all ? p.category === subId : p.sub === subId);
  const list = base.filter(inGroup);
  const grp = grps.find(g => g.id === subId);
  const title = all ? 'Tutte le foto' : cat.name;
  const hrefFor = id => all ? `#/c/all${id ? '/' + id : ''}` : `#/c/${catId}${id ? '/' + id : ''}`;
  const cnt = g => all ? catPhotos(g.id).length : base.filter(p => p.sub === g.id).length;
  const chips = grps.length ? `<div class="chips"><a class="chip ${!subId ? 'on' : ''}" href="${hrefFor('')}">Tutte<sup>${base.length}</sup></a>` +
    grps.map(g => `<a class="chip ${subId === g.id ? 'on' : ''}" href="${hrefFor(g.id)}">${esc(g.name)}<sup>${cnt(g)}</sup></a>`).join('') + '</div>' : '<div style="height:28px"></div>';
  const subline = grp && grp.description ? grp.description : `${list.length} ${list.length === 1 ? 'fotografia' : 'fotografie'}`;
  const items = list.map((p, i) => `<button class="ph" data-i="${i}" style="aspect-ratio:${p.w}/${p.h};background:${esc(p.color)}" aria-label="${esc(p.title || 'Apri foto')}">
      <img data-ld src="${esc(p.thumb)}" width="${p.w}" height="${p.h}" alt="${esc(p.title || title)}" loading="lazy" decoding="async">${p.title ? `<span class="cap2">${esc(p.title)}</span>` : ''}</button>`).join('');
  const head = `<a class="back" href="#/">Torna al portfolio</a><h1>${esc(grp && !all ? grp.name : title)}</h1><p class="sub">${esc(subline)}</p>`;
  if (keepScroll && $('.page')) {
    $('.page .headblk').innerHTML = head + chips;
    $('.gallery').innerHTML = items || '<p class="empty">Nessuna foto ancora.</p>';
  } else {
    view.innerHTML = `<section class="page fade-view"><div class="wrap"><div class="headblk">${head}${chips}</div><div class="gallery">${items || '<p class="empty">Nessuna foto ancora.</p>'}</div></div></section>`;
  }
  cur = {list, label: title};
  view.onclick = e => { const b = e.target.closest('.ph'); if (b) openLB(+b.dataset.i); };
  document.title = `${grp && !all ? grp.name + ' · ' : ''}${title} · ${D.site.name === 'Ivan' ? 'Ivan Sudano' : D.site.name}`;
  arm(view);
}
function notFound() {
  view.innerHTML = `<section class="page"><div class="wrap"><h1>Pagina non trovata</h1><p class="sub"><a class="t-link" href="#/">Torna alla home</a></p></div></section>`;
}

/* ---------- apertura: foto e testi che cambiano da soli ---------- */
const HERO_TEXTS = [
  'Ivan Sudano | Fotografo, classe 2005.',
  'Fotografo dal 2022 | Da {anni} anni scatto ogni volta che posso.',
  'Auto, ritratti, natura e urban | Con qualche scatto di architettura.',
  'Monza GT Open | Ho fotografato le gare da bordo pista. | monza-gt-open',
  'Lavoriamo insieme? | Scrivimi su Instagram per shooting e collaborazioni.'
];
let heroTimer = null, heroStop = null;
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };
function stopHero() { clearTimeout(heroTimer); heroTimer = null; if (heroStop) { heroStop(); heroStop = null; } }
function startHero() {
  const root = $('.ts-salon'); if (!root) return;
  const s = D.site;
  const anni = Math.max(1, new Date().getFullYear() - 2022);
  const lines = (Array.isArray(s.heroTexts) && s.heroTexts.length ? s.heroTexts : HERO_TEXTS).map(t => {
    const [h = '', p = '', tag = ''] = String(t).split('|').map(x => x.replace(/\{anni\}/g, anni).trim());
    return {h, p, tag};
  });
  // se il testo e' legato a una categoria o a un progetto (terzo campo) escono solo le sue foto
  const bags = {};
  const base = tag => { const a = tag ? D.photos.filter(p => p.category === tag || p.sub === tag) : D.photos; return a.length ? a : D.photos; };
  const pick = (kind, tag, avoid) => {
    const k = kind + '|' + (tag || '*');
    if (!bags[k] || !bags[k].length) {
      const all = base(tag), ok = kind === 'work' ? all.filter(isLand) : all.filter(isPort);
      const fallback = kind === 'work' ? all : D.photos.filter(isPort);
      bags[k] = shuffle(ok.length ? ok : fallback);
    }
    let p = bags[k].pop();
    if (p && avoid && p.id === avoid.id && bags[k].length) { const q = bags[k].pop(); bags[k].unshift(p); p = q; }
    return p;
  };
  const w = [...root.querySelectorAll('.work .pic img')], o = [...root.querySelectorAll('.other .pic img')];
  const h1 = $('.title', root), ctx = $('.context .ctx', root), dots = $('.dots', root), cred = $('.cred', root), blocks = [h1, $('.context', root), cred];
  let cw = 0, co = 0, ti = 0, curW = null, curO = null;
  const setImg = (el, p) => { el.src = p.src; el.alt = ''; };
  const setCred = p => {
    const c = D.categories.find(x => x.id === p.category), sub = c && (c.subs || []).find(x => x.id === p.sub);
    const href = `#/c/${p.category}${p.sub ? '/' + p.sub : ''}`;
    cred.innerHTML = `<a class="t-link" href="${esc(href)}">${esc(p.title || (c && c.name) || '')}</a>`;
  };
  const setText = i => { h1.textContent = lines[i].h; ctx.textContent = lines[i].p; dots.querySelectorAll('button').forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-selected', k === i); }); };
  dots.innerHTML = lines.length > 1 ? lines.map((l, i) => `<button role="tab" aria-label="${esc(l.h)}"></button>`).join('') : '';
  curW = pick('work', lines[0].tag); curO = pick('other', lines[0].tag);
  setImg(w[0], curW); setImg(o[0], curO); setText(0); setCred(curW);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const secs = Math.min(30, Math.max(4, Number(s.heroSeconds) || 8));
  let visible = true;
  const step = next => {
    next = next ?? (ti + 1) % lines.length;
    const pw = pick('work', lines[next].tag, curW), po = pick('other', lines[next].tag, curO);
    let n = 0;
    const go = () => {
      if (++n < 2) return;
      setImg(w[1 - cw], pw); setImg(o[1 - co], po);
      w[1 - cw].classList.add('on'); w[cw].classList.remove('on'); cw = 1 - cw;
      o[1 - co].classList.add('on'); o[co].classList.remove('on'); co = 1 - co;
      curW = pw; curO = po;
      blocks.forEach(b => b.classList.add('out'));
      setTimeout(() => { ti = next; setText(ti); setCred(pw); blocks.forEach(b => b.classList.remove('out')); }, 450);
    };
    [pw, po].forEach(p => { const im = new Image(); im.onload = im.onerror = go; im.src = p.src; });
  };
  const loop = () => { heroTimer = setTimeout(() => { if (visible && !document.hidden) step(); loop(); }, secs * 1000); };
  dots.onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = [...dots.children].indexOf(b); clearTimeout(heroTimer); step(i); if (!reduce) loop(); };
  const io2 = new IntersectionObserver(es => { visible = es[0].isIntersecting; }, {threshold: .2}); io2.observe(root);
  heroStop = () => io2.disconnect();
  if (!reduce) loop();
}

/* ---------- percorsi ---------- */
let lastCat = null;
function route() {
  stopHero();
  if (lbOpen()) closeLB(true);
  const h = location.hash || '#/';
  const parts = h.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  markNav(parts[0] === 'c' ? `#/c/${parts[1]}` : parts[0] === 'contatti' ? '#/contatti' : '#/');
  if (parts[0] === 'c' && parts[1]) {
    const same = lastCat === parts[1] && $('.page');
    gallery(parts[1], parts[2], !!same);
    if (!same) scrollTo(0, 0);
    lastCat = parts[1];
  } else if (parts[0] === 'contatti') {
    const had = lastCat === null && $('#contatti');
    lastCat = null; if (!had) home();
    $('#contatti').scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
  } else { lastCat = null; home(); scrollTo(0, 0); }
}
addEventListener('hashchange', route);

/* ---------- schermo intero ---------- */
const lb = $('#lb'), img = $('#lbimg'), stage = $('#lbstage');
let idx = 0, pushed = false, tok = 0;
const lbOpen = () => lb.classList.contains('open');
function show(i, dir = 0) {
  const L = cur.list; if (!L.length) return;
  idx = (i + L.length) % L.length;
  const p = L[idx], my = ++tok;
  $('#lbcnt').textContent = L.length > 1 ? `${idx + 1} / ${L.length}` : '';
  $('#lbttl').textContent = p.title || '';
  $('#lbcat').textContent = (D.categories.find(c => c.id === p.category) || {}).name || '';
  img.alt = p.title || '';
  lb.classList.add('loading');
  img.style.opacity = 0; img.classList.add('drag'); img.style.transform = dir ? `translateX(${dir * 60}px)` : 'none';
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
// scorrimento: di lato cambia foto, verso il basso chiude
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

/* ---------- card dell'ultimo post Instagram: compare, resta un po' e scompare ---------- */
function igCard() {
  const ip = (D.site || {}).igPost || {};
  const p = byId[ip.photo];
  let host = ''; try { host = new URL(ip.url).hostname; } catch {}
  if (!ip.enabled || !p || !/(^|\.)instagram\.com$/.test(host)) return;
  try { if (sessionStorage.getItem('igcard') === (ip.url + p.id)) return; } catch {}
  const el = document.createElement('div'); el.className = 'igc'; el.setAttribute('role', 'complementary'); el.setAttribute('aria-label', 'Ultimo post su Instagram');
  el.innerHTML = `<a class="cv" href="${esc(ip.url)}" target="_blank" rel="noopener"><img src="${esc(p.thumb)}" alt=""><span class="tx"><span class="t">${IG} Ultimo post</span><span class="cp">${esc(ip.caption || 'Guarda il mio ultimo post su Instagram')}</span><span class="go">Apri su Instagram</span></span></a><button class="x" aria-label="Chiudi">×</button><i class="bar"></i>`;
  document.body.append(el);
  const hide = () => { el.classList.remove('show'); try { sessionStorage.setItem('igcard', ip.url + p.id); } catch {} setTimeout(() => el.remove(), 900); };
  el.querySelector('.x').onclick = hide;
  el.querySelector('.bar').addEventListener('animationend', hide);
  setTimeout(() => requestAnimationFrame(() => el.classList.add('show')), 3500);
}

/* ---------- protezione base contro il salvataggio delle foto ---------- */
document.addEventListener('contextmenu', e => { if (e.target.closest('img,.ph,.pic,.pic-btn,.peek,.lb')) e.preventDefault(); });
document.addEventListener('dragstart', e => { if (e.target.tagName === 'IMG') e.preventDefault(); });

/* ---------- avvio ---------- */
load().then(() => { chrome(); route(); igCard(); }).catch(err => {
  view.innerHTML = '<section class="page"><div class="wrap"><h1>Non si carica</h1><p class="sub">Non riesco a caricare le foto. Riprova tra poco.</p></div></section>'; console.error(err);
});
})();
