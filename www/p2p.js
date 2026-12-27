// SKY DUELL – Direktverbindung zwischen den Geräten im Live-Duell (WebRTC-Datenkanal).
// Eingaben gehen ohne Umweg über den Server zu den Mitspielern: typisch 20–80 ms statt 300–800 ms.
// Aufbau über den Duell-Server (Angebot/Antwort, ohne Trickle). Klappt die Direktverbindung nicht
// (z. B. in manchen Mobilfunknetzen), läuft alles wie bisher über den Server weiter.
const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }, { urls: 'stun:stun.cloudflare.com:3478' }];
export const p2pOk = () => typeof RTCPeerConnection === 'function';

export function createMesh({ me, signal, onMessage, onOpen, iceServers }) {
  const peers = new Map();   // uid → { pc, dc, open, t0, tries, initiator, failed }
  let closed = false;
  const servers = Array.isArray(iceServers) && iceServers.length ? iceServers : ICE;
  const delay = () => (typeof window !== 'undefined' && window.__p2pDelay) || 0;   // nur zum Testen: künstliche Laufzeit
  function setup(uid, initiator) {
    const old = peers.get(uid);
    if (old) { try { old.pc.close(); } catch {} }
    const pc = new RTCPeerConnection({ iceServers: servers });
    const P = { pc, dc: null, open: false, t0: Date.now(), tries: (old ? old.tries : 0) + (initiator ? 1 : 0), initiator, failed: false };
    peers.set(uid, P);
    const bind = dc => {
      P.dc = dc;
      dc.onopen = () => { if (peers.get(uid) !== P) return; P.open = true; try { onOpen && onOpen(uid); } catch {} };
      dc.onclose = () => { P.open = false; };
      dc.onmessage = e => {
        let m; try { m = JSON.parse(e.data); } catch { return; }
        const d = delay();
        if (d) setTimeout(() => onMessage(uid, m), d); else onMessage(uid, m);
      };
    };
    if (initiator) bind(pc.createDataChannel('sd', { ordered: true }));
    else pc.ondatachannel = e => bind(e.channel);
    pc.onconnectionstatechange = () => { const s = pc.connectionState; if (s === 'failed' || s === 'closed') { P.open = false; P.failed = true; } };
    return P;
  }
  // ohne Trickle: warten, bis alle Kandidaten da sind (höchstens 1,8 s), dann eine einzige Nachricht schicken
  const gathered = pc => new Promise(res => {
    if (pc.iceGatheringState === 'complete') return res();
    const t = setTimeout(res, 1800);
    pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); } });
  });
  async function offer(uid) {
    const P = setup(uid, true);
    try {
      await P.pc.setLocalDescription(await P.pc.createOffer());
      await gathered(P.pc);
      if (closed || peers.get(uid) !== P) return;
      await signal(uid, { t: 'offer', sdp: P.pc.localDescription.sdp, id: P.t0 });
    } catch { P.failed = true; }
  }
  return {
    // Verbindungen zu diesen Mitspielern sicherstellen. Das Gerät mit der kleineren Kennung macht das Angebot.
    want(uids) {
      if (closed) return;
      for (const u of uids) {
        if (!u || u === me || me > u) continue;
        const P = peers.get(u);
        if (!P || (!P.open && P.tries < 4 && (P.failed || Date.now() - P.t0 > 8000))) offer(u);
      }
    },
    async handle(from, m) {
      if (closed || !m || typeof m.sdp !== 'string' || from === me) return;
      try {
        if (m.t === 'offer' && me > from) {
          const P = setup(from, false);
          await P.pc.setRemoteDescription({ type: 'offer', sdp: m.sdp });
          await P.pc.setLocalDescription(await P.pc.createAnswer());
          await gathered(P.pc);
          if (closed || peers.get(from) !== P) return;
          await signal(from, { t: 'answer', sdp: P.pc.localDescription.sdp, id: m.id });
        } else if (m.t === 'answer') {
          const P = peers.get(from);
          if (!P || !P.initiator || P.t0 !== m.id || P.pc.signalingState !== 'have-local-offer') return;
          await P.pc.setRemoteDescription({ type: 'answer', sdp: m.sdp });
        }
      } catch { const P = peers.get(from); if (P) P.failed = true; }
    },
    open: uid => { const P = peers.get(uid); return !!(P && P.open && P.dc && P.dc.readyState === 'open'); },
    send(uid, obj) {
      const P = peers.get(uid);
      if (!P || !P.open || !P.dc || P.dc.readyState !== 'open') return false;
      try { P.dc.send(JSON.stringify(obj)); return true; } catch { return false; }
    },
    broadcast(obj) {
      const s = JSON.stringify(obj); let n = 0;
      for (const P of peers.values()) if (P.open && P.dc && P.dc.readyState === 'open') { try { P.dc.send(s); n++; } catch {} }
      return n;
    },
    count: () => [...peers.values()].filter(P => P.open).length,
    close() { closed = true; for (const P of peers.values()) { try { P.pc.close(); } catch {} } peers.clear(); },
  };
}
