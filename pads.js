/**
 * PADS.JS - Pads ambientales estilo worship (Web Audio API)
 *
 * Qué los hace sonar a «ambiente» y no a órgano:
 *  1. NUBE de voces: muchas voces del mismo tono, desafinadas al azar, repartidas en estéreo y con deriva propia. Las líneas
 *     de armónicos se funden en una masa suave (un órgano tiene pocas voces, afinadas y quietas).
 *  2. CORO DE CONJUNTO (ensemble): tres líneas de retardo que se mueven despacio, como un sintetizador de cuerdas.
 *  3. SHIMMER REAL: la cola de la reverb vuelve a entrar subida una octava (AudioWorklet), así cada eco sube y se hace más brillante.
 *  4. Entra muy despacio y se abre (filtro), sin ataque; las capas de quinta y octava aparecen y se van solas.
 *  5. Aire: soplo suave de ruido filtrado. Reverb larga y oscura.
 * Tres estilos (Etéreo, Cálido, Oscuro). Cada pad tiene su propio bus: el crossfade entre tonos nunca se pisa.
 * Sin tercera: sirve para canciones mayores y menores.
 */
(function () {
  'use strict';

  const CONFIG = {
    FADE_IN: 8,
    FADE_OUT: 6,
    INITIAL_VOLUME: 0.5,
    BASE_MIDI: 48, // C3
    PREFS_KEY: 'alabanza.pad',
    LEVEL: 1.0     // iguala el volumen al del pad original (medido), para que el control de volumen se sienta igual
  };

  // layers: n voces por nota, spread = apertura de afinación (cents), pan = apertura estéreo, g = nivel por voz,
  // drift = profundidad de la deriva (cents), sw = vaivén de volumen de la capa (0 = fija)
  const STYLES = {
    eter: {
      name: 'Etéreo', desc: 'Brillante, con shimmer de octavas flotando en la reverb',
      layers: [
        { off: -12, n: 2, type: 'sine', spread: 3, pan: 0.15, g: 0.055, drift: 2 },
        { off: 0, n: 7, type: 'sawtooth', spread: 22, pan: 0.9, g: 0.026, drift: 9 },
        { off: 7, n: 5, type: 'sawtooth', spread: 18, pan: 0.9, g: 0.017, drift: 9, sw: 0.5 },
        { off: 12, n: 5, type: 'triangle', spread: 16, pan: 0.85, g: 0.034, drift: 8, sw: 0.4 },
        { off: 19, n: 3, type: 'sine', spread: 10, pan: 0.7, g: 0.020, drift: 6, sw: 0.6 }
      ],
      f1: [380, 1000], f2: [800, 1900], air: 0.030, fb: 0.40, chorus: 1.0, wet: 1.15, trim: 1.1
    },
    calido: {
      name: 'Cálido', desc: 'Suave y redondo, como cuerdas lejanas',
      layers: [
        { off: -12, n: 2, type: 'sine', spread: 3, pan: 0.15, g: 0.07, drift: 2 },
        { off: 0, n: 6, type: 'sawtooth', spread: 18, pan: 0.85, g: 0.026, drift: 8 },
        { off: 0, n: 3, type: 'triangle', spread: 8, pan: 0.5, g: 0.04, drift: 5 },
        { off: 7, n: 3, type: 'sawtooth', spread: 14, pan: 0.8, g: 0.015, drift: 7, sw: 0.45 },
        { off: 12, n: 4, type: 'triangle', spread: 14, pan: 0.8, g: 0.028, drift: 7, sw: 0.35 }
      ],
      f1: [320, 760], f2: [650, 1350], air: 0.020, fb: 0.20, chorus: 0.8, wet: 1.0, trim: 1.4
    },
    oscuro: {
      name: 'Oscuro', desc: 'Profundo y envolvente, casi un zumbido con aire',
      layers: [
        { off: -12, n: 2, type: 'sine', spread: 3, pan: 0.15, g: 0.085, drift: 2 },
        { off: 0, n: 5, type: 'sawtooth', spread: 20, pan: 0.9, g: 0.022, drift: 10 },
        { off: 0, n: 3, type: 'triangle', spread: 9, pan: 0.5, g: 0.05, drift: 6 },
        { off: 7, n: 4, type: 'triangle', spread: 12, pan: 0.8, g: 0.03, drift: 8, sw: 0.5 },
        { off: 12, n: 3, type: 'sine', spread: 12, pan: 0.7, g: 0.03, drift: 6, sw: 0.5 }
      ],
      f1: [260, 560], f2: [520, 1000], air: 0.050, fb: 0.30, chorus: 1.2, wet: 1.25, trim: 0.6
    }
  };
  const STYLE_ORDER = ['eter', 'calido', 'oscuro'];
  const DEFAULTS = { low: 0, mid: 0, high: 0, reverb: 70 };

  let input = null, chorOut = null, dry = null, wet = null, eq = null, master = null, shimIn = null, rvIn = null;
  let ensMix = null, fbG = null, airBuf = null, shifterOn = false, shifterReady = null;
  let pad = null;
  let playing = false;
  let toneLabel = 'C';
  let styleKey = 'eter';
  let volume = CONFIG.INITIAL_VOLUME;
  let settings = Object.assign({}, DEFAULTS);

  const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, Number(v) || 0));
  const S = () => STYLES[styleKey] || STYLES.eter;

  function loadSettings() {
    try {
      const p = JSON.parse(localStorage.getItem(CONFIG.PREFS_KEY)) || {};
      ['low', 'mid', 'high'].forEach((k) => { if (k in p) settings[k] = clamp(p[k], -12, 12); });
      if ('reverb' in p) settings.reverb = clamp(p.reverb, 0, 100);
      if ('volume' in p) volume = clamp(p.volume, 0, 1);
      if (p.style && STYLES[p.style]) styleKey = p.style;
    } catch (e) { /* noop */ }
  }
  function saveSettings() {
    try { localStorage.setItem(CONFIG.PREFS_KEY, JSON.stringify(Object.assign({ volume, style: styleKey }, settings))); } catch (e) { /* noop */ }
  }

  /** Reverb de 5.5 s: pre-delay de 50 ms, entrada suave y cola muy difusa que se oscurece (canales distintos = más ancho) */
  function buildImpulse(ctx) {
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * 5.5);
    const pre = Math.floor(sr * 0.05);
    const buf = ctx.createBuffer(2, len, sr);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        if (i < pre) { d[i] = 0; continue; }
        const t = (i - pre) / (len - pre);
        const a = 0.62 + 0.33 * t;
        lp = lp * a + (Math.random() * 2 - 1) * (1 - a);
        d[i] = lp * Math.min(1, (i - pre) / (sr * 0.15)) * Math.pow(1 - t, 1.9);
      }
    }
    return buf;
  }

  /** Soplo de ruido de 6 s que cierra en bucle SIN clic (los extremos se mezclan entre sí) */
  function buildAir(ctx) {
    const sr = ctx.sampleRate, len = Math.floor(sr * 6), xf = Math.floor(sr * 1.2);
    const raw = new Float32Array(len + xf);
    for (let i = 0; i < raw.length; i++) raw[i] = Math.random() * 2 - 1;
    const buf = ctx.createBuffer(1, len, sr), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = raw[i];
    for (let i = 0; i < xf; i++) {
      const w = i / xf;
      d[i] = raw[i] * Math.sin(w * Math.PI / 2) + raw[len + i] * Math.cos(w * Math.PI / 2);
    }
    return buf;
  }

  // ---------- Shimmer: cambia el tono una octava arriba (dos lecturas de un retardo que baja, con ventanas que se cruzan) ----------
  const SHIFTER_CODE = `
class PadShifter extends AudioWorkletProcessor {
  constructor() {
    super();
    this.N = 16384; this.W = 2800; this.w = 0; this.p = 0;
    this.buf = [new Float32Array(this.N), new Float32Array(this.N)];
  }
  process(inputs, outputs) {
    const inp = inputs[0], out = outputs[0];
    if (!out || !out.length) return true;
    const N = this.N, M = N - 1, W = this.W, step = 1 / W;           // razón 2: el retardo baja 1 muestra por muestra
    const len = out[0].length;
    for (let i = 0; i < len; i++) {
      const p1 = this.p, p2 = (this.p + 0.5) % 1;
      const d1 = p1 * W, d2 = p2 * W;
      const g1 = 0.5 - 0.5 * Math.cos(6.283185307 * p1), g2 = 0.5 - 0.5 * Math.cos(6.283185307 * p2);
      for (let ch = 0; ch < out.length; ch++) {
        const b = this.buf[ch] || (this.buf[ch] = new Float32Array(N));
        const x = inp && inp.length ? (inp[ch] || inp[0])[i] : 0;
        b[this.w] = x;
        const r1 = this.w - d1, r2 = this.w - d2;
        const i1 = Math.floor(r1), f1 = r1 - i1, i2 = Math.floor(r2), f2 = r2 - i2;
        const v1 = b[i1 & M] * (1 - f1) + b[(i1 + 1) & M] * f1;
        const v2 = b[i2 & M] * (1 - f2) + b[(i2 + 1) & M] * f2;
        out[ch][i] = v1 * g1 + v2 * g2;
      }
      this.w = (this.w + 1) & M;
      this.p -= step; if (this.p < 0) this.p += 1;
    }
    return true;
  }
}
registerProcessor('pad-shifter', PadShifter);`;

  /** Conecta el shimmer cuando el navegador termina de cargar el procesador (si no puede, el pad suena igual, sin shimmer real) */
  function setupShifter(ctx, tap, back) {
    if (shifterReady) return shifterReady;
    if (!ctx.audioWorklet || typeof AudioWorkletNode === 'undefined') return (shifterReady = Promise.resolve(false));
    shifterReady = ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([SHIFTER_CODE], { type: 'application/javascript' })))
      .then(() => {
        const node = new AudioWorkletNode(ctx, 'pad-shifter', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2] });
        tap.connect(node); node.connect(back);
        shifterOn = true;
        applyStyleMaster();
        return true;
      })
      .catch(() => false);
    return shifterReady;
  }

  function applyEq() {
    if (!eq) return;
    const t = AudioCore.context().currentTime;
    eq.low.gain.setTargetAtTime(settings.low, t, 0.03);
    eq.mid.gain.setTargetAtTime(settings.mid, t, 0.03);
    eq.high.gain.setTargetAtTime(settings.high, t, 0.03);
    const r = settings.reverb / 100;
    wet.gain.setTargetAtTime(r * 1.25 * S().wet, t, 0.05);
    dry.gain.setTargetAtTime(1 - r * 0.32, t, 0.05);
  }
  /** Lo que depende del estilo y vive en la mezcla general: coro, shimmer y reverb */
  function applyStyleMaster() {
    if (!master) return;
    const t = AudioCore.context().currentTime, st = S();
    if (ensMix) ensMix.gain.setTargetAtTime(0.55 * st.chorus, t, 0.3);
    if (fbG) fbG.gain.setTargetAtTime(shifterOn ? st.fb : 0, t, 0.4);
    applyEq();
  }

  function ensureMaster() {
    const ctx = AudioCore.context();
    if (master) return ctx;
    input = ctx.createGain();
    chorOut = ctx.createGain();
    dry = ctx.createGain();
    wet = ctx.createGain();
    shimIn = ctx.createGain();
    rvIn = ctx.createGain();
    const reverb = ctx.createConvolver();
    reverb.buffer = buildImpulse(ctx);
    airBuf = buildAir(ctx);

    // Coro de conjunto: tres retardos de 12 a 23 ms que se mueven despacio y se reparten de izquierda a derecha
    ensMix = ctx.createGain(); ensMix.gain.value = 0.55 * S().chorus;
    [[0.012, 0.31, 0.0035, -0.8], [0.017, 0.43, 0.0045, 0], [0.023, 0.57, 0.004, 0.8]].forEach(([d, hz, depth, pan]) => {
      const dl = ctx.createDelay(0.06); dl.delayTime.value = d;
      const lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = hz; lg.gain.value = depth;
      lfo.connect(lg); lg.connect(dl.delayTime); lfo.start();
      input.connect(dl);
      if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; dl.connect(p); p.connect(ensMix); } else dl.connect(ensMix);
    });
    input.connect(chorOut); ensMix.connect(chorOut);

    // Bandas elegidas para que cada perilla se escuche en este tipo de sonido
    const low = ctx.createBiquadFilter();
    low.type = 'lowshelf'; low.frequency.value = 180;
    const mid = ctx.createBiquadFilter();
    mid.type = 'peaking'; mid.frequency.value = 900; mid.Q.value = 0.8;
    const high = ctx.createBiquadFilter();
    high.type = 'highshelf'; high.frequency.value = 3000;
    eq = { low, mid, high };

    // Limitador suave (no bombea): solo evita saturar al subir el EQ
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -10; comp.knee.value = 24; comp.ratio.value = 4;
    comp.attack.value = 0.05; comp.release.value = 0.5;

    master = ctx.createGain();
    master.gain.value = volume;

    chorOut.connect(dry); dry.connect(low);
    chorOut.connect(rvIn); shimIn.connect(rvIn); rvIn.connect(reverb);
    reverb.connect(wet); wet.connect(low);
    low.connect(mid); mid.connect(high); high.connect(comp); comp.connect(master);
    master.connect(ctx.destination);

    // Retorno del shimmer: la cola de la reverb -> una octava arriba -> filtros -> otra vez a la reverb
    fbG = ctx.createGain(); fbG.gain.value = 0;
    const fbLp = ctx.createBiquadFilter(); fbLp.type = 'lowpass'; fbLp.frequency.value = 4200; fbLp.Q.value = 0.3;
    const fbHp = ctx.createBiquadFilter(); fbHp.type = 'highpass'; fbHp.frequency.value = 260; fbHp.Q.value = 0.3;
    fbG.connect(fbLp); fbLp.connect(fbHp); fbHp.connect(rvIn);
    setupShifter(ctx, reverb, fbG);

    low.gain.value = settings.low; mid.gain.value = settings.mid; high.gain.value = settings.high;
    wet.gain.value = settings.reverb / 100 * 1.25 * S().wet;
    dry.gain.value = 1 - settings.reverb / 100 * 0.32;
    return ctx;
  }

  /** Construye un pad completo con el estilo actual y lo hace entrar muy despacio */
  function createPad(pc) {
    const ctx = ensureMaster();
    const now = ctx.currentTime, st = S();
    const nodes = [], extra = [];
    const fin = CONFIG.FADE_IN;

    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0, now);
    bus.gain.setTargetAtTime(CONFIG.LEVEL * st.trim, now, fin / 3.2);
    bus.connect(input);
    const shimBus = ctx.createGain();                                // octavas altas que solo viven en la reverb (si no hay shimmer real, suenan igual)
    shimBus.gain.setValueAtTime(0, now);
    shimBus.gain.setTargetAtTime(CONFIG.LEVEL * st.trim, now + fin * 0.35, fin / 2.2);
    shimBus.connect(shimIn);

    const swell = ctx.createGain();                                  // respiración lenta de volumen
    swell.gain.value = 0.88;
    swell.connect(bus);
    const osc = (hz, dest, depth, t0) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = hz; g.gain.value = depth;
      o.connect(g); g.connect(dest); o.start(t0 || now); nodes.push(o);
      return g;
    };
    osc(0.037, swell.gain, 0.11);

    // Dos filtros pasa-bajos en serie: empiezan cerrados y se abren despacio, luego respiran
    const f1 = ctx.createBiquadFilter(), f2 = ctx.createBiquadFilter();
    f1.type = f2.type = 'lowpass'; f1.Q.value = 0.35; f2.Q.value = 0.2;
    f1.frequency.setValueAtTime(st.f1[0] * 0.7, now); f1.frequency.linearRampToValueAtTime(st.f1[1], now + fin * 1.4);
    f2.frequency.setValueAtTime(st.f2[0] * 0.7, now); f2.frequency.linearRampToValueAtTime(st.f2[1], now + fin * 1.4);
    f1.connect(f2); f2.connect(swell);
    osc(0.053, f1.frequency, st.f1[1] * 0.32);
    osc(0.031, f2.frequency, st.f2[1] * 0.28);

    // Tres ciclos de deriva de afinación; cada voz toma uno con su propia profundidad
    const driftSrc = [0.061, 0.043, 0.027].map((hz) => { const o = ctx.createOscillator(); o.frequency.value = hz; o.start(now); nodes.push(o); return o; });

    // Capas: cada una es una nube de voces del mismo tono
    st.layers.forEach((L, li) => {
      const dest = ctx.createGain(); dest.gain.value = 1; dest.connect(f1); extra.push(dest);
      if (L.sw) {                                                    // capa que aparece y se va sola
        const swg = ctx.createGain(); swg.gain.value = 1 - L.sw * 0.5; extra.push(swg);
        osc(0.017 + 0.011 * li, swg.gain, L.sw * 0.5);
        swg.connect(f1); dest.disconnect(); dest.connect(swg);
      }
      const hz0 = midiToHz(CONFIG.BASE_MIDI + pc + L.off);
      for (let k = 0; k < L.n; k++) {
        const frac = L.n > 1 ? k / (L.n - 1) : 0.5;
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = L.type;
        o.frequency.value = hz0;
        o.detune.value = (frac - 0.5) * 2 * L.spread + (Math.random() - 0.5) * L.spread * 0.35;
        const dg = ctx.createGain(); dg.gain.value = L.drift * (0.6 + 0.8 * Math.random());
        driftSrc[(k + li) % 3].connect(dg); dg.connect(o.detune); extra.push(dg);
        g.gain.value = L.g;
        o.connect(g);
        if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = (frac - 0.5) * 2 * L.pan; g.connect(p); p.connect(dest); extra.push(p); }
        else g.connect(dest);
        o.start(now); nodes.push(o);
      }
    });

    // Shimmer de respaldo (octavas altas en sine): se mezclan con el shimmer real; con navegadores sin AudioWorklet son el único brillo
    [[24, -6, -0.7], [24, 7, 0.7], [31, 0, 0]].forEach(([off, det, pan]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = midiToHz(CONFIG.BASE_MIDI + pc + off); o.detune.value = det; g.gain.value = 0.07;
      o.connect(g);
      if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(shimBus); extra.push(p); } else g.connect(shimBus);
      o.start(now); nodes.push(o);
    });

    // Aire: soplo de ruido muy suave, filtrado
    const air = ctx.createBufferSource();
    air.buffer = airBuf; air.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 0.45;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3600;
    const airG = ctx.createGain(); airG.gain.value = st.air;
    osc(0.039, airG.gain, st.air * 0.55);
    air.connect(bp); bp.connect(lp); lp.connect(airG); airG.connect(swell);
    air.start(now, Math.random() * 3); nodes.push(air);

    return { bus, shimBus, nodes, f1, f2, swell, extra };
  }

  function releasePad(p) {
    if (!p) return;
    const ctx = AudioCore.context();
    const now = ctx.currentTime;
    [p.bus, p.shimBus].forEach((b) => {
      const g = b.gain;
      g.cancelScheduledValues(now);
      g.setValueAtTime(g.value, now);
      g.setTargetAtTime(0, now, CONFIG.FADE_OUT / 3.2);
    });
    const end = now + CONFIG.FADE_OUT * 1.6 + 0.2;
    p.nodes.forEach((n) => { try { n.stop(end); } catch (e) { /* noop */ } });
    p.nodes[0].onended = () => {
      try { p.bus.disconnect(); p.shimBus.disconnect(); p.swell.disconnect(); p.f1.disconnect(); p.f2.disconnect(); p.extra.forEach((n) => n.disconnect()); } catch (e) { /* noop */ }
    };
  }

  function play(tone) {
    if (tone) {
      const pc = Music.pitchClass(tone);
      if (pc >= 0) toneLabel = Music.DISPLAY[pc];
    }
    ensureMaster();
    releasePad(pad);
    pad = createPad(Music.pitchClass(toneLabel));
    playing = true;
    AudioCore.setActive('pads', true);
    render();
  }

  function stop() {
    if (!playing) return;
    releasePad(pad);
    pad = null;
    playing = false;
    AudioCore.setActive('pads', false);
    render();
  }

  function toggle(tone) { playing ? stop() : play(tone); }

  function changeTone(tone) {
    const pc = Music.pitchClass(tone);
    if (pc < 0) return;
    const label = Music.DISPLAY[pc];
    if (playing && label === toneLabel) return;
    if (playing) play(label);
    else { toneLabel = label; render(); }
  }

  function setVolume(v) {
    volume = clamp(v, 0, 1);
    if (master) master.gain.setTargetAtTime(volume, AudioCore.context().currentTime, 0.08);
    saveSettings();
    // Mantiene sincronizado el control de volumen de la pestaña Pad
    const vs = document.getElementById('pad-volume');
    const vo = document.getElementById('pad-volume-value');
    if (vs) vs.value = Math.round(volume * 100);
    if (vo) vo.textContent = Math.round(volume * 100) + '%';
  }

  /** band: 'low' | 'mid' | 'high' (dB, -12..+12) o 'reverb' (0..100) */
  function setEq(band, value) {
    if (!(band in DEFAULTS)) return;
    settings[band] = band === 'reverb' ? clamp(value, 0, 100) : clamp(value, -12, 12);
    applyEq();
    saveSettings();
    renderEq();
  }

  function resetEq() {
    settings = Object.assign({}, DEFAULTS);
    applyEq();
    saveSettings();
    renderEq();
  }

  // ---------- UI ----------
  function renderEq() {
    [['low', 'eq-low'], ['mid', 'eq-mid'], ['high', 'eq-high']].forEach(([k, id]) => {
      const s = document.getElementById(id);
      const o = document.getElementById(id + '-value');
      if (s) s.value = settings[k];
      if (o) o.textContent = (settings[k] > 0 ? '+' : '') + settings[k] + ' dB';
    });
    const r = document.getElementById('pad-reverb');
    const ro = document.getElementById('pad-reverb-value');
    if (r) r.value = settings.reverb;
    if (ro) ro.textContent = settings.reverb + '%';
  }

  /** Estilo del pad: Etéreo · Cálido · Oscuro. Si está sonando, cambia con crossfade */
  function setStyle(k) {
    if (!STYLES[k] || k === styleKey) return;
    styleKey = k;
    saveSettings();
    applyStyleMaster();
    if (playing) play();
    render();
  }

  function render() {
    document.querySelectorAll('#pad-styles [data-style]').forEach((b) => {
      const on = b.dataset.style === styleKey;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    document.querySelectorAll('#pad-keys .key-btn').forEach((b) => {
      const on = b.dataset.tone === toneLabel;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    const t = document.getElementById('pad-toggle');
    if (t) {
      t.classList.toggle('playing', playing);
      t.setAttribute('aria-pressed', String(playing));
      t.setAttribute('aria-label', playing ? 'Detener pad' : 'Reproducir pad');
    }
    const q = document.getElementById('quick-pad-btn');
    if (q) q.classList.toggle('on', playing);
  }

  AudioCore.register('pads', { start: () => play(), stop });
  loadSettings();

  document.addEventListener('DOMContentLoaded', () => {
    const keys = document.getElementById('pad-keys');
    if (keys) {
      keys.innerHTML = Music.DISPLAY.map((k) =>
        `<button type="button" class="key-btn" data-tone="${k}" aria-pressed="false">${k}</button>`).join('');
      keys.addEventListener('click', (e) => {
        const b = e.target.closest('.key-btn');
        if (b) changeTone(b.dataset.tone);
      });
    }
    const styles = document.getElementById('pad-styles');
    if (styles) {
      styles.innerHTML = STYLE_ORDER.map((k) =>
        `<button type="button" class="key-btn" data-style="${k}" aria-pressed="false" title="${STYLES[k].desc}">${STYLES[k].name}</button>`).join('');
      styles.addEventListener('click', (e) => {
        const b = e.target.closest('[data-style]');
        if (b) setStyle(b.dataset.style);
      });
    }
    const toggleBtn = document.getElementById('pad-toggle');
    if (toggleBtn) toggleBtn.addEventListener('click', () => toggle());

    const vol = document.getElementById('pad-volume');
    const volOut = document.getElementById('pad-volume-value');
    if (vol) {
      vol.value = Math.round(volume * 100);
      if (volOut) volOut.textContent = vol.value + '%';
      vol.addEventListener('input', () => {
        setVolume(vol.value / 100);
        if (volOut) volOut.textContent = vol.value + '%';
      });
    }

    [['eq-low', 'low'], ['eq-mid', 'mid'], ['eq-high', 'high'], ['pad-reverb', 'reverb']].forEach(([id, band]) => {
      const s = document.getElementById(id);
      if (s) s.addEventListener('input', () => setEq(band, s.value));
    });
    const reset = document.getElementById('pad-eq-reset');
    if (reset) reset.addEventListener('click', resetEq);

    renderEq();
    render();
  });

  window.Pads = {
    play, stop, toggle, changeTone, setVolume, setEq, resetEq, setStyle,
    getStyle: () => styleKey,
    styles: () => STYLE_ORDER.map((k) => ({ id: k, name: STYLES[k].name, desc: STYLES[k].desc })),
    ready: () => (shifterReady || Promise.resolve(false)),     // true cuando el shimmer real ya está cargado
    getVolume: () => volume,
    getSettings: () => Object.assign({}, settings),
    isPlaying: () => playing,
    getCurrentTone: () => toneLabel
  };
})();
