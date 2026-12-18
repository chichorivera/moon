/* MOON · Sintetizador de 3 octavas (C3 a C6)
   - Si existen los mp3 en assets/audio/notas/ (C3.mp3, Cs3.mp3, D3.mp3 … C6.mp3), toca esos archivos.
   - Si no, usa un sintetizador monofónico tipo Moog generado con Web Audio (sierra + filtro + glide + vibrato).
   - La base de fondo es assets/audio/fondo.mp3; si no existe, suena un colchón en Sol menor generado. */
(() => {
  const root = document.getElementById('synth');
  if (!root) return;

  const NOTES_DIR = 'assets/audio/notas/';
  const BG_FILE = 'assets/audio/fondo.mp3';
  const NAMES = ['C', 'Cs', 'D', 'Ds', 'E', 'F', 'Fs', 'G', 'Gs', 'A', 'As', 'B'];
  const LABEL = ['Do', 'Do♯', 'Re', 'Mi♭', 'Mi', 'Fa', 'Fa♯', 'Sol', 'La♭', 'La', 'Si♭', 'Si'];
  const FIRST = 48, LAST = 84; // C3..C6
  const COMPUTER = { z: 48, s: 49, x: 50, d: 51, c: 52, v: 53, g: 54, b: 55, h: 56, n: 57, j: 58, m: 59,
    q: 60, '2': 61, w: 62, '3': 63, e: 64, r: 65, '5': 66, t: 67, '6': 68, y: 69, '7': 70, u: 71,
    i: 72, '9': 73, o: 74, '0': 75, p: 76 };
  const KEYLABEL = Object.fromEntries(Object.entries(COMPUTER).map(([k, v]) => [v, k.toUpperCase()]));
  const OCT_COLOR = ['var(--rojo)', 'var(--ambar)', 'var(--cian)', 'var(--cian)'];
  const OCT_RGB = ['255,46,80', '251,180,6', '0,180,212', '0,180,212'];

  const keysEl = document.getElementById('keys');
  const scope = document.getElementById('scope');
  const powerBtn = document.getElementById('power');
  const bgBtn = document.getElementById('bgToggle');
  const status = document.getElementById('synthStatus');

  const fileName = (m) => NAMES[m % 12] + (Math.floor(m / 12) - 1);
  const isBlack = (m) => [1, 3, 6, 8, 10].includes(m % 12);
  const freq = (m) => 440 * Math.pow(2, (m - 69) / 12);

  /* ---------- construir teclado ---------- */
  const keyEls = {};
  const whites = [];
  for (let m = FIRST; m <= LAST; m++) if (!isBlack(m)) whites.push(m);
  for (let m = FIRST; m <= LAST; m++) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'key' + (isBlack(m) ? ' key--black' : '');
    b.dataset.note = m;
    b.tabIndex = -1;
    b.setAttribute('aria-label', LABEL[m % 12] + ' ' + (Math.floor(m / 12) - 1));
    const oct = Math.floor((m - FIRST) / 12);
    b.style.setProperty('--kc', OCT_COLOR[oct]);
    if (KEYLABEL[m]) b.innerHTML = `<span class="key__label">${KEYLABEL[m]}</span>`;
    if (isBlack(m)) {
      const wi = whites.indexOf(m - 1) + 1;
      b.style.left = `calc(${(wi / whites.length) * 100}% - (100% / ${whites.length} * .31))`;
    }
    keysEl.appendChild(b);
    keyEls[m] = b;
  }
  keysEl.tabIndex = 0;
  // en pantallas angostas el teclado se desliza: partir centrado en el Do central
  const scroller = document.getElementById('keysScroll');
  const centerKeys = () => { if (scroller && scroller.scrollWidth > scroller.clientWidth) scroller.scrollLeft = keyEls[60].offsetLeft - scroller.clientWidth * .3; };
  requestAnimationFrame(centerKeys);

  /* ---------- estado de audio ---------- */
  let ac = null, master, comp, analyser, mode = 'synth';
  let voice = null;            // voz monofónica del sintetizador
  const held = [];             // pila de notas presionadas (prioridad a la última)
  const buffers = {};          // mp3 por nota (promesas)
  const ready = {};            // mp3 ya decodificados: se tocan sin esperar
  let bg = null;               // base de fondo
  let bgWanted = localStorage.getItem('moon-bg') !== 'off';
  let powered = false, inView = false;

  /* ---------- parámetros (perillas) ---------- */
  const P = { cutoff: 676, resonance: 10, glide: .08, volume: .7 };
  root.querySelectorAll('.knob').forEach((k) => {
    const dial = k.querySelector('.knob__dial');
    const min = +k.dataset.min, max = +k.dataset.max, log = k.hasAttribute('data-log');
    const param = k.dataset.param;
    const toV = (x) => log ? Math.log(x / min) / Math.log(max / min) : (x - min) / (max - min);
    const fromV = (v) => log ? min * Math.pow(max / min, v) : min + v * (max - min);
    let v = toV(+k.dataset.value);
    const set = (nv) => {
      v = Math.max(0, Math.min(1, nv));
      const val = fromV(v);
      P[param] = val;
      dial.style.setProperty('--v', v);
      dial.setAttribute('aria-valuenow', param === 'cutoff' ? Math.round(val) : val.toFixed(2));
      applyParams();
    };
    set(v);
    let sy = 0, sv = 0;
    dial.addEventListener('pointerdown', (e) => { ensureAudio(); dial.setPointerCapture(e.pointerId); sy = e.clientY; sv = v; });
    dial.addEventListener('pointermove', (e) => { if (dial.hasPointerCapture(e.pointerId)) set(sv + (sy - e.clientY) / 160); });
    dial.addEventListener('wheel', (e) => { e.preventDefault(); set(v - Math.sign(e.deltaY) * .04); }, { passive: false });
    dial.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowRight'].includes(e.key)) { set(v + .05); e.preventDefault(); }
      if (['ArrowDown', 'ArrowLeft'].includes(e.key)) { set(v - .05); e.preventDefault(); }
    });
  });

  /* ---------- audio ---------- */

  const A = window.MOON_AUDIO;
  // explicit = la persona tocó el instrumento: eso activa el sonido aunque haya entrado sin sonido
  function ensureAudio(explicit = true) {
    if (explicit && A && !A.enabled) A.setEnabled(true);
    if (ac) { if (ac.state === 'suspended') ac.resume(); return ac; }
    ac = A ? A.context() : null;
    if (!ac) { status.textContent = 'Tu navegador no permite reproducir audio aquí.'; return null; }
    comp = ac.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    master = ac.createGain(); master.gain.value = P.volume;
    analyser = ac.createAnalyser(); analyser.fftSize = 2048;
    master.connect(comp); comp.connect(analyser); analyser.connect(A.bus);
    detectSamples();
    setPower(true);
    return ac;
  }

  async function detectSamples() {
    try {
      const r = await fetch(NOTES_DIR + 'C4.mp3', { method: 'HEAD' });
      if (r.ok) { mode = 'samples'; for (let m = FIRST; m <= LAST; m++) loadBuffer(m); }
    } catch (_) { /* sin mp3: se queda en modo sintetizador */ }
  }
  // Las muestras duran 1 a 4 s y su volumen va y viene (los osciladores desafinados "respiran").
  // Repetir siempre el mismo tramo deja oír un ciclo; en cambio, mientras la tecla siga apretada se
  // encadenan trozos tomados de puntos distintos del sostenido, con fundidos largos, en fase con la onda
  // y con el volumen compensado. Aquí se mide cada muestra una vez para poder hacerlo.
  function analyze(buf) {
    const sr = buf.sampleRate, d = buf.getChannelData(0);
    const hop = Math.round(sr * .01), F = Math.floor(buf.length / hop);
    const db = new Float32Array(F);
    for (let f = 0; f < F; f++) {
      let e = 0; for (let k = f * hop; k < (f + 1) * hop; k++) e += d[k] * d[k];
      db[f] = 10 * Math.log10(e / hop + 1e-12);
    }
    const a = .1, b = buf.duration - .14;          // sin el comienzo ni el corte del final
    let mean = 0, n = 0;
    for (let f = Math.floor(a * 100); f < Math.floor(b * 100); f++) { mean += db[f]; n++; }
    return { buf, d, sr, db, a, b, mean: mean / Math.max(1, n), ok: b - a > .45 };
  }
  function levelAt(s, off, dur) {
    let m = 0, n = 0;
    for (let f = Math.floor(off * 100); f < Math.floor((off + dur) * 100) && f < s.db.length; f++) { m += s.db[f]; n++; }
    return n ? m / n : s.mean;
  }
  // busca, cerca de "cand", el punto cuya forma de onda calza con la que está sonando en "pOut"
  function phaseMatch(s, pOut, cand, m) {
    const T = Math.round(s.sr / freq(m)), N = Math.min(2048, T * 6);
    const o = Math.round(pOut * s.sr), c0 = Math.round(cand * s.sr);
    let best = c0, bestV = -Infinity;
    for (let sh = -T; sh <= T; sh++) {
      const c = c0 + sh; if (c < 0 || c + N >= s.d.length) continue;
      let v = 0; for (let i = 0; i < N; i += 2) v += s.d[o + i] * s.d[c + i];
      if (v > bestV) { bestV = v; best = c; }
    }
    return best / s.sr;
  }
  async function loadBuffer(m) {
    if (buffers[m]) return buffers[m];
    buffers[m] = fetch(NOTES_DIR + encodeURIComponent(fileName(m)) + '.mp3')
      .then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); })
      .then((ab) => new Promise((res, rej) => ac.decodeAudioData(ab, res, rej)))
      .then(analyze)
      .catch(() => null)
      .then((smp) => { ready[m] = smp; return smp; });
    return buffers[m];
  }

  function applyParams() {
    if (!ac) return;
    const t = ac.currentTime;
    master.gain.setTargetAtTime(P.volume, t, .05);
    if (voice) {
      voice.filter.frequency.setTargetAtTime(P.cutoff, t, .05);
      voice.filter.Q.setTargetAtTime(P.resonance, t, .05);
    }
  }

  function makeVoice() {
    const t = ac.currentTime;
    const o1 = ac.createOscillator(), o2 = ac.createOscillator(), sub = ac.createOscillator();
    o1.type = 'sawtooth'; o2.type = 'sawtooth'; sub.type = 'square';
    o2.detune.value = 7; o1.detune.value = -5;
    const subG = ac.createGain(); subG.gain.value = .22;
    const mix = ac.createGain(); mix.gain.value = .32;
    const filter = ac.createBiquadFilter(); filter.type = 'lowpass';
    filter.frequency.value = P.cutoff; filter.Q.value = P.resonance;
    const vca = ac.createGain(); vca.gain.value = 0;
    // vibrato con entrada retardada, como en el solo
    const lfo = ac.createOscillator(); lfo.frequency.value = 5.2;
    const lfoG = ac.createGain(); lfoG.gain.value = 0;
    lfo.connect(lfoG); lfoG.connect(o1.detune); lfoG.connect(o2.detune); lfoG.connect(sub.detune);
    o1.connect(mix); o2.connect(mix); sub.connect(subG); subG.connect(mix);
    mix.connect(filter); filter.connect(vca); vca.connect(master);
    [o1, o2, sub, lfo].forEach((o) => o.start(t));
    return { o1, o2, sub, filter, vca, lfoG, all: [o1, o2, sub, lfo] };
  }

  function synthOn(m, legato) {
    const t = ac.currentTime;
    if (!voice) voice = makeVoice();
    const f = freq(m);
    const g = legato ? Math.max(.005, P.glide / 3) : .002;
    voice.o1.frequency.setTargetAtTime(f, t, g);
    voice.o2.frequency.setTargetAtTime(f, t, g);
    voice.sub.frequency.setTargetAtTime(f / 2, t, g);
    if (!legato) {
      voice.vca.gain.cancelScheduledValues(t);
      voice.vca.gain.setTargetAtTime(.9, t, .012);
      voice.filter.frequency.cancelScheduledValues(t);
      voice.filter.frequency.setValueAtTime(P.cutoff * .35, t);
      voice.filter.frequency.setTargetAtTime(P.cutoff, t, .09);
      voice.lfoG.gain.cancelScheduledValues(t);
      voice.lfoG.gain.setValueAtTime(0, t);
      voice.lfoG.gain.setTargetAtTime(14, t + .45, .4);
    }
  }
  function synthOff() {
    if (!voice) return;
    const t = ac.currentTime;
    voice.vca.gain.cancelScheduledValues(t);
    voice.vca.gain.setTargetAtTime(0, t, .18);
    voice.lfoG.gain.setTargetAtTime(0, t, .2);
  }

  // cada pulsación tiene un número: si la nota se soltó o se volvió a tocar mientras su mp3 cargaba,
  // la pulsación vieja ya no arranca. Así nunca quedan dos copias de la misma nota sonando
  const sampleVoices = {};
  const gen = {};
  const TRIM = .012;   // se salta el primer instante de la muestra: ahí está el clic filoso
  const curves = {};
  function curve(kind, k) { // fundidos de igual potencia, escalados por k
    const key = kind + k.toFixed(3); if (curves[key]) return curves[key];
    const c = new Float32Array(64);
    for (let i = 0; i < 64; i++) { const x = i / 63 * Math.PI / 2; c[i] = k * (kind === 'in' ? Math.sin(x) : Math.cos(x)); }
    return (curves[key] = c);
  }
  function piece(v, s, when, off, dur, xf, k, fadeIn) {
    const src = ac.createBufferSource(); src.buffer = s.buf;
    const g = ac.createGain(); src.connect(g); g.connect(v.lp);
    if (fadeIn) { g.gain.setValueAtTime(0, when); g.gain.setValueCurveAtTime(curve('in', k), when, xf); }
    else g.gain.setValueAtTime(k, when);
    g.gain.setValueCurveAtTime(curve('out', k), when + dur - xf, xf);
    src.start(when, off, dur + .01);
    v.srcs.push(src);
    src.onended = () => { const i = v.srcs.indexOf(src); if (i > -1) v.srcs.splice(i, 1); g.disconnect(); };
  }
  function startSample(m, s, legato) {
    const t0 = ac.currentTime + .004;
    const out = ac.createGain(), lp = ac.createBiquadFilter();
    lp.type = 'lowpass'; lp.Q.value = .7;
    lp.connect(out); out.connect(master);
    // ataque de Moog: el volumen sube en ~30 ms y el filtro se abre un poco después
    // ligada (otra tecla aún apretada): entra sin ataque ni barrido, como un Moog monofónico en legato
    out.gain.setValueAtTime(0, t0); out.gain.setTargetAtTime(1, t0, legato ? .004 : .011);
    if (legato) lp.frequency.setValueAtTime(15000, t0);
    else { lp.frequency.setValueAtTime(1400, t0); lp.frequency.setTargetAtTime(15000, t0 + .01, .06); }
    const v = { out, lp, srcs: [], timer: 0 };
    if (!s.ok) { // muestra demasiado corta para encadenar: suena entera y listo
      const src = ac.createBufferSource(); src.buffer = s.buf; src.connect(lp); src.start(t0, TRIM); v.srcs.push(src);
      return v;
    }
    const span = s.b - s.a;
    const dur = Math.min(1.3, span * .8), xf = Math.min(.4, dur / 2.5);
    // primer tramo: la muestra desde el comienzo hasta el final de su sostenido
    const headDur = s.b - TRIM;
    piece(v, s, t0, TRIM, headDur, xf, 1, false);
    let next = { t: t0 + headDur - xf, pOut: s.b - xf };
    const pump = () => {
      while (next.t < ac.currentTime + .8) {
        const cand = s.a + .02 + Math.random() * Math.max(0, span - dur - .04);
        let off = phaseMatch(s, next.pOut, cand, m);
        off = Math.max(s.a, Math.min(off, s.b - dur));
        const k = Math.max(.6, Math.min(1.6, Math.pow(10, (s.mean - levelAt(s, off, dur)) / 20)));
        piece(v, s, next.t, off, dur, xf, k, true);
        next = { t: next.t + dur - xf, pOut: off + dur - xf };
      }
      v.timer = setTimeout(pump, 200);
    };
    pump();
    return v;
  }
  function sampleOn(m, legato) {
    const my = gen[m] = (gen[m] || 0) + 1;
    killSample(m, .02);
    const go = (smp) => {
      if (gen[m] !== my || !held.includes(m)) return;
      if (!smp) { synthOn(m, false); sampleVoices[m] = { synth: true }; return; } // nota sin mp3
      sampleVoices[m] = startSample(m, smp, legato);
    };
    if (m in ready) go(ready[m]); else loadBuffer(m).then(go);
  }
  function sampleOff(m, fast) {
    gen[m] = (gen[m] || 0) + 1;
    killSample(m, fast ? .025 : .09);
  }
  function killSample(m, tc) {
    const v = sampleVoices[m]; if (!v) return;
    delete sampleVoices[m];
    if (v.synth) { synthOff(); return; }
    clearTimeout(v.timer);
    const t = ac.currentTime;
    v.out.gain.cancelScheduledValues(t);
    v.out.gain.setValueAtTime(v.out.gain.value, t);
    v.out.gain.setTargetAtTime(0, t, tc);
    v.srcs.forEach((src) => { try { src.stop(t + tc * 8); } catch (e) {} });
    setTimeout(() => v.out.disconnect(), (tc * 8 + .2) * 1000);
  }
  // red de seguridad: cualquier voz cuya tecla ya no está apretada se apaga
  setInterval(() => { for (const m in sampleVoices) if (!held.includes(+m)) killSample(m, .09); }, 300);

  const engine = {};           // con qué motor sonó cada nota apretada
  let lastColor = OCT_RGB[1];
  function noteOn(m) {
    if (!ensureAudio() || held.includes(m)) return;
    const legato = held.length > 0;
    held.push(m);
    keyEls[m] && keyEls[m].classList.add('is-down');
    lastColor = OCT_RGB[Math.floor((m - FIRST) / 12)];
    engine[m] = mode;
    if (mode === 'samples') sampleOn(m, legato); else synthOn(m, legato);
    keyEls[m] && keyEls[m].classList.remove('is-next');
    status.textContent = LABEL[m % 12] + ' ' + (Math.floor(m / 12) - 1) + (KEYLABEL[m] ? ', tecla ' + KEYLABEL[m] : '');
  }
  function noteOff(m) {
    const i = held.indexOf(m);
    if (i < 0) return;
    held.splice(i, 1);
    keyEls[m] && keyEls[m].classList.remove('is-down');
    const was = engine[m]; delete engine[m];
    if (was === 'samples') { sampleOff(m, held.length > 0); return; } // si sigue otra apretada, corte rápido
    const synthHeld = held.filter((x) => engine[x] !== 'samples');
    if (synthHeld.length) synthOn(synthHeld[synthHeld.length - 1], true); else synthOff();
  }
  function allOff() { [...held].forEach(noteOff); }

  /* ---------- base de fondo ---------- */
  // el archivo se decodifica una vez y se encadena consigo mismo con un cruce de XFADE segundos,
  // así el final que se apaga se funde con el comienzo y no se nota el corte
  const XFADE = 3;
  const files = {};
  function loadFile(url) {
    if (!files[url]) files[url] = fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then((b) => new Promise((ok, ko) => ac.decodeAudioData(b, ok, ko)));
    return files[url];
  }
  function bgVoice(b, when, fadeIn) {
    const src = ac.createBufferSource(); src.buffer = b.buf;
    const g = ac.createGain(); src.connect(g); g.connect(b.out);
    const dur = b.buf.duration;
    if (fadeIn) { g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(1, when + XFADE); }
    const fadeAt = when + dur - XFADE;
    g.gain.setValueAtTime(1, fadeAt); g.gain.linearRampToValueAtTime(0, when + dur);
    src.start(when); src.stop(when + dur + .05);
    b.nodes.push(src);
    src.onended = () => { const i = b.nodes.indexOf(src); if (i > -1) b.nodes.splice(i, 1); };
    b.timer = setTimeout(() => { if (bg === b) bgVoice(b, fadeAt, true); }, Math.max(0, (fadeAt - ac.currentTime - 1) * 1000));
  }
  function startBg() {
    if (!ac || !bgWanted || bg) return;
    const out = ac.createGain(); out.gain.value = 0; out.connect(master);
    const b = bg = { out, nodes: [] };
    loadFile(BG_FILE).then((buf) => {
      if (bg !== b) return;
      b.buf = buf; bgVoice(b, ac.currentTime + .05, false);
    }).catch(() => { if (bg === b) padSynth(out); });
    out.gain.setTargetAtTime(.78, ac.currentTime, 1.2); // +30% sobre .6
    bgBtn.setAttribute('aria-pressed', 'true');
  }
  // colchón en Sol menor: G2 D3 G3 Bb3 D4, con filtro que respira
  function padSynth(out) {
    const t = ac.currentTime;
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700; f.Q.value = 1.2;
    const lfo = ac.createOscillator(); lfo.frequency.value = .07;
    const lg = ac.createGain(); lg.gain.value = 420; lfo.connect(lg); lg.connect(f.frequency); lfo.start(t);
    const g = ac.createGain(); g.gain.value = .11; f.connect(g); g.connect(out);
    bg.nodes.push(lfo);
    [43, 50, 55, 58, 62].forEach((m, i) => {
      ['sawtooth', 'triangle'].forEach((type, j) => {
        const o = ac.createOscillator(); o.type = type; o.frequency.value = freq(m);
        o.detune.value = (j ? 6 : -6) + i;
        const og = ac.createGain(); og.gain.value = j ? .5 : .28;
        o.connect(og); og.connect(f); o.start(t); bg.nodes.push(o);
      });
    });
  }
  function stopBg() {
    if (!bg || !ac) return;
    const b = bg; bg = null;
    b.out.gain.setTargetAtTime(0, ac.currentTime, .6);
    clearTimeout(b.timer);
    setTimeout(() => { b.nodes.forEach((n) => { try { n.stop(); } catch (e) {} }); b.out.disconnect(); }, 3000);
  }
  bgBtn.addEventListener('click', () => {
    bgWanted = !bgWanted;
    localStorage.setItem('moon-bg', bgWanted ? 'on' : 'off');
    if (bgWanted) { ensureAudio(); startBg(); } else { stopBg(); bgBtn.setAttribute('aria-pressed', 'false'); }
  });
  if (!bgWanted) { bgBtn.setAttribute('aria-pressed', 'false'); }

  function setPower(on) {
    powered = on;
    powerBtn.setAttribute('aria-pressed', String(on));
    powerBtn.querySelector('.power__label').textContent = on ? 'Encendido' : 'Encender';
    root.classList.toggle('is-on', on);
    if (on) { ensureAudio(); if (inView) startBg(); }
    else { allOff(); stopBg(); stopPads(); }
  }
  powerBtn.addEventListener('click', () => { if (!ac) ensureAudio(); else setPower(!powered); });

  // "al tener el foco": la base suena mientras el instrumento está en pantalla
  new IntersectionObserver(([en]) => {
    inView = en.isIntersecting;
    if (inView && powered) startBg();
    if (!inView) { stopDemo(); stopBg(); stopPads(); allOff(); }
    // si entró con sonido, el instrumento se enciende solo al llegar
    if (inView && !ac && A && A.enabled && A.ready) ensureAudio(false);
  }, { threshold: .45 }).observe(root);
  root.addEventListener('focusin', () => { if (!ac) ensureAudio(); });
  // activar el sonido desde el menú estando frente al teclado
  A && A.onChange((on) => { if (on && inView && !ac) ensureAudio(false); });

  /* ---------- puntero: clic, arrastre y glissando ---------- */
  let dragging = false, current = null;
  const noteAt = (x, y) => { const el = document.elementFromPoint(x, y); return el && el.closest('.key') ? +el.closest('.key').dataset.note : null; };
  keysEl.addEventListener('pointerdown', (e) => {
    const n = noteAt(e.clientX, e.clientY); if (n == null) return;
    stopDemo();
    e.preventDefault();
    keysEl.setPointerCapture(e.pointerId);
    dragging = true; current = n; noteOn(n);
  });
  keysEl.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const n = noteAt(e.clientX, e.clientY);
    if (n !== current) { const prev = current; current = n; if (n != null) noteOn(n); if (prev != null) noteOff(prev); }
  });
  const up = () => { if (!dragging) return; dragging = false; if (current != null) noteOff(current); current = null; };
  keysEl.addEventListener('pointerup', up);
  keysEl.addEventListener('pointercancel', up);
  keysEl.addEventListener('lostpointercapture', up);

  /* ---------- teclado del computador ---------- */
  const typing = () => { const a = document.activeElement; return a && /INPUT|TEXTAREA|SELECT/.test(a.tagName); };
  window.addEventListener('keydown', (e) => {
    if (!inView || typing() || e.metaKey || e.ctrlKey || e.altKey) return;
    const m = COMPUTER[e.key.toLowerCase()]; if (m == null) return;
    e.preventDefault(); if (!e.repeat) { stopDemo(); noteOn(m); }
  });
  window.addEventListener('keyup', (e) => { const m = COMPUTER[e.key.toLowerCase()]; if (m != null) noteOff(m); });
  // si la ventana pierde el foco se pierde el keyup: se sueltan todas para que nada quede pegado
  window.addEventListener('blur', () => { stopDemo(); allOff(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { stopDemo(); allOff(); } });
  window.addEventListener('blur', allOff);


  /* ---------- demo: el solo se toca solo y las teclas se iluminan para aprenderlo ---------- */
  const demoBtn = document.getElementById('demoBtn');
  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const toMidi = (n) => { const r = /^([A-G])([#b]?)(\d)$/.exec(n); return r ? (+r[3] + 1) * 12 + PC[r[1]] + (r[2] === '#' ? 1 : r[2] === 'b' ? -1 : 0) : null; };
  const LOOKAHEAD = .9; // pulsos de anticipación con que se marca la próxima tecla
  let demo = null;
  function playDemo() {
    const solo = window.MOON_SOLO;
    if (!solo || !ensureAudio()) return;
    stopDemo(); allOff();
    const spb = 60 / (solo.bpm || 60);
    const notes = solo.notes.map(([n, b, d]) => ({ m: toMidi(n), b, e: b + d, on: false, off: false })).filter((x) => x.m >= FIRST && x.m <= LAST);
    demo = { notes, t0: performance.now() + 600, spb, raf: 0 };
    demoBtn.setAttribute('aria-pressed', 'true');
    demoBtn.querySelector('.demo__label').textContent = 'Detener';
    const tick = (now) => {
      if (!demo) return;
      const beat = (now - demo.t0) / 1000 / demo.spb;
      // anunciar las próximas
      for (const x of demo.notes) {
        const k = keyEls[x.m];
        const soon = !x.on && beat >= x.b - LOOKAHEAD && beat < x.b;
        if (k && soon) k.classList.add('is-next');
      }
      // primero las que empiezan (así una nota ligada hace glide), después las que terminan
      for (const x of demo.notes) if (!x.on && beat >= x.b) { x.on = true; noteOn(x.m); }
      for (const x of demo.notes) if (x.on && !x.off && beat >= x.e) {
        x.off = true;
        const relig = demo.notes.some((y) => y !== x && y.m === x.m && y.on && !y.off);
        if (!relig) noteOff(x.m);
      }
      if (demo.notes.every((x) => x.off)) { stopDemo(); return; }
      demo.raf = requestAnimationFrame(tick);
    };
    demo.raf = requestAnimationFrame(tick);
  }
  function stopDemo() {
    if (!demo) return;
    cancelAnimationFrame(demo.raf);
    demo = null;
    allOff();
    keysEl.querySelectorAll('.is-next').forEach((k) => k.classList.remove('is-next'));
    demoBtn.setAttribute('aria-pressed', 'false');
    demoBtn.querySelector('.demo__label').textContent = 'Demo';
  }
  demoBtn.addEventListener('click', () => { demo ? stopDemo() : playDemo(); });

  /* ---------- pads de efectos ---------- */
  // cada pad dispara su audio completo; si ya suena, un segundo toque lo apaga con un fundido
  const pads = [...document.querySelectorAll('.pad')].map((el) => ({ el, url: el.dataset.src, voice: null }));
  function padStop(p, fade = .25) {
    const v = p.voice; if (!v) return;
    p.voice = null;
    cancelAnimationFrame(v.raf);
    v.g.gain.cancelScheduledValues(ac.currentTime);
    v.g.gain.setTargetAtTime(0, ac.currentTime, fade / 3);
    setTimeout(() => { try { v.src.stop(); } catch (e) {} v.g.disconnect(); }, fade * 1000 + 200);
    p.el.setAttribute('aria-pressed', 'false'); p.el.style.setProperty('--p', 0);
  }
  function stopPads() { pads.forEach((p) => padStop(p, .6)); }
  function padPlay(p) {
    if (!ensureAudio()) return;
    p.el.classList.add('is-hit');
    setTimeout(() => p.el.classList.remove('is-hit'), 160);
    if (p.voice) { padStop(p); return; }
    p.el.setAttribute('aria-busy', 'true');
    loadFile(p.url).then((buf) => {
      p.el.removeAttribute('aria-busy');
      if (p.voice) return;
      const src = ac.createBufferSource(); src.buffer = buf;
      const g = ac.createGain(); g.gain.value = 1.6;
      src.connect(g); g.connect(master);
      const t0 = ac.currentTime; src.start(t0);
      const v = p.voice = { src, g, raf: 0 };
      src.onended = () => { if (p.voice === v) { p.voice = null; p.el.setAttribute('aria-pressed', 'false'); p.el.style.setProperty('--p', 0); cancelAnimationFrame(v.raf); } };
      p.el.setAttribute('aria-pressed', 'true');
      const ring = () => { p.el.style.setProperty('--p', Math.min(1, (ac.currentTime - t0) / buf.duration)); v.raf = requestAnimationFrame(ring); };
      ring();
    }).catch(() => { p.el.removeAttribute('aria-busy'); status.textContent = 'No se pudo cargar el efecto.'; });
  }
  pads.forEach((p) => p.el.addEventListener('pointerdown', (e) => { e.preventDefault(); padPlay(p); }));
  pads.forEach((p) => p.el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); padPlay(p); } }));

  /* ---------- osciloscopio ---------- */
  const sc = scope.getContext('2d');
  let data;
  function sizeScope() { const r = scope.getBoundingClientRect(); const d = Math.min(devicePixelRatio || 1, 2); scope.width = r.width * d; scope.height = r.height * d; }
  sizeScope(); window.addEventListener('resize', sizeScope);
  let scopeVisible = false;
  new IntersectionObserver(([en]) => { scopeVisible = en.isIntersecting; }).observe(scope);
  function drawScope() {
    requestAnimationFrame(drawScope);
    if (!scopeVisible) return;
    const w = scope.width, h = scope.height;
    sc.fillStyle = 'rgba(3,5,2,.35)'; sc.fillRect(0, 0, w, h);
    sc.strokeStyle = 'rgba(140,255,160,.07)'; sc.lineWidth = 1;
    for (let i = 1; i < 8; i++) { sc.beginPath(); sc.moveTo(w * i / 8, 0); sc.lineTo(w * i / 8, h); sc.stroke(); }
    sc.beginPath(); sc.moveTo(0, h / 2); sc.lineTo(w, h / 2); sc.stroke();
    sc.lineWidth = 2 * (devicePixelRatio > 1 ? 1.5 : 1);
    sc.strokeStyle = held.length ? 'rgb(150,255,170)' : 'rgba(150,255,170,.55)'; // fósforo verde
    sc.shadowColor = sc.strokeStyle; sc.shadowBlur = held.length ? 12 : 4;
    sc.beginPath();
    if (analyser) {
      data = data || new Float32Array(analyser.fftSize);
      analyser.getFloatTimeDomainData(data);
      // buscar un cruce por cero para estabilizar la onda
      let s = 0; for (let i = 1; i < 1024; i++) if (data[i - 1] < 0 && data[i] >= 0) { s = i; break; }
      const N = 1024;
      for (let i = 0; i < N; i++) { const x = i / N * w, y = h / 2 - data[s + i] * h * .42; i ? sc.lineTo(x, y) : sc.moveTo(x, y); }
    } else {
      const t = performance.now() / 1000;
      for (let i = 0; i <= 200; i++) { const x = i / 200 * w, y = h / 2 + Math.sin(i / 9 + t * 2) * 2; i ? sc.lineTo(x, y) : sc.moveTo(x, y); }
    }
    sc.stroke(); sc.shadowBlur = 0;
  }
  drawScope();
})();
