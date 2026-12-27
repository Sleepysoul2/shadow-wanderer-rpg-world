/* The rules. Each action changes the state it is given and returns what happened.
   No drawing or storage here, so the rules can be tested alone (see tests/). */
SW.game = (() => {
  const D = SW.data;

  /* ---- dates: local calendar days as YYYY-MM-DD ---- */
  const key = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const date = (k) => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
  const shift = (k, n) => { const d = date(k); d.setDate(d.getDate() + n); return key(d); };

  /* ---- levels are always worked out from total XP ---- */
  function level(total, need) {
    let lv = 1;
    while (total >= need(lv)) total -= need(lv++);
    return { level: lv, xp: total, need: need(lv) };
  }
  const hero = (s) => level(s.totalXp, D.charXp);
  const skill = (s, id) => level(s.skills[id], D.skillXp);
  const title = (lv) => D.titles.filter(([l]) => l <= lv).pop()[1];

  /* ---- days and streaks ---- */
  const day = (s, k) => s.days[k] || (s.days[k] = { done: {}, total: s.quests.length, bonus: false, chest: 0, ward: false });
  const count = (d) => (d ? Object.keys(d.done).length : 0);
  // Counts back from today. Today only adds to the streak, it never breaks it.
  function run(s, today, hit) {
    let n = hit(s.days[today]) ? 1 : 0;
    for (let k = shift(today, -1); s.days[k] && (hit(s.days[k]) || s.days[k].ward); k = shift(k, -1)) if (hit(s.days[k])) n++;
    return n;
  }
  const streak = (s, today) => run(s, today, (d) => count(d) > 0);
  const questStreak = (s, id, today) => run(s, today, (d) => !!d && Object.hasOwn(d.done, id));

  const log = (s, icon, text) => {
    s.log.unshift({ at: Date.now(), icon, text });
    s.log.length = Math.min(s.log.length, 400);
  };
  const syncTotal = (s, today) => {
    const d = day(s, today), live = s.quests.map((q) => q.id);
    d.total = live.length + Object.keys(d.done).filter((id) => !live.includes(id)).length;
    return d;
  };

  // Call when the game opens and when midnight passes. Spends wards on missed days.
  function openDay(s, today) {
    const played = Object.keys(s.days).filter((k) => k < today && (count(s.days[k]) || s.days[k].ward)).sort();
    const last = played[played.length - 1];
    let used = 0;
    if (last) {
      const missed = [];
      for (let k = shift(last, 1); k < today && missed.length <= s.wards; k = shift(k, 1)) missed.push(k);
      if (missed.length && missed.length <= s.wards) {
        for (const k of missed) day(s, k).ward = true;
        used = missed.length;
        s.wards -= used;
        log(s, "ward", `${used === 1 ? "A Streak Ward" : used + " Streak Wards"} protected your streak`);
      }
    }
    syncTotal(s, today);
    return used;
  }

  function complete(s, id, today) {
    const q = s.quests.find((x) => x.id === id), d = day(s, today);
    if (!q || Object.hasOwn(d.done, id)) return null;
    const base = D.difficulty[q.diff], before = hero(s).level, skillBefore = skill(s, q.skill).level;
    const elixir = s.elixirs > 0, k = elixir ? 2 : 1;
    const award = { title: q.title, skill: q.skill, xp: base.xp * k, skillXp: base.skillXp * k, gold: base.gold, elixir };
    if (elixir) s.elixirs--;
    d.done[id] = award;
    syncTotal(s, today);
    s.totalXp += award.xp;
    s.skills[q.skill] += award.skillXp;
    s.gold += award.gold;
    s.goldEarned += award.gold;
    log(s, q.skill, `Completed “${q.title}”: +${award.xp} XP, +${award.gold} gold`);
    const allClear = s.quests.every((x) => Object.hasOwn(d.done, x.id)) && !d.bonus;
    if (allClear) {
      d.bonus = true;
      s.totalXp += D.allClear.xp;
      s.gold += D.allClear.gold;
      s.goldEarned += D.allClear.gold;
      log(s, "path", `All quests complete: +${D.allClear.xp} XP, +${D.allClear.gold} gold`);
    }
    s.bestStreak = Math.max(s.bestStreak, streak(s, today));
    const after = hero(s).level, skillAfter = skill(s, q.skill).level;
    if (after > before) log(s, "path", `Reached level ${after}, ${title(after)}`);
    if (skillAfter > skillBefore) log(s, q.skill, `${D.skills[q.skill].name} rose to level ${skillAfter}`);
    return { ...award, allClear, levelUp: after > before ? after : 0, skillUp: skillAfter > skillBefore ? skillAfter : 0 };
  }

  // One spark for every quest ever completed, less what the village has been given. taken: the adventure's own list
  const spent = (taken = []) => taken.reduce((n, id) => n + (Object.hasOwn(D.sparks, id) ? D.sparks[id] : 0), 0);
  const quests = (s) => Object.values(s.days).reduce((n, d) => n + count(d), 0);
  const sparks = (s, taken) => Math.max(0, quests(s) - spent(taken));

  // Takes back a quest ticked by mistake, unless its gold or its spark is already spent.
  function undo(s, id, today, taken = []) {
    const d = day(s, today), a = Object.hasOwn(d.done, id) && d.done[id];
    if (!a) return { ok: false, why: "That quest isn't complete." };
    const gold = a.gold + (d.bonus ? D.allClear.gold : 0);
    if (s.gold < gold) return { ok: false, why: "You already spent the gold from that quest." };
    if (spent(taken) && !sparks(s, taken)) return { ok: false, why: "The spark from that quest is already burning in the great fire." };
    s.gold -= gold;
    s.goldEarned -= gold;
    s.totalXp = Math.max(0, s.totalXp - a.xp - (d.bonus ? D.allClear.xp : 0));
    s.skills[a.skill] = Math.max(0, s.skills[a.skill] - a.skillXp);
    if (a.elixir) s.elixirs++;
    d.bonus = false;
    delete d.done[id];
    syncTotal(s, today);
    log(s, a.skill, `Took back “${a.title}”`);
    return { ok: true };
  }

  const chestGold = (s, today) => D.chest[(Math.max(1, streak(s, today)) - 1) % D.chest.length];
  function openChest(s, today) {
    const d = day(s, today);
    if (d.chest || !count(d)) return 0;
    d.chest = chestGold(s, today);
    s.gold += d.chest;
    s.goldEarned += d.chest;
    log(s, "chestOpen", `Opened the daily chest: +${d.chest} gold`);
    return d.chest;
  }

  function buy(s, item) {
    const k = `${item.kind}-${item.id}`;
    if (item.kind !== "use" && s.owned.includes(k)) {
      s.equip[item.kind] = item.id;
      return { ok: true, equipped: true };
    }
    if (s.gold < item.cost) return { ok: false, why: `You need ${item.cost - s.gold} more gold.` };
    s.gold -= item.cost;
    if (item.id === "elixir") s.elixirs++;
    else if (item.id === "ward") s.wards++;
    else { s.owned.push(k); s.equip[item.kind] = item.id; }
    log(s, item.icon || k, `Bought ${item.name} for ${item.cost} gold`);
    return { ok: true };
  }
  function claim(s, id) {
    const r = s.rewards.find((x) => x.id === id);
    if (!r) return { ok: false, why: "That reward is gone." };
    if (s.gold < r.cost) return { ok: false, why: `You need ${r.cost - s.gold} more gold.` };
    s.gold -= r.cost;
    log(s, "reward", `Claimed “${r.title}” for ${r.cost} gold`);
    return { ok: true, title: r.title };
  }

  return { key, date, shift, hero, skill, title, day, count, streak, questStreak, openDay, syncTotal, complete, undo, sparks, chestGold, openChest, buy, claim, log };
})();
