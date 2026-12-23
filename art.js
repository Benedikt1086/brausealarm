/* Brausealarm: alle Grafiken, komplett mit Canvas gezeichnet. */
(function (root) {
  'use strict';
  const S = root.Sim, TAU = Math.PI * 2;
  const CHARS = [
    { name: 'Zitra', c: '#ffd42e', d: '#d99a00', l: '#fff3a6' },
    { name: 'Kirso', c: '#ff4b5f', d: '#b3142f', l: '#ffb0b5' },
    { name: 'Minzo', c: '#4fd17c', d: '#17824a', l: '#c4f7cf' },
    { name: 'Heidel', c: '#6d8bff', d: '#2f3fae', l: '#ccd6ff' }
  ];
  const THEMES = [
    { a: '#1c8f98', b: '#17838d', wall: '#ffb52e', wallD: '#c56a10', wallL: '#ffe08a', edge: '#0d5a66', box: '#e8443f', boxD: '#a11f2d' },
    { a: '#3f78c9', b: '#386dbd', wall: '#dfeaf5', wallD: '#8099bd', wallL: '#ffffff', edge: '#1f4384', box: '#f08a24', boxD: '#a9500c' },
    { a: '#8a4b97', b: '#7f4390', wall: '#3fc1b0', wallD: '#1a7a78', wallL: '#aef3e2', edge: '#512463', box: '#f2b632', boxD: '#ad6d0c' }
  ];
  const INK = '#2a1430';

  function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
  function circ(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); }
  function ell(g, x, y, a, b, rot) { g.beginPath(); g.ellipse(x, y, a, b, rot || 0, 0, TAU); }

  function parasol(g, x, y, r) {
    for (let i = 0; i < 6; i++) {
      const a = -r + i * r / 3, b = a + r / 3;
      g.fillStyle = i % 2 ? '#fff' : '#ff6fa3'; g.beginPath(); g.moveTo(x, y - r * 0.62);
      g.quadraticCurveTo(x + a * 0.85, y - r * 0.5, x + a, y); g.quadraticCurveTo(x + (a + b) / 2, y - r * 0.12, x + b, y); g.quadraticCurveTo(x + b * 0.85, y - r * 0.5, x, y - r * 0.62); g.fill();
    }
    g.strokeStyle = INK; g.lineWidth = r * 0.09; g.beginPath(); g.moveTo(x - r, y); g.quadraticCurveTo(x - r * .85, y - r * .5, x, y - r * 0.62); g.quadraticCurveTo(x + r * .85, y - r * .5, x + r, y); g.stroke();
  }

  /* ---- Extras: runde Bierdeckel mit Symbol ---- */
  function item(g, x, y, T, k, t) {
    const bg = { D: '#ff5a4f', P: '#ffb21f', Z: '#ff7fb2', S: '#54c7b8', E: '#5aa7ff', B: '#7b4fd6', L: '#8a3a1c', H: '#f05fd0', K: '#3d9b57' }[k];
    if (!bg) return;
    g.save(); g.translate(x, y + Math.sin(t * 4 + x) * T * 0.03); g.scale(T, T);
    g.fillStyle = 'rgba(20,5,30,.28)'; ell(g, 0, 0.34, 0.28, 0.08); g.fill();
    g.fillStyle = '#fff'; circ(g, 0, 0, 0.37); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.04; g.stroke();
    g.fillStyle = bg; circ(g, 0, 0, 0.3); g.fill(); g.fillStyle = lin(g, 0, -.3, 0, .3, ['rgba(255,255,255,.45)', 'rgba(255,255,255,0)', 'rgba(30,0,40,.25)']); circ(g, 0, 0, .3); g.fill();
    g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 0.03;
    if (k === 'D') { rr(g, -0.15, -0.17, 0.2, 0.32, 0.04); g.fill(); g.stroke(); g.lineWidth = 0.055; g.beginPath(); g.moveTo(0.16, -0.03); g.lineTo(0.16, 0.13); g.moveTo(0.08, 0.05); g.lineTo(0.24, 0.05); g.stroke(); }
    if (k === 'P') { circ(g, 0, 0.02, 0.17); g.fill(); g.stroke(); g.lineWidth = 0.045; g.beginPath(); g.moveTo(0, 0.02); g.lineTo(0.09, -0.08); g.stroke(); g.lineWidth = 0.022; for (let a = 3.5; a < 6.2; a += 0.65) { g.beginPath(); g.moveTo(Math.cos(a) * 0.12, 0.02 + Math.sin(a) * 0.12); g.lineTo(Math.cos(a) * 0.155, 0.02 + Math.sin(a) * 0.155); g.stroke(); } }
    if (k === 'Z') { for (const [a, b] of [[-0.09, 0.07], [0.09, 0.07], [0, -0.09]]) { rr(g, a - 0.075, b - 0.075, 0.15, 0.15, 0.025); g.fill(); g.stroke(); } }
    if (k === 'S') { g.strokeStyle = '#8a5a2b'; g.beginPath(); g.moveTo(0, -0.05); g.lineTo(0, 0.2); g.stroke(); parasol(g, 0, 0.02, 0.22); }
    if (k === 'B' || k === 'L') can(g, 0, -0.02, 0.62, k === 'B' ? '#ff3f5c' : '#fff3dc', 1, 0, k === 'B' ? 1 : 2);
    if (k === 'H') { // Knickstrohhalm
      g.lineCap = 'butt'; g.lineJoin = 'round';
      for (const [c, w, da] of [[INK, .15, []], ['#fff', .09, []], ['#ff3f5c', .09, [.06, .06]]]) { g.strokeStyle = c; g.lineWidth = w; g.setLineDash(da); g.beginPath(); g.moveTo(-.09, .23); g.lineTo(-.02, -.1); g.lineTo(.17, -.17); g.stroke(); }
      g.setLineDash([]);
    }
    if (k === 'K') { g.save(); g.lineJoin = 'round'; g.scale(.5, .5); g.translate(-.5, -.5); crate(g, 0, 0, 1, 2); g.restore(); }
    if (k === 'E') { g.rotate(0.25); rr(g, -0.14, -0.14, 0.28, 0.28, 0.05); g.fillStyle = '#d9f1ff'; g.fill(); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 0.035; g.beginPath(); g.moveTo(-0.07, 0.02); g.lineTo(0.02, -0.07); g.stroke(); }
    g.restore();
  }

  /* ---- Klebrige Pfützen ---- */
  function mud(g, z, T, t) {
    for (const [c, k] of [['#a8480f', 1.1], ['#ff9d2e', 1]]) for (let i = 0; i < z.length; i++) {
      if (!+z[i]) continue;
      const X = (i % S.W + .5) * T, Y = (Math.floor(i / S.W) + .55) * T, w = z[i] === '1' ? .6 : 1;
      g.fillStyle = c; for (let b = 0; b < 5; b++) { const a = b * 1.257 + i * 1.7; ell(g, X + Math.cos(a) * T * .2 * w, Y + Math.sin(a) * T * .17 * w, T * .2 * k * w, T * .16 * k * w); g.fill(); }
      if (k === 1) { g.fillStyle = 'rgba(255,255,255,.75)'; ell(g, X - T * .14 * w, Y - T * .13 * w, T * .08 * w, T * .035 * w, -.4); g.fill(); g.fillStyle = 'rgba(255,240,190,.8)'; circ(g, X + T * .12, Y + T * .05, T * .035 * (1 + Math.sin(t * 3 + i))); g.fill(); }
    }
  }

  /* Kleine Helfer: gleichbleibender Zufall je Feld, Metallverlauf, weiche Flecken */
  const rnd = (x, y, k) => { const v = Math.sin(x * 127.1 + y * 311.7 + (k || 0) * 74.7) * 43758.5453; return v - Math.floor(v); };
  function lin(g, x0, y0, x1, y1, stops) { const r = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => r.addColorStop(Array.isArray(s) ? s[0] : i / (stops.length - 1), Array.isArray(s) ? s[1] : s)); return r; }
  function soft(g, x, y, r, c0, c1) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c0); q.addColorStop(1, c1); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }

  /* ---- Figuren: 1 Einheit = 1 Feld, Ursprung zwischen den Füßen ---- */
  function hero(g, x, y, T, ch, o) {
    o = o || {};
    const C = CHARS[ch] || CHARS[0], t = o.t || 0, dir = o.dir || 3;
    const run = o.mv ? Math.sin(t * 15) : 0, hop = o.mv ? Math.abs(Math.cos(t * 15)) : 0;
    const breath = o.mv ? 0 : Math.sin(t * 3 + ch) * 0.018, sq = o.mv ? (hop - .5) * .07 : breath;
    const side = dir === 2 ? 1 : dir === 4 ? -1 : 0;
    g.save(); g.translate(x, y); g.scale(T, T); g.lineJoin = g.lineCap = 'round';
    g.fillStyle = 'rgba(20,5,30,.34)'; ell(g, 0, 0.02, 0.31 - hop * .04, 0.1 - hop * .02); g.fill();
    // Gummistiefel mit heller Sohle
    for (const s of [-1, 1]) {
      const k = run * s, fx = s * 0.13 + side * k * .09, fy = -0.045 - Math.max(0, k) * 0.1;
      g.fillStyle = '#fff'; ell(g, fx + side * .02, fy + .035, 0.115, 0.05); g.fill();
      g.fillStyle = INK; ell(g, fx + side * .02, fy, 0.115, 0.072); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; ell(g, fx - .03, fy - .03, .035, .014, -.3); g.fill();
    }
    g.translate(0, -0.42 - hop * 0.05); g.rotate((o.lean || 0) + side * (o.mv ? .09 : 0)); g.scale(1 - sq, 1 + sq);
    // Arme mit Händen
    for (const s of [-1, 1]) {
      const up = o.cheer ? -0.34 + Math.sin(t * 9 + s) * .04 : 0.13 + run * s * 0.09, hx = s * 0.42, sx = s * .27;
      for (const [c, w, r] of [[INK, .135, .085], [C.d, .065, .05]]) { g.strokeStyle = c; g.fillStyle = c === INK ? c : C.c; g.lineWidth = w; g.beginPath(); g.moveTo(sx, .06); g.quadraticCurveTo(s * .42, .06 + up * .3, hx, up); g.stroke(); circ(g, hx, up, r); g.fill(); }
    }
    // Körper, je Frucht eine eigene Form
    const body = () => {
      g.beginPath();
      if (ch === 0) { g.moveTo(0, -0.42); g.bezierCurveTo(0.12, -0.34, 0.36, -0.28, 0.36, 0.03); g.bezierCurveTo(0.36, 0.3, 0.12, 0.34, 0, 0.38); g.bezierCurveTo(-0.12, 0.34, -0.36, 0.3, -0.36, 0.03); g.bezierCurveTo(-0.36, -0.28, -0.12, -0.34, 0, -0.42); }
      else if (ch === 1) { g.moveTo(0, -0.26); g.bezierCurveTo(0.2, -0.42, 0.42, -0.2, 0.38, 0.06); g.bezierCurveTo(0.34, 0.3, 0.14, 0.38, 0, 0.36); g.bezierCurveTo(-0.14, 0.38, -0.34, 0.3, -0.38, 0.06); g.bezierCurveTo(-0.42, -0.2, -0.2, -0.42, 0, -0.26); }
      else if (ch === 2) { g.moveTo(0.04, -0.5); for (let i = 0; i < 4; i++) g.quadraticCurveTo(0.2 + i * .05, -0.42 + i * .2, 0.24 + (i === 1 || i === 2 ? .1 : 0) - (i === 3 ? .1 : 0), -0.28 + i * .2); g.quadraticCurveTo(0, 0.44, -0.14, 0.32); for (let i = 2; i >= 0; i--) g.quadraticCurveTo(-0.38 + (i === 0 ? .06 : 0), 0.16 - (2 - i) * .2, -0.24 - (i === 1 ? .1 : i === 2 ? .1 : 0), 0.12 - (2 - i) * .2); g.quadraticCurveTo(-0.14, -0.42, 0.04, -0.5); }
      else g.arc(0, 0, 0.37, 0, TAU);
      g.closePath();
    };
    const gr = g.createRadialGradient(-0.13, -0.18, 0.03, 0.02, 0.02, 0.52);
    gr.addColorStop(0, C.l); gr.addColorStop(0.32, C.c); gr.addColorStop(.72, C.c); gr.addColorStop(1, C.d);
    body(); g.fillStyle = gr; g.fill();
    g.save(); g.clip();
    g.fillStyle = C.d; g.globalAlpha = .45; g.beginPath(); g.arc(-.1, -.14, .52, 0, TAU); g.arc(0, 0, .9, 0, TAU, true); g.fill('evenodd'); g.globalAlpha = 1;
    if (ch === 0) { g.fillStyle = 'rgba(190,120,0,.4)'; for (let i = 0; i < 13; i++) { circ(g, (rnd(i, 1) - .5) * .62, (rnd(i, 2) - .5) * .66, .013); g.fill(); } }
    if (ch === 1) { g.strokeStyle = 'rgba(110,5,35,.4)'; g.lineWidth = .035; g.beginPath(); g.moveTo(0, -.3); g.quadraticCurveTo(-.05, -.2, .02, -.13); g.stroke(); }
    if (ch === 2) { g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = .022; g.beginPath(); g.moveTo(.03, -.46); g.quadraticCurveTo(-.02, 0, -.06, .36); for (const [a, b] of [[-.3, 1], [.14, .9], [.27, .7]]) { g.moveTo(0, a); g.lineTo(.2 * b, a - .09); g.moveTo(-.01, a + .02); g.lineTo(-.2 * b, a - .07); } g.stroke(); }
    if (ch === 3) { g.fillStyle = 'rgba(225,235,255,.3)'; ell(g, .12, .2, .2, .1, -.5); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = .035; g.beginPath(); g.arc(.03, .02, .33, .15, 1.15); g.stroke(); // Lichtkante
    if (o.slow) { g.fillStyle = 'rgba(150,220,255,.68)'; g.fillRect(-1, -1, 2, 2); g.strokeStyle = '#fff'; g.lineWidth = .025; g.beginPath(); g.moveTo(-.3, .1); g.lineTo(-.18, .2); g.lineTo(-.22, .3); g.moveTo(.28, -.12); g.lineTo(.17, -.2); g.stroke(); }
    g.restore();
    body(); g.strokeStyle = INK; g.lineWidth = 0.048; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.85)'; ell(g, -.19, -.17, .06, .032, -.7); g.fill(); circ(g, -.255, -.075, .016); g.fill();
    // Erkennungszeichen oben
    const sway = Math.sin(t * (o.mv ? 15 : 2.5)) * (o.mv ? .12 : .05);
    g.save(); g.translate(0, ch === 1 ? -.27 : -.38); g.rotate(sway); g.strokeStyle = INK; g.lineWidth = .04;
    if (ch === 0) { g.fillStyle = lin(g, 0, -.2, .28, 0, ['#7fdb6e', '#2f9a4c']); g.beginPath(); g.moveTo(0.01, -0.02); g.quadraticCurveTo(0.1, -0.25, 0.31, -0.15); g.quadraticCurveTo(0.2, 0.01, 0.01, -0.02); g.fill(); g.stroke(); g.lineWidth = .018; g.beginPath(); g.moveTo(.04, -.04); g.lineTo(.22, -.12); g.stroke(); }
    if (ch === 1) { for (const [c, w] of [[INK, .095], ['#6aa032', .045]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(0.03, -0.22, 0.18, -0.31); g.stroke(); } }
    if (ch === 3) { g.fillStyle = lin(g, 0, -.1, 0, .1, ['#5a70e0', '#26348f']); g.lineWidth = 0.035; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 0.085 : 0.2; g.lineTo(Math.cos(a) * r, 0.02 + Math.sin(a) * r * 0.55); } g.closePath(); g.fill(); g.stroke(); g.fillStyle = INK; ell(g, 0, .02, .05, .025); g.fill(); }
    g.restore();
    // Gesicht
    if (dir !== 1) {
      const fx = side * 0.12, blink = !o.sad && (t * 0.7 + ch * 0.31) % 1 > 0.96;
      for (const s of [-1, 1]) {
        const ex = fx + s * 0.115;
        g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = .02; ell(g, ex, -0.03, 0.09, blink ? 0.014 : 0.12); g.fill(); g.stroke();
        if (!blink) { g.fillStyle = INK; ell(g, ex + fx * 0.25, -0.008, 0.052, 0.074); g.fill(); g.fillStyle = '#fff'; circ(g, ex + fx * .25 + 0.018, -0.038, 0.02); g.fill(); circ(g, ex + fx * .25 - 0.018, .022, 0.01); g.fill(); }
        if (o.sad) { g.lineWidth = .035; g.beginPath(); g.moveTo(ex - .07, -.17 + (s > 0 ? -.04 : .04) * -s); g.lineTo(ex + .07, -.17 + (s > 0 ? .04 : -.04) * s); g.stroke(); }
      }
      g.fillStyle = 'rgba(255,80,110,.42)'; for (const s of [-1, 1]) { ell(g, fx + s * 0.22, 0.115, 0.055, 0.034); g.fill(); }
      g.strokeStyle = INK; g.lineWidth = 0.035; g.beginPath();
      if (o.sad) { g.arc(fx, 0.21, 0.06, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
      else if (o.cheer) { g.fillStyle = '#7d1836'; g.arc(fx, 0.105, 0.09, 0, Math.PI); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#ff7f98'; ell(g, fx, .168, .045, .022); g.fill(); }
      else { g.arc(fx, 0.085, 0.07, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
    }
    if (o.shield) { // Cocktailschirm über dem Kopf
      g.translate(0, -0.42); g.strokeStyle = '#8a5a2b'; g.lineWidth = 0.035; g.beginPath(); g.moveTo(0, 0.02); g.lineTo(0, -0.24); g.stroke();
      parasol(g, 0, -0.18, 0.4);
    }
    g.restore();
  }

  /* ---- Geschüttelte Dose ---- */
  function can(g, x, y, T, col, left, t, kind) {
    const p = Math.max(0, Math.min(1, 1 - left)), sw = 1 + Math.sin(t * (8 + p * 22)) * (0.03 + p * 0.06) + p * 0.08;
    g.save(); g.translate(x, y); g.scale(T, T); g.lineJoin = 'round';
    if (p > .55) soft(g, 0, .2, .62, `rgba(255,70,60,${(p - .55) * (.9 + .6 * Math.sin(t * 24))})`, 'rgba(255,70,60,0)');
    g.fillStyle = 'rgba(20,5,30,.36)'; ell(g, 0.03, 0.36, 0.31, 0.1); g.fill();
    g.translate(0, 0.36); g.scale(sw, 2 - sw + p * 0.08); g.rotate(Math.sin(t * (10 + p * 30)) * (0.02 + p * 0.07));
    const shape = () => { g.beginPath(); g.moveTo(-.2, -.68); g.lineTo(.2, -.68); g.lineTo(.255, -.59); g.lineTo(.255, -.08); g.lineTo(.19, 0); g.lineTo(-.19, 0); g.lineTo(-.255, -.08); g.lineTo(-.255, -.59); g.closePath(); };
    g.lineWidth = 0.045; g.strokeStyle = INK; shape(); g.fillStyle = col; g.fill();
    g.save(); g.clip();
    if (kind === 1) { // Sprudelbombe: gelbe Zacken
      g.fillStyle = '#ffe14d'; g.beginPath(); g.moveTo(-0.3, -0.5); for (let i = 0; i < 7; i++) g.lineTo(-0.3 + i * .1, i % 2 ? -0.6 : -0.44); for (let i = 6; i >= 0; i--) g.lineTo(-0.3 + i * .1, i % 2 ? -0.02 : -0.17); g.fill();
      g.fillStyle = INK; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * .05, -.43); g.lineTo(s * .19, -.31); g.lineTo(s * .05, -.19); g.lineTo(s * .05, -.27); g.lineTo(0, -.27); g.lineTo(0, -.35); g.lineTo(s * .05, -.35); g.fill(); }
    } else if (kind === 2) { // Klebelimo: Sirup läuft herunter
      g.fillStyle = '#ff9d2e'; g.beginPath(); g.moveTo(-0.3, -0.7); g.lineTo(0.3, -0.7); g.lineTo(0.3, -0.3); g.quadraticCurveTo(0.2, -0.05, 0.13, -0.3); g.quadraticCurveTo(0.05, -0.42, 0, -0.2); g.quadraticCurveTo(-0.06, 0.08, -0.12, -0.25); g.quadraticCurveTo(-0.2, -0.4, -0.3, -0.18); g.fill();
    } else { // Welle mit drei Perlen
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-0.3, -0.2); g.bezierCurveTo(-0.1, -0.42, 0.08, -0.12, 0.3, -0.4); g.lineTo(0.3, -0.22); g.bezierCurveTo(0.08, 0.04, -0.1, -0.24, -0.3, -0.03); g.fill();
      for (const [a, b, r] of [[.02, -.44, .045], [-.09, -.49, .03], [.1, -.52, .025]]) { circ(g, a, b, r); g.fill(); }
    }
    g.fillStyle = lin(g, -.26, 0, .26, 0, [[0, 'rgba(30,0,40,.38)'], [.16, 'rgba(255,255,255,.1)'], [.3, 'rgba(255,255,255,.62)'], [.42, 'rgba(255,255,255,.05)'], [.7, 'rgba(30,0,40,.08)'], [1, 'rgba(30,0,40,.5)']]); g.fillRect(-.3, -.7, .6, .72);
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(-.3, -.6, .6, .018); g.fillRect(-.3, -.09, .6, .014);
    g.restore(); shape(); g.stroke();
    g.fillStyle = lin(g, -.2, 0, .2, 0, ['#9fb0c2', '#ffffff', '#c3cedb', '#8494a8']); ell(g, 0, -0.68, 0.2, 0.068); g.fill(); g.stroke();
    g.fillStyle = '#73839a'; ell(g, 0.03, -0.69, 0.075, 0.026); g.fill(); g.fillStyle = INK; ell(g, -.07, -.675, .035, .014); g.fill();
    if (p > 0.45) for (let i = 0; i < 7; i++) { const k = (t * 2.2 + i * 0.37) % 1; g.fillStyle = i % 3 ? '#fff' : '#ffc6de'; circ(g, Math.sin(i * 2.4) * 0.16 * (1 + k), -0.72 - k * 0.32 * p, 0.055 * (1 - k) + 0.012); g.fill(); }
    g.restore();
  }

  /* ---- Unbewegte Teile der Arena ---- */
  /* flach = true: ohne gemalte Schatten und Licht, als Boden für die 3D-Ansicht */
  function floor(g, m, T, flach) {
    const M = S.MAPS[m], th = THEMES[m], ice = (x, y) => x >= 0 && y >= 0 && x < S.W && y < S.H && M.s[S.at(x, y)] === '~';
    for (let y = 0; y < S.H; y++) for (let x = 0; x < S.W; x++) {
      const k = M.s[S.at(x, y)], X = x * T, Y = y * T;
      if (k === '~') {
        g.fillStyle = lin(g, X, Y, X + T, Y + T, (x + y) % 2 ? ['#c9eeff', '#93d2f2'] : ['#b9e6fb', '#a3dbf6']); g.fillRect(X, Y, T + 1, T + 1);
        g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = T * .035; g.lineCap = 'round'; const o = rnd(x, y) * .4;
        g.beginPath(); g.moveTo(X + T * (.12 + o), Y + T * .6); g.lineTo(X + T * (.4 + o), Y + T * .32); if (rnd(x, y, 2) > .5) { g.moveTo(X + T * (.3 + o), Y + T * .68); g.lineTo(X + T * (.44 + o), Y + T * .54); } g.stroke();
        if (rnd(x, y, 3) > .72) { g.strokeStyle = 'rgba(60,130,190,.45)'; g.lineWidth = T * .02; g.beginPath(); g.moveTo(X + T * .2, Y + T * .85); g.lineTo(X + T * .45, Y + T * .72); g.lineTo(X + T * .55, Y + T * .82); g.lineTo(X + T * .8, Y + T * .7); g.stroke(); }
        continue;
      }
      // Fliesen mit Kante, kleinen Macken und gelegentlich einem Abfluss
      g.fillStyle = lin(g, X, Y, X + T, Y + T, (x + y) % 2 ? [th.a, th.b] : [th.b, th.b]); g.fillRect(X, Y, T + 1, T + 1);
      g.fillStyle = 'rgba(0,0,20,.2)'; g.fillRect(X, Y + T * .96, T, T * .04); g.fillRect(X + T * .96, Y, T * .04, T);
      g.fillStyle = 'rgba(255,255,255,.17)'; g.fillRect(X, Y, T * .96, T * .03); g.fillRect(X, Y, T * .03, T * .96);
      const q = rnd(x, y);
      if (k === '.' || k === ' ') {
        if (q > .9) { g.fillStyle = 'rgba(0,0,20,.35)'; rr(g, X + T * .25, Y + T * .25, T * .5, T * .5, T * .1); g.fill(); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = T * .035; g.beginPath(); for (let i = 0; i < 3; i++) { g.moveTo(X + T * .33, Y + T * (.37 + i * .13)); g.lineTo(X + T * .67, Y + T * (.37 + i * .13)); } g.stroke(); }
        else if (q > .62) { g.strokeStyle = 'rgba(0,0,20,.16)'; g.lineWidth = T * .02; g.lineCap = 'round'; g.beginPath(); g.moveTo(X + T * (.2 + q * .3), Y + T * .3); g.lineTo(X + T * (.3 + q * .3), Y + T * .42); g.lineTo(X + T * (.26 + q * .3), Y + T * .55); g.stroke(); }
        else if (q < .14) { g.fillStyle = 'rgba(255,255,255,.1)'; ell(g, X + T * .5, Y + T * .55, T * .3, T * .2, q * 9); g.fill(); }
      }
      if (k === 'A' || k === 'B') {
        const c = k === 'A' ? ['#ffe27a', '#ffc22e', '#a86400'] : ['#ffa3bb', '#ff5c84', '#94173f'], a = X + T / 2, b = Y + T / 2;
        soft(g, a, b, T * .75, 'rgba(0,0,20,.45)', 'rgba(0,0,20,0)');
        g.fillStyle = c[2]; circ(g, a, b + T * .03, T * .46); g.fill(); g.fillStyle = lin(g, a - T * .4, b - T * .4, a + T * .4, b + T * .4, [c[0], c[1], c[2]]); circ(g, a, b - T * .02, T * .44); g.fill();
        g.fillStyle = c[2]; circ(g, a, b, T * .335); g.fill(); const r = g.createRadialGradient(a, b + T * .12, 0, a, b, T * .31); r.addColorStop(0, '#5b3a78'); r.addColorStop(1, '#12061c'); g.fillStyle = r; circ(g, a, b, T * .305); g.fill();
        for (let i = 0; i < 6; i++) { const w = i * TAU / 6 + .3; g.fillStyle = c[2]; circ(g, a + Math.cos(w) * T * .388, b - T * .02 + Math.sin(w) * T * .388, T * .036); g.fill(); g.fillStyle = '#fff'; circ(g, a + Math.cos(w) * T * .388 - T * .01, b - T * .032 + Math.sin(w) * T * .388, T * .013); g.fill(); }
      }
    }
    // Schneerand um die Eisfläche
    g.lineCap = 'round';
    for (const [c, w, o] of [['rgba(20,50,110,.35)', .16, .05], ['#ffffff', .1, 0]]) { g.strokeStyle = c; g.lineWidth = T * w; g.beginPath();
      for (let y = 0; y < S.H; y++) for (let x = 0; x < S.W; x++) if (ice(x, y)) { const X = x * T, Y = (y + o) * T;
        if (!ice(x, y - 1)) { g.moveTo(X, Y); g.lineTo(X + T, Y); } if (!ice(x, y + 1)) { g.moveTo(X, Y + T); g.lineTo(X + T, Y + T); } if (!ice(x - 1, y)) { g.moveTo(X, Y); g.lineTo(X, Y + T); } if (!ice(x + 1, y)) { g.moveTo(X + T, Y); g.lineTo(X + T, Y + T); } }
      g.stroke(); }
    if (flach) return;
    for (let i = 0; i < M.s.length; i++) if (M.s[i] === '#') soft(g, (i % S.W + .62) * T, (Math.floor(i / S.W) + .72) * T, T * .8, 'rgba(10,0,25,.55)', 'rgba(10,0,25,0)');
    // Hallenlicht: in der Mitte hell, am Rand dunkler
    const w = S.W * T, h = S.H * T, l = g.createRadialGradient(w / 2, h * .42, T, w / 2, h / 2, w * .62);
    l.addColorStop(0, 'rgba(255,250,220,.2)'); l.addColorStop(.5, 'rgba(255,250,220,0)'); l.addColorStop(1, 'rgba(10,0,30,.36)'); g.fillStyle = l; g.fillRect(0, 0, w, h);
  }
  function belts(g, m, T, t) {
    const M = S.MAPS[m];
    for (let i = 0; i < M.s.length; i++) {
      const b = S.BELT[M.s[i]]; if (!b) continue;
      const X = i % S.W * T, Y = Math.floor(i / S.W) * T;
      g.save(); g.beginPath(); g.rect(X, Y, T, T); g.clip();
      g.translate(X + T / 2, Y + T / 2); g.rotate((b - 2) * Math.PI / 2); g.scale(T, T);
      g.fillStyle = '#2c3844'; g.fillRect(-.5, -.5, 1, 1); g.fillStyle = '#3b4a58'; g.fillRect(-.5, -.36, 1, .72);
      g.fillStyle = 'rgba(0,0,20,.28)'; for (let k = -1; k < 5; k++) g.fillRect(-.5 + k * .25 + (t * 1.6 % .25), -.36, .03, .72);
      g.strokeStyle = '#8fa6b8'; g.lineWidth = .09; g.lineJoin = 'round'; g.lineCap = 'round';
      for (let k = -1; k < 3; k++) { const o = -.55 + k * .5 + (t * 1.6 % .5); g.beginPath(); g.moveTo(o, -.2); g.lineTo(o + .18, 0); g.lineTo(o, .2); g.stroke(); }
      for (const s of [-1, 1]) { g.fillStyle = '#b07a08'; g.fillRect(-.5, s * .44 - .06, 1, .12); g.fillStyle = '#ffd042'; g.fillRect(-.5, s * .44 - .06, 1, .075); g.fillStyle = '#6b4a05'; circ(g, 0, s * .44, .025); g.fill(); }
      g.restore();
    }
  }
  function kettle(g, x, y, T, m) { // Braukessel aus Metall mit Druckanzeige oder Ventil
    const th = THEMES[m];
    g.save(); g.translate(x * T + T / 2, y * T + T / 2); g.scale(T, T); g.lineJoin = 'round';
    const metal = lin(g, -.47, 0, .47, 0, [[0, th.wallD], [.2, th.wall], [.34, th.wallL], [.5, th.wall], [.8, th.wallD], [1, th.wallD]]);
    g.strokeStyle = INK; g.lineWidth = .045;
    g.beginPath(); g.moveTo(-.46, -.3); g.lineTo(-.46, .3); g.quadraticCurveTo(-.44, .46, 0, .47); g.quadraticCurveTo(.44, .46, .46, .3); g.lineTo(.46, -.3); g.closePath(); g.fillStyle = metal; g.fill(); g.stroke();
    g.strokeStyle = 'rgba(20,5,40,.4)'; g.lineWidth = .035; g.beginPath(); g.moveTo(-.45, .2); g.quadraticCurveTo(0, .36, .45, .2); g.stroke();
    for (let i = 0; i < 5; i++) { const a = -.36 + i * .18, b = .27 + Math.cos(a * 3) * .035; g.fillStyle = th.wallD; circ(g, a, b, .03); g.fill(); g.fillStyle = th.wallL; circ(g, a - .008, b - .01, .015); g.fill(); }
    ell(g, 0, -.24, .46, .31); const q = g.createRadialGradient(-.16, -.38, .03, 0, -.22, .5); q.addColorStop(0, '#fff'); q.addColorStop(.25, th.wallL); q.addColorStop(.65, th.wall); q.addColorStop(1, th.wallD); g.fillStyle = q; g.fill(); g.strokeStyle = INK; g.lineWidth = .045; g.stroke();
    g.fillStyle = 'rgba(20,5,40,.25)'; ell(g, .02, -.2, .235, .19); g.fill();
    if ((x * 3 + y) % 2) { // Druckanzeige
      g.fillStyle = '#fff'; ell(g, 0, -.24, .215, .185); g.fill(); g.lineWidth = .04; g.stroke();
      g.lineWidth = .045; g.strokeStyle = '#54b96a'; g.beginPath(); g.ellipse(0, -.23, .145, .12, 0, Math.PI, Math.PI * 1.6); g.stroke(); g.strokeStyle = '#e02f3f'; g.beginPath(); g.ellipse(0, -.23, .145, .12, 0, Math.PI * 1.6, TAU); g.stroke();
      const a = -2.6 + (x * 7 + y * 5) % 5 * .5; g.strokeStyle = INK; g.lineWidth = .04; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -.21); g.lineTo(Math.cos(a) * .12, -.21 + Math.sin(a) * .1); g.stroke(); g.fillStyle = INK; circ(g, 0, -.21, .03); g.fill();
    } else { // Handrad
      const r = m === 0 ? '#e8443f' : m === 1 ? '#f08a24' : '#ffc22e';
      for (const [c, w] of [[INK, .115], [r, .055]]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; ell(g, 0, -.24, .19, .155); g.stroke(); g.beginPath(); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3 + (x + y) * .4; g.moveTo(Math.cos(a) * .19, -.24 + Math.sin(a) * .155); g.lineTo(-Math.cos(a) * .19, -.24 - Math.sin(a) * .155); } g.stroke(); }
      g.fillStyle = '#fff'; circ(g, 0, -.24, .04); g.fill();
    }
    g.restore();
  }
  const CAPS = ['#ffe066', '#ffffff', '#8ff0bd', '#ff9fc0'], GLASS = ['#c98a2e', '#5fbf7a', '#e8f6ff', '#e0607e'];
  function crate(g, x, y, T, m, k) { // Offene Getränkekiste mit Flaschen
    const th = THEMES[m], v = (x * 5 + y * 3) % 4;
    g.save(); g.translate(x * T + T / 2, y * T + T / 2); g.scale(T, T); if (k) g.globalAlpha = k; g.lineJoin = 'round';
    g.fillStyle = 'rgba(15,0,30,.32)'; rr(g, -.42, -.2, .94, .72, .1); g.fill();
    // Innenraum und Flaschen
    g.strokeStyle = INK; g.lineWidth = .042; g.fillStyle = '#3a1226'; rr(g, -.45, -.42, .9, .62, .08); g.fill(); g.stroke();
    for (let i = 0; i < 6; i++) {
      const a = -.27 + i % 3 * .27, b = i > 2 ? -.1 : -.3, c = (v + i * (v % 2 ? 1 : 3)) % 4;
      if (v === 3 && i === 4) continue; // eine fehlt
      g.fillStyle = GLASS[c]; circ(g, a, b + .03, .118); g.fill(); g.strokeStyle = 'rgba(20,0,20,.55)'; g.lineWidth = .02; g.stroke();
      g.fillStyle = CAPS[c]; circ(g, a, b - .015, .078); g.fill(); g.strokeStyle = INK; g.lineWidth = .022; g.stroke(); g.fillStyle = 'rgba(255,255,255,.8)'; ell(g, a - .025, b - .04, .026, .014, -.6); g.fill();
    }
    // Vorderwand
    g.beginPath(); g.moveTo(-.45, .06); g.lineTo(-.24, .06); g.lineTo(-.18, .13); g.lineTo(.18, .13); g.lineTo(.24, .06); g.lineTo(.45, .06); g.lineTo(.45, .38); g.quadraticCurveTo(.45, .46, .37, .46); g.lineTo(-.37, .46); g.quadraticCurveTo(-.45, .46, -.45, .38); g.closePath();
    g.fillStyle = lin(g, 0, .06, 0, .46, [th.box, th.box, th.boxD]); g.fill(); g.strokeStyle = INK; g.lineWidth = .042; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-.42, .085, .17, .028); g.fillRect(.26, .085, .16, .028);
    g.fillStyle = 'rgba(40,0,30,.28)'; for (const a of [-.345, .315]) g.fillRect(a, .16, .03, .24);
    g.fillStyle = '#fff'; rr(g, -.2, .2, .4, .17, .06); g.fill(); g.fillStyle = th.boxD; g.beginPath(); g.moveTo(-.15, .3); g.bezierCurveTo(-.06, .2, .05, .36, .15, .25); g.lineTo(.15, .31); g.bezierCurveTo(.05, .41, -.06, .26, -.15, .35); g.fill();
    // Seitenränder oben
    g.strokeStyle = th.box; g.lineWidth = .05; g.beginPath(); g.moveTo(-.4, .05); g.lineTo(-.4, -.375); g.lineTo(.4, -.375); g.lineTo(.4, .05); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = .016; g.beginPath(); g.moveTo(-.41, .02); g.lineTo(-.41, -.388); g.lineTo(.38, -.388); g.stroke();
    g.restore();
  }

  /* Rohrleitung als Rahmen um das Feld, mit Flanschen */
  function frame(g, m, w, h, T) {
    const th = THEMES[m];
    g.save(); g.fillStyle = 'rgba(10,0,20,.35)'; rr(g, T * .06, T * .1, w - T * .1, h - T * .1, T * .5); g.fill();
    g.fillStyle = INK; rr(g, 0, 0, w, h - T * .1, T * .5); g.fill(); g.fillStyle = th.edge; rr(g, T * .07, T * .07, w - T * .14, h - T * .24, T * .44); g.fill();
    const box = () => rr(g, T * .27, T * .27, w - T * .54, h - T * .64, T * .22);
    for (const [c, l, o] of [[INK, .34, 0], [th.wallD, .27, 0], [th.wall, .18, -.02], [th.wallL, .055, -.055]]) { g.strokeStyle = c; g.lineWidth = T * l; g.save(); g.translate(0, o * T); box(); g.stroke(); g.restore(); }
    const fl = (x, y, up) => { g.save(); g.translate(x, y); if (up) g.rotate(Math.PI / 2); g.fillStyle = lin(g, 0, -T * .22, 0, T * .22, [th.wallL, th.wall, th.wallD]); g.strokeStyle = INK; g.lineWidth = T * .035; rr(g, -T * .09, -T * .215, T * .18, T * .43, T * .05); g.fill(); g.stroke(); g.restore(); };
    for (let i = 1; i < 5; i++) { fl(w * i / 5, T * .27); fl(w * i / 5, h - T * .37); } for (let i = 1; i < 3; i++) { fl(T * .27, h * i / 3, 1); fl(w - T * .27, h * i / 3, 1); }
    g.restore();
  }

  /* Fabrikkulisse hinter dem Spielfeld, wird nur bei Größen- oder Arenawechsel gezeichnet */
  const HALL = [['#b3264f', '#6a1038', '#8c1a45'], ['#2f5fae', '#152c62', '#23488c'], ['#7a3c90', '#35144a', '#5a2970']];
  function hall(cv, m, w, h, d) {
    cv.width = Math.round(w * d); cv.height = Math.round(h * d); const g = cv.getContext('2d'), c = HALL[m], th = THEMES[m]; g.scale(d, d);
    g.fillStyle = lin(g, 0, 0, 0, h, c.slice(0, 2)); g.fillRect(0, 0, w, h);
    const u = Math.max(46, Math.min(w, h) / 9);
    g.fillStyle = 'rgba(0,0,0,.07)'; for (let y = 0, r = 0; y < h; y += u * .5, r++) { g.fillRect(0, y, w, 2); for (let x = r % 2 * u * .5; x < w; x += u) g.fillRect(x, y, 2, u * .5); }
    g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const x = w * (i + .3) / 4; g.fillStyle = lin(g, 0, 0, 0, h * .9, ['rgba(255,235,190,.13)', 'rgba(255,235,190,0)']); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + u * 1.2, 0); g.lineTo(x + u * 3, h); g.lineTo(x - u * .6, h); g.fill(); } g.restore();
    // Tanks links und rechts
    const tank = (x, y, r, l) => { g.fillStyle = lin(g, x - r, 0, x + r, 0, [[0, c[1]], [.3, c[2]], [.42, c[0]], [.6, c[2]], [1, c[1]]]); g.strokeStyle = 'rgba(20,5,30,.55)'; g.lineWidth = 3; rr(g, x - r, y, r * 2, l, r * .7); g.fill(); g.stroke(); g.fillStyle = 'rgba(20,5,30,.25)'; for (let k = 1; k < 4; k++) g.fillRect(x - r, y + l * k / 4, r * 2, 5); g.fillStyle = 'rgba(255,255,255,.16)'; circ(g, x, y + l * .37, r * .34); g.fill(); };
    for (const s of [0, 1]) { const e = s ? w : 0, q = s ? -1 : 1; tank(e + q * u * .55, h * .3, u * .95, h); tank(e + q * u * 2.3, h * .47, u * .72, h); }
    // Rohre
    const pipe = (pts, l) => { for (const [col, k, o] of [['rgba(20,5,30,.55)', 1.3, 0], [th.wallD, 1, 0], [th.wall, .6, -.1], [th.wallL, .16, -.24]]) { g.strokeStyle = col; g.globalAlpha = k > 1 ? 1 : .55; g.lineWidth = l * k; g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0] + o * l, p[1] + o * l) : g.moveTo(p[0] + o * l, p[1] + o * l)); g.stroke(); } g.globalAlpha = 1; };
    pipe([[-20, h * .16], [u * 1.5, h * .16], [u * 1.5, h * .27], [w - u * 1.5, h * .27], [w - u * 1.5, h * .12], [w + 20, h * .12]], u * .3);
    pipe([[-20, h * .8], [w * .32, h * .8], [w * .32, h * .87], [w + 20, h * .87]], u * .36);
    const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .2, w / 2, h / 2, Math.max(w, h) * .72); v.addColorStop(0, 'rgba(15,0,25,0)'); v.addColorStop(1, 'rgba(15,0,25,.5)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
  }

  /* ---- Schaum ---- */
  let bub = null; // vorgezeichnete Blase, das spart Rechenzeit
  function bubble() {
    if (bub) return bub; bub = document.createElement('canvas'); bub.width = bub.height = 64; const g = bub.getContext('2d'), r = g.createRadialGradient(26, 24, 2, 32, 32, 30);
    r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(.55, 'rgba(255,238,248,.55)'); r.addColorStop(.85, 'rgba(255,150,200,.55)'); r.addColorStop(1, 'rgba(240,90,160,.75)');
    g.fillStyle = r; circ(g, 32, 32, 29); g.fill(); g.fillStyle = '#fff'; ell(g, 23, 20, 8, 5, -.7); g.fill(); return bub;
  }
  function foam(g, f, T, t) {
    const wet = (x, y) => x >= 0 && y >= 0 && x < S.W && y < S.H && f[S.at(x, y)] > 0, cells = [];
    for (let i = 0; i < f.length; i++) if (f[i] > 0) { const a = f[i] / S.SPRAY; cells.push([i % S.W, Math.floor(i / S.W), Math.min(1, (1 - a) * 7 + .4) * Math.min(1, a * 2.4), i]); }
    if (!cells.length) return;
    for (const [c, r, dy] of [['rgba(30,0,40,.3)', .49, .12], ['#ff7db4', .49, .03], ['#ffd3e6', .435, 0], ['#ffffff', .36, -.05]]) {
      g.fillStyle = c; g.beginPath();
      for (const [x, y, w, i] of cells) {
        const X = (x + .5) * T, Y = (y + .5 + dy) * T, R = r * T * w;
        for (let k = 0; k < 6; k++) { const q = k * 1.047 + i, o = T * .15 * w, e = R * (.72 + .14 * Math.sin(t * 13 + k * 2 + i)), a = X + Math.cos(q) * o, b = Y + Math.sin(q) * o; g.moveTo(a + e, b); g.arc(a, b, e, 0, TAU); }
        for (const [p, s] of [[1, 0], [0, 1]]) if (wet(x + p, y + s)) for (const z of [-1, 1]) { const e = R * (.62 + .12 * Math.sin(t * 11 + i + z)), a = X + (p * .5 + s * z * .13) * T, b = Y + (s * .5 + p * z * .13) * T; g.moveTo(a + e, b); g.arc(a, b, e, 0, TAU); }
      }
      g.fill();
    }
    const b = bubble();
    for (const [x, y, w, i] of cells) for (let k = 0; k < 6; k++) {
      const z = (t * (1.1 + rnd(i, k) * .8) + rnd(i, k, 1)) % 1, r = T * (.06 + rnd(i, k, 2) * .13) * w * Math.sin(z * Math.PI), a = rnd(i, k, 3) * TAU, o = T * .36 * Math.sqrt(rnd(i, k, 4));
      if (r > .5) g.drawImage(b, (x + .5) * T + Math.cos(a) * o - r, (y + .45 - z * .22) * T + Math.sin(a) * o - r, r * 2, r * 2);
    }
  }
  /* Dampfwölkchen aus einigen Kesseln */
  let puff = null;
  function steam(g, m, T, t) {
    if (!puff) { puff = document.createElement('canvas'); puff.width = puff.height = 64; soft(puff.getContext('2d'), 32, 32, 32, 'rgba(255,255,255,.75)', 'rgba(255,255,255,0)'); }
    const s = S.MAPS[m].s;
    for (let i = 0; i < s.length; i++) if (s[i] === '#' && i % 5 === 0) for (let k = 0; k < 3; k++) {
      const z = (t * .38 + k / 3 + rnd(i, 1)) % 1, r = T * (.12 + z * .3); g.globalAlpha = (1 - z) * Math.min(1, z * 5) * .55;
      g.drawImage(puff, (i % S.W + .5 + Math.sin(z * 5 + i) * .1) * T - r, (Math.floor(i / S.W) + .15 - z * .85) * T - r, r * 2, r * 2);
    }
    g.globalAlpha = 1;
  }

  /* ---- Titelbild ---- */
  function poster(cv, t, nurStrahlen) {
    const r = cv.getBoundingClientRect(), d = Math.min(2, root.devicePixelRatio || 1), w = r.width, h = r.height;
    if (!w || !h) return;
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    const u = Math.min(w / 6.4, h / 6), cx = w / 2, base = h - u * .5;
    // Sprühstrahlen
    g.save(); g.translate(cx, base - u * 2.6);
    for (let i = 0; i < 16; i++) { g.rotate(TAU / 16); g.fillStyle = i % 2 ? '#ff7d5e' : '#ffd23c'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-u * .75, -Math.max(w, h)); g.lineTo(u * .75, -Math.max(w, h)); g.fill(); }
    g.restore();
    if (nurStrahlen) return;
    // Kisten und Kessel im Hintergrund
    g.save(); g.translate(cx - 3 * u, base - 2.05 * u);
    for (const [x, y] of [[-1, 1], [0, 1], [5, 1], [6, 1], [0, .15], [6, .15]]) crate(g, x, y, u, y < 1 ? 2 : 0);
    kettle(g, -1, .15, u, 1); kettle(g, 5, .15, u, 1); g.restore();
    // Schaumwolke mit Dose
    for (const [c, k] of [['#ff9ec4', 1.12], ['#fff', 1]]) { g.fillStyle = c; for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + Math.sin(t) * .05; circ(g, cx + Math.cos(a) * u * 1.15, base - u * 2.75 + Math.sin(a) * u * .95, u * .62 * k * (1 + .05 * Math.sin(t * 3 + i * 2))); g.fill(); } circ(g, cx, base - u * 2.75, u * 1.3); g.fill(); }
    for (let i = 0; i < 22; i++) { const k = (t * .25 + i * .137) % 1, a = i * 2.399; g.fillStyle = i % 3 ? '#fff' : '#ffe98a'; circ(g, cx + Math.cos(a) * u * (1.2 + k * 2.6), base - u * 2.75 + Math.sin(a) * u * (1 + k * 2), u * .13 * (1 - k)); g.fill(); }
    can(g, cx, base - u * 2.75, u * 2.1, '#ff3f5c', .35, t * .6);
    // Boden und Figuren
    g.fillStyle = '#17838d'; g.beginPath(); g.ellipse(cx, base + u * .45, Math.max(w * .62, u * 3.4), u * .8, 0, 0, TAU); g.fill();
    [[-2.25, 1.5, 0], [-.8, 1.7, 1], [.8, 1.7, 2], [2.25, 1.5, 3]].forEach(([x, s, c], i) => hero(g, cx + x * u, base + (i % 3 ? u * .12 : 0) - Math.abs(Math.sin(t * 3 + i)) * u * .1, u * s, c, { t: t + i, cheer: i % 2 === 0, dir: i === 0 ? 2 : i === 3 ? 4 : 3, shield: i === 3 }));
  }
  function portrait(cv, ch, o) {
    const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    hero(g, cv.width / 2, cv.height * .93, cv.height * .82, ch, o || {});
  }
  root.Art = { CHARS, THEMES, INK, hero, can, item, floor, belts, kettle, crate, mud, foam, frame, hall, steam, poster, portrait };
})(self);
