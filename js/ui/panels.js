/* The side columns: character, navigation and sound on the left; calendar, today and records on the right. */
SW.panels = (() => {
  const { $, h, icon, bar, num, tally } = SW.dom, G = SW.game, D = SW.data;
  const NAV = [["home", "Sanctum", "home"], ["path", "Progression", "path"], ["bazaar", "Bazaar", "bazaar"], ["journal", "Journal", "journal"], ["options", "Settings", "settings"]];
  let month = null, portrait = [];

  // The adventure keeps its own record; this only reads where it left off
  const where = (log) => (log.rest === "wake" || log.rest === "hearth" ? "The Last Hearth" : "Whispering Woods");
  function hero(s) {
    const log = SW.store.woods(), sparks = G.sparks(s, log.taken);
    $("venture").textContent = `Enter ${where(log)}`;
    const lv = G.hero(s);
    if (portrait[0] !== s.equip.cloak) portrait = [s.equip.cloak, SW.wanderer.portrait(SW.cloaks[s.equip.cloak])];
    $("hero").replaceChildren(
      h("div.face", {}, h("img.px", { src: portrait[1], width: 144, height: 144, alt: "" }), h("b.lv", { title: "Level" }, String(lv.level))),
      h("h2", {}, s.name), h("p.rank", {}, `Level ${lv.level} ${G.title(lv.level)}`),
      bar(lv.xp, lv.need, "Character XP"), h("p.small.split", {}, h("span", {}, "XP"), h("span", {}, `${num(lv.xp)} / ${num(lv.need)}`)),
      h("p.purse", { id: "purse" }, icon("gold"), tally("gold", s.gold), h("span", {}, "gold"),
        h("span.has", { title: "Sparks: one for each quest you finish. They bring the village back" }, h("i.spark", { "aria-hidden": "true" }), `${sparks} ${sparks === 1 ? "spark" : "sparks"}`),
        s.elixirs > 0 && h("span.has", { title: "Elixirs: your next quest gives double XP" }, icon("elixir"), String(s.elixirs)),
        s.wards > 0 && h("span.has", { title: "Streak Wards" }, icon("ward"), String(s.wards))));
  }
  function nav(current, act) {
    const links = NAV.map(([id, label, ic]) => h("a", { href: "#" + id, id: "nav-" + id, "aria-current": id === current && "page" }, icon(ic), h("span", {}, label)));
    links.splice(1, 0, h("a", { href: "#home", id: "nav-adventure", onclick: (e) => { e.preventDefault(); act.adventure(); } }, icon("strength"), h("span", {}, "Adventure")));
    $("nav").replaceChildren(...links);
  }
  function sound(s, act) {
    const o = s.settings;
    const row = (k, label, ic) => h("div.snd", {},
      h("button.toggle", { id: "snd-" + k, "aria-pressed": String(o[k + "On"]), "aria-label": label, onclick: () => act.sound(k + "On", !o[k + "On"]) }, icon(ic), h("span", {}, o[k + "On"] ? "On" : "Off")),
      h("label", {}, h("span", {}, label), h("input", { id: "vol-" + k, type: "range", min: 0, max: 1, step: 0.05, value: o[k], oninput: (e) => act.sound(k, +e.target.value) })));
    $("sound").replaceChildren(row("music", "Music", "music"), row("sfx", "Effects", "sound"));
  }

  function calendar(s, today, act) {
    month ||= today.slice(0, 7);
    const [y, m] = month.split("-").map(Number), first = new Date(y, m - 1, 1), last = new Date(y, m, 0).getDate();
    const move = (n) => () => { month = G.key(new Date(y, m - 1 + n, 1)).slice(0, 7); act.render(); };
    const cells = Array.from({ length: first.getDay() }, () => h("span"));
    for (let i = 1; i <= last; i++) {
      const k = `${month}-${String(i).padStart(2, "0")}`, d = s.days[k], n = G.count(d), part = n ? Math.min(1, n / Math.max(1, d.total)) : 0;
      const label = `${G.date(k).toLocaleDateString(undefined, { month: "long", day: "numeric" })}: ${n ? `${n} of ${d.total} quests` : d?.ward ? "protected by a ward" : "no quests"}`;
      const state = part >= 1 ? ".full" : part >= 0.5 ? ".half" : part ? ".some" : d?.ward ? ".ward" : "";
      cells.push(h("span.day" + state + (k === today ? ".today" : "") + (k > today ? ".later" : ""), { role: "img", title: label, "aria-label": label }, String(i)));
    }
    return h("section.panel", {}, h("header.cal", {},
      h("button.arrow", { id: "cal-prev", "aria-label": "Previous month", onclick: move(-1) }, "‹"),
      h("h2", {}, first.toLocaleDateString(undefined, { month: "long", year: "numeric" })),
      h("button.arrow", { id: "cal-next", "aria-label": "Next month", onclick: move(1), disabled: month >= today.slice(0, 7) }, "›")),
    h("div.days", {}, ["S", "M", "T", "W", "T", "F", "S"].map((d) => h("b", { "aria-hidden": "true" }, d)), cells),
    h("p.key", {}, h("i.some"), "Started", h("i.half"), "Half", h("i.full"), "All done"));
  }

  function progress(s, today, act) {
    const d = G.day(s, today), n = G.count(d), total = Math.max(d.total, n), streak = G.streak(s, today);
    const chest = d.chest ? h("p.chest.open", {}, icon("chestOpen", 48), h("span", {}, h("b", {}, `+${d.chest} gold claimed`), "The chest returns tomorrow"))
      : h("button.chest", { id: "chest", disabled: !n, onclick: act.chest }, icon("chest", 48), h("span", {}, h("b", {}, n ? "Open daily chest" : "Daily chest"), n ? `${G.chestGold(s, today)} gold inside` : "Complete one quest to unlock"));
    return h("section.panel", {}, h("h2", {}, "Today"),
      h("p.big", {}, h("b", {}, String(n)), ` of ${total} quests complete`),
      h("div.seals", { role: "img", "aria-label": `${n} of ${total} quests complete` }, Array.from({ length: total }, (_, i) => h("i" + (i < n ? ".lit" : "")))),
      chest,
      h("div.week", {}, D.chest.map((g, i) => { const at = streak ? (streak - 1) % 7 : -1; return h("i" + (i < at ? ".past" : i === at ? ".now" : ""), { title: `Streak day ${i + 1}: ${g} gold` }, String(g)); })),
      h("p.small", {}, "Chest gold grows with your streak."));
  }

  function records(s, today) {
    const week = Array.from({ length: 7 }, (_, i) => G.shift(today, i - 6));
    const done = Object.values(s.days).reduce((a, d) => a + G.count(d), 0);
    const stat = (ic, value, label) => h("div", {}, icon(ic), h("b", {}, num(value)), h("span", {}, label));
    return h("section.panel", {}, h("h2", {}, "Statistics"),
      h("div.stats", {}, stat("flame", G.streak(s, today), "day streak"), stat("path", s.bestStreak, "best streak"), stat("done", done, "quests done"), stat("gold", s.goldEarned, "gold earned")),
      h("div.chart", {}, week.map((k) => {
        const d = s.days[k], n = G.count(d), pc = n ? Math.min(100, (n / Math.max(1, d.total)) * 100) : 0;
        const name = G.date(k).toLocaleDateString(undefined, { weekday: "short" });
        return h("div" + (k === today ? ".today" : ""), { role: "img", title: `${name}: ${n} quests`, "aria-label": `${name}: ${n} quests` }, h("u", {}, n ? String(n) : ""), h("s", {}, h("i", { style: `height:${pc}%` })), h("span", {}, name.slice(0, 2)));
      })));
  }
  const right = (s, today, act) => $("right").replaceChildren(calendar(s, today, act), progress(s, today, act), records(s, today));

  return { where, hero, nav, sound, right };
})();
