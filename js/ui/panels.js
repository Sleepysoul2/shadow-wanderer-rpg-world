/* The panels around the town: character, menu and sound on the left; Puff, the next stage, growth and the calendar on the right;
   today, the chest and the records below. */
SW.panels = (() => {
  const { $, h, icon, bar, num, tally } = SW.dom, G = SW.game, D = SW.data, T = SW.town;
  let month = null;

  // The adventure keeps its own record; this only reads where it left off
  const where = (log) => (log.rest === "wake" || log.rest === "hearth" ? "The Last Hearth" : "Whispering Woods");
  const art = (pic, k, cls = "") => h("img.px" + cls, { src: T.url(pic), width: (pic?.width || 16) * k, height: (pic?.height || 16) * k, alt: "" });

  function hero(s, taken) {
    const lv = G.hero(s), st = G.stats(lv.level), sparks = G.sparks(s, taken);
    const row = (label, value, cls, id) => h("p.stat" + (cls || ""), { id }, h("span", {}, label), value);
    $("hero").replaceChildren(
      h("div.face", {}, art(T.hero(lv.level, s.equip.cloak), 4)),
      h("div.id", {}, h("h2", {}, s.name), h("b.lv", {}, `Level ${lv.level}`)),
      h("p.rank", {}, G.title(lv.level)),
      bar(lv.xp, lv.need, "Character XP"), h("p.small.split", {}, h("span", {}, "XP"), h("span", {}, `${num(lv.xp)} / ${num(lv.need)}`)),
      h("div.stat-list", {},
        row("Health", h("b", {}, num(st.health)), ".hp"), row("Attack", h("b", {}, num(st.attack))),
        row("Gold", tally("gold", s.gold), ".au", "purse"), row("Sparks", tally("sparks", sparks), ".spk"),
        s.elixirs > 0 && row("Elixirs", h("b", {}, String(s.elixirs))), s.wards > 0 && row("Streak Wards", h("b", {}, String(s.wards)))));
  }
  function nav(current, act, taken) {
    const NAV = [["home", "Town", "home"], ["path", "Growth", "path"], ["bazaar", taken.includes("silas") ? "Silas\u2019s shop" : "Shop", "bazaar"], ["journal", "Journal", "journal"], ["options", "Settings", "settings"]];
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

  const named = (r) => r.name.replace(/^The /, "the ").replace(/^Street/, "the street");
  // Puff always knows what to do next. Returns [face, words]
  function advice(s, today, taken) {
    const d = G.day(s, today), n = G.count(d), r = G.nextRepair(s, taken), sparks = (k) => `${k === 1 ? "One more spark" : `${k} more sparks`}`;
    if (!s.quests.length) return ["", "The quest board is empty. What would you like to do today?"];
    if (r?.id === "hearth") return r.short ? ["scared", "It\u2019s so cold here. Finish one real quest and it makes a spark. Then we can wake the fire."] : ["happy", "We have a spark! Come on, let\u2019s take it to the great fire."];
    if (r?.open && !r.short) return ["happy", `We have enough sparks for ${named(r)}! Can we do it now?`];
    if (n && n >= d.total) return ["sleepy", "Everything done. I\u2019m going to sleep by the fire a little."];
    if (r?.open) return ["brave", `${sparks(r.short)} and we can bring back ${named(r)}.`];
    return r ? ["", r.ask] : ["happy", "Look at it. Every window is lit. You did that."];
  }
  function puff(s, today, taken) {
    const lv = G.hero(s).level, [face, words] = advice(s, today, taken), pic = T.puff(lv, s.equip.spirit, face);
    SW.scene.setFace(face);
    return h("section.panel.puff", {}, h("div.perch", {}, art(pic, lv >= 12 ? 2 : 4, ".bob")), h("div", {}, h("h2", {}, "Puff"), h("p", {}, words)));
  }
  function stage(s, act, log) {
    const taken = log.taken, st = D.stages.find((x) => !x.done || !taken.includes(x.done)), lv = G.hero(s).level, shut = !st.soon && lv < st.level && !s.settings.all, here = where(log);
    const state = st.soon ? "Not built yet. It will open at Level " + st.level + "." : shut ? `Opens at Level ${st.level}. You are Level ${lv}.` : lv < st.level ? "Open for testing." : "Open now.";
    return h("section.panel.next", {}, h("h2", {}, "Next stage"),
      h("img.px.view-of" + (st.soon || shut ? ".far" : ""), { src: T.src["stage-" + st.id], width: 320, height: 168, alt: "" }),
      h("h3", {}, st.name), h("p", {}, st.goal), h("p.small", {}, state),
      h("button.btn.venture", { id: "venture", onclick: act.adventure }, st.soon || shut ? `Return to ${here}` : taken.length ? "Go with Puff" : "Wake up"),
      h("p.small.no-keys", {}, "The adventure needs a computer with a keyboard."));
  }
  function growth(s) {
    const lv = G.hero(s).level, i = D.growth.filter(([l]) => l <= lv).length - 1, now = G.stats(lv), next = G.stats(lv + 1);
    return h("section.panel", {}, h("header", {}, h("h2", {}, "Growth"), h("a.more", { href: "#path" }, "All levels")),
      h("p.gains", {}, `Level ${lv + 1}: `, h("b", {}, `+${next.health - now.health} Health`), ", ", h("b", {}, `+${next.attack - now.attack} Attack`)),
      h("ol.growth", {}, D.growth.slice(i, i + 4).map(([l, name, text]) => h("li" + (l <= lv ? ".got" : ""), {}, h("i", { "aria-label": `Level ${l}` }, String(l)), h("div", {}, h("b", {}, name), h("span", {}, text))))));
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

  function progress(s, today) {
    const d = G.day(s, today), n = G.count(d), total = Math.max(d.total, n);
    return h("section.panel", {}, h("h2", {}, "Today\u2019s progress"),
      h("p.big", {}, h("b", {}, String(n)), ` of ${total} quests complete`),
      h("div.seals", { role: "img", "aria-label": `${n} of ${total} quests complete` }, Array.from({ length: total }, (_, i) => h("i" + (i < n ? ".lit" : "")))),
      h("p.small", {}, d.bonus ? `All done: +${D.allClear.xp} XP and +${D.allClear.gold} gold earned.` : `Finish them all for +${D.allClear.xp} XP and +${D.allClear.gold} gold.`));
  }
  function chest(s, today, act) {
    const d = G.day(s, today), n = G.count(d), streak = G.streak(s, today);
    return h("section.panel", {}, h("h2", {}, "Daily chest"),
      d.chest ? h("p.chest.open", {}, icon("chestOpen", 48), h("span", {}, h("b", {}, `+${d.chest} gold claimed`), "The chest returns tomorrow"))
        : h("button.chest", { id: "chest", disabled: !n, onclick: act.chest }, icon("chest", 48), h("span", {}, h("b", {}, n ? "Open the chest" : "Still locked"), n ? `${G.chestGold(s, today)} gold inside` : "Complete one quest to unlock")),
      h("div.week", {}, D.chest.map((g, i) => { const at = streak ? (streak - 1) % 7 : -1; return h("i" + (i < at ? ".past" : i === at ? ".now" : ""), { title: `Streak day ${i + 1}: ${g} gold` }, String(g)); })),
      h("p.small", {}, "Chest gold grows with your streak."));
  }

  function records(s, today) {
    const week = Array.from({ length: 7 }, (_, i) => G.shift(today, i - 6));
    const done = Object.values(s.days).reduce((a, d) => a + G.count(d), 0);
    const stat = (ic, value, label) => h("div", {}, icon(ic), h("b", {}, num(value)), h("span", {}, label));
    return h("section.panel", {}, h("h2", {}, "Statistics"),
      h("div.records", {}, h("div.stats", {}, stat("flame", G.streak(s, today), "day streak"), stat("path", s.bestStreak, "best streak"), stat("done", done, "quests done"), stat("gold", s.goldEarned, "gold earned")),
      h("div.chart", {}, week.map((k) => {
        const d = s.days[k], n = G.count(d), pc = n ? Math.min(100, (n / Math.max(1, d.total)) * 100) : 0;
        const name = G.date(k).toLocaleDateString(undefined, { weekday: "short" });
        return h("div" + (k === today ? ".today" : ""), { role: "img", title: `${name}: ${n} quests`, "aria-label": `${name}: ${n} quests` }, h("u", {}, n ? String(n) : ""), h("s", {}, h("i", { style: `height:${pc}%` })), h("span", {}, name.slice(0, 2)));
      }))));
  }
  const right = (s, today, act, log) => $("right").replaceChildren(puff(s, today, log.taken), stage(s, act, log), growth(s), calendar(s, today, act));
  const foot = (s, today, act) => $("foot").replaceChildren(progress(s, today), chest(s, today, act), records(s, today));

  return { where, hero, nav, sound, right, foot };
})();
