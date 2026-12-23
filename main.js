/* Brausealarm: Oberfläche, Eingabe, Darstellung und Raumsteuerung. */
(function () {
  'use strict';
  const { ITEMS, W, H, TPS, PH, MAPS, MAX_SEATS, at, walk, Game } = Sim;
  const $ = id => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const keep = {
    get(s, k) { try { return self[s].getItem('brausealarm-' + k); } catch (e) { return null; } },
    set(s, k, v) { try { self[s].setItem('brausealarm-' + k, v); } catch (e) { /* ohne Speicher geht es auch */ } }
  };
  const pid = keep.get('sessionStorage', 'pid') || Net.code(12); keep.set('sessionStorage', 'pid', pid);
  const clean = s => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').trim().slice(0, 14);

  let role = null;          // 'host' | 'guest' | null
  let G = null, net = null, room = '', online = false;
  let snap = null, prev = null, got = 0;
  let myChar = Math.min(3, Math.max(0, +keep.get('localStorage', 'char') || 0));
  let shown = '';

  /* ---------- Startseite ---------- */
  const name = $('name'); name.value = clean(keep.get('localStorage', 'name'));
  function chips(box, pick) {
    Art.CHARS.forEach((c, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'fruit'; b.dataset.c = i; b.setAttribute('aria-label', c.name);
      const cv = document.createElement('canvas'); cv.width = 112; cv.height = 120; Art.portrait(cv, i, { t: .2 });
      const s = document.createElement('span'); s.textContent = c.name; b.append(cv, s);
      b.onclick = () => pick(i); box.append(b);
    });
  }
  function markChar() {
    keep.set('localStorage', 'char', myChar);
    for (const b of $('fruits').children) b.setAttribute('aria-pressed', +b.dataset.c === myChar);
  }
  chips($('fruits'), i => { myChar = i; markChar(); }); markChar();
  chips($('fruits2'), i => { myChar = i; markChar(); if (role === 'host') G.pickChar(pid, i); sendInput(true); });
  for (const [k, n, tx] of [['D', 'Mehr Dosen', 'eine Dose mehr gleichzeitig'], ['P', 'Mehr Druck', 'Schaum reicht weiter'], ['Z', 'Zucker', 'du läufst schneller'], ['S', 'Schirm', 'schützt vor einem Treffer'], ['E', 'Eis', 'bremst alle anderen kurz'],
    ['B', 'Sprudelbombe', 'sammelbar: schießt durch mehrere Kisten'], ['L', 'Klebelimo', 'sammelbar: hinterlässt Pfützen, die bremsen'], ['H', 'Strohhalm', 'Taste E: fremde Dose vor dir leer saugen'], ['K', 'Kistenstapler', 'Taste E: Kiste hinter dich stellen']]) {
    const li = document.createElement('li'), c = document.createElement('canvas'), d = document.createElement('div'), b = document.createElement('strong'); c.width = c.height = 88;
    Art.item(c.getContext('2d'), 44, 44, 100, k, 0); b.textContent = n; d.append(b, tx); li.append(c, d); $('items').append(li);
  }
  const myName = () => { const n = clean(name.value) || Art.CHARS[myChar].name; keep.set('localStorage', 'name', clean(name.value)); return n; };
  let nick = '';

  function show(id) {
    if (shown === id) return; shown = id;
    for (const s of ['home', 'lobby', 'play']) $(s).hidden = s !== id;
    document.body.dataset.view = id; scrollTo(0, 0);
    if (id === 'play') resize();
  }
  let noteT; function note(s, stay) { $('note').textContent = s; $('note').hidden = !s; clearTimeout(noteT); if (s && !stay) noteT = setTimeout(() => { $('note').hidden = true; }, 5000); }

  /* ---------- Raum öffnen, beitreten, verlassen ---------- */
  function openRoom(live, id) {
    Sound.start(); nick = myName(); role = 'host'; online = live; G = new Game();
    G.opts.b = live ? 0 : 3; G.join(pid, nick, myChar); room = '';
    if (live) {
      room = id || Net.code(); keep.set('sessionStorage', 'host', room);
      $('room').textContent = room.toUpperCase(); $('state').textContent = 'Raum wird geöffnet …';
      const who = new Map();
      net = Net.host(room, {
        open() { $('state').textContent = 'Raum ist offen. Gib deinen Freunden den Code.'; },
        msg(c, d) {
          if (!G) return;
          const k = clean(d.k); if (!k || k === pid) return;
          if (!who.has(c)) { for (const [o, v] of who) if (v === k) who.delete(o); who.set(c, k); }
          if (who.get(c) !== k) return;
          G.join(k, clean(d.n) || 'Gast', d.ch | 0);
          if (Number.isInteger(d.ch)) G.pickChar(k, d.ch);
          G.input(k, d.d | 0, d.b | 0, d.u | 0, d.s | 0);
        },
        left(c) { const k = who.get(c); who.delete(c); if (G && k) G.leave(k); },
        warn: s => note(s), fail: s => { quit(); note(s); }
      });
    } else $('state').textContent = 'Übungsrunde auf diesem Gerät, ohne Internet.';
    clock(true); show('lobby');
  }
  function joinRoom(id) {
    Sound.start(); nick = myName(); role = 'guest'; online = true; room = id; got = 0;
    keep.set('sessionStorage', 'code', id); $('room').textContent = id.toUpperCase(); $('state').textContent = 'Verbinde mit dem Raum …';
    net = Net.join(id, {
      open() { sendInput(true); },
      msg(d) { if (valid(d) && (!snap || d.q > snap.q || d.q < snap.q - 90)) { got = Date.now(); note(''); take(d); } },
      quiet() { if (got) note('Verbindung stockt, ich versuche es weiter …', true); },
      fail(s) { quit(); note(s, true); }
    });
    clock(true); show('lobby'); drawLobby();
  }
  function quit() {
    clock(false); if (net) net.close();
    if (role === 'host') keep.set('sessionStorage', 'host', '');
    net = null; G = null; role = null; snap = prev = null; view = null; room = ''; Sound.music(-1); show('home');
  }
  /* Schnappschüsse kommen von einem anderen Rechner und werden deshalb geprüft */
  function valid(d) {
    const num = (a, n) => Array.isArray(a) && a.length === n && a.every(Number.isFinite);
    return d.v === 2 && typeof d.z === 'string' && d.z.length === W * H && Number.isFinite(d.q) && MAPS[d.m] && [0, 1, 2, 3, 4].includes(d.ph) && Number.isFinite(d.pt) && Number.isFinite(d.l) &&
      typeof d.g === 'string' && d.g.length === W * H && typeof d.f === 'string' && d.f.length === W * H &&
      Array.isArray(d.c) && d.c.length <= W * H && d.c.every(c => num(c, 5)) && Array.isArray(d.p) && d.p.length <= MAX_SEATS && d.p.every(p => num(p, 14)) &&
      Array.isArray(d.s) && d.s.length <= MAX_SEATS && d.s.every(s => Array.isArray(s) && s.length === 5 && Art.CHARS[s[2]] && Number.isFinite(s[4])) && d.p.length <= d.s.length &&
      d.o && Number.isFinite(d.o.m) && Number.isFinite(d.o.b) && Number.isFinite(d.o.w);
  }

  /* ---------- Taktgeber: läuft im Worker, damit das Spiel auch weiterläuft,
     wenn der Gastgeber kurz den Tab wechselt ---------- */
  let ticker = null, acc = 0, lastT = 0, n = 0;
  function clock(run) {
    if (ticker) { ticker.stop(); ticker = null; }
    if (!run) return;
    lastT = performance.now(); acc = 0;
    try {
      const u = URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),' + (1000 / TPS / 2) + ')'], { type: 'text/javascript' }));
      const w = new Worker(u); w.onmessage = beat; ticker = { stop() { w.terminate(); URL.revokeObjectURL(u); } };
    } catch (e) { const i = setInterval(beat, 1000 / TPS / 2); ticker = { stop() { clearInterval(i); } }; }
  }
  function beat() {
    const now = performance.now(); acc = Math.min(acc + (now - lastT) / 1000 * TPS, 8); lastT = now;
    while (acc >= 1) {
      acc--; n++;
      if (role === 'host') {
        G.input(pid, dirNow(), puts, uses, sel); G.tick();
        const s = G.snap(); take(s);
        if (net && n % (s.ph === PH.LOBBY ? 10 : 2) === 0) net.send(s);
      } else if (role === 'guest' && n % 4 === 0) sendInput();
      if (!role) return;
    }
  }
  let sent = '';
  function sendInput(force) {
    if (role !== 'guest' || !net) return;
    const m = { k: pid, n: nick, ch: myChar, d: dirNow(), b: puts, u: uses, s: sel }, s = JSON.stringify(m);
    if (force || s !== sent || n % 8 === 0) { sent = s; net.send(m); }
  }

  /* ---------- Eingabe ---------- */
  const KEYS = { ArrowUp: 1, KeyW: 1, ArrowRight: 2, KeyD: 2, ArrowDown: 3, KeyS: 3, ArrowLeft: 4, KeyA: 4 };
  let held = [], stick = 0, puts = 0, uses = 0, sel = 0;
  const KINDS = ['Normal', 'Sprudel', 'Klebe'];
  const mine = () => snap && snap.p[snap.s.findIndex(q => q[0] === pid)];
  const stock = k => { const m = mine(); return !k ? Infinity : m ? m[k === 1 ? 11 : 13] : 0; };
  function choose(k) { if (stock(k) > 0 && k !== sel) { sel = k; sendInput(); drawCans(); Sound.fx('swap'); } }
  function cycle() { for (let i = 1; i < 3; i++) { const k = (sel + i) % 3; if (stock(k) > 0) return choose(k); } }
  KINDS.forEach((n, k) => {
    const b = document.createElement('button'), c = document.createElement('canvas'), t = document.createElement('span'); b.type = 'button'; c.width = 56; c.height = 60;
    Art.can(c.getContext('2d'), 28, 29, 62, k === 2 ? '#fff3dc' : '#ff3f5c', 1, 0, k); b.append(c, t); b.onclick = () => { choose(k); b.blur(); }; $('cans').append(b);
  });
  function drawCans() {
    [...$('cans').children].forEach((b, k) => {
      const n = stock(k); b.disabled = !(n > 0); b.setAttribute('aria-pressed', sel === k); b.lastChild.textContent = `${k + 1} ${KINDS[k]}${k ? ' ×' + n : ''}`;
    });
    $('swap').textContent = KINDS[sel] + (sel ? ' ×' + stock(sel) : ''); $('swap').disabled = !(stock(1) > 0 || stock(2) > 0);
  }
  const dirNow = () => shown === 'play' ? stick || held[held.length - 1] || 0 : 0;
  addEventListener('keydown', e => {
    if (shown !== 'play' || e.ctrlKey || e.metaKey || e.altKey) return;
    const d = KEYS[e.code];
    const onButton = e.target.closest && e.target.closest('button');
    if (d) { e.preventDefault(); held = held.filter(x => x !== d); held.push(d); sendInput(); }
    else if (e.code === 'KeyQ') { e.preventDefault(); if (!e.repeat) cycle(); }
    else if (/^(Digit|Numpad)[123]$/.test(e.code)) { e.preventDefault(); choose(+e.code.slice(-1) - 1); }
    else if (e.code === 'KeyE' || e.code === 'Enter') { if (e.code === 'Enter' && onButton) return; e.preventDefault(); if (!e.repeat) { uses++; sendInput(); } }
    else if (e.code === 'Space') { if (onButton && !$('panel').hidden) return; e.preventDefault(); if (!e.repeat) { puts++; sendInput(); } }
    else if (e.code === 'KeyM' && !e.repeat) toggleSound();
  });
  addEventListener('keyup', e => {
    const d = KEYS[e.code]; if (d) { held = held.filter(x => x !== d); sendInput(); }
    if (e.code === 'Space' && shown === 'play' && $('panel').hidden) e.preventDefault();
  });
  const drop = () => { held = []; stick = 0; }; addEventListener('blur', drop); document.addEventListener('visibilitychange', drop);
  const pad = $('pad');
  function steer(e) {
    const r = pad.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
    const d = Math.hypot(x, y) < r.width * .1 ? 0 : Math.abs(x) > Math.abs(y) ? (x > 0 ? 2 : 4) : (y > 0 ? 3 : 1);
    if (d !== stick) { stick = d; pad.dataset.d = d; sendInput(); }
  }
  pad.onpointerdown = e => { e.preventDefault(); pad.setPointerCapture(e.pointerId); steer(e); };
  pad.onpointermove = e => { if (pad.hasPointerCapture(e.pointerId)) steer(e); };
  pad.onpointerup = pad.onpointercancel = () => { stick = 0; pad.dataset.d = 0; sendInput(); };
  $('fire').onpointerdown = e => { e.preventDefault(); puts++; sendInput(); };
  $('tool').onpointerdown = e => { e.preventDefault(); uses++; sendInput(); };
  $('swap').onpointerdown = e => { e.preventDefault(); cycle(); };
  for (const el of [pad, $('fire'), $('tool'), $('swap')]) el.oncontextmenu = e => e.preventDefault();

  function toggleSound() { Sound.start(); Sound.mute(Sound.on); keep.set('localStorage', 'still', Sound.on ? '' : '1'); soundLabel(); }
  function soundLabel() { document.querySelectorAll('.sound').forEach(b => { b.textContent = Sound.on ? 'Ton aus' : 'Ton an'; }); }
  if (keep.get('localStorage', 'still')) Sound.mute(true);
  soundLabel(); document.querySelectorAll('.sound').forEach(b => { b.onclick = toggleSound; });

  $('go-host').onclick = () => openRoom(true);
  $('go-solo').onclick = () => openRoom(false);
  const codeBox = $('code'); codeBox.value = (keep.get('sessionStorage', 'code') || '').toUpperCase();
  $('join').onsubmit = e => {
    e.preventDefault(); const c = Net.read(codeBox.value);
    if (c) joinRoom(c); else { note('Der Code hat sechs Zeichen, ohne I, L, O, 0 und 1. Schau noch einmal nach.'); codeBox.focus(); }
  };
  document.querySelectorAll('.leave').forEach(b => {
    let t; const label = b.textContent;
    b.onclick = () => {
      if (role === 'host' && online && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Raum für alle schließen?'; t = setTimeout(() => { delete b.dataset.sure; b.textContent = label; }, 3000); return; }
      clearTimeout(t); delete b.dataset.sure; b.textContent = label; quit();
    };
  });
  $('copy').onclick = async () => {
    try { await navigator.clipboard.writeText($('room').textContent); note('Code kopiert.'); }
    catch (e) { note('Kopieren klappt hier nicht. Bitte den Code abschreiben.'); }
  };
  $('start').onclick = () => { Sound.start(); if (!G.start()) note('Es braucht mindestens zwei: Warte auf Freunde oder stell Computergegner ein.'); };
  $('again').onclick = () => { if (G) G.toLobby(); };
  for (const [id, key] of [['opt-m', 'm'], ['opt-b', 'b'], ['opt-w', 'w']]) $(id).onchange = e => { if (G) G.opts[key] = +e.target.value; };

  /* ---------- Lobby ---------- */
  let sig = '';
  function drawLobby() {
    const host = role === 'host', s = snap;
    const now = JSON.stringify([role, online, s && s.s, s && s.o, s && s.ph]); if (now === sig) return; sig = now;
    $('invite').hidden = !online; $('start').hidden = !host;
    for (const [id, k] of [['opt-m', 'm'], ['opt-b', 'b'], ['opt-w', 'w']]) { $(id).disabled = !host; if (s) $(id).value = s.o[k]; }
    const box = $('seats'); box.replaceChildren();
    const list = s ? s.s : [], bots = s ? Math.min(s.o.b, MAX_SEATS - list.length) : 0;
    for (let i = 0; i < MAX_SEATS; i++) {
      const li = document.createElement('li'), t = document.createElement('strong'), u = document.createElement('small'), p = list[i];
      if (p) {
        const cv = document.createElement('canvas'); cv.width = 112; cv.height = 120; Art.portrait(cv, p[2], { t: .2, cheer: true }); li.append(cv); li.style.setProperty('--c', Art.CHARS[p[2]].c);
        t.textContent = clean(p[1]); u.textContent = p[0] === pid ? 'Du' : i === 0 ? 'Gastgeber' : 'Dabei';
      } else { li.className = 'empty'; t.textContent = i < list.length + bots ? 'Automat' : 'Frei'; u.textContent = i < list.length + bots ? 'Computergegner' : online ? 'Wartet auf Freunde' : ''; }
      li.append(t, u); box.append(li);
    }
    for (const b of $('fruits2').children) {
      const o = list.find(p => p[2] === +b.dataset.c); b.disabled = !!o && o[0] !== pid; b.setAttribute('aria-pressed', !!o && o[0] === pid);
    }
    if (role === 'guest' && s) {
      const me = list.some(p => p[0] === pid);
      $('state').textContent = me ? 'Du bist drin. Der Gastgeber startet das Spiel.' : 'Der Raum ist voll. Du kannst zuschauen.';
    }
  }

  /* ---------- Neuer Schnappschuss ---------- */
  let view = null, outT = [], bits = [], shake = 0;
  function take(s) {
    prev = snap; snap = s;
    if (s.ph === PH.LOBBY) { show('lobby'); drawLobby(); Sound.music(-1); view = null; $('panel').hidden = true; return; }
    if (shown !== 'play') { show('play'); hudSig = ''; }
    const fresh = !prev || prev.rd !== s.rd || prev.ph === PH.LOBBY || !view;
    if (fresh) { view = { p: s.p.map(p => ({ x: p[0] / 100, y: p[1] / 100 })), c: [] }; outT = []; bits = []; sel = 0; Sound.music(s.m); }
    s.L = { m: s.m, g: s.g, z: s.z, cans: s.c.map(c => ({ x: c[0], y: c[1] })) };
    s.F = Array.from(s.f, c => parseInt(c, 36) || 0);
    if (!fresh && prev.F) {
      let burst = false, pick = false;
      for (let i = 0; i < s.F.length; i++) {
        if (s.F[i] > prev.F[i]) { burst = true; spray(i, s.g[i] === 'x' && prev.g[i] === 'c'); }
        if (ITEMS.includes(prev.g[i]) && s.g[i] === '.' && !s.F[i]) pick = true;
      }
      if (burst) { Sound.fx('burst'); shake = calm ? 0 : .1; }
      if (pick) Sound.fx('pick');
      if (s.c.length > prev.c.length) Sound.fx('put');
      s.p.forEach((p, i) => {
        const o = prev.p[i]; if (!o) return;
        if (o[3] && !p[3]) { Sound.fx('out'); outT[i] = performance.now(); }
        if (o[12] && !p[12] && p[3]) { Sound.fx(o[12] === 1 ? 'slurp' : 'stack'); if (o[12] === 1) spray(at(Math.round(p[0] / 100), Math.round(p[1] / 100)), false); }
        if (Math.hypot(p[0] - o[0], p[1] - o[1]) > 250) Sound.fx('pipe');
      });
      if (prev.l > 0 && s.l <= 0) Sound.fx('warn');
      if (prev.ph !== s.ph && s.ph === PH.ROUND && s.w >= 0) Sound.fx('win');
    }
    if (s.ph === PH.READY && (fresh || Math.floor(s.pt / 30) !== Math.floor(prev.pt / 30))) Sound.fx('count');
    if (prev && prev.ph === PH.READY && s.ph === PH.PLAY) Sound.fx('go');
    hud(s);
  }
  function spray(i, crate) {
    if (V) { if (!calm) V.spray(i % W, Math.floor(i / W), crate); return; }
    if (calm || bits.length > 260) return;
    const x = i % W, y = Math.floor(i / W);
    for (let k = 0; k < (crate ? 7 : 2); k++) bits.push({ x, y, a: Math.random() * 7, v: 1 + Math.random() * 3, z: 0, vz: 2 + Math.random() * 3, t: 0, c: crate ? [Art.THEMES[snap.m].box, '#fff', '#ffe066'][k % 3] : '#fff', r: crate ? .08 : .05 });
  }

  let hudSig = '';
  function hud(s) {
    const t = Math.max(0, Math.ceil(s.l / TPS));
    $('time').textContent = s.l <= 0 ? 'Überdruck!' : Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); $('time').classList.toggle('hot', s.l <= 0);
    const now = JSON.stringify([s.s, s.o.w, s.ph, s.w, s.rd, s.p.map(p => [p[3], p[5], p[6] > 0, p[8], p[9], p[10], p[11], p[12], p[13]])]);
    if (now === hudSig) return; hudSig = now;
    const box = $('hud'); box.replaceChildren();
    s.s.forEach((q, i) => {
      const p = s.p[i], li = document.createElement('li'), cv = document.createElement('canvas'), tx = document.createElement('div'), nm = document.createElement('strong'), w = document.createElement('div');
      cv.width = 84; cv.height = 90; Art.portrait(cv, q[2], { t: .2, sad: p && !p[3], cheer: s.ph >= PH.ROUND && s.w === i });
      li.style.setProperty('--c', Art.CHARS[q[2]].c); if (p && !p[3]) li.classList.add('out'); if (q[0] === pid) li.classList.add('me');
      nm.textContent = clean(q[1]) + (q[3] === 2 ? ' (weg)' : ''); w.className = 'caps'; w.setAttribute('aria-label', q[4] + ' von ' + s.o.w + ' Siegen');
      for (let k = 0; k < Math.min(9, s.o.w); k++) { const c = document.createElement('i'); if (k < q[4]) c.className = 'on'; w.append(c); }
      tx.append(nm, w); li.append(cv, tx); box.append(li);
    });
    const me = s.s.findIndex(q => q[0] === pid), m = s.p[me];
    if (sel && !(stock(sel) > 0)) sel = 0; // Vorrat aufgebraucht
    drawCans(); $('cans').hidden = !m;
    const tool = m && m[3] ? ['', 'Strohhalm', 'Kiste'][m[12]] || '' : '';
    $('tool').textContent = tool || 'Leer'; $('tool').disabled = !tool;
    $('mine').textContent = m ? `Dosen ${m[8]}   Druck ${m[9]}   Tempo ${m[10] + 1}${m[5] ? '   Schirm' : ''}${tool ? '   ' + tool + (matchMedia('(pointer: coarse)').matches ? '' : ' (Taste E)') : ''}${m[6] > 0 ? '   Eingefroren!' : ''}` : 'Du schaust zu und bist beim nächsten Spiel dabei, wenn ein Platz frei ist.';
    const end = s.ph === PH.ROUND || s.ph === PH.MATCH; $('panel').hidden = !end;
    if (end) {
      const best = s.ph === PH.MATCH ? s.s.findIndex(q => q[4] >= s.o.w) : s.w, q = s.s[best];
      $('p-title').textContent = !q ? 'Unentschieden' : s.ph === PH.MATCH ? (best === me ? 'Du hast gewonnen!' : clean(q[1]) + ' gewinnt!') : (best === me ? 'Runde für dich!' : 'Runde für ' + clean(q[1]));
      $('p-text').textContent = s.ph === PH.MATCH ? (role === 'host' ? 'Noch ein Spiel?' : 'Der Gastgeber kann ein neues Spiel starten.') : 'Gleich geht es weiter.';
      $('p-cv').hidden = !q; if (q) Art.portrait($('p-cv'), q[2], { t: .2, cheer: true });
      $('again').hidden = !(s.ph === PH.MATCH && role === 'host');
      if (!$('again').hidden) $('again').focus();
    }
  }

  /* ---------- Darstellung ---------- */
  const cv = $('arena'); let g = cv.getContext('2d'); let T = 40, back = null, backM = -1; const cache = new Map();
  const FR = .5;
  let sharp = 3, slow = 0; // Schärfe: wird auf langsamen Geräten von selbst verringert
  function resize() {
    if (V) return fit3d();
    const b = $('stage').getBoundingClientRect(), d = Math.min(sharp, devicePixelRatio || 1);
    const t = Math.floor(Math.min(b.width / (W + 2 * FR), b.height / (H + 2 * FR + .15)) * d); if (t < 4) return;
    if (t === T && back) { if (Math.abs($('hall').clientWidth * Math.min(1.5, devicePixelRatio || 1) - $('hall').width) > 2) back = null; return; }
    T = t; cv.width = Math.round((W + 2 * FR) * T); cv.height = Math.round((H + 2 * FR + .15) * T); cv.style.width = cv.width / d + 'px'; cv.style.height = cv.height / d + 'px'; back = null; cache.clear();
  }
  new ResizeObserver(() => { if (shown === 'play') resize(); }).observe($('stage'));
  function sprite(kind, x, y, m) {
    const key = kind + m + ':' + (kind === 'c' ? (x * 5 + y * 3) % 4 : (x * 3 + y) % 2 + '-' + (x * 7 + y * 5) % 5);
    let s = cache.get(key);
    if (!s) { s = document.createElement('canvas'); s.width = s.height = Math.ceil(T * 1.4); const h = s.getContext('2d'); h.translate(T * .2 - x * T, T * .2 - y * T); (kind === 'c' ? Art.crate : Art.kettle)(h, x, y, T, m); cache.set(key, s); }
    g.drawImage(s, Math.round((x - .2) * T), Math.round((y - .2) * T));
  }
  function backdrop(m) {
    back = document.createElement('canvas'); back.width = cv.width; back.height = cv.height; backM = m;
    const h = back.getContext('2d'), w = cv.width, e = cv.height, box = $('play').getBoundingClientRect();
    Art.hall($('hall'), m, box.width, box.height, Math.min(1.5, devicePixelRatio || 1));
    Art.frame(h, m, w, e, T);
    h.save(); h.translate(FR * T, FR * T); Art.floor(h, m, T); h.restore();
  }
  let ft = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - ft) / 1000); ft = now;
    if (shown === 'home') {
      Art.poster($('poster'), calm ? 1 : now / 1000, !!V);
      if (V) { const b = $('poster').parentNode; V.mount(b); V.poster(now / 1000, b.clientWidth, b.clientHeight, calm); }
      return;
    }
    if (shown !== 'play' || !snap || !view || !snap.F) return;
    draw(now / 1000, dt);
    if (V) return;
    slow = Math.max(0, slow + (dt > 1 / 38 ? 1 : -.5));
    if (slow > 50 && sharp > 1) { slow = 0; sharp = Math.max(1, Math.min(sharp, devicePixelRatio || 1) - .5); resize(); }
  }
  function draw(t, dt) {
    const s = snap, M = MAPS[s.m], me = s.s.findIndex(q => q[0] === pid);
    s.p.forEach((p, i) => {
      const v = view.p[i] || (view.p[i] = { x: p[0] / 100, y: p[1] / 100 }), x = p[0] / 100, y = p[1] / 100;
      if (Math.abs(v.x - x) + Math.abs(v.y - y) > 1.6) { v.x = x; v.y = y; v.glide = 0; }
      v.dir = p[2]; v.mv = p[4];
      let k = 16;
      if (role === 'guest' && i === me && p[3] && s.ph === PH.PLAY) { // eigene Figur sofort bewegen, dann sanft angleichen
        const d = dirNow(); v.speed = p[10]; v.slow = p[6]; walk(s.L, v, d, dt); k = d ? 2.2 : 9;
        if (!d) { v.dir = p[2]; v.mv = 0; }
      }
      const q = 1 - Math.exp(-k * dt); v.x += (x - v.x) * q; v.y += (y - v.y) * q;
    });
    const old = view.c; view.c = s.c.map(c => {
      const i = old.findIndex(o => o && o.o === c[3] && Math.abs(o.x - c[0]) + Math.abs(o.y - c[1]) < 1.3), o = i < 0 ? { x: c[0], y: c[1], o: c[3] } : old[i]; if (i >= 0) old[i] = null;
      const q = 1 - Math.exp(-10 * dt); o.x += (c[0] - o.x) * q; o.y += (c[1] - o.y) * q; o.f = c[2]; o.k = c[4]; return o;
    });
    if (V) { V.mount($('play'), $('play').firstChild); V.frame(s, view, t, dt, me, outT, calm); if (V) overlay(s, me); return; }
    if (!back || backM !== s.m) backdrop(s.m);
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(back, 0, 0);
    shake = Math.max(0, shake - dt * .5);
    g.translate(FR * T + Math.sin(t * 90) * shake * T * .5, FR * T + Math.cos(t * 77) * shake * T * .5);
    Art.belts(g, s.m, T, calm ? 0 : t);
    Art.mud(g, s.z, T, calm ? 0 : t);
    const crates = y => { for (let x = 0; x < W; x++) { const i = at(x, y); if (M.s[i] === '#') sprite('k', x, y, s.m); else if (s.g[i] === 'c') sprite('c', x, y, s.m); } };
    for (let i = 0; i < s.g.length; i++) if (ITEMS.includes(s.g[i])) Art.item(g, (i % W + .5) * T, (Math.floor(i / W) + .45) * T, T, s.g[i], t);
    for (let y = 0; y < H; y++) {
      crates(y);
      for (const c of view.c) if (Math.round(c.y) === y) Art.can(g, (c.x + .5) * T, (c.y + .5) * T, T, c.o < 0 || !s.s[c.o] ? '#4a4458' : Art.CHARS[s.s[c.o][2]].d, c.f / Sim.FUSE, t, c.k);
      s.p.forEach((p, i) => {
        const v = view.p[i]; if (!p[3] || Math.round(v.y) !== y) return;
        if (p[7] > 0 && Math.floor(t * 12) % 2) return;
        Art.hero(g, (v.x + .5) * T, (v.y + .86) * T, T * .98, s.s[i][2], { t, dir: v.dir, mv: v.mv, shield: p[5], slow: p[6] > 0, cheer: s.ph >= PH.ROUND && s.w === i });
      });
    }
    Art.foam(g, s.F, T, t);
    s.p.forEach((p, i) => { // Ausgeschiedene steigen in einer Seifenblase auf
      if (p[3] || !outT[i]) return; const k = (performance.now() - outT[i]) / 1400; if (k > 1) return;
      const v = view.p[i], x = (v.x + .5 + Math.sin(k * 9) * .12) * T, y = (v.y + .86 - k * 2.4) * T;
      g.globalAlpha = Math.min(1, (1 - k) * 3); Art.hero(g, x, y, T * .85, s.s[i][2], { t, sad: true });
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.fillStyle = 'rgba(190,235,255,.28)'; g.lineWidth = T * .04; g.beginPath(); g.arc(x, y - T * .4, T * .62, 0, 7); g.fill(); g.stroke(); g.globalAlpha = 1;
    });
    if (!calm) Art.steam(g, s.m, T, t);
    bits = bits.filter(b => (b.t += dt) < .8);
    for (const b of bits) { b.vz -= 9 * dt; b.z = Math.max(0, b.z + b.vz * dt); g.globalAlpha = 1 - b.t / .8; g.fillStyle = b.c; g.beginPath(); g.arc((b.x + .5 + Math.cos(b.a) * b.v * b.t * .5) * T, (b.y + .5 + Math.sin(b.a) * b.v * b.t * .5 - b.z) * T, b.r * T, 0, 7); g.fill(); } g.globalAlpha = 1;
    // Namen und Markierung der eigenen Figur
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    s.p.forEach((p, i) => {
      if (!p[3] || (s.ph !== PH.READY && i !== me)) return; const v = view.p[i], x = (v.x + .5) * T, y = (v.y + (s.ph === PH.READY ? -.32 : -.16) - (p[5] ? .25 : 0)) * T;
      if (s.ph === PH.READY) label(i === me ? 'Du' : clean(s.s[i][1]), Math.max(T * 1.2, Math.min((W - 1.2) * T, x)), Math.max(T * -.1, y), T * .4);
      else { g.fillStyle = '#fff'; g.strokeStyle = Art.INK; g.lineWidth = T * .07; g.beginPath(); g.moveTo(x - T * .13, y - T * .12); g.lineTo(x + T * .13, y - T * .12); g.lineTo(x, y + T * .05); g.closePath(); g.stroke(); g.fill(); }
    });
    banner(s, W * T / 2, H * T / 2, T);
  }
  /* Große Einblendungen, für beide Ansichten; U ist die Größe eines Feldes */
  function banner(s, x, y, U) {
    const M = MAPS[s.m], h = (W / 2 + .2) * U;
    if (s.ph === PH.READY) {
      for (const [c, k] of [[Art.INK, 0], [Art.THEMES[s.m].edge, .15]]) { g.fillStyle = c; g.beginPath(); g.moveTo(x - h, y - U * (2.05 - k)); g.lineTo(x + h, y - U * (2.3 - k)); g.lineTo(x + h, y + U * (2.15 - k)); g.lineTo(x - h, y + U * (2.35 - k)); g.fill(); }
      label(M.name, x, y - U * 1.35, U * .95); label(String(Math.max(1, 3 - Math.floor(s.pt / 30))), x, y + U * .15, U * 2, '#ffd23c'); label(M.hint, x, y + U * 1.6, U * .46);
    } else if (s.ph === PH.PLAY && s.pt < 24 && s.l > 0) label('Los!', x, y, U * 2.2, '#ffd23c');
    if (s.ph === PH.PLAY && s.l <= 0 && s.l > -75) label('Überdruck! Es regnet Dosen.', x, y, U * .95, '#ffd23c');
  }

  /* ---------- 3D-Ansicht ---------- */
  let V = null, box = null; const over = $('over'), og = over.getContext('2d');
  const flatWish = () => keep.get('localStorage', 'flach') === '1';
  function fit3d() {
    const p = $('play').getBoundingClientRect(), b = $('stage').getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!p.width || b.height < 10) return;
    V.layout(p, b); box = { x: b.left - p.left + b.width / 2, y: b.top - p.top + b.height / 2, U: Math.min(b.width / 16, b.height / 11.5) };
    over.width = Math.round(p.width * d); over.height = Math.round(p.height * d);
  }
  function overlay(s, me) {
    if (!box) fit3d(); if (!box) return;
    const d = over.width / V.playRect.width, was = g; og.setTransform(1, 0, 0, 1, 0, 0); og.clearRect(0, 0, over.width, over.height); og.setTransform(d, 0, 0, d, 0, 0); g = og; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    banner(s, box.x, box.y, box.U);
    if (s.ph === PH.READY) s.p.forEach((p, i) => { const [x, y] = V.screen(view.p[i].x, 1.75, view.p[i].y); label(i === me ? 'Du' : clean(s.s[i][1]), Math.max(box.U * 1.4, Math.min(V.playRect.width - box.U * 1.4, x)), y, Math.max(13, box.U * .4)); });
    g = was;
  }
  let flatPortrait = Art.portrait;
  function use3d(on) {
    if (on && !V && self.View3D) {
      try { V = new View3D(); V.el.addEventListener('webglcontextlost', () => use3d(false)); V.onslow = () => { $('opt-g').value = '1'; use3d(false); note('Dein Gerät ist für 3D zu langsam, deshalb siehst du jetzt die flache Ansicht.'); }; } catch (e) { V = null; }
    } else if (!on && V) { V.el.remove(); V.r.dispose(); V = null; }
    self.brauseView = V; Art.portrait = V ? (c, ch, o) => V.portrait(c, ch, o) : flatPortrait;
    document.body.classList.toggle('three', !!V); back = null; sig = hudSig = '';
    for (const f of ['fruits', 'fruits2']) for (const b of $(f).children) Art.portrait(b.firstChild, +b.dataset.c, { t: .2 });
    if (snap && shown === 'lobby') drawLobby(); if (snap && shown === 'play') hud(snap); if (shown === 'play') resize();
  }
  $('opt-g').value = flatWish() ? '1' : '0';
  $('opt-g').onchange = e => { keep.set('localStorage', 'flach', e.target.value); use3d(e.target.value === '0'); if (e.target.value === '0' && !V) note('Dieses Gerät unterstützt die 3D-Ansicht nicht.'); };
  if (self.View3D) { if (!flatWish()) use3d(true); } else addEventListener('view3d', () => { if (!flatWish()) use3d(true); }, { once: true });
  function label(s, x, y, size, c) { g.font = `900 ${size}px Grandstander, sans-serif`; g.lineWidth = size * .22; g.strokeStyle = Art.INK; g.strokeText(s, x, y); g.fillStyle = c || '#fff'; g.fillText(s, x, y); }

  // Vorschau ohne Netzwerkzugriff: nur die Übungsrunde anbieten
  if (document.documentElement.dataset.preview !== undefined) { $('go-host').disabled = $('go-join').disabled = codeBox.disabled = true; $('go-host').textContent = 'Online erst auf deiner Internetadresse'; }
  show('home');
  // Gastgeber hat neu geladen: denselben Raum wieder öffnen
  const old = Net.read(keep.get('sessionStorage', 'host') || ''); if (old) openRoom(true, old);
  requestAnimationFrame(frame);
})();
