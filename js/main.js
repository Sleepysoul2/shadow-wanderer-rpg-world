/* Connects the rules, the save, the scene, the sound and the interface. */
(() => {
  const { $, h, icon, toast, form } = SW.dom, G = SW.game, D = SW.data;
  let s = SW.store.load(), today = G.key(), warned = false, whisperTimer, entering, venturing;
  s.settings.musicOn = false; // never start music without a click
  const quietMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isCalm = () => s.settings.calm || quietMotion;
  const pick = (list) => list[(Math.random() * list.length) | 0];

  function commit() {
    if (!SW.store.save(s) && !warned) {
      warned = true;
      toast("This browser is blocking storage, so progress won't be saved.", "ward", true);
    }
    render();
  }
  const PLACES = { home: "The Last Hearth", path: "Growth", bazaar: "The market corner", journal: "By the fire", options: "Settings" };
  // Plays the page's entrance: the scene lights up and the panels rise one by one
  function enter() {
    document.body.classList.remove("enter");
    void document.body.offsetWidth; // restarts the animation
    document.body.classList.add("enter");
    clearTimeout(entering);
    entering = setTimeout(() => document.body.classList.remove("enter"), 950);
  }
  const page = () => (Object.hasOwn(SW.views, location.hash.slice(1)) ? location.hash.slice(1) : "home");
  function render() {
    const focus = document.activeElement?.id, view = page(), log = SW.store.woods(), taken = log.taken;
    G.day(s, today);
    document.body.dataset.page = view;
    $("place").textContent = PLACES[view];
    SW.scene.set({ level: G.hero(s).level, ...s.equip, taken });
    $("today").textContent = G.date(today).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
    SW.panels.hero(s, taken);
    SW.panels.nav(view, act, taken);
    SW.panels.sound(s, act);
    SW.panels.right(s, today, act, log);
    SW.panels.foot(s, today, act);
    $("view").replaceChildren(...SW.views[view](s, today, act, taken));
    if (focus && document.activeElement?.id !== focus) $(focus)?.focus({ preventScroll: true });
  }

  function whisper(text) {
    $("whisper").textContent = text;
    $("whisper").classList.add("on");
    clearTimeout(whisperTimer);
    whisperTimer = setTimeout(() => $("whisper").classList.remove("on"), 5500);
  }
  function whisperProgress() {
    const n = G.count(s.days[today]);
    const yesterday = s.days[G.shift(today, -1)], away = !n && !G.count(yesterday) && !yesterday?.ward && Object.keys(s.days).some((k) => k < today && G.count(s.days[k]));
    whisper(pick(D.whispers[away ? "missed" : !n ? "none" : n >= s.quests.length ? "all" : "some"]));
  }
  function rise(lines) {
    if (isCalm()) return;
    $("rise").replaceChildren();
    lines.forEach(([text, cls], i) => {
      const el = h("b." + cls, { style: `top:${i * 40}px;animation-delay:${SW.scene.IMPACT + i * 0.2}s` }, text);
      $("rise").append(el);
      setTimeout(() => el.remove(), 3200 + i * 200);
    });
  }
  // Big rewards take the middle of the page, one after another
  const heralds = [];
  function herald(kind, title, line) {
    heralds.push([kind, title, line]);
    if (heralds.length === 1) announce();
  }
  function announce() {
    const [kind, title, line] = heralds[0];
    $("herald").replaceChildren(h("div.herald", {}, h("i.rays"), h("img.px", { src: SW.icons.emblem(kind), width: 360, height: 192, alt: "" }), h("b", {}, title), h("span", {}, line)));
    setTimeout(() => {
      $("herald").replaceChildren();
      heralds.shift();
      if (heralds.length) announce();
    }, 2800);
  }
  const middle = (el) => { const b = el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
  function coinsTo(from, n) {
    const purse = $("purse").lastChild, [, y] = middle(purse);
    if (y > 0 && y < innerHeight) SW.fx.stream(from, middle(purse), 0.9, "coin", n);
  }

  const act = {
    render,
    toggle(id, seal) {
      rollover();
      if (Object.hasOwn(G.day(s, today).done, id)) {
        const r = G.undo(s, id, today, SW.store.woods().taken);
        SW.audio.play(r.ok ? "undo" : "deny");
        if (!r.ok) return toast(r.why, "gold");
        return commit();
      }
      const from = middle(seal), r = G.complete(s, id, today);
      if (!r) return;
      commit();
      $("quest-" + id)?.classList.add("struck");
      SW.audio.play(r.levelUp ? "level" : "quest");
      setTimeout(() => SW.audio.play("coin"), 700);
      SW.scene.celebrate(r);
      SW.fx.shatter(...from);
      SW.fx.stream(from, SW.scene.heart(), SW.scene.IMPACT, "energy", 34);
      coinsTo(from, 7);
      rise([[`+${r.xp} XP`, "xp"], [`+${r.skillXp} ${D.skills[r.skill].name}`, "sk"], [`+${r.gold} gold`, "au"], ["+1 spark", "spk"]]);
      if (r.levelUp) setTimeout(herald, 1700, "path", `Level ${r.levelUp}`, G.title(r.levelUp));
      if (r.skillUp) toast(`${D.skills[r.skill].name} rose to level ${r.skillUp}`, r.skill);
      if (r.allClear) setTimeout(herald, 1700, "done", "All quests complete", `+${D.allClear.xp} XP and +${D.allClear.gold} gold`);
      whisperProgress();
    },
    skip(id) { G.skip(s, id, today); SW.audio.play("click"); commit(); },
    // Sparks are counted from quests, so paying for a repair only adds it to what the adventure remembers
    rebuild(id) {
      const log = SW.store.woods(), r = G.rebuild(s, id, log.taken);
      if (r.ok && !SW.store.saveWoods(log)) return toast("This browser is blocking storage, so the repair couldn't be saved.", "ward", true);
      SW.audio.play(r.ok ? "chest" : "deny");
      if (!r.ok) return toast(r.why, "home");
      commit();
      $("stage").scrollIntoView({ block: "nearest", behavior: isCalm() ? "auto" : "smooth" });
      SW.scene.rebuilt(id);
      toast(`Rebuilt: ${r.name}`, "home", true); // not a herald: that would cover the change itself
      whisper(pick(D.whispers.built));
    },
    saveQuest(q) {
      const old = s.quests.find((x) => x.id === q.id);
      if (!q.title) return;
      if (old) Object.assign(old, q); else s.quests.push({ ...q, id: SW.store.id() });
      G.syncTotal(s, today);
      commit();
    },
    removeQuest(id) {
      const q = s.quests.find((x) => x.id === id);
      form({ title: "Delete this quest?", text: `“${q.title}” will leave your board. XP and history you already earned stay.`, ok: "Delete quest", onsave: () => {
        s.quests = s.quests.filter((x) => x.id !== id);
        G.syncTotal(s, today);
        commit();
      } });
    },
    chest() {
      rollover();
      const gold = G.openChest(s, today);
      if (!gold) return;
      const from = middle($("chest").firstChild);
      commit();
      SW.audio.play("chest");
      SW.fx.fountain(...from);
      setTimeout(coinsTo, 500, from, 14);
      herald("chestOpen", `${gold} gold`, "from the daily chest");
    },
    buy(item) {
      const r = G.buy(s, item);
      SW.audio.play(r.ok ? (r.equipped ? "spirit" : "coin") : "deny");
      if (!r.ok) return toast(r.why, "gold");
      commit();
      if (!r.equipped) toast(`${item.name} is yours`, item.icon || `${item.kind}-${item.id}`);
    },
    claim(id) {
      const r = G.claim(s, id);
      SW.audio.play(r.ok ? "coin" : "deny");
      if (!r.ok) return toast(r.why, "gold");
      commit();
      toast(`Enjoy it, you earned this: ${r.title}`, "reward", true);
    },
    addReward(title, cost) {
      if (!title || !(cost >= 1)) return;
      s.rewards.push({ id: SW.store.id(), title, cost: Math.floor(cost) });
      commit();
    },
    dropReward(id) { s.rewards = s.rewards.filter((r) => r.id !== id); commit(); },
    write(text) { s.journal.unshift({ id: SW.store.id(), at: Date.now(), text }); commit(); },
    burn(id) { form({ title: "Delete this entry?", text: "The page can't be restored.", ok: "Delete entry", onsave: () => { s.journal = s.journal.filter((j) => j.id !== id); commit(); } }); },
    rename(name) { s.name = name.trim().slice(0, 24) || "Wanderer"; commit(); },
    openAll(on) { s.settings.all = on; commit(); },
    calm(on) { s.settings.calm = on; setCalm(); commit(); },
    sound(k, v) {
      s.settings[k] = v;
      SW.audio.apply(s.settings);
      SW.store.save(s);
      if (typeof v === "boolean") { render(); if (k === "sfxOn" && v) SW.audio.play("spirit"); }
    },
    // The adventure is loaded the first time it is opened. Its progress has its own record, so the quests are never touched.
    async adventure() {
      if (venturing) return;
      venturing = true;
      try {
        for (const f of SW.room ? [] : ["land", "poses", "actors", "figures", "combat", "shrine", "hearth", "wilds", "woods", "story", "room"]) await load(`js/rpg/${f}.js`);
        const log = SW.store.woods(), top = scrollY, focus = document.activeElement?.id;
        await SW.room.open({ calm: isCalm(), spirit: s.equip.spirit, name: s.name, log, where: SW.panels.where(log), who: () => ({ level: G.hero(s).level, sparks: G.sparks(s, log.taken), all: s.settings.all }), keep: SW.store.saveWoods, settings: { get musicOn() { return s.settings.musicOn; }, get sfxOn() { return s.settings.sfxOn; } }, sound: act.sound, onclose: () => { render(); SW.audio.rain(false); scrollTo(0, top); $(focus)?.focus({ preventScroll: true }); } });
              } catch { toast("The woods could not be reached. Check your connection and try again.", "ward", true); }
      venturing = false;
    },
    exportSave() {
      const a = h("a", { href: URL.createObjectURL(new Blob([JSON.stringify({ ...s, adventure: SW.store.woods() }, null, 1)], { type: "application/json" })), download: `shadow-wanderer-${today}.json` });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    },
    async importSave(file) {
      if (!file) return;
      let next, raw;
      try { raw = JSON.parse(await file.text()); next = SW.store.clean(raw); } catch { return toast("That file isn't a Shadow Wanderer save.", "ward"); }
      form({ title: "Load this save?", text: `It holds ${next.name}, level ${G.hero(next).level}, with ${next.gold} gold. It replaces the progress in this browser.`, ok: "Load save", onsave: () => { if (raw.adventure) SW.store.saveWoods(SW.store.cleanWoods(raw.adventure)); restart(next); } });
    },
    reset() { SW.store.saveWoods(SW.store.cleanWoods(null)); restart(SW.store.fresh()); },
  };
  const load = (src) => new Promise((ok, no) => document.head.append(h("script", { src, onload: ok, onerror: no })));
  function restart(next) {
    s = next;
    s.settings.musicOn = false;
    SW.audio.apply(s.settings);
    G.openDay(s, today);
    setCalm();
    location.hash = "home";
    commit();
  }

  function rollover() {
    if (G.key() === today) return;
    today = G.key();
    greet();
  }
  function greet() {
    const used = G.openDay(s, today);
    if (used) commit(); else render(); // an untouched new game is never written over a save
    if (used) toast(`${used === 1 ? "A Streak Ward" : used + " Streak Wards"} protected your streak`, "ward", true);
  }

  function setCalm() {
    document.body.classList.toggle("calm", isCalm());
    SW.scene.setCalm(isCalm());
    SW.fx.setCalm(isCalm());
  }
  document.body.classList.toggle("calm", isCalm());
  SW.fx.start(isCalm());
  greet();
  addEventListener("hashchange", () => { SW.audio.play("click"); render(); enter(); scrollTo(0, 0); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) rollover(); });
  setInterval(rollover, 30000);
  // another tab saved: use its progress instead of overwriting it
  addEventListener("storage", (e) => {
    if (e.key !== SW.store.KEY || !e.newValue) return;
    const musicOn = s.settings.musicOn;
    s = SW.store.load();
    s.settings.musicOn = musicOn;
    render();
  });

  setTimeout(async () => {
    try { await SW.scene.init($("stage"), isCalm(), () => { SW.audio.play("spirit"); whisper(pick(D.whispers.idle)); }); } catch (e) { console.warn("The town could not be drawn.", e); }
    render(); // the portraits can be dyed now that the art is loaded
    $("veil").classList.add("gone");
    enter();
    setTimeout(whisperProgress, 900);
  }, 30);
})();
