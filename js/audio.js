/* All sound is made in the browser with Web Audio; there are no audio files.
   Nothing plays until the player turns music or effects on. */
SW.audio = (() => {
  let ctx, musicBus, sfxBus, echo, timer, wind, rainfall, raining = false, nextBar = 0, bar = 0;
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
    /* the adventure */
    step: () => hiss(sfxBus, { len: 0.06, vol: 0.05, from: 500, to: 260 }),
    tread: () => hiss(sfxBus, { len: 0.05, vol: 0.025, from: 420, to: 220 }),
    scuff: () => hiss(sfxBus, { len: 0.2, vol: 0.1, from: 900, to: 260 }),
    thud: () => { thump(80, 0.3, 0.55); hiss(sfxBus, { len: 0.18, vol: 0.2, from: 600, to: 120 }); },
    jump: () => hiss(sfxBus, { len: 0.16, vol: 0.09, from: 400, to: 1100 }),
    land: () => { thump(110, 0.12, 0.22); hiss(sfxBus, { len: 0.1, vol: 0.1, from: 500, to: 200 }); },
    dodge: () => { hiss(sfxBus, { len: 0.28, vol: 0.16, from: 300, to: 1500 }); hiss(sfxBus, { at: 0.2, len: 0.12, vol: 0.08, from: 700, to: 250 }); },
    swing: () => hiss(sfxBus, { len: 0.14, vol: 0.22, from: 900 * vary(), to: 3200 }),
    swing3: () => hiss(sfxBus, { len: 0.2, vol: 0.28, from: 500 * vary(), to: 2600 }),
    heavy: () => { hiss(sfxBus, { len: 0.3, vol: 0.34, from: 260, to: 2000 }); note(sfxBus, { f: 160, to: 60, len: 0.25, type: "sawtooth", vol: 0.1, cut: 400 }); },
    bigSwing: () => { hiss(sfxBus, { len: 0.26, vol: 0.3, from: 220, to: 1300 }); },
    ready: () => { note(sfxBus, { f: 520, to: 1040, len: 0.2, type: "triangle", vol: 0.12 }); bell(86, 0.05, 0.06, 0.5); },
    hit: () => { thump(190 * vary(), 0.12, 0.4); hiss(sfxBus, { len: 0.09, vol: 0.4, from: 2400, to: 500 }); },
    crunch: () => { thump(130, 0.24, 0.6); hiss(sfxBus, { len: 0.16, vol: 0.5, from: 1800, to: 240 }); hiss(sfxBus, { at: 0.03, len: 0.2, vol: 0.2, from: 500, to: 130 }); },
    clang: () => { const k = vary(); for (const [f, v] of [[1240, 0.11], [1873, 0.08], [2790, 0.05]]) note(sfxBus, { f: f * k, len: 0.34, type: "triangle", vol: v }); hiss(sfxBus, { len: 0.05, vol: 0.4, from: 5000, to: 2600 }); thump(170, 0.08, 0.25); },
    break: () => { sounds.crunch(); for (let i = 0; i < 6; i++) note(sfxBus, { f: 700 + Math.random() * 1900, at: 0.03 + i * 0.055, len: 0.22, type: "triangle", vol: 0.07 }); },
    slam: () => { thump(95, 0.5, 0.8); hiss(sfxBus, { len: 0.4, vol: 0.4, from: 700, to: 90 }); },
    tell: () => { note(sfxBus, { f: 1480, to: 1760, len: 0.16, type: "triangle", vol: 0.09 }); note(sfxBus, { f: 740, to: 880, len: 0.2, vol: 0.09 }); },
    snarl: () => { note(sfxBus, { f: 210, to: 90, len: 0.32, type: "sawtooth", vol: 0.16, cut: 900 }); hiss(sfxBus, { len: 0.3, vol: 0.18, from: 900, to: 350 }); },
    yelp: () => { note(sfxBus, { f: 420, to: 110, len: 0.4, type: "sawtooth", vol: 0.12, cut: 1200 }); hiss(sfxBus, { at: 0.3, len: 1, vol: 0.09, from: 600, to: 3500 }); },
    die: () => { note(sfxBus, { f: 120, to: 38, len: 1, type: "sawtooth", vol: 0.2, cut: 420 }); thump(80, 0.4, 0.5, 0.55); hiss(sfxBus, { at: 0.7, len: 1.3, vol: 0.1, from: 500, to: 3500 }); },
    wave: () => { note(sfxBus, { f: 73, to: 69, len: 1.6, type: "sawtooth", vol: 0.16, attack: 0.3, cut: 420 }); note(sfxBus, { f: 77, to: 73, len: 1.6, type: "sawtooth", vol: 0.12, attack: 0.4, cut: 420 }); },
    hurt: () => { thump(150, 0.2, 0.55); hiss(sfxBus, { len: 0.14, vol: 0.35, from: 1500, to: 260 }); note(sfxBus, { f: 230, to: 120, len: 0.2, type: "triangle", vol: 0.16 }); },
    fall: () => { sounds.hurt(); note(sfxBus, { f: 110, to: 41, len: 2, type: "sawtooth", vol: 0.16, cut: 360 }); thump(70, 0.5, 0.5, 0.8); },
    perfect: () => { bell(81, 0, 0.12, 1.2); bell(88, 0.06, 0.09, 1); hiss(sfxBus, { len: 0.5, vol: 0.12, from: 4000, to: 500 }); },
    cast: () => { note(sfxBus, { f: 180, to: 720, len: 0.24, type: "sawtooth", vol: 0.1, cut: 1400 }); hiss(sfxBus, { len: 0.24, vol: 0.14, from: 400, to: 3000 }); },
    burst: () => { thump(110, 0.6, 0.8); hiss(sfxBus, { len: 0.6, vol: 0.4, from: 3000, to: 200 }); note(sfxBus, { f: 880, to: 110, len: 0.5, type: "triangle", vol: 0.14 }); },
    won: () => [62, 69, 74].forEach((m, i) => bell(m, i * 0.12, 0.09)),
    clear: () => [50, 57, 62, 66, 69, 74].forEach((m, i) => bell(m, i * 0.14, 0.11, 2)),
    relight: () => { hiss(sfxBus, { len: 1.6, vol: 0.2, from: 200, to: 2600 }); [[38, 0], [50, 0], [57, 0.2], [62, 0.4], [66, 0.6], [69, 0.8]].forEach(([m, at]) => note(sfxBus, { f: hz(m), at, len: 3.4 - at, type: "sawtooth", vol: 0.08, attack: 0.3, cut: 1300 })); },
    thunder: () => { hiss(sfxBus, { len: 2.4, vol: 0.5, from: 160, to: 45 }); thump(60, 1.4, 0.3); },
  };
  const vary = () => 0.9 + Math.random() * 0.2;
  const thump = (f, len, vol, at = 0) => note(sfxBus, { f, to: f * 0.36, at, len, vol });
  function play(name) {
    if (!set.sfxOn || !wake()) return;
    sfxBus.gain.value = set.sfx;
    sounds[name]();
  }

  /* ---- music: slow minor chords, a low drone, sparse harp notes and wind ---- */
  const CHORDS = [[38, 57, 62, 65], [34, 58, 62, 65], [31, 58, 62, 67], [33, 57, 61, 64], [38, 57, 60, 65], [36, 55, 60, 64], [34, 53, 58, 62], [33, 57, 61, 64]];
  const BAR = 6.4;
  let mode = "calm"; // calm: as ever | cold: almost nothing | warm: fuller, brighter | hush: held breath | fight: a pulse underneath
  function playBar(at, chord) {
    if (mode === "hush") return;
    if (mode === "cold") return note(musicBus, { f: hz(chord[0]), at, len: BAR + 1.5, type: "triangle", vol: 0.13, attack: 2.4 });
    if (mode === "fight") for (let i = 0; i < 16; i++) note(musicBus, { f: hz(chord[0] - (i % 8 === 6 ? 1 : 0)), at: at + (i * BAR) / 16, len: 0.34, type: "sawtooth", vol: i % 4 ? 0.09 : 0.17, cut: 300 });
    if (mode === "warm") [0, 2, 3, 2].forEach((k, i) => note(musicBus, { f: hz(chord[k] + (k ? 12 : 24)), at: at + (i * BAR) / 4, len: 3, type: "sine", vol: 0.08, attack: 0.02 }));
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
  const noiseLoop = () => {
    const n = ctx.sampleRate * 4, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), s = ctx.createBufferSource();
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    s.buffer = b;
    s.loop = true;
    return s;
  };
  // Rain is an effect, so it follows the Effects switch
  function rain(on = raining) {
    raining = on;
    if (!rainfall && !(on && set.sfxOn && wake())) return;
    if (!rainfall) {
      const s = noiseLoop(), f = ctx.createBiquadFilter();
      rainfall = ctx.createGain();
      rainfall.gain.value = 0.0001;
      f.type = "highpass";
      f.frequency.value = 1800;
      s.connect(f).connect(rainfall).connect(sfxBus);
      s.start();
    }
    sfxBus.gain.value = set.sfx;
    rainfall.gain.setTargetAtTime(on && set.sfxOn ? 0.028 : 0, ctx.currentTime, 0.4);
  }
  function startWind() {
    wind = noiseLoop();
    const f = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain();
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

  // What the music should feel like. Bars are laid down up to four seconds ahead, so what is queued fades under the change
  function mood(m) {
    if (m === mode) return;
    mode = m;
    if (!timer) return;
    musicBus.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.25);
    if (m === "hush") return;
    nextBar = ctx.currentTime + 0.9; schedule();
    musicBus.gain.setTargetAtTime(set.music, ctx.currentTime + 0.8, 0.5);
  }

  // Call from a click or slider so the browser allows sound
  function apply(settings) {
    Object.assign(set, settings);
    if (sfxBus) sfxBus.gain.value = set.sfx;
    rain();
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
  return { play, rain, apply, mood };
})();
