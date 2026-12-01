/**
 * PROY-SEQSYNC.JS - Las diapositivas de la letra siguen a la secuencia (multitrack)
 *
 * Se graban UNA vez los tiempos de cada canción (en qué segundo cambia cada parte) y al darle play a la
 * secuencia la proyección cambia sola.
 *
 *  - Marca = { t: segundo, s: nº de diapositiva }   ó   { t, s: -1, name: 'Intro', m: idImagen? } (parte SIN letra:
 *    muestra el logo, o la imagen elegida, en vez de la letra anterior).
 *  - Grabar: «Grabar tiempos», play, y se pasan las diapositivas como siempre. Se resta un tiempo de reacción (ajustable).
 *  - Editor: cada marca se puede cambiar de diapositiva, mover ±0.5 s, fijar a la posición actual («aquí») o escuchar desde 2 s antes.
 *  - Saltar EN VIVO: «Ir a» una sección (Coro, Intro…) mueve la secuencia a ese segundo y muestra su letra.
 *    «Al terminar esta parte ir a…» deja armado el salto para cuando la sección actual acabe (vuelve al coro sin tocar nada).
 *  - Escenario: un adelanto extra solo para el monitor de los músicos (api.C.setStage).
 *  - Guardado: localStorage + (si la consola lo conecta) la nube: api.saveRemote(id, data) / api.loadRemote().
 *    También se puede exportar/importar un archivo JSON.
 *
 * api (la pone la consola): { C, itemFor(id), quickFor(id), toast(msg, tipo), mediaList(), mediaItem(rec), saveRemote?, loadRemote? }
 */
(function (root) {
  'use strict';

  const Proy = root.Proy = root.Proy || {};
  const KEY = 'alabanza.seqsync.v1';
  const DEF = { follow: false, lead: 0.25, stageLead: 0, reaction: 0.3, songs: {} };
  const r2 = (n) => Math.round(n * 100) / 100;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clip = (s, n) => { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  const fmt = (s) => { s = Math.max(0, Number(s) || 0); const m = Math.floor(s / 60); return m + ':' + (s - m * 60).toFixed(1).padStart(4, '0'); };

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
    let queued = null, prevIdx = null, lastPos = 0, stageOn = false;
    const warned = {}, ncache = {}, listeners = new Set();
    const songKey = (id) => 'lib-' + id;
    const emit = () => listeners.forEach((fn) => { try { fn(); } catch (e) { /* noop */ } });
    const say = (text, type) => { msg = text; msgAt = Date.now(); if (api.toast) api.toast(text, type); emit(); };
    const MT = () => root.Multitrack || null;

    const seq = () => {
      try { return MT() && MT().remote && MT().remote.quick ? MT().remote.quick() : null; } catch (e) { return null; }
    };

    // ---------- Canción / diapositivas ----------
    /** El elemento (canción) que se proyecta para esa canción de la biblioteca. En memoria 3 s para no rehacerlo a cada rato */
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
    const slidesCount = (id) => slidesOfId(id).length;
    function slideLabels(id) {
      return slidesOfId(id).map((s) => (s.label || 'Diapositiva') + (s.part ? ' ' + s.part : ''));
    }
    /** Nombre de la sección de una marca: la etiqueta de su diapositiva («Coro») o el nombre de la parte sin letra */
    function secName(id, m) {
      if (m.s < 0) return m.name || 'Sin letra';
      const s = slidesOfId(id)[m.s];
      return s ? (s.label || 'Diapositiva') : 'Diapositiva ' + (m.s + 1);
    }

    /** Muestra la diapositiva `slide` de la canción */
    function show(id, slide) {
      const idx = api.itemFor(id);
      if (idx >= 0) {
        const cur = C.cursor;
        if (C.mode === 'service' && cur && cur.item === idx && cur.slide === slide && !C.flags.logo && !C.flags.black) return true;
        C.go(idx, slide);
        return true;
      }
      const qi = C.mode === 'quick' && C.quick && C.quick.items[0];
      if (qi && qi.meta && qi.meta.songId === songKey(id)) {
        if (C.cursor && C.cursor.slide === slide && !C.flags.logo && !C.flags.black) return true;
        C.goQuick(slide);
        return true;
      }
      const it = api.quickFor(id);
      if (!it) return false;
      C.projectQuick(it);
      if (slide) C.goQuick(slide);
      return true;
    }
    /** Parte sin letra: logo, o la imagen elegida */
    function showBlank(m) {
      const r = m.m && C.getMedia ? C.getMedia(m.m) : null;
      if (r && api.mediaItem) { C.projectQuick(api.mediaItem(r)); return true; }
      C.flags = { black: false, clear: false, logo: true };
      C.changed(true);
      return true;
    }
    function showMark(id, m) { return m.s >= 0 ? show(id, m.s) : showBlank(m); }
    function currentSlide(id) {
      const cur = C.cursor, it = cur && C.list()[cur.item];
      return it && it.meta && it.meta.songId === songKey(id) ? cur.slide : null;
    }

    // ---------- Marcas ----------
    const same = (a, b) => a.s === b.s && (a.s >= 0 || (a.name || '') === (b.name || ''));
    function cleanMarks(marks) {
      const sorted = marks.slice().sort((a, b) => a.t - b.t), out = [];
      sorted.forEach((m) => {
        const c = { t: r2(Math.max(0, m.t)), s: m.s };
        if (m.s < 0) { c.name = m.name || 'Sin letra'; if (m.m) c.m = m.m; }
        if (!out.length || !same(out[out.length - 1], c)) out.push(c);
      });
      return out;
    }
    const markIndexAt = (marks, t) => { for (let i = marks.length - 1; i >= 0; i--) if (marks[i].t <= t) return i; return -1; };

    function persist(id) {
      saveCfg(cfg);
      if (api.saveRemote && id) { try { Promise.resolve(api.saveRemote(id, cfg.songs[id] || null)).catch(() => {}); } catch (e) { /* noop */ } }
    }
    function setMarks(id, marks) {
      if (!marks.length) delete cfg.songs[id];
      else cfg.songs[id] = { n: slidesCount(id) || (cfg.songs[id] && cfg.songs[id].n) || 0, marks: cleanMarks(marks), at: Date.now() };
      applied = null; prevIdx = null; persist(id); emit();
    }

    // ---------- Grabar ----------
    function startRec() {
      const q = seq();
      if (!q || !q.id) { say('Primero carga una canción en la secuencia (pestaña Herramientas).', 'error'); return false; }
      if (!itemOf(q.id)) { say('No encuentro esa canción en la biblioteca para proyectarla.', 'error'); return false; }
      show(q.id, 0);
      rec = { id: q.id, marks: [], lastKey: null, started: false };
      if (offChange) offChange();
      offChange = C.onChange(onProjection);
      say('Grabando: dale play a la secuencia y pasa las diapositivas. Después afinas los tiempos en la lista.');
      return true;
    }
    function onProjection() {
      if (!rec) return;
      const q = seq();
      if (!q || q.id !== rec.id || !q.playing) return;
      const s = currentSlide(rec.id);
      if (s == null || String(s) === rec.lastKey) return;
      rec.lastKey = String(s);
      rec.marks.push({ t: r2(Math.max(0, q.pos - cfg.reaction)), s });   // se resta el tiempo de reacción de la mano
      emit();
    }
    function stopRec(saveIt) {
      if (!rec) return false;
      if (offChange) { offChange(); offChange = null; }
      const r = rec; rec = null; applied = null;
      if (saveIt && r.marks.length) {
        const keep = (cfg.songs[r.id] ? cfg.songs[r.id].marks.filter((m) => m.s < 0) : []);   // las partes sin letra ya puestas se conservan
        setMarks(r.id, r.marks.concat(keep));
        say('Tiempos guardados (' + cfg.songs[r.id].marks.length + ' marcas). Activa «Las diapositivas siguen a la secuencia».');
      } else if (saveIt) say('No se anotó ningún cambio. Dale play a la secuencia y pasa las diapositivas mientras graba.', 'error');
      else say('Grabación cancelada.');
      emit();
      return true;
    }

    // ---------- Saltar en vivo ----------
    /** Secciones disponibles de la canción en la secuencia: [{name, first}] ordenadas por su primer tiempo */
    function sections(id) {
      const d = cfg.songs[id];
      if (!d) return [];
      const seen = new Map();
      d.marks.forEach((m) => { const n = secName(id, m); if (!seen.has(n)) seen.set(n, m.t); });
      return [...seen.entries()].map(([name, first]) => ({ name, first })).sort((a, b) => a.first - b.first);
    }
    /** Mueve la secuencia a la sección y muestra su letra. Si se repite (coros), toma la última que ya pasó; si no, la siguiente */
    function jump(name, fromQueue) {
      const q = seq();
      if (!q || !q.id || !q.ready) { say('No hay secuencia lista.', 'error'); return false; }
      const d = cfg.songs[q.id];
      if (!d) { say('Esta canción no tiene tiempos grabados.', 'error'); return false; }
      const cands = d.marks.filter((m) => secName(q.id, m) === name);
      if (!cands.length) { say('«' + name + '» no tiene tiempo marcado.', 'error'); return false; }
      const before = cands.filter((m) => m.t <= q.pos + 0.05);
      const m = before.length ? before[before.length - 1] : cands[0];
      if (!MT() || !MT().seek) return false;
      MT().seek(m.t);
      showMark(q.id, m);
      applied = { id: q.id, idx: d.marks.indexOf(m) };
      prevIdx = applied.idx; lastPos = m.t;
      if (!fromQueue) say('Saltó a «' + name + '» (' + fmt(m.t) + ')');
      emit();
      return true;
    }
    /** Deja armado el salto para cuando termine la sección actual (name vacío = cancelar) */
    function jumpAfter(name) {
      const q = seq();
      queued = name && q && q.id ? { id: q.id, name } : null;
      say(queued ? 'Al terminar esta parte irá a «' + name + '».' : 'Salto cancelado.');
      emit();
    }

    // ---------- Seguir ----------
    function setStage(id, d, pos) {
      const lead = cfg.stageLead;
      if (!C.setStage) return;
      if (!(lead > 0)) { if (stageOn) { C.setStage(null); stageOn = false; } return; }
      const i = markIndexAt(d.marks, pos + cfg.lead + lead);
      if (i < 0) { C.setStage(null); stageOn = false; return; }
      const m = d.marks[i], sl = slidesOfId(id);
      C.setStage(m.s >= 0 ? { slide: sl[m.s] || null, next: sl[m.s + 1] || null } : { slide: null, next: null, name: m.name || 'Sin letra' });
      stageOn = true;
    }
    function followTick(q) {
      if (!q || !q.ready || !q.playing) { applied = null; prevIdx = null; if (stageOn && C.setStage) { C.setStage(null); stageOn = false; } return; }
      const d = cfg.songs[q.id];
      if (!d || !d.marks.length) return;
      const n = slidesCount(q.id);
      if (n && d.n && n !== d.n) {
        if (!warned[q.id]) { warned[q.id] = true; say('Los tiempos de esta canción se grabaron con ' + d.n + ' diapositivas y ahora tiene ' + n + '. Vuelve a grabarlos.', 'error'); }
        return;
      }
      const idx = markIndexAt(d.marks, q.pos + cfg.lead);
      const natural = Math.abs(q.pos - lastPos) < 0.6;     // avance normal (no un salto del control de posición)
      lastPos = q.pos;
      if (idx >= 0 && queued && queued.id === q.id && natural && prevIdx != null && idx > prevIdx &&
        secName(q.id, d.marks[idx]) !== secName(q.id, d.marks[prevIdx])) {
        const name = queued.name; queued = null;
        if (jump(name, true)) { say('Volvió a «' + name + '».'); return; }
      }
      prevIdx = idx;
      setStage(q.id, d, q.pos);
      if (idx < 0) return;
      if (applied && applied.id === q.id && applied.idx === idx) return;      // un cambio manual se respeta hasta la siguiente marca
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
      if (cfg.follow) followTick(q);
      else if (stageOn && C.setStage) { C.setStage(null); stageOn = false; }
    }
    tk = ticker(tick, 80); tk.start();

    // ---------- Estado y ajustes ----------
    function status() {
      const q = seq(), d = q && q.id ? cfg.songs[q.id] : null;
      const n = q && q.id ? slidesCount(q.id) : 0;
      return {
        follow: !!cfg.follow, lead: cfg.lead, stageLead: cfg.stageLead, reaction: cfg.reaction,
        rec: rec ? { count: rec.marks.length, started: rec.started } : null,
        seq: q && q.id ? { id: q.id, title: q.title, playing: q.playing, pos: q.pos, ready: q.ready } : null,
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
        if (!s.seq) say('Activado. Carga una canción en la secuencia para que las diapositivas la sigan.');
        else if (!s.data) say('Esta canción todavía no tiene tiempos: usa «Grabar tiempos».', 'error');
      }
      emit();
    }
    const setNum = (k, max) => (v) => { cfg[k] = Math.max(0, Math.min(max, Number(v) || 0)); saveCfg(cfg); emit(); };
    const setLead = setNum('lead', 1.5), setStageLead = setNum('stageLead', 8), setReaction = setNum('reaction', 1.5);
    function clearMarks(id) {
      id = id || (seq() && seq().id); if (!id) return;
      delete cfg.songs[id]; delete warned[id]; applied = null; persist(id); emit();
    }
    function editMark(id, i, patch) {
      const d = cfg.songs[id]; if (!d || !d.marks[i]) return;
      const marks = d.marks.map((m) => Object.assign({}, m));
      const m = marks[i];
      if ('t' in patch) m.t = Math.max(0, Number(patch.t) || 0);
      if ('s' in patch) { m.s = Number(patch.s); if (m.s < 0) { m.name = m.name || 'Sin letra'; } else { delete m.name; delete m.m; } }
      if ('name' in patch) m.name = String(patch.name || '').slice(0, 30) || 'Sin letra';
      if ('m' in patch) { if (patch.m) m.m = patch.m; else delete m.m; }
      setMarks(id, marks);
    }
    const delMark = (id, i) => { const d = cfg.songs[id]; if (!d) return; const marks = d.marks.slice(); marks.splice(i, 1); setMarks(id, marks); };
    /** Agrega una parte sin letra en la posición actual de la secuencia */
    function addBlank(name) {
      const q = seq(); if (!q || !q.id) { say('Carga una canción en la secuencia.', 'error'); return; }
      const d = cfg.songs[q.id];
      setMarks(q.id, (d ? d.marks : []).concat([{ t: q.pos, s: -1, name: String(name || '').trim().slice(0, 30) || 'Sin letra' }]));
      say('Parte sin letra marcada en ' + fmt(q.pos));
    }
    const exportData = () => JSON.stringify({ app: 'alabanza-seqsync', version: 2, songs: cfg.songs }, null, 1);
    function importData(text) {
      let j; try { j = JSON.parse(text); } catch (e) { say('El archivo no es válido.', 'error'); return 0; }
      const songs = j && j.songs; if (!songs || typeof songs !== 'object') { say('El archivo no trae tiempos.', 'error'); return 0; }
      let n = 0;
      Object.keys(songs).forEach((id) => { const d = songs[id]; if (d && Array.isArray(d.marks)) { cfg.songs[id] = { n: d.n || 0, marks: cleanMarks(d.marks), at: d.at || Date.now() }; persist(id); n++; } });
      say(n + ' canción(es) importadas.'); emit(); return n;
    }
    /** Trae los tiempos de la nube; gana el más reciente */
    function pullRemote() {
      if (!api.loadRemote) return Promise.resolve(0);
      return Promise.resolve(api.loadRemote()).then((map) => {
        let n = 0;
        Object.keys(map || {}).forEach((id) => { const r = map[id], l = cfg.songs[id]; if (r && Array.isArray(r.marks) && (!l || (r.at || 0) > (l.at || 0))) { cfg.songs[id] = r; n++; } });
        if (n) { saveCfg(cfg); applied = null; emit(); }
        return n;
      }).catch(() => 0);
    }
    pullRemote();

    // ---------- Panel (pestaña «Secuencia» de la consola) ----------
    function mount(el) {
      el.innerHTML =
        '<p class="pj-help" id="sq-line" style="margin-top:0"></p>' +
        '<label class="pj-chk"><input type="checkbox" id="sq-follow"> Las diapositivas siguen a la secuencia</label>' +
        '<label class="pj-inl" style="margin-top:8px">Adelanto (pantalla) <input type="range" id="sq-lead" min="0" max="150" value="25"> <output id="sq-lead-v">0.25 s</output></label>' +
        '<label class="pj-inl">Adelanto extra (músicos) <input type="range" id="sq-stage" min="0" max="800" value="0"> <output id="sq-stage-v">0 s</output></label>' +
        '<label class="pj-inl">Reacción al grabar <input type="range" id="sq-react" min="0" max="150" value="30"> <output id="sq-react-v">0.30 s</output></label>' +
        '<p class="pj-help">Adelanto: la letra aparece un poco antes del segundo marcado. Músicos: la vista de escenario va ese tiempo extra más adelantada. Reacción: se resta al grabar (lo que tardas en pulsar).</p>' +
        '<div class="pj-row"><button class="pj-btn sm primary" id="sq-rec" type="button">● Grabar tiempos</button>' +
        '<button class="pj-btn sm" id="sq-save" type="button" hidden>■ Terminar y guardar</button>' +
        '<button class="pj-btn sm" id="sq-cancel" type="button" hidden>Cancelar</button>' +
        '<button class="pj-btn sm danger" id="sq-clear" type="button">Borrar tiempos</button></div>' +
        '<p class="pj-help" id="sq-help"></p>' +
        '<div class="pj-h">Ir a (en vivo)</div><div class="pj-row" id="sq-go" style="flex-wrap:wrap"></div>' +
        '<div class="pj-row"><select class="pj-in" id="sq-after" aria-label="Al terminar esta parte ir a"></select></div>' +
        '<div class="pj-h">Parte sin letra</div>' +
        '<div class="pj-row"><input class="pj-in" id="sq-blank-name" type="text" maxlength="30" placeholder="Intro, Puente, Solo…"><button class="pj-btn sm" id="sq-blank" type="button">+ Marcar aquí</button></div>' +
        '<div class="pj-h">Tiempos guardados de esta canción</div><ul class="pj-list" id="sq-marks" style="max-height:34vh"></ul>' +
        '<div class="pj-row"><button class="pj-btn sm" id="sq-exp" type="button">Exportar tiempos</button><button class="pj-btn sm" id="sq-imp" type="button">Importar…</button><input id="sq-imp-file" type="file" accept=".json,application/json" hidden></div>' +
        '<p class="pj-help">Funciona con canciones de la <b>biblioteca</b>. En una parte sin letra se muestra el logo (o la imagen que elijas en su fila). Si cambias las líneas por diapositiva en Ajustes, hay que grabar otra vez.</p>';
      const $ = (id) => el.querySelector('#' + id);
      const curId = () => { const s = status(); return s.seq ? s.seq.id : null; };
      $('sq-follow').onchange = (e) => setFollow(e.target.checked);
      $('sq-lead').oninput = (e) => setLead(Number(e.target.value) / 100);
      $('sq-stage').oninput = (e) => setStageLead(Number(e.target.value) / 100);
      $('sq-react').oninput = (e) => setReaction(Number(e.target.value) / 100);
      $('sq-rec').onclick = () => startRec();
      $('sq-save').onclick = () => stopRec(true);
      $('sq-cancel').onclick = () => stopRec(false);
      $('sq-clear').onclick = () => { if (confirm('¿Borrar los tiempos de esta canción?')) clearMarks(); };
      $('sq-blank').onclick = () => { addBlank($('sq-blank-name').value); $('sq-blank-name').value = ''; };
      $('sq-go').addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) jump(b.dataset.go); });
      $('sq-after').onchange = (e) => jumpAfter(e.target.value);
      $('sq-exp').onclick = () => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([exportData()], { type: 'application/json' })); a.download = 'tiempos-secuencias.json';
        document.body.appendChild(a); a.click(); a.remove();
      };
      $('sq-imp').onclick = () => $('sq-imp-file').click();
      $('sq-imp-file').onchange = (e) => { const f = e.target.files[0]; if (f) f.text().then(importData); e.target.value = ''; };
      const marks = $('sq-marks');
      marks.addEventListener('change', (e) => {
        const id = curId(), t = e.target, i = t.dataset.i; if (!id || i == null) return;
        if (t.dataset.f === 't') editMark(id, Number(i), { t: t.value });
        else if (t.dataset.f === 's') editMark(id, Number(i), { s: t.value });
        else if (t.dataset.f === 'name') editMark(id, Number(i), { name: t.value });
        else if (t.dataset.f === 'm') editMark(id, Number(i), { m: t.value });
      });
      marks.addEventListener('click', (e) => {
        const id = curId(), b = e.target.closest('button'); if (!id || !b) return;
        const i = Number(b.dataset.i), d = cfg.songs[id], q = seq();
        if (b.dataset.del != null) return delMark(id, Number(b.dataset.del));
        if (!d || !d.marks[i]) return;
        if (b.dataset.nudge) editMark(id, i, { t: d.marks[i].t + Number(b.dataset.nudge) });
        else if (b.dataset.here) { if (q) editMark(id, i, { t: q.pos }); }
        else if (b.dataset.play && MT()) { MT().seek(Math.max(0, d.marks[i].t - 2)); if (MT().play) MT().play(); }
      });

      let lastSig = '';
      function paint() {
        const s = status(), line = $('sq-line');
        $('sq-follow').checked = s.follow;
        $('sq-lead').value = Math.round(s.lead * 100); $('sq-lead-v').textContent = s.lead.toFixed(2) + ' s';
        $('sq-stage').value = Math.round(s.stageLead * 100); $('sq-stage-v').textContent = s.stageLead.toFixed(2) + ' s';
        $('sq-react').value = Math.round(s.reaction * 100); $('sq-react-v').textContent = s.reaction.toFixed(2) + ' s';
        const recOn = !!s.rec;
        $('sq-rec').hidden = recOn; $('sq-save').hidden = !recOn; $('sq-cancel').hidden = !recOn;
        $('sq-clear').disabled = !s.data;
        if (!s.seq) line.textContent = '🎵 No hay ninguna canción cargada en la secuencia. Cárgala en Herramientas → Secuencia.';
        else line.textContent = '🎵 ' + (s.seq.title || 'Canción ' + s.seq.id) + (s.seq.playing ? ' · ▶ ' + fmt(s.seq.pos) : '') + ' · ' +
          (recOn ? '● grabando: ' + s.rec.count + ' cambios' : s.data ? (s.outdated ? '⚠ tiempos de otra división de diapositivas' : '✓ ' + s.data.marks.length + ' marcas guardadas') : 'sin tiempos') +
          (s.seq && !s.linked ? ' · ⚠ no está en la biblioteca' : '');
        $('sq-help').textContent = recOn
          ? (s.rec.started ? 'Pasa las diapositivas (→ ↓ o el celular) justo cuando empieza cada parte. Al terminar, «Terminar y guardar».' : 'Listo: dale play a la secuencia (desde el principio) y empieza a pasar las diapositivas.')
          : 'Para grabar: carga la canción en la secuencia, toca «Grabar tiempos», dale play y pasa las diapositivas. Luego afina cada tiempo en la lista.';
        const secs = s.seq && s.data ? sections(s.seq.id) : [];
        const labels = s.seq ? slideLabels(s.seq.id) : [], media = api.mediaList ? api.mediaList() : [];
        const sig = JSON.stringify([s.seq && s.seq.id, s.data && s.data.marks, labels, media.length, secs.map((x) => x.name), s.queued]);
        const busy = el.contains(document.activeElement) && /^(INPUT|SELECT)$/.test(document.activeElement.tagName) && document.activeElement.id !== 'sq-blank-name' && !document.activeElement.id.match(/^sq-(follow|lead|stage|react)$/);
        if (sig !== lastSig && !busy) {
          lastSig = sig;
          $('sq-go').innerHTML = secs.length ? secs.map((x) => '<button type="button" class="pj-btn sm" data-go="' + esc(x.name) + '">' + esc(x.name) + '</button>').join('') : '<span class="pj-help">Graba los tiempos para poder saltar a una parte.</span>';
          $('sq-after').innerHTML = '<option value="">Al terminar esta parte: seguir normal</option>' + secs.map((x) => '<option value="' + esc(x.name) + '"' + (x.name === s.queued ? ' selected' : '') + '>Al terminar esta parte ir a: ' + esc(x.name) + '</option>').join('');
          const sl = s.seq ? slidesOfId(s.seq.id) : [];
          const slideOpts = (cur) => '<option value="-1"' + (cur < 0 ? ' selected' : '') + '>— Sin letra (logo) —</option>' +
            sl.map((x, k) => '<option value="' + k + '"' + (k === cur ? ' selected' : '') + '>' + esc(labels[k] + ' · ' + clip(String(x.text || '').replace(/\s+/g, ' '), 22)) + '</option>').join('');
          const mediaOpts = (cur) => '<option value="">Logo</option>' + media.map((x) => '<option value="' + esc(x.id) + '"' + (x.id === cur ? ' selected' : '') + '>' + esc(clip(x.name || x.id, 24)) + '</option>').join('');
          marks.innerHTML = s.data ? s.data.marks.map((m, i) =>
            '<li class="pj-song" style="flex-wrap:wrap;gap:4px"><select class="pj-in sm" data-f="s" data-i="' + i + '" style="flex:1 1 100%">' + slideOpts(m.s) + '</select>' +
            (m.s < 0 ? '<input class="pj-in sm" data-f="name" data-i="' + i + '" value="' + esc(m.name || '') + '" maxlength="30" style="flex:1 1 90px" aria-label="Nombre"><select class="pj-in sm" data-f="m" data-i="' + i + '" style="flex:1 1 90px">' + mediaOpts(m.m || '') + '</select>' : '') +
            '<input class="pj-in sm" type="number" step="0.1" min="0" data-f="t" data-i="' + i + '" value="' + m.t + '" aria-label="Segundo" style="width:78px">' +
            '<button type="button" class="pj-btn sm" data-nudge="-0.5" data-i="' + i + '" title="0.5 s antes">−.5</button><button type="button" class="pj-btn sm" data-nudge="0.5" data-i="' + i + '" title="0.5 s después">+.5</button>' +
            '<button type="button" class="pj-btn sm" data-here="1" data-i="' + i + '" title="Poner el tiempo en la posición actual de la secuencia">⏱ aquí</button>' +
            '<button type="button" class="pj-btn sm" data-play="1" data-i="' + i + '" title="Escuchar desde 2 s antes">▶</button>' +
            '<button type="button" class="pj-btn sm" data-del="' + i + '" aria-label="Quitar">✕</button></li>').join('') : '<li class="pj-empty">Aún no hay tiempos.</li>';
        }
        $('sq-go').querySelectorAll('[data-go]').forEach((b) => b.classList.toggle('primary', b.dataset.go === s.queued));
      }
      paint();
      const iv = setInterval(() => { if (el.isConnected && el.offsetParent !== null) paint(); }, 500);
      listeners.add(paint);
      return { paint, destroy() { clearInterval(iv); listeners.delete(paint); } };
    }

    return {
      status, brief, setFollow, setLead, setStageLead, setReaction, startRec, stopRec, clearMarks, editMark, delMark, addBlank, mount,
      sections, jump, jumpAfter, exportData, importData, pullRemote,
      isFollowing: () => !!cfg.follow, isRecording: () => !!rec, marksOf: (id) => (cfg.songs[id] ? cfg.songs[id].marks.slice() : []),
      onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
      destroy() { if (tk) tk.stop(); if (offChange) offChange(); }
    };
  }

  Proy.SeqSync = { create, instance: null };
  if (typeof module !== 'undefined' && module.exports) module.exports = Proy.SeqSync;
})(typeof window !== 'undefined' ? window : globalThis);
