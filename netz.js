// Online-Verbindung fuer die eigene Webseite. Zuerst ueber den eigenen Server (server.mjs, /netz), das geht in jedem Netz.
// Gibt es keinen Server, verbinden sich die Geraete direkt (WebRTC). Gleiche Aufrufe wie der Raum bei Claude:
// use('room') = Eingangshalle mit allen, join(name) = eigener Raum. Der Erste im Raum ist die Nabe und reicht alles weiter.
// Zum Finden dient der freie PeerJS-Vermittler, ueber ihn laufen nur die Verbindungsdaten, nie das Spiel.
(() => {
  const SERVER = window.NETZ_SERVER || (/(^|\.)github\.io$/.test(location.hostname) ? 'https://own2dgame.netlify.app' : location.origin);      // auf GitHub Pages liegt nur das Spiel, der Server bleibt bei Netlify
  const VERMITTLER = window.NETZ_VERMITTLER || 'wss://0.peerjs.com/peerjs?key=peerjs&version=1.5.4', VOR = 'own2dgame-scuol-', zufall = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => (b % 36).toString(36)).join('');
  const EIS = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }] };
  const ich = zufall(16);
  function raum(name) {
    const hub = VOR + name, marke = zufall(12), da = new Map(), hoerer = new Set(), verb = new Set(), wer = new Set(), pcs = new Map();
    let mein = {}, nr = 0, snap = [], ende = false, ws = null, rolle = null, an = false, lauf = 0, geplant = false, bald = null, fertig; const bereit = new Promise(r => { fertig = r; });
    const neu = () => { snap = Object.freeze([{ peer: ich, sameTab: true, isMe: true, kind: 'viewer', guest: false, presence: mein }, ...[...da].map(([peer, e]) => e.p ||= { peer, sameTab: false, isMe: false, kind: 'viewer', guest: false, presence: e.d })]); if (geplant) return; geplant = true; queueMicrotask(() => { geplant = false; if (!ende) for (const h of [...hoerer]) h({ peers: snap }); }); };
    const stand = v => { if (an === v) return; an = v; if (v) fertig(true); for (const h of [...verb]) h(v); };
    const an_ = (k, m) => { if (k.readyState === 'open' && k.bufferedAmount < 60000) try { k.send(m); } catch (e) {} };
    const sende = () => { bald = null; if (ende) return; const m = JSON.stringify({ i: ich, n: ++nr, d: mein }); for (const k of wer) an_(k, m); };
    const weg = id => { if (da.delete(id)) neu(); };
    function kanal(k) {
      k.onopen = () => { wer.add(k); stand(true); sende(); if (rolle === 'hub') for (const [i, e] of da) an_(k, JSON.stringify({ i, n: e.n, d: e.d })); };
      k.onmessage = ev => {
        let m; try { m = JSON.parse(ev.data); } catch (e) { return; } if (typeof m?.i !== 'string' || m.i.length > 40 || m.i === ich) return;
        if (m.w) { weg(m.i); if (rolle === 'hub') { for (const q of wer) if (q !== k) an_(q, ev.data); } return; }
        if (!m.d || typeof m.d !== 'object') return; const e = da.get(m.i); if (e && m.n <= e.n) { e.t = Date.now(); return; }
        if (rolle === 'hub') { k.wer = m.i; for (const q of wer) if (q !== k) an_(q, ev.data); }
        const alt = e && JSON.stringify(e.d), jetzt = JSON.stringify(m.d); da.set(m.i, { n: +m.n || 0, d: alt === jetzt ? e.d : m.d, t: Date.now(), p: alt === jetzt ? e.p : null }); if (alt !== jetzt) neu();
      };
      k.onclose = () => { wer.delete(k); if (ende) return; if (rolle === 'hub') { if (k.wer) { weg(k.wer); for (const q of wer) an_(q, JSON.stringify({ i: k.wer, w: 1 })); } } else nochmal(400 + Math.random() * 900); };
    }
    function pcNeu(gegen, sende_) {
      const pc = new RTCPeerConnection(EIS); pc.warte = []; pcs.set(gegen, pc);
      pc.onicecandidate = e => { if (e.candidate) sende_({ type: 'CANDIDATE', dst: gegen, payload: { c: e.candidate.toJSON() } }); };
      pc.onconnectionstatechange = () => { if (/failed|closed/.test(pc.connectionState)) { pcs.delete(gegen); try { pc.close(); } catch (e) {} if (!ende && rolle === 'gast') nochmal(500); } }; return pc;
    }
    const eis = async (pc, c) => { if (!pc.remoteDescription) pc.warte.push(c); else try { await pc.addIceCandidate(c); } catch (e) {} }, eisNach = async pc => { for (const c of pc.warte.splice(0)) await eis(pc, c); };
    let uhr = 0; const nochmal = ms => { clearTimeout(uhr); if (!ende) uhr = setTimeout(verbinde, ms); };
    const auf = () => { for (const pc of pcs.values()) try { pc.close(); } catch (e) {} pcs.clear(); wer.clear(); if (ws) { ws.onclose = ws.onmessage = null; try { ws.close(); } catch (e) {} ws = null; } };
    function leitung(id, l) {                            // Verbindung zum Vermittler: true = Name frei, false = Name vergeben
      return new Promise((ja, nein) => {
        const s = new WebSocket(VERMITTLER + '&id=' + encodeURIComponent(id) + '&token=' + marke); let offen = false; const zu = setTimeout(() => { s.close(); nein(Error('Zeit')); }, 9000);
        s.onmessage = async ev => {
          let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
          if (m.type === 'OPEN') { offen = true; clearTimeout(zu); ja(s); } else if (m.type === 'ID-TAKEN') { clearTimeout(zu); s.onclose = null; s.close(); ja(null); }
          else if (l === lauf && !ende) await post(m, x => { if (s.readyState === 1) s.send(JSON.stringify(x)); });
        };
        s.onclose = () => { clearTimeout(zu); if (!offen) return nein(Error('zu')); if (l === lauf && !ende && rolle === 'hub') { if (!wer.size) stand(false); leitungNeu(l); } };
      });
    }
    async function leitungNeu(l) {                       // Nabe hat den Vermittler verloren (Handy war im Hintergrund): Namen zurueckholen, bestehende Spieler bleiben
      for (let i = 0; i < 40 && l === lauf && !ende; i++) { try { const s = await leitung(hub, l); if (s) { ws = s; stand(true); return; } if (!wer.size) return nochmal(100); } catch (e) {} await new Promise(r => setTimeout(r, 1500)); }
    }
    async function post(m, sende_) {
      const g = m.src; if (m.type === 'OFFER' && rolle === 'hub') { pcs.get(g)?.close(); const pc = pcNeu(g, sende_); pc.ondatachannel = e => kanal(e.channel); await pc.setRemoteDescription(m.payload.sdp); await eisNach(pc); await pc.setLocalDescription(); sende_({ type: 'ANSWER', dst: g, payload: { sdp: pc.localDescription } }); }
      else if (m.type === 'ANSWER') { const pc = pcs.get(g); if (pc && !pc.remoteDescription) { await pc.setRemoteDescription(m.payload.sdp); await eisNach(pc); } }
      else if (m.type === 'CANDIDATE') { const pc = pcs.get(g); if (pc && m.payload?.c) await eis(pc, m.payload.c); }
    }
    async function verbinde() {
      if (ende) return; const l = ++lauf; rolle = null; auf(); if (da.size) { da.clear(); neu(); }
      try {
        let s = await leitung(hub, l); if (l !== lauf || ende) return s?.close(); if (s) { rolle = 'hub'; ws = s; stand(true); return; }
        rolle = 'gast'; s = await leitung(hub + '-' + zufall(10), l); if (l !== lauf || ende || !s) return s?.close(); ws = s; const pc = pcNeu(hub, x => { if (s.readyState === 1) s.send(JSON.stringify(x)); }); kanal(pc.createDataChannel('spiel', { ordered: false, maxRetransmits: 0 }));
        await pc.setLocalDescription(); s.send(JSON.stringify({ type: 'OFFER', dst: hub, payload: { sdp: pc.localDescription } }));
        setTimeout(() => { if (l === lauf && !ende && !wer.size) { stand(false); verbinde(); } }, 9000);
      } catch (e) { if (l === lauf) { stand(false); nochmal(1500 + Math.random() * 1500); } }
    }
    let puls_ = 0; const puls = setInterval(() => {                     // Lebenszeichen, wiederholt auch den letzten Stand, falls ein Paket verloren ging
      if (ws?.readyState === 1 && Date.now() - puls_ > 5000) { puls_ = Date.now(); try { ws.send('{"type":"HEARTBEAT"}'); } catch (e) {} } sende(); const t = Date.now(); for (const [i, e] of da) if (t - e.t > 9000) weg(i);
      if (!wer.size && rolle === 'gast' && an) stand(false);
    }, 450);
    const schluss = () => { if (ende) return; const m = JSON.stringify({ i: ich, w: 1 }); for (const k of wer) an_(k, m); ende = true; lauf++; clearInterval(puls); clearTimeout(uhr); setTimeout(auf, 60); };
    addEventListener('pagehide', schluss); document.addEventListener('visibilitychange', () => { if (!document.hidden && !ende && (rolle === 'gast' ? !wer.size : ws?.readyState !== 1 && !wer.size)) verbinde(); });
    neu(); verbinde();
    return { bereit, obj: { name, peers: () => snap, connected: () => an, onPeers(h) { hoerer.add(h); queueMicrotask(() => { if (hoerer.has(h)) h({ peers: snap }); }); return () => hoerer.delete(h); }, onConnection(h) { verb.add(h); queueMicrotask(() => h(an)); return () => verb.delete(h); },
      async presence(p) { const q = { ...mein }; for (const k in p) if (p[k] === null) delete q[k]; else q[k] = p[k]; mein = q; neu(); if (!bald) bald = setTimeout(sende, 16); }, async leave() { schluss(); } } };
  }
  function serverRaum(name) {                            // eigener Server: eine WebSocket-Leitung je Raum
    const da = new Map(), hoerer = new Set(), verb = new Set(); let mein = {}, snap = [], ende = false, ws = null, an = false, geplant = false, bald = null, zuletzt = 0, wart = 300, fertig; const bereit = new Promise(r => { fertig = r; });
    const neu = () => { snap = Object.freeze([{ peer: ich, sameTab: true, isMe: true, kind: 'viewer', guest: false, presence: mein }, ...da.values()]); if (geplant) return; geplant = true; queueMicrotask(() => { geplant = false; if (!ende) for (const h of [...hoerer]) h({ peers: snap }); }); };
    const stand = v => { if (an === v) return; an = v; for (const h of [...verb]) h(v); };
    const sende = () => { bald = null; if (ende || ws?.readyState !== 1) return; if (ws.bufferedAmount > 30000) { bald = setTimeout(sende, 30); return; } ws.send(JSON.stringify(mein)); zuletzt = Date.now(); };
    function auf() {
      if (ende || ws && ws.readyState < 2) return; const s = ws = new WebSocket(SERVER.replace(/^http/, 'ws') + '/netz?raum=' + name + '&ich=' + ich), zu = setTimeout(() => s.close(), 12000); let frisch = new Set();
      s.onmessage = ev => { let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
        if (m.ok) { clearTimeout(zu); wart = 300; for (const i of [...da.keys()]) if (!frisch.has(i)) da.delete(i); frisch = { add() {} }; neu(); stand(true); fertig(true); sende(); return; }
        if (typeof m.i !== 'string' || m.i === ich) return; if (m.w) { if (da.delete(m.i)) neu(); return; } if (!m.d || typeof m.d !== 'object') return; frisch.add(m.i); da.set(m.i, Object.freeze({ peer: m.i, sameTab: false, isMe: false, kind: 'viewer', guest: false, presence: m.d })); neu(); };
      s.onclose = () => { clearTimeout(zu); if (ende || ws !== s) return; ws = null; setTimeout(() => { if (!ws) stand(false); }, 2500); setTimeout(auf, wart); wart = Math.min(5000, wart * 2); };
    }
    const puls = setInterval(() => { if (ws?.readyState === 1 && Date.now() - zuletzt > 5000) { ws.send('.'); zuletzt = Date.now(); } }, 1000);
    const schluss = () => { if (ende) return; ende = true; clearInterval(puls); clearTimeout(bald); const s = ws; ws = null; try { s?.close(); } catch (e) {} };
    addEventListener('pagehide', schluss); addEventListener('pageshow', e => { if (e.persisted) location.reload(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) { wart = 300; auf(); } }); neu(); auf();
    return { bereit, obj: { name, peers: () => snap, connected: () => an, onPeers(h) { hoerer.add(h); queueMicrotask(() => { if (hoerer.has(h)) h({ peers: snap }); }); return () => hoerer.delete(h); }, onConnection(h) { verb.add(h); queueMicrotask(() => h(an)); return () => verb.delete(h); },
      async presence(p) { const q = { ...mein }; for (const k in p) if (p[k] === null) delete q[k]; else q[k] = p[k]; mein = q; neu(); if (!bald) bald = setTimeout(sende, 12); }, async leave() { schluss(); } } };
  }
  let modus = null; const wie = () => modus ||= (async () => { for (let i = 0; i < 3; i++) { try { const a = await fetch(SERVER + '/netz', { cache: 'no-store', signal: AbortSignal.timeout?.(20000) }); if (a.ok && await a.text() === 'netz') return serverRaum; if (a.status === 404 || a.ok) return raum; } catch (e) {} await new Promise(r => setTimeout(r, 1200)); } return raum; })();
  const frist = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(false), ms))]); let halle = null;
  window.NETZ = true;
  window.claude = { use: async n => { if (n !== 'room') return null; const R = await wie(); window.NETZ = R === serverRaum ? 'server' : 'direkt'; halle ||= R('halle'); if (!await frist(halle.bereit, 20000)) return null; halle.obj.join = async name => { const r = R(name); if (!await frist(r.bereit, 15000)) { r.obj.leave(); throw Error('keine Verbindung'); } return r.obj; }; return halle.obj; } };
})();
