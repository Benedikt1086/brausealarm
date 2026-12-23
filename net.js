/* Brausealarm: Verbindung zwischen den Browsern (WebRTC über PeerJS).
   Der Vermittlungsdienst stellt nur den Kontakt her, gespielt wird möglichst direkt. */
(function (root) {
  'use strict';
  const PRE = 'brausealarm-v1-';
  const opt = () => root.BRAUSE_PEER ? Object.assign({ debug: 0 }, root.BRAUSE_PEER) : { debug: 0 };
  function code() {
    const a = 'abcdefghjkmnpqrstuvwxyz23456789', r = crypto.getRandomValues(new Uint8Array(8));
    return Array.from(r, v => a[v % a.length]).join('');
  }
  const parse = d => d && typeof d === 'object' ? d : null;

  function host(id, cb) {
    let peer, dead = false, tries = 0; const conns = new Map();
    const open = () => {
      peer = new root.Peer(PRE + id, opt());
      peer.on('open', () => { tries = 0; cb.open(); });
      peer.on('connection', c => {
        if (conns.size >= 12) { c.on('open', () => c.close()); return; }
        c.on('open', () => conns.set(c.connectionId, c));
        c.on('data', d => { if (parse(d)) cb.msg(c.connectionId, d); });
        const bye = () => { if (conns.delete(c.connectionId)) cb.left(c.connectionId); };
        c.on('close', bye); c.on('error', bye);
      });
      peer.on('disconnected', () => { if (!dead) setTimeout(() => { if (!dead && !peer.destroyed && peer.disconnected) peer.reconnect(); }, 1500); });
      peer.on('error', e => {
        if (dead) return;
        // Nach dem Neuladen ist die alte Raumnummer noch kurz belegt
        if (e.type === 'unavailable-id' && tries++ < 20) { peer.destroy(); setTimeout(() => dead || open(), 2000); }
        else if (e.type === 'browser-incompatible') cb.fail('Dieser Browser unterstützt keine Direktverbindung.');
        else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) cb.warn('Der Vermittlungsdienst ist gerade nicht erreichbar. Neue Mitspieler kommen eventuell nicht herein.');
      });
    };
    open();
    return {
      send(d) { for (const c of conns.values()) if (c.open && (!c.dataChannel || c.dataChannel.bufferedAmount < 16000)) c.send(d); },
      close() { dead = true; peer.destroy(); }
    };
  }

  function join(id, cb) {
    let peer, conn, dead = false, last = 0, t0 = Date.now(), again = 0, why = '';
    const dial = () => {
      if (dead || !peer || peer.destroyed || !peer.open) return;
      if (conn) { try { conn.close(); } catch (e) { /* war schon zu */ } }
      const c = conn = peer.connect(PRE + id, { serialization: 'json', reliable: false });
      again = Date.now();
      c.on('open', () => { if (c === conn) cb.open(); });
      c.on('data', d => { if (c === conn && parse(d)) { last = Date.now(); cb.msg(d); } });
    };
    peer = new root.Peer(opt());
    peer.on('open', dial);
    peer.on('disconnected', () => { if (!dead) setTimeout(() => { if (!dead && !peer.destroyed && peer.disconnected) peer.reconnect(); }, 1500); });
    peer.on('error', e => { why = e.type; if (e.type === 'browser-incompatible') cb.fail('Dieser Browser unterstützt keine Direktverbindung.'); });
    const watch = setInterval(() => {
      const now = Date.now(), quiet = now - (last || t0);
      if (quiet > 25000) {
        cb.fail(last ? 'Der Raum ist zu. Der Gastgeber ist nicht mehr da.'
          : why === 'peer-unavailable' ? 'Diesen Raum gibt es gerade nicht. Der Gastgeber muss das Spiel geöffnet haben.'
          : 'Es kam keine Verbindung zustande. Versuch es in einem anderen Netz, zum Beispiel WLAN statt Mobilfunk.');
      } else if (quiet > 4000) { cb.quiet(); if (now - again > 7000) dial(); }
    }, 1000);
    return {
      send(d) { if (conn && conn.open) conn.send(d); },
      close() { dead = true; clearInterval(watch); peer.destroy(); }
    };
  }
  root.Net = { code, host, join };
})(self);
