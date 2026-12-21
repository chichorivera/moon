/* MOON · dossier técnico
   Todo lo que se ve en el plano y en las listas sale de los datos de abajo.
   Para mover a alguien o cambiar un equipo, edita solo esta parte.

   El escenario se dibuja en 1000 × 560 (x de izquierda a derecha, y de fondo a frente),
   siempre visto desde el público: x = 0 es la izquierda del público.
   "tip" es lo que dice la ventanita al pasar el mouse o tocar el elemento: [título, explicación]. */
(() => {
  const MUSICOS = [
    { id: 'carlos', nombre: 'Carlos Astengo',    rol: 'Guitarra',       x: 210, y: 420, tip: 'Monitor M3. Su guitarra va por el canal 11.' },
    { id: 'seba',   nombre: 'Seba Aguirre',      rol: 'Guitarra y voz', x: 420, y: 420, tip: 'Monitor M1. Guitarra en el canal 10 y voz en el 15.' },
    { id: 'martin', nombre: 'Martín Ganora',     rol: 'Bajo y voz',     x: 600, y: 420, tip: 'Monitor M2. Bajo en el canal 9 y voz en el 16.' },
    { id: 'jota',   nombre: 'Jota Cabrera',      rol: 'Saxo',           x: 800, y: 420, tip: 'Monitor M4. Saxo en el canal 14.' },
    { id: 'tincho', nombre: 'Tincho Norambuena', rol: 'Batería y voz',  x: 500, y: 190, tip: 'Monitor M6. Batería en los canales 1 a 8 y voz en el 18.' },
    { id: 'chicho', nombre: 'Chicho Rivera',     rol: 'Teclados y voz', x: 805, y: 195, tip: 'Monitor M5. Teclados en los canales 12 y 13, voz en el 17.' },
  ];

  // tipo: mic, monitor, amp, di, salida, corriente, teclado, bateria, tarima, pedal
  const EQUIPOS = [
    { tipo: 'tarima', x: 500, y: 172, w: 240, h: 180, texto: 'Tarima 2 × 2 m',
      tip: ['Tarima de batería', 'De 2 × 2 m, al centro y al fondo del escenario.'] },
    { tipo: 'bateria', x: 500, y: 160,
      tip: ['Batería de Tincho', 'Ocho micrófonos: bombo, caja, hi-hat, tres toms y dos overheads. Canales 1 a 8.'] },
    { tipo: 'mic', x: 412, y: 212, texto: 'Voz 4', lado: 'izq',
      tip: ['Voz 4 · Tincho', 'SM58 en pedestal con brazo, para cantar desde la batería. Canal 18.'] },
    { tipo: 'monitor', x: 652, y: 190, texto: 'M6', rot: -90,
      tip: ['Monitor M6 · Tincho', 'Bajo, bombo, su voz y las voces.'] },

    { tipo: 'amp', x: 170, y: 80, texto: 'Amp. guitarra',
      tip: ['Amplificador de Carlos', 'Se microfonea con un SM57. Canal 11.'] },
    { tipo: 'pedal', x: 210, y: 470, tip: ['Pedalera de Carlos', 'Efectos de guitarra. Va por delante, entre él y su monitor.'] },
    { tipo: 'monitor', x: 210, y: 525, texto: 'M3', tip: ['Monitor M3 · Carlos', 'Su guitarra y las voces.'] },
    { tipo: 'corriente', x: 238, y: 80, tip: ['Toma de 220 V', 'Para el amplificador y la pedalera de Carlos.'] },

    { tipo: 'amp', x: 320, y: 80, texto: 'Amp. guitarra',
      tip: ['Amplificador de Seba', 'Se microfonea con un SM57. Canal 10.'] },
    { tipo: 'mic', x: 420, y: 462, texto: 'Voz 1', tip: ['Voz 1 · Seba', 'SM58 en pedestal con brazo. Canal 15.'] },
    { tipo: 'pedal', x: 372, y: 470, tip: ['Pedalera de Seba', 'Efectos de guitarra, a su izquierda.'] },
    { tipo: 'monitor', x: 420, y: 525, texto: 'M1', tip: ['Monitor M1 · Seba', 'Su voz, su guitarra y el bombo.'] },
    { tipo: 'corriente', x: 388, y: 80, tip: ['Toma de 220 V', 'Para el amplificador y la pedalera de Seba.'] },

    { tipo: 'amp', x: 680, y: 80, texto: 'Amp. bajo',
      tip: ['Amplificador de bajo', 'Es el sonido de escenario de Martín. A la mesa va por la caja DI.'] },
    { tipo: 'di', x: 750, y: 80, texto: 'DI', tip: ['Caja DI del bajo', 'Lleva el bajo directo a la mesa. Canal 9.'] },
    { tipo: 'mic', x: 600, y: 462, texto: 'Voz 2', tip: ['Voz 2 · Martín', 'SM58 en pedestal con brazo. Canal 16.'] },
    { tipo: 'pedal', x: 552, y: 470, tip: ['Pedalera de Martín', 'Efectos de bajo, a su izquierda.'] },
    { tipo: 'monitor', x: 600, y: 525, texto: 'M2', tip: ['Monitor M2 · Martín', 'Su voz, el bajo y la batería.'] },
    { tipo: 'corriente', x: 612, y: 80, tip: ['Toma de 220 V', 'Para el amplificador de bajo y la pedalera de Martín.'] },

    { tipo: 'mic', x: 800, y: 462, texto: 'Saxo', tip: ['Micrófono del saxo', 'Beta 98 o SM57 apuntando a la campana. Canal 14.'] },
    { tipo: 'monitor', x: 800, y: 525, texto: 'M4', tip: ['Monitor M4 · Jota', 'Saxo, teclados y las voces.'] },

    { tipo: 'teclado', x: 805, y: 150, w: 180, texto: 'Teclados',
      tip: ['Teclados de Chicho', 'Use los teclados que use, todo sale mezclado en una sola salida estéreo balanceada.'] },
    { tipo: 'salida', x: 925, y: 150, texto: 'Salida L / R',
      tip: ['Salida estéreo balanceada', 'Dos líneas balanceadas, L y R, directo a la caja de escenario. No necesita DI. Canales 12 y 13.'] },
    { tipo: 'mic', x: 862, y: 186, texto: 'Voz 3', tip: ['Voz 3 · Chicho', 'SM58 en pedestal con brazo. Canal 17.'] },
    { tipo: 'monitor', x: 805, y: 300, texto: 'M5', rot: 180, tip: ['Monitor M5 · Chicho', 'Teclados, su voz, las voces y el bajo.'] },
    { tipo: 'corriente', x: 925, y: 108, tip: ['Toma de 220 V', 'Para los teclados de Chicho.'] },
  ];

  const CANALES = [
    ['Bombo', 'Beta 52 o D112'], ['Caja', 'SM57'], ['Hi-hat', 'Condensador'],
    ['Tom 1', 'e604 o SM57'], ['Tom 2', 'e604 o SM57'], ['Tom de piso', 'e604 o SM57'],
    ['Overhead L', 'Condensador'], ['Overhead R', 'Condensador'],
    ['Bajo', 'DI'], ['Guitarra Seba', 'SM57'], ['Guitarra Carlos', 'SM57'],
    ['Teclados L', 'Línea balanceada'], ['Teclados R', 'Línea balanceada'], ['Saxo', 'Beta 98 o SM57'],
    ['Voz Seba', 'SM58'], ['Voz Martín', 'SM58'],
    ['Voz Chicho', 'SM58'], ['Voz Tincho', 'SM58 con brazo'],
  ];

  const MONITORES = [
    ['M1', 'Seba', 'Su voz, su guitarra y bombo'],
    ['M2', 'Martín', 'Su voz, bajo y batería'],
    ['M3', 'Carlos', 'Su guitarra y voces'],
    ['M4', 'Jota', 'Saxo, teclados y voces'],
    ['M5', 'Chicho', 'Teclados, su voz, voces y bajo'],
    ['M6', 'Tincho', 'Bajo, bombo, su voz y voces'],
  ];

  const NECESITAMOS = [
    ['Escenario', '6 × 4 m como mínimo'],
    ['Batería', 'Tarima de 2 × 2 m'],
    ['Corriente', '220 V en cada punto marcado en el plano'],
    ['Monitores', '6 mezclas independientes'],
    ['Mesa', '18 canales'],
    ['Sonido', 'Un técnico del lugar en la prueba y en el show'],
  ];

  /* ---------- dibujo ---------- */
  const plot = document.getElementById('stagePlot');
  if (!plot) return;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };
  const text = (g, x, y, str, cls, anchor = 'middle') => { const t = el('text', { x, y, class: cls, 'text-anchor': anchor }, g); t.textContent = str; return t; };

  const svg = el('svg', { viewBox: '0 0 1000 640', role: 'img', 'aria-label': 'Plano del escenario de MOON visto desde el público' });
  const defs = el('defs', {}, svg);
  const spot = el('radialGradient', { id: 'spSpot' }, defs);
  el('stop', { offset: '0', 'stop-color': '#EEF0F3', 'stop-opacity': '.16' }, spot);
  el('stop', { offset: '.55', 'stop-color': '#EEF0F3', 'stop-opacity': '.05' }, spot);
  el('stop', { offset: '1', 'stop-color': '#EEF0F3', 'stop-opacity': '0' }, spot);
  const fade = el('linearGradient', { id: 'spFade' }, defs);
  [['0', 0], ['.12', 1], ['.88', 1], ['1', 0]].forEach(([o, a]) => el('stop', { offset: o, 'stop-color': '#fff', 'stop-opacity': a }, fade));
  const mask = el('mask', { id: 'spLip', maskUnits: 'userSpaceOnUse', x: 0, y: 540, width: 1000, height: 50 }, defs);
  el('rect', { x: 20, y: 556, width: 960, height: 20, fill: 'url(#spFade)' }, mask);

  // escenario: fondo y costados en línea fina; el borde de adelante es el prisma del logo
  el('path', { d: 'M20 560V34H980V560', class: 'sp-stage' }, svg);
  text(svg, 20, 20, 'Fondo del escenario', 'sp-edge', 'start');
  const lip = el('g', { mask: 'url(#spLip)', class: 'sp-lip' }, svg);
  ['--rojo', '--ambar', '--cian'].forEach((c, i) => el('line', { x1: 20, y1: 562 + i * 6, x2: 980, y2: 562 + i * 6, style: `stroke:var(${c})` }, lip));
  text(svg, 500, 618, 'Público', 'sp-public');
  text(svg, 20, 618, 'Izquierda', 'sp-side', 'start');
  text(svg, 980, 618, 'Derecha', 'sp-side', 'end');

  // focos: uno por músico, debajo de todo
  const spots = el('g', {}, svg);
  MUSICOS.forEach((m) => el('circle', { cx: m.x, cy: m.y, r: 110, fill: 'url(#spSpot)', class: 'sp-spot' }, spots));

  const draw = {
    tarima: (g, e) => { el('rect', { x: e.x - e.w / 2, y: e.y - e.h / 2, width: e.w, height: e.h, rx: 2, class: 'sp-riser' }, g); text(g, e.x + e.w / 2, e.y + e.h / 2 + 20, e.texto, 'sp-small', 'end'); },
    bateria: (g, e) => {
      [[0, 14, 25], [-50, 18, 14], [-26, -22, 12], [26, -22, 12], [56, 20, 17]].forEach(([dx, dy, r]) => el('circle', { cx: e.x + dx, cy: e.y + dy, r, class: 'sp-line' }, g));
      [[-82, -8, 15], [-62, -50, 19], [68, -48, 21]].forEach(([dx, dy, r]) => el('circle', { cx: e.x + dx, cy: e.y + dy, r, class: 'sp-line sp-thin' }, g));
    },
    amp: (g, e) => {
      el('rect', { x: e.x - 36, y: e.y - 20, width: 72, height: 40, rx: 3, class: 'sp-line' }, g);
      for (let i = 0; i < 3; i++) el('line', { x1: e.x - 26, y1: e.y - 8 + i * 8, x2: e.x + 26, y2: e.y - 8 + i * 8, class: 'sp-thin' }, g);
      text(g, e.x, e.y + 38, e.texto, 'sp-small');
    },
    di: (g, e) => { el('rect', { x: e.x - 13, y: e.y - 10, width: 26, height: 20, rx: 2, class: 'sp-line' }, g); text(g, e.x, e.y + 32, e.texto, 'sp-small'); },
    salida: (g, e) => {
      ['L', 'R'].forEach((c, i) => { el('circle', { cx: e.x - 12 + i * 24, cy: e.y, r: 9, class: 'sp-line' }, g); text(g, e.x - 12 + i * 24, e.y + 4, c, 'sp-jack'); });
      text(g, e.x, e.y + 32, e.texto, 'sp-small');
    },
    teclado: (g, e) => {
      el('rect', { x: e.x - e.w / 2, y: e.y - 14, width: e.w, height: 28, rx: 2, class: 'sp-line' }, g);
      for (let i = 1; i < 15; i++) el('line', { x1: e.x - e.w / 2 + i * e.w / 15, y1: e.y - 14, x2: e.x - e.w / 2 + i * e.w / 15, y2: e.y + 4, class: 'sp-thin' }, g);
      text(g, e.x, e.y - 24, e.texto, 'sp-small');
    },
    mic: (g, e) => {
      const izq = e.lado === 'izq';
      el('line', { x1: e.x, y1: e.y, x2: e.x + (izq ? -14 : 14), y2: e.y + 20, class: 'sp-line' }, g);
      el('circle', { cx: e.x, cy: e.y, r: 6, class: 'sp-line sp-mic' }, g);
      text(g, e.x + (izq ? -14 : 14), e.y + 36, e.texto, 'sp-small');
    },
    pedal: (g, e) => { el('rect', { x: e.x - 22, y: e.y - 7, width: 44, height: 14, rx: 2, class: 'sp-line sp-thin' }, g); },
    monitor: (g, e) => {
      const w = el('g', { transform: `rotate(${e.rot || 0} ${e.x} ${e.y})` }, g);
      el('path', { d: `M${e.x - 32} ${e.y + 13}L${e.x - 22} ${e.y - 13}H${e.x + 22}L${e.x + 32} ${e.y + 13}Z`, class: 'sp-line' }, w);
      text(g, e.x, e.y + 5, e.texto, 'sp-mon');
    },
    corriente: (g, e) => { el('path', { d: `M${e.x + 2} ${e.y - 10}L${e.x - 5} ${e.y + 2}H${e.x}L${e.x - 2} ${e.y + 10}L${e.x + 5} ${e.y - 2}H${e.x}Z`, class: 'sp-power' }, g); },
  };
  const tips = new Map();
  const hit = (g, tip) => { g.classList.add('sp-hit'); g.setAttribute('tabindex', '0'); g.setAttribute('aria-label', tip.join('. ')); tips.set(g, tip); };

  const gear = el('g', {}, svg);
  EQUIPOS.forEach((e) => {
    if (!draw[e.tipo]) return;
    const g = el('g', { class: 'sp-gear sp-g-' + e.tipo }, gear);
    draw[e.tipo](g, e);
    if (e.tip) hit(g, e.tip);
  });

  // músicos encima de todo: vistos desde arriba, bajo su foco
  const people = el('g', {}, svg);
  MUSICOS.forEach((m) => {
    const g = el('g', { class: 'sp-person' }, people);
    el('circle', { cx: m.x, cy: m.y, r: 16, class: 'sp-head' }, g);
    el('circle', { cx: m.x, cy: m.y, r: 3.5, class: 'sp-core' }, g);
    const ty = m.y < 300 ? m.y + 46 : m.y - 50;
    text(g, m.x, ty, m.nombre, 'sp-name');
    text(g, m.x, ty + 18, m.rol, 'sp-role');
    hit(g, [m.nombre + ' · ' + m.rol, m.tip]);
  });

  plot.appendChild(svg);

  // zona de toque generosa: un rectángulo invisible un poco más grande que cada elemento
  svg.querySelectorAll('.sp-hit').forEach((g) => {
    const b = g.getBBox();
    const pad = g.classList.contains('sp-g-tarima') ? 0 : 8;
    const r = el('rect', { x: b.x - pad, y: b.y - pad, width: b.width + pad * 2, height: b.height + pad * 2, class: 'sp-hitbox' });
    g.insertBefore(r, g.firstChild);
  });

  /* ---------- ventanita explicativa ---------- */
  const tip = document.createElement('div');
  tip.className = 'stage__tip';
  tip.setAttribute('role', 'tooltip');
  tip.hidden = true;
  plot.appendChild(tip);
  let actual = null;

  const abrir = (g) => {
    const [titulo, texto] = tips.get(g);
    tip.innerHTML = `<b>${titulo}</b><span>${texto}</span>`;
    tip.hidden = false;
    if (actual) actual.classList.remove('is-on');
    actual = g; g.classList.add('is-on');
    const P = plot.getBoundingClientRect();
    const V = plot.parentElement.getBoundingClientRect();   // la parte del plano que se ve (en celular se desliza)
    tip.style.maxWidth = Math.min(260, V.width - 24) + 'px';
    const r = (g.querySelector('.sp-hitbox') || g).getBoundingClientRect();
    const w = tip.offsetWidth, h = tip.offsetHeight;
    const min = Math.max(0, V.left - P.left) + 12 + w / 2, max = Math.min(P.width, V.right - P.left) - 12 - w / 2;
    const cx = Math.min(Math.max(r.left + r.width / 2 - P.left, min), max);
    const arriba = r.top - P.top > h + 16;
    const ex = r.left + r.width / 2 - P.left;   // la flechita apunta al elemento aunque la ventanita se corra
    tip.style.setProperty('--ax', Math.min(Math.max(ex - (cx - w / 2), 14), w - 14) + 'px');
    tip.style.left = cx + 'px';
    tip.style.top = (arriba ? r.top - P.top - 10 : r.bottom - P.top + 10) + 'px';
    tip.classList.toggle('is-below', !arriba);
  };
  const cerrar = () => { tip.hidden = true; if (actual) actual.classList.remove('is-on'); actual = null; };

  tips.forEach((_, g) => {
    g.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') abrir(g); });
    g.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') cerrar(); });
    g.addEventListener('click', (e) => { e.stopPropagation(); if (actual === g && e.pointerType !== 'mouse') cerrar(); else abrir(g); });
    g.addEventListener('focus', () => abrir(g));
    g.addEventListener('blur', cerrar);
  });
  document.addEventListener('click', cerrar);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrar(); });
  plot.parentElement.addEventListener('scroll', cerrar, { passive: true });

  /* ---------- listas ---------- */
  const list = (id, rows) => { const n = document.getElementById(id); if (n) n.innerHTML = rows.join(''); };
  list('inputList', CANALES.map(([src, mic], i) => `<li><span class="d-n">${i + 1}</span><b>${src}</b><span>${mic}</span></li>`));
  list('monitorList', MONITORES.map(([m, para, mix]) => `<li><span class="d-n">${m}</span><b>${para}</b><span>${mix}</span></li>`));
  list('needsList', NECESITAMOS.map(([k, v]) => `<li><b>${k}</b><span>${v}</span></li>`));

  /* ---------- guardar en PDF solo el dossier ---------- */
  const btn = document.getElementById('dossierPrint');
  if (btn) btn.addEventListener('click', (e) => {
    e.stopPropagation(); cerrar();
    document.documentElement.classList.add('print-dossier');
    window.print();
  });
  window.addEventListener('afterprint', () => document.documentElement.classList.remove('print-dossier'));
})();
