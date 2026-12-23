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

  /* ---- Figuren: 1 Einheit = 1 Feld, Ursprung zwischen den Füßen ---- */
  function hero(g, x, y, T, ch, o) {
    o = o || {};
    const C = CHARS[ch] || CHARS[0], t = o.t || 0, dir = o.dir || 3;
    const step = o.mv ? Math.sin(t * 15) : 0, bob = o.mv ? Math.abs(Math.cos(t * 15)) * 0.05 : Math.sin(t * 3 + ch) * 0.012;
    g.save(); g.translate(x, y); g.scale(T, T);
    g.fillStyle = 'rgba(20,5,30,.28)'; ell(g, 0, 0.02, 0.3, 0.1); g.fill();
    g.lineJoin = g.lineCap = 'round';
    // Stiefel
    g.fillStyle = INK;
    for (const s of [-1, 1]) { const k = step * s; ell(g, s * 0.13 + (dir === 2 ? k * .08 : dir === 4 ? -k * .08 : 0), -0.03 - Math.max(0, k) * 0.09, 0.11, 0.07); g.fill(); }
    g.translate(0, -0.42 - bob);
    if (o.lean) g.rotate(o.lean);
    // Arme
    g.strokeStyle = C.d; g.lineWidth = 0.09;
    for (const s of [-1, 1]) {
      const up = o.cheer ? -0.32 : 0.12 + step * s * 0.07;
      g.beginPath(); g.moveTo(s * 0.27, 0.06); g.quadraticCurveTo(s * 0.4, 0.06 + up * .3, s * 0.4, up); g.stroke();
    }
    // Körper, je Frucht eine eigene Form
    g.beginPath();
    if (ch === 0) { g.moveTo(0, -0.42); g.bezierCurveTo(0.12, -0.34, 0.36, -0.28, 0.36, 0.03); g.bezierCurveTo(0.36, 0.3, 0.12, 0.34, 0, 0.38); g.bezierCurveTo(-0.12, 0.34, -0.36, 0.3, -0.36, 0.03); g.bezierCurveTo(-0.36, -0.28, -0.12, -0.34, 0, -0.42); }
    else if (ch === 1) { g.moveTo(0, -0.26); g.bezierCurveTo(0.2, -0.42, 0.42, -0.2, 0.38, 0.06); g.bezierCurveTo(0.34, 0.3, 0.14, 0.38, 0, 0.36); g.bezierCurveTo(-0.14, 0.38, -0.34, 0.3, -0.38, 0.06); g.bezierCurveTo(-0.42, -0.2, -0.2, -0.42, 0, -0.26); }
    else if (ch === 2) { g.moveTo(0.04, -0.5); for (let i = 0; i < 4; i++) g.quadraticCurveTo(0.2 + i * .05, -0.42 + i * .2, 0.24 + (i === 1 || i === 2 ? .1 : 0) - (i === 3 ? .1 : 0), -0.28 + i * .2); g.quadraticCurveTo(0, 0.44, -0.14, 0.32); for (let i = 2; i >= 0; i--) g.quadraticCurveTo(-0.38 + (i === 0 ? .06 : 0), 0.16 - (2 - i) * .2, -0.24 - (i === 1 ? .1 : i === 2 ? .1 : 0), 0.12 - (2 - i) * .2); g.quadraticCurveTo(-0.14, -0.42, 0.04, -0.5); }
    else g.arc(0, 0, 0.37, 0, TAU);
    g.closePath();
    const gr = g.createRadialGradient(-0.12, -0.16, 0.04, 0, 0, 0.5);
    gr.addColorStop(0, C.l); gr.addColorStop(0.35, C.c); gr.addColorStop(1, C.d);
    g.fillStyle = o.slow ? '#a9dcff' : gr; g.fill();
    g.strokeStyle = INK; g.lineWidth = 0.045; g.stroke();
    // Erkennungszeichen oben
    if (ch === 0) { g.fillStyle = '#3aa655'; g.beginPath(); g.moveTo(0.01, -0.4); g.quadraticCurveTo(0.1, -0.62, 0.3, -0.52); g.quadraticCurveTo(0.2, -0.38, 0.01, -0.4); g.fill(); g.stroke(); }
    if (ch === 1) { g.strokeStyle = '#4a7a22'; g.lineWidth = 0.05; g.beginPath(); g.moveTo(0, -0.27); g.quadraticCurveTo(0.03, -0.5, 0.2, -0.6); g.stroke(); }
    if (ch === 2 && dir !== 1) { g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 0.025; g.beginPath(); g.moveTo(0.03, -0.44); g.lineTo(0, -0.2); g.moveTo(0.01, -0.3); g.lineTo(0.12, -0.36); g.moveTo(0.01, -0.28); g.lineTo(-0.1, -0.34); g.stroke(); }
    if (ch === 3) { g.fillStyle = C.d; g.strokeStyle = INK; g.lineWidth = 0.035; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 0.08 : 0.19; g.lineTo(Math.cos(a) * r, -0.36 + Math.sin(a) * r * 0.55); } g.closePath(); g.fill(); g.stroke(); }
    // Gesicht
    if (dir !== 1) {
      const fx = dir === 2 ? 0.12 : dir === 4 ? -0.12 : 0;
      const blink = (t * 0.7 + ch * 0.31) % 1 > 0.96;
      for (const s of [-1, 1]) {
        const ex = fx + s * 0.115;
        g.fillStyle = '#fff'; ell(g, ex, -0.03, 0.085, blink ? 0.015 : 0.115); g.fill();
        if (!blink) { g.fillStyle = INK; ell(g, ex + fx * 0.25, -0.01, 0.045, 0.065); g.fill(); g.fillStyle = '#fff'; circ(g, ex + fx * .25 + 0.015, -0.035, 0.017); g.fill(); }
      }
      g.fillStyle = 'rgba(255,90,110,.45)'; for (const s of [-1, 1]) { ell(g, fx + s * 0.21, 0.1, 0.05, 0.03); g.fill(); }
      g.strokeStyle = INK; g.lineWidth = 0.035; g.beginPath();
      if (o.sad) g.arc(fx, 0.2, 0.06, Math.PI * 1.15, Math.PI * 1.85);
      else if (o.cheer) { g.fillStyle = '#7d1836'; g.arc(fx, 0.1, 0.085, 0, Math.PI); g.closePath(); g.fill(); }
      else g.arc(fx, 0.08, 0.07, 0.15 * Math.PI, 0.85 * Math.PI);
      g.stroke();
    }
    if (o.shield) { // Cocktailschirm über dem Kopf
      g.translate(0, -0.42); g.strokeStyle = '#8a5a2b'; g.lineWidth = 0.035; g.beginPath(); g.moveTo(0, 0.02); g.lineTo(0, -0.24); g.stroke();
      parasol(g, 0, -0.18, 0.4);
    }
    g.restore();
  }
  function parasol(g, x, y, r) {
    for (let i = 0; i < 6; i++) {
      const a = -r + i * r / 3, b = a + r / 3;
      g.fillStyle = i % 2 ? '#fff' : '#ff6fa3'; g.beginPath(); g.moveTo(x, y - r * 0.62);
      g.quadraticCurveTo(x + a * 0.85, y - r * 0.5, x + a, y); g.quadraticCurveTo(x + (a + b) / 2, y - r * 0.12, x + b, y); g.quadraticCurveTo(x + b * 0.85, y - r * 0.5, x, y - r * 0.62); g.fill();
    }
    g.strokeStyle = INK; g.lineWidth = r * 0.09; g.beginPath(); g.moveTo(x - r, y); g.quadraticCurveTo(x - r * .85, y - r * .5, x, y - r * 0.62); g.quadraticCurveTo(x + r * .85, y - r * .5, x + r, y); g.stroke();
  }

  /* ---- Geschüttelte Dose ---- */
  function can(g, x, y, T, col, left, t, kind) {
    const p = Math.max(0, Math.min(1, 1 - left)), sw = 1 + Math.sin(t * (8 + p * 22)) * (0.03 + p * 0.06) + p * 0.08;
    g.save(); g.translate(x, y); g.scale(T, T);
    g.fillStyle = 'rgba(20,5,30,.3)'; ell(g, 0, 0.36, 0.3, 0.1); g.fill();
    g.translate(0, 0.36); g.scale(sw, 2 - sw + p * 0.08); g.rotate(Math.sin(t * (10 + p * 30)) * (0.02 + p * 0.07));
    g.lineWidth = 0.045; g.strokeStyle = INK;
    rr(g, -0.24, -0.66, 0.48, 0.66, [0.07, 0.07, 0.1, 0.1]); g.fillStyle = col; g.fill();
    g.save(); g.clip();
    if (kind === 1) { // Sprudelbombe: gelbe Zacken
      g.fillStyle = '#ffe14d'; g.beginPath(); g.moveTo(-0.3, -0.5); for (let i = 0; i < 7; i++) g.lineTo(-0.3 + i * .1, i % 2 ? -0.6 : -0.44); for (let i = 6; i >= 0; i--) g.lineTo(-0.3 + i * .1, i % 2 ? -0.02 : -0.17); g.fill();
      g.fillStyle = INK; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * .05, -.43); g.lineTo(s * .19, -.31); g.lineTo(s * .05, -.19); g.lineTo(s * .05, -.27); g.lineTo(0, -.27); g.lineTo(0, -.35); g.lineTo(s * .05, -.35); g.fill(); }
    } else if (kind === 2) { // Klebelimo: Sirup läuft herunter
      g.fillStyle = '#ff9d2e'; g.beginPath(); g.moveTo(-0.3, -0.7); g.lineTo(0.3, -0.7); g.lineTo(0.3, -0.3); g.quadraticCurveTo(0.2, -0.05, 0.13, -0.3); g.quadraticCurveTo(0.05, -0.42, 0, -0.2); g.quadraticCurveTo(-0.06, 0.08, -0.12, -0.25); g.quadraticCurveTo(-0.2, -0.4, -0.3, -0.18); g.fill();
      g.fillStyle = 'rgba(255,255,255,.7)'; ell(g, -0.07, -0.18, .02, .06); g.fill();
    } else { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-0.3, -0.2); g.bezierCurveTo(-0.1, -0.42, 0.08, -0.12, 0.3, -0.4); g.lineTo(0.3, -0.24); g.bezierCurveTo(0.08, 0.02, -0.1, -0.26, -0.3, -0.05); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-0.18, -0.7, 0.07, 0.7); g.fillStyle = 'rgba(30,0,40,.22)'; g.fillRect(0.12, -0.7, 0.14, 0.7);
    g.restore(); rr(g, -0.24, -0.66, 0.48, 0.66, [0.07, 0.07, 0.1, 0.1]); g.stroke();
    g.fillStyle = '#dfe6ee'; ell(g, 0, -0.66, 0.22, 0.075); g.fill(); g.stroke();
    g.fillStyle = '#8b98aa'; ell(g, 0.03, -0.67, 0.08, 0.028); g.fill();
    if (p > 0.45) { g.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { const k = (t * 2.2 + i * 0.37) % 1; circ(g, Math.sin(i * 2.4) * 0.16 * (1 + k), -0.7 - k * 0.28 * p, 0.05 * (1 - k) + 0.012); g.fill(); } }
    g.restore();
  }

  /* ---- Extras: runde Bierdeckel mit Symbol ---- */
  function item(g, x, y, T, k, t) {
    const bg = { D: '#ff5a4f', P: '#ffb21f', Z: '#ff7fb2', S: '#54c7b8', E: '#5aa7ff', B: '#7b4fd6', L: '#8a3a1c', H: '#f05fd0', K: '#3d9b57' }[k];
    if (!bg) return;
    g.save(); g.translate(x, y + Math.sin(t * 4 + x) * T * 0.03); g.scale(T, T);
    g.fillStyle = 'rgba(20,5,30,.28)'; ell(g, 0, 0.34, 0.28, 0.08); g.fill();
    g.fillStyle = '#fff'; circ(g, 0, 0, 0.37); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.04; g.stroke();
    g.fillStyle = bg; circ(g, 0, 0, 0.3); g.fill();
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
    if (k === 'K') { g.save(); g.scale(.5, .5); g.translate(-.5, -.5); crate(g, 0, 0, 1, 2); g.restore(); }
    if (k === 'E') { g.rotate(0.25); rr(g, -0.14, -0.14, 0.28, 0.28, 0.05); g.fillStyle = '#d9f1ff'; g.fill(); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 0.035; g.beginPath(); g.moveTo(-0.07, 0.02); g.lineTo(0.02, -0.07); g.stroke(); }
    g.restore();
  }

  /* ---- Unbewegte Teile der Arena ---- */
  function floor(g, m, T) {
    const M = S.MAPS[m], th = THEMES[m];
    for (let y = 0; y < S.H; y++) for (let x = 0; x < S.W; x++) {
      const k = M.s[S.at(x, y)], X = x * T, Y = y * T;
      g.fillStyle = (x + y) % 2 ? th.a : th.b; g.fillRect(X, Y, T + 1, T + 1);
      g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(X + T * .05, Y + T * .05, T * .9, T * .05);
      if (k === '~') {
        g.fillStyle = '#a5dcf7'; rr(g, X + T * .02, Y + T * .02, T * .96, T * .96, T * .12); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = T * .04; g.lineCap = 'round';
        const o = ((x * 7 + y * 13) % 5) / 10; g.beginPath(); g.moveTo(X + T * (.2 + o * .5), Y + T * .55); g.lineTo(X + T * (.45 + o * .5), Y + T * .3); g.moveTo(X + T * (.4 + o * .5), Y + T * .62); g.lineTo(X + T * (.52 + o * .5), Y + T * .5); g.stroke();
      }
      if (k === 'A' || k === 'B') {
        const c = k === 'A' ? ['#ffcf3f', '#b87400'] : ['#ff6f91', '#a3214b'];
        g.fillStyle = c[1]; circ(g, X + T / 2, Y + T / 2, T * .47); g.fill(); g.fillStyle = c[0]; circ(g, X + T / 2, Y + T * .47, T * .44); g.fill();
        g.fillStyle = INK; circ(g, X + T / 2, Y + T * .48, T * .31); g.fill();
        g.fillStyle = c[1]; for (let a = 0; a < 6; a++) { circ(g, X + T / 2 + Math.cos(a * TAU / 6) * T * .375, Y + T * .47 + Math.sin(a * TAU / 6) * T * .375, T * .035); g.fill(); }
      }
    }
  }
  function belts(g, m, T, t) {
    const M = S.MAPS[m];
    for (let i = 0; i < M.s.length; i++) {
      const b = S.BELT[M.s[i]]; if (!b) continue;
      const X = i % S.W * T, Y = Math.floor(i / S.W) * T;
      g.save(); g.beginPath(); g.rect(X, Y, T, T); g.clip();
      g.translate(X + T / 2, Y + T / 2); g.rotate((b - 2) * Math.PI / 2); g.scale(T, T);
      g.fillStyle = '#33424f'; g.fillRect(-.5, -.42, 1, .84); g.fillStyle = '#ffd042'; g.fillRect(-.5, -.5, 1, .08); g.fillRect(-.5, .42, 1, .08);
      g.strokeStyle = '#6f8597'; g.lineWidth = .09; g.lineJoin = 'miter';
      for (let k = -1; k < 3; k++) { const o = -.55 + k * .5 + (t * 1.6 % .5); g.beginPath(); g.moveTo(o, -.24); g.lineTo(o + .2, 0); g.lineTo(o, .24); g.stroke(); }
      g.restore();
    }
  }
  function kettle(g, x, y, T, m) { // Braukessel mit Druckanzeige
    const th = THEMES[m];
    g.save(); g.translate(x * T + T / 2, y * T + T / 2); g.scale(T, T);
    g.fillStyle = 'rgba(20,5,30,.3)'; rr(g, -.46, -.3, .96, .82, .2); g.fill();
    g.fillStyle = th.wallD; rr(g, -.47, -.4, .94, .87, .22); g.fill(); g.strokeStyle = INK; g.lineWidth = .04; g.stroke();
    g.fillStyle = th.wall; rr(g, -.47, -.56, .94, .78, .24); g.fill(); g.stroke();
    g.fillStyle = th.wallL; ell(g, -.2, -.36, .14, .07, -.5); g.fill();
    if ((x * 3 + y) % 2) { g.fillStyle = '#fff'; circ(g, .04, -.16, .2); g.fill(); g.lineWidth = .035; g.stroke(); g.strokeStyle = '#e02f3f'; g.lineWidth = .05; g.beginPath(); g.moveTo(.04, -.16); const a = -2.4 + (x * 7 + y * 5) % 5 * .5; g.lineTo(.04 + Math.cos(a) * .14, -.16 + Math.sin(a) * .14); g.stroke(); }
    else { g.fillStyle = th.wallD; circ(g, .04, -.16, .2); g.fill(); g.lineWidth = .035; g.stroke(); g.strokeStyle = th.wallL; g.lineWidth = .06; g.beginPath(); g.moveTo(-.09, -.16); g.lineTo(.17, -.16); g.moveTo(.04, -.29); g.lineTo(.04, -.03); g.stroke(); }
    g.restore();
  }
  const CAPS = ['#ffe066', '#fff', '#9be8c0', '#ffc2d6'];
  function crate(g, x, y, T, m, k) { // Getränkekiste, von schräg oben
    const th = THEMES[m];
    g.save(); g.translate(x * T + T / 2, y * T + T / 2); g.scale(T, T); if (k) g.globalAlpha = k;
    g.strokeStyle = INK; g.lineWidth = .04;
    g.fillStyle = th.boxD; rr(g, -.45, -.38, .9, .84, .08); g.fill(); g.stroke();
    g.fillStyle = 'rgba(30,5,30,.45)'; rr(g, -.17, .27, .34, .1, .05); g.fill();
    g.fillStyle = th.box; rr(g, -.45, -.46, .9, .66, .08); g.fill(); g.stroke();
    for (let i = 0; i < 4; i++) { const a = i % 2 ? .2 : -.2, b = i > 1 ? .04 : -.28;
      g.fillStyle = th.boxD; circ(g, a, b, .145); g.fill(); g.fillStyle = CAPS[(x * 5 + y * 3 + i) % 4]; circ(g, a, b - .02, .1); g.fill(); g.lineWidth = .025; g.stroke(); }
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

  /* ---- Schaum ---- */
  function foam(g, f, T, t) {
    const wet = (x, y) => x >= 0 && y >= 0 && x < S.W && y < S.H && f[S.at(x, y)] > 0;
    for (const pass of [0, 1, 2]) {
      g.fillStyle = ['#ff9ec4', '#fff', '#ffe98a'][pass];
      for (let i = 0; i < f.length; i++) {
        if (!(f[i] > 0)) continue;
        const x = i % S.W, y = Math.floor(i / S.W), a = f[i] / S.SPRAY;
        const w = Math.min(1, (1 - a) * 6 + .35) * Math.min(1, a * 2.2), X = (x + .5) * T, Y = (y + .5) * T;
        const r = [.46, .37, .13][pass] * T * w;
        for (let k = 0; k < 5; k++) { const q = k * 1.257 + i, o = T * .13 * w; circ(g, X + Math.cos(q + t * 5) * o, Y + Math.sin(q + t * 5) * o, r * (.8 + .2 * Math.sin(t * 18 + k + i))); g.fill(); }
        if (wet(x + 1, y)) g.fillRect(X, Y - r * .85, T, r * 1.7);
        if (wet(x, y + 1)) g.fillRect(X - r * .85, Y, r * 1.7, T);
      }
    }
  }

  /* ---- Titelbild ---- */
  function poster(cv, t) {
    const r = cv.getBoundingClientRect(), d = Math.min(2, root.devicePixelRatio || 1), w = r.width, h = r.height;
    if (!w || !h) return;
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    const u = Math.min(w / 6.4, h / 6), cx = w / 2, base = h - u * .5;
    // Sprühstrahlen
    g.save(); g.translate(cx, base - u * 2.6);
    for (let i = 0; i < 16; i++) { g.rotate(TAU / 16); g.fillStyle = i % 2 ? '#ff7d5e' : '#ffd23c'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-u * .75, -Math.max(w, h)); g.lineTo(u * .75, -Math.max(w, h)); g.fill(); }
    g.restore();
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
  root.Art = { CHARS, THEMES, INK, hero, can, item, floor, belts, kettle, crate, mud, foam, poster, portrait };
})(self);
