/* Brausealarm: Musik und Geräusche, live im Browser erzeugt. Alle Melodien sind eigens geschrieben. */
(function (root) {
  'use strict';
  let ac, out, mus, noise, on = true, song = -1, step = 0, next = 0, timer;
  // Töne als Halbtonabstand zum Grundton, . = Pause. 32 Achtel je Teil.
  const p = s => s.trim().split(/\s+/).map(v => v === '.' ? null : +v);
  const SONGS = [
    { bpm: 132, root: 55, wave: 'square', // hüpfend, für die Abfüllhalle
      lead: p('7 . 4 7 . 9 7 . 5 . 2 5 . 7 5 . 4 . 0 4 9 . 7 4 2 . 5 . 11 . . . 12 . 9 . 7 9 . 4 5 . 9 5 . 2 . . 4 7 . 11 9 . 7 5 4 . 2 . 0 . . .'),
      bass: p('0 . 7 0 5 . 0 5 9 . 4 9 7 . 2 7 5 . 0 5 2 . 9 2 0 . 7 4 7 . 0 .') },
    { bpm: 116, root: 57, wave: 'triangle', // glitzernd in Moll, für den Eiskeller
      lead: p('12 . . 7 . 10 . . 8 . . 3 . 7 . . 5 . 8 . 12 . 10 8 7 . . . 2 3 . . 15 . . 12 . 14 . . 10 . 7 . 8 . . . 5 7 8 . 3 . 2 . 0 . . . . . . .'),
      bass: p('0 . . 7 . . 0 . 8 . . 3 . . 8 . 5 . . 0 . . 5 . 7 . . 2 . . 7 .') },
    { bpm: 146, root: 52, wave: 'sawtooth', // treibend, für die Rohrpost
      lead: p('0 3 . 5 . 3 7 . 10 . 7 5 . 3 . . 5 7 . 10 . 12 . 10 7 . 5 . 3 . 0 . 12 . 15 . 12 10 . 7 5 . 5 7 . 3 . . 0 . 3 5 6 7 . 10 7 5 3 . 0 . . .'),
      bass: p('0 0 . 0 . 0 3 . 5 5 . 5 . 5 7 . 10 10 . 10 . 10 7 . 5 5 . 5 7 . 10 .') }
  ];
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  function start() {
    if (!ac) {
      const A = root.AudioContext || root.webkitAudioContext; if (!A) return;
      ac = new A(); out = ac.createGain(); out.gain.value = on ? .6 : 0;
      const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination);
      mus = ac.createGain(); mus.gain.value = .5; mus.connect(out);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
  }
  function tone(at, f, len, vol, wave, f2, to) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = wave; o.frequency.setValueAtTime(f, at); if (f2) o.frequency.exponentialRampToValueAtTime(f2, at + len);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .008); g.gain.exponentialRampToValueAtTime(.0008, at + len);
    o.connect(g); g.connect(to || out); o.start(at); o.stop(at + len + .02);
  }
  function hiss(at, len, vol, f, f2, to) {
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = 'bandpass'; b.Q.value = .7; b.frequency.setValueAtTime(f, at); b.frequency.exponentialRampToValueAtTime(f2 || f, at + len);
    g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.0008, at + len); s.connect(b); b.connect(g); g.connect(to || out); s.start(at, Math.random() * .5); s.stop(at + len);
  }
  function pump() {
    if (!ac || song < 0 || ac.state !== 'running') return;
    if (next < ac.currentTime) next = ac.currentTime + .05;
    const s = SONGS[song], d = 30 / s.bpm;
    while (next < ac.currentTime + .25) {
      const l = s.lead[step % s.lead.length], b = s.bass[step % s.bass.length], w = next + (step % 2 ? d * .12 : 0);
      if (l !== null) tone(w, hz(s.root + 12 + l), d * 1.5, s.wave === 'triangle' ? .2 : .07, s.wave, 0, mus);
      if (b !== null) tone(w, hz(s.root - 12 + b), d * 1.1, .24, 'triangle', 0, mus);
      if (step % 8 === 0 || step % 8 === 5) tone(w, 130, .13, .34, 'sine', 45, mus);
      if (step % 8 === 4) hiss(w, .12, .22, 1900, 0, mus);
      hiss(w, .035, step % 2 ? .1 : .05, 8500, 0, mus);
      step++; next += d;
    }
  }
  const FX = {
    put: t => { tone(t, 240, .09, .3, 'square', 420); hiss(t + .05, .12, .1, 5000); },
    burst: t => { tone(t, 190, .3, .6, 'sine', 40); hiss(t, .5, .7, 900, 5200); },
    pick: t => [0, 4, 7, 12].forEach((n, i) => tone(t + i * .05, hz(72 + n), .12, .16, 'square')),
    out: t => { tone(t, 520, .5, .28, 'sawtooth', 70); tone(t + .1, 390, .45, .2, 'square', 60); },
    count: t => tone(t, 440, .14, .3, 'square'), go: t => tone(t, 880, .4, .3, 'square'),
    win: t => [0, 4, 7, 4, 7, 12, 16].forEach((n, i) => tone(t + i * .11, hz(67 + n), .24, .2, 'square')),
    warn: t => [0, .2, .4].forEach(k => tone(t + k, 660, .16, .3, 'sawtooth', 500)),
    swap: t => tone(t, 620, .06, .16, 'square', 820),
    slurp: t => { for (let i = 0; i < 6; i++) tone(t + i * .06, 260 + i * 70, .07, .22, 'sine', 420 + i * 90); hiss(t, .4, .18, 1400, 3200); },
    stack: t => { tone(t, 150, .12, .5, 'square', 70); hiss(t, .1, .35, 700); },
    pipe: t => tone(t, 180, .25, .3, 'sine', 900)
  };
  root.Sound = {
    start, fx(n) { if (ac && ac.state === 'running' && FX[n]) FX[n](ac.currentTime); },
    music(i) { if (i === song) return; song = i; step = 0; next = 0; if (!timer) timer = setInterval(pump, 80); },
    mute(m) { on = !m; if (out) out.gain.value = on ? .6 : 0; }, get on() { return on; }, SONGS
  };
})(self);
