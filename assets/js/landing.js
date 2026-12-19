/* MOON · landing de fiestas privadas */
(() => {
  document.documentElement.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MAIL = 'moontributo@gmail.com';

  /* ---------- medición de la campaña ----------
     Cada botón tiene data-cta. Si más adelante agregan Google Tag Manager o el
     píxel de Meta, cada clic queda registrado como evento "cta_click". */
  function track(name, extra = {}) {
    const ev = { event: 'cta_click', cta: name, ...extra };
    (window.dataLayer = window.dataLayer || []).push(ev);
    if (window.fbq) window.fbq('trackCustom', 'CTA', { cta: name });
  }
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-cta]');
    if (el) track(el.dataset.cta, el.dataset.tipo ? { tipo: el.dataset.tipo } : {});
  });

  /* ---------- el correo de cotización, ya redactado ---------- */
  let tipo = '';
  function mailto() {
    const asunto = tipo ? `Cotización ${tipo.toLowerCase()} con MOON` : 'Cotización evento privado con MOON';
    const cuerpo = [
      'Hola MOON, quiero cotizar un show en vivo.',
      '',
      `Tipo de evento: ${tipo}`,
      'Fecha:',
      'Comuna o lugar:',
      'Cantidad de invitados:',
      'Canciones que no pueden faltar:',
      '',
      'Mi nombre y teléfono:',
    ].join('\n');
    return `mailto:${MAIL}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
  }
  const refreshMail = () => document.querySelectorAll('[data-mail]').forEach((a) => { a.href = mailto(); });
  refreshMail();
  document.querySelectorAll('[data-tipo]').forEach((a) => a.addEventListener('click', () => { tipo = a.dataset.tipo; refreshMail(); }));

  // copiar el correo, para quien usa Gmail u Outlook en el navegador
  document.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); }
    catch (err) { const t = document.createElement('textarea'); t.value = b.dataset.copy; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }
    b.textContent = 'Copiado'; b.classList.add('is-done');
    setTimeout(() => { b.textContent = 'Copiar correo'; b.classList.remove('is-done'); }, 2200);
  }));

  /* ---------- cabecera y botón fijo ---------- */
  const top = document.querySelector('.top');
  const sticky = document.getElementById('sticky');
  const hero = document.querySelector('.hero');
  const close = document.getElementById('cotizar');
  let heroOut = false, closeIn = false;
  const setSticky = () => {
    const on = heroOut && !closeIn;
    sticky.classList.toggle('is-on', on);
    sticky.setAttribute('aria-hidden', String(!on));
    sticky.querySelector('a').tabIndex = on ? 0 : -1;
  };
  new IntersectionObserver(([en]) => { heroOut = !en.isIntersecting; top.classList.toggle('is-solid', heroOut || window.scrollY > 40); setSticky(); }, { threshold: .15 }).observe(hero);
  new IntersectionObserver(([en]) => { closeIn = en.isIntersecting; setSticky(); }, { threshold: .2 }).observe(close);
  window.addEventListener('scroll', () => top.classList.toggle('is-solid', window.scrollY > 40), { passive: true });

  /* ---------- entradas suaves al aparecer ---------- */
  if (!reduce && 'IntersectionObserver' in window) {
    const els = document.querySelectorAll('section:not(.hero) .h2, section:not(.hero) .lead, .vs__col, .offer__grid li, .type, .vid, .steps__list li, .band__grid li, .faq__list, .close__box');
    els.forEach((el) => el.classList.add('rise'));
    const io = new IntersectionObserver((ens) => ens.forEach((en) => {
      if (!en.isIntersecting) return;
      const sibs = [...en.target.parentElement.children];
      en.target.style.transitionDelay = Math.min(sibs.indexOf(en.target), 5) * 70 + 'ms';
      en.target.classList.add('is-in'); io.unobserve(en.target);
    }), { threshold: .12 });
    els.forEach((el) => io.observe(el));
  }

  /* ---------- videos de Instagram ---------- */
  const modal = document.getElementById('modal');
  const stage = document.getElementById('modalStage');
  let igScript = null;
  const loadIg = () => igScript || (igScript = new Promise((ok, fail) => {
    const s = document.createElement('script'); s.src = 'https://www.instagram.com/embed.js'; s.async = true;
    s.onload = ok; s.onerror = fail; document.body.appendChild(s);
  }));
  document.querySelectorAll('[data-ig]').forEach((b) => b.addEventListener('click', () => {
    const url = b.dataset.ig;
    stage.innerHTML = '';
    const q = document.createElement('blockquote');
    q.className = 'instagram-media'; q.setAttribute('data-instgrm-permalink', url); q.setAttribute('data-instgrm-version', '14');
    q.innerHTML = '<p class="modal__wait">Cargando video de Instagram…</p>';
    stage.appendChild(q);
    if (modal.showModal) modal.showModal(); else window.open(url, '_blank', 'noopener');
    loadIg().then(() => window.instgrm && window.instgrm.Embeds.process()).catch(() => {
      q.innerHTML = '<p class="modal__wait">No se pudo cargar el video. <a href="' + url + '" target="_blank" rel="noopener">Verlo en Instagram</a></p>';
    });
  }));
  modal.addEventListener('click', (e) => { if (e.target === modal || e.target.closest('[data-close]')) modal.close(); });
  modal.addEventListener('close', () => { stage.innerHTML = ''; });
})();
