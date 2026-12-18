(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hdl = u => String(u || '').replace(/[?#].*$/, '').replace(/\/$/, '').split('/').pop().replace(/^@/, '');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;

let D = null, byId = {}, G = {}, view = $('#view'), timers = [];
async function load() {
  const r = await fetch('data/photos.json', {cache: 'no-cache'});
  D = await r.json();
  byId = Object.fromEntries(D.photos.map(p => [p.id, p]));
}
const catPhotos = id => D.photos.filter(p => p.category === id);
const coverOf = c => byId[c.cover] || catPhotos(c.id)[0];
const nFoto = n => `${n} foto`;
const tw = p => Math.round(p.w >= p.h ? 800 : 800 * p.w / p.h);
const pimg = (p, sizes) =>
  `<img src="${esc(p.thumb)}" srcset="${esc(p.thumb)} ${tw(p)}w, ${esc(p.src)} ${p.w}w" sizes="${sizes}" width="${p.w}" height="${p.h}" alt="${esc(p.title || '')}" loading="lazy" decoding="async">`;
const stopTimers = () => { timers.forEach(clearInterval); timers = []; };

/* ---------- intestazione e piede ---------- */
function chrome() {
  const s = D.site;
  $('#social').innerHTML = `<a href="${esc(s.instagram)}" target="_blank" rel="noopener">Instagram</a>${s.tiktok ? `<a href="${esc(s.tiktok)}" target="_blank" rel="noopener">TikTok</a>` : ''}`;
  $('#hcats').innerHTML = D.categories.filter(c => catPhotos(c.id).length).map(c => `<a href="#/c/${esc(c.id)}">${esc(c.name)}</a>`).join('') + '<a href="#/c/all">Tutte</a>';
  $('#copy').textContent = `© ${new Date().getFullYear()} ${s.fullName || 'Ivan Sudano'}`;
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


/* ---------- blocchi: una carta per serie e per progetto ---------- */
function blocks() {
  const cats = D.categories.filter(c => catPhotos(c.id).length);
  const n = cats.length;
  const card = (href, p, name, meta, cls) => `<a class="card rv ${cls}" href="${href}" ${p && p.focus ? `style="--focus:${esc(p.focus)}"` : ''}>
    ${p ? `<img src="${esc(p.src)}" width="${p.w}" height="${p.h}" alt="" loading="lazy" decoding="async">` : ''}
    <span class="txt"><span class="nm ts-title">${esc(name)}</span><span class="mt">${esc(meta)}</span></span></a>`;
  const cc = cats.map((c, i) => {
    let cls = '';
    if (n === 1) cls = 'w6';
    else if (n % 3 === 2 && i < 2) cls = 'w3';
    else if (n % 3 === 1 && i === n - 1) cls = 'w6';
    return card(`#/c/${c.id}`, coverOf(c), c.name, nFoto(catPhotos(c.id).length), cls);
  }).join('');
  const projs = [];
  D.categories.forEach(c => (c.subs || []).forEach(sb => {
    const l = D.photos.filter(p => p.category === c.id && p.sub === sb.id);
    if (l.length) projs.push(card(`#/c/${c.id}/${sb.id}`, byId[sb.cover] || l[0], sb.name, `${c.name} · ${nFoto(l.length)}${sb.description ? ' · ' + sb.description : ''}`, 'w3 proj'));
  }));
  return `<section class="blocks" id="serie"><h2 class="lab rv">Serie</h2><div class="cards">${cc}</div>
    ${projs.length ? `<h2 class="lab rv">Progetti</h2><div class="cards">${projs.join('')}</div>` : ''}</section>`;
}

/* ---------- home: i nomi cambiano la foto ---------- */
function home() {
  G = {}; stopTimers();
  const s = D.site;
  const rows = D.categories.filter(c => catPhotos(c.id).length).map(c => {
    const l = catPhotos(c.id), cv = coverOf(c);
    return {name: c.name, href: `#/c/${c.id}`, list: [cv, ...l.filter(p => p !== cv)]};
  });
  const shuffled = D.photos.slice().sort(() => Math.random() - .5);
  rows.push({name: 'Tutte le foto', href: '#/c/all', list: shuffled});
  const ig = s.instagram;
  view.innerHTML = `<section class="home">
    <h1 class="sr">${esc(s.fullName || 'Ivan Sudano')}, fotografo</h1>
    <p class="intro">${esc(s.tagline || '')}</p>
    <ol class="cats">${rows.map((r, i) => `<li><a class="cat" href="${r.href}" data-i="${i}"><span class="nm ts-title">${esc(r.name)}</span><span class="ct">${nFoto(r.list.length)}</span></a></li>`).join('')}</ol>
    <figure class="stage"><a class="frame" href="${rows[0].href}" aria-label="Apri la serie" tabindex="-1"><img class="a on" alt=""><img class="b" alt=""></a>
      <figcaption><span class="cap"></span><span class="cnt"></span></figcaption></figure>
    <p class="note">Passa sui nomi per vedere le serie, clicca la foto per aprirla.</p>
  </section>
  ${blocks()}
  <section class="about" id="chi-sono">
    <h2 class="lab rv">${esc(s.aboutTitle || 'Chi sono')}</h2>
    <div class="rv"><p class="big">${esc(s.about || '')}</p><p class="facts">${esc(s.facts || 'Classe 2005. Fotografo dal 2022.')}</p>
    <p class="act"><a class="btn" href="${esc(ig)}" target="_blank" rel="noopener">Scrivimi su Instagram</a>${s.tiktok ? `<a class="plain" href="${esc(s.tiktok)}" target="_blank" rel="noopener">TikTok</a>` : ''}</p></div>
  </section>`;
  document.title = `${s.fullName || 'Ivan Sudano'} · Fotografia`;

  const imgs = [$('.stage .a'), $('.stage .b')], frame = $('.stage .frame'), cap = $('.stage .cap'), cnt = $('.stage .cnt');
  const links = [...view.querySelectorAll('.cat')];
  let r = 0, k = 0, front = 0, auto = null, resting = true;
  const show = (ri, ki) => {
    r = ri; const l = rows[r].list; k = (ki + l.length) % l.length;
    const p = l[k], nx = imgs[1 - front], cur0 = imgs[front];
    const go = () => { nx.classList.add('on'); cur0.classList.remove('on'); front = 1 - front; };
    nx.onload = go; nx.style.objectPosition = p.focus || '50% 50%'; nx.src = p.src;
    if (nx.complete && nx.naturalWidth && nx.src.endsWith(p.src)) { nx.onload = null; go(); }
    cap.textContent = p.title || rows[r].name; cnt.textContent = `${k + 1} di ${l.length}`;
    frame.href = rows[r].href;
    links.forEach((a, i) => a.classList.toggle('on', i === r));
    const nn = l[(k + 1) % l.length]; if (nn) new Image().src = nn.src;
  };
  const restart = () => {
    clearInterval(auto); if (reduce) return;
    auto = setInterval(() => { if (!document.hidden && resting) show(r, k + 1); }, 1900);
    timers.push(auto);
  };
  document.body.classList.remove('calm');
  links.forEach((a, i) => {
    a.addEventListener('mouseenter', () => document.body.classList.add('calm'));
    a.addEventListener('mouseleave', () => document.body.classList.remove('calm'));
    const pick = () => { if (i !== r) show(i, 0); restart(); };
    a.addEventListener('mouseenter', pick); a.addEventListener('focus', pick);
  });
  // Con il cursore sopra la foto, resta ferma.
  frame.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') resting = false; });
  frame.addEventListener('pointerleave', () => { resting = true; });
  // Sul telefono: con il dito si scorrono le foto della serie, a destra e a sinistra.
  let sx = 0, sy = 0, swiped = false, hold = null;
  frame.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; sx = e.clientX; sy = e.clientY; swiped = false; resting = false; clearTimeout(hold); });
  frame.addEventListener('pointerup', e => {
    if (e.pointerType === 'mouse') return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) { swiped = true; show(r, k + (dx < 0 ? 1 : -1)); restart(); }
    hold = setTimeout(() => { resting = true; }, 5000);
  });
  frame.addEventListener('pointercancel', () => { hold = setTimeout(() => { resting = true; }, 5000); });
  frame.addEventListener('click', e => { if (swiped) { e.preventDefault(); swiped = false; } });
  // Sul telefono le serie girano da sole finche' non si tocca.
  if (!canHover && !reduce) {
    const rot = setInterval(() => { if (resting && !document.hidden) show((r + 1) % rows.length, 0); }, 5200);
    timers.push(rot);
    view.addEventListener('touchstart', () => clearInterval(rot), {once: true, passive: true});
  }
  show(0, 0); restart();
  arm(view);
}

/* ---------- pagina di una serie ---------- */
let cur = {list: [], label: ''};
function gallery(catId, subId, keepScroll) {
  stopTimers();
  const all = catId === 'all';
  const cat = all ? null : D.categories.find(c => c.id === catId);
  if (!all && !cat) return notFound();
  const groups = all ? D.categories.filter(c => catPhotos(c.id).length) : (cat.subs || []);
  const base = all ? D.photos : catPhotos(catId);
  const list = base.filter(p => !subId || (all ? p.category === subId : p.sub === subId));
  const grpSel = groups.find(g => g.id === subId);
  const title = all ? 'Tutte le foto' : cat.name;
  const hrefFor = id => `#/c/${catId}${id ? '/' + id : ''}`;
  const cnt = g => all ? catPhotos(g.id).length : base.filter(p => p.sub === g.id).length;
  const nav = `<nav class="cnav" aria-label="Serie">${D.categories.filter(c => catPhotos(c.id).length).map(c => `<a href="#/c/${esc(c.id)}"${c.id === catId ? ' aria-current="page"' : ''}>${esc(c.name)}</a>`).join('')}<a href="#/c/all"${all ? ' aria-current="page"' : ''}>Tutte</a></nav>`;
  const chips = groups.length ? `<div class="chips"><a class="chip ${!subId ? 'on' : ''}" href="${hrefFor('')}">Tutte <span>${base.length}</span></a>` +
    groups.map(g => `<a class="chip ${subId === g.id ? 'on' : ''}" href="${hrefFor(g.id)}">${esc(g.name)} <span>${cnt(g)}</span></a>`).join('') + '</div>' : '';
  const sub = grpSel && grpSel.description ? grpSel.description : nFoto(list.length);
  G.gal = list;
  const items = list.map((p, i) => `<button class="pic ph" data-g="gal" data-i="${i}" style="aspect-ratio:${p.w}/${p.h};background:${esc(p.color)}" aria-label="${esc(p.title || 'Apri foto')}">${pimg(p, '(max-width:760px) 50vw, 33vw')}${p.title ? `<span class="cap">${esc(p.title)}</span>` : ''}</button>`).join('');
  const head = `${nav}<h1 class="ts-title">${esc(grpSel && !all ? grpSel.name : title)}</h1><p class="sub">${esc(sub)}</p>${chips}`;
  if (keepScroll && $('.page')) {
    $('.page .headblk').innerHTML = head;
    $('.gallery').innerHTML = items || '<p class="empty">Nessuna foto ancora.</p>';
  } else {
    view.innerHTML = `<section class="page fade-view"><div class="headblk">${head}</div><div class="gallery">${items || '<p class="empty">Nessuna foto ancora.</p>'}</div></section>`;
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
  const parts = (location.hash || '#/').replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  document.querySelectorAll('#hcats a').forEach(a => { if (parts[0] === 'c' && a.getAttribute('href') === `#/c/${parts[1]}`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  const hdrEl = $('#hdr'); hdrEl.classList.toggle('auto', parts[0] === 'c' && !!parts[1]); hdrEl.classList.remove('hide');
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



/* Il menu in alto si nasconde scorrendo e riappare con il cursore in cima o scorrendo all'indietro. */
(() => {
  const hdr = $('.hdr'); let lastY = scrollY, near = false, up = false;
  const upd = () => hdr.classList.toggle('hide', hdr.classList.contains('auto') && !(scrollY < 40 || near || up || hdr.matches(':hover, :focus-within')));
  addEventListener('scroll', () => { const y = scrollY; if (y < lastY - 6) up = true; else if (y > lastY + 6) up = false; lastY = y; upd(); }, {passive: true});
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const n = e.clientY < 72; if (n !== near) { near = n; upd(); } }, {passive: true});
  hdr.addEventListener('mouseleave', upd);
  upd();
})();

/* ---------- card "ultimo post Instagram": compare, resta un po' e scompare ---------- */
const IG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" stroke="none"/></svg>';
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

document.addEventListener('contextmenu', e => { if (e.target.closest('img,.pic,.lb,.frame')) e.preventDefault(); });
document.addEventListener('dragstart', e => { if (e.target.tagName === 'IMG') e.preventDefault(); });

load().then(() => { chrome(); route(); igCard(); }).catch(err => {
  view.innerHTML = '<section class="page"><div class="headblk"><h1 class="ts-title">Ops</h1><p class="sub">Non riesco a caricare le foto. Riprova tra poco.</p></div></section>'; console.error(err);
});
})();
