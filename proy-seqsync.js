/**
 * PROY-SEQSYNC.JS - Las diapositivas (o un video) siguen a la secuencia (multitrack)
 *
 * Cada canción tiene una LÍNEA DE TIEMPO de cortes. Un corte = { t: segundo en que empieza, s: nº de diapositiva }
 * y dura hasta el siguiente corte («de aquí a aquí»). Donde no hay letra se pone un corte sin letra:
 *   { t, s: -1, k: 'clear' | 'logo' | 'img', m?: idImagen, name?: 'Intro' }
 *   clear = se quita el texto y queda el fondo · logo = logo · img = una imagen de Media.
 *
 * Datos por canción: { n: nº de diapositivas, marks: [cortes], bg?: { mediaId } | { preset }, mode: 'slides' | 'video',
 *                      video?: { m: idMedia, off: segundos }, at: fecha }
 *  - mode 'video': en la pantalla va un video de Media, sincronizado con la secuencia (su audio se silencia: suena la secuencia).
 *    Las letras (si hay cortes) siguen yendo al monitor de escenario.
 *  - bg: fondo propio de la canción (animado o imagen/video de Media) cada vez que se proyecta.
 *
 * Guardado: localStorage + Google Sheets (api.saveRemote / api.loadRemote). Se puede exportar/importar un JSON.
 * Editor: ventana con barra de tiempo (clic = mover la secuencia), «Cortar aquí», «Sin letra aquí» y una fila por corte.
 * En vivo: «Ir a» una sección y «Al terminar esta parte ir a…». Escenario: adelanto extra para los músicos.
 *
 * api (la pone la consola): { C, itemFor, quickFor, toast, mediaList(), mediaItem(rec), fxList(), saveRemote?, loadRemote? }
 */
(function (root) {
  'use strict';

  const Proy = root.Proy = root.Proy || {};
  const KEY = 'alabanza.seqsync.v1';
  const DEF = { follow: false, lead: 0.25, stageLead: 0, reaction: 0.3, jumpMode: 'bar', snap: true, muteGuide: true, songs: {} };
  const KINDS = { clear: 'Texto limpio', logo: 'Logo', img: 'Imagen' };
  const KCOL = { clear: '#4a4a4a', logo: '#6b6b6b', img: '#8e4ec6' };
  const r2 = (n) => Math.round(n * 100) / 100;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clip = (s, n) => { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  const fmt = (s) => { s = Math.max(0, Number(s) || 0); const m = Math.floor(s / 60); return m + ':' + (s - m * 60).toFixed(1).padStart(4, '0'); };
  const kindOf = (m) => (m.s >= 0 ? null : m.m ? 'img' : m.k === 'clear' ? 'clear' : 'logo');

  function loadCfg() {
    try { const c = JSON.parse(localStorage.getItem(KEY)); if (c && typeof c === 'object') return Object.assign({}, DEF, c, { songs: c.songs || {} }); } catch (e) { /* noop */ }
    return Object.assign({}, DEF, { songs: {} });
  }
  function saveCfg(c) { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) { /* noop */ } }

  /** Reloj en un Worker: no se frena aunque la ventana esté en segundo plano */
  function ticker(fn, ms) {
    try {
      const src = 'let t=null;onmessage=e=>{if(e.data==="start"){clearInterval(t);t=setInterval(()=>postMessage(0),' + ms + ')}else{clearInterval(t)}}';
      const w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      w.onmessage = fn;
      return { start: () => w.postMessage('start'), stop: () => { w.postMessage('stop'); w.terminate(); } };
    } catch (e) {
      let id = null;
      return { start: () => { id = setInterval(fn, ms); }, stop: () => clearInterval(id) };
    }
  }

  function create(api) {
    const C = api.C;
    let cfg = loadCfg(), rec = null, applied = null, offChange = null, tk = null, msg = '', msgAt = 0;
    let queued = null, prevIdx = null, lastPos = 0, stageOn = false, vs = null, vsOn = false, errAt = 0, guideOn = false, guideT = null;
    const warned = {}, ncache = {}, listeners = new Set(), saveT = {};
    const songKey = (id) => 'lib-' + id;
    const emit = () => listeners.forEach((fn) => { try { fn(); } catch (e) { /* noop */ } });
    const say = (text, type) => { msg = text; msgAt = Date.now(); if (api.toast) api.toast(text, type); emit(); };
    const MT = () => root.Multitrack || null;
    const seq = () => { try { return MT() && MT().remote && MT().remote.quick ? MT().remote.quick() : null; } catch (e) { return null; } };

    // ---------- Click de la secuencia (para caer en el compás) y guía ----------
    /** Clics por compás de la canción (solo se usa si el click no marca el 1 con acento) */
    function bpbOf(id) {
      const m = String(api.timeSig ? api.timeSig(id) : '4/4').match(/^(\d+)\/(\d+)$/), n = m ? Number(m[1]) : 4, d = m ? Number(m[2]) : 4;
      return d >= 8 && n > 3 && n % 3 === 0 ? n / 3 : n;
    }
    const gridInfo = () => { try { return MT() && MT().grid ? MT().grid() : null; } catch (e) { return null; } };
    const snapT = (id, t, kind) => (MT() && MT().snap && gridInfo() ? MT().snap(t, kind, bpbOf(id)) : t);
    /** La parte que la guía va a anunciar a continuación (la que sigue en la secuencia original) */
    function naturalNext(id, d, idx) {
      if (idx < 0 || !d.marks[idx]) return null;
      const cur = secName(id, d.marks[idx]);
      for (let k = idx + 1; k < d.marks.length; k++) { const n = secName(id, d.marks[k]); if (n !== cur) return n || null; }
      return null;
    }
    /** Si saltamos a una parte distinta de la que la guía anuncia, se silencia la guía para que no diga algo que no va a pasar */
    function guideHold(id, d, idx, targetName) {
      if (!cfg.muteGuide || !MT() || !MT().guideMute || !MT().hasGuide || !MT().hasGuide()) return;
      const nn = naturalNext(id, d, idx);
      if (nn && nn !== targetName) { clearTimeout(guideT); MT().guideMute(true); guideOn = true; }
    }
    function guideRelease(ms) {
      clearTimeout(guideT);
      guideT = setTimeout(() => { if (guideOn && MT() && MT().guideMute) MT().guideMute(false); guideOn = false; }, Math.max(0, ms || 0));
    }
    function pickTarget(d, id, name, at) {
      const cands = d.marks.filter((m) => secName(id, m) === name);
      if (!cands.length) return null;
      const before = cands.filter((m) => m.t <= at + 0.05);
      return before.length ? before[before.length - 1] : cands[0];
    }

    // ---------- Media: el archivo se busca por ID y, si esta computadora no lo tiene, por NOMBRE (cada computadora guarda su propia Media) ----------
    const mlist = () => (api.mediaList ? api.mediaList() : []);
    const rid = (id, name) => { if (!id) return id; const l = mlist(); if (l.some((x) => x.id === id)) return id; const f = name && l.find((x) => x.name === name); return f ? f.id : id; };
    const mname = (id) => { const f = mlist().find((x) => x.id === id); return f ? f.name : ''; };

    // ---------- Canción / diapositivas ----------
    function itemOf(id) {
      const hit = ncache[id];
      if (hit && Date.now() - hit.at < 3000) return hit.it;
      let it = null;
      const idx = api.itemFor(id);
      if (idx >= 0) it = C.service.items[idx];
      else {
        const q = C.mode === 'quick' && C.quick && C.quick.items[0];
        it = q && q.meta && q.meta.songId === songKey(id) ? q : api.quickFor(id);
      }
      ncache[id] = { it, at: Date.now() };
      return it;
    }
    const slidesOfId = (id) => { const it = itemOf(id); return it ? C.slidesOf(it) : []; };
    const slideLabel = (s) => (s.label || 'Diapositiva') + (s.part ? ' ' + s.part : '');
    /** Nombre de la sección de un corte: la etiqueta de su diapositiva («Coro») o el nombre que se le puso a la parte sin letra */
    function secName(id, m) {
      if (m.s < 0) return m.name || '';
      const s = slidesOfId(id)[m.s];
      return s ? (s.label || 'Diapositiva') : 'Diapositiva ' + (m.s + 1);
    }

    function show(id, slide) {
      const idx = api.itemFor(id);
      const noFlags = !C.flags.logo && !C.flags.black && !C.flags.clear;
      if (idx >= 0) {
        const cur = C.cursor;
        if (C.mode === 'service' && cur && cur.item === idx && cur.slide === slide && noFlags) return true;
        C.go(idx, slide);
        return true;
      }
      const qi = C.mode === 'quick' && C.quick && C.quick.items[0];
      if (qi && qi.meta && qi.meta.songId === songKey(id)) {
        if (C.cursor && C.cursor.slide === slide && noFlags) return true;
        C.goQuick(slide);
        return true;
      }
      const it = api.quickFor(id);
      if (!it) return false;
      C.projectQuick(it);
      if (slide) C.goQuick(slide);
      return true;
    }
    function showBlank(m) {
      const k = kindOf(m), r = k === 'img' && C.getMedia ? C.getMedia(rid(m.m, m.mn)) : null;
      if (r && api.mediaItem) { C.projectQuick(api.mediaItem(r)); return true; }
      C.flags = k === 'clear' ? { black: false, clear: true, logo: false } : { black: false, clear: false, logo: true };
      C.changed(true);
      return true;
    }
    const showMark = (id, m) => (m.s >= 0 ? show(id, m.s) : showBlank(m));
    function currentSlide(id) {
      const cur = C.cursor, it = cur && C.list()[cur.item];
      return it && it.meta && it.meta.songId === songKey(id) ? cur.slide : null;
    }

    // ---------- Datos ----------
    function cleanMarks(marks) {
      const out = [];
      marks.slice().sort((a, b) => a.t - b.t).forEach((m) => {
        const c = { t: r2(Math.max(0, Number(m.t) || 0)), s: Number(m.s) };
        if (!(c.s >= 0)) { c.s = -1; const k = m.m ? 'img' : m.k === 'clear' ? 'clear' : 'logo'; c.k = k === 'img' ? 'logo' : k; if (m.m) { c.m = m.m; if (m.mn) c.mn = String(m.mn).slice(0, 80); } if (m.name) c.name = String(m.name).slice(0, 30); }
        if (out.length && out[out.length - 1].t === c.t) out.pop();      // dos cortes en el mismo segundo: gana el último
        out.push(c);
      });
      return out;
    }
    const markIndexAt = (marks, t) => { for (let i = marks.length - 1; i >= 0; i--) if (marks[i].t <= t) return i; return -1; };
    const isEmpty = (d) => !d || (!d.marks.length && !d.bg && !(d.mode === 'video' && d.video && d.video.m));

    function syncBgs() {
      const m = {};
      Object.keys(cfg.songs).forEach((id) => { const b = cfg.songs[id] && cfg.songs[id].bg; if (b && (b.mediaId || b.preset)) m[songKey(id)] = b.mediaId ? Object.assign({}, b, { mediaId: rid(b.mediaId, b.mn) }) : b; });
      C.songBgs = m;
    }
    function persist(id) {
      saveCfg(cfg); syncBgs();
      if (!api.saveRemote || !id) return;
      clearTimeout(saveT[id]);                                              // un solo envío cuando se deja de mover (no uno por cada tecla)
      saveT[id] = setTimeout(() => {
        const data = cfg.songs[id] || null;
        Promise.resolve().then(() => api.saveRemote(id, data)).catch((e) => {
          if (Date.now() - errAt > 15000) { errAt = Date.now(); say('Se guardó en este equipo, pero no en Google Sheets: ' + ((e && e.message) || 'sin conexión'), 'error'); }
        });
      }, 1200);
    }
    /** Cambia datos de una canción (marks, bg, mode, video) y la guarda */
    function setData(id, patch) {
      const old = cfg.songs[id] || { n: 0, marks: [] };
      const d = Object.assign({}, old, patch);
      if (patch.marks) d.marks = cleanMarks(patch.marks);
      d.n = slidesOfId(id).length || old.n || 0;
      d.at = Date.now();
      if (isEmpty(d)) delete cfg.songs[id]; else cfg.songs[id] = d;
      applied = null; prevIdx = null; persist(id);
      if (patch.bg !== undefined && C.publish) C.publish();
      emit();
    }
    const setMarks = (id, marks) => setData(id, { marks });

    // ---------- Grabar tapeando ----------
    function startRec() {
      const q = seq();
      if (!q || !q.id) { say('Primero carga una canción en la secuencia (pestaña Herramientas).', 'error'); return false; }
      if (!itemOf(q.id)) { say('No encuentro esa canción en la biblioteca para proyectarla.', 'error'); return false; }
      show(q.id, 0);
      rec = { id: q.id, marks: [], lastKey: null, started: false };
      if (offChange) offChange();
      offChange = C.onChange(onProjection);
      say('Grabando: dale play a la secuencia y pasa las diapositivas. Después afinas los cortes en el editor.');
      return true;
    }
    function onProjection() {
      if (!rec) return;
      const q = seq();
      if (!q || q.id !== rec.id || !q.playing) return;
      const s = currentSlide(rec.id);
      if (s == null || String(s) === rec.lastKey) return;
      rec.lastKey = String(s);
      rec.marks.push({ t: r2(Math.max(0, q.pos - cfg.reaction)), s });
      emit();
    }
    function stopRec(saveIt) {
      if (!rec) return false;
      if (offChange) { offChange(); offChange = null; }
      const r = rec; rec = null; applied = null;
      if (saveIt && r.marks.length) { setMarks(r.id, r.marks); say('Cortes guardados (' + cfg.songs[r.id].marks.length + '). Afínalos en el editor si hace falta.'); }
      else if (saveIt) say('No se anotó ningún cambio. Dale play a la secuencia y pasa las diapositivas mientras graba.', 'error');
      else say('Grabación cancelada.');
      emit();
      return true;
    }

    // ---------- Editar la línea de tiempo ----------
    function cutHere(kind) {
      const q = seq();
      if (!q || !q.id) { say('Carga una canción en la secuencia.', 'error'); return; }
      const d = cfg.songs[q.id], marks = d ? d.marks.map((m) => Object.assign({}, m)) : [], n = slidesOfId(q.id).length, pos = r2(cfg.snap ? snapT(q.id, q.pos, 'beat') : q.pos);
      const idx = markIndexAt(marks, pos);
      let nu;
      if (kind === 'blank') nu = { t: pos, s: -1, k: 'clear' };
      else {
        let prev = -1;
        for (let i = idx; i >= 0; i--) if (marks[i].s >= 0) { prev = marks[i].s; break; }
        nu = { t: pos, s: Math.min(Math.max(0, n - 1), prev + 1) };
      }
      if (!marks.length && pos > 0.3) marks.push({ t: 0, s: -1, k: 'clear' });          // lo de antes del primer corte: sin letra
      marks.push(nu);
      setMarks(q.id, marks);
    }
    function spread() {
      const q = seq();
      if (!q || !q.id || !q.dur) { say('Carga una canción en la secuencia y espera a que esté lista.', 'error'); return; }
      const n = slidesOfId(q.id).length;
      if (!n) { say('Esa canción no tiene diapositivas.', 'error'); return; }
      setMarks(q.id, Array.from({ length: n }, (_, i) => ({ t: r2(i * q.dur / n), s: i })));
      say('Reparto parejo listo. Ahora ajusta cada corte (muévelos en la barra o cambia el tiempo).');
    }
    function editMark(id, i, patch) {
      const d = cfg.songs[id]; if (!d || !d.marks[i]) return;
      const marks = d.marks.map((m) => Object.assign({}, m)), m = marks[i];
      if ('t' in patch) m.t = Math.max(0, Number(patch.t) || 0);
      if ('end' in patch) { if (marks[i + 1]) marks[i + 1].t = Math.max(m.t + 0.05, Number(patch.end) || 0); }
      if ('content' in patch) {                       // 's:3' | 'clear' | 'logo' | 'img:<id>'
        const c = String(patch.content);
        delete m.m; delete m.mn;
        if (c.indexOf('s:') === 0) { m.s = Number(c.slice(2)); delete m.k; delete m.name; }
        else if (c.indexOf('img:') === 0) { m.s = -1; m.k = 'logo'; m.m = c.slice(4); m.mn = mname(m.m); }
        else { m.s = -1; m.k = c === 'clear' ? 'clear' : 'logo'; }
      }
      if ('name' in patch) m.name = String(patch.name || '').slice(0, 30);
      setMarks(id, marks);
    }
    const delMark = (id, i) => { const d = cfg.songs[id]; if (!d) return; const marks = d.marks.slice(); marks.splice(i, 1); setMarks(id, marks); };
    /** Mueve todos los cortes al clic más cercano */
    function snapAll() {
      const q = seq(); const d = q && cfg.songs[q.id];
      if (!d || !d.marks.length) { say('Esta canción no tiene cortes.', 'error'); return; }
      if (!gridInfo()) { say('No se detectó una pista de click en esta secuencia.', 'error'); return; }
      setMarks(q.id, d.marks.map((m) => Object.assign({}, m, { t: snapT(q.id, m.t, 'beat') })));
      say('Cortes ajustados al click.');
    }
    function clearMarks(id) {
      id = id || (seq() && seq().id); if (!id) return;
      delete cfg.songs[id]; delete warned[id]; applied = null; persist(id); emit();
    }

    // ---------- Saltar en vivo ----------
    function sections(id) {
      const d = cfg.songs[id];
      if (!d) return [];
      const seen = new Map();
      d.marks.forEach((m) => { const n = secName(id, m); if (n && !seen.has(n)) seen.set(n, m.t); });
      return [...seen.entries()].map(([name, first]) => ({ name, first })).sort((a, b) => a.first - b.first);
    }
    /** Muestra la parte de destino cuando el audio ya saltó (o está por saltar) */
    function showLanded(id, d, m) {
      const q = seq();
      if (!q || q.id !== id || Math.abs(q.pos - m.t) > 4) return;      // solo si la secuencia de verdad está ahí (el salto pudo cancelarse)
      if (d.mode !== 'video') showMark(id, m);
      applied = { id, idx: d.marks.indexOf(m) }; prevIdx = applied.idx;
    }
    function jump(name, fromQueue) {
      const q = seq();
      if (!q || !q.id || !q.ready) { say('No hay secuencia lista.', 'error'); return false; }
      const d = cfg.songs[q.id];
      if (!d) { say('Esta canción no tiene tiempos.', 'error'); return false; }
      const m = pickTarget(d, q.id, name, q.pos);
      if (!m) { say('«' + name + '» no tiene tiempo marcado.', 'error'); return false; }
      if (!MT() || !MT().seek) return false;
      const g = gridInfo(), bpb = bpbOf(q.id), to = g ? MT().snap(m.t, 'bar', bpb) : m.t;     // el destino cae en el 1 del compás
      const idxNow = markIndexAt(d.marks, q.pos + cfg.lead);
      // Con la secuencia sonando: sale en el próximo compás y cae en el 1 de la otra parte, sin hueco (el click sigue parejo)
      if (!fromQueue && q.playing && g && cfg.jumpMode === 'bar' && MT().jumpAt) {
        const from = MT().nextBar(q.pos + 0.35, bpb);
        if (from != null && from < q.dur - 1 && MT().jumpAt(from, to)) {
          guideHold(q.id, d, idxNow, name); guideRelease((from - q.pos) * 1000 + 2500);
          setTimeout(() => showLanded(q.id, d, m), Math.max(0, (from - q.pos - cfg.lead) * 1000));
          say('Saltará a «' + name + '» en el próximo compás (en ' + (from - q.pos).toFixed(1) + ' s)');
          emit();
          return true;
        }
      }
      // Al instante (o sin click detectado): la secuencia reanuda a los ~0.15 s
      MT().seek(to);
      if (!fromQueue) { guideHold(q.id, d, idxNow, name); guideRelease(3000); }
      showLanded(q.id, d, m);
      lastPos = to;
      if (!fromQueue) say('Saltó a «' + name + '» (' + fmt(to) + ')' + (g ? '' : ' · sin click detectado: no se alinea al compás'));
      emit();
      return true;
    }
    function jumpAfter(name) {
      const q = seq(), d = q && q.id ? cfg.songs[q.id] : null;
      queued = name && q && q.id ? { id: q.id, name } : null;
      if (queued && d) guideHold(q.id, d, markIndexAt(d.marks, q.pos + cfg.lead), name);
      else guideRelease(0);
      say(queued ? 'Al terminar esta parte irá a «' + name + '».' : 'Salto cancelado.');
      emit();
    }

    // ---------- Seguir ----------
    function clearLive() {
      applied = null; prevIdx = null;
      if (guideOn) guideRelease(0);
      if (stageOn && C.setStage) { C.setStage(null); stageOn = false; }
      if (vsOn && C.setVideoSync) { C.setVideoSync(null); vsOn = false; vs = null; }
    }
    function stageFor(id, d, pos, videoMode) {
      if (!C.setStage) return;
      const lead = cfg.stageLead;
      if (!(lead > 0) && !videoMode) { if (stageOn) { C.setStage(null); stageOn = false; } return; }
      const i = markIndexAt(d.marks, pos + cfg.lead + lead);
      if (i < 0) { if (stageOn) { C.setStage(null); stageOn = false; } return; }
      const m = d.marks[i], sl = slidesOfId(id);
      C.setStage(m.s >= 0 ? { slide: sl[m.s] || null, next: sl[m.s + 1] || null } : { slide: null, next: null, name: m.name || (kindOf(m) === 'img' ? 'Imagen' : '') });
      stageOn = true;
    }
    function videoFor(q, d) {
      if (!C.setVideoSync) return;
      const now = Date.now(), pos = q.pos + (Number(d.video.off) || 0), vid = rid(d.video.m, d.video.mn);
      const exp = vs ? vs.pos + (vs.playing ? (now - vs.ts) / 1000 : 0) : 0;
      if (!vs || vs.m !== vid || vs.playing !== q.playing || Math.abs(pos - exp) > 0.35 || now - vs.ts > 3000) {
        vs = { m: vid, pos, playing: !!q.playing, ts: now, fit: d.video.fit || 'contain' };
        C.setVideoSync(vs); vsOn = true;
      }
    }
    function followTick(q) {
      const d = q && q.id ? cfg.songs[q.id] : null;
      if (!q || !q.ready || !d) { clearLive(); return; }
      const videoMode = d.mode === 'video' && d.video && d.video.m;
      if (videoMode) videoFor(q, d); else if (vsOn) { C.setVideoSync(null); vsOn = false; vs = null; }
      if (!d.marks.length) { if (stageOn) { C.setStage(null); stageOn = false; } return; }
      const n = slidesOfId(q.id).length;
      if (n && d.n && n !== d.n) {
        if (!warned[q.id]) { warned[q.id] = true; say('Los tiempos de esta canción se hicieron con ' + d.n + ' diapositivas y ahora tiene ' + n + '. Revisa los cortes en el editor.', 'error'); }
        return;
      }
      const idx = markIndexAt(d.marks, q.pos + cfg.lead);
      const natural = q.playing && Math.abs(q.pos - lastPos) < 0.6;
      lastPos = q.pos;
      if (idx >= 0 && queued && queued.id === q.id && q.playing && MT() && MT().jumpAt && gridInfo()) {
        // Salto armado: se programa unos instantes ANTES del cambio de parte para que caiga exacto en el compás
        const cur = secName(q.id, d.marks[idx]);
        let k = idx + 1;
        while (k < d.marks.length && secName(q.id, d.marks[k]) === cur) k++;
        if (k < d.marks.length) {
          const bpb = bpbOf(q.id), from = MT().snap(d.marks[k].t, 'bar', bpb), until = from - q.pos;
          if (until < 0.7 && until > 0.06) {
            const tm = pickTarget(d, q.id, queued.name, from);
            if (tm && MT().jumpAt(from, MT().snap(tm.t, 'bar', bpb))) {
              const name = queued.name; queued = null; prevIdx = idx;
              guideRelease(until * 1000 + 2500);
              setTimeout(() => showLanded(q.id, d, tm), Math.max(0, (until - cfg.lead) * 1000));
              say('Volverá a «' + name + '» sin perder el compás.');
              return;
            }
          }
        }
      }
      if (idx >= 0 && queued && queued.id === q.id && natural && prevIdx != null && idx > prevIdx &&
        secName(q.id, d.marks[idx]) !== secName(q.id, d.marks[prevIdx])) {
        const name = queued.name; queued = null;
        if (jump(name, true)) { say('Volvió a «' + name + '».'); return; }
      }
      prevIdx = idx;
      stageFor(q.id, d, q.pos, videoMode);
      if (videoMode || idx < 0) return;
      if (applied && applied.id === q.id && applied.idx === idx) return;
      if (showMark(q.id, d.marks[idx])) applied = { id: q.id, idx };
    }
    function tick() {
      const q = seq();
      if (rec) {
        if (q && q.id !== rec.id) { stopRec(false); return; }
        if (q && q.playing && !rec.started) {
          rec.started = true;
          const s = currentSlide(rec.id);
          if (s != null) { rec.marks.push({ t: r2(q.pos), s }); rec.lastKey = String(s); emit(); }
        }
        return;
      }
      const mn = mlist().length;
      if (mn !== lastMediaN) { lastMediaN = mn; syncBgs(); if (C.publish) C.publish(); }
      if (cfg.follow) followTick(q); else clearLive();
    }
    let lastMediaN = -1;
    syncBgs();
    tk = ticker(tick, 80); tk.start();

    // ---------- Estado y ajustes ----------
    function status() {
      const q = seq(), d = q && q.id ? cfg.songs[q.id] : null;
      const n = q && q.id ? slidesOfId(q.id).length : 0;
      return {
        follow: !!cfg.follow, lead: cfg.lead, stageLead: cfg.stageLead, reaction: cfg.reaction,
        rec: rec ? { count: rec.marks.length, started: rec.started } : null,
        seq: q && q.id ? { id: q.id, title: q.title, playing: q.playing, pos: q.pos, ready: q.ready, dur: q.dur } : null,
        jumpMode: cfg.jumpMode, snap: cfg.snap, muteGuide: cfg.muteGuide, grid: gridInfo(), hasGuide: !!(MT() && MT().hasGuide && MT().hasGuide()),
        data: d || null, n, linked: n > 0, outdated: !!(d && n && d.n && d.n !== n), queued: queued && q && queued.id === q.id ? queued.name : ''
      };
    }
    function brief() {
      const s = status();
      const sec = s.seq && s.data ? sections(s.seq.id).slice(0, 10).map((x) => clip(x.name, 14)) : [];
      return { f: s.follow ? 1 : 0, r: s.rec ? 1 : 0, c: s.rec ? s.rec.count : 0, m: s.data ? s.data.marks.length : 0, ok: s.data && !s.outdated ? 1 : 0, l: s.linked ? 1 : 0, sec, q: clip(s.queued, 14), msg: Date.now() - msgAt < 8000 ? msg.slice(0, 90) : '' };
    }
    function setFollow(on) {
      if (rec) stopRec(true);
      cfg.follow = !!on; applied = null; prevIdx = null; saveCfg(cfg);
      if (on) {
        const s = status();
        if (!s.seq) say('Activado. Carga una canción en la secuencia para que las letras la sigan.');
        else if (!s.data) say('Esta canción todavía no tiene tiempos: ábrelos en el editor.', 'error');
      }
      emit();
    }
    const setNum = (k, max) => (v) => { cfg[k] = Math.max(0, Math.min(max, Number(v) || 0)); saveCfg(cfg); emit(); };
    const setOpt = (k, v) => { cfg[k] = v; saveCfg(cfg); emit(); };
    const setLead = setNum('lead', 1.5), setStageLead = setNum('stageLead', 8), setReaction = setNum('reaction', 1.5);
    const exportData = () => JSON.stringify({ app: 'alabanza-seqsync', version: 3, songs: cfg.songs }, null, 1);
    function importData(text) {
      let j; try { j = JSON.parse(text); } catch (e) { say('El archivo no es válido.', 'error'); return 0; }
      const songs = j && j.songs; if (!songs || typeof songs !== 'object') { say('El archivo no trae tiempos.', 'error'); return 0; }
      let n = 0;
      Object.keys(songs).forEach((id) => { const d = songs[id]; if (d && Array.isArray(d.marks)) { cfg.songs[id] = Object.assign({}, d, { marks: cleanMarks(d.marks), at: d.at || Date.now() }); persist(id); n++; } });
      say(n + ' canción(es) importadas.'); emit(); return n;
    }
    function pullRemote() {
      if (!api.loadRemote) return Promise.resolve(0);
      return Promise.resolve(api.loadRemote()).then((map) => {
        let n = 0;
        Object.keys(map || {}).forEach((id) => { const r = map[id], l = cfg.songs[id]; if (r && Array.isArray(r.marks) && (!l || (r.at || 0) > (l.at || 0))) { cfg.songs[id] = r; n++; } });
        if (n) { saveCfg(cfg); syncBgs(); applied = null; emit(); if (C.publish) C.publish(); }
        return n;
      }).catch(() => 0);
    }

    // ---------- Editor de tiempos (ventana) ----------
    let dlg = null, dlgIv = null;
    const STYLE = '#sq-dlg{width:min(980px,96vw);max-height:94vh;padding:0;border:1px solid var(--line-2,#444);border-radius:14px;background:var(--bg,#111);color:var(--fg,#eee)}' +
      '#sq-dlg::backdrop{background:rgba(0,0,0,.6)}#sq-dlg .sqd{display:flex;flex-direction:column;gap:10px;padding:14px;max-height:94vh;overflow:auto}' +
      '#sq-dlg .sqr{display:flex;gap:8px;align-items:center;flex-wrap:wrap}#sq-dlg h3{margin:0;font-size:16px}' +
      '#sq-bar{position:relative;height:64px;border-radius:8px;background:#000;border:1px solid var(--line-2,#444);overflow:hidden;cursor:pointer;touch-action:none}' +
      '#sq-bar .sg{position:absolute;top:0;bottom:0;border-right:1px solid rgba(0,0,0,.6);overflow:hidden;color:#fff;font-size:11px;padding:4px 6px;white-space:nowrap;box-sizing:border-box}' +
      '#sq-bar .sg.cur{outline:2px solid #fff;outline-offset:-2px}#sq-ph{position:absolute;top:0;bottom:0;width:2px;background:#e5484d;pointer-events:none;box-shadow:0 0 4px #e5484d}' +
      '#sq-rows{display:flex;flex-direction:column;gap:6px}#sq-rows .rw{display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:6px 8px;border:1px solid var(--line,#333);border-left:6px solid var(--c,#666);border-radius:8px}' +
      '#sq-rows .rw.cur{background:var(--s2,#222)}#sq-rows .rw select{flex:1 1 220px;min-width:0}#sq-rows .rw input[type=number]{width:84px}' +
      '#sq-dlg .sqt{font-variant-numeric:tabular-nums;font-weight:700;min-width:130px}#sq-dlg small{opacity:.7}';

    function openEditor() {
      if (!dlg) {
        const st = document.createElement('style'); st.textContent = STYLE; document.head.appendChild(st);
        dlg = document.createElement('dialog'); dlg.id = 'sq-dlg';
        dlg.innerHTML = '<div class="sqd">' +
          '<div class="sqr"><h3 id="sqd-title" style="flex:1">Editor de tiempos</h3><button class="pj-btn sm" id="sqd-close" type="button">Cerrar ✕</button></div>' +
          '<div class="sqr"><button class="pj-btn sm" id="sqd-b5" type="button">⏪ 5 s</button><button class="pj-btn sm primary" id="sqd-play" type="button">▶ Play</button><button class="pj-btn sm" id="sqd-f5" type="button">5 s ⏩</button>' +
          '<span class="sqt" id="sqd-time">0:00.0 / 0:00.0</span><span style="flex:1"></span>' +
          '<button class="pj-btn sm primary" id="sqd-cut" type="button" title="Atajo: C">✂ Cortar aquí</button><button class="pj-btn sm" id="sqd-blank" type="button" title="Atajo: B">Sin letra aquí</button></div>' +
          '<div class="sqr"><label><input type="checkbox" id="sqd-snap"> Imán al click</label><button class="pj-btn sm" id="sqd-snapall" type="button">Ajustar todos al click</button><small id="sqd-grid"></small></div>' +
          '<div id="sq-bar" role="slider" aria-label="Línea de tiempo"></div>' +
          '<small>Toca la barra para mover la secuencia. «Cortar aquí» parte el tramo y el nuevo trozo toma la siguiente diapositiva. Cada tramo dura hasta el siguiente corte. Atajos: Espacio, C, B.</small>' +
          '<div class="sqr"><button class="pj-btn sm" id="sqd-spread" type="button">Repartir las diapositivas parejo (borrador)</button><button class="pj-btn sm danger" id="sqd-clear" type="button">Borrar todos los cortes</button></div>' +
          '<div id="sq-rows"></div>' +
          '<div class="pj-h">Esta canción: fondo y video</div>' +
          '<div class="sqr"><label>Fondo <select class="pj-in" id="sqd-bg"></select></label></div>' +
          '<div class="sqr"><label><input type="radio" name="sqd-mode" value="slides"> Letras en diapositivas</label><label><input type="radio" name="sqd-mode" value="video"> Video con la secuencia</label>' +
          '<select class="pj-in" id="sqd-video" style="flex:1 1 200px"></select>' +
          '<label>Ajuste <input class="pj-in sm" id="sqd-voff" type="number" step="0.1" style="width:80px"> s</label></div>' +
          '<small>Video: en la pantalla se ve solo el video (sin su audio; suena la secuencia). «Ajuste» lo adelanta (+) o atrasa (−) si no cae justo. Las letras, si hay cortes, siguen yendo al escenario de los músicos.</small>' +
          '</div>';
        document.body.appendChild(dlg);
        wireEditor();
      }
      if (!dlg.open) dlg.showModal();
      lastRowsSig = '';
      paintEditor(true);
      clearInterval(dlgIv); dlgIv = setInterval(() => { if (dlg.open) paintEditor(false); else clearInterval(dlgIv); }, 120);
    }
    let lastRowsSig = '';
    const $d = (id) => dlg.querySelector('#' + id);
    function wireEditor() {
      $d('sqd-close').onclick = () => dlg.close();
      $d('sqd-play').onclick = () => { const q = seq(); if (!q || !MT()) return; if (q.playing) MT().pause(); else MT().play(); };
      $d('sqd-b5').onclick = () => { const q = seq(); if (q && MT()) MT().seek(Math.max(0, q.pos - 5)); };
      $d('sqd-f5').onclick = () => { const q = seq(); if (q && MT()) MT().seek(q.pos + 5); };
      $d('sqd-snap').onchange = (e) => setOpt('snap', e.target.checked);
      $d('sqd-snapall').onclick = snapAll;
      $d('sqd-cut').onclick = () => cutHere('slide');
      $d('sqd-blank').onclick = () => cutHere('blank');
      $d('sqd-spread').onclick = () => { const q = seq(); if (q && cfg.songs[q.id] && cfg.songs[q.id].marks.length && !confirm('Esto reemplaza los cortes actuales. ¿Continuar?')) return; spread(); };
      $d('sqd-clear').onclick = () => { if (confirm('¿Borrar todos los cortes de esta canción?')) { const q = seq(); if (q) setMarks(q.id, []); } };
      const bar = $d('sq-bar');
      const seekTo = (e) => { const q = seq(); if (!q || !q.dur || !MT()) return; const r = bar.getBoundingClientRect(); MT().seek(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * q.dur); };
      let dragging = false;
      bar.addEventListener('pointerdown', (e) => { dragging = true; try { bar.setPointerCapture(e.pointerId); } catch (x) { /* noop */ } seekTo(e); });
      bar.addEventListener('pointermove', (e) => { if (dragging) seekTo(e); });
      ['pointerup', 'pointercancel'].forEach((t) => bar.addEventListener(t, () => { dragging = false; }));
      const rows = $d('sq-rows');
      rows.addEventListener('change', (e) => {
        const q = seq(), t = e.target, i = Number(t.dataset.i); if (!q || t.dataset.f == null) return;
        if (t.dataset.f === 'content') editMark(q.id, i, { content: t.value });
        else if (t.dataset.f === 't') editMark(q.id, i, { t: t.value });
        else if (t.dataset.f === 'e') editMark(q.id, i, { end: t.value });
        else if (t.dataset.f === 'name') editMark(q.id, i, { name: t.value });
      });
      rows.addEventListener('click', (e) => {
        const q = seq(), b = e.target.closest('button'); if (!q || !b) return;
        const i = Number(b.dataset.i), d = cfg.songs[q.id]; if (!d) return;
        if (b.dataset.act === 'del') delMark(q.id, i);
        else if (b.dataset.act === 'here') editMark(q.id, i, { t: cfg.snap ? snapT(q.id, q.pos, 'beat') : q.pos });
        else if (b.dataset.act === 'hereE') editMark(q.id, i, { end: cfg.snap ? snapT(q.id, q.pos, 'beat') : q.pos });
        else if (b.dataset.act === 'play' && MT()) { MT().seek(Math.max(0, d.marks[i].t - 2)); MT().play(); }
        else if (b.dataset.act === 'go' && MT()) MT().seek(d.marks[i].t);
      });
      $d('sqd-bg').onchange = (e) => {
        const q = seq(); if (!q) return; const v = e.target.value;
        setData(q.id, { bg: v.indexOf('m:') === 0 ? { mediaId: v.slice(2), mn: mname(v.slice(2)) } : v.indexOf('p:') === 0 ? { preset: v.slice(2) } : null });
      };
      dlg.querySelectorAll('input[name=sqd-mode]').forEach((r) => { r.onchange = () => { const q = seq(); if (q && r.checked) setData(q.id, { mode: r.value }); }; });
      $d('sqd-video').onchange = (e) => {
        const q = seq(); if (!q) return; const d = cfg.songs[q.id], v = e.target.value;
        setData(q.id, { video: v ? { m: v, mn: mname(v), off: d && d.video ? d.video.off || 0 : 0 } : null, mode: v ? 'video' : 'slides' });
      };
      $d('sqd-voff').onchange = (e) => { const q = seq(), d = q && cfg.songs[q.id]; if (d && d.video) setData(q.id, { video: Object.assign({}, d.video, { off: Number(e.target.value) || 0 }) }); };
      dlg.addEventListener('keydown', (e) => {
        if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
        if (e.key === ' ') { e.preventDefault(); $d('sqd-play').click(); }
        else if (e.key === 'c' || e.key === 'C') { e.preventDefault(); cutHere('slide'); }
        else if (e.key === 'b' || e.key === 'B') { e.preventDefault(); cutHere('blank'); }
      });
    }
    /** Fondos animados agrupados: los clásicos y, por color, los de la colección */
    function fxGroups(fx, bgv) {
      const g = {};
      fx.forEach((f) => { const k = f.fondo ? f.col || 'Colección' : 'Clásicos'; (g[k] = g[k] || []).push(f); });
      return Object.keys(g).map((k) => '<optgroup label="Animados · ' + esc(k) + '">' + g[k].map((f) => '<option value="p:' + esc(f.id) + '"' + (bgv === 'p:' + f.id ? ' selected' : '') + '>' + esc(f.name) + '</option>').join('') + '</optgroup>').join('');
    }
    function paintEditor(force) {
      const s = status(), bar = $d('sq-bar');
      $d('sqd-title').textContent = s.seq ? 'Tiempos · ' + (s.seq.title || 'Canción ' + s.seq.id) : 'Editor de tiempos';
      $d('sqd-play').textContent = s.seq && s.seq.playing ? '⏸ Pausa' : '▶ Play';
      $d('sqd-time').textContent = s.seq ? fmt(s.seq.pos) + ' / ' + fmt(s.seq.dur) : '—';
      const gi = $d('sqd-grid');
      gi.textContent = !s.seq ? '' : s.grid ? '✓ Click detectado: ' + s.grid.beats + ' tiempos, ~' + s.grid.bpm + ' BPM' + (s.grid.accent ? ', con acento en el 1' : ', sin acento (cuenta ' + bpbOf(s.seq.id) + ' por compás)') : '⚠ No hay pista de click: los saltos no se alinean al compás';
      if (document.activeElement !== $d('sqd-snap')) $d('sqd-snap').checked = !!s.snap;
      const dur = s.seq && s.seq.dur ? s.seq.dur : 0, marks = s.data ? s.data.marks : [];
      const sl = s.seq ? slidesOfId(s.seq.id) : [], media = api.mediaList ? api.mediaList() : [], fx = api.fxList ? api.fxList() : [];
      const cur = markIndexAt(marks, s.seq ? s.seq.pos : 0);
      const sig = JSON.stringify([s.seq && s.seq.id, dur, marks, sl.length, media.length, s.data && s.data.bg, s.data && s.data.mode, s.data && s.data.video]);
      const busy = dlg.contains(document.activeElement) && /^(INPUT|SELECT)$/.test(document.activeElement.tagName);
      if ((force || sig !== lastRowsSig) && !busy) {
        lastRowsSig = sig;
        const colorOf = (m) => (m.s >= 0 ? (sl[m.s] && sl[m.s].color) || '#3b82f6' : KCOL[kindOf(m)]);
        const textOf = (m) => (m.s >= 0 ? (sl[m.s] ? slideLabel(sl[m.s]) : 'Diap. ' + (m.s + 1)) : (m.name || KINDS[kindOf(m)]));
        bar.innerHTML = dur ? marks.map((m, i) => {
          const end = marks[i + 1] ? marks[i + 1].t : dur;
          return '<div class="sg" data-i="' + i + '" style="left:' + (m.t / dur * 100) + '%;width:' + Math.max(0.2, (end - m.t) / dur * 100) + '%;background:' + colorOf(m) + '" title="' + esc(textOf(m) + ' · ' + fmt(m.t) + ' – ' + fmt(end)) + '">' + esc(textOf(m)) + '</div>';
        }).join('') + '<div id="sq-ph"></div>' : '<div style="padding:20px;opacity:.7">Carga una canción en la secuencia (Herramientas → Secuencia) y espera a que esté lista.</div>';
        const opts = (m) => {
          let h = '<optgroup label="Diapositivas">' + sl.map((x, k) => '<option value="s:' + k + '"' + (m.s === k ? ' selected' : '') + '>' + esc(slideLabel(x) + ' · ' + clip(String(x.text || '').replace(/\s+/g, ' '), 22)) + '</option>').join('') + '</optgroup>';
          h += '<optgroup label="Sin letra"><option value="clear"' + (m.s < 0 && kindOf(m) === 'clear' ? ' selected' : '') + '>Texto limpio (solo el fondo)</option><option value="logo"' + (m.s < 0 && kindOf(m) === 'logo' ? ' selected' : '') + '>Logo</option>' +
            media.filter((x) => x.kind !== 'video').map((x) => '<option value="img:' + esc(x.id) + '"' + (rid(m.m, m.mn) === x.id ? ' selected' : '') + '>Imagen: ' + esc(clip(x.name, 26)) + '</option>').join('') + '</optgroup>';
          return h;
        };
        $d('sq-rows').innerHTML = marks.length ? marks.map((m, i) => {
          const end = marks[i + 1] ? marks[i + 1].t : null;
          return '<div class="rw" data-r="' + i + '" style="--c:' + colorOf(m) + '"><select class="pj-in sm" data-f="content" data-i="' + i + '">' + opts(m) + '</select>' +
            (m.s < 0 ? '<input class="pj-in sm" data-f="name" data-i="' + i + '" value="' + esc(m.name || '') + '" maxlength="30" placeholder="Nombre (Intro…)" style="width:130px">' : '') +
            '<label>De <input class="pj-in sm" type="number" step="0.1" min="0" data-f="t" data-i="' + i + '" value="' + m.t + '"></label><button class="pj-btn sm" data-act="here" data-i="' + i + '" title="Poner el inicio donde está la secuencia">⏱</button>' +
            '<label>a <input class="pj-in sm" type="number" step="0.1" min="0" data-f="e" data-i="' + i + '" value="' + (end == null ? r2(dur) : end) + '"' + (end == null ? ' disabled' : '') + '></label>' + (end == null ? '' : '<button class="pj-btn sm" data-act="hereE" data-i="' + i + '" title="Poner el final donde está la secuencia">⏱</button>') +
            '<button class="pj-btn sm" data-act="go" data-i="' + i + '" title="Mover la secuencia al inicio de este tramo">↦</button><button class="pj-btn sm" data-act="play" data-i="' + i + '" title="Escuchar desde 2 s antes">▶</button>' +
            '<button class="pj-btn sm" data-act="del" data-i="' + i + '" aria-label="Quitar este corte">✕</button></div>';
        }).join('') : '<div class="pj-empty">Aún no hay cortes. Mueve la secuencia a donde empieza la primera diapositiva y toca «Cortar aquí», o usa «Repartir parejo» para empezar con un borrador.</div>';
        const bgv = s.data && s.data.bg ? (s.data.bg.mediaId ? 'm:' + rid(s.data.bg.mediaId, s.data.bg.mn) : s.data.bg.preset ? 'p:' + s.data.bg.preset : '') : '';
        $d('sqd-bg').innerHTML = '<option value="">Fondo general (el de Ajustes)</option>' + fxGroups(fx, bgv) +
          '<optgroup label="Media">' + media.map((x) => '<option value="m:' + esc(x.id) + '"' + (bgv === 'm:' + x.id ? ' selected' : '') + '>' + (x.kind === 'video' ? '🎞 ' : '🖼 ') + esc(clip(x.name, 28)) + '</option>').join('') + '</optgroup>';
        const vid = s.data && s.data.video ? rid(s.data.video.m, s.data.video.mn) : '';
        $d('sqd-video').innerHTML = '<option value="">— Sin video —</option>' + media.filter((x) => x.kind === 'video').map((x) => '<option value="' + esc(x.id) + '"' + (vid === x.id ? ' selected' : '') + '>🎞 ' + esc(clip(x.name, 30)) + '</option>').join('');
        $d('sqd-voff').value = s.data && s.data.video ? s.data.video.off || 0 : 0;
        dlg.querySelectorAll('input[name=sqd-mode]').forEach((r) => { r.checked = r.value === ((s.data && s.data.mode) || 'slides'); });
      }
      const ph = dlg.querySelector('#sq-ph');
      if (ph && dur) ph.style.left = (Math.min(1, s.seq.pos / dur) * 100) + '%';
      bar.querySelectorAll('.sg').forEach((el) => el.classList.toggle('cur', Number(el.dataset.i) === cur));
      dlg.querySelectorAll('#sq-rows .rw').forEach((el) => el.classList.toggle('cur', Number(el.dataset.r) === cur));
    }

    // ---------- Panel de la consola (pestaña «Secuencia») ----------
    function mount(el) {
      el.innerHTML =
        '<p class="pj-help" id="sq-line" style="margin-top:0"></p>' +
        '<label class="pj-chk"><input type="checkbox" id="sq-follow"> Las letras siguen a la secuencia</label>' +
        '<div class="pj-row" style="margin-top:8px"><button class="pj-btn sm primary" id="sq-edit" type="button">🎞 Abrir editor de tiempos</button></div>' +
        '<div class="pj-h">Ir a (en vivo)</div><div class="pj-row" id="sq-go" style="flex-wrap:wrap"></div>' +
        '<div class="pj-row"><select class="pj-in" id="sq-after" aria-label="Al terminar esta parte ir a"></select></div>' +
        '<div class="pj-h">Al saltar</div>' +
        '<div class="pj-row"><select class="pj-in" id="sq-jm" aria-label="Cuándo salta"><option value="bar">En el próximo compás (sigue parejo con el click)</option><option value="now">Al instante</option></select></div>' +
        '<label class="pj-chk"><input type="checkbox" id="sq-mg"> Silenciar la guía si salto a otra parte</label>' +
        '<p class="pj-help" id="sq-gridinfo"></p>' +
        '<div class="pj-h">Tiempos</div>' +
        '<label class="pj-inl">Adelanto (pantalla) <input type="range" id="sq-lead" min="0" max="150" value="25"> <output id="sq-lead-v">0.25 s</output></label>' +
        '<label class="pj-inl">Adelanto extra (músicos) <input type="range" id="sq-stage" min="0" max="800" value="0"> <output id="sq-stage-v">0 s</output></label>' +
        '<label class="pj-inl">Reacción al grabar <input type="range" id="sq-react" min="0" max="150" value="30"> <output id="sq-react-v">0.30 s</output></label>' +
        '<p class="pj-help">Adelanto: la letra aparece un poco antes del corte. Músicos: el escenario va ese tiempo extra más adelantado. Reacción: se resta al grabar tapeando.</p>' +
        '<details><summary>Grabar tapeando (otra forma)</summary><div class="pj-row" style="margin-top:6px"><button class="pj-btn sm primary" id="sq-rec" type="button">● Grabar</button>' +
        '<button class="pj-btn sm" id="sq-save" type="button" hidden>■ Terminar y guardar</button><button class="pj-btn sm" id="sq-cancel" type="button" hidden>Cancelar</button></div>' +
        '<p class="pj-help" id="sq-help"></p></details>' +
        '<div class="pj-row" style="margin-top:8px"><button class="pj-btn sm" id="sq-exp" type="button">Exportar tiempos</button><button class="pj-btn sm" id="sq-imp" type="button">Importar…</button><input id="sq-imp-file" type="file" accept=".json,application/json" hidden></div>' +
        '<p class="pj-help">Los tiempos se guardan en Google Sheets (con el modo administrador activo) y se cargan solos en otras computadoras. Funciona con canciones de la <b>biblioteca</b>.</p>';
      const $ = (id) => el.querySelector('#' + id);
      $('sq-follow').onchange = (e) => setFollow(e.target.checked);
      $('sq-edit').onclick = openEditor;
      $('sq-jm').onchange = (e) => setOpt('jumpMode', e.target.value);
      $('sq-mg').onchange = (e) => setOpt('muteGuide', e.target.checked);
      $('sq-lead').oninput = (e) => setLead(Number(e.target.value) / 100);
      $('sq-stage').oninput = (e) => setStageLead(Number(e.target.value) / 100);
      $('sq-react').oninput = (e) => setReaction(Number(e.target.value) / 100);
      $('sq-rec').onclick = () => startRec();
      $('sq-save').onclick = () => stopRec(true);
      $('sq-cancel').onclick = () => stopRec(false);
      $('sq-go').addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) jump(b.dataset.go); });
      $('sq-after').onchange = (e) => jumpAfter(e.target.value);
      $('sq-exp').onclick = () => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([exportData()], { type: 'application/json' })); a.download = 'tiempos-secuencias.json';
        document.body.appendChild(a); a.click(); a.remove();
      };
      $('sq-imp').onclick = () => $('sq-imp-file').click();
      $('sq-imp-file').onchange = (e) => { const f = e.target.files[0]; if (f) f.text().then(importData); e.target.value = ''; };

      let lastSig = '';
      function paint() {
        const s = status(), line = $('sq-line');
        $('sq-follow').checked = s.follow;
        if (document.activeElement !== $('sq-jm')) $('sq-jm').value = s.jumpMode;
        $('sq-mg').checked = !!s.muteGuide;
        $('sq-gridinfo').textContent = !s.seq ? '' : s.grid ? '✓ Click detectado (~' + s.grid.bpm + ' BPM' + (s.grid.accent ? ', acento en el 1' : '') + '): los saltos caen en el compás.' : '⚠ No se detectó pista de click: los saltos no se alinean al compás.';
        $('sq-lead').value = Math.round(s.lead * 100); $('sq-lead-v').textContent = s.lead.toFixed(2) + ' s';
        $('sq-stage').value = Math.round(s.stageLead * 100); $('sq-stage-v').textContent = s.stageLead.toFixed(2) + ' s';
        $('sq-react').value = Math.round(s.reaction * 100); $('sq-react-v').textContent = s.reaction.toFixed(2) + ' s';
        const recOn = !!s.rec;
        $('sq-rec').hidden = recOn; $('sq-save').hidden = !recOn; $('sq-cancel').hidden = !recOn;
        if (!s.seq) line.textContent = '🎵 No hay ninguna canción cargada en la secuencia. Cárgala en Herramientas → Secuencia.';
        else line.textContent = '🎵 ' + (s.seq.title || 'Canción ' + s.seq.id) + (s.seq.playing ? ' · ▶ ' + fmt(s.seq.pos) : '') + ' · ' +
          (recOn ? '● grabando: ' + s.rec.count + ' cambios' : s.data && s.data.marks.length ? (s.outdated ? '⚠ otra división de diapositivas' : '✓ ' + s.data.marks.length + ' cortes') : 'sin tiempos') +
          (s.data && s.data.mode === 'video' ? ' · 🎞 video' : '') + (s.seq && !s.linked ? ' · ⚠ no está en la biblioteca' : '');
        $('sq-help').textContent = recOn
          ? (s.rec.started ? 'Pasa las diapositivas justo cuando empieza cada parte. Al terminar, «Terminar y guardar».' : 'Listo: dale play a la secuencia desde el principio y empieza a pasar las diapositivas.')
          : 'Carga la canción en la secuencia, toca «Grabar», dale play y pasa las diapositivas. Luego afina los cortes en el editor.';
        const secs = s.seq && s.data ? sections(s.seq.id) : [];
        const sig = JSON.stringify([s.seq && s.seq.id, secs.map((x) => x.name), s.queued]);
        const busy = el.contains(document.activeElement) && /^(INPUT|SELECT)$/.test(document.activeElement.tagName) && !/^sq-(follow|lead|stage|react)$/.test(document.activeElement.id);
        if (sig !== lastSig && !busy) {
          lastSig = sig;
          $('sq-go').innerHTML = secs.length ? secs.map((x) => '<button type="button" class="pj-btn sm" data-go="' + esc(x.name) + '">' + esc(x.name) + '</button>').join('') : '<span class="pj-help">Cuando la canción tenga cortes podrás saltar a una parte.</span>';
          $('sq-after').innerHTML = '<option value="">Al terminar esta parte: seguir normal</option>' + secs.map((x) => '<option value="' + esc(x.name) + '"' + (x.name === s.queued ? ' selected' : '') + '>Al terminar esta parte ir a: ' + esc(x.name) + '</option>').join('');
        }
        $('sq-go').querySelectorAll('[data-go]').forEach((b) => b.classList.toggle('primary', b.dataset.go === s.queued));
      }
      paint();
      const iv = setInterval(() => { if (el.isConnected && el.offsetParent !== null) paint(); }, 500);
      listeners.add(paint);
      return { paint, destroy() { clearInterval(iv); listeners.delete(paint); } };
    }

    return {
      status, brief, setFollow, setLead, setStageLead, setReaction, startRec, stopRec, clearMarks, editMark, delMark, cutHere, spread, mount, openEditor,
      sections, jump, jumpAfter, exportData, importData, pullRemote, setData,
      isFollowing: () => !!cfg.follow, isRecording: () => !!rec, marksOf: (id) => (cfg.songs[id] ? cfg.songs[id].marks.slice() : []),
      onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
      destroy() { if (tk) tk.stop(); if (offChange) offChange(); clearLive(); }
    };
  }

  Proy.SeqSync = { create, instance: null };
  if (typeof module !== 'undefined' && module.exports) module.exports = Proy.SeqSync;
})(typeof window !== 'undefined' ? window : globalThis);
