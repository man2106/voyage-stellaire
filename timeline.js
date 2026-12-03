// Voyage stellaire : machine à remonter le temps.
// Change la date de la carte, de 1957 (Spoutnik) à 2100 : planètes, comètes et astéroïdes suivent leurs orbites (éléments du JPL),
// les sondes n'apparaissent qu'après leur lancement et suivent leurs grandes étapes (lancement, survols, arrivée).
// Les étoiles ne bougent pas : en un siècle, leur mouvement propre est invisible à l'échelle de la carte.
(function () {
  const DAY = 864e5, MIN = Date.UTC(1957, 9, 4), MAX = Date.UTC(2100, 0, 1);
  const MOMENTS = [
    ["1957-10-04", "Spoutnik 1, premier satellite artificiel", null],
    ["1969-07-20", "Premiers pas sur la Lune (Apollo 11)", null],
    ["1977-09-05", "Lancement de Voyager 1", "Voyager 1"],
    ["1979-03-05", "Voyager 1 survole Jupiter", "Voyager 1"],
    ["1986-02-09", "La comète de Halley au plus près du Soleil", "Comète de Halley"],
    ["1989-08-25", "Voyager 2 survole Neptune", "Voyager 2"],
    ["1997-04-01", "La grande comète Hale-Bopp au plus près du Soleil", "Hale-Bopp"],
    ["2012-08-25", "Voyager 1 entre dans l'espace interstellaire", "Voyager 1"],
    ["2015-07-14", "New Horizons survole Pluton", "New Horizons"],
    ["2029-04-13", "L'astéroïde Apophis frôle la Terre (32 000 km)", "Apophis"],
    ["2030-04-11", "Europa Clipper arrive autour de Jupiter", "Europa Clipper"],
    ["2031-07-15", "Juice arrive autour de Jupiter", "Juice"],
    ["2061-07-28", "Retour de la comète de Halley", "Comète de Halley"],
  ];
  const bar = document.createElement("div");
  bar.id = "tbar"; bar.hidden = true;
  bar.setAttribute("role", "group"); bar.setAttribute("aria-label", "Machine à remonter le temps");
  bar.innerHTML = `
    <div class="tbrow">
      <button class="chip" data-m="-12" title="Reculer d'un an">−1 an</button>
      <button class="chip" data-m="-1" title="Reculer d'un mois">−1 mois</button>
      <input type="date" id="tbDate" min="1957-10-04" max="2099-12-31" aria-label="Date">
      <button class="chip" data-m="1" title="Avancer d'un mois">+1 mois</button>
      <button class="chip" data-m="12" title="Avancer d'un an">+1 an</button>
      <button class="chip" id="tbPlay" title="Faire défiler le temps (2 mois par seconde)" aria-label="Lecture">▶</button>
      <button class="ix" id="tbClose" aria-label="Fermer">✕</button>
    </div>
    <input type="range" id="tbRange" min="0" max="${Math.round((MAX - MIN) / DAY)}" step="1" aria-label="Date, de 1957 à 2100">
    <div class="tbrow tbsub">
      <select id="tbMoment" aria-label="Moments clés"><option value="">Moments clés…</option>${MOMENTS.map((m, k) => `<option value="${k}">${new Date(m[0]).getUTCFullYear()} · ${m[1]}</option>`).join("")}</select>
      <button class="chip" id="tbNow">Aujourd'hui</button>
    </div>
    <div class="tbnote" id="tbNote"></div>`;
  document.body.appendChild(bar);
  const btn = document.getElementById("btnTime"), dateIn = bar.querySelector("#tbDate"), range = bar.querySelector("#tbRange"),
    note = bar.querySelector("#tbNote"), playBtn = bar.querySelector("#tbPlay"), moment = bar.querySelector("#tbMoment");
  const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
  let slowT = null, play = null, momentNote = "";

  function setDate(ms, opts = {}) {
    if (ms !== null) ms = Math.max(MIN, Math.min(MAX, ms));
    // à moins d'un jour d'aujourd'hui, on revient au temps réel
    simTime = ms !== null && Math.abs(ms - Date.now()) < DAY ? null : ms;
    if (window.Solar && Solar.setTime) Solar.setTime(simNow());
    sync();
    if (!opts.keepMoment) { momentNote = ""; moment.value = ""; }
    clearTimeout(slowT);
    // mises à jour plus coûteuses (liste, ciel du soir, fiche) : seulement quand la date se stabilise
    slowT = setTimeout(() => {
      if (window.View) View.refresh();
      if (window.Tonight && Tonight.refresh) Tonight.refresh();
      if (window.infoKey && /^(sol|con):/.test(window.infoKey) && window.Info) Info.open(window.infoKey, false);
    }, play ? 600 : 200);
  }
  function sync() {
    const now = simNow(), past = simTime !== null;
    dateIn.value = iso(now);
    range.value = Math.round((now - MIN) / DAY);
    btn.classList.toggle("on", past);
    btn.querySelector(".lbltxt").textContent = past ? " " + new Date(now).getUTCFullYear() : " Date";
    document.body.classList.toggle("timetravel", past);
    const y = new Date(now).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
    note.innerHTML = (momentNote ? `<b>${momentNote}</b><br>` : "") + (past
      ? `Carte au ${y}. Planètes, comètes et astéroïdes sur leurs orbites (JPL) ; sondes placées d'après leurs dates de lancement, de survol et d'arrivée (≈). Les étoiles ne bougent pas à cette échelle.`
      : `Aujourd'hui, ${y}. Choisissez une date, de Spoutnik (1957) à 2100.`);
  }
  function shiftMonths(n) {
    const d = new Date(simNow());
    d.setUTCMonth(d.getUTCMonth() + n);
    setDate(d.getTime());
  }
  function stopPlay() { if (play) { cancelAnimationFrame(play.raf); play = null; playBtn.textContent = "▶"; playBtn.classList.remove("on"); setDate(simNow(), { keepMoment: true }); } }
  function startPlay() {
    if (simNow() >= MAX - DAY) setDate(MIN);
    play = { last: performance.now() };
    playBtn.textContent = "⏸"; playBtn.classList.add("on");
    const step = (t) => {
      if (!play) return;
      const dt = Math.min(0.1, (t - play.last) / 1000); play.last = t;
      const next = simNow() + dt * 61 * DAY; // environ deux mois par seconde
      if (next >= MAX) { setDate(MAX, { keepMoment: true }); stopPlay(); return; }
      setDate(next, { keepMoment: true });
      play.raf = requestAnimationFrame(step);
    };
    play.raf = requestAnimationFrame(step);
  }
  function showSystem() {
    // la machine à remonter le temps concerne le Système solaire : on s'y place si besoin
    if (window.Sky && Sky.cockpit) return;
    if (!(window.Solar && Solar.near)) { stopTrip(); viewSystem(0, 6.5); }
  }

  bar.querySelectorAll("[data-m]").forEach(b => b.onclick = () => { stopPlay(); shiftMonths(+b.dataset.m); });
  dateIn.onchange = () => { const t = Date.parse(dateIn.value); if (isFinite(t)) { stopPlay(); setDate(t + 12 * 3600e3); } };
  range.oninput = () => { stopPlay(); setDate(MIN + range.value * DAY); };
  bar.querySelector("#tbNow").onclick = () => { stopPlay(); setDate(null); };
  playBtn.onclick = () => { if (play) stopPlay(); else { showSystem(); startPlay(); } };
  moment.onchange = () => {
    const m = MOMENTS[+moment.value];
    if (!m) return;
    stopPlay();
    momentNote = m[1];
    setDate(Date.parse(m[0]) + 12 * 3600e3, { keepMoment: true });
    showSystem();
  };
  function open() { bar.hidden = false; document.body.classList.add("tbar-open"); sync(); }
  function close() { stopPlay(); bar.hidden = true; document.body.classList.remove("tbar-open"); }
  btn.onclick = () => bar.hidden ? open() : close();
  bar.querySelector("#tbClose").onclick = close; // ferme la barre mais garde la date choisie (le bouton l'indique)
  addEventListener("keydown", e => { if (e.key === "Escape" && !bar.hidden && document.activeElement && bar.contains(document.activeElement)) close(); });
  window.Timeline = { open, close, setDate, MOMENTS };
  sync();
})();
