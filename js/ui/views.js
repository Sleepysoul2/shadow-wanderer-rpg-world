/* The pages under the scene: Sanctum, Progression, Bazaar, Journal and Settings. */
SW.views = (() => {
  const { h, icon, bar, num, form } = SW.dom, G = SW.game, D = SW.data;
  const skillOptions = Object.entries(D.skills).map(([k, v]) => [k, `${v.name}: ${v.hint}`]);
  const diffOptions = Object.entries(D.difficulty).map(([k, v]) => [k, `${v.name}: ${v.xp} XP, ${v.gold} gold`]);
  let draft = "";

  const questForm = (act, q) => form({
    title: q ? "Edit quest" : "New daily quest", ok: q ? "Save quest" : "Add quest",
    fields: [
      { id: "f-title", label: "Quest name", required: true, maxlength: 60, placeholder: "Walk the Old Road", value: q?.title ?? "" },
      { id: "f-note", label: "The habit", maxlength: 120, placeholder: "Take a 20 minute walk", value: q?.note ?? "" },
      { id: "f-skill", label: "Skill it trains", options: skillOptions, value: q?.skill ?? "strength" },
      { id: "f-diff", label: "Difficulty", options: diffOptions, value: q?.diff ?? "medium" },
    ],
    danger: q && { label: "Delete", run: () => act.removeQuest(q.id) },
    onsave: (v) => act.saveQuest({ id: q?.id, title: v["f-title"], note: v["f-note"], skill: v["f-skill"], diff: v["f-diff"] }),
  });

  function quest(s, q, today, act) {
    const award = Object.hasOwn(s.days[today].done, q.id) && s.days[today].done[q.id], gain = award || D.difficulty[q.diff], run = G.questStreak(s, q.id, today);
    return h("li.quest" + (award ? ".done" : ""), { id: "quest-" + q.id },
      h("button.seal", { id: "seal-" + q.id, "aria-pressed": String(!!award), "aria-label": `${award ? "Undo" : "Complete"} ${q.title}`, title: award ? "Take back" : "Complete", onclick: (e) => act.toggle(q.id, e.currentTarget) }),
      h("span.socket", {}, icon(q.skill, 48)),
      h("div.what", {}, h("h3", {}, q.title), h("p", {}, q.note || D.skills[q.skill].name), h("p.diff." + q.diff, {}, icon("gem-" + q.diff, 24), D.difficulty[q.diff].name)),
      h("div.gain", {}, h("span.xp", {}, `+${gain.xp} XP`), h("span.sk", {}, `+${gain.skillXp} ${D.skills[q.skill].name}`), h("span.au", {}, icon("gold"), `${gain.gold}`)),
      h("span.run", { title: `${run} day streak` }, run > 0 && [icon("flame"), String(run)]),
      h("button.edit", { id: "edit-" + q.id, "aria-label": `Edit ${q.title}`, onclick: () => questForm(act, q) }, "Edit"));
  }
  const skillCard = (s, id, full) => {
    const l = G.skill(s, id), k = D.skills[id];
    return h("li.skill", {}, h("span.socket", {}, icon(id, 48)), h("div", {}, h("p.split", {}, h("b", {}, k.name), h("span", {}, `Level ${l.level}`)), bar(l.xp, l.need, `${k.name} XP`),
      h("p.small.split", {}, h("span", {}, full ? k.hint : ""), h("span", {}, `${l.xp} / ${l.need}`))));
  };

  function home(s, today, act) {
    const left = s.quests.filter((q) => !Object.hasOwn(s.days[today].done, q.id)).length;
    return [
      h("section.panel", {}, h("header", {}, h("h2", {}, "Daily quests"),
        h("p", {}, !s.quests.length ? "" : left ? `Finish all for +${D.allClear.xp} XP and +${D.allClear.gold} gold` : "All complete. The sanctum is alight."),
        h("button.btn", { id: "add-quest", onclick: () => questForm(act) }, "New quest")),
      s.quests.length ? h("ul.quests", {}, s.quests.map((q) => quest(s, q, today, act))) : h("p.empty", {}, "The board is bare. Add a habit you want to keep, and it becomes your first quest.")),
      h("section.panel", {}, h("header", {}, h("h2", {}, "Skills"), h("a.more", { href: "#path" }, "View progression")),
        h("ul.skills", {}, Object.keys(D.skills).map((id) => skillCard(s, id)))),
    ];
  }

  function path(s) {
    const lv = G.hero(s);
    return [
      h("section.panel", {}, h("header", {}, h("h2", {}, "The path of titles"), h("p", {}, `${num(s.totalXp)} XP earned in all`)),
        h("ol.titles", {}, D.titles.map(([l, name], i) => {
          const now = lv.level >= l && (!D.titles[i + 1] || lv.level < D.titles[i + 1][0]);
          return h("li" + (now ? ".now" : lv.level >= l ? ".past" : ""), { "aria-current": now && "step" }, h("i", {}, String(l)), h("b", {}, name), h("span", {}, now ? "You are here" : lv.level >= l ? "Earned" : `Level ${l}`));
        }))),
      h("section.panel", {}, h("header", {}, h("h2", {}, "Skills")), h("ul.skills", {}, Object.keys(D.skills).map((id) => skillCard(s, id, true)))),
    ];
  }

  function bazaar(s, today, act) {
    const price = (n) => [icon("gold"), num(n)];
    const card = (it) => {
      const key = `${it.kind}-${it.id}`, own = s.owned.includes(key), on = s.equip[it.kind] === it.id, have = it.id === "elixir" ? s.elixirs : it.id === "ward" ? s.wards : 0;
      return h("li.ware" + (on ? ".on" : ""), {}, icon(it.icon || key, 72), h("h3", {}, it.name), h("p", {}, it.text, have > 0 && ` You hold ${have}.`),
        h("button.btn", { id: "buy-" + key, disabled: on, "aria-label": on ? `${it.name}, equipped` : own ? `Equip ${it.name}` : `Buy ${it.name} for ${it.cost} gold`, class: "btn" + (own ? " ghost" : s.gold < it.cost ? " poor" : ""), onclick: () => act.buy(it) }, on ? "Equipped" : own ? "Equip" : price(it.cost)));
    };
    const shelf = (title, note, kind) => h("section.panel", {}, h("header", {}, h("h2", {}, title), h("p", {}, note)), h("ul.wares", {}, D.shop.filter((i) => i.kind === kind).map(card)));
    const rewardForm = () => form({
      title: "New reward", ok: "Add reward", text: "A real treat you'll allow yourself once you've earned the gold.",
      fields: [{ id: "f-reward", label: "Reward", required: true, maxlength: 60, placeholder: "A new book" }, { id: "f-cost", label: "Price in gold", type: "number", min: 1, max: 99999, step: 1, required: true, value: "100" }],
      onsave: (v) => act.addReward(v["f-reward"], +v["f-cost"]),
    });
    return [
      h("section.panel", {}, h("header", {}, h("h2", {}, "Your rewards"), h("p", {}, "Real treats, paid for in gold"), h("button.btn", { id: "add-reward", onclick: rewardForm }, "New reward")),
        s.rewards.length ? h("ul.treats", {}, s.rewards.map((r) => h("li", {}, icon("reward", 48), h("b", {}, r.title),
          h("button.btn", { id: "claim-" + r.id, class: "btn" + (s.gold < r.cost ? " poor" : ""), "aria-label": `Claim ${r.title} for ${r.cost} gold`, onclick: () => act.claim(r.id) }, price(r.cost)),
          h("button.edit", { id: "drop-" + r.id, "aria-label": `Remove ${r.title}`, onclick: () => act.dropReward(r.id) }, "Remove")))) : h("p.empty", {}, "Nothing here yet. Add a treat worth working for.")),
      shelf("Relics", "Help for hard days", "use"), shelf("Cloaks", "Worn by the Wanderer", "cloak"), shelf("Spirit flames", "Changes your companion and the sanctum's fire", "spirit"),
    ];
  }

  const when = (at) => new Date(at).toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  function journal(s, today, act) {
    const box = h("textarea", { id: "entry", rows: 4, maxlength: 5000, placeholder: "What did the day ask of you?", "aria-label": "New journal entry", value: draft, oninput: (e) => { draft = e.target.value; } });
    const groups = [];
    for (const l of s.log) {
      const k = G.key(new Date(l.at));
      if (groups[groups.length - 1]?.k !== k) groups.push({ k, list: [] });
      groups[groups.length - 1].list.push(l);
    }
    return [
      h("section.panel", {}, h("header", {}, h("h2", {}, "Journal")), box,
        h("div.actions", {}, h("button.btn", { id: "write", onclick: () => { if (draft.trim()) { act.write(draft.trim()); draft = ""; act.render(); } else box.focus(); } }, "Save entry")),
        h("ul.entries", {}, s.journal.map((j) => h("li", {}, h("p.small.split", {}, h("time", {}, when(j.at)), h("button.edit", { id: "burn-" + j.id, "aria-label": `Delete entry from ${when(j.at)}`, onclick: () => act.burn(j.id) }, "Delete")), h("p.text", {}, j.text))))),
      h("section.panel", {}, h("header", {}, h("h2", {}, "Activity history")),
        groups.length ? groups.map((g) => [h("h3.date", {}, g.k === today ? "Today" : G.date(g.k).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })),
          h("ul.log", {}, g.list.map((l) => h("li", {}, icon(l.icon), h("span", {}, l.text), h("time", {}, new Date(l.at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })))))]) : h("p.empty", {}, "Your deeds will be written here as you complete quests.")),
    ];
  }

  function options(s, today, act) {
    return [
      h("section.panel.options", {}, h("header", {}, h("h2", {}, "Settings")),
        h("label.field", {}, h("span", {}, "Character name"), h("input", { id: "name", maxlength: 24, autocomplete: "off", value: s.name, onchange: (e) => act.rename(e.target.value) })),
        h("label.check", {}, h("input", { id: "calm", type: "checkbox", checked: s.settings.calm, onchange: (e) => act.calm(e.target.checked) }), h("span", {}, h("b", {}, "Still scene"), "Stops the animation. Useful on slow devices or if motion bothers you.")),
        h("label.check", {}, h("input", { id: "open-all", type: "checkbox", checked: s.settings.all, onchange: (e) => act.openAll(e.target.checked) }), h("span", {}, h("b", {}, "Open all stages (for testing)"), "Lets you walk into Whispering Woods without lighting the great fire or reaching Level 2.")),
        h("p.small", {}, "Music and effect volumes are in the sound panel.")),
      h("section.panel.options", {}, h("header", {}, h("h2", {}, "Your save")),
        h("p", {}, "Progress is kept in this browser only. Clearing your browser data erases it, so download a copy now and then. You can load that copy here or on another device."),
        h("div.actions.start", {}, h("button.btn", { id: "export", onclick: act.exportSave }, "Download save"),
          h("label.btn.ghost", {}, "Load save", h("input.hidden", { id: "import", type: "file", accept: ".json,application/json", onchange: (e) => { act.importSave(e.target.files[0]); e.target.value = ""; } })),
          h("button.btn.ghost.danger", { id: "reset", onclick: () => form({ title: "Start over?", text: "This erases your level, gold, quests, journal, history and everything found in the adventure in this browser. It can't be undone.", ok: "Erase everything", onsave: act.reset }) }, "Start over"))),
    ];
  }

  return { home, path, bazaar, journal, options };
})();
