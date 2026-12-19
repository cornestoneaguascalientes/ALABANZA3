/**
 * PROY-REMOTE.JS - Control remoto de la proyección desde el celular
 *
 * Cómo funciona (versión PeerJS):
 *  - Desde el 17-dic-2026 ntfy.sh rechaza (403) los mensajes publicados desde páginas web de otro dominio,
 *    así que ya no se usa para emparejar. Ahora el emparejamiento lo hace PeerJS (servidor público de señalización,
 *    solo sirve para que los dos dispositivos se encuentren) y los mensajes viajan DIRECTO por WebRTC.
 *  - La computadora se registra con un ID derivado del código secreto (128 bits) que viaja en el QR; el celular se conecta a ese ID.
 *    Solo quien tenga el QR/enlace puede controlar. «Nuevo código» invalida el anterior.
 *  - El celular manda órdenes (siguiente, anterior, negro, versículo…); la computadora responde con lo que se proyecta.
 *  - El QR se dibuja aquí mismo (sin servicios externos), para que el código secreto nunca salga de la computadora.
 *  - PeerJS incluye servidores TURN públicos: si la red no deja conectar directo (WiFi con aislamiento), el tráfico se retransmite.
 *
 * Requiere peerjs.min.js en la misma carpeta (la consola lo carga sola; control.html lo trae con <script>).
 * Lo usan: la consola (host + ventana del QR) y control.html (Link).
 */
(function (root) {
  'use strict';

  const Proy = root.Proy = root.Proy || {};
  const STORE = 'alabanza.remote.v1';
  const DEFAULT_SERVER = 'https://ntfy.sh';
  const utf8 = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
  const byteLen = (s) => (utf8 ? utf8.encode(s).length : s.length);
  const clip = (s, n) => { s = String(s == null ? '' : s).replace(/[ \t]+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

  function newToken() {
    const a = new Uint8Array(16);
    (root.crypto || root.msCrypto).getRandomValues(a);
    let s = ''; a.forEach((b) => { s += String.fromCharCode(b); });
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  const topics = (token) => ({ cmd: 'alab-' + token + '-c', st: 'alab-' + token + '-s' });

  // ============================================================
  // Relay: cliente mínimo de ntfy (publicar con POST, escuchar con SSE)
  // ============================================================
  const Relay = {
    base: (server) => String(server || DEFAULT_SERVER).replace(/\/+$/, ''),
    publish(server, topic, obj) {
      return fetch(Relay.base(server) + '/' + topic, { method: 'POST', body: JSON.stringify(obj) })
        .then((r) => { if (!r.ok) { const e = new Error('HTTP ' + r.status); e.status = r.status; e.retryAfter = Number(r.headers.get('Retry-After')) || 0; throw e; } return true; });
    },
    /** since: '' (solo lo nuevo) | 'latest' (el último guardado + lo nuevo). onMsg(cuerpo, mensajeNtfy). onStatus(true|false) */
    subscribe(server, topic, since, onMsg, onStatus) {
      let es = null, dead = false, retry = null;
      const url = Relay.base(server) + '/' + topic + '/sse' + (since ? '?since=' + since : '');
      function open() {
        if (dead) return;
        es = new EventSource(url);
        es.onopen = () => { if (onStatus) onStatus(true); };
        es.onerror = () => {
          if (onStatus) onStatus(false);
          if (es.readyState === 2) { clearTimeout(retry); retry = setTimeout(open, 3000); }   // cerrada del todo: reabrir
        };
        es.onmessage = (ev) => {                       // los "open" y "keepalive" llegan con otro tipo de evento y no pasan por aquí
          let m, body;
          try { m = JSON.parse(ev.data); } catch (e) { return; }
          if (m.event && m.event !== 'message') return;
          try { body = JSON.parse(m.message); } catch (e) { return; }
          onMsg(body, m);
        };
      }
      open();
      return { close() { dead = true; clearTimeout(retry); if (es) es.close(); } };
    }
  };

  // ============================================================
  // Direct: canal directo celular ↔ computadora (WebRTC DataChannel).
  // ntfy solo sirve para el "saludo" (oferta y respuesta). Después los mensajes viajan por el canal.
  // Si no conecta o se cae, quien lo usa sigue por ntfy (respaldo).
  // ============================================================
  const Direct = (function () {
    // Servidores STUN públicos (solo ayudan a descubrir la dirección; los datos NO pasan por ellos).
    // Si algún día hace falta un TURN para alguna red difícil, se agrega aquí: Proy.Remote.Direct.ICE.servers.push({ urls, username, credential })
    const ICE = { servers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }, { urls: 'stun:stun.cloudflare.com:3478' }] };
    const supported = () => typeof RTCPeerConnection !== 'undefined';
    const isCand = (l) => l.indexOf('a=candidate:') === 0;

    // Un mensaje de ntfy admite ~4 KB: se recorta el SDP a los mejores candidatos para que siempre quepa
    function rank(l) {
      const addr = l.split(' ')[4] || '', v6 = addr.indexOf(':') >= 0, t = / typ (\w+)/.exec(l), k = t ? t[1] : 'host';
      if (k === 'relay') return 0;
      if (k === 'srflx') return v6 ? 3 : 1;
      return v6 ? 4 : 2;
    }
    function slim(sdp, max) {
      const lines = sdp.split(/\r?\n/).filter(Boolean);
      const keep = new Set(lines.filter(isCand).map((l, i) => ({ l, i, r: rank(l) })).sort((a, b) => a.r - b.r || a.i - b.i).slice(0, max).map((c) => c.l));
      return lines.filter((l) => !isCand(l) || keep.has(l)).join('\r\n') + '\r\n';
    }
    /** Devuelve el SDP recortado para que el mensaje completo (base + sdp) quepa en ntfy, o null si no cabe */
    function fit(sdp, base) {
      for (const n of [8, 5, 3, 2]) {
        const s = slim(sdp, n);
        if (byteLen(JSON.stringify(Object.assign({}, base, { sdp: s }))) <= 3800) return s;
      }
      return null;
    }
    // Espera a que se junten las direcciones (sin "trickle": así oferta y respuesta son un solo mensaje cada una)
    function gathered(pc, ms) {
      return new Promise((res) => {
        if (pc.iceGatheringState === 'complete') { res(); return; }
        let t = null;
        const chk = () => { if (pc.iceGatheringState === 'complete') done(); };
        const done = () => { pc.removeEventListener('icegatheringstatechange', chk); clearTimeout(t); res(); };
        t = setTimeout(done, ms || 3500);
        pc.addEventListener('icegatheringstatechange', chk);
      });
    }

    /**
     * role: 'phone' (crea el canal y la oferta) | 'host' (recibe el canal y contesta)
     * cb: { onOpen(peer), onMsg(obj, peer), onClose(motivo, llegóAAbrir) }
     * peer: { open, send(obj), close(motivo), pc }
     */
    function createPeer(role, cb) {
      const pc = new RTCPeerConnection({ iceServers: ICE.servers });
      let dc = null, opened = false, closed = false, lastRx = Date.now(), watch = null, boot = null;
      const peer = {
        pc, role,
        get open() { return !closed && !!dc && dc.readyState === 'open'; },
        send(obj) { if (!peer.open) return false; try { dc.send(JSON.stringify(obj)); return true; } catch (e) { return false; } },
        close(why) {
          if (closed) return;
          closed = true; clearInterval(watch); clearTimeout(boot);
          try { if (dc) dc.close(); } catch (e) { /* noop */ }
          try { pc.close(); } catch (e) { /* noop */ }
          if (cb.onClose) cb.onClose(why || '', opened);
        }
      };
      function wire(ch) {
        dc = ch;
        ch.onopen = () => {
          if (opened || closed) return;
          opened = true; lastRx = Date.now(); clearTimeout(boot);
          watch = setInterval(() => { if (Date.now() - lastRx > 15000) peer.close('sin señal'); }, 3000);    // el celular manda un latido cada 4 s
          if (cb.onOpen) cb.onOpen(peer);
        };
        ch.onmessage = (ev) => {
          lastRx = Date.now();
          let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
          if (cb.onMsg) cb.onMsg(m, peer);
        };
        ch.onclose = () => peer.close('canal cerrado');
        if (ch.readyState === 'open') ch.onopen();
      }
      pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' || pc.connectionState === 'closed') peer.close('conexión ' + pc.connectionState); };
      if (role === 'phone') wire(pc.createDataChannel('ctl', { ordered: true }));
      else pc.ondatachannel = (ev) => wire(ev.channel);
      boot = setTimeout(() => { if (!opened) peer.close('no conectó a tiempo'); }, 25000);
      return peer;
    }

    function makeOffer(peer) {
      return peer.pc.createOffer()
        .then((o) => peer.pc.setLocalDescription(o))
        .then(() => gathered(peer.pc))
        .then(() => peer.pc.localDescription.sdp);
    }
    function acceptOffer(peer, sdp) {
      return peer.pc.setRemoteDescription({ type: 'offer', sdp })
        .then(() => peer.pc.createAnswer())
        .then((a) => peer.pc.setLocalDescription(a))
        .then(() => gathered(peer.pc))
        .then(() => peer.pc.localDescription.sdp);
    }
    function acceptAnswer(peer, sdp) { return peer.pc.setRemoteDescription({ type: 'answer', sdp }); }

    return { ICE, supported, createPeer, makeOffer, acceptOffer, acceptAnswer, fit, slim };
  })();

  // ============================================================
  // Link: conexión celular <-> computadora con PeerJS (WebRTC DataChannel).
  // ============================================================
  const Link = (function () {
    const supported = () => typeof RTCPeerConnection !== 'undefined';
    // PeerJS solo admite letras, números y guiones sueltos: se quitan "-" y "_" del código para armar el ID
    const hostId = (token) => 'alab-' + String(token || '').replace(/[^A-Za-z0-9]/g, '') + '-h';
    let loading = null;
    function lib() {
      if (root.Peer) return Promise.resolve(root.Peer);
      if (typeof document === 'undefined') return Promise.reject(new Error('Sin PeerJS'));
      if (!loading) {
        loading = new Promise((res, rej) => {
          const sc = document.createElement('script');
          sc.src = 'peerjs.min.js';
          sc.onload = () => (root.Peer ? res(root.Peer) : rej(new Error('PeerJS no cargó')));
          sc.onerror = () => { loading = null; rej(new Error('No se encontró peerjs.min.js (súbelo junto a los demás archivos)')); };
          document.head.appendChild(sc);
        });
      }
      return loading;
    }
    /** Envuelve una DataConnection de PeerJS (serialization:'raw', mensajes en texto JSON) */
    function wrap(conn, cb) {
      let opened = false, closed = false, lastRx = Date.now(), watch = null, boot = null;
      const peer = {
        conn,
        get open() { return !closed && opened && !!conn.open; },
        send(obj) { if (!peer.open) return false; try { conn.send(JSON.stringify(obj)); return true; } catch (e) { return false; } },
        close(why) {
          if (closed) return;
          closed = true; clearInterval(watch); clearTimeout(boot);
          try { conn.close(); } catch (e) { /* noop */ }
          if (cb.onClose) cb.onClose(why || '', opened);
        }
      };
      function onOpen() {
        if (opened || closed) return;
        opened = true; lastRx = Date.now(); clearTimeout(boot);
        watch = setInterval(() => { if (Date.now() - lastRx > 15000) peer.close('sin señal'); }, 3000);   // el celular manda un latido cada 4 s
        if (cb.onOpen) cb.onOpen(peer);
      }
      conn.on('open', onOpen);
      conn.on('data', (d) => {
        lastRx = Date.now();
        let m; try { m = typeof d === 'string' ? JSON.parse(d) : d; } catch (e) { return; }
        if (cb.onMsg) cb.onMsg(m, peer);
      });
      conn.on('close', () => peer.close('canal cerrado'));
      conn.on('error', () => peer.close('error del canal'));
      boot = setTimeout(() => { if (!opened) peer.close('no conectó a tiempo'); }, 25000);
      if (conn.open) setTimeout(onOpen, 0);
      return peer;
    }
    return { supported, hostId, lib, wrap };
  })();

  // ============================================================
  // QR (modo bytes, corrección M, versiones 1 a 12). Sin dependencias.
  // ============================================================
  const QR = (function () {
    const ECC_PER_BLOCK = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22];        // nivel M, por versión
    const NUM_BLOCKS = [0, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 5, 8];

    const bit = (x, i) => ((x >>> i) & 1) !== 0;
    function rawModules(ver) {
      let r = (16 * ver + 128) * ver + 64;
      if (ver >= 2) { const n = Math.floor(ver / 7) + 2; r -= (25 * n - 10) * n - 55; if (ver >= 7) r -= 36; }
      return r;
    }
    const dataCodewords = (ver) => Math.floor(rawModules(ver) / 8) - ECC_PER_BLOCK[ver] * NUM_BLOCKS[ver];

    function gfMul(x, y) { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z; }
    function rsDivisor(deg) {
      const res = []; for (let i = 0; i < deg - 1; i++) res.push(0); res.push(1);
      let rt = 1;
      for (let i = 0; i < deg; i++) {
        for (let j = 0; j < res.length; j++) { res[j] = gfMul(res[j], rt); if (j + 1 < res.length) res[j] ^= res[j + 1]; }
        rt = gfMul(rt, 0x02);
      }
      return res;
    }
    function rsRemainder(data, div) {
      const res = div.map(() => 0);
      data.forEach((b) => {
        const f = b ^ res.shift(); res.push(0);
        div.forEach((c, i) => { res[i] ^= gfMul(c, f); });
      });
      return res;
    }
    function alignPos(ver) {
      if (ver === 1) return [];
      const n = Math.floor(ver / 7) + 2, step = Math.ceil((ver * 4 + 4) / (n * 2 - 2)) * 2, res = [6];
      for (let pos = ver * 4 + 10; res.length < n; pos -= step) res.splice(1, 0, pos);
      return res;
    }

    function encode(text) {
      const data = Array.from(utf8 ? utf8.encode(text) : text).map((c) => (typeof c === 'number' ? c : c.charCodeAt(0)));
      let ver = 1;
      for (; ver <= 12; ver++) {
        const cap = dataCodewords(ver) * 8, need = 4 + (ver < 10 ? 8 : 16) + data.length * 8;
        if (need <= cap) break;
      }
      if (ver > 12) throw new Error('Texto demasiado largo para el QR');
      // bits de datos
      const bits = [];
      const put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); };
      put(0x4, 4); put(data.length, ver < 10 ? 8 : 16); data.forEach((b) => put(b, 8));
      const capBits = dataCodewords(ver) * 8;
      put(0, Math.min(4, capBits - bits.length));
      put(0, (8 - bits.length % 8) % 8);
      for (let pad = 0xEC; bits.length < capBits; pad ^= 0xEC ^ 0x11) put(pad, 8);
      const cw = [];
      for (let i = 0; i < bits.length; i += 8) { let v = 0; for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j]; cw.push(v); }

      // bloques + corrección de errores
      const nb = NUM_BLOCKS[ver], eccLen = ECC_PER_BLOCK[ver], raw = Math.floor(rawModules(ver) / 8);
      const nShort = nb - raw % nb, shortLen = Math.floor(raw / nb), div = rsDivisor(eccLen), blocks = [];
      for (let i = 0, k = 0; i < nb; i++) {
        const dat = cw.slice(k, k + shortLen - eccLen + (i < nShort ? 0 : 1)); k += dat.length;
        const ecc = rsRemainder(dat, div);
        if (i < nShort) dat.push(0);
        blocks.push(dat.concat(ecc));
      }
      const all = [];
      for (let i = 0; i < blocks[0].length; i++) blocks.forEach((b, j) => { if (i !== shortLen - eccLen || j >= nShort) all.push(b[i]); });

      // matriz
      const size = ver * 4 + 17;
      const mod = [], fn = [];
      for (let y = 0; y < size; y++) { mod.push(new Array(size).fill(false)); fn.push(new Array(size).fill(false)); }
      const setFn = (x, y, d) => { mod[y][x] = d; fn[y][x] = true; };
      for (let i = 0; i < size; i++) { setFn(6, i, i % 2 === 0); setFn(i, 6, i % 2 === 0); }
      [[3, 3], [size - 4, 3], [3, size - 4]].forEach(([cx, cy]) => {
        for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
          const d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy;
          if (x >= 0 && x < size && y >= 0 && y < size) setFn(x, y, d !== 2 && d !== 4);
        }
      });
      const ap = alignPos(ver), last = ap.length - 1;
      ap.forEach((ax, i) => ap.forEach((ay, j) => {
        if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) setFn(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      }));
      function formatBits(mask) {
        const d = (0 << 3) | mask;                      // nivel M = 0
        let rem = d; for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
        const b = ((d << 10) | rem) ^ 0x5412;
        for (let i = 0; i <= 5; i++) setFn(8, i, bit(b, i));
        setFn(8, 7, bit(b, 6)); setFn(8, 8, bit(b, 7)); setFn(7, 8, bit(b, 8));
        for (let i = 9; i < 15; i++) setFn(14 - i, 8, bit(b, i));
        for (let i = 0; i < 8; i++) setFn(size - 1 - i, 8, bit(b, i));
        for (let i = 8; i < 15; i++) setFn(8, size - 15 + i, bit(b, i));
        setFn(8, size - 8, true);
      }
      formatBits(0);
      if (ver >= 7) {
        let rem = ver; for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
        const b = (ver << 12) | rem;
        for (let i = 0; i < 18; i++) { const c = bit(b, i), a = size - 11 + i % 3, bb = Math.floor(i / 3); setFn(a, bb, c); setFn(bb, a, c); }
      }
      // datos en zigzag
      for (let i = 0, right = size - 1; right >= 1; right -= 2) {
        if (right === 6) right = 5;
        for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++) {
          const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
          if (!fn[y][x] && i < all.length * 8) { mod[y][x] = bit(all[i >>> 3], 7 - (i & 7)); i++; }
        }
      }
      // máscara: se prueba cada una y se queda la de menor penalización
      const flip = (m) => {
        for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
          let inv;
          switch (m) {
            case 0: inv = (x + y) % 2 === 0; break;
            case 1: inv = y % 2 === 0; break;
            case 2: inv = x % 3 === 0; break;
            case 3: inv = (x + y) % 3 === 0; break;
            case 4: inv = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break;
            case 5: inv = x * y % 2 + x * y % 3 === 0; break;
            case 6: inv = (x * y % 2 + x * y % 3) % 2 === 0; break;
            default: inv = ((x + y) % 2 + x * y % 3) % 2 === 0;
          }
          if (!fn[y][x] && inv) mod[y][x] = !mod[y][x];
        }
      };
      function penalty() {
        let p = 0;
        for (let y = 0; y < size; y++) {                       // rachas de 5+ iguales (filas y columnas)
          for (const dir of [0, 1]) {
            let run = 1;
            for (let i = 1; i < size; i++) {
              const a = dir ? mod[i][y] : mod[y][i], b = dir ? mod[i - 1][y] : mod[y][i - 1];
              if (a === b) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1;
            }
          }
        }
        for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) { const c = mod[y][x]; if (c === mod[y][x + 1] && c === mod[y + 1][x] && c === mod[y + 1][x + 1]) p += 3; }
        let dark = 0; mod.forEach((row) => row.forEach((c) => { if (c) dark++; }));
        p += Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10;
        return p;
      }
      let best = 0, bestP = Infinity;
      for (let m = 0; m < 8; m++) {
        flip(m); formatBits(m);
        const p = penalty();
        if (p < bestP) { bestP = p; best = m; }
        flip(m);                                               // deshace
      }
      flip(best); formatBits(best);
      return { size, version: ver, get: (x, y) => mod[y][x] };
    }

    /** Dibuja el QR en un canvas (fondo blanco con margen, aunque la página sea oscura) */
    function draw(canvas, text, px) {
      const q = encode(text), s = px || 6, quiet = 4, n = q.size + quiet * 2;
      canvas.width = canvas.height = n * s;
      const g = canvas.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, canvas.width, canvas.height);
      g.fillStyle = '#000';
      for (let y = 0; y < q.size; y++) for (let x = 0; x < q.size; x++) if (q.get(x, y)) g.fillRect((x + quiet) * s, (y + quiet) * s, s, s);
      return q;
    }
    return { encode, draw };
  })();

  // ============================================================
  // Configuración guardada (código secreto, servidor, si está activado)
  // ============================================================
  function loadCfg() {
    try { const c = JSON.parse(localStorage.getItem(STORE)); if (c && c.token) return Object.assign({ server: DEFAULT_SERVER, enabled: false, direct: true }, c); } catch (e) { /* noop */ }
    return { token: newToken(), server: DEFAULT_SERVER, enabled: false, direct: true };
  }
  function saveCfg(c) { try { localStorage.setItem(STORE, JSON.stringify(c)); } catch (e) { /* noop */ } }


  // ============================================================
  // Música: Secuencia (multitrack.js), Pad (pads.js) y Metrónomo (metronome.js). Se leen/controlan si existen en la página.
  // ============================================================
  const Music = {
    state() {
      const out = { t: 'm', v: 1 };
      try { if (root.Multitrack && root.Multitrack.remote) out.mt = root.Multitrack.remote.state(); } catch (e) { /* noop */ }
      try { if (root.Pads) out.pad = { on: root.Pads.isPlaying() ? 1 : 0, tone: root.Pads.getCurrentTone(), vol: Math.round(root.Pads.getVolume() * 100), st: root.Pads.getStyle ? root.Pads.getStyle() : '', eq: (function () { var g = root.Pads.getSettings ? root.Pads.getSettings() : null; return g ? [g.low, g.mid, g.high, g.reverb] : null; })() }; } catch (e) { /* noop */ }
      try {
        if (root.Metronome) {
          const m = root.Metronome.getMeter();
          out.met = { on: root.Metronome.isPlaying() ? 1 : 0, bpm: root.Metronome.getBPM(), n: m.beats, d: m.den, vol: Math.round(root.Metronome.getVolume() * 100) };
        }
      } catch (e) { /* noop */ }
      try { const S = root.Proy && root.Proy.SeqSync && root.Proy.SeqSync.instance; if (S) out.sq = S.brief(); } catch (e) { /* noop */ }
      if (out.mt) {                                    // límite de ~4 KB por mensaje
        out.mt.list = out.mt.list.map((x) => [x[0], clip(x[1], 28)]);
        out.mt.title = clip(out.mt.title, 40); out.mt.msg = clip(out.mt.msg, 80); out.mt.badge = clip(out.mt.badge, 40);
        if (byteLen(JSON.stringify(out)) > 3700) out.mt.list = out.mt.list.slice(0, 30);
        if (byteLen(JSON.stringify(out)) > 3700) out.mt.list = out.mt.list.slice(0, 12);
      }
      return out;
    },
    /** Ejecuta una orden del celular. Devuelve true si era de música. */
    cmd(m) {
      const a = String(m.a || ''), M = root.Multitrack && root.Multitrack.remote;
      const num = (v, lo, hi) => Math.min(hi, Math.max(lo, Number(v) || 0));
      switch (a) {
        case 'mt.play': if (M) M.play(); return true;
        case 'mt.pause': if (M) M.pause(); return true;
        case 'mt.stop': if (M) M.stop(); return true;
        case 'mt.seek': if (M) M.seekFraction(num(m.f, 0, 1)); return true;
        case 'mt.load': if (M) M.load(String(m.id)); return true;
        case 'mt.vol': if (M) M.vol(String(m.id), num(m.v, 0, 100) / 100); return true;
        case 'mt.mute': if (M) M.mute(String(m.id)); return true;
        case 'mt.solo': if (M) M.solo(String(m.id)); return true;
        case 'mt.pitch': if (M) M.pitch(num(m.d, -1, 1) < 0 ? -1 : 1); return true;
        case 'mt.mode': if (M) M.mode(m.mode === 'split' ? 'split' : 'stereo'); return true;
        case 'pad.toggle': if (root.Pads) root.Pads.toggle(); return true;
        case 'pad.tone': if (root.Pads) root.Pads.changeTone(String(m.tone || '')); return true;
        case 'pad.vol': if (root.Pads) root.Pads.setVolume(num(m.v, 0, 100) / 100); return true;
        case 'pad.eq': {
          const band = String(m.band || '');
          if (root.Pads && root.Pads.setEq && ['low', 'mid', 'high', 'reverb'].indexOf(band) !== -1) root.Pads.setEq(band, band === 'reverb' ? num(m.v, 0, 100) : num(m.v, -12, 12));
          return true;
        }
        case 'pad.reset': if (root.Pads && root.Pads.resetEq) root.Pads.resetEq(); return true;
        case 'pad.style': if (root.Pads && root.Pads.setStyle) root.Pads.setStyle(String(m.k || '')); return true;
        case 'met.toggle': if (root.Metronome) root.Metronome.toggle(); return true;
        case 'met.bpm': if (root.Metronome) root.Metronome.setBPM(num(m.v, 40, 240)); return true;
        case 'met.tap': if (root.Metronome) root.Metronome.tapTempo(); return true;
        case 'met.vol': if (root.Metronome) root.Metronome.setVolume(num(m.v, 0, 100) / 100); return true;
        case 'sq.follow': case 'sq.rec': case 'sq.save': case 'sq.cancel': case 'sq.clear': case 'sq.jump': case 'sq.after': {
          const S = root.Proy && root.Proy.SeqSync && root.Proy.SeqSync.instance;
          if (!S) return true;
          if (a === 'sq.follow') S.setFollow(!!m.on);
          else if (a === 'sq.rec') S.startRec();
          else if (a === 'sq.save') S.stopRec(true);
          else if (a === 'sq.cancel') S.stopRec(false);
          else if (a === 'sq.jump') S.jump(String(m.name || '').slice(0, 40));
          else if (a === 'sq.after') S.jumpAfter(String(m.name || '').slice(0, 40));
          else S.clearMarks();
          return true;
        }
        case 'm.sync': return true;
        default: return false;
      }
    }
  };

  // ============================================================
  // Host: vive en la consola. Escucha órdenes del celular y le manda el estado.
  // api: { C: controlador, bible(q, modo), bibleMore(), staged(), outputs() }
  // Los mensajes salen por el canal directo si está abierto; si no, por ntfy (respaldo).
  // ============================================================
  function createHost(api) {
    const C = api.C;
    let cfg = loadCfg(), offChange = null, trail = null, lastPush = 0, phoneAt = 0, peer = null;
    let musicWantAt = 0, musicKey = '', musicTrail = null, musicLast = 0, musicTimer = null, musicQuietUntil = 0, sKey = '', offSeq = null;
    let lp = null, linkRetry = null, linkFails = 0, signalOk = false;
    const seen = new Set(), listeners = new Set();

    const isDirect = () => !!(peer && peer.open);
    const phoneRecent = () => isDirect();
    const limited = () => false;
    const status = () => ({ enabled: cfg.enabled, relay: signalOk, direct: isDirect(), limited: false, phone: isDirect(), server: '' });
    const emitStatus = () => listeners.forEach((fn) => { try { fn(status()); } catch (e) { /* noop */ } });
    const closePeer = (why) => { const p = peer; peer = null; if (p) p.close(why); };
    const send = (obj) => {
      if (isDirect()) peer.send(obj);
      return Promise.resolve();
    };

    const plain = (s) => {
      if (!s) return '';
      if (s.kind === 'bible' && s.versions && s.versions[0]) return s.versions[0].text + '\n— ' + s.versions[0].ref;
      if (s.text) return s.text;
      return s.kind === 'media' ? '[imagen o video]' : s.kind === 'countdown' ? '[cuenta regresiva]' : '';
    };
    const typeCode = (it) => ({ song: 's', bible: 'b', text: 't', media: 'm', countdown: 'c' }[it.type] || 't');

    function buildState() {
      const items = C.list(), cur = C.cursor, serv = C.service.items;
      const it = cur ? items[cur.item] : null;
      const slide = C.current();
      let nx = C.nextOf(cur, items);
      if (C.settings.stopAtItemEnd && nx && cur && nx.item !== cur.item) nx = null;
      const nxSlide = nx ? C.slidesOf(items[nx.item])[nx.slide] : null;
      const sm = C.mode === 'service';
      const st = {
        t: 's', v: 1, mode: C.mode,
        live: slide ? { l: slide.label || '', p: slide.part || '', c: slide.color || '', x: clip(plain(slide), 240).replace(/\n/g, '\n') } : null,
        nx: nxSlide ? clip(plain(nxSlide), 120) : '',
        it: it ? clip(it.title, 40) : '',
        pos: cur ? [cur.item + 1, items.length, cur.slide + 1, C.slidesOf(it).length] : null,
        f: [C.flags.black ? 1 : 0, C.flags.clear ? 1 : 0, C.flags.logo ? 1 : 0],
        cd: C.countdown ? { r: Math.max(0, C.countdown.endAt - Date.now()), l: clip(C.countdown.label, 30) } : null,
        sm: C.stageMsg || '',
        ok: api.outputs ? api.outputs() : 0,
        st: null,
        list: serv.slice(0, 40).map((x) => [clip(x.title, 28), typeCode(x), C.slidesOf(x).length]),
        cur: cur ? [cur.item, cur.slide] : null,
        ty: it ? it.type : '',                          // song | bible | text…: para mostrar las diapositivas en la pestaña que corresponde
        tt: it ? clip(it.title, 40) : '',
        q: sm ? 0 : 1,                                  // 1 = elemento suelto (canción o versículos fuera del orden): se mueve con 'goq'
        sl: it ? C.slidesOf(it).slice(0, 30).map((s) => clip(plain(s).replace(/\n/g, ' '), 18)) : []
      };
      const sg = api.staged && api.staged();
      if (sg) st.st = { t: clip(sg.title, 40), x: clip(sg.text, 220), n: sg.n, sl: (sg.slides || []).slice(0, 20).map((s) => clip(plain(s).replace(/\n/g, ' '), 18)) };
      // el mensaje de ntfy admite ~4 KB: si no cabe, se recorta lo accesorio
      if (byteLen(JSON.stringify(st)) > 3700) st.list = st.list.slice(0, 20);
      if (byteLen(JSON.stringify(st)) > 3700) st.sl = st.sl.slice(0, 15);
      if (byteLen(JSON.stringify(st)) > 3700 && st.st) st.st.sl = st.st.sl.slice(0, 8);
      if (byteLen(JSON.stringify(st)) > 3700) st.list = [];
      if (byteLen(JSON.stringify(st)) > 3700) st.sl = [];
      return st;
    }

    /** skipThrottle: no esperar el intervalo mínimo. always: mandarlo aunque no haya cambiado (saludo / latido) */
    function push(skipThrottle, always) {
      if (!cfg.enabled || limited() || !phoneRecent()) return;
      const now = Date.now();
      clearTimeout(trail);
      const wait = (isDirect() ? 150 : 3000) - (now - lastPush);      // directo: ~7 por segundo · ntfy: máximo uno cada 3 s (siempre se manda el estado más reciente)
      if (!skipThrottle && wait > 0) { trail = setTimeout(() => push(true, always), wait); return; }
      const st = buildState();
      const key = JSON.stringify(st, (k, v) => (k === 'r' ? undefined : v));     // lo que falta de la cuenta cambia siempre: no cuenta
      if (!always && key === sKey) return;                // nada cambió: no se gasta un mensaje
      sKey = key; lastPush = now;
      send(st);
    }

    // Música: se publica solo mientras el celular tiene abierta la pestaña Música (avisa con m:1 en cada ping)
    const wantsMusic = () => Date.now() - musicWantAt < 150000;
    function pushMusic(skipThrottle, always) {
      if (!cfg.enabled || !wantsMusic() || limited() || !phoneRecent()) return;
      clearTimeout(musicTrail);
      if (!always && Date.now() < musicQuietUntil) return;          // mientras mueves volúmenes no se contesta cada paso; el siguiente cambio lo manda
      const st = Music.state();
      const key = JSON.stringify(st, (k, v) => (k === 'pos' ? undefined : v));       // la posición cambia siempre: no cuenta como "cambio"
      if (!always && key === musicKey) return;
      const wait = (isDirect() ? 250 : 2500) - (Date.now() - musicLast);
      if (!skipThrottle && wait > 0) { musicTrail = setTimeout(() => pushMusic(true, always), wait); return; }
      musicKey = key; musicLast = Date.now();
      send(st);
    }
    const note = (text, err) => { if (cfg.enabled) send({ t: 'n', text: String(text || ''), err: !!err }); };

    // ---------- Media desde el celular: solo lo cargado en la pestaña Media de la app (no los archivos de la computadora) ----------
    function sendMedia() {
      const items = api.mediaList ? api.mediaList() : [];
      if (isDirect()) {                                         // directo: con miniaturas, de 4 en 4
        send({ t: 'media', reset: 1, total: items.length });
        for (let i = 0; i < items.length; i += 4) send({ t: 'media', items: items.slice(i, i + 4).map((x) => ({ id: x.id, name: clip(x.name, 40), kind: x.kind, thumb: x.thumb || '' })) });
        return;
      }
      let list = items.slice(0, 30).map((x) => ({ id: x.id, name: clip(x.name, 22), kind: x.kind }));      // por ntfy: solo nombres (cabe en ~4 KB)
      const msg = { t: 'media', reset: 1, total: items.length, items: list, nothumb: 1 };
      while (list.length && byteLen(JSON.stringify(msg)) > 3700) { list = list.slice(0, Math.max(0, list.length - 3)); msg.items = list; }
      send(msg);
    }
    // ---------- Versión de la Biblia y canciones de la biblioteca (desde el celular) ----------
    function sendBv() {
      if (!api.bibleVersions) return;
      const b = api.bibleVersions();
      let list = b.list.map((v) => ({ id: v.id, s: clip(v.short, 10), n: clip(v.name, 26) }));
      const msg = { t: 'bv', list, sel: b.sel };
      while (list.length > 1 && byteLen(JSON.stringify(msg)) > 3700) { list = list.slice(0, list.length - 2); msg.list = list; }
      send(msg);
    }
    function sendLib(q) {
      if (!api.libList) return;
      const items = api.libList(q).map((x) => [x.id, clip(x.title, 48), x.key, x.seq]);
      if (isDirect()) {
        send({ t: 'lib', reset: 1, q, total: items.length });
        for (let i = 0; i < items.length; i += 40) send({ t: 'lib', items: items.slice(i, i + 40) });
        return;
      }
      let list = items.slice(0, 60);                            // por ntfy: lo que quepa (buscando se encuentra el resto)
      const msg = { t: 'lib', reset: 1, q, total: items.length, items: list };
      while (list.length && byteLen(JSON.stringify(msg)) > 3700) { list = list.slice(0, Math.max(0, list.length - 4)); msg.items = list; }
      send(msg);
    }
    const ups = {};
    /** Foto del celular, en pedazos (solo por conexión directa). Se guarda en Media y, si se pidió, se proyecta */
    function mediaUp(m) {
      if (!isDirect()) { note('Para subir fotos hace falta la conexión directa ⚡', true); return; }
      const u = String(m.u || '').slice(0, 24);
      if (!u || !(m.total > 0 && m.total <= 1200)) return;
      if (m.i === 0) { for (const k in ups) delete ups[k]; ups[u] = { name: clip(m.n, 60) || 'Foto del celular', mime: /^image\//.test(m.mime) ? m.mime : 'image/jpeg', total: m.total, parts: [], size: 0, show: !!m.show }; }
      const t = ups[u];
      if (!t || typeof m.d !== 'string' || m.i !== t.parts.length) { delete ups[u]; return; }
      t.parts.push(m.d); t.size += m.d.length;
      if (t.size > 18000000) { delete ups[u]; note('La foto es demasiado grande', true); return; }
      if (t.parts.length < t.total) return;
      delete ups[u];
      try {
        const bytes = t.parts.map((p) => { const bin = atob(p), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; });
        Promise.resolve(api.mediaAdd(new Blob(bytes, { type: t.mime }), t.name, t.mime)).then((rec) => {
          if (!rec) { note('No se pudo guardar la foto', true); return; }
          note('Foto guardada en Media ✓');
          if (t.show && api.mediaShow) { api.mediaShow(rec.id); push(true); }
          sendMedia();
        }).catch(() => note('No se pudo guardar la foto', true));
      } catch (e) { note('No se pudo leer la foto', true); }
    }

    /** raw: mensaje de ntfy (llega por el respaldo). Si viene del canal directo, raw es null. */
    function onCmd(m, raw) {
      if (!m || m.t !== 'c' || !cfg.enabled) return;
      const id = raw && raw.id;
      if (id) { if (seen.has(id)) return; seen.add(id); if (seen.size > 300) seen.delete(seen.values().next().value); }
      if (raw && raw.time && Date.now() / 1000 - raw.time > 30) return;     // orden vieja (p. ej. al reconectar)
      phoneAt = Date.now(); emitStatus();
      if (m.m) musicWantAt = Date.now();                       // el celular está viendo la pestaña Música
      try {
        if (typeof m.a === 'string' && /^(mt|pad|met|sq|m)\./.test(m.a)) {
          Music.cmd(m);
          if (/^(mt\.vol|pad\.vol|pad\.eq|met\.vol|met\.bpm)$/.test(m.a)) musicQuietUntil = Date.now() + (isDirect() ? 0 : 2500); else pushMusic(true, m.a === 'm.sync');
          return;
        }
        switch (m.a) {
          case 'hello': push(true, true); pushMusic(true, true); break;
          case 'next': C.next(); break;
          case 'prev': C.prev(); break;
          case 'nextItem': C.jumpItem(1); break;
          case 'prevItem': C.jumpItem(-1); break;
          case 'black': case 'clear': case 'logo': C.toggleFlag(m.a); break;
          case 'go': C.go(Math.max(0, m.i | 0), Math.max(0, m.j | 0)); break;
          case 'goq': C.goQuick(Math.max(0, m.j | 0)); break;
          case 'stgo': if (api.stagedGo) api.stagedGo(Math.max(0, m.j | 0)); push(true); break;
          case 'cdStart': C.startCountdown(Math.min(600, Math.max(0, Number(m.min) || 0)), clip(m.label, 40) || undefined); break;
          case 'cdStop': C.stopCountdown(); break;
          case 'stage': C.setStageMsg(clip(m.text, 200)); break;
          case 'bible': { const r = api.bible(String(m.q || ''), m.mode === 'project' ? 'project' : 'stage'); if (r && r.error) note(r.error, true); else push(true); break; }
          case 'bibleMore': api.bibleMore(); break;
          case 'media.list': sendMedia(); break;
          case 'bible.opts': sendBv(); break;
          case 'cd.opts': if (api.cdStyles) send(Object.assign({ t: 'cds' }, api.cdStyles())); break;
          case 'cd.style': if (api.setCdStyle) api.setCdStyle(String(m.k || ''), String(m.v || '')); if (api.cdStyles) send(Object.assign({ t: 'cds' }, api.cdStyles())); push(true); break;
          case 'cd.test': if (api.cdTest) api.cdTest(); push(true); break;
          case 'bible.ver': if (api.setBibleVersion) api.setBibleVersion(Number(m.i), String(m.id || '').slice(0, 80)); sendBv(); push(true); break;
          case 'lib.list': sendLib(String(m.q || '').slice(0, 40)); break;
          case 'lib.show': { const r = api.libShow ? api.libShow(Number(m.id)) : null; if (r && r.error) note(r.error, true); else push(true); break; }
          case 'lib.seq': {
            const M = root.Multitrack && root.Multitrack.remote;
            if (M && M.load && M.load(String(Number(m.id)))) { musicWantAt = Date.now(); note('Cargando la secuencia…'); push(true); } else note('Esa canción no tiene secuencia', true);
            break;
          }
          case 'media.show': { const r = api.mediaShow ? api.mediaShow(String(m.id || '').slice(0, 80)) : null; if (r && r.error) note(r.error, true); else push(true); break; }
          case 'media.up': mediaUp(m); break;
          default: break;
        }
      } catch (e) { note('Error en la computadora: ' + (e && e.message), true); }
    }

    /** Llega una conexión del celular (PeerJS). Una sola a la vez: la última gana. */
    function onLink(conn) {
      closePeer('nueva conexión');
      const p = Link.wrap(conn, {
        onOpen() { phoneAt = Date.now(); sKey = ''; musicKey = ''; emitStatus(); push(true, true); pushMusic(true, true); },
        onMsg(msg) { if (msg && msg.a === 'ping') p.send({ t: 'p' }); onCmd(msg, null); },
        onClose() { if (peer !== p) return; peer = null; sKey = ''; musicKey = ''; emitStatus(); }
      });
      peer = p;
    }

    /** Se registra en el servidor de PeerJS con el ID del código y espera al celular (con reintentos espaciados) */
    function startLink() {
      clearTimeout(linkRetry);
      if (!cfg.enabled || lp) return;
      Link.lib().then((Peer) => {
        if (!cfg.enabled || lp) return;
        const me = new Peer(Link.hostId(cfg.token), { debug: 0 });
        lp = me;
        const retry = () => {
          if (lp !== me) return;
          lp = null; signalOk = false;
          try { me.destroy(); } catch (e) { /* noop */ }
          emitStatus();
          if (cfg.enabled) { linkFails++; linkRetry = setTimeout(startLink, Math.min(60000, 3000 * Math.pow(2, linkFails - 1))); }
        };
        me.on('open', () => { if (lp !== me) return; signalOk = true; linkFails = 0; emitStatus(); });
        me.on('connection', (conn) => { if (lp === me) onLink(conn); else { try { conn.close(); } catch (e) { /* noop */ } } });
        me.on('disconnected', () => { if (lp !== me) return; signalOk = false; emitStatus(); try { me.reconnect(); } catch (e) { /* noop */ } });
        me.on('close', retry);
        me.on('error', (err) => {
          if (lp !== me) return;
          const t = err && err.type;
          if (t === 'peer-unavailable' || t === 'webrtc') return;
          if (me.destroyed || !me.open) retry();     // ID ocupado (reinicio rápido), sin red, servidor caído…
        });
      }).catch(() => { linkFails++; linkRetry = setTimeout(startLink, 10000); signalOk = false; emitStatus(); });
    }

    function start() {
      stop();
      if (!cfg.enabled) { emitStatus(); return; }
      linkFails = 0;
      startLink();
      offChange = C.onChange(() => push());
      const SS = root.Proy && root.Proy.SeqSync && root.Proy.SeqSync.instance;       // las letras que siguen a la secuencia también avisan al celular
      if (SS) offSeq = SS.onChange(() => pushMusic(false));
      musicTimer = setInterval(() => pushMusic(false), 1000);       // detecta cambios de música hechos en la computadora
      emitStatus();
    }
    function stop() {
      clearTimeout(linkRetry);
      if (offChange) { offChange(); offChange = null; }
      if (offSeq) { offSeq(); offSeq = null; }
      closePeer('detenido');
      if (lp) { const x = lp; lp = null; try { x.destroy(); } catch (e) { /* noop */ } }
      signalOk = false;
      clearInterval(musicTimer); clearTimeout(trail); clearTimeout(musicTrail);
    }

    const host = {
      cfg: () => cfg, status, push, note, start, stop,
      onStatus(fn) { listeners.add(fn); return () => listeners.delete(fn); },
      setEnabled(on) { cfg.enabled = !!on; saveCfg(cfg); if (cfg.enabled) start(); else { stop(); emitStatus(); } },
      setDirect() { /* ya no aplica: siempre es conexión directa */ },
      rotate() { cfg.token = newToken(); saveCfg(cfg); phoneAt = 0; if (cfg.enabled) start(); emitStatus(); },
      setServer() { /* ya no aplica */ },
      url() {
        const u = new URL('control.html', root.location.href);
        u.hash = 't=' + cfg.token;
        return u.href;
      }
    };
    return host;
  }

  // ============================================================
  // Ventana de emparejamiento (QR) en la consola
  // ============================================================
  function openDialog(host) {
    if (typeof document === 'undefined') return;
    if (!host.cfg().enabled) host.setEnabled(true);            // al abrir el panel por primera vez se activa
    const dlg = document.createElement('dialog');
    dlg.className = 'pj-dlg';
    dlg.innerHTML =
      '<h3 style="margin:0 0 8px">📱 Control remoto desde el celular</h3>' +
      '<p class="pj-help" style="margin-top:0">Abre la cámara del celular, apunta a este código y toca el enlace. Los dos (computadora y celular) necesitan internet para emparejarse. Después se conectan directo, sin límites de mensajes.</p>' +
      '<div style="display:flex;justify-content:center;margin:10px 0"><canvas id="rm-qr" style="width:240px;height:240px;border-radius:8px;image-rendering:pixelated;max-width:100%"></canvas></div>' +
      '<div class="pj-row"><input class="pj-in" id="rm-url" readonly><button class="pj-btn sm" id="rm-copy" type="button">Copiar enlace</button></div>' +
      '<p class="pj-help" id="rm-status" style="font-weight:600"></p>' +
      '<label class="pj-chk"><input type="checkbox" id="rm-on"> Control remoto activado</label>' +
      '<p class="pj-help">⚠️ Quien tenga este código puede controlar tu proyección. No lo compartas. Si se filtra, toca «Nuevo código» y el anterior deja de funcionar.</p>' +
      '<details class="pj-add"><summary>Avanzado</summary>' +
      '<div class="pj-row"><button class="pj-btn sm danger" id="rm-new" type="button">Nuevo código</button></div></details>' +
      '<div class="pj-row" style="justify-content:flex-end"><button class="pj-btn primary" id="rm-close" type="button">Cerrar</button></div>';
    document.body.appendChild(dlg);
    const $ = (id) => dlg.querySelector('#' + id);
    let off = null;

    function paint() {
      const url = host.url();
      $('rm-url').value = url;
      try { QR.draw($('rm-qr'), url, 6); } catch (e) { $('rm-qr').getContext('2d').clearRect(0, 0, 10, 10); $('rm-status').textContent = 'No se pudo dibujar el QR: usa el enlace.'; }
      $('rm-on').checked = host.cfg().enabled;
      paintStatus(host.status());
    }
    function paintStatus(s) {
      const el = $('rm-status');
      if (!s.enabled) { el.textContent = '⏸ Desactivado'; el.style.color = ''; return; }
      if (s.direct) { el.textContent = '🟢 Celular conectado · directo ⚡'; el.style.color = '#3fb950'; return; }
      if (!s.relay) { el.textContent = '🔴 Sin conexión con el servicio de emparejamiento (revisa el internet de la computadora; se reintenta solo)'; el.style.color = '#ff6b6b'; return; }
      el.textContent = '🟡 Listo. Esperando que el celular escanee el código…'; el.style.color = '';
    }
    off = host.onStatus((s) => { if (dlg.open) paintStatus(s); });
    $('rm-copy').onclick = () => { $('rm-url').select(); try { navigator.clipboard.writeText($('rm-url').value); $('rm-copy').textContent = '¡Copiado!'; setTimeout(() => { $('rm-copy').textContent = 'Copiar enlace'; }, 1500); } catch (e) { document.execCommand('copy'); } };
    $('rm-on').onchange = (e) => { host.setEnabled(e.target.checked); paint(); };
    $('rm-new').onclick = () => { if (confirm('Se crea un código nuevo y el celular conectado tendrá que escanear otra vez. ¿Continuar?')) { host.rotate(); paint(); } };
    $('rm-close').onclick = () => dlg.close();
    dlg.addEventListener('close', () => { if (off) off(); dlg.remove(); });
    paint();
    dlg.showModal();
  }

  Proy.Remote = { Relay, Direct, Link, QR, Music, createHost, openDialog, loadCfg, saveCfg, topics, newToken, DEFAULT_SERVER, clip };
  if (typeof module !== 'undefined' && module.exports) module.exports = Proy.Remote;
})(typeof window !== 'undefined' ? window : globalThis);
