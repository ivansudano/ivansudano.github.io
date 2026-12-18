/* Sfondo della home: un mare di cerchi bianchi che ondeggia e reagisce al cursore.
   Si vede solo nella prima schermata della home; altrove resta lo sfondo statico a puntini. */
(() => {
  const cv = document.getElementById('bg'); if (!cv) return;
  const ctx = cv.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1, cell = 18, cols = 0, rows = 0;
  let calm = 0, tx = 0, ty = 0, px = 0, py = 0, last = 0, seen = false, running = false, active = false;
  function size() {
    dpr = Math.min(2, devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    cell = W < 700 ? 14 : 18;
    cols = Math.ceil(W / cell) + 1; rows = Math.ceil(H / cell) + 1;
    if (active) draw(performance.now());
  }
  // Con il dito (telefono o tablet) i cerchi si muovono da soli e non seguono il tocco.
  const move = e => { if (e.pointerType !== 'mouse') return; tx = e.clientX; ty = e.clientY; last = performance.now(); seen = true; };
  addEventListener('pointermove', move, {passive: true});
  addEventListener('pointerdown', move, {passive: true});
  function draw(t) {
    const time = t / 1000;
    if (!seen || t - last > 2500) { tx = W * (.5 + .34 * Math.sin(time * .35)); ty = H * (.5 + .3 * Math.cos(time * .27)); }
    px += (tx - px) * .09; py += (ty - py) * .09;
    // Sopra le scritte della lista i cerchi si attenuano, cosi' il testo resta leggibile.
    calm += ((document.body.classList.contains('calm') ? 1 : 0) - calm) * .12;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    const R = Math.max(110, Math.min(190, W * .13)), R2 = R * R;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const cx = i * cell, cy = j * cell;
      const w = .5 + .5 * Math.sin(cx * .011 + time * .9 + Math.cos(cy * .008 + time * .5) * 1.6);
      const dx = cx - px, dy = cy - py, d2 = dx * dx + dy * dy;
      const k = (d2 < R2 * 4 ? Math.exp(-d2 / R2) : 0) * (1 - .85 * calm);
      ctx.globalAlpha = (.08 + .1 * w) * (1 - .6 * calm) + .6 * k;
      ctx.beginPath();
      ctx.arc(cx, cy, cell * (.07 + .1 * w + .3 * k), 0, 6.2832);
      ctx.fill();
    }
  }
  function loop(t) {
    if (!active || document.hidden) { running = false; return; }
    draw(t);
    if (reduce) { running = false; return; }
    requestAnimationFrame(loop);
  }
  function update() {
    const home = !/^#\/c\//.test(location.hash);
    const on = home && scrollY < innerHeight * .85;
    if (on === active) return;
    active = on;
    document.body.classList.toggle('fx', on);
    if (on && !running) { running = true; requestAnimationFrame(loop); }
  }
  addEventListener('resize', size);
  addEventListener('scroll', update, {passive: true});
  addEventListener('hashchange', update);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && active && !running) { running = true; requestAnimationFrame(loop); } });
  size(); update();
})();
