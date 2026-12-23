/* Brausealarm: Spielregeln. Kein DOM, damit alles ohne Browser testbar ist.
   Der Browser des Gastgebers rechnet, alle anderen zeigen nur Schnappschüsse. */
(function (root) {
  'use strict';
  const W = 15, H = 11, TPS = 30, MAX_SEATS = 4;
  const DX = [0, 0, 1, 0, -1], DY = [0, -1, 0, 1, 0]; // 0 steht, 1 hoch, 2 rechts, 3 runter, 4 links
  const FUSE = 72, SPRAY = 14, OVERTIME = 120 * TPS;
  /* Extras: D Dosen, P Druck, Z Zucker, S Schirm, E Eis,
     B Sprudelbombe, L Klebelimo (Vorrat, wählbar), H Strohhalm, K Kistenstapler (zweite Taste) */
  const ITEMS = 'DPZSEBLHK', MUD = 180, STOCK = 5;
  const LOOT = [['D', .11], ['P', .11], ['Z', .07], ['S', .035], ['E', .025], ['B', .045], ['L', .035], ['H', .04], ['K', .035]];
  const PH = { LOBBY: 0, READY: 1, PLAY: 2, ROUND: 3, MATCH: 4 };

  /* Zeichen: # Kessel, . Boden (evtl. Kiste), Leerzeichen freier Boden,
     <>^v Fließband, ~ Eis, A/B Rohrpost (paarweise), 1-4 Startplätze */
  const MAPS = [
    { name: 'Abfüllhalle', hint: 'Fließbänder schieben dich und die Dosen weiter.', rows: [
      '1 ...#...#... 2',
      ' #.#.......#.# ',
      '..>>>>>>>>>>v..',
      '.#^.#.....#.v#.',
      '..^...#.#...v..',
      '#.^.#.....#.v.#',
      '..^...#.#...v..',
      '.#^.#.....#.v#.',
      '..^<<<<<<<<<<..',
      ' #.#.......#.# ',
      '3 ...#...#... 4'] },
    { name: 'Eiskeller', hint: 'Auf dem Eis rutschst du bis zum nächsten Hindernis.', rows: [
      '1 ..#.....#.. 2',
      ' ..#.......#.. ',
      '.#..~~~~~~~..#.',
      '...~~#~~~#~~...',
      '#.~~~~~#~~~~~.#',
      '..~~#~~~~~#~~..',
      '#.~~~~~#~~~~~.#',
      '...~~#~~~#~~...',
      '.#..~~~~~~~..#.',
      ' ..#.......#.. ',
      '3 ..#.....#.. 4'] },
    { name: 'Rohrpost', hint: 'Gleiche Rohre gehören zusammen. Rein und drüben wieder raus.', rows: [
      '1 ....#.#.... 2',
      ' #..#.....#..# ',
      '..A...#.#...B..',
      '.#..#.....#..#.',
      '....#.#.#.#....',
      '#.#.........#.#',
      '....#.#.#.#....',
      '.#..#.....#..#.',
      '..B...#.#...A..',
      ' #..#.....#..# ',
      '3 ....#.#.... 4'] }
  ];
  MAPS.forEach(m => { m.s = m.rows.join(''); });

  const at = (x, y) => y * W + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const BELT = { '^': 1, '>': 2, 'v': 3, '<': 4 };

  /* Feste Hindernisse, wie sie Spieler und Schaum sehen */
  function solid(st, x, y) {
    if (!inside(x, y)) return true;
    const i = at(x, y);
    if (MAPS[st.m].s[i] === '#' || st.g[i] === 'c') return true;
    return st.cans.some(c => c.x === x && c.y === y);
  }

  /* Bewegung: Figuren laufen immer auf einer Gasse und gleiten an Ecken vorbei.
     Wird auch auf den Geräten der Mitspieler benutzt, damit sich nichts zäh anfühlt. */
  function move(st, p, dir, dist) {
    if (!dir || dist <= 0) return false;
    const hor = dir === 2 || dir === 4, s = (dir === 2 || dir === 3) ? 1 : -1;
    const cx = Math.round(p.x), cy = Math.round(p.y);
    const free = (x, y) => !solid(st, x, y);
    const a = hor ? 'x' : 'y', b = hor ? 'y' : 'x', ca = hor ? cx : cy, cb = hor ? cy : cx;
    const ahead = hor ? free(cx + s, cy) : free(cx, cy + s);
    const off = p[b] - cb;
    const ox = p.x, oy = p.y;
    if (ahead) {
      const al = Math.min(Math.abs(off), dist);
      p[b] = Math.abs(off) - al < 1e-6 ? cb : p[b] - Math.sign(off) * al;
      p[a] += s * (dist - al);
    } else {
      const rest = (ca - p[a]) * s;
      if (rest > 1e-6) {
        if (Math.abs(off) < 1e-6) p[a] += s * Math.min(rest, dist);
        else p[b] -= Math.sign(off) * Math.min(Math.abs(off), dist);
      } else if (Math.abs(off) > 0.12) {
        const q = Math.sign(off);
        const side = hor ? free(cx, cy + q) && free(cx + s, cy + q) : free(cx + q, cy) && free(cx + q, cy + s);
        if (side) p[b] += q * dist;
      }
    }
    return Math.abs(p.x - ox) + Math.abs(p.y - oy) > 1e-6;
  }

  const speedOf = p => (3.5 + 0.45 * p.speed) * (p.slow > 0 ? 0.55 : 1);

  /* Ein Zeitschritt Bewegung für eine Figur, inklusive Eis und Fließband */
  function walk(st, p, dir, dt) {
    const cell = at(Math.round(p.x), Math.round(p.y)), tile = MAPS[st.m].s[cell];
    let go = dir;
    if (tile === '~') {
      if (dir) p.glide = dir; else if (!p.grip) go = p.glide || 0; // Automaten tragen Profilsohlen
    }
    let moved = false;
    if (go) {
      moved = move(st, p, go, speedOf(p) * (tile === '~' ? 1.15 : 1) * (+st.z[cell] ? 0.5 : 1) * dt);
      p.dir = go;
    }
    if (tile !== '~' || !moved) p.glide = tile === '~' ? p.glide && moved ? p.glide : 0 : 0;
    const belt = BELT[tile];
    if (belt && (!dir || dir % 2 === belt % 2)) move(st, p, belt, 1.6 * dt);
    p.mv = !!dir && moved;
  }

  class Game {
    constructor(rnd) {
      this.rnd = rnd || Math.random;
      this.seats = [];
      this.opts = { m: -1, b: 0, w: 3 }; // Arena (-1 = reihum), Computergegner, Siege
      this.ph = PH.LOBBY; this.pt = 0; this.t = 0; this.round = 0; this.win = -1;
      this.blank(0);
    }
    blank(m) {
      this.m = m; this.g = Array(W * H).fill('.'); this.f = Array(W * H).fill(0); this.z = Array(W * H).fill(0); this.hollow = {};
      this.pend = {}; this.cans = []; this.P = []; this.left = OVERTIME; this.drops = [];
    }

    /* ---- Plätze ---- */
    freeChar(want) {
      const used = this.seats.map(s => s.ch);
      if (want >= 0 && want < 4 && !used.includes(want)) return want;
      return [0, 1, 2, 3].find(c => !used.includes(c)) ?? 0;
    }
    /* Liefert den Platz oder -1, wenn die Person gerade nur zuschauen kann */
    join(k, name, ch) {
      let i = this.seats.findIndex(s => s.k === k);
      if (i >= 0) { this.seats[i].gone = false; return i; }
      if (this.ph !== PH.LOBBY || this.seats.length >= MAX_SEATS) return -1;
      this.seats.push({ k, n: name, ch: this.freeChar(ch), bot: false, gone: false, w: 0 });
      return this.seats.length - 1;
    }
    leave(k) {
      const i = this.seats.findIndex(s => s.k === k);
      if (i < 0) return;
      if (this.ph === PH.LOBBY) this.seats.splice(i, 1); else this.seats[i].gone = true;
    }
    pickChar(k, ch) {
      const s = this.seats.find(s => s.k === k);
      if (s && this.ph === PH.LOBBY && !this.seats.some(o => o !== s && o.ch === ch)) s.ch = ch;
    }
    /* sel: gewünschte Dosenart, 0 normal, 1 Sprudelbombe, 2 Klebelimo */
    input(k, dir, count, use, sel) {
      const i = this.seats.findIndex(s => s.k === k), p = this.P[i];
      if (i < 0) return;
      const s = this.seats[i];
      if (p) { p.sel = sel === 1 || sel === 2 ? sel : 0; p.in = dir >= 0 && dir <= 4 ? dir | 0 : 0; if (s.cnt !== undefined && count !== s.cnt) p.put = 5; if (s.use !== undefined && use !== s.use) p.use = 8; }
      s.cnt = count; s.use = use;
    }

    start() {
      if (this.ph !== PH.LOBBY) return false;
      const room = MAX_SEATS - this.seats.length;
      const names = ['Automat Alma', 'Automat Bodo', 'Automat Cleo'];
      for (let i = 0; i < Math.min(room, this.opts.b); i++)
        this.seats.push({ k: 'bot' + i, n: names[i], ch: this.freeChar(-1), bot: true, gone: false, w: 0 });
      if (this.seats.length < 2) { this.seats = this.seats.filter(s => !s.bot); return false; }
      this.seats.forEach(s => { s.w = 0; });
      this.round = 0; this.newRound(); return true;
    }
    toLobby() {
      this.seats = this.seats.filter(s => !s.bot && !s.gone);
      this.ph = PH.LOBBY; this.pt = 0; this.win = -1; this.blank(this.opts.m < 0 ? 0 : this.opts.m);
    }
    newRound() {
      this.blank(this.opts.m < 0 ? this.round % MAPS.length : this.opts.m);
      const s = MAPS[this.m].s;
      for (let i = 0; i < s.length; i++) if (s[i] === '.' && this.rnd() < 0.74) this.g[i] = 'c';
      // Zu zweit starten die Spieler schräg gegenüber
      const order = this.seats.length === 2 ? ['1', '4'] : ['1', '4', '2', '3'];
      if (this.round % 2) order.reverse();
      this.P = this.seats.map((seat, i) => {
        const j = s.indexOf(order[i]);
        return { x: j % W, y: Math.floor(j / W), dir: 3, alive: true, mv: false, sh: 0, slow: 0, inv: 0,
          cans: 1, range: 2, speed: 0, stock: [0, 0, 0], sel: 0, tool: 0, in: 0, put: 0, use: 0, glide: 0, tp: false, think: i, plan: null };
      });
      this.round++; this.win = -1; this.ph = PH.READY; this.pt = 0;
    }

    /* ---- Ablauf ---- */
    tick() {
      this.t++; this.pt++;
      if (this.ph === PH.READY && this.pt >= 90) { this.ph = PH.PLAY; this.pt = 0; }
      else if (this.ph === PH.PLAY) {
        // Sind nur noch Automaten übrig, läuft die Runde schneller zu Ende
        const human = this.P.some((p, i) => p.alive && !this.auto(i));
        for (let n = human ? 1 : 3; n > 0 && this.ph === PH.PLAY; n--) this.step();
      } else if (this.ph === PH.ROUND) {
        if (this.pt < 40) this.physics();
        if (this.pt >= 120) {
          if (this.seats.some(s => s.w >= this.opts.w)) { this.ph = PH.MATCH; this.pt = 0; }
          else this.newRound();
        }
      }
    }
    auto(i) { return this.seats[i].bot || this.seats[i].gone; }

    step() {
      this.left--;
      if (this.left <= 0) this.overtime();
      this.P.forEach((p, i) => { p.grip = this.auto(i); if (p.alive && p.grip) bot(this, p, i); });
      this.physics();
      const alive = this.P.map((p, i) => p.alive ? i : -1).filter(i => i >= 0);
      if (alive.length <= 1) {
        // Kurz warten: Erwischt es auch die letzte Figur, ist es unentschieden
        this.endWait = (this.endWait || 0) + 1;
        if (this.endWait > 20 || !alive.length) {
          this.endWait = 0; this.win = alive.length ? alive[0] : -1;
          if (alive.length) this.seats[alive[0]].w++;
          this.ph = PH.ROUND; this.pt = 0;
        }
      } else this.endWait = 0;
    }

    /* Überdruck: Nach zwei Minuten fallen herrenlose Dosen, immer schneller */
    overtime() {
      const over = -this.left;
      const gap = Math.max(5, 30 - Math.floor(over / 60));
      if (over % gap === 0) {
        const free = [];
        for (let i = 0; i < W * H; i++) if (this.canPlace(i % W, Math.floor(i / W))) free.push(i);
        if (free.length) {
          const i = free[Math.floor(this.rnd() * free.length)];
          this.cans.push({ x: i % W, y: Math.floor(i / W), fuse: 50, r: 2 + Math.min(5, Math.floor(over / 300)), o: -1, hop: 0, k: 0 });
        }
      }
    }
    canPlace(x, y) {
      const t = MAPS[this.m].s[at(x, y)];
      return t !== 'A' && t !== 'B' && !solid(this, x, y);
    }

    physics() {
      const s = MAPS[this.m].s;
      for (let i = 0; i < this.z.length; i++) if (this.z[i] > 0) this.z[i]--;
      // Schaum versickert, danach liegen Extras frei
      for (let i = 0; i < this.f.length; i++) if (this.f[i] > 0 && --this.f[i] === 0) {
        if (this.g[i] === 'x') this.g[i] = this.pend[i] || '.';
        delete this.pend[i];
      }
      this.P.forEach((p, i) => {
        if (!p.alive) return;
        if (p.slow > 0) p.slow--; if (p.inv > 0) p.inv--;
        walk(this, p, this.ph === PH.PLAY ? p.in : 0, 1 / TPS);
        const x = Math.round(p.x), y = Math.round(p.y), c = at(x, y), tile = s[c];
        if (tile === 'A' || tile === 'B') {
          if (!p.tp && Math.abs(p.x - x) + Math.abs(p.y - y) < 0.2) {
            const j = s.indexOf(tile) === c ? s.lastIndexOf(tile) : s.indexOf(tile);
            p.x = j % W; p.y = Math.floor(j / W); p.tp = true;
          }
        } else p.tp = false;
        if (p.put > 0) {
          p.put--;
          if (this.ph === PH.PLAY && this.cans.filter(k => k.o === i).length < p.cans && this.canPlace(x, y)) {
            const kind = p.stock[p.sel] > 0 ? p.sel : 0; // leerer Vorrat: normale Dose
            this.cans.push({ x, y, fuse: FUSE, r: kind === 1 ? Math.max(3, p.range) : p.range, o: i, hop: 0, k: kind }); p.put = 0;
            if (kind) p.stock[kind]--;
          }
        }
        if (p.use > 0) { p.use--; if (this.ph === PH.PLAY && this.useTool(p, i)) { p.use = 0; p.tool = 0; } }
        this.collect(p, i, at(Math.round(p.x), Math.round(p.y)));
      });
      // Dosen auf dem Band wandern mit
      for (const c of this.cans) {
        const b = BELT[s[at(c.x, c.y)]];
        if (!b) { c.hop = 0; continue; }
        if (++c.hop < 16) continue;
        c.hop = 0;
        const x = c.x + DX[b], y = c.y + DY[b];
        if (!solid(this, x, y) && !this.P.some(p => p.alive && Math.abs(p.x - x) < 0.8 && Math.abs(p.y - y) < 0.8)) { c.x = x; c.y = y; }
      }
      const pop = [];
      for (const c of this.cans) if (--c.fuse <= 0 || this.f[at(c.x, c.y)] > 0) pop.push(c);
      for (let n = 0; n < pop.length; n++) this.burst(pop[n], pop);
      if (pop.length) this.cans = this.cans.filter(c => !pop.includes(c));
      for (const p of this.P) {
        if (!p.alive || p.inv > 0 || !this.f[at(Math.round(p.x), Math.round(p.y))]) continue;
        if (this.ph !== PH.PLAY) continue;
        if (p.sh) { p.sh = 0; p.inv = 45; } else p.alive = false;
      }
    }
    /* Dose, die der Strohhalm erreicht: auf dem eigenen Feld oder bis zu zwei Felder in Blickrichtung */
    strawTarget(p, i) {
      const x = Math.round(p.x), y = Math.round(p.y);
      for (let k = 0; k < 3; k++) {
        const a = x + DX[p.dir] * k, b = y + DY[p.dir] * k, c = this.cans.find(c => c.x === a && c.y === b);
        if (c) return c.o !== i ? c : null;
        if (k && solid(this, a, b)) return null;
      }
      return null;
    }
    /* Liefert false, wenn gerade nichts passiert ist: Dann bleibt das Hilfsmittel erhalten */
    useTool(p, i) {
      if (p.tool === 1) {
        const c = this.strawTarget(p, i); if (!c) return false;
        this.cans.splice(this.cans.indexOf(c), 1); return true;
      }
      if (p.tool === 2) {
        const x = Math.round(p.x) - DX[p.dir], y = Math.round(p.y) - DY[p.dir];
        if (!inside(x, y)) return false;
        const c = at(x, y);
        if (!this.canPlace(x, y) || this.g[c] !== '.' || this.f[c] > 0) return false;
        if (this.P.some(o => o.alive && Math.abs(o.x - x) < 0.8 && Math.abs(o.y - y) < 0.8)) return false;
        this.g[c] = 'c'; this.hollow[c] = true; return true;
      }
      return false;
    }
    burst(can, pop) {
      const through = can.k === 1, sticky = can.k === 2; // Sprudelbombe schießt durch Kisten
      const s = MAPS[this.m].s;
      const wet = (x, y) => {
        if (!inside(x, y)) return false;
        const i = at(x, y);
        if (s[i] === '#') return false;
        const g = this.g[i];
        if (sticky) this.z[i] = SPRAY + MUD;
        if (g === 'x') { this.f[i] = SPRAY; return through; }
        if (g === 'c') {
          this.g[i] = 'x'; this.f[i] = SPRAY;
          let r = this.rnd();
          const hit = this.hollow[i] ? null : LOOT.find(l => (r -= l[1]) < 0); // gestapelte Kisten sind leer
          this.pend[i] = hit ? hit[0] : '.'; delete this.hollow[i];
          return through;
        }
        if (g !== '.') this.g[i] = '.';
        this.f[i] = SPRAY;
        const o = this.cans.find(c => c.x === x && c.y === y && !pop.includes(c));
        if (o) pop.push(o);
        return true;
      };
      wet(can.x, can.y);
      for (let d = 1; d < 5; d++) for (let k = 1; k <= can.r; k++) if (!wet(can.x + DX[d] * k, can.y + DY[d] * k)) break;
    }
    collect(p, i, c) {
      const g = this.g[c];
      if (!ITEMS.includes(g)) return;
      this.g[c] = '.';
      if (g === 'D') p.cans = Math.min(6, p.cans + 1);
      if (g === 'P') p.range = Math.min(8, p.range + 1);
      if (g === 'Z') p.speed = Math.min(5, p.speed + 1);
      if (g === 'S') p.sh = 1;
      if (g === 'B') p.stock[1] = Math.min(STOCK, p.stock[1] + 1);
      if (g === 'L') p.stock[2] = Math.min(STOCK, p.stock[2] + 1);
      if (g === 'H') p.tool = 1;
      if (g === 'K') p.tool = 2;
      if (g === 'E') this.P.forEach((o, j) => { if (j !== i && o.alive) o.slow = 4 * TPS; });
    }

    snap() {
      return { v: 2, q: this.t, ph: this.ph, pt: this.pt, m: this.m, l: this.left, w: this.win, rd: this.round,
        o: this.opts, g: this.g.join(''), f: this.f.map(n => n.toString(36)).join(''),
        z: this.z.map(n => n > 40 ? 2 : n > 0 ? 1 : 0).join(''),
        c: this.cans.map(c => [c.x, c.y, c.fuse, c.o, c.k]),
        p: this.P.map(p => [Math.round(p.x * 100), Math.round(p.y * 100), p.dir, +p.alive, +p.mv, p.sh, p.slow, p.inv, p.cans, p.range, p.speed, p.stock[1], p.tool, p.stock[2]]),
        s: this.seats.map(s => [s.k, s.n, s.ch, s.bot ? 1 : s.gone ? 2 : 0, s.w]) };
    }
  }

  /* ---- Computergegner ---- */
  /* Für jedes Feld: Zeitpunkte, zu denen dort Schaum steht (in Ticks ab jetzt) */
  function danger(G, extra) {
    const z = Array(W * H).fill(null).map(() => []);
    const cans = G.cans.concat(extra || []).map(c => ({ x: c.x, y: c.y, r: c.r, k: c.k, t: c.fuse }));
    const reach = c => {
      const out = [at(c.x, c.y)];
      for (let d = 1; d < 5; d++) for (let k = 1; k <= c.r; k++) {
        const x = c.x + DX[d] * k, y = c.y + DY[d] * k;
        if (!inside(x, y) || MAPS[G.m].s[at(x, y)] === '#') break;
        out.push(at(x, y));
        if (c.k !== 1 && (G.g[at(x, y)] === 'c' || G.g[at(x, y)] === 'x')) break;
      }
      return out;
    };
    const rs = cans.map(reach);
    for (let ch = true; ch;) { ch = false;
      cans.forEach((c, i) => cans.forEach((o, j) => {
        if (i !== j && o.t > c.t && rs[i].includes(at(o.x, o.y))) { o.t = c.t; ch = true; }
      })); }
    cans.forEach((c, i) => rs[i].forEach(j => z[j].push(c.t)));
    G.f.forEach((v, i) => { if (v > 0) z[i].push(-SPRAY + v); });
    return z;
  }
  function paths(G, p, z) {
    const pace = TPS / speedOf(p), s0 = at(Math.round(p.x), Math.round(p.y));
    const from = {}, time = { [s0]: 0 }, q = [s0];
    from[s0] = -1;
    const hit = (i, a, b) => z[i].some(t => b > t - 3 && a < t + SPRAY + 3);
    while (q.length) {
      const i = q.shift(), step = pace * (G.z[i] > 0 ? 2 : 1), x = i % W, y = Math.floor(i / W);
      for (let d = 1; d < 5; d++) {
        const nx = x + DX[d], ny = y + DY[d], j = at(nx, ny);
        if (!inside(nx, ny) || j in from || solid(G, nx, ny)) continue;
        const a = time[i], b = a + step;
        if (hit(j, a + step * 0.4, b + step * 0.6) || hit(i, a, a + step * 0.6)) continue;
        from[j] = i; time[j] = b; q.push(j);
      }
    }
    return { from, time, s0 };
  }
  function trail(w, goal) {
    const r = [];
    for (let i = goal; i !== w.s0 && i >= 0; i = w.from[i]) r.unshift(i);
    return r;
  }
  const nearest = (w, ok) => {
    let b = -1;
    for (const k in w.time) if (ok(+k) && (b < 0 || w.time[k] < w.time[b])) b = +k;
    return b;
  };
  function bot(G, p, me) {
    p.sel = p.stock[1] ? 1 : p.stock[2] ? 2 : 0;
    const reach = p.sel === 1 ? Math.max(3, p.range) : p.range;
    const x = Math.round(p.x), y = Math.round(p.y), here = at(x, y);
    const z = danger(G), safe = i => !z[i].length;
    const mid = Math.abs(p.x - x) + Math.abs(p.y - y) < 0.15;
    if (p.tool === 1 && !safe(here) && G.strawTarget(p, me)) p.use = 1;
    if (p.tool === 2 && safe(here) && G.rnd() < 0.05) {
      const near = G.P.some((o, i) => i !== me && o.alive && [1, 2, 3].some(k => Math.round(o.x) === x - DX[p.dir] * k && Math.round(o.y) === y - DY[p.dir] * k));
      if (near) p.use = 1;
    }
    if (--p.think <= 0 || (mid && !safe(here))) {
      p.think = 5 + Math.floor(G.rnd() * 5);
      const w = paths(G, p, z);
      const foes = G.P.filter((o, i) => i !== me && o.alive).map(o => at(Math.round(o.x), Math.round(o.y)));
      let goal = -1;
      const plain = i => !'AB<>^v'.includes(MAPS[G.m].s[i]);
      if (!safe(here)) { goal = nearest(w, i => safe(i) && i !== here && plain(i)); if (goal < 0) goal = nearest(w, i => safe(i) && i !== here); }
      else {
        const useful = i => {
          let v = 0;
          for (let d = 1; d < 5; d++) for (let k = 1; k <= reach; k++) {
            const a = i % W + DX[d] * k, b = Math.floor(i / W) + DY[d] * k;
            if (!inside(a, b) || MAPS[G.m].s[at(a, b)] === '#') break;
            if (foes.includes(at(a, b))) v += 4;
            if (G.g[at(a, b)] === 'c') { v++; if (p.sel !== 1) break; }
          }
          return foes.includes(i) ? v + 4 : v;
        };
        const mine = G.cans.filter(c => c.o === me).length;
        const val = mine < p.cans && plain(here) ? useful(here) : 0;
        if (val > 0 && G.canPlace(x, y) && G.rnd() < (val > 3 ? 0.8 : 0.55)) {
          const z2 = danger(G, [{ x, y, r: reach, k: p.sel, fuse: FUSE }]);
          const w2 = paths(G, p, z2);
          const out = nearest(w2, i => !z2[i].length && i !== here && plain(i));
          if (out >= 0 && w2.time[out] < FUSE - 22) { p.put = 2; p.plan = trail(w2, out); p.think = 6; goal = -2; }
        }
        if (goal === -1) {
          goal = nearest(w, i => safe(i) && i !== here && ITEMS.includes(G.g[i]) && w.time[i] < 90);
          if (goal < 0 && mine < p.cans) goal = nearest(w, i => safe(i) && i !== here && plain(i) && useful(i) > 0);
          if (goal < 0 && val === 0) { // auf den nächsten Gegner zugehen
            let best = 1e9;
            for (const k in w.time) if (safe(+k) && +k !== here && foes.length) {
              const f = Math.min(...foes.map(o => Math.abs(o % W - k % W) + Math.abs(Math.floor(o / W) - Math.floor(k / W))));
              if (f < best) { best = f; goal = +k; }
            }
          }
        }
      }
      if (goal >= 0) p.plan = trail(w, goal); else if (goal === -1) p.plan = null;
    }
    while (p.plan && p.plan.length && p.plan[0] === here && mid) p.plan.shift();
    const n = p.plan && p.plan.length ? p.plan[0] : -1;
    p.in = 0;
    if (n >= 0) {
      const nx = n % W, ny = Math.floor(n / W);
      if (Math.abs(nx - p.x) + Math.abs(ny - p.y) > 1.6) { p.plan = null; p.think = 0; return; }
      // Nie in Schaum hineinlaufen, der gleich kommt oder schon steht
      if (n !== here && safe(here) && z[n].some(t => t < 20)) return;
      if (Math.abs(ny - p.y) > 0.01 && (nx === x || Math.abs(nx - p.x) < 0.01)) p.in = ny > p.y ? 3 : 1;
      else if (Math.abs(nx - p.x) > 0.01) p.in = nx > p.x ? 2 : 4;
    } else if (!mid) { // auf die Feldmitte zurück
      if (Math.abs(p.x - x) > 0.05) p.in = p.x < x ? 2 : 4; else p.in = p.y < y ? 3 : 1;
    } else if (BELT[MAPS[G.m].s[here]]) p.think = Math.min(p.think, 1);
  }

  const api = { W, H, TPS, FUSE, SPRAY, ITEMS, PH, MAPS, MAX_SEATS, BELT, DX, DY, at, solid, move, walk, Game };
  if (typeof module !== 'undefined') module.exports = api; else root.Sim = api;
})(typeof self !== 'undefined' ? self : this);
