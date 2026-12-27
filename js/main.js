/* Connects the rules, the save, the scene, the sound and the interface. */
(() => {
  const { $, h, icon, toast, form } = SW.dom, G = SW.game, D = SW.data;
  let s = SW.store.load(), today = G.key(), warned = false, whisperTimer;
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
  const page = () => (Object.hasOwn(SW.views, location.hash.slice(1)) ? location.hash.slice(1) : "home");
  function render() {
    const focus = document.activeElement?.id, view = page();
    G.day(s, today);
    document.body.dataset.page = view;
    $("today").textContent = G.date(today).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
    SW.panels.hero(s);
    SW.panels.nav(view);
    SW.panels.sound(s, act);
    SW.panels.right(s, today, act);
    $("view").replaceChildren(...SW.views[view](s, today, act));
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
    whisper(pick(D.whispers[!n ? "none" : n >= s.quests.length ? "all" : "some"]));
  }
  function rise(lines) {
    if (isCalm()) return;
    $("rise").replaceChildren();
    lines.forEach(([text, cls], i) => {
      const el = h("b." + cls, { style: `top:${i * 40}px;animation-delay:${0.5 + i * 0.22}s` }, text);
      $("rise").append(el);
      setTimeout(() => el.remove(), 2900 + i * 220);
    });
  }
  // Sparks and coins that fly from the broken seal to the purse
  function scatter(x, y) {
    if (isCalm()) return;
    const purse = $("purse").getBoundingClientRect(), seen = purse.bottom > 0 && purse.top < innerHeight;
    for (let i = 0; i < 26; i++) {
      const coin = i < 6, el = coin ? icon("gold") : h("i"), a = Math.random() * 6.28, r = 30 + Math.random() * 80;
      el.className = coin ? "px mote coin" : "mote";
      el.style.left = x + "px";
      el.style.top = y + "px";
      document.body.append(el);
      const out = `translate(${Math.cos(a) * r}px, ${Math.sin(a) * r}px)`;
      const end = coin && seen ? `translate(${purse.left + 12 - x}px, ${purse.top + 12 - y}px) scale(.7)` : `translate(${Math.cos(a) * r * 1.3}px, ${Math.sin(a) * r + 60}px) scale(0)`;
      el.animate([{ transform: "translate(0,0)", opacity: 1 }, { transform: out, opacity: 1, offset: 0.35, easing: "ease-in" }, { transform: end, opacity: coin && seen ? 1 : 0 }], { duration: coin ? 1000 + i * 60 : 600 + Math.random() * 500, easing: "ease-out" }).onfinish = () => el.remove();
    }
  }

  const act = {
    render,
    toggle(id, seal) {
      rollover();
      if (Object.hasOwn(G.day(s, today).done, id)) {
        const r = G.undo(s, id, today);
        SW.audio.play(r.ok ? "undo" : "deny");
        if (!r.ok) return toast(r.why, "gold");
        return commit();
      }
      const box = seal.getBoundingClientRect(), r = G.complete(s, id, today);
      if (!r) return;
      commit();
      $("quest-" + id)?.classList.add("struck");
      SW.audio.play(r.levelUp ? "level" : "quest");
      setTimeout(() => SW.audio.play("coin"), 700);
      SW.scene.celebrate(r);
      scatter(box.left + box.width / 2, box.top + box.height / 2);
      rise([[`+${r.xp} XP`, "xp"], [`+${r.skillXp} ${D.skills[r.skill].name}`, "sk"], [`+${r.gold} gold`, "au"]]);
      if (r.levelUp) toast(`Level ${r.levelUp}: ${G.title(r.levelUp)}`, "path", true);
      if (r.skillUp) toast(`${D.skills[r.skill].name} rose to level ${r.skillUp}`, r.skill);
      if (r.allClear) toast(`Every quest complete: +${D.allClear.xp} XP, +${D.allClear.gold} gold`, "done", true);
      whisperProgress();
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
      const b = $("chest").getBoundingClientRect();
      commit();
      SW.audio.play("chest");
      scatter(b.left + 40, b.top + 30);
      toast(`The chest holds ${gold} gold`, "chestOpen");
    },
    buy(item) {
      const r = G.buy(s, item);
      SW.audio.play(r.ok ? (r.equipped ? "spirit" : "coin") : "deny");
      if (!r.ok) return toast(r.why, "gold");
      commit();
      SW.scene.setLook(s.equip);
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
    calm(on) { s.settings.calm = on; SW.scene.setCalm(isCalm()); commit(); },
    sound(k, v) {
      s.settings[k] = v;
      SW.audio.apply(s.settings);
      SW.store.save(s);
      if (typeof v === "boolean") { render(); if (k === "sfxOn" && v) SW.audio.play("spirit"); }
    },
    exportSave() {
      const a = h("a", { href: URL.createObjectURL(new Blob([JSON.stringify(s, null, 1)], { type: "application/json" })), download: `shadow-wanderer-${today}.json` });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    },
    async importSave(file) {
      if (!file) return;
      let next;
      try { next = SW.store.clean(JSON.parse(await file.text())); } catch { return toast("That file isn't a Shadow Wanderer save.", "ward"); }
      form({ title: "Load this save?", text: `It holds ${next.name}, level ${G.hero(next).level}, with ${next.gold} gold. It replaces the progress in this browser.`, ok: "Load save", onsave: () => restart(next) });
    },
    reset() { restart(SW.store.fresh()); },
  };
  function restart(next) {
    s = next;
    s.settings.musicOn = false;
    SW.audio.apply(s.settings);
    G.openDay(s, today);
    SW.scene.setLook(s.equip);
    SW.scene.setCalm(isCalm());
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

  document.documentElement.style.setProperty("--panel", `url(${SW.icons.panel("#2c2352")})`);
  document.documentElement.style.setProperty("--wall", `url(${SW.icons.wall()})`);
  greet();
  addEventListener("hashchange", () => { SW.audio.play("click"); render(); scrollTo(0, 0); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) rollover(); });
  setInterval(rollover, 30000);
  // another tab saved: use its progress instead of overwriting it
  addEventListener("storage", (e) => {
    if (e.key !== SW.store.KEY || !e.newValue) return;
    const musicOn = s.settings.musicOn;
    s = SW.store.load();
    s.settings.musicOn = musicOn;
    SW.scene.setLook(s.equip);
    render();
  });

  setTimeout(async () => {
    await SW.scene.init($("stage"), s.equip, isCalm(), () => { SW.audio.play("spirit"); whisper(pick(D.whispers.idle)); });
    $("veil").classList.add("gone");
    setTimeout(whisperProgress, 900);
  }, 30);
})();
