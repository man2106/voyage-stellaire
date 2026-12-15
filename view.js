// Voyage stellaire : panneau de gauche en onglets (Voyage, Affichage, Objets) et filtres de la carte.
// Les réglages sont dans l'objet global VIEW (index.html) ; chaque partie de la carte les applique :
// étoiles de l'app (index.html), catalogue et ciel profond (sky.js), système solaire (solar.js).
(function () {
  const View = (window.View = {});
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  };
  const panel = document.getElementById("panel");
  const hex = (c) => "#" + c.toString(16).padStart(6, "0");

  // ---------- Onglets ----------
  const tabs = [...panel.querySelectorAll(".ptab")];
  const panes = { trip: document.getElementById("paneTrip"), view: document.getElementById("paneView"), list: document.getElementById("paneList") };
  let tab = "trip";
  function setTab(t, save = true) {
    tab = t;
    tabs.forEach(b => { const on = b.dataset.tab === t; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
    for (const k in panes) panes[k].hidden = k !== t;
    panel.querySelector(".body").scrollTop = 0;
    if (panel.classList.contains("min")) { panel.classList.remove("min"); document.getElementById("btnCollapse").textContent = "▾"; }
    if (t === "list") renderList();
    if (t === "view") renderCounts();
    if (save) store.set("vs-tab", t);
  }
  tabs.forEach(b => { b.onclick = () => setTab(b.dataset.tab); });
  View.setTab = setTab;

  // ---------- Onglet « Affichage » ----------
  const CATS = [
    { g: "Étoiles et galaxie", items: [
      ["proches", "Étoiles remarquables", "les destinations : proches ou célèbres", 0xffe3a8],
      ["catalogue", "Toutes les étoiles", "catalogue de plus de 8 000 étoiles", 0xcad7ff],
      ["ciel", "Ciel profond", "nébuleuses, amas et galaxies", 0xff8fb0],
      ["voie", "Voie lactée", "la bande lumineuse en arrière-plan", 0x8f9fd8],
      ["constellations", "Constellations", "les 88 figures du ciel ; dans le cockpit, elles se déforment", 0x6f8fd8],
      ["situation", "Notre place dans la galaxie", "nuages interstellaires, bulle locale, bras spiraux, centre galactique", 0x7fd8c8],
    ] },
    { g: "Système solaire", note: "visible en vue rapprochée du Soleil", items: [
      ["planetes", "Planètes et lunes", "la Lune et 20 lunes des planètes, visibles de près", 0xd9b37a],
      ["naines", "Planètes naines et astéroïdes", "Pluton, Cérès, Apophis…", 0xa08a7a],
      ["cometes", "Comètes", "Halley, 67P, Encke…", 0x7fc8e8],
      ["interstellaires", "Visiteurs interstellaires", "ʻOumuamua, Borissov, 3I/ATLAS", 0xffb0e0],
      ["sondes", "Sondes spatiales", "missions en activité", 0x9ff0c8],
      ["orbites", "Orbites et trajectoires", "", 0x6f7fb8],
      ["ceintures", "Ceintures et zones", "astéroïdes, troyens, Kuiper, disque épars, héliosphère, Oort", 0x8aa0c8],
    ] },
  ];
  const CLS = [["O", "bleues", "très chaudes, plus de 30 000 °C", 0x9bb0ff], ["B", "bleu-blanc", "10 000 à 30 000 °C", 0xaabfff],
    ["A", "blanches", "7 500 à 10 000 °C, comme Sirius et Véga", 0xcad7ff], ["F", "jaune-blanc", "6 000 à 7 500 °C", 0xf8f7ff],
    ["G", "jaunes", "5 300 à 6 000 °C, comme le Soleil", 0xfff1c8], ["K", "orange", "3 700 à 5 300 °C", 0xffd2a1],
    ["M", "rouges", "moins de 3 700 °C, les plus nombreuses", 0xffb07a]];
  const DSO = [["galaxie", "Galaxies"], ["nebuleuse", "Nébuleuses"], ["amas", "Amas d'étoiles"]];
  const AG = ["NASA", "ESA", "Chine", "Japon", "Inde", "Autres"];
  const MAGS = [[99, "Toutes"], [9, "Aux jumelles"], [6, "À l'œil nu"], [3, "Les plus brillantes"]];
  const LABELS = [["tous", "Tous"], ["essentiels", "Essentiels"], ["aucun", "Aucun"]];
  const PRESETS = [
    ["essentiel", "Essentiel", "Étoiles visibles à l'œil nu et noms principaux"],
    ["tout", "Tout afficher", "Tous les objets et tous les noms"],
    ["voisinage", "Voisinage (50 al)", "Seulement les étoiles à moins de 50 années-lumière"],
    ["planetes", "Étoiles à planètes", "Seulement les étoiles dont on connaît des planètes"],
    ["profond", "Ciel profond", "Nébuleuses, amas et galaxies, sans le fouillis d'étoiles"],
    ["solaire", "Système solaire", "Planètes, comètes et sondes, vue rapprochée"],
  ];
  // curseur de distance : 0..100 → 5 al … 20 millions d'al (100 = tout)
  const D0 = 5, D1 = 2e7;
  const v2ly = (v) => v >= 100 ? Infinity : D0 * Math.pow(D1 / D0, v / 100);
  const ly2v = (ly) => !isFinite(ly) ? 100 : Math.max(0, Math.min(100, 100 * Math.log(ly / D0) / Math.log(D1 / D0)));
  function fmtDistLy(ly) {
    if (!isFinite(ly)) return "toutes distances";
    if (ly < 1e6) return `jusqu'à ${fmtNum(ly < 100 ? Math.round(ly) : ly < 1000 ? Math.round(ly / 10) * 10 : Math.round(ly / 100) * 100)} al`;
    return `jusqu'à ${fmtNum(ly / 1e6, 1)} million${ly >= 2e6 ? "s" : ""} d'al`;
  }

  const vb = document.getElementById("viewBody");
  vb.innerHTML = `
    <div class="vgroup"><h2>Vues rapides</h2>
      <div class="chips" id="vPresets">${PRESETS.map(p => `<button class="chip" data-preset="${p[0]}" title="${esc(p[2])}">${esc(p[1])}</button>`).join("")}</div></div>
    ${CATS.map(g => `<div class="vgroup"><h2>${g.g}${g.note ? `<small> · ${g.note}</small>` : ""}</h2>
      ${g.items.map(c => `<button class="trow" data-cat="${c[0]}" role="switch"><span class="sw" style="--c:${hex(c[3])}"></span>
        <span class="tl">${esc(c[1])}${c[2] ? `<small>${esc(c[2])}</small>` : ""}</span><span class="tc" id="cnt-${c[0]}"></span></button>`).join("")}</div>`).join("")}
    <div class="vgroup"><h2>Type d'étoile <small>· couleur et température</small></h2>
      <div class="chips cls">${CLS.map(c => `<button class="chip" data-cls="${c[0]}" title="Étoiles ${c[1]} : ${esc(c[2])}"><span class="cdot" style="background:${hex(c[3])}"></span>${c[0]}<span class="cname"> ${c[1]}</span></button>`).join("")}</div>
      <p class="vnote" id="vClsNote"></p></div>
    <div class="vgroup"><h2>Genre d'objet du ciel profond</h2>
      <div class="chips">${DSO.map(d => `<button class="chip" data-dso="${d[0]}">${d[1]}</button>`).join("")}</div></div>
    <div class="vgroup"><h2>Distance depuis le Soleil <b id="vDistTxt"></b></h2>
      <input type="range" id="vDist" min="0" max="100" step="0.5" aria-label="Distance maximale">
      <div class="chips small">${[[10, "10 al"], [50, "50 al"], [500, "500 al"], [30000, "Voie lactée"], [Infinity, "Tout"]].map(d => `<button class="chip" data-dist="${d[0]}">${d[1]}</button>`).join("")}</div></div>
    <div class="vgroup"><h2>Éclat vu depuis la Terre</h2>
      <div class="seg">${MAGS.map(m => `<button class="chip" data-mag="${m[0]}">${m[1]}</button>`).join("")}</div></div>
    <div class="vgroup"><h2>Sondes par agence spatiale</h2>
      <div class="chips">${AG.map(a => `<button class="chip" data-ag="${a}">${a}</button>`).join("")}</div></div>
    <div class="vgroup"><h2>Autres critères</h2>
      <button class="trow" id="vPlanets" role="switch"><span class="sw" style="--c:#7ee0b0"></span><span class="tl">Seulement les étoiles avec planètes<small>systèmes planétaires connus</small></span><span class="tc" id="cnt-pl"></span></button></div>
    <div class="vgroup"><h2>Noms sur la carte</h2>
      <div class="seg">${LABELS.map(l => `<button class="chip" data-labels="${l[0]}">${l[1]}</button>`).join("")}</div></div>
    <div class="vsum"><span id="vTotal"></span><button class="chip" id="vReset">Réinitialiser</button></div>`;

  function sync() {
    vb.querySelectorAll("[data-cat]").forEach(b => { const on = !!VIEW.cat[b.dataset.cat]; b.classList.toggle("on", on); b.setAttribute("aria-checked", on); });
    vb.querySelectorAll("[data-cls]").forEach(b => b.classList.toggle("on", VIEW.cls.includes(b.dataset.cls)));
    vb.querySelectorAll("[data-dso]").forEach(b => b.classList.toggle("on", !!VIEW.dso[b.dataset.dso]));
    vb.querySelectorAll("[data-ag]").forEach(b => b.classList.toggle("on", !!VIEW.ag[b.dataset.ag]));
    vb.querySelectorAll("[data-mag]").forEach(b => b.classList.toggle("on", +b.dataset.mag === VIEW.mag));
    vb.querySelectorAll("[data-labels]").forEach(b => b.classList.toggle("on", b.dataset.labels === VIEW.labels));
    vb.querySelectorAll("[data-dist]").forEach(b => b.classList.toggle("on", +b.dataset.dist === VIEW.maxLy));
    const pb = document.getElementById("vPlanets"); pb.classList.toggle("on", !!VIEW.planetsOnly); pb.setAttribute("aria-checked", !!VIEW.planetsOnly);
    document.getElementById("vDist").value = ly2v(VIEW.maxLy);
    document.getElementById("vDistTxt").textContent = fmtDistLy(VIEW.maxLy);
    const offCls = CLS.filter(c => !VIEW.cls.includes(c[0])).map(c => c[1]);
    document.getElementById("vClsNote").textContent = offCls.length ? `Masquées : étoiles ${offCls.join(", ")}.` : "Touchez un type pour le masquer.";
    vb.querySelectorAll(".chips.cls, [data-dso]").forEach(() => {});
    // badge : nombre de réglages différents du réglage par défaut
    const D = VIEW_DEFAULT; let n = 0;
    for (const k in D.cat) if (!!VIEW.cat[k] !== !!D.cat[k]) n++;
    n += D.cls.length - VIEW.cls.length;
    for (const k in D.dso) if (!VIEW.dso[k]) n++;
    for (const k in D.ag) if (!VIEW.ag[k]) n++;
    if (isFinite(VIEW.maxLy)) n++;
    if (VIEW.mag !== 99) n++;
    if (VIEW.planetsOnly) n++;
    const badge = document.getElementById("fBadge");
    badge.hidden = !n; badge.textContent = n;
    PRESETS.forEach(p => { const b = vb.querySelector(`[data-preset="${p[0]}"]`); b.classList.toggle("on", same(presetView(p[0]))); });
  }
  const snap = (v) => JSON.stringify(Object.assign({}, v, { maxLy: isFinite(v.maxLy) ? v.maxLy : null }));
  const same = (v) => snap(v) === snap(VIEW);
  function presetView(name) {
    const v = JSON.parse(JSON.stringify(VIEW_DEFAULT)); v.maxLy = Infinity;
    if (name === "essentiel") { v.mag = 6; v.cat.ceintures = 0; }
    if (name === "tout") v.labels = "tous";
    if (name === "voisinage") { v.maxLy = 50; v.labels = "tous"; }
    if (name === "planetes") { v.planetsOnly = true; v.labels = "tous"; v.mag = 6; }
    if (name === "profond") { v.cat.proches = 0; v.mag = 3; v.labels = "tous"; }
    if (name === "solaire") { v.labels = "tous"; }
    return v;
  }
  function apply() {
    store.set("vs-view", snap(VIEW));
    if (window.Sky && Sky.ready) Sky.applyView();
    if (window.Solar && Solar.ready && Solar.applyView) Solar.applyView();
    sync();
    renderCounts();
    if (tab === "list") renderList();
  }
  View.apply = apply;

  vb.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    const d = b.dataset;
    if (d.cat) VIEW.cat[d.cat] = VIEW.cat[d.cat] ? 0 : 1;
    else if (d.cls) VIEW.cls = VIEW.cls.includes(d.cls) ? VIEW.cls.replace(d.cls, "") : "OBAFGKM".split("").filter(c => VIEW.cls.includes(c) || c === d.cls).join("");
    else if (d.dso) VIEW.dso[d.dso] = VIEW.dso[d.dso] ? 0 : 1;
    else if (d.ag) VIEW.ag[d.ag] = VIEW.ag[d.ag] ? 0 : 1;
    else if (d.mag) VIEW.mag = +d.mag;
    else if (d.labels) VIEW.labels = d.labels;
    else if (d.dist) VIEW.maxLy = +d.dist;
    else if (b.id === "vPlanets") VIEW.planetsOnly = !VIEW.planetsOnly;
    else if (d.preset) {
      Object.assign(VIEW, presetView(d.preset));
      if (d.preset === "solaire") { stopTrip(); viewSystem(0, 6.5); }
      else if (d.preset === "voisinage" && !Sky.cockpit) { systemView = null; focusOn(new THREE.Vector3(), mapRadius(50) * 1.2); }
    }
    else if (b.id === "vReset") Object.assign(VIEW, presetView("default"));
    else return;
    apply();
  });
  document.getElementById("vDist").addEventListener("input", e => { VIEW.maxLy = v2ly(+e.target.value); apply(); });

  // comptage des objets montrés
  function counts() {
    const c = {};
    c.proches = STARS.filter((s, i) => !s.k && i && starShown(i)).length;
    c.ciel = 0; c.catalogue = 0;
    if (window.Sky && Sky.ready) {
      Sky.dsoList.forEach(o => { if (!o.milky && Sky.dsoShown(o)) c.ciel++; });
      Sky.catalog.forEach(s => { if (!s.app && !s.sun && Sky.catShown(s)) c.catalogue++; });
    }
    if (window.Solar && Solar.ready) {
      const objs = Solar.objects();
      const n = (f) => objs.filter(x => f(x) && Solar.shown(x.o)).length;
      c.planetes = n(x => x.type === "planet" || x.type === "moon" || x.type === "satellite");
      c.naines = n(x => x.type === "small" && x.o.kind !== "comète");
      c.cometes = n(x => x.type === "small" && x.o.kind === "comète");
      c.interstellaires = n(x => x.type === "interstellar");
      c.sondes = n(x => x.type === "probe");
    }
    return c;
  }
  function renderCounts() {
    const c = counts();
    for (const k in c) { const el = document.getElementById("cnt-" + k); if (el) el.textContent = VIEW.cat[k] ? fmtNum(c[k]) : ""; }
    const pl = document.getElementById("cnt-pl"); if (pl) pl.textContent = VIEW.planetsOnly ? Object.keys(PLANETS).length - 1 : "";
    const total = ["proches", "catalogue", "ciel", "planetes", "naines", "cometes", "interstellaires", "sondes"].reduce((s, k) => s + (VIEW.cat[k] ? c[k] || 0 : 0), 0);
    document.getElementById("vTotal").textContent = `${fmtNum(total)} objets affichés`;
  }

  // ---------- Onglet « Objets » ----------
  const pl = panes.list;
  const SCOPES = [["sol", "Système solaire"], ["stars", "Étoiles"], ["dso", "Ciel profond"], ["exo", "Exoplanètes"], ["lieu", "Repères"]];
  let scope = store.get("vs-scope") || "sol", oq = "", limit = 150;
  pl.innerHTML = `
    <div class="osearch"><input id="oq" type="search" placeholder="Filtrer cette liste…" autocomplete="off" spellcheck="false" aria-label="Filtrer la liste"></div>
    <div class="seg scope">${SCOPES.map(s => `<button class="chip" data-scope="${s[0]}">${s[1]}</button>`).join("")}</div>
    <div class="ocount" id="oCount"></div>
    <div id="oList"></div>
    <p class="vnote" id="oNote"></p>`;
  pl.querySelector(".scope").addEventListener("click", e => { const b = e.target.closest("[data-scope]"); if (b) { scope = b.dataset.scope; limit = 150; store.set("vs-scope", scope); renderList(); panel.querySelector(".body").scrollTop = 0; } });
  document.getElementById("oq").addEventListener("input", e => { oq = norm(e.target.value); limit = 150; renderList(); });
  pl.addEventListener("click", e => { if (e.target.id === "oMore") { limit += 300; renderList(); } });
  const row = (key, name, sub, dist, dsub, color, extra = "") =>
    `<button class="orow" data-key="${esc(key)}"><span class="odot" style="background:${color};color:${color}"></span><span class="on">${esc(name)}${extra}<small>${esc(sub)}</small></span><span class="od">${dist}${dsub ? `<small>${dsub}</small>` : ""}</span></button>`;
  const fmtAu = (au) => (window.Solar && Solar.fmtDist) ? Solar.fmtDist(au) : fmtNum(au, 2) + " ua";
  function renderList() {
    pl.querySelectorAll("[data-scope]").forEach(b => b.classList.toggle("on", b.dataset.scope === scope));
    const match = (t) => !oq || oq.split(/\s+/).every(w => norm(t).includes(w));
    let html = "", n = 0, hidden = 0, note = "";
    const group = (title, rows) => { if (rows.length) html += `<div class="pgroup">${esc(title)} <span>${rows.length}</span></div>` + rows.join(""); n += rows.length; };
    if (scope === "sol") {
      if (!(window.Solar && Solar.ready)) { html = `<p class="vnote">Chargement…</p>`; }
      else {
        const objs = Solar.objects();
        const keep = (x) => { if (!match(x.o.n + " " + (x.o.en || "") + " " + (x.o.kind || "") + " " + (x.o.ag || ""))) return false; if (!Solar.shown(x.o)) { hidden++; return false; } return true; };
        const body = (x, color) => row(x.key, x.o.n, (x.o.kind || "planète") + (x.o.note ? " · " + x.o.note : ""), `${fmtNum(x.o.pos.length(), x.o.pos.length() < 10 ? 2 : 1)} ua`, "du Soleil", color);
        group("Planètes et la Lune", objs.filter(x => (x.type === "planet" || x.type === "moon") && keep(x)).map(x => x.type === "moon"
          ? row(x.key, x.o.n, "satellite de la Terre", "384 400 km", "de la Terre", "#dddddd") : body(x, hex(x.o.c || 0xd9b37a))));
        group("Lunes des planètes", objs.filter(x => x.type === "satellite" && keep(x)).map(x =>
          row(x.key, x.o.n, x.o.kind + (x.o.note ? " · " + x.o.note : ""), `${fmtNum(Math.round(x.o.fromPlanet / 1000) * 1000)} km`, "de sa planète", "#c8ccd8")));
        group("Planètes naines et astéroïdes", objs.filter(x => x.type === "small" && x.o.kind !== "comète" && keep(x)).sort((a, b) => a.o.pos.length() - b.o.pos.length()).map(x => body(x, hex(x.o.c || 0xa08a7a))));
        group("Comètes", objs.filter(x => x.type === "small" && x.o.kind === "comète" && keep(x)).sort((a, b) => a.o.pos.length() - b.o.pos.length()).map(x => body(x, "#7fc8e8")));
        group("Visiteurs interstellaires", objs.filter(x => x.type === "interstellar" && keep(x)).map(x => body(x, "#ffb0e0")));
        const probes = objs.filter(x => x.type === "probe" && keep(x));
        const grps = {};
        probes.forEach(x => { (grps[x.o.grp] = grps[x.o.grp] || []).push(x); });
        for (const g in grps) group("Sondes · " + g, grps[g].sort((a, b) => a.o.fromEarth - b.o.fromEarth).map(x =>
          row(x.key, x.o.n, `${x.o.ag || ""}${x.o.note ? " · " + x.o.note : ""}`, `${x.o.approx ? "≈ " : ""}${fmtAu(x.o.fromEarth)}`, `signal ${fmtSignal(x.o.fromEarth)}`, "#9ff0c8")));
        note = `Positions calculées pour ${simDay()} (JPL Horizons, éléments orbitaux). Sondes : distance depuis la Terre et temps de trajet du signal radio ; « ≈ » position approchée.`;
      }
    } else if (scope === "stars") {
      const items = [];
      STARS.forEach((s, i) => { if (s.k || !match(s.n + " " + s.t)) return; if (!starShown(i)) { hidden++; return; }
        items.push({ d: s.d, html: row("star:" + i, s.n, typeName(s.t) + (PLANETS[s.n] ? ` · ${PLANETS[s.n].length} planète${PLANETS[s.n].length > 1 ? "s" : ""}` : ""), i ? `${fmtLy(s.d)} al` : "—", i ? "" : "notre étoile", hex(s.color), PLANETS[s.n] && i ? " 🪐" : "") }); });
      if (window.Sky && Sky.ready) Sky.catalog.forEach((c, i) => { if (!c.name || c.app || c.sun || !match(c.name + " " + (c.sp || ""))) return; if (!Sky.catShown(c)) { hidden++; return; }
        const col = c.bv != null ? tempHex(Sky.bvToTemp(c.bv)) : "#ffffff";
        items.push({ d: c.ly, html: row("cat:" + i, c.name, `étoile${c.sp ? " " + c.sp : ""} · magnitude ${fmtNum(c.M + 5 * Math.log10(c.ly / 32.6156), 1)}`, `${c.far ? "≈ " : ""}${fmtLy(c.ly)} al`, "", col) }); });
      items.sort((a, b) => a.d - b.d);
      group("Étoiles affichées, de la plus proche à la plus lointaine", items.slice(0, limit).map(x => x.html));
      n = items.length;
      if (items.length > limit) html += `<button class="chip more" id="oMore">Afficher plus (${fmtNum(items.length - limit)} de plus)</button>`;
      note = "Magnitude : éclat vu depuis la Terre (6 = limite à l'œil nu). « ≈ » distance estimée, faute de parallaxe fiable.";
    } else if (scope === "dso") {
      const items = [];
      if (window.Sky && Sky.ready) Sky.dsoList.forEach((o, i) => { if (o.milky || !match(o.name + " " + o.kind)) return; if (!Sky.dsoShown(o)) { hidden++; return; }
        items.push({ d: o.ly, fam: dsoFam(o.kind), html: row(o.app ? "star:" + STARS.indexOf(o.app) : "dso:" + i, o.name, o.kind, `${fmtLy(o.ly)} al`, o.ly >= 1e6 ? `${fmtNum(o.ly / 1e6, 1)} M al` : "", hex(DSO_COLOR[o.kind] || 0xe8dcff)) }); });
      items.sort((a, b) => a.d - b.d);
      DSO.forEach(f => group(f[1], items.filter(x => x.fam === f[0]).map(x => x.html)));
      note = "Distances : Wikidata et catalogue Messier. Les tailles sont réelles en vue cockpit.";
    } else if (scope === "lieu") {
      const P = (window.Desc && Desc.places) || [], pr = (x) => row("lieu:" + x.name, x.name.replace(/ \(.*km\/s\)$/, ""), x.kind, "", "", x.sol ? "#a8b8d8" : "#9ff0d8");
      group("Zones du Système solaire", P.filter(x => x.sol && match(x.name + " " + x.kind)).map(pr));
      group("Voisinage du Soleil et galaxie", P.filter(x => !x.sol && match(x.name + " " + x.kind)).map(pr));
      note = "Régions, frontières et mouvements dessinés sur la carte (zones : filtre « Ceintures et zones » ; galaxie : panneau 📍).";
    } else {
      STARS.forEach((s, i) => { const list = PLANETS[s.n]; if (!i || !list) return;
        const rows = list.map((p, k) => match(p.n + " " + s.n) ? row(`exo:${i}:${k}`, p.n, `${PLANET_KIND[p.k].n} · orbite ${fmtNum(p.a, p.a < 0.1 ? 3 : 2)} ua`, `${fmtLy(s.d)} al`, "", hex(PLANET_KIND[p.k].c), p.hz ? ' <span class="hz">zone habitable</span>' : p.cand ? ' <span class="cand">candidate</span>' : "") : null).filter(Boolean);
        group(s.n, rows); });
      note = "Exoplanètes confirmées (et candidates) des étoiles de l'app. Source : NASA Exoplanet Archive.";
    }
    document.getElementById("oList").innerHTML = html || `<p class="vnote">Aucun objet ne correspond.</p>`;
    document.getElementById("oCount").textContent = `${fmtNum(n)} objet${n > 1 ? "s" : ""}${hidden ? ` · ${fmtNum(hidden)} masqué${hidden > 1 ? "s" : ""} par les filtres` : ""} · touchez un nom pour sa fiche`;
    document.getElementById("oNote").textContent = note;
  }
  function tempHex(t) {
    const c = t < 3700 ? 0xffb07a : t < 5200 ? 0xffd2a1 : t < 6000 ? 0xfff1c8 : t < 7500 ? 0xf8f7ff : t < 10000 ? 0xcad7ff : t < 30000 ? 0xaabfff : 0x9bb0ff;
    return hex(c);
  }
  View.refresh = () => { if (tab === "list") renderList(); if (tab === "view") renderCounts(); };

  // ---------- Liens avec le reste de l'app ----------
  // le bouton « Système solaire » ouvre la liste des objets du système solaire
  const bp = document.getElementById("btnProbes");
  const probesClick = bp.onclick;
  bp.onclick = (e) => { probesClick && probesClick(e); scope = "sol"; store.set("vs-scope", scope); if (innerWidth > 640) setTab("list"); else { tab = "list"; tabs.forEach(b => b.classList.toggle("on", b.dataset.tab === "list")); for (const k in panes) panes[k].hidden = k !== "list"; renderList(); } };
  // l'objet dont la fiche est ouverte reste visible même s'il est filtré
  if (window.Info) {
    const open = Info.open, close = Info.close;
    Info.open = (k, f) => { open(k, f); apply(); };
    Info.close = () => { close(); apply(); };
  }
  window.addEventListener("sky-ready", () => { apply(); });
  apply();
  setTab(["trip", "view", "list"].includes(store.get("vs-tab")) ? store.get("vs-tab") : "trip", false);
  if (innerWidth <= 640) setTab("trip", false);
})();
