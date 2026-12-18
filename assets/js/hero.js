/* MOON · Hero
   1) Fondo psicodélico WebGL que cambia con el mouse (se mezcla en "screen" sobre el video de humo).
   2) Partículas de polvo que siguen la luz del cursor.
   3) El logo como prisma, fiel a su dibujo: la luz blanca entra por la barra blanca que sobresale a la izquierda,
      baja hasta el vértice y sale por las tres franjas (rojo, ámbar, cian) que sobresalen a la derecha. */
(() => {
  const hero = document.getElementById('inicio');
  if (!hero) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = matchMedia('(hover: hover)').matches;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);

  /* ---------- estado compartido ---------- */
  const S = {
    w: 0, h: 0,
    mouse: { x: 0, y: 0, tx: 0, ty: 0, active: false, last: 0 },
    light: { x: 0, y: 0 },
    glow: 0, beam: 0,
    introDone: false, visible: true, t0: performance.now(),
    tri: null, center: null, apex: null,
  };
  window.MOON_HERO = S;

  /* ---------- 1. fondo psicodélico WebGL ---------- */
  const fluid = document.getElementById('fluid');
  const gl = fluid.getContext('webgl', { premultipliedAlpha: false, antialias: false });
  let glProg, uTime, uRes, uMouse, uEnergy;
  if (gl) {
    const vs = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
    const fs = `precision mediump float;
uniform float t;uniform vec2 r;uniform vec2 m;uniform float e;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
vec3 pal(float x){ // rojo, ámbar, cian, violeta del prisma
 vec3 a=vec3(1.,.18,.31),b=vec3(.98,.7,.02),c=vec3(0.,.7,.83),d=vec3(.42,.24,1.);
 x=fract(x)*4.;
 if(x<1.)return mix(a,b,x); if(x<2.)return mix(b,c,x-1.); if(x<3.)return mix(c,d,x-2.); return mix(d,a,x-3.);}
void main(){
 vec2 uv=gl_FragCoord.xy/r; vec2 p=(gl_FragCoord.xy-.5*r)/r.y; vec2 mm=(m*r-.5*r)/r.y;
 float d=length(p-mm);
 vec2 q=vec2(fbm(p*1.6+t*.05),fbm(p*1.6-t*.04+3.1));
 vec2 w=p+ (q-.5)*1.4 + (p-mm)*.25/(d+.6);
 float f=fbm(w*2.2+vec2(t*.03,-t*.02));
 float hue=f*1.3+m.x*.8+m.y*.35+t*.015;
 vec3 col=pal(hue);
 float mask=smoothstep(.35,.9,f)*(.32+.5*e*exp(-d*2.2));
 mask+=exp(-d*3.5)*.18*e;
 float vig=smoothstep(1.25,.2,length(uv-.5)*1.6);
 gl_FragColor=vec4(col*mask*vig,1.);
}`;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    glProg = gl.createProgram();
    gl.attachShader(glProg, sh(gl.VERTEX_SHADER, vs));
    gl.attachShader(glProg, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(glProg);
    if (gl.getProgramParameter(glProg, gl.LINK_STATUS)) {
      gl.useProgram(glProg);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(glProg, 'p');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      uTime = gl.getUniformLocation(glProg, 't');
      uRes = gl.getUniformLocation(glProg, 'r');
      uMouse = gl.getUniformLocation(glProg, 'm');
      uEnergy = gl.getUniformLocation(glProg, 'e');
    } else glProg = null;
  }
  const FLUID_SCALE = 0.5; // se renderiza a media resolución: es difuso por naturaleza

  /* ---------- 2/3. canvas de luz ---------- */
  const cv = document.getElementById('light');
  const ctx = cv.getContext('2d');
  const svg = document.getElementById('logo');
  const VB = { x: 320, y: 255, w: 1060 };
  const TRI = [[849, 268], [356, 1118], [1344, 1118]];
  const CENTER = [850, 835];

  /* Geometría del logo (coordenadas del SVG).
     Cada barra se describe por sus dos lados, en el sentido en que viaja la luz:
     la barra blanca de la izquierda baja desde su punta (fuera del triángulo) hasta el vértice inferior;
     las tres franjas suben desde el vértice hasta sus puntas, que sobresalen por la cara derecha. */
  const WHITE = { a: [[552, 612], [844, 1112]], b: [[584, 554], [876, 1054]] };
  const STRIPES = [
    { rgb: [255, 46, 80], a: [[810, 866], [1046, 462]], b: [[842, 926], [1080, 522]] },
    { rgb: [251, 180, 6], a: [[842, 994], [1098, 554]], b: [[874, 1054], [1132, 614]] },
    { rgb: [0, 180, 212], a: [[878, 1118], [1152, 644]], b: [[946, 1118], [1186, 704]] },
  ];
  // recorrido de la luz: entra (A), baja por la barra blanca (B), sube por las franjas (C), sale (D)
  const SEG = { A: [0, .27], B: [.27, .45], C: [.45, .62], D: [.62, 1] };

  const G = {}; // geometría en pantalla

  function layout() {
    const r = hero.getBoundingClientRect();
    S.w = r.width; S.h = r.height;
    cv.width = S.w * DPR; cv.height = S.h * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (gl && glProg) {
      fluid.width = Math.round(S.w * FLUID_SCALE);
      fluid.height = Math.round(S.h * FLUID_SCALE);
      gl.viewport(0, 0, fluid.width, fluid.height);
    }
    const lr = svg.getBoundingClientRect();
    const s = lr.width / VB.w;
    const map = ([x, y]) => [lr.left - r.left + (x - VB.x) * s, lr.top - r.top + (y - VB.y) * s];
    S.tri = TRI.map(map);
    S.center = map(CENTER);
    S.size = lr.width;
    const L = Math.hypot(S.w, S.h) * 1.1;

    // barra blanca y haz de entrada (prolonga la barra hacia arriba a la izquierda)
    G.white = { a: WHITE.a.map(map), b: WHITE.b.map(map) };
    const uW = norm(sub(G.white.a[1], G.white.a[0]));
    G.inBeam = beamFrom(G.white.a[0], G.white.b[0], [-uW[0], -uW[1]], L, 1.35);

    // franjas y haces de salida (prolongan cada franja hacia arriba a la derecha)
    G.stripes = STRIPES.map((st) => {
      const a = st.a.map(map), b = st.b.map(map);
      const dir = norm(sub(a[1], a[0]));
      return { rgb: st.rgb, a, b, out: beamFrom(a[1], b[1], dir, L, 2.4) };
    });

    if (!S.mouse.active) { S.mouse.x = S.mouse.tx = S.w * .2; S.mouse.y = S.mouse.ty = S.h * .25; }
    initParticles();
  }

  // un haz que parte de la cara [p, q] en dirección dir, se abre "spread" veces su ancho al final
  function beamFrom(p, q, dir, L, spread) {
    const c = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const np = norm(sub(p, c)), nq = norm(sub(q, c));
    const w = len(sub(p, q)) / 2 * (spread - 1);
    return {
      a: [p, [p[0] + dir[0] * L + np[0] * w, p[1] + dir[1] * L + np[1] * w]],
      b: [q, [q[0] + dir[0] * L + nq[0] * w, q[1] + dir[1] * L + nq[1] * w]],
    };
  }

  /* ---------- geometría ---------- */
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const len = (a) => Math.hypot(a[0], a[1]);
  const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; };
  const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
  const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  function inTri(p, scale = 1) {
    const c = S.center;
    const [a, b, d] = S.tri.map((v) => [c[0] + (v[0] - c[0]) * scale, c[1] + (v[1] - c[1]) * scale]);
    const d1 = cross(sub(b, a), sub(p, a)), d2 = cross(sub(d, b), sub(p, b)), d3 = cross(sub(a, d), sub(p, d));
    const neg = d1 < 0 || d2 < 0 || d3 < 0, pos = d1 > 0 || d2 > 0 || d3 > 0;
    return !(neg && pos);
  }
  function distSeg(p, a, b) {
    const ab = sub(b, a), ap = sub(p, a);
    const t = Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1]) / (ab[0] ** 2 + ab[1] ** 2 || 1)));
    return Math.hypot(ap[0] - ab[0] * t, ap[1] - ab[1] * t);
  }

  /* ---------- partículas ---------- */
  let parts = [];
  const TINTS = ['255,46,80', '251,180,6', '0,180,212'];
  function initParticles() {
    const n = reduce ? 0 : Math.round(Math.min(220, (S.w * S.h) / 9000));
    parts = Array.from({ length: n }, () => ({
      x: Math.random() * S.w, y: Math.random() * S.h,
      vx: (Math.random() - .5) * .3, vy: (Math.random() - .5) * .3,
      r: Math.random() * 1.6 + .4,
      a: Math.random() * .5 + .15,
      c: Math.random() < .14 ? TINTS[(Math.random() * 3) | 0] : '238,240,243',
      k: Math.random() * .8 + .4,
      ph: Math.random() * 6.28,
    }));
  }

  /* ---------- flujo de luz ----------
     head: hasta dónde llegó la luz; tail: desde dónde ya se apagó (0..1 sobre el recorrido).
     Al encender, head avanza; al apagar, la fuente se corta y tail recorre el mismo camino. */
  const F = { head: 0, tail: 0, on: false };
  const ON_TIME = 1.7, OFF_TIME = 1.5;
  function stepFlow(dt) {
    if (F.on) {
      F.head = Math.min(1, F.head + dt / ON_TIME);
      if (F.tail > 0) F.tail = Math.max(0, F.tail - dt / .5);
    } else if (F.head > 0) {
      F.tail = Math.min(F.head, F.tail + dt / OFF_TIME);
      if (F.tail >= F.head - 1e-4) { F.head = 0; F.tail = 0; }
    }
  }
  // qué parte (0..1) de un tramo está encendida
  function litRange([s0, s1]) {
    const lo = (Math.max(F.tail, s0) - s0) / (s1 - s0);
    const hi = (Math.min(F.head, s1) - s0) / (s1 - s0);
    return hi > lo ? [Math.max(0, lo), Math.min(1, hi)] : null;
  }
  function quad(sh, lo, hi) {
    const p0 = lerp(sh.a[0], sh.a[1], lo), p1 = lerp(sh.a[0], sh.a[1], hi);
    const q1 = lerp(sh.b[0], sh.b[1], hi), q0 = lerp(sh.b[0], sh.b[1], lo);
    ctx.beginPath(); ctx.moveTo(...p0); ctx.lineTo(...p1); ctx.lineTo(...q1); ctx.lineTo(...q0); ctx.closePath();
  }
  const mid = (sh, t) => lerp(lerp(sh.a[0], sh.a[1], t), lerp(sh.b[0], sh.b[1], t), .5);
  function flare(p, r, rgb, a) {
    const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], r);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g; ctx.shadowBlur = 0;
    ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 6.283); ctx.fill();
  }

  let beamSegs = [];
  function drawLight(t) {
    beamSegs = [];
    // cercanía al logo: lo ilumina aunque la luz no lo atraviese
    const L = [S.light.x, S.light.y];
    const dist = len(sub(S.center, L));
    const near = inTri(L) ? 1 : Math.max(0, 1 - (dist - S.size * .35) / (S.size * .95));
    S.glow += ((S.introDone ? near : 0) - S.glow) * .1;
    hero.style.setProperty('--glow', S.glow.toFixed(3));

    const outLit = litRange(SEG.D);
    S.beam += ((outLit ? 1 : 0) - S.beam) * .08;
    hero.classList.toggle('is-lit', !!litRange(SEG.C) || !!outLit);
    if (F.head <= 0) return;

    const bw = len(sub(G.white.a[0], G.white.b[0]));
    const pulse = .9 + .1 * Math.sin(t * .006);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // A · haz blanco que llega a la punta de la barra blanca
    let r = litRange(SEG.A);
    if (r) {
      const g = ctx.createLinearGradient(...G.inBeam.a[1], ...G.inBeam.a[0]);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(.55, 'rgba(255,255,255,.28)');
      g.addColorStop(1, `rgba(255,255,255,${.85 * pulse})`);
      ctx.fillStyle = g; ctx.shadowColor = 'rgba(255,255,255,.9)'; ctx.shadowBlur = 28;
      // el haz viaja desde lejos (1) hacia la punta (0)
      quad(G.inBeam, 1 - r[1], 1 - r[0]); ctx.fill();
      if (F.head < SEG.A[1]) flare(mid(G.inBeam, 1 - r[1]), bw * 3, '255,255,255', .8);
      beamSegs.push([mid(G.inBeam, 1 - r[1]), mid(G.inBeam, 1 - r[0]), bw * 1.4, '255,255,255']);
      if (r[0] === 0) flare(mid(G.inBeam, 0), bw * 2.2, '255,255,255', .7);
    }

    // B · la luz baja por dentro de la barra blanca
    r = litRange(SEG.B);
    if (r) {
      ctx.fillStyle = `rgba(255,255,255,${.75 * pulse})`;
      ctx.shadowColor = 'rgba(255,255,255,1)'; ctx.shadowBlur = 36;
      quad(G.white, r[0], r[1]); ctx.fill();
      if (F.head < SEG.B[1]) flare(mid(G.white, r[1]), bw * 2.4, '255,255,255', .9);
    }

    // C · sube por las tres franjas, cada una con su color
    r = litRange(SEG.C);
    if (r) {
      G.stripes.forEach((st) => {
        ctx.fillStyle = `rgba(${st.rgb},${.85 * pulse})`;
        ctx.shadowColor = `rgb(${st.rgb})`; ctx.shadowBlur = 34;
        quad(st, r[0], r[1]); ctx.fill();
        ctx.fillStyle = `rgba(255,255,255,${.25 * pulse})`; ctx.shadowBlur = 0;
        quad(st, r[0], r[1]); ctx.fill();
        if (F.head < SEG.C[1]) flare(mid(st, r[1]), bw * 1.8, st.rgb.join(','), .8);
      });
      if (r[0] === 0 && F.head > SEG.C[0]) flare(mid(G.white, 1), bw * 2.6, '255,255,255', .55);
    }

    // D · las franjas se prolongan como tres haces de color
    r = outLit;
    if (r) {
      G.stripes.forEach((st) => {
        const o = st.out;
        const c = st.rgb.join(',');
        const g = ctx.createLinearGradient(...o.a[0], ...o.a[1]);
        g.addColorStop(0, `rgba(${c},${.95 * pulse})`);
        g.addColorStop(.3, `rgba(${c},.5)`);
        g.addColorStop(1, `rgba(${c},0)`);
        ctx.fillStyle = g; ctx.shadowColor = `rgb(${c})`; ctx.shadowBlur = 26;
        quad(o, r[0], r[1]); ctx.fill();
        if (F.head < 1) flare(mid(o, r[1]), bw * 2.2, c, .6);
        if (r[0] === 0) flare(mid(o, 0), bw * 1.6, c, .6);
        beamSegs.push([mid(o, r[0]), mid(o, Math.min(r[1], .6)), bw * 1.6, c]);
      });
    }
    ctx.restore();
  }

  function drawParticles(t) {
    const L = S.light;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of parts) {
      const dx = L.x - p.x, dy = L.y - p.y, d = Math.hypot(dx, dy) || 1;
      if (S.mouse.active && d < 320) {
        // atracción suave + giro alrededor de la luz
        const f = (1 - d / 320) * .045 * p.k;
        p.vx += dx / d * f * 1.2 - dy / d * f * 1.6;
        p.vy += dy / d * f * 1.2 + dx / d * f * 1.6;
      }
      p.vx += Math.cos(t * .0004 + p.ph) * .004;
      p.vy += Math.sin(t * .0005 + p.ph) * .004 - .002;
      p.vx *= .965; p.vy *= .965;
      p.x += p.vx; p.y += p.vy;
      if (p.x < -10) p.x = S.w + 10; else if (p.x > S.w + 10) p.x = -10;
      if (p.y < -10) p.y = S.h + 10; else if (p.y > S.h + 10) p.y = -10;

      let alpha = p.a * (.6 + .4 * Math.sin(t * .002 + p.ph));
      let col = p.c, rad = p.r;
      if (d < 220) alpha += (1 - d / 220) * .5;
      // el polvo que cruza un haz se enciende con su color
      for (const [a, b, w, c] of beamSegs) {
        if (distSeg([p.x, p.y], a, b) < w) { alpha = Math.min(1, alpha + .7); col = c; rad *= 1.6; break; }
      }
      ctx.fillStyle = `rgba(${col},${Math.min(1, alpha)})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, 6.283); ctx.fill();
    }
    ctx.restore();
  }

  function drawCursorLight() {
    if (!S.mouse.active || !canHover || S.auto) return;
    const { x, y } = S.light;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x, y, 0, x, y, 140);
    g.addColorStop(0, 'rgba(255,255,255,.55)');
    g.addColorStop(.06, 'rgba(255,255,255,.35)');
    g.addColorStop(.3, 'rgba(255,240,220,.08)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, 140, 0, 6.283); ctx.fill();
    ctx.restore();
  }

  /* ---------- quién enciende la luz ----------
     - con mouse: pasar sobre el logo la enciende; salir la apaga.
     - sin mouse (táctil) o sin moverlo un rato: ciclo automático. */
  function autoOn(t) { return (t % 9000) < 5200; }
  function autoLight(t) {
    const c = S.center, R = S.size;
    const a = t * .00025;
    return [c[0] + Math.cos(a) * R * .9, c[1] + Math.sin(a * 1.3) * R * .3 - R * .1];
  }

  /* ---------- loop ---------- */
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!S.visible) return;
    const t = now - S.t0;
    const m = S.mouse;
    const idle = !m.active || m.last === 0 || now - m.last > 15000;
    S.auto = idle;
    if (idle) { const p = autoLight(t); m.tx = p[0]; m.ty = p[1]; }
    m.x += (m.tx - m.x) * (idle ? .03 : .18);
    m.y += (m.ty - m.y) * (idle ? .03 : .18);
    S.light.x = m.x; S.light.y = m.y;

    if (S.introDone) {
      if (S.forceUntil && now < S.forceUntil) F.on = true;
      else if (idle) F.on = autoOn(t);
      else F.on = inTri([m.x, m.y], 1.06);
    }
    if (!reduce) stepFlow(dt);

    if (gl && glProg) {
      gl.uniform1f(uTime, t / 1000);
      gl.uniform2f(uRes, fluid.width, fluid.height);
      gl.uniform2f(uMouse, m.x / S.w, 1 - m.y / S.h);
      gl.uniform1f(uEnergy, .6 + S.glow * .6 + S.beam * .4);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    ctx.clearRect(0, 0, S.w, S.h);
    drawLight(now);
    // el ambiente se apaga en fundido apenas empiezas a bajar: en silencio al 40% del hero
    if (window.MOON_AUDIO) {
      const lvl = Math.max(0, Math.min(1, 1 - (-hero.getBoundingClientRect().top) / (hero.offsetHeight * .4)));
      window.MOON_AUDIO.ambient(lvl, S.glow * lvl, S.beam * lvl);
    }
    drawParticles(now);
    drawCursorLight();
  }

  /* ---------- eventos ---------- */
  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = hero.getBoundingClientRect();
    S.mouse.tx = e.clientX - r.left; S.mouse.ty = e.clientY - r.top;
    S.mouse.active = true; S.mouse.last = performance.now();
  });
  hero.addEventListener('pointerleave', () => { S.mouse.last = 0; });
  window.addEventListener('resize', () => { clearTimeout(layout._t); layout._t = setTimeout(layout, 120); });
  new IntersectionObserver(([en]) => {
    S.visible = en.isIntersecting;
    if (!S.visible && window.MOON_AUDIO) window.MOON_AUDIO.ambient(0, 0, 0);
  }, { threshold: .15 }).observe(hero);

  // pista "Acerca la luz al prisma" si nadie lo intenta
  const hint = document.querySelector('.hero__hint');
  setTimeout(() => { if (!S.mouse.active && hint && canHover) hint.classList.add('is-on'); }, 9000);
  const hideHint = setInterval(() => { if (S.mouse.active && F.on && hint) { hint.classList.remove('is-on'); clearInterval(hideHint); } }, 300);

  /* ---------- intro: el logo se arma y la luz lo recorre una vez ---------- */
  function intro() {
    layout();
    if (reduce || !window.gsap) {
      S.introDone = true;
      if (reduce) { F.head = 1; F.tail = 0; }
      requestAnimationFrame(frame);
      return;
    }
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    gsap.set('.logo__white', { opacity: 0, scale: .92, transformOrigin: '50% 60%' });
    gsap.set('.logo__stripe', { opacity: 0, x: 140, y: -242 });
    gsap.set('.logo__word', { opacity: 0, y: 40 });
    gsap.set('.hero__foot', { opacity: 0, y: 20 });
    gsap.set('.hero__video', { opacity: 0 });
    tl.to('.hero__video', { opacity: .55, duration: 2.4, ease: 'power1.out' }, 0)
      .to('.logo__white', { opacity: 1, scale: 1, duration: 1.4 }, .3)
      .to('.logo__stripe', { opacity: 1, x: 0, y: 0, duration: 1.1, stagger: .12, ease: 'expo.out' }, 1.0)
      .to('.logo__word', { opacity: 1, y: 0, duration: 1.1 }, 1.4)
      .to('.hero__foot', { opacity: 1, y: 0, duration: 1 }, 2.0)
      .add(() => { S.introDone = true; S.forceUntil = performance.now() + ON_TIME * 1000 + 1600; }, 2.1);
    requestAnimationFrame(frame);
  }

  // la intro espera a que la persona cruce la pantalla de entrada
  const entered = window.MOON_AUDIO ? window.MOON_AUDIO.entered : Promise.resolve();
  Promise.all([document.fonts ? document.fonts.ready : null, entered]).then(() => requestAnimationFrame(intro));
  window.addEventListener('load', layout);
})();
