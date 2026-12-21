/* MOON · dossier técnico
   Todo lo que se ve en el plano y en las listas sale de los datos de abajo.
   Para mover a alguien o cambiar un equipo, edita solo esta parte.

   El escenario se dibuja en 1000 × 560 (x de izquierda a derecha, y de fondo a frente),
   siempre visto desde el público: x = 0 es la izquierda del público.
   "de" dice a qué músico pertenece cada cosa: se enciende cuando lo eligen. */
(() => {
  const MUSICOS = [
    { id: 'carlos', nombre: 'Carlos Astengo',    rol: 'Guitarra',       x: 210, y: 420 },
    { id: 'seba',   nombre: 'Seba Aguirre',      rol: 'Guitarra y voz', x: 420, y: 420 },
    { id: 'martin', nombre: 'Martín Ganora',     rol: 'Bajo y voz',     x: 600, y: 420 },
    { id: 'jota',   nombre: 'Jota Cabrera',      rol: 'Saxo',           x: 800, y: 420 },
    { id: 'tincho', nombre: 'Tincho Norambuena', rol: 'Batería y voz',  x: 500, y: 190 },
    { id: 'chicho', nombre: 'Chicho Rivera',     rol: 'Teclados y voz', x: 805, y: 195 },
  ];

  // tipo: mic, monitor, amp, di, corriente, teclado, bateria, tarima, pedal
  const EQUIPOS = [
    { tipo: 'tarima',  de: 'tincho', x: 500, y: 172, w: 240, h: 180, texto: 'Tarima 2 × 2 m' },
    { tipo: 'bateria', de: 'tincho', x: 500, y: 160 },
    { tipo: 'mic',     de: 'tincho', x: 412, y: 212, texto: 'Voz 4', lado: 'izq' },
    { tipo: 'monitor', de: 'tincho', x: 652, y: 190, texto: 'M6', rot: -90 },

    { tipo: 'amp',     de: 'carlos', x: 170, y: 80, texto: 'Amp. guitarra' },
    { tipo: 'pedal',   de: 'carlos', x: 210, y: 470 },
    { tipo: 'monitor', de: 'carlos', x: 210, y: 525, texto: 'M3' },
    { tipo: 'corriente', de: 'carlos', x: 238, y: 80 },

    { tipo: 'amp',     de: 'seba', x: 320, y: 80, texto: 'Amp. guitarra' },
    { tipo: 'mic',     de: 'seba', x: 420, y: 462, texto: 'Voz 1' },
    { tipo: 'pedal',   de: 'seba', x: 372, y: 470 },
    { tipo: 'monitor', de: 'seba', x: 420, y: 525, texto: 'M1' },
    { tipo: 'corriente', de: 'seba', x: 388, y: 80 },

    { tipo: 'amp',     de: 'martin', x: 680, y: 80, texto: 'Amp. bajo' },
    { tipo: 'di',      de: 'martin', x: 750, y: 80, texto: 'DI' },
    { tipo: 'mic',     de: 'martin', x: 600, y: 462, texto: 'Voz 2' },
    { tipo: 'pedal',   de: 'martin', x: 552, y: 470 },
    { tipo: 'monitor', de: 'martin', x: 600, y: 525, texto: 'M2' },
    { tipo: 'corriente', de: 'martin', x: 612, y: 80 },

    { tipo: 'mic',     de: 'jota', x: 800, y: 462, texto: 'Saxo' },
    { tipo: 'monitor', de: 'jota', x: 800, y: 525, texto: 'M4' },

    { tipo: 'teclado', de: 'chicho', x: 805, y: 150, w: 180, texto: 'Teclados' },
    { tipo: 'di',      de: 'chicho', x: 925, y: 150, texto: 'DI ×2' },
    { tipo: 'mic',     de: 'chicho', x: 862, y: 186, texto: 'Voz 3' },
    { tipo: 'monitor', de: 'chicho', x: 805, y: 300, texto: 'M5', rot: 180 },
    { tipo: 'corriente', de: 'chicho', x: 925, y: 108 },
  ];

  const CANALES = [
    ['Bombo', 'Beta 52 o D112', 'tincho'], ['Caja', 'SM57', 'tincho'], ['Hi-hat', 'Condensador', 'tincho'],
    ['Tom 1', 'e604 o SM57', 'tincho'], ['Tom 2', 'e604 o SM57', 'tincho'], ['Tom de piso', 'e604 o SM57', 'tincho'],
    ['Overhead L', 'Condensador', 'tincho'], ['Overhead R', 'Condensador', 'tincho'],
    ['Bajo', 'DI', 'martin'], ['Guitarra Seba', 'SM57', 'seba'], ['Guitarra Carlos', 'SM57', 'carlos'],
    ['Teclados L', 'DI', 'chicho'], ['Teclados R', 'DI', 'chicho'], ['Saxo', 'Beta 98 o SM57', 'jota'],
    ['Voz Seba', 'SM58', 'seba'], ['Voz Martín', 'SM58', 'martin'],
    ['Voz Chicho', 'SM58', 'chicho'], ['Voz Tincho', 'SM58 con brazo', 'tincho'],
  ];

  const MONITORES = [
    ['M1', 'Seba', 'Su voz, su guitarra y bombo', 'seba'],
    ['M2', 'Martín', 'Su voz, bajo y batería', 'martin'],
    ['M3', 'Carlos', 'Su guitarra y voces', 'carlos'],
    ['M4', 'Jota', 'Saxo, teclados y voces', 'jota'],
    ['M5', 'Chicho', 'Teclados, su voz, voces y bajo', 'chicho'],
    ['M6', 'Tincho', 'Bajo, bombo, su voz y voces', 'tincho'],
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
  const section = plot.closest('.dossier');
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
  MUSICOS.forEach((m) => el('circle', { cx: m.x, cy: m.y, r: 110, fill: 'url(#spSpot)', class: 'sp-spot', 'data-who': m.id }, spots));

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
  const gear = el('g', {}, svg);
  EQUIPOS.forEach((e) => draw[e.tipo] && draw[e.tipo](el('g', { class: 'sp-gear', 'data-who': e.de }, gear), e));

  // músicos encima de todo: vistos desde arriba, bajo su foco
  const people = el('g', {}, svg);
  MUSICOS.forEach((m) => {
    const g = el('g', { class: 'sp-person', 'data-who': m.id }, people);
    el('circle', { cx: m.x, cy: m.y, r: 16, class: 'sp-head' }, g);
    el('circle', { cx: m.x, cy: m.y, r: 3.5, class: 'sp-core' }, g);
    const atras = m.y < 300;
    const ty = atras ? m.y + 46 : m.y - 50;
    text(g, m.x, ty, m.nombre, 'sp-name');
    text(g, m.x, ty + 18, m.rol, 'sp-role');
  });

  plot.appendChild(svg);

  /* ---------- listas ---------- */
  const list = (id, rows) => { const n = document.getElementById(id); if (n) n.innerHTML = rows.join(''); };
  list('inputList', CANALES.map(([src, mic, who], i) => `<li data-who="${who}"><span class="d-n">${i + 1}</span><b>${src}</b><span>${mic}</span></li>`));
  list('monitorList', MONITORES.map(([m, para, mix, who]) => `<li data-who="${who}"><span class="d-n">${m}</span><b>${para}</b><span>${mix}</span></li>`));
  list('needsList', NECESITAMOS.map(([k, v]) => `<li><b>${k}</b><span>${v}</span></li>`));

  /* ---------- elegir a un músico: se enciende lo suyo y el resto se apaga ---------- */
  const who = document.getElementById('stageWho');
  if (who) who.innerHTML = MUSICOS.map((m) => `<button type="button" data-who="${m.id}" aria-pressed="false">${m.nombre.split(' ')[0]}<small>${m.rol}</small></button>`).join('');
  let fijo = null;
  const show = (id) => {
    if (id) section.dataset.sel = id; else delete section.dataset.sel;
    section.querySelectorAll('[data-who]').forEach((n) => n.classList.toggle('is-on', n.dataset.who === id));
  };
  const buttons = [...section.querySelectorAll('.stage__who button')];
  buttons.forEach((b) => b.addEventListener('click', () => {
    fijo = fijo === b.dataset.who ? null : b.dataset.who;
    buttons.forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.who === fijo)));
    show(fijo);
  }));
  // con mouse, basta pasar por encima de un músico, su equipo o una fila
  if (window.matchMedia('(hover: hover)').matches) section.querySelectorAll('.sp-person, .sp-gear, .dossier__rows [data-who]').forEach((n) => {
    n.addEventListener('mouseenter', () => show(n.dataset.who));
    n.addEventListener('mouseleave', () => show(fijo));
  });
  // en el plano, tocar a un músico también lo elige
  svg.querySelectorAll('.sp-person').forEach((n) => n.addEventListener('click', () => {
    const b = buttons.find((x) => x.dataset.who === n.dataset.who);
    if (b) b.click();
  }));

  /* ---------- guardar en PDF solo el dossier ---------- */
  const btn = document.getElementById('dossierPrint');
  if (btn) btn.addEventListener('click', () => {
    fijo = null; show(null);
    buttons.forEach((x) => x.setAttribute('aria-pressed', 'false'));
    document.documentElement.classList.add('print-dossier');
    window.print();
  });
  window.addEventListener('afterprint', () => document.documentElement.classList.remove('print-dossier'));
})();
