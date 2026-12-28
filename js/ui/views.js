/* The pages under the town: Town, Growth, Shop, Journal and Settings. */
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

  function quest(s, q, today, act, taken) {
    const day = s.days[today], award = Object.hasOwn(day.done, q.id) && day.done[q.id], off = !award && !!day.skip?.includes(q.id);
    const gain = award || D.difficulty[q.diff], run = G.questStreak(s, q.id, today), sealed = award && G.sealed(s, q.id, today, taken);
    const state = award ? `Done. ${sealed || "Your spark is ready."}` : off ? "Skipped for today. It comes back tomorrow, and you can bring it back now." : q.note || `Trains ${D.skills[q.skill].name}`;
    return h("li.quest" + (award ? ".done" : off ? ".off" : ""), { id: "quest-" + q.id },
      h("button.seal", { id: "seal-" + q.id, disabled: off, "aria-pressed": String(!!award), "aria-label": `${award ? "Undo" : "Complete"} ${q.title}`, title: award ? "Take back" : off ? "Skipped today" : "Complete", onclick: (e) => act.toggle(q.id, e.currentTarget) }),
      icon(q.skill, 48),
      h("div.what", {}, h("h3", {}, q.title), h("p", {}, state),
        h("p.meta", {}, h("span." + q.diff, {}, icon("gem-" + q.diff), D.difficulty[q.diff].name), h("span", {}, `+${gain.skillXp} ${D.skills[q.skill].name}`), run > 0 && h("span.run", {}, icon("flame"), `${run} day streak`))),
      h("div.gain", { "aria-label": award ? "Rewards earned" : "Rewards" }, h("span.xp", {}, `+${gain.xp} XP`), h("span.au", {}, `+${gain.gold} gold`), h("span.spk", {}, "+1 spark")),
      h("div.tools", {}, h("button.edit", { id: "edit-" + q.id, "aria-label": `Edit ${q.title}`, onclick: () => questForm(act, q) }, "Edit"),
        !award && h("button.edit", { id: "skip-" + q.id, "aria-label": off ? `Bring back ${q.title}` : `Skip ${q.title} for today`, onclick: () => act.skip(q.id) }, off ? "Bring back" : "Skip today")));
  }
  // The next thing the town needs, what it costs and what will change
  function repair(s, taken, act) {
    const r = G.nextRepair(s, taken), built = D.repairs.filter((x) => taken.includes(x.id)).length, ready = r && r.open && !r.short;
    const marks = h("ol.marks", { "aria-label": `${built} of ${D.repairs.length} repairs done` }, D.repairs.map((x) => { const on = taken.includes(x.id); return h("li" + (on ? ".on" : x.id === r?.id ? ".next" : ""), {}, x.name.replace(/^(The|Street) (\w)/, (_, a, b) => b.toUpperCase())); }));
    if (!r) return h("section.panel.repair", {}, h("header", {}, h("h2", {}, "The town is whole"), h("p", {}, "Every fire is lit and everyone is home.")), marks);
    const status = !r.open ? r.lock : r.short ? `You need ${r.short} more ${r.short === 1 ? "spark" : "sparks"}. Every real quest you finish makes one.` : r.id === "hearth" ? "You have the spark. Carry it to the fire yourself." : "You have enough sparks.";
    return h("section.panel.repair", {},
      h("header", {}, h("h2", {}, `Next: ${r.name}`), h("b.count", {}, `${Math.min(r.have, r.cost)} of ${r.cost} ${r.cost === 1 ? "spark" : "sparks"}`)),
      h("div.mend", {}, h("div", {}, bar(Math.min(r.have, r.cost), r.cost, `Sparks for ${r.name}`), h("p", {}, h("b", {}, "What will change: "), r.gives), h("p.small", { id: "repair-status" }, status, r.have > r.cost && ` You hold ${r.have}.`)),
        r.id === "hearth" ? h("button.btn.venture", { id: "rebuild", class: "btn venture" + (ready ? "" : " ghost"), onclick: act.adventure }, ready ? "Go to the fire" : "Visit the fire")
          : h("button.btn", { id: "rebuild", disabled: !ready, "aria-describedby": "repair-status", onclick: () => act.rebuild(r.id) }, ready ? "Rebuild" : r.open ? "Not enough sparks" : "Locked")),
      marks);
  }
  const skillCard = (s, id) => {
    const l = G.skill(s, id), k = D.skills[id];
    return h("li.skill", {}, icon(id, 48), h("div", {}, h("p.split", {}, h("b", {}, k.name), h("span", {}, `Level ${l.level}`)), bar(l.xp, l.need, `${k.name} XP`),
      h("p.small.split", {}, h("span", {}, k.hint), h("span", {}, `${l.xp} / ${l.need}`))));
  };

  function home(s, today, act, taken) {
    const done = s.quests.filter((q) => Object.hasOwn(s.days[today].done, q.id)), open = s.quests.filter((q) => !done.includes(q)), off = (q) => (s.days[today].skip?.includes(q.id) ? 1 : 0);
    const list = (qs) => h("ul.quests", {}, qs.map((q) => quest(s, q, today, act, taken)));
    return [
      repair(s, taken, act),
      h("section.panel", {}, h("header", {}, h("h2", {}, "Today\u2019s real quests"), h("button.btn", { id: "add-quest", onclick: () => questForm(act) }, "New quest")),
        !s.quests.length ? h("p.empty", {}, "The board is bare. Add something you want to do in your own life, and it becomes your first quest.")
          : open.length ? list([...open].sort((a, b) => off(a) - off(b))) : h("p.empty", {}, "Every quest is done. They all come back tomorrow."),
        done.length > 0 && [h("h3.group", {}, `Completed today (${done.length})`), list(done)]),
    ];
  }

  function path(s) {
    const lv = G.hero(s);
    return [
      h("section.panel", {}, h("header", {}, h("h2", {}, "Growth"), h("p", {}, `${num(s.totalXp)} XP earned in all. Every level adds 12 Health and 1 Attack.`)),
        h("ol.titles", {}, D.growth.map(([l, name, text], i) => {
          const now = lv.level >= l && (!D.growth[i + 1] || lv.level < D.growth[i + 1][0]);
          return h("li" + (now ? ".now" : lv.level >= l ? ".past" : ""), { "aria-current": now && "step" }, h("i", {}, String(l)), h("div", {}, h("b", {}, name), h("p.small", {}, text)), h("span", {}, now ? "You are here" : lv.level >= l ? "Earned" : `Level ${l}`));
        }))),
      h("section.panel", {}, h("header", {}, h("h2", {}, "Skills")), h("ul.skills", {}, Object.keys(D.skills).map((id) => skillCard(s, id)))),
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
      shelf("Relics", "Help for hard days", "use"), shelf("Cloaks", "Worn by the Wanderer", "cloak"), shelf("Coats for Puff", "Dyes for Puff\u2019s coat", "spirit"),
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
        h("label.check", {}, h("input", { id: "open-all", type: "checkbox", checked: s.settings.all, onchange: (e) => act.openAll(e.target.checked) }), h("span", {}, h("b", {}, "Open all stages (for testing)"), "Lets you walk into Whispering Woods without lighting the great fire or reaching Level 2. Rebuilding the town still needs sparks.")),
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
