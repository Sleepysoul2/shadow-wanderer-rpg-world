/* All sound is made in the browser with Web Audio; there are no audio files.
   Nothing plays until the player turns music or effects on. */
SW.audio = (() => {
  let ctx, musicBus, sfxBus, echo, timer, wind, nextBar = 0, bar = 0;
  const set = { musicOn: false, music: 0.5, sfxOn: false, sfx: 0.6 };
  const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

  function wake() {
    if (!ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return false;
      ctx = new Ctx();
      const out = ctx.createDynamicsCompressor();
      out.connect(ctx.destination);
      musicBus = ctx.createGain();
      sfxBus = ctx.createGain();
      musicBus.gain.value = 0;
      echo = ctx.createConvolver(); // a stone hall
      const n = ctx.sampleRate * 3.2, buf = ctx.createBuffer(2, n, ctx.sampleRate);
      for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2.6; }
      echo.buffer = buf;
      const wetMusic = ctx.createGain(), sfxSend = ctx.createGain(), sfxEcho = ctx.createConvolver();
      wetMusic.gain.value = 0.55;
      sfxSend.gain.value = 0.22;
      sfxEcho.buffer = buf;
      musicBus.connect(out);
      musicBus.connect(echo).connect(wetMusic).connect(out);
      sfxBus.connect(out);
      sfxBus.connect(sfxSend).connect(sfxEcho).connect(out);
    }
    if (ctx.state === "suspended") ctx.resume();
    return true;
  }

  function note(bus, { f, at = 0, len = 0.3, type = "sine", vol = 0.2, attack = 0.005, to, cut }) {
    const t0 = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t0);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + len);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
    let tail = o;
    if (cut) { const l = ctx.createBiquadFilter(); l.type = "lowpass"; l.frequency.value = cut; tail = o.connect(l); }
    tail.connect(g).connect(bus);
    o.start(t0);
    o.stop(t0 + len + 0.05);
  }
  function hiss(bus, { at = 0, len = 0.4, vol = 0.1, from = 800, to = 4000 }) {
    const t0 = ctx.currentTime + at, n = Math.ceil(ctx.sampleRate * len), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = b;
    f.type = "bandpass";
    f.frequency.setValueAtTime(from, t0);
    f.frequency.exponentialRampToValueAtTime(to, t0 + len);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
    s.connect(f).connect(g).connect(bus);
    s.start(t0);
  }
  const bell = (midi, at, vol = 0.14, len = 1.3) => {
    note(sfxBus, { f: hz(midi), at, len, vol });
    note(sfxBus, { f: hz(midi) * 2.76, at, len: len * 0.4, vol: vol * 0.35 });
  };

  const sounds = {
    click: () => note(sfxBus, { f: 520, to: 300, len: 0.06, type: "triangle", vol: 0.12 }),
    quest: () => {
      note(sfxBus, { f: 120, to: 45, len: 0.4, vol: 0.4 });
      hiss(sfxBus, { len: 0.7, vol: 0.08, from: 900, to: 6000 });
      [62, 69, 74, 77, 81].forEach((m, i) => bell(m, 0.05 + i * 0.075));
    },
    level: () => {
      note(sfxBus, { f: 90, to: 36, len: 0.9, vol: 0.5 });
      [[50, 0], [57, 0], [62, 0.16], [66, 0.32], [69, 0.48], [74, 0.64]].forEach(([m, at]) => note(sfxBus, { f: hz(m), at, len: 2.2 - at, type: "sawtooth", vol: 0.09, attack: 0.05, cut: 1500 }));
      [86, 90, 93, 98].forEach((m, i) => bell(m, 0.7 + i * 0.1, 0.08));
    },
    coin: () => { note(sfxBus, { f: 988, len: 0.09, type: "square", vol: 0.05 }); note(sfxBus, { f: 1319, at: 0.08, len: 0.35, type: "square", vol: 0.05 }); },
    chest: () => { note(sfxBus, { f: 70, to: 130, len: 0.3, type: "sawtooth", vol: 0.12, cut: 500 }); [0.3, 0.38, 0.47, 0.58].forEach((at, i) => note(sfxBus, { f: 988 * [1, 1.33, 1.12, 1.5][i], at, len: 0.25, type: "square", vol: 0.045 })); },
    undo: () => { note(sfxBus, { f: 440, to: 220, len: 0.25, type: "triangle", vol: 0.15 }); },
    deny: () => { note(sfxBus, { f: 130, len: 0.12, type: "square", vol: 0.06, cut: 700 }); note(sfxBus, { f: 98, at: 0.12, len: 0.2, type: "square", vol: 0.06, cut: 700 }); },
    spirit: () => { note(sfxBus, { f: 660, to: 990, len: 0.3, vol: 0.12, attack: 0.05 }); note(sfxBus, { f: 990, to: 1320, at: 0.12, len: 0.4, vol: 0.07, attack: 0.05 }); },
  };
  function play(name) {
    if (!set.sfxOn || !wake()) return;
    sfxBus.gain.value = set.sfx;
    sounds[name]();
  }

  /* ---- music: slow minor chords, a low drone, sparse harp notes and wind ---- */
  const CHORDS = [[38, 57, 62, 65], [34, 58, 62, 65], [31, 58, 62, 67], [33, 57, 61, 64], [38, 57, 60, 65], [36, 55, 60, 64], [34, 53, 58, 62], [33, 57, 61, 64]];
  const BAR = 6.4;
  function playBar(at, chord) {
    note(musicBus, { f: hz(chord[0]), at, len: BAR + 1.5, type: "triangle", vol: 0.2, attack: 1.4 });
    for (const m of chord.slice(1)) for (const cents of [-5, 6]) note(musicBus, { f: hz(m) * 2 ** (cents / 1200), at, len: BAR + 2.5, type: "sawtooth", vol: 0.03, attack: 2.4, cut: 620 });
    for (let i = 0; i < 8; i++) if (Math.random() < (i === 0 ? 0.9 : 0.42)) {
      const m = chord[1 + ((Math.random() * 3) | 0)] + (Math.random() > 0.5 ? 24 : 12);
      note(musicBus, { f: hz(m), at: at + (i * BAR) / 8 + Math.random() * 0.04, len: 2.6, type: "triangle", vol: 0.055 });
    }
  }
  function schedule() {
    while (nextBar < ctx.currentTime + 4) {
      nextBar = Math.max(nextBar, ctx.currentTime + 0.1);
      playBar(nextBar - ctx.currentTime, CHORDS[bar++ % CHORDS.length]);
      nextBar += BAR;
    }
  }
  function startWind() {
    const n = ctx.sampleRate * 4, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    wind = ctx.createBufferSource();
    const f = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain();
    wind.buffer = b;
    wind.loop = true;
    f.type = "bandpass";
    f.frequency.value = 420;
    f.Q.value = 1.4;
    g.gain.value = 0.035;
    lfo.frequency.value = 0.09;
    depth.gain.value = 210;
    lfo.connect(depth).connect(f.frequency);
    wind.connect(f).connect(g).connect(musicBus);
    lfo.start();
    wind.start();
  }

  // Call from a click or slider so the browser allows sound
  function apply(settings) {
    Object.assign(set, settings);
    if (sfxBus) sfxBus.gain.value = set.sfx;
    if (set.musicOn) {
      if (!wake()) return;
      if (!wind) startWind();
      musicBus.gain.setTargetAtTime(set.music, ctx.currentTime, 0.4);
      if (!timer) { schedule(); timer = setInterval(schedule, 1000); }
    } else if (musicBus) {
      musicBus.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
      clearInterval(timer);
      timer = null;
    }
  }
  return { play, apply };
})();
