/* Saving and loading. One JSON object in localStorage. */
SW.store = (() => {
  const KEY = "shadow-wanderer-save", WOODS = "shadow-wanderer-adventure", D = SW.data;
  let saveFailed = false;

  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const fresh = () => ({
    v: 1, name: "Wanderer", totalXp: 0, gold: 0, goldEarned: 0, bestStreak: 0, elixirs: 0, wards: 0,
    skills: Object.fromEntries(Object.keys(D.skills).map((k) => [k, 0])),
    quests: D.startingQuests.map((q) => ({ id: id(), ...q })),
    rewards: D.startingRewards.map((r) => ({ id: id(), ...r })),
    days: {}, journal: [], log: [],
    owned: ["cloak-violet", "spirit-violet"], equip: { cloak: "violet", spirit: "violet" },
    settings: { musicOn: false, music: 0.5, sfxOn: false, sfx: 0.6, calm: false, all: false },
  });

  // Rebuilds a save field by field, so an old, edited or damaged file can't break the game.
  function clean(raw) {
    if (!raw || typeof raw !== "object" || raw.v !== 1) throw new Error("This is not a Shadow Wanderer save.");
    const f = fresh();
    const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
    const arr = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : []);
    const num = (v, d = 0) => (Number.isFinite(v) && v >= 0 ? v : d);
    const vol = (v, d) => Math.min(1, num(v, d));
    const str = (v, max = 200) => String(v ?? "").slice(0, max);
    const skill = (v) => (Object.hasOwn(D.skills, v) ? v : "discipline");
    const s = { ...f, name: str(raw.name, 24) || f.name };
    for (const k of ["totalXp", "gold", "goldEarned", "bestStreak", "elixirs", "wards"]) s[k] = Math.floor(num(raw[k]));
    for (const k in f.skills) s.skills[k] = Math.floor(num(obj(raw.skills)[k]));
    s.quests = arr(raw.quests).map((q) => ({ id: str(q.id, 40) || id(), title: str(q.title, 60), note: str(q.note, 120), skill: skill(q.skill), diff: Object.hasOwn(D.difficulty, q.diff) ? q.diff : "easy" }));
    s.rewards = arr(raw.rewards).map((r) => ({ id: str(r.id, 40) || id(), title: str(r.title, 60), cost: Math.max(1, Math.floor(num(r.cost, 1))) }));
    for (const [key, d] of Object.entries(obj(raw.days))) {
      if (!/^\d{4}-\d\d-\d\d$/.test(key)) continue;
      const done = {};
      for (const [qid, a] of Object.entries(obj(obj(d).done))) {
        done[str(qid, 40)] = { title: str(obj(a).title, 60), skill: skill(obj(a).skill), xp: num(obj(a).xp), skillXp: num(obj(a).skillXp), gold: num(obj(a).gold), elixir: !!obj(a).elixir };
      }
      const skip = Array.isArray(obj(d).skip) ? obj(d).skip.map((q) => str(q, 40)).slice(0, 200) : [];
      s.days[key] = { done, total: num(obj(d).total), bonus: !!obj(d).bonus, chest: num(obj(d).chest), ward: !!obj(d).ward, ...(skip.length && { skip }) };
    }
    s.journal = arr(raw.journal).map((j) => ({ id: str(j.id, 40) || id(), at: num(j.at), text: str(j.text, 5000) }));
    s.log = arr(raw.log).map((l) => ({ at: num(l.at), icon: SW.icons && !SW.icons.names.includes(l.icon) ? "path" : str(l.icon, 30), text: str(l.text) })).slice(0, 400);
    for (const it of D.shop) {
      const k = `${it.kind}-${it.id}`;
      if (it.kind !== "use" && Array.isArray(raw.owned) && raw.owned.includes(k) && !s.owned.includes(k)) s.owned.push(k);
    }
    for (const kind of ["cloak", "spirit"]) if (s.owned.includes(`${kind}-${obj(raw.equip)[kind]}`)) s.equip[kind] = raw.equip[kind];
    const o = obj(raw.settings);
    s.settings = { musicOn: !!o.musicOn, music: vol(o.music, 0.5), sfxOn: !!o.sfxOn, sfx: vol(o.sfx, 0.6), calm: !!o.calm, all: !!o.all };
    return s;
  }

  function load() {
    let text = null;
    try {
      text = localStorage.getItem(KEY);
      if (text) return clean(JSON.parse(text));
    } catch (e) {
      console.warn("Save could not be read; keeping a copy and starting fresh.", e);
      try { if (text) localStorage.setItem(KEY + "-damaged", text); } catch { /* storage is unavailable */ }
    }
    return fresh();
  }
  function save(s) {
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
      saveFailed = false;
    } catch (e) {
      console.warn("Progress could not be saved.", e);
      saveFailed = true;
    }
    return !saveFailed;
  }

  /* What the adventure remembers lives in its own record, so the quests' save never changes for it */
  function cleanWoods(raw) {
    const o = raw && typeof raw === "object" && raw.v === 1 ? raw : { rest: "wake" }, // no record yet: the story begins in the village
      n = (v, max = 9999) => (Number.isFinite(v) && v > 0 ? Math.min(max, Math.floor(v)) : 0);
    const list = (v) => (Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === "string" && x.length < 40))].slice(0, 400) : []);
    return { v: 1, wave: n(o.wave, 3), lit: o.lit === true, rest: typeof o.rest === "string" ? o.rest.slice(0, 20) : "shrine", taken: list(o.taken), seen: list(o.seen), ember: n(o.ember, 4), cap: n(o.cap), shard: n(o.shard), iron: n(o.iron), key: o.key === true };
  }
  function woods() { try { return cleanWoods(JSON.parse(localStorage.getItem(WOODS))); } catch { return cleanWoods(null); } }
  function saveWoods(log) { try { localStorage.setItem(WOODS, JSON.stringify(log)); return true; } catch (e) { console.warn("The adventure could not be saved.", e); return false; } }

  return { KEY, fresh, clean, load, save, id, cleanWoods, woods, saveWoods };
})();
