/* MOON · audio compartido
   - Pantalla de entrada: "Entrar con sonido" / "Entrar sin sonido". Ese clic es el permiso que exige el navegador.
   - Un solo AudioContext y un bus maestro para todo el sitio (el botón del menú lo silencia).
   - Ambiente del hero: viento espacial + dron grave en Sol, que se abre cuando la luz toca el prisma. */
(() => {
  const AC = window.AudioContext || window.webkitAudioContext;
  const KEY = 'moon-sound';
  let ctx = null, bus = null;
  let enabled = sessionStorage.getItem(KEY) === 'on';
  const listeners = [];

  function context() {
    if (!AC) return null;
    if (!ctx) {
      ctx = new AC();
      bus = ctx.createGain();
      bus.gain.value = enabled ? 1 : 0;
      bus.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function setEnabled(on) {
    enabled = on;
    sessionStorage.setItem(KEY, on ? 'on' : 'off');
    if (on) context();
    if (bus) bus.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, .25);
    listeners.forEach((f) => f(on));
  }

  /* ---------- ambiente del hero ---------- */
  let amb = null;
  function startAmbient() {
    if (amb || !context()) return;
    const t = ctx.currentTime;
    const out = ctx.createGain(); out.gain.value = 0; out.connect(bus);

    // viento: ruido rosado filtrado con un pasabanda que se mueve lento
    const len = ctx.sampleRate * 4;
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = .997 * b0 + w * .029; b1 = .985 * b1 + w * .032; b2 = .95 * b2 + w * .048;
        d[i] = (b0 + b1 + b2 + w * .02) * .5;
      }
    }
    const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = 1.4;
    const lfo = ctx.createOscillator(); lfo.frequency.value = .05;
    const lfoG = ctx.createGain(); lfoG.gain.value = 320; lfo.connect(lfoG); lfoG.connect(bp.frequency);
    const windG = ctx.createGain(); windG.gain.value = .22;
    noise.connect(bp); bp.connect(windG); windG.connect(out);

    // dron grave: Sol y Re, suave
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380; lp.Q.value = .7;
    const droneG = ctx.createGain(); droneG.gain.value = .16;
    lp.connect(droneG); droneG.connect(out);
    const oscs = [];
    [[43, 'triangle', -4], [43, 'sine', 5], [50, 'triangle', 3], [55, 'sine', -2]].forEach(([m, type, det]) => {
      const o = ctx.createOscillator(); o.type = type;
      o.frequency.value = 440 * Math.pow(2, (m - 69) / 12); o.detune.value = det;
      o.connect(lp); oscs.push(o);
    });

    // brillo: cuando la luz atraviesa el prisma aparece un acorde agudo (Sol mayor 9)
    const shimmerG = ctx.createGain(); shimmerG.gain.value = 0; shimmerG.connect(out);
    const shimmerF = ctx.createBiquadFilter(); shimmerF.type = 'highpass'; shimmerF.frequency.value = 600; shimmerF.connect(shimmerG);
    [79, 83, 86, 93].forEach((m, i) => {
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.value = 440 * Math.pow(2, (m - 69) / 12); o.detune.value = (i - 1.5) * 4;
      const g = ctx.createGain(); g.gain.value = .25 / (i + 1);
      const trem = ctx.createOscillator(); trem.frequency.value = .3 + i * .17;
      const tg = ctx.createGain(); tg.gain.value = .08; trem.connect(tg); tg.connect(g.gain);
      o.connect(g); g.connect(shimmerF); oscs.push(o, trem);
    });

    [noise, lfo, ...oscs].forEach((n) => n.start(t));
    amb = { out, lp, shimmerG, windG, level: 0 };
  }
  // nivel general (0 = fuera del hero) y energía de la luz (0..1)
  function ambient(level, glow, beam) {
    if (!amb) return;
    const t = ctx.currentTime;
    if (Math.abs(level - amb.level) > .01) { amb.out.gain.setTargetAtTime(level * .9, t, level > amb.level ? .8 : .35); amb.level = level; }
    amb.lp.frequency.setTargetAtTime(380 + glow * 900, t, .4);
    amb.shimmerG.gain.setTargetAtTime(beam * .5, t, .5);
  }

  /* ---------- pantalla de entrada ---------- */
  let enter;
  const entered = new Promise((r) => { enter = r; });
  const gate = document.getElementById('gate');
  const chosen = sessionStorage.getItem(KEY);

  function close(withSound) {
    setEnabled(withSound);
    if (withSound) startAmbient();
    document.documentElement.classList.remove('gate-open');
    if (gate) {
      gate.classList.add('is-leaving');
      setTimeout(() => gate.remove(), 1200);
    }
    enter();
  }
  if (gate && !chosen) {
    gate.querySelectorAll('[data-sound]').forEach((b) => b.addEventListener('click', () => close(b.dataset.sound === 'on')));
    const first = gate.querySelector('[data-sound="on"]');
    first && first.focus({ preventScroll: true });
    gate.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const btns = [...gate.querySelectorAll('button')];
      const i = btns.indexOf(document.activeElement);
      e.preventDefault();
      btns[(i + (e.shiftKey ? -1 : 1) + btns.length) % btns.length].focus();
    });
  } else {
    // ya eligió en esta visita: no se pregunta de nuevo; el audio despierta con el primer gesto
    document.documentElement.classList.remove('gate-open');
    gate && gate.remove();
    enter();
    if (enabled) {
      const wake = () => { context(); startAmbient(); window.removeEventListener('pointerdown', wake); window.removeEventListener('keydown', wake); };
      window.addEventListener('pointerdown', wake);
      window.addEventListener('keydown', wake);
    }
  }

  /* ---------- botón de sonido del menú ---------- */
  const btn = document.getElementById('soundToggle');
  const paint = (on) => {
    if (!btn) return;
    btn.setAttribute('aria-pressed', String(on));
    btn.querySelector('.sr-only').textContent = on ? 'Silenciar el sonido' : 'Activar el sonido';
    btn.title = on ? 'Silenciar' : 'Activar sonido';
  };
  paint(enabled);
  listeners.push(paint);
  btn && btn.addEventListener('click', () => { const on = !enabled; setEnabled(on); if (on) startAmbient(); });

  window.MOON_AUDIO = {
    context, setEnabled, ambient, startAmbient, entered,
    get bus() { context(); return bus; },
    get enabled() { return enabled; },
    get ready() { return !!ctx; },
    onChange(f) { listeners.push(f); },
  };
})();
