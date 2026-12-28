/* STARTING — comportamiento e interacciones (GSAP + ScrollTrigger) */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGSAP = typeof gsap !== 'undefined';
  /* ---------- Menú móvil ---------- */
  const header = $('.site-header');
  const menuBtn = $('.menu-btn');
  const setMenu = (open) => {
    document.body.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', open);
    document.body.style.overflow = open ? 'hidden' : '';
  };
  menuBtn?.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  $$('.menu a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => e.key === 'Escape' && setMenu(false));

  /* ---------- Header: transparente sobre el hero → sólido #1d1d1b, animado con el scroll ----------
     --hb (0→1) controla fondo, sombra, altura y tamaño del logo; se suaviza con GSAP. */
  const hbTarget = () => Math.min(1, Math.max(0, scrollY / 120));
  const onScroll = () => {
    const v = hbTarget();
    (typeof gsap !== 'undefined' && !reduce)
      ? gsap.to(header, { '--hb': v, duration: .45, ease: 'power2.out', overwrite: true })
      : header.style.setProperty('--hb', v);
  };
  addEventListener('scroll', onScroll, { passive: true });
  header.style.setProperty('--hb', hbTarget());

  /* ---------- Servicios: selector de pastillas con transición ---------- */
  const tabs = $$('[role="tab"]');
  if (tabs.length) {
    const panels = tabs.map(t => document.getElementById(t.getAttribute('aria-controls')));
    const animate = typeof gsap !== 'undefined' && !reduce;
    let current = tabs.findIndex(t => t.getAttribute('aria-selected') === 'true');
    const show = (i, { focus = false, hash = true } = {}) => {
      if (i === current && !focus) return;
      const prev = panels[current], next = panels[i];
      tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; });
      current = i;
      if (focus) tabs[i].focus();
      tabs[i].scrollIntoView({ inline: 'center', block: 'nearest', behavior: animate ? 'smooth' : 'auto' });
      if (hash) history.replaceState(null, '', '#' + tabs[i].dataset.key);
      panels.forEach(p => gsap_kill(p));
      const reveal = () => {
        panels.forEach(p => { p.hidden = p !== next; });
        // la altura de la página cambia al alternar paneles: recalcula los disparadores de scroll
        if (animate && typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
        if (animate) {
          gsap.fromTo(next, { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: .55, ease: 'power3.out' });
          gsap.from(next.querySelectorAll('li'), { x: 24, opacity: 0, stagger: .06, duration: .5, delay: .12, ease: 'power3.out' });
        }
      };
      animate && prev && prev !== next ? gsap.to(prev, { opacity: 0, y: -14, duration: .2, ease: 'power2.in', onComplete: reveal }) : reveal();
    };
    const gsap_kill = p => animate && gsap.killTweensOf(p);
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => show(i));
      t.addEventListener('keydown', e => {
        const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (k) { e.preventDefault(); show((i + k + tabs.length) % tabs.length, { focus: true }); }
      });
    });
    const fromHash = tabs.findIndex(t => '#' + t.dataset.key === location.hash);
    if (fromHash > -1) { panels.forEach((p, k) => { p.hidden = k !== fromHash; }); tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === fromHash); t.tabIndex = k === fromHash ? 0 : -1; }); current = fromHash; }
    addEventListener('hashchange', () => { const k = tabs.findIndex(t => '#' + t.dataset.key === location.hash); if (k > -1) show(k, { hash: false }); });
  }

  /* ---------- FAQ (acordeón) ---------- */
  $$('.faq-item').forEach(item => {
    const q = $('.faq-q', item), a = $('.faq-a', item);
    q.addEventListener('click', () => {
      const open = !item.classList.contains('open');
      $$('.faq-item.open').forEach(o => { if (o !== item) toggle(o, false); });
      toggle(item, open);
    });
  });
  function toggle(item, open) {
    const q = $('.faq-q', item), a = $('.faq-a', item);
    item.classList.toggle('open', open);
    q.setAttribute('aria-expanded', open);
    hasGSAP && !reduce
      ? gsap.to(a, { height: open ? 'auto' : 0, duration: .55, ease: 'power3.out' })
      : (a.style.height = open ? 'auto' : '0');
  }

  /* ---------- Formulario → WhatsApp ---------- */
  $('#contact-form')?.addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const msg = `Hola, soy ${f.get('nombre')}${f.get('empresa') ? ' de ' + f.get('empresa') : ''}.\nMe interesa: ${f.get('servicio')}.\n\n${f.get('mensaje')}`;
    window.open('https://wa.me/51904816213?text=' + encodeURIComponent(msg), '_blank', 'noopener');
  });

  /* ---------- Constelación: estrellitas que titilan en el header y el footer ----------
     Se inyecta por JS solo en el header y el footer (ambos data-theme="dark").
     Va antes del corte por prefers-reduced-motion para que también exista con movimiento reducido (CSS la deja estática). */
  function addStarfield(el, count = 50) {
    const layer = document.createElement('div');
    layer.className = 'section-stars';
    layer.setAttribute('aria-hidden', 'true');
    const cols = Math.ceil(Math.sqrt(count));
    const rows = Math.ceil(count / cols);
    const cellW = 100 / cols;
    const cellH = 100 / rows;
    for (let i = 0; i < count; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const s = document.createElement('span');
      s.className = 'star-dot';
      const size = (Math.random() * 1.8 + 1).toFixed(1);
      s.style.width = s.style.height = size + 'px';
      s.style.left = (col * cellW + Math.random() * cellW).toFixed(1) + '%';
      s.style.top = (row * cellH + Math.random() * cellH).toFixed(1) + '%';
      s.style.setProperty('--dur', (Math.random() * 10 + 6).toFixed(1) + 's');
      s.style.setProperty('--delay', (Math.random() * 10).toFixed(1) + 's');
      s.style.setProperty('--op', (Math.random() * .5 + .4).toFixed(2));
      s.style.setProperty('--dx', (Math.random() * 80 - 40).toFixed(0) + 'px');
      s.style.setProperty('--dy', (Math.random() * 80 - 40).toFixed(0) + 'px');
      s.style.setProperty('--ddur', (Math.random() * 10 + 10).toFixed(1) + 's');
      layer.appendChild(s);
    }
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    el.prepend(layer);
  }
  [...document.querySelectorAll('[data-theme="dark"]')].forEach(el => {
    if (!el.closest('footer') && !el.closest('header')) return;
    addStarfield(el, el.closest('header') ? 40 : 50);
  });
  if (!hasGSAP || reduce) { $('.loader')?.remove(); return; }

  /* =========================================================
     Animaciones
     ========================================================= */
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: 'power3.out' });

  /* Loader (solo primera visita de la sesión, solo en inicio) */
  const loader = $('.loader');
  const firstVisit = loader && !sessionStorage.getItem('st-seen');
  const intro = gsap.timeline({ paused: true });

  if (loader && !firstVisit) loader.remove();
  if (firstVisit) {
    sessionStorage.setItem('st-seen', '1');
    document.body.style.overflow = 'hidden';
    gsap.timeline({ onComplete: () => { loader.remove(); document.body.style.overflow = ''; intro.play(); } })
      .from('.loader img', { yPercent: 40, opacity: 0, duration: .8 })
      .to('.loader .bar i', { scaleX: 1, duration: .9, ease: 'power2.inOut' }, '<.1')
      .to('.loader', { yPercent: -100, duration: .9, ease: 'power4.inOut', delay: .15 });
  } else { requestAnimationFrame(() => intro.play()); }

  /* Hero / cabeceras de página */
  const heroLines = $$('.hero h1 .line > span, .page-head h1 .line > span');
  if (heroLines.length) {
    intro.from(heroLines, { yPercent: 115, rotate: 2, duration: 1.1, stagger: .12 })
         .from('.hero .lead, .page-head .lead', { y: 24, opacity: 0, duration: .8 }, '-=.6')
         .from('.hero-cta .btn', { y: 20, opacity: 0, stagger: .1, duration: .7 }, '-=.5');
  }

  /* Revelado al hacer scroll */
  $$('[data-reveal]').forEach(el => {
    gsap.from(el, { y: 44, opacity: 0, duration: 1, scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  });
  $$('[data-stagger]').forEach(box => {
    gsap.from(box.children, { y: 56, opacity: 0, duration: .9, stagger: .12, scrollTrigger: { trigger: box, start: 'top 85%', once: true } });
  });

  /* Marquee infinito (la velocidad reacciona al scroll) */
  const track = $('.marquee-track');
  if (track) {
    const item = track.firstElementChild;
    track.append(item.cloneNode(true), item.cloneNode(true));
    const loop = gsap.to(track, { xPercent: -100 / 3, duration: 28, repeat: -1, ease: 'none' });
    ScrollTrigger.create({ onUpdate: s => gsap.to(loop, { timeScale: 1 + Math.abs(s.getVelocity()) / 400, duration: .3, overwrite: true, onComplete: () => gsap.to(loop, { timeScale: 1, duration: 1 }) }) });
  }

  /* Línea de progreso del proceso */
  const prog = $('.steps .progress');
  if (prog) {
    gsap.to(prog, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.steps', start: 'top 60%', end: 'bottom 65%', scrub: true } });
    $$('.step').forEach(s => {
      gsap.from(s.children, { y: 40, opacity: 0, stagger: .1, duration: .9, scrollTrigger: { trigger: s, start: 'top 82%', once: true } });
    });
  }

  /* ---------- Microinteracciones (solo con puntero fino) ---------- */
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    // Tarjetas: inclinación suave + resplandor que sigue al cursor
    $$('.card').forEach(c => {
      const rx = gsap.quickTo(c, 'rotationX', { duration: .5 }), ry = gsap.quickTo(c, 'rotationY', { duration: .5 });
      gsap.set(c, { transformPerspective: 900 });
      c.addEventListener('pointermove', e => {
        const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        ry((x - .5) * 8); rx((.5 - y) * 8);
        c.style.setProperty('--mx', x * 100 + '%'); c.style.setProperty('--my', y * 100 + '%');
      });
      c.addEventListener('pointerenter', () => gsap.to(c, { y: -8, duration: .4 }));
      c.addEventListener('pointerleave', () => { rx(0); ry(0); gsap.to(c, { y: 0, duration: .5 }); });
    });
    // Botones magnéticos
    $$('.menu .btn, .cta .btn, .contact-grid .btn, .btn.mag').forEach(b => {
      const mx = gsap.quickTo(b, 'x', { duration: .5, ease: 'power3' }), my = gsap.quickTo(b, 'y', { duration: .5, ease: 'power3' });
      b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); mx((e.clientX - r.left - r.width / 2) * .25); my((e.clientY - r.top - r.height / 2) * .35); });
      b.addEventListener('pointerleave', () => { mx(0); my(0); });
    });
  }
})();
