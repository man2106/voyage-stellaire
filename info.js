// Voyage stellaire : fiches d'information.
// Chaque astre, comète ou sonde peut être choisi (recherche, clic sur la carte ou sur une étiquette).
// La fiche réunit les données de l'app (catalogues, JPL Horizons) et, en ligne, les dernières informations
// de Wikipédia, de Wikidata et des actualités spatiales (Spaceflight News API), avec des liens pour approfondir.
(function () {
  const Info = (window.Info = {});
  const AU = 63241.077; // ua par année-lumière
  const LY_KM = 9.4607e12;
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const cap = (t) => t ? t[0].toUpperCase() + t.slice(1) : "";
  const norm = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  const fmtDate = (iso) => { const d = new Date(iso); return isNaN(d) ? "" : `${d.getUTCDate() === 1 ? "1er" : d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
  const SUP = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
  function fmtSci(x, digits = 3) {
    if (!isFinite(x)) return "—";
    const ax = Math.abs(x);
    if (ax !== 0 && (ax >= 1e7 || ax < 1e-3)) {
      const e = Math.floor(Math.log10(ax)), m = x / Math.pow(10, e);
      return `${fmtNum(m, 2)} × 10${String(e).split("").map(c => SUP[c]).join("")}`;
    }
    return x.toLocaleString("fr-FR", { maximumSignificantDigits: Math.max(digits, Math.ceil(Math.log10(ax + 1))) });
  }
  const fmtKm = (km) => km < 1e6 ? `${fmtSci(Math.round(km))} km` : km < 1e9 ? `${fmtNum(km / 1e6, 1)} millions de km` : `${fmtNum(km / 1e9, 2)} milliards de km`;
  function fmtLight(au) {
    const s = au * 499.005;
    if (s < 120) return `${fmtNum(s, 1)} secondes`;
    if (s < 7200) return `${fmtNum(s / 60, 1)} minutes`;
    if (s < 172800) return `${fmtNum(s / 3600, 1)} heures`;
    return `${fmtNum(s / 86400, 1)} jours`;
  }
  const raStr = (h) => { const hh = Math.floor(h), mm = (h - hh) * 60; return `${hh} h ${fmtNum(mm, 1)} min`; };
  const decStr = (d) => `${d < 0 ? "−" : "+"}${fmtNum(Math.abs(d), 2)}°`;

  // ---------- Registre de tous les objets ----------
  let REG = new Map(), LIST = [];
  function add(item) { item.n = norm(item.name + " " + (item.alias || "")); REG.set(item.key, item); LIST.push(item); }
  function buildRegistry() {
    REG = new Map(); LIST = [];
    STARS.forEach((s, i) => add({ key: "star:" + i, name: s.n, kind: s.k || (i === 0 ? "étoile (notre Soleil)" : "étoile"), group: s.k ? "Ciel profond" : "Étoiles", star: s, idx: i,
      sub: s.d ? `${fmtLy(s.d)} al` : "", rank: 0 }));
    if (window.Solar && Solar.ready) Solar.objects().forEach(x => {
      const o = x.o;
      if (o.n === "Soleil") return;
      if (!o.note && window.Desc && Desc.sol[o.n]) o.note = Desc.sol[o.n];
      const grp = x.type === "probe" ? "Sondes" : x.type === "planet" || x.type === "moon" || x.type === "satellite" ? "Système solaire" : "Petits corps";
      add({ key: x.key, name: o.n, kind: x.type === "probe" ? "sonde spatiale" : o.kind || (x.type === "planet" ? "planète" : ""), group: grp, sol: o, type: x.type,
        sub: x.type === "probe" ? (o.grp || "") : x.type === "satellite" ? o.kind : `${fmtNum(o.pos.length(), o.pos.length() < 10 ? 2 : 1)} ua du Soleil`, rank: 1, alias: o.en });
    });
    STARS.forEach((s, i) => (i && PLANETS[s.n] || []).forEach((p, k) => add({ key: `exo:${i}:${k}`, name: p.n, kind: "exoplanète", group: "Exoplanètes", star: s, idx: i, planet: p,
      sub: `autour de ${s.n}`, rank: 2 })));
    if (window.Sky && Sky.ready) {
      Sky.dsoList.forEach((o, i) => { if (!o.app && !o.milky) add({ key: "dso:" + i, name: o.name, kind: o.kind, group: "Ciel profond", dso: o, sub: `${fmtLy(o.ly)} al`, rank: 3 }); });
      Sky.catalog.forEach((c, i) => { if (c.name && !c.app && !c.sun) add({ key: "cat:" + i, name: c.name, kind: "étoile", group: "Étoiles", cat: c, sub: `${fmtLy(c.ly)} al${c.far ? " (estimée)" : ""}`, rank: 4 }); });
    }
    if (window.Desc) Desc.places.forEach(p => add({ key: "lieu:" + p.name, name: p.name.replace(/ \(.*km\/s\)$/, ""), alias: p.name, kind: p.kind, group: "Repères", place: p,
      sub: p.sol ? "Système solaire" : "Voisinage du Soleil et galaxie", rank: 2 }));
    if (window.Const && Const.ready) Const.list.forEach(c => add({ key: "con:" + c.id, name: c.fr, alias: c.la + " " + c.id, kind: "constellation", group: "Constellations", con: c, sub: c.la, rank: 2 }));
    STARS.forEach((s, i) => { if (s.label) s.label.dataset.key = "star:" + i; });
  }
  Info.registry = () => REG;

  // ---------- Recherche ----------
  const search = document.getElementById("search"), sInput = document.getElementById("sInput"), sList = document.getElementById("sList");
  // choix d'un objet pour le voyage : la recherche renvoie l'objet au lieu d'ouvrir sa fiche
  let pickCb = null;
  function showTrip() {
    Info.close();
    if (window.View && View.setTab) View.setTab("trip");
    const p = document.getElementById("panel");
    if (p.classList.contains("min")) document.getElementById("btnCollapse").click();
  }
  Info.pick = (cb, title) => { openSearch(); pickCb = cb; sInput.placeholder = title + " (étoile, planète, sonde, galaxie…)"; renderResults(""); };
  function openSearch() {
    pickCb = null; sInput.placeholder = "Étoile, planète, comète, sonde, galaxie…";
    search.hidden = false; sInput.value = ""; renderResults(""); setTimeout(() => sInput.focus(), 30);
  }
  function closeSearch() { search.hidden = true; pickCb = null; }
  function renderResults(q) {
    const nq = norm(q);
    let res;
    if (!nq) {
      // suggestions : quelques objets marquants de chaque famille
      const pick = ["sol:Voyager 1", "sol:James Webb", "sol:Perseverance", "sol:3I/ATLAS", "sol:Comète de Halley", "sol:Jupiter", "sol:Pluton", "sol:Apophis"];
      res = pick.map(k => REG.get(k)).filter(Boolean)
        .concat(LIST.filter(x => x.key.startsWith("star:") && (x.star.k || x.idx < 8)).slice(0, 10));
    } else {
      const words = nq.split(" ");
      res = LIST.filter(x => words.every(w => x.n.includes(w)) && !(pickCb && x.key.startsWith("con:")))
        .map(x => ({ x, s: (x.n.startsWith(nq) ? 0 : x.n.includes(" " + nq) ? 1 : 2) * 10 + x.rank }))
        .sort((a, b) => a.s - b.s || a.x.name.length - b.x.name.length).slice(0, 40).map(r => r.x);
    }
    sList.innerHTML = res.length ? res.map(x => `<button class="sres" data-key="${esc(x.key)}"><span class="sn">${esc(x.name)}</span>
      <span class="sk">${esc(x.kind)}${x.sub ? " · " + esc(x.sub) : ""}</span></button>`).join("")
      : `<p class="sempty">Aucun résultat. Essayez un autre nom (étoile, planète, comète, sonde, galaxie…).</p>`;
    document.getElementById("sCount").textContent = nq ? `${res.length}${res.length === 40 ? "+" : ""} résultat${res.length > 1 ? "s" : ""}` : `${fmtSci(LIST.length)} objets à explorer`;
  }
  sInput.addEventListener("input", () => renderResults(sInput.value));
  sInput.addEventListener("keydown", e => {
    if (e.key === "Enter") { const b = sList.querySelector(".sres"); if (b) b.click(); }
    if (e.key === "Escape") closeSearch();
  });
  sList.addEventListener("click", e => {
    const b = e.target.closest("[data-key]"); if (!b) return;
    const cb = pickCb; closeSearch();
    if (cb) cb(b.dataset.key); else Info.open(b.dataset.key, true);
  });
  document.getElementById("btnSearch").onclick = openSearch;
  document.getElementById("sClose").onclick = closeSearch;
  search.addEventListener("click", e => { if (e.target === search) closeSearch(); });
  addEventListener("keydown", e => {
    if (e.key === "/" && !/input|select|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); openSearch(); }
    if (e.key === "Escape" && !panel.hidden) Info.close();
  });

  // ---------- Sélection par clic ----------
  document.getElementById("labels").addEventListener("click", e => {
    const el = e.target.closest("[data-key]");
    if (el) Info.open(el.dataset.key);
  });
  const paneList = document.getElementById("paneList");
  if (paneList) paneList.addEventListener("click", e => {
    const el = e.target.closest(".orow[data-key]");
    if (el) Info.open(el.dataset.key, true);
  });
  // clic sur la carte : l'objet le plus proche du point touché, à l'écran. On compare les étoiles de l'app et
  // tous les objets dont le nom est affiché (planètes, lunes, sondes, exoplanètes, repères…), dont l'étiquette
  // est ancrée sur l'objet lui-même ; à défaut, une étoile du catalogue ou un objet du ciel profond.
  let down = null;
  renderer.domElement.addEventListener("pointerdown", e => { down = { x: e.clientX, y: e.clientY }; });
  renderer.domElement.addEventListener("pointerup", e => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;
    if (window.Sky && Sky.cockpit) return;
    if (!REG.size) buildRegistry();
    const v = new THREE.Vector3();
    const near = (p, max) => { v.copy(p).project(camera); if (v.z > 1) return Infinity; const d = Math.hypot((v.x + 1) / 2 * innerWidth - e.clientX, (1 - v.y) / 2 * innerHeight - e.clientY); return d < max ? d : Infinity; };
    let best = null, bestD = Infinity;
    const consider = (key, d) => { if (d < bestD && REG.has(key)) { bestD = d; best = key; } };
    STARS.forEach((s, i) => { if (starShown(i)) consider("star:" + i, near(s.pos, 28)); });
    for (const el of document.getElementById("labels").children) {
      const key = el.dataset.key;
      if (!key || el.style.display !== "block" || el.style.visibility === "hidden" || el.classList.contains("here") || el.classList.contains("con")) continue;
      const d = Math.hypot(parseFloat(el.style.left) - e.clientX, parseFloat(el.style.top) - e.clientY);
      if (d < 20) consider(key, d * 0.8); // un objet nommé passe devant une étoile lointaine voisine
    }
    if (!best && window.Sky && Sky.ready) {
      Sky.dsoList.forEach((o, i) => { if (o.milky || o.app || !o.sprite.visible) return; consider("dso:" + i, near(o.sprite.position, 22)); });
      Sky.catalog.forEach((c, i) => { if (!c.name || c.app || c.sun || !Sky.catShown(c)) return; consider("cat:" + i, near(scenePos(c.real), 14)); });
    }
    if (!best) return;
    if (best.startsWith("star:")) setDest(+best.slice(5)); // une étoile de l'app devient aussi la destination du voyage
    Info.open(best);
  });

  // ---------- Panneau ----------
  const panel = document.getElementById("info"), body = document.getElementById("infoBody");
  document.getElementById("infoClose").onclick = () => Info.close();
  let current = null, reqId = 0;
  Info.close = () => { window.infoKey = null; panel.hidden = true; current = null; document.body.classList.remove("info-open"); };
  Info.open = (key, focus) => {
    window.infoKey = key;
    if (!REG.size) buildRegistry();
    const it = REG.get(key);
    if (!it) return;
    current = it;
    const my = ++reqId;
    panel.hidden = false; document.body.classList.add("info-open");
    body.scrollTop = 0;
    const d = describe(it);
    body.innerHTML = `
      <div class="ikind">${esc(it.kind)}</div>
      <h2>${esc(it.name)}</h2>
      ${d.sub ? `<div class="isub">${d.sub}</div>` : ""}
      ${d.actions.length ? `<div class="iact">${d.actions.map((a, k) => `<button class="chip${k ? "" : " on"}" data-act="${k}">${esc(a[0])}</button>`).join("")}</div>` : ""}
      <figure id="iImg" hidden></figure>
      ${d.note ? `<p class="inote">${d.note}</p>` : ""}
      ${d.facts.length ? `<section><h3>En chiffres</h3><table>${d.facts.map(f => `<tr><th>${esc(f[0])}</th><td>${f[1]}</td></tr>`).join("")}</table>
        ${d.src ? `<p class="src">Source : ${d.src}</p>` : ""}</section>` : ""}
      <section id="iWiki"><h3>Ce qu'en dit l'encyclopédie</h3><p class="loading">Recherche des dernières informations…</p></section>
      <section id="iWd" hidden><h3>Données de référence</h3><table></table><p class="src">Source : Wikidata, base de connaissances ouverte et sourcée</p></section>
      <section id="iNews" hidden><h3>Dernières actualités</h3><ul></ul><p class="src">Source : Spaceflight News API (NASA, ESA, SpaceNews, Spaceflight Now…), articles en anglais</p></section>
      <section id="iLinks"><h3>Pour aller plus loin</h3><ul>${d.links.map(l => `<li><a href="${esc(l[1])}" target="_blank" rel="noopener">${esc(l[0])}</a>${l[2] ? `<small>${esc(l[2])}</small>` : ""}</li>`).join("")}</ul></section>`;
    body.querySelectorAll("[data-act]").forEach(b => { b.onclick = () => d.actions[+b.dataset.act][1](); });
    if (focus && d.focus && !(window.Sky && Sky.cockpit)) d.focus();
    if (innerWidth <= 640) { document.getElementById("panel").classList.add("min"); document.getElementById("btnCollapse").textContent = "▴"; }
    loadLive(it, d, my);
  };

  // ---------- Contenu propre à chaque type d'objet ----------
  function describe(it) {
    const facts = [], actions = [], links = [];
    let sub = "", note = "", src = "", focus = null, wiki = null, hint = "", news = null;
    const earth = window.Solar && Solar.ready ? Solar.earth() : null;
    const simbadCoo = (raDeg, dec) => `https://simbad.cds.unistra.fr/simbad/sim-coo?Coord=${raDeg.toFixed(5)}%20${dec >= 0 ? "%2B" : ""}${dec.toFixed(5)}&Radius=2&Radius.unit=arcmin`;
    if (it.key.startsWith("star:")) {
      const s = it.star, i = it.idx;
      const cat = window.Sky && Sky.ready ? Sky.catalog.find(c => c.app === s) : null;
      wiki = s.wiki || s.n; hint = s.k ? s.k : "étoile";
      if (i === 0) {
        wiki = "Soleil"; news = "Sun solar";
        facts.push(["Type spectral", "G2V (naine jaune)"], ["Âge", "4,6 milliards d'années"], ["Distance moyenne à la Terre", "149,6 millions de km (8 min 19 s pour la lumière)"],
          ["Température de surface", "5 772 K"], ["Diamètre", "1,39 million de km (109 fois la Terre)"], ["Masse", "1,989 × 10³⁰ kg (333 000 Terres)"]);
        src = "IAU 2015, NASA";
        links.push(["Le Soleil en direct (SDO, NASA)", "https://sdo.gsfc.nasa.gov/data/", "images prises il y a quelques minutes"],
          ["Météo spatiale (NOAA SWPC)", "https://www.swpc.noaa.gov/", "éruptions, vent solaire, aurores"]);
      } else if (s.k) {
        facts.push(["Type", s.k], ["Distance", `${fmtLy(s.d)} années-lumière (${fmtKm(s.d * LY_KM)})`]);
        if (s.sz) facts.push(["Diamètre", `${fmtLy(s.sz)} années-lumière`]);
        if (s.m) facts.push(["Catalogue de Messier", s.m]);
        facts.push(["Ascension droite", raStr(s.ra)], ["Déclinaison", decStr(s.dec)], ["La lumière que vous voyez est partie il y a", `${fmtLy(s.d)} ans`]);
        src = "catalogues de l'app (Wikidata)";
        links.push(["Fiche SIMBAD (CDS, Strasbourg)", s.m ? `https://simbad.cds.unistra.fr/simbad/sim-id?Ident=${encodeURIComponent(s.m)}` : simbadCoo(s.ra * 15, s.dec), "base de données professionnelle des astronomes"]);
        if (s.k === "galaxie") links.push(["Base extragalactique NED (NASA/IPAC)", `https://ned.ipac.caltech.edu/conesearch?coordinates=${(s.ra * 15).toFixed(4)}d%20${s.dec.toFixed(4)}d&radius=1`, ""]);
      } else {
        facts.push(["Distance", `${fmtLy(s.d)} années-lumière (${fmtKm(s.d * LY_KM)})`], ["Type spectral", s.t]);
        if (cat) {
          const app = cat.M + 5 * Math.log10(s.d / 32.6156);
          facts.push(["Magnitude apparente", `${fmtNum(app, 2)}${app < 6 ? " (visible à l'œil nu)" : " (invisible à l'œil nu)"}`], ["Magnitude absolue", fmtNum(cat.M, 2)],
            ["Température de surface (estimée)", `${fmtSci(Math.round(Sky.bvToTemp(cat.bv) / 10) * 10)} K`]);
        }
        facts.push(["Ascension droite", raStr(s.ra)], ["Déclinaison", decStr(s.dec)], ["La lumière met", `${fmtLy(s.d)} ans à nous parvenir`]);
        if (PLANETS[s.n]) facts.push(["Planètes connues", `${PLANETS[s.n].length} : ${PLANETS[s.n].map(p => p.n).join(", ")}`]);
        src = "Yale Bright Star Catalogue, catalogue de parallaxes de Yale, NASA Exoplanet Archive";
        links.push(["Fiche SIMBAD (CDS, Strasbourg)", simbadCoo(s.ra * 15, s.dec), "base de données professionnelle des astronomes"]);
        if (PLANETS[s.n]) links.push(["NASA Exoplanet Archive", "https://exoplanetarchive.ipac.caltech.edu/", "catalogue officiel des exoplanètes"],
          ["Encyclopédie des planètes extrasolaires", "https://exoplanet.eu/", "Observatoire de Paris"]);
      }
      if (s.desc) note = esc(s.desc);
      if (i !== 0) sub = `${fmtLy(s.d)} al du Soleil`;
      if (i === 0 && window.Closeup) actions.push(["🔭 Voir le Soleil de près", () => Closeup.open("Soleil")]);
      if (PLANETS[s.n]) actions.push([i === 0 ? "Voir le système solaire" : "Voir le système", () => { stopTrip(); viewSystem(i, i === 0 ? 6.5 : 4.2); }]);
      focus = () => focusOn(s.pos.clone(), 10);
      actions.push(["Voir sur la carte", focus]);
    } else if (it.key.startsWith("exo:")) {
      const s = it.star, p = it.planet;
      wiki = p.n; hint = "exoplanète";
      sub = `Planète de ${esc(s.n)}, à ${fmtLy(s.d)} al`;
      facts.push(["Étoile", s.n], ["Distance au Soleil", `${fmtLy(s.d)} années-lumière`], ["Distance à son étoile", `${fmtNum(p.a, 3)} ua (${fmtKm(p.a * 1.496e8)})`],
        ["Année (période orbitale)", p.per < 1000 ? `${fmtNum(p.per, 2)} jours` : `${fmtNum(p.per / 365.25, 1)} ans`], ["Type", PLANET_KIND[p.k] ? PLANET_KIND[p.k].n || p.k : p.k]);
      if (p.m) facts.push(["Masse", `${fmtNum(p.m, 2)} fois la Terre`]);
      if (p.r) facts.push(["Rayon", `${fmtNum(p.r, 2)} fois la Terre`]);
      if (window.Desc) note = esc(Desc.exo(s, p));
      if (p.hz) facts.push(["Zone habitable", "oui : de l'eau liquide pourrait exister en surface"]);
      src = "NASA Exoplanet Archive";
      links.push(["NASA Exoplanet Archive", "https://exoplanetarchive.ipac.caltech.edu/", "catalogue officiel des exoplanètes"],
        ["Encyclopédie des planètes extrasolaires", "https://exoplanet.eu/", "Observatoire de Paris"]);
      actions.push(["Voir le système", () => { stopTrip(); viewSystem(it.idx); }]);
      focus = () => viewSystem(it.idx);
    } else if (it.key.startsWith("con:")) {
      const c = it.con;
      wiki = c.fr + " (constellation)"; hint = "constellation";
      sub = `Constellation · en latin ${esc(c.la)}`;
      note = Const.note(c);
      if (!note) note = `Une des 88 constellations officielles.`;
      const br = Const.brightest(c);
      facts.push(["Nom latin", c.la], ["Génitif (pour nommer ses étoiles)", c.gen ? `${c.gen} (ex. Alpha ${c.gen})` : "—"], ["Abréviation officielle", c.id]);
      if (br.length) facts.push(["Étoiles principales", br.slice(0, 5).map(x => `${x.s.name} (mag. ${fmtNum(x.m, 1)}, ${fmtLy(x.s.ly)} al)`).join(", ")]);
      if (br.length > 1) {
        const ds = br.map(x => x.s.ly).filter(d => d < 5000);
        if (ds.length > 1) facts.push(["Distance de ses étoiles", `de ${fmtLy(Math.min(...ds))} à ${fmtLy(Math.max(...ds))} années-lumière : vues d'ailleurs, elles ne formeraient pas cette figure`]);
      }
      facts.push(["Les 88 constellations", "fixées par l'Union astronomique internationale en 1922, limites tracées en 1930"]);
      src = "tracés d3-celestial (O. Frohn), étoiles et distances du catalogue de l'app";
      links.push(["Union astronomique internationale : les constellations", "https://www.iau.org/public/themes/constellations/", "cartes officielles de chaque constellation"]);
      if (!VIEW.cat.constellations) actions.push(["Afficher les constellations", () => { VIEW.cat.constellations = 1; if (window.View) View.apply(); }]);
      const dir = new THREE.Vector3(Math.cos(c.lbl[1] * Math.PI / 180) * Math.cos(c.lbl[0] * Math.PI / 180), Math.sin(c.lbl[1] * Math.PI / 180), -Math.cos(c.lbl[1] * Math.PI / 180) * Math.sin(c.lbl[0] * Math.PI / 180));
      focus = () => { const t = controls.target.clone(); camAnim = { t0: performance.now(), dur: 1000, fromT: t, toT: t.clone(), fromP: camera.position.clone(), toP: t.clone().addScaledVector(dir, -Math.max(30, camera.position.distanceTo(t))) }; };
      actions.push(["Regarder vers elle", focus]);
    } else if (it.key.startsWith("dso:")) {
      const o = it.dso;
      wiki = o.name.replace(/\s*\(.*\)\s*$/, ""); hint = o.kind;
      if (/^M ?\d+$/.test(wiki)) wiki = "Messier " + wiki.replace(/^M ?/, "");
      sub = `${esc(o.kind)} · ${fmtLy(o.ly)} al`;
      facts.push(["Type", o.kind], ["Distance", `${fmtLy(o.ly)} années-lumière`], ["Diamètre (estimé)", `${fmtLy(o.size)} années-lumière`], ["La lumière que vous voyez est partie il y a", `${fmtLy(o.ly)} ans`]);
      src = "catalogue de Messier, distances Wikidata";
      if (window.Desc) note = esc(Desc.dso(o));
      const m = /\((M ?\d+)\)/.exec(o.name) || /^(M ?\d+)$/.exec(o.name);
      const ra = Math.atan2(-o.dir.z, o.dir.x) * 180 / Math.PI, dec = Math.asin(o.dir.y) * 180 / Math.PI;
      links.push(["Fiche SIMBAD (CDS, Strasbourg)", m ? `https://simbad.cds.unistra.fr/simbad/sim-id?Ident=${encodeURIComponent(m[1].replace(" ", ""))}` : simbadCoo((ra + 360) % 360, dec), "base de données professionnelle des astronomes"]);
      focus = () => focusOn(o.sprite.position.clone(), 12);
      actions.push(["Voir sur la carte", focus]);
    } else if (it.key.startsWith("cat:")) {
      const c = it.cat;
      wiki = c.name; hint = "étoile";
      const app = c.M + 5 * Math.log10(Math.max(c.ly, 1) / 32.6156);
      sub = `${c.far ? "≈ " : ""}${fmtLy(c.ly)} al du Soleil`;
      facts.push(["Distance", c.far ? `inconnue avec précision (placée vers ${fmtLy(c.ly)} al)` : `${fmtLy(c.ly)} années-lumière (${fmtKm(c.ly * LY_KM)})`]);
      if (c.sp) facts.push(["Type spectral", c.sp]);
      facts.push(["Magnitude apparente", `${fmtNum(app, 2)}${app < 6 ? " (visible à l'œil nu)" : ""}`]);
      if (!c.far) facts.push(["Magnitude absolue", fmtNum(c.M, 2)]);
      facts.push(["Température de surface (estimée)", `${fmtSci(Math.round(Sky.bvToTemp(c.bv) / 10) * 10)} K`], ["Ascension droite", raStr(c.ra / 15)], ["Déclinaison", decStr(c.dec)]);
      src = "Yale Bright Star Catalogue et catalogue de parallaxes de Yale";
      if (window.Desc) note = esc(Desc.star(c));
      links.push(["Fiche SIMBAD (CDS, Strasbourg)", simbadCoo(c.ra, c.dec), "base de données professionnelle des astronomes"]);
      focus = () => focusOn(scenePos(c.real), 10);
      actions.push(["Voir sur la carte", focus]);
    } else if (it.key.startsWith("lieu:")) {
      const p = it.place;
      wiki = p.wiki; hint = p.kind;
      sub = esc(cap(p.kind));
      note = esc(p.note);
      p.facts.forEach(f => facts.push([f[0], esc(f[1])]));
      if (p.sol) {
        focus = () => { stopTrip(); viewSystem(0, 6.5); };
        if (!VIEW.cat.ceintures) actions.push(["Afficher les zones du Système solaire", () => { VIEW.cat.ceintures = 1; if (window.View) View.apply(); }]);
        actions.push(["Voir dans le système solaire", focus]);
      } else if (window.Situation && Situation.open) actions.push(["📍 Où sommes-nous ?", () => Situation.open()]);
      if (p.name === "Voie lactée") links.push(["La Voie lactée (NASA)", "https://science.nasa.gov/resource/the-milky-way-galaxy/", "illustration et explications"]);
    } else if (it.key.startsWith("sol:")) {
      const o = it.sol, r = o.pos.length();
      wiki = o.wiki || o.n; news = o.en === "" ? null : (o.en || o.n);
      hint = it.type === "probe" ? "sonde spatiale" : it.type === "planet" ? "planète" : o.kind || "";
      if (it.type === "probe") {
        sub = `${esc(o.ag || "")}${o.launch ? ` · lancée le ${fmtDate(o.launch)}` : ""}`;
        if (o.ag) facts.push(["Agence", o.ag]);
        if (o.launch) {
          const yrs = (simNow() - Date.parse(o.launch)) / (365.25 * 864e5);
          facts.push(["Lancement", `${fmtDate(o.launch)} (il y a ${fmtNum(yrs, yrs < 2 ? 1 : 0)} an${yrs >= 2 ? "s" : ""})`]);
        }
        if (simTime === null) facts.push(["Où est-elle ?", esc(o.grp || "")]);
        if (o.path && simTime !== null) { // étapes de la mission (machine à remonter le temps)
          const st = o.path.filter(w => w.b !== "hz" && w.t > Date.parse(o.launch) + 864e5);
          if (st.length) facts.push(["Étapes", st.map(w => `${w.b} : ${fmtDate(new Date(w.t).toISOString().slice(0, 10))}`).join("<br>")]);
        }
      } else if (it.type === "planet") {
        sub = `Planète du système solaire`;
      } else if (it.type === "satellite") {
        sub = `${o.kind[0].toUpperCase() + o.kind.slice(1)} · à ${fmtNum(r, r < 10 ? 2 : 1)} ua du Soleil ${simDay()}`;
      } else sub = it.type === "moon" ? "Satellite naturel de la Terre" : `à ${fmtNum(r, r < 10 ? 2 : 1)} ua du Soleil ${simDay()}`;
      if (o.n !== "Terre") {
        facts.push([`Distance à la Terre ${simDay()}`, `${Solar.fmtDist(o.fromEarth)} (${fmtKm(o.fromEarth * 1.496e8)})`]);
        facts.push([it.type === "probe" ? "Temps du signal radio" : "Temps de trajet de la lumière", `${fmtLight(o.fromEarth)} depuis la Terre`]);
      }
      if (it.type !== "moon") facts.push([`Distance au Soleil ${simDay()}`, `${fmtNum(r, r < 10 ? 3 : 1)} ua (${fmtKm(r * 1.496e8)})`]);
      if (o.speed) facts.push([simTime === null ? "Vitesse (par rapport au Soleil)" : "Vitesse le 2 décembre 2026", `${fmtNum(o.speed, o.speed < 10 ? 2 : 1)} km/s, soit ${fmtSci(Math.round(o.speed * 3600))} km/h`]);
      if (it.type === "satellite") {
        facts.push([`Distance à ${o.p === "Pluton" ? "Pluton" : o.p === "Uranus" ? "Uranus" : o.p} ${simDay()}`, `${fmtSci(Math.round(o.fromPlanet / 100) * 100)} km`]);
        facts.push(["Diamètre", `${fmtSci(2 * o.r)} km`]);
        facts.push(["Tour de sa planète", o.period < 1 ? `${fmtNum(o.period * 24, 1)} heures` : `${fmtNum(o.period, o.period < 10 ? 2 : 1)} jours`]);
        if (o.i > 90) facts.push(["Sens de rotation", o.p === "Uranus" ? "comme Uranus, couchée sur le côté" : o.p === "Pluton" ? "comme Pluton, couchée sur le côté" : "rétrograde : à l'envers de la rotation de sa planète"]);
      }
      if (o.a && it.type !== "probe" && it.type !== "satellite") {
        facts.push(["Demi-grand axe de l'orbite", `${fmtNum(o.a, 3)} ua`], ["Excentricité", fmtNum(o.e, 3)], ["Inclinaison", `${fmtNum(o.i, 1)}°`]);
        facts.push(["Périhélie / aphélie", `${fmtNum(o.a * (1 - o.e), 2)} ua / ${fmtNum(o.a * (1 + o.e), 2)} ua`]);
        const per = Math.pow(o.a, 1.5);
        facts.push(["Année (période orbitale)", per < 2 ? `${fmtNum(per * 365.25, 1)} jours` : `${fmtNum(per, per < 100 ? 2 : 0)} ans`]);
      }
      if (o.hyper && it.type !== "probe") facts.push(["Trajectoire", "hyperbolique : il quitte définitivement le système solaire"]);
      if (it.type === "moon") facts.push(["Distance moyenne à la Terre", "384 400 km"], ["Diamètre", "3 474 km"], ["Période de révolution", "27,3 jours"]);
      const past = simTime !== null && o.path && simNow() < o.path[o.path.length - 1].t;
      src = past ? "position reconstituée d'après les dates de lancement, de survol et d'arrivée (approximation)"
        : it.type === "satellite" ? `JPL Horizons (NASA), orbite autour de ${o.p} au 13 décembre 2026, propagée par la mécanique de Kepler`
        : o.hz ? `JPL Horizons (NASA), état au 2 décembre 2026, propagé jusqu'à ${simDay() === "aujourd'hui" ? "aujourd'hui" : simDay().replace(/^le /, "au ")}${o.hyper ? " en ligne droite" : " par la mécanique de Kepler"}`
        : it.type === "planet" ? "éléments orbitaux du JPL (E. M. Standish)" : it.type === "probe" ? (o.mode === "at" ? `position de ${o.body === "Terre" ? "la Lune" : o.body}, autour de laquelle elle orbite` : o.mode === "near" ? "position estimée (pas d'éphéméride publique)" : "point de Lagrange Soleil-Terre, à 1,5 million de km de la Terre") : "";
      if (o.note) note = esc(o.note);
      if (it.type === "probe") {
        if (o.site) links.push(["Site officiel de la mission", o.site, o.ag]);
        if (/Voyager/.test(o.n)) links.push(["Où sont les Voyager ? (NASA, en direct)", "https://science.nasa.gov/mission/voyager/where-are-voyager-1-and-voyager-2-now/", "distances et état des instruments"]);
        if (/NASA/.test(o.ag || "")) links.push(["DSN Now : qui parle avec qui en ce moment", "https://eyes.nasa.gov/apps/dsn-now/dsn.html", "les antennes du réseau de communication de la NASA, en direct"]);
        links.push(["NASA Eyes on the Solar System", "https://eyes.nasa.gov/apps/solar-system/", "les sondes en 3D, en temps réel"]);
      }
      if (o.hzId && it.type !== "probe" && it.type !== "planet" && it.type !== "moon" && it.type !== "satellite") links.push(["Fiche du JPL (Small-Body Database)", `https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=${encodeURIComponent(o.hzId)}`, "orbite, taille, découverte"]);
      if (o.hzId || it.type === "planet") links.push(["Éphémérides JPL Horizons", "https://ssd.jpl.nasa.gov/horizons/app.html#/", "positions précises à n'importe quelle date"]);
      if (it.type === "planet" || it.type === "moon") links.push(["NASA Science", `https://science.nasa.gov/${{ Mercure: "mercury", Vénus: "venus", Terre: "earth", Mars: "mars", Jupiter: "jupiter", Saturne: "saturn", Uranus: "uranus", Neptune: "neptune", Lune: "moon" }[o.n]}/`, "faits, images et missions"]);
      if (it.type === "planet" && o.n !== "Terre") links.push(["Images des sondes (NASA Photojournal)", `https://photojournal.jpl.nasa.gov/target/${{ Mercure: "mercury", Vénus: "venus", Mars: "mars", Jupiter: "jupiter", Saturne: "saturn", Uranus: "uranus", Neptune: "neptune" }[o.n]}`, ""]);
      focus = it.type === "satellite" ? () => Solar.focus(o.n, Math.max(0.03, 5 * 0.045 / 696000 * o.a))
        : it.type === "planet" || it.type === "moon" ? () => Solar.focus(o.n, o.n === "Terre" || o.n === "Lune" ? 0.09 : 0.5)
        : () => { stopTrip(); viewSystem(0, 6.5); };
      if (window.Closeup && Closeup.names.includes(o.n)) {
        actions.push(["🔭 Voir de près", () => Closeup.open(o.n)]);
        if (o.n === "Terre") actions.push(["Voir la Terre depuis la Lune", () => Closeup.open("Terre", "Lune")]);
        else actions.push([`Voir depuis la Terre`, () => Closeup.open(o.n, "Terre")]);
      }
      actions.push(["Voir dans le système solaire", focus]);
    }
    // voyage : tout objet (sauf une constellation) peut être une destination ou un point de départ
    if (!it.key.startsWith("con:") && endpoint(it.key)) {
      const go = [];
      if (it.key !== dKey && it.key !== oKey) go.push(["🚀 Y aller", () => { setDestKey(it.key); showTrip(); }]);
      if (it.key !== oKey) go.push(["Partir d'ici", () => { setOriginKey(it.key); showTrip(); }]);
      actions.unshift(...go);
    }
    links.push(["Recherche sur Wikipédia", `https://fr.wikipedia.org/w/index.php?search=${encodeURIComponent(wiki || it.name)}`, ""]);
    return { facts, actions, links, sub, note, src, focus, wiki, hint, news };
  }

  // ---------- Données en ligne ----------
  const cache = new Map();
  async function getJSON(url) {
    if (cache.has(url)) return cache.get(url);
    const p = fetch(url, { headers: { Accept: "application/json" } }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
    cache.set(url, p);
    p.catch(() => cache.delete(url));
    return p;
  }
  const WP = "https://fr.wikipedia.org/api/rest_v1/page/summary/";
  async function wikiSummary(title, hint, name) {
    const ok = (s) => s && s.type !== "disambiguation" && s.extract && s.wikibase_item;
    try { const s = await getJSON(WP + encodeURIComponent(title.replace(/ /g, "_"))); if (ok(s)) return s; } catch (e) { /* on cherche */ }
    const q = `${name || title} ${hint || ""}`.trim();
    const r = await getJSON(`https://fr.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=3&format=json&origin=*`);
    const hits = (r.query && r.query.search) || [];
    const n0 = norm(name || title).split(" ")[0];
    const hit = hits.find(h => norm(h.title).includes(n0)) || null;
    if (!hit) return null;
    const s = await getJSON(WP + encodeURIComponent(hit.title.replace(/ /g, "_")));
    return ok(s) ? s : null;
  }
  // propriétés Wikidata affichées, dans l'ordre
  const WD_PROPS = [
    ["P31", "Nature", 2], ["P137", "Opérateur", 3], ["P176", "Constructeur", 2], ["P619", "Lancement"], ["P375", "Lanceur"], ["P448", "Site de lancement"],
    ["P2067", "Masse"], ["P2386", "Diamètre"], ["P2120", "Rayon"], ["P2054", "Densité"], ["P7015", "Gravité de surface"], ["P2147", "Durée d'un jour (rotation)"],
    ["P2146", "Période orbitale"], ["P2233", "Demi-grand axe"], ["P2244", "Périhélie"], ["P2243", "Aphélie"], ["P1096", "Excentricité"], ["P2045", "Inclinaison"],
    ["P2076", "Température"], ["P215", "Type spectral"], ["P1215", "Magnitude apparente"], ["P1457", "Magnitude absolue"], ["P2060", "Luminosité"],
    ["P2583", "Distance à la Terre"], ["P2227", "Métallicité"], ["P1090", "Décalage vers le rouge"], ["P59", "Constellation"], ["P397", "Astre parent"],
    ["P398", "Satellites ou compagnons", 8], ["P575", "Découverte"], ["P61", "Découvreur", 3], ["P65", "Site de découverte"], ["P138", "Nommé en l'honneur de", 2],
    ["P582", "Fin"], ["P576", "Fin de mission"], ["P1427", "Point de départ"],
  ];
  const UNIT = { Q11570: "kg", Q828224: "km", Q11573: "m", Q1811: "ua", Q531: "al", Q12129: "pc", Q573: "jours", Q577: "ans", Q1092296: "ans", Q25235: "h", Q7727: "min",
    Q11574: "s", Q11579: "K", Q25267: "°C", Q3674704: "km/s", Q182429: "m/s", Q180892: "masses solaires", Q48440: "rayons solaires", Q843877: "luminosités solaires",
    Q681996: "masses terrestres", Q651336: "masses joviennes", Q13147228: "g/cm³", Q844211: "kg/m³", Q28390: "°", Q2003366: "rayons terrestres", Q3421309: "rayons joviens", Q39369: "m/s²" };
  function bestClaims(claims, max = 1) {
    if (!claims) return [];
    const pref = claims.filter(c => c.rank === "preferred");
    return (pref.length ? pref : claims.filter(c => c.rank !== "deprecated")).filter(c => c.mainsnak && c.mainsnak.datavalue).slice(0, max);
  }
  async function wikidata(qid) {
    const r = await getJSON(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${qid}&props=claims|sitelinks|labels&languages=fr|en&sitefilter=frwiki|enwiki&format=json&origin=*`);
    const ent = r.entities && r.entities[qid];
    if (!ent) return null;
    const rows = [], need = new Set();
    WD_PROPS.forEach(([pid, label, max]) => {
      const cs = bestClaims(ent.claims[pid], max || 1);
      if (!cs.length) return;
      rows.push({ label, vals: cs.map(c => c.mainsnak.datavalue) });
      cs.forEach(c => {
        const v = c.mainsnak.datavalue.value;
        if (v && v.id) need.add(v.id);
        if (v && v.unit && v.unit !== "1") { const u = v.unit.split("/").pop(); if (!UNIT[u]) need.add(u); }
      });
    });
    const labels = {};
    const ids = [...need];
    for (let k = 0; k < ids.length; k += 45) {
      const lr = await getJSON(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${ids.slice(k, k + 45).join("|")}&props=labels&languages=fr|en&format=json&origin=*`);
      Object.entries(lr.entities || {}).forEach(([id, e]) => { labels[id] = (e.labels && (e.labels.fr || e.labels.en) || {}).value || id; });
    }
    const fmtVal = (dv) => {
      const v = dv.value;
      if (dv.type === "wikibase-entityid") return esc(labels[v.id] || v.id);
      if (dv.type === "time") {
        const m = /^([+-])(\d+)-(\d\d)-(\d\d)/.exec(v.time); if (!m) return esc(v.time);
        const y = +m[2] * (m[1] === "-" ? -1 : 1);
        if (v.precision >= 11) return `${+m[4] === 1 ? "1er" : +m[4]} ${MONTHS[+m[3] - 1]} ${y}`;
        if (v.precision === 10) return `${MONTHS[+m[3] - 1]} ${y}`;
        return String(y);
      }
      if (dv.type === "quantity") {
        const x = parseFloat(v.amount), u = v.unit === "1" ? "" : v.unit.split("/").pop();
        return `${fmtSci(x, 4)}${u ? " " + esc(UNIT[u] || labels[u] || "") : ""}`;
      }
      if (dv.type === "monolingualtext") return esc(v.text);
      if (dv.type === "string") return esc(v);
      return "";
    };
    return {
      rows: rows.map(r => [r.label, r.vals.map(fmtVal).filter(Boolean).join(", ")]).filter(r => r[1]),
      enwiki: ent.sitelinks && ent.sitelinks.enwiki && ent.sitelinks.enwiki.title,
      en: ent.labels && ent.labels.en && ent.labels.en.value,
      site: (bestClaims(ent.claims.P856)[0] || { mainsnak: { datavalue: { value: "" } } }).mainsnak.datavalue.value,
    };
  }
  async function newsFor(q) {
    const r = await getJSON(`https://api.spaceflightnewsapi.net/v4/articles/?search=${encodeURIComponent(q)}&limit=6&ordering=-published_at`);
    return (r.results || []).map(a => ({ title: a.title, url: a.url, site: a.news_site, date: a.published_at, sum: a.summary }));
  }

  async function loadLive(it, d, my) {
    const secW = document.getElementById("iWiki");
    const linksEl = body.querySelector("#iLinks ul");
    const addLink = (t, u, s, first) => {
      if (!u || [...linksEl.querySelectorAll("a")].some(a => a.href === u)) return;
      const li = document.createElement("li"); li.innerHTML = `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>${s ? `<small>${esc(s)}</small>` : ""}`;
      first ? linksEl.prepend(li) : linksEl.appendChild(li);
    };
    let sum = null;
    try { sum = await wikiSummary(d.wiki || it.name, d.hint, it.name); } catch (e) { sum = undefined; }
    if (my !== reqId) return;
    if (sum) {
      const upd = sum.timestamp ? ` · article mis à jour le ${fmtDate(sum.timestamp)}` : "";
      secW.innerHTML = `<h3>Ce qu'en dit l'encyclopédie</h3>${sum.description ? `<p class="idesc">${esc(sum.description)}</p>` : ""}<p>${esc(sum.extract)}</p>
        <p class="src">Source : <a href="${esc(sum.content_urls.desktop.page)}" target="_blank" rel="noopener">Wikipédia, « ${esc(sum.title)} »</a>${upd}</p>`;
      if (sum.thumbnail) {
        const fig = document.getElementById("iImg");
        fig.innerHTML = `<img src="${esc(sum.thumbnail.source)}" alt="${esc(sum.title)}" loading="lazy"><figcaption>Image : Wikimedia Commons</figcaption>`;
        fig.hidden = false;
      }
      addLink(`Article Wikipédia : ${sum.title}`, sum.content_urls.desktop.page, "en français", true);
    } else {
      secW.innerHTML = `<h3>Ce qu'en dit l'encyclopédie</h3><p class="muted">${sum === undefined ? "Informations en ligne indisponibles pour le moment (pas de connexion ?). Les données ci-dessus restent valables." : "Pas d'article encyclopédique trouvé pour cet objet."}</p>`;
    }
    let wd = null;
    if (sum && sum.wikibase_item) {
      try { wd = await wikidata(sum.wikibase_item); } catch (e) { wd = null; }
      if (my !== reqId) return;
      if (wd && wd.rows.length) {
        const sec = document.getElementById("iWd");
        sec.querySelector("table").innerHTML = wd.rows.map(r => `<tr><th>${esc(r[0])}</th><td>${r[1]}</td></tr>`).join("");
        sec.querySelector(".src").innerHTML = `Source : <a href="https://www.wikidata.org/wiki/${esc(sum.wikibase_item)}" target="_blank" rel="noopener">Wikidata ${esc(sum.wikibase_item)}</a>, base de connaissances ouverte où chaque valeur cite sa référence`;
        sec.hidden = false;
      }
      if (wd && wd.site && !d.links.some(l => /^Site officiel/.test(l[0]))) addLink("Site officiel", wd.site, "");
      if (wd && wd.enwiki) addLink(`Article Wikipédia en anglais : ${wd.enwiki}`, `https://en.wikipedia.org/wiki/${encodeURIComponent(wd.enwiki.replace(/ /g, "_"))}`, "souvent plus détaillé");
      addLink("Wikidata : toutes les données sourcées", `https://www.wikidata.org/wiki/${sum.wikibase_item}`, "");
    }
    // actualités : sondes, système solaire, comètes, exoplanètes et objets célèbres
    const q = d.news || (it.key.startsWith("sol:") || it.key.startsWith("exo:") || (it.star && PLANETS[it.star.n]) || (it.star && it.star.k) ? (wd && wd.en) || null : null);
    if (!q) return;
    let items = [];
    try { items = await newsFor(q); } catch (e) { items = []; }
    if (my !== reqId || !items.length) return;
    const sec = document.getElementById("iNews");
    sec.querySelector("ul").innerHTML = items.map(a => `<li><a href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.title)}</a>
      <small>${esc(a.site)} · ${fmtDate(a.date)}</small></li>`).join("");
    sec.hidden = false;
  }

  // ---------- Démarrage ----------
  const init = () => { buildRegistry(); renderResults(""); };
  if (window.Sky && Sky.ready) init(); else { buildRegistry(); addEventListener("sky-ready", init); }
  addEventListener("const-ready", init);
})();
