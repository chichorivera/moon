/* MOON · interacción general */
(() => {
  document.documentElement.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  /* ---------- la banda aparece en un orden distinto en cada visita ----------
     Se baraja antes de crear las animaciones. La pausa del final (.band__pause)
     queda siempre al último, así que el integrante que cierre la lista es el que espera. */
  const bandList = document.querySelector('.band__list');
  if (bandList) {
    const members = [...bandList.querySelectorAll('.member')];
    for (let i = members.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [members[i], members[j]] = [members[j], members[i]];
    }
    const pause = bandList.querySelector('.band__pause');
    members.forEach((m) => bandList.insertBefore(m, pause));
  }

  /* ---------- la página siempre abre en el hero ----------
     Los celulares recuerdan dónde quedaste y, si el enlace trae #seccion, saltan ahí.
     Al cargar se borra el #, se ignora la posición recordada y se vuelve arriba. */
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  window.scrollTo(0, 0);
  window.addEventListener('load', () => { if (window.scrollY > 0 && !document.documentElement.dataset.moved) window.scrollTo(0, 0); });
  ['wheel', 'touchmove', 'keydown'].forEach((t) => window.addEventListener(t, () => { document.documentElement.dataset.moved = '1'; }, { once: true, passive: true }));

  /* ---------- luz tenue que sigue al cursor ---------- */
  let raf = 0;
  window.addEventListener('pointermove', (e) => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      document.documentElement.style.setProperty('--mx', e.clientX + 'px');
      document.documentElement.style.setProperty('--my', e.clientY + 'px');
      raf = 0;
    });
  }, { passive: true });

  /* ---------- scroll suave ---------- */
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ lerp: .1, smoothWheel: true });
    if (hasGsap) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const loop = (t) => { lenis.raf(t); requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    }
  }
  // mientras la pantalla de entrada está abierta, no hay scroll
  if (lenis && document.documentElement.classList.contains('gate-open')) {
    lenis.stop();
    (window.MOON_AUDIO ? window.MOON_AUDIO.entered : Promise.resolve()).then(() => lenis.start());
  }
  document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    const el = id.length > 1 && document.querySelector(id);
    if (!el) return;
    e.preventDefault();
    closeMenu();
    const navH = el.id === 'inicio' ? 0 : document.getElementById('nav').offsetHeight - 6;
    if (lenis) lenis.scrollTo(el, { offset: -navH, duration: 1.4 });
    else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }));

  /* ---------- navegación ---------- */
  const nav = document.getElementById('nav');
  const toggle = nav.querySelector('.nav__toggle');
  const onScroll = () => {
    const y = window.scrollY;
    nav.classList.toggle('is-solid', y > 40);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  // marcar en el menú la sección que se está viendo
  const links = [...nav.querySelectorAll('.nav__links a[href^="#"]:not(.btn)')];
  const secs = links.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  const spy = new IntersectionObserver((ens) => ens.forEach((en) => {
    if (!en.isIntersecting) return;
    links.forEach((a) => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + en.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  secs.forEach((s) => spy.observe(s));
  function closeMenu() { nav.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); lenis && lenis.start(); }
  toggle.addEventListener('click', () => {
    const open = !nav.classList.contains('is-open');
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (lenis) open ? lenis.stop() : lenis.start();
  });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('is-open')) { closeMenu(); toggle.focus(); } });

  /* ---------- celular horizontal: el sintetizador ocupa toda la pantalla ----------
     Mientras el instrumento está a la vista, el header se esconde para dejarle todo
     el alto. Al girar el teléfono estando en el teclado, la página vuelve al teclado. */
  const shortLand = matchMedia('(orientation: landscape) and (max-height: 520px)');
  const synthEl = document.getElementById('synth');
  if (synthEl) {
    let synthSeen = false;
    const tuck = () => nav.classList.toggle('is-tucked', shortLand.matches && synthSeen && !nav.classList.contains('is-open'));
    new IntersectionObserver(([en]) => { synthSeen = en.intersectionRatio >= .5; tuck(); }, { threshold: [0, .5, 1] }).observe(synthEl);
    shortLand.addEventListener ? shortLand.addEventListener('change', tuck) : shortLand.addListener(tuck);

    /* Al girar el teléfono, si estabas tocando el teclado, vuelves al teclado.
       Se recuerda todo el tiempo si el instrumento está en pantalla; al girar se usa lo que
       había ANTES del giro (el giro cambia el alto de la página y mueve todo). */
    const enTeclado = () => {
      const r = synthEl.getBoundingClientRect(), vh = window.innerHeight;
      const visible = Math.min(r.bottom, vh) - Math.max(r.top, 0);
      return visible > Math.min(r.height, vh) * .45;
    };
    let estaba = false, antes = false, cambioEn = 0;
    const mirar = () => { const v = enTeclado(); if (v !== estaba) { antes = estaba; estaba = v; cambioEn = performance.now(); } };
    if (lenis) lenis.on('scroll', mirar); else window.addEventListener('scroll', mirar, { passive: true });
    mirar();

    let volverHasta = 0;
    const llevar = () => {
      const tope = shortLand.matches ? 8 : (nav.offsetHeight || 64) + 8;
      const y = synthEl.getBoundingClientRect().top + window.scrollY - tope;
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y);
      estaba = true;
    };
    const alGirar = () => {
      // si el estado cambió hace muy poco, lo cambió el giro: vale el de antes
      const iba = performance.now() - cambioEn < 700 ? antes : estaba;
      tuck();
      if (!iba) return;
      volverHasta = performance.now() + 2500;
      [60, 350, 800, 1500].forEach((t) => setTimeout(() => { if (performance.now() < volverHasta) llevar(); }, t));
    };
    // si la persona toca la pantalla o se mueve, manda ella
    ['touchstart', 'wheel'].forEach((ev) => window.addEventListener(ev, () => { volverHasta = 0; }, { passive: true }));
    const giro = matchMedia('(orientation: landscape)');
    giro.addEventListener ? giro.addEventListener('change', alGirar) : giro.addListener(alGirar);
    // GSAP recalcula las secciones fijadas después del giro y eso vuelve a mover la página
    if (window.ScrollTrigger) ScrollTrigger.addEventListener('refresh', () => { if (performance.now() < volverHasta) llevar(); });
  }

  /* ---------- texto de introducción, línea por línea ---------- */
  function splitLines(el) {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map((w) => `<span class="w">${w}</span>`).join(' ');
    const lines = []; let top = null;
    el.querySelectorAll('.w').forEach((w) => {
      if (w.offsetTop !== top) { lines.push([]); top = w.offsetTop; }
      lines[lines.length - 1].push(w.textContent);
    });
    el.innerHTML = lines.map((l) => `<span class="line"><span>${l.join(' ')}</span></span>`).join('');
    el.setAttribute('aria-label', words.join(' '));
  }
  const lead = document.querySelector('.reveal-lines');
  if (lead && hasGsap && !reduce) {
    document.fonts && document.fonts.ready.then(() => {
      splitLines(lead);
      gsap.to(lead.querySelectorAll('.line>span'), {
        y: 0, duration: 1.1, ease: 'power4.out', stagger: .09,
        scrollTrigger: { trigger: lead, start: 'top 80%' },
      });
    });
  } else if (lead) lead.classList.remove('reveal-lines');

  /* ---------- discografía: se enciende de a un disco ---------- */
  const disco = document.querySelectorAll('.disco li');
  if (disco.length && hasGsap && !reduce) {
    gsap.from(disco, { opacity: 0, y: 24, duration: .9, stagger: .07, ease: 'power3.out', scrollTrigger: { trigger: '.disco', start: 'top 85%' } });
    let i = 0, timer = null;
    const step = () => { disco.forEach((d) => d.classList.remove('is-on')); disco[i % disco.length].classList.add('is-on'); i++; };
    ScrollTrigger.create({ trigger: '.disco', start: 'top 90%', end: 'bottom 10%',
      onToggle: (st) => { clearInterval(timer); if (st.isActive) { step(); timer = setInterval(step, 1600); } else disco.forEach((d) => d.classList.remove('is-on')); } });
    document.querySelector('.disco').addEventListener('pointerenter', () => { clearInterval(timer); disco.forEach((d) => d.classList.remove('is-on')); });
  }

  /* ---------- títulos grandes ---------- */
  if (hasGsap && !reduce) {
    document.querySelectorAll('.synth .h-display, .gallery .h-display, .band .h-display, .private .h-display, .contact .h-display').forEach((h) => {
      gsap.from(h, { yPercent: 30, opacity: 0, duration: 1.2, ease: 'power4.out', scrollTrigger: { trigger: h, start: 'top 85%' } });
    });
    gsap.from('.synth__instrument', { y: 80, opacity: 0, rotateX: 14, transformPerspective: 1400, transformOrigin: '50% 100%', duration: 1.4, ease: 'power3.out', scrollTrigger: { trigger: '.synth__instrument', start: 'top 90%' } });
  }

  /* ---------- galería ---------- */
  const items = [...document.querySelectorAll('.m-item')];
  const vids = document.querySelectorAll('.m-item video');
  const vio = new IntersectionObserver((ens) => ens.forEach((en) => {
    if (en.isIntersecting && !reduce) en.target.play().catch(() => {}); else en.target.pause();
  }), { threshold: .25 });
  vids.forEach((v) => vio.observe(v));
  if (hasGsap && !reduce) {
    items.forEach((it, i) => {
      gsap.from(it, { y: 60 + (i % 3) * 30, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: it, start: 'top 95%' } });
    });
  }
  // lightbox
  const lb = document.getElementById('lightbox');
  const stage = document.getElementById('lbStage');
  let idx = 0;
  function show(i) {
    idx = (i + items.length) % items.length;
    const media = items[idx].querySelector('img,video');
    const ig = items[idx].querySelector('[data-ig]');
    stage.innerHTML = '';
    stage.classList.toggle('lightbox__stage--ig', !!ig);
    let el;
    if (ig) { showInstagram(ig.dataset.ig); return; }
    if (media.tagName === 'VIDEO') {
      el = document.createElement('video');
      Object.assign(el, { src: media.currentSrc || media.src, autoplay: true, loop: true, muted: true, playsInline: true, controls: true });
    } else {
      el = document.createElement('img');
      el.src = media.currentSrc || media.src; el.alt = media.alt;
    }
    stage.appendChild(el);
  }
  // Instagram: su script (embed.js) se carga recién la primera vez que alguien abre un video
  let igScript = null;
  function loadInstagram() {
    if (!igScript) igScript = new Promise((ok, fail) => {
      const s = document.createElement('script');
      s.src = 'https://www.instagram.com/embed.js'; s.async = true;
      s.onload = ok; s.onerror = fail; document.body.appendChild(s);
    });
    return igScript;
  }
  function showInstagram(url) {
    const q = document.createElement('blockquote');
    q.className = 'instagram-media';
    q.setAttribute('data-instgrm-permalink', url);
    q.setAttribute('data-instgrm-version', '14');
    q.innerHTML = '<p class="lightbox__wait">Cargando video de Instagram…</p>';
    stage.appendChild(q);
    loadInstagram().then(() => window.instgrm && window.instgrm.Embeds.process()).catch(() => {
      q.innerHTML = '<p class="lightbox__wait">No se pudo cargar el video. <a href="' + url + '" target="_blank" rel="noopener">Verlo en Instagram</a></p>';
    });
  }
  items.forEach((it, i) => it.querySelector('button').addEventListener('click', () => {
    show(i);
    if (lb.showModal) { lb.showModal(); lenis && lenis.stop(); }
  }));
  lb.addEventListener('click', (e) => {
    const a = e.target.closest('[data-lb]');
    if (a) { const k = a.dataset.lb; if (k === 'close') lb.close(); if (k === 'prev') show(idx - 1); if (k === 'next') show(idx + 1); return; }
    if (e.target === lb || e.target === stage) lb.close();
  });
  lb.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(idx - 1); if (e.key === 'ArrowRight') show(idx + 1); });
  lb.addEventListener('close', () => { stage.innerHTML = ''; lenis && lenis.start(); });

  /* ---------- próximo show: el disco se llena a medida que bajas ---------- */
  const tracks = document.querySelectorAll('.tracks li');
  if (hasGsap && !reduce) {
    ScrollTrigger.create({
      trigger: '#tracks', start: 'top 85%', end: 'bottom 40%', scrub: true,
      onUpdate: (st) => {
        // progreso total repartido según la duración real de cada canción
        const total = [...tracks].reduce((s, t) => s + +getComputedStyle(t).getPropertyValue('--d'), 0);
        let acc = 0; const p = st.progress * total;
        tracks.forEach((t) => {
          const d = +getComputedStyle(t).getPropertyValue('--d');
          t.style.setProperty('--p', Math.max(0, Math.min(1, (p - acc) / d)).toFixed(3));
          acc += d;
        });
      },
    });
    gsap.to('.next__bg', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.next', start: 'top bottom', end: 'bottom top', scrub: true } });
  } else tracks.forEach((t) => t.style.setProperty('--p', 1));

  /* ---------- shows pasados: recorrido horizontal anclado ---------- */
  const track = document.getElementById('pastTrack');
  if (hasGsap && !reduce && track) {
    ScrollTrigger.matchMedia({
      '(min-width: 861px)': () => {
        const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
        // al anclarse, Animals 50 años queda quieto un momento (unos 30% de pantalla de scroll,
        // cerca de medio segundo de gesto) antes de que empiece el recorrido horizontal
        const hold = () => window.innerHeight * .3;
        const tween = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: '.past', pin: '.past__pin', start: 'top top', end: () => '+=' + (dist() + hold()), scrub: .6, invalidateOnRefresh: true },
        });
        tween.to({}, { duration: hold() }).to(track, { x: () => -dist(), duration: Math.max(1, dist()) });
        track.querySelectorAll('.show img').forEach((img) => {
          gsap.fromTo(img, { xPercent: -6, scale: 1.15 }, { xPercent: 6, ease: 'none', scrollTrigger: { trigger: img.parentElement, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
        });
      },
    });
  }

  /* ---------- banda: cada foto llega y se acerca ---------- */
  if (hasGsap && !reduce) {
    document.querySelectorAll('.member').forEach((m) => {
      const img = m.querySelector('img');
      const txt = m.querySelectorAll('.member__text > *');
      gsap.fromTo(img, { scale: 1.25, filter: 'brightness(.4)' }, { scale: 1, filter: 'brightness(1)', ease: 'none', scrollTrigger: { trigger: m, start: 'top bottom', end: 'top top', scrub: true } });
      gsap.from(txt, { y: 50, opacity: 0, stagger: .08, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: m, start: 'top 75%' } });
    });
  }

  /* ---------- la banda junta: el haz de luz enciende la foto ---------- */
  const huddle = document.querySelector('.huddle');
  if (huddle && hasGsap && !reduce) {
    gsap.fromTo(huddle, { '--p': 0 }, { '--p': 1, ease: 'none',
      scrollTrigger: { trigger: huddle, start: 'top 35%', end: 'bottom bottom', scrub: .8 } });
    gsap.from('.huddle__text > *', { y: 40, opacity: 0, stagger: .1, duration: 1, ease: 'power3.out',
      scrollTrigger: { trigger: huddle, start: 'top -40%' } });
  }

  /* ---------- eventos privados: el recorrido se dibuja ---------- */
  const line = document.querySelector('.route__line');
  if (line && hasGsap && !reduce) {
    const L = line.getTotalLength();
    gsap.fromTo(line, { strokeDashoffset: L * 2 }, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '.route', start: 'top 80%', end: 'bottom 60%', scrub: true } });
    gsap.from('.route__places li, .route__dot', { opacity: 0, x: -10, stagger: .15, duration: .8, scrollTrigger: { trigger: '.route', start: 'top 70%' } });
  }


  if (hasGsap) window.addEventListener('load', () => ScrollTrigger.refresh());
})();
