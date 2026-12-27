/* Small helpers for building the interface. Text always goes in as text, never as HTML. */
SW.dom = (() => {
  const $ = (id) => document.getElementById(id);

  // h("button.gold", { onclick, id }, "Text", child)
  function h(spec, props, ...kids) {
    const [tag, ...cls] = spec.split("."), el = document.createElement(tag);
    if (cls.length) el.className = cls.join(" ");
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith("on") || k === "value") el[k] = v;
      else if (k === "style") el.style.cssText = v;
      else el.setAttribute(k, v === true ? "" : v);
    }
    el.append(...kids.flat(Infinity).filter((x) => x != null && x !== false));
    return el;
  }
  const icon = (name, size = 24) => h("img.px", { src: SW.icons.url(name), width: size, height: size, alt: "" });
  const num = (n) => n.toLocaleString();
  const was = {}; // last shown bars and totals, so they grow from there
  function bar(value, max, label) {
    const to = Math.min(100, (value / max) * 100), from = was[label] <= to ? was[label] : 0, fill = h("i", { style: `width:${label in was ? from : to}%` });
    was[label] = to;
    if (from !== to) requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.width = to + "%"; }));
    return h("div.bar", { role: "progressbar", "aria-valuenow": value, "aria-valuemin": 0, "aria-valuemax": max, "aria-label": label }, fill);
  }
  // A total that counts up to its new value
  function tally(name, value) {
    const from = was[name] ?? value, el = h("b", {}, num(value)), start = performance.now();
    was[name] = value;
    if (from === value || document.body.classList.contains("calm")) return el;
    const step = (now) => {
      const k = Math.min(1, Math.max(0, (now - start - 700) / 900));
      el.textContent = num(Math.round(from + (value - from) * k));
      if (k < 1 && el.isConnected) requestAnimationFrame(step);
    };
    el.textContent = num(from);
    requestAnimationFrame(step);
    return el;
  }

  function toast(text, iconName, big) {
    const el = h("div.toast" + (big ? ".big" : ""), {}, iconName && icon(iconName, 48), h("span", {}, text));
    if ($("toasts").children.length > 2) $("toasts").firstChild.remove();
    $("toasts").append(el);
    setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 400); }, big ? 4500 : 3000);
  }

  // One shared dialog. fields: [{ id, label, type, value, options, ... }]
  function form({ title, fields = [], text, ok, danger, onsave }) {
    const dlg = $("dialog"), close = () => dlg.close();
    const inputs = fields.map((f) => {
      const { label, options, type = "text", ...rest } = f;
      const control = options
        ? h("select", { ...rest, value: null }, options.map(([v, t]) => h("option", { value: v, selected: v === f.value }, t)))
        : h("input", { type, autocomplete: "off", ...rest });
      return h("label.field", {}, h("span", {}, label), control);
    });
    dlg.replaceChildren(h("form", {
      method: "dialog",
      onsubmit: (e) => {
        e.preventDefault();
        const v = Object.fromEntries(fields.map((f) => [f.id, dlg.querySelector("#" + f.id).value.trim()]));
        close();
        onsave(v);
      },
    }, h("h2", {}, title), text && h("p", {}, text), inputs,
    h("div.actions", {}, danger && h("button.btn.ghost.danger", { type: "button", onclick: () => { close(); danger.run(); } }, danger.label),
      h("button.btn.ghost", { type: "button", onclick: close }, "Cancel"), h("button.btn", { type: "submit" }, ok))));
    dlg.showModal();
  }

  return { $, h, icon, bar, num, tally, toast, form };
})();
