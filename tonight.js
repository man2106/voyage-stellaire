// Voyage stellaire : « Ce soir dans le ciel ».
// Ce qui est visible depuis la position de l'utilisateur : Soleil (crépuscule), Lune et sa phase, planètes,
// étoiles brillantes et passages de la Station spatiale internationale, avec une carte du ciel au fil de la nuit.
// Calculs faits dans le navigateur : éléments orbitaux du JPL (planètes, via solar.js), théorie simplifiée de la Lune
// (Meeus / Schlyter), catalogue d'étoiles de l'app, orbite de l'ISS (TLE de CelesTrak, modèle SGP4 de satellite.js).
(function () {
  const DEG = Math.PI / 180, DAY = 864e5, J2000 = Date.UTC(2000, 0, 1, 12);
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  const hhmm = (ms) => new Date(ms).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  const dayName = (ms) => new Date(ms).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  const wrap360 = (x) => ((x % 360) + 360) % 360;

  // ---------- Position de l'observateur ----------
  const DEFAULT = { lat: 48.857, lon: 2.352, name: "Paris (position par défaut)" };
  let place = DEFAULT;
  try { const s = JSON.parse(store.get("vs-place") || "null"); if (s && isFinite(s.lat) && isFinite(s.lon)) place = s; } catch (e) {}

  // ---------- Astronomie de position ----------
  const jd = (ms) => ms / DAY + 2440587.5;
  function gmstDeg(ms) { const d = jd(ms) - 2451545.0; return wrap360(280.46061837 + 360.98564736629 * d); }
  function oblDeg(ms) { const T = (jd(ms) - 2451545) / 36525; return 23.439291 - 0.0130042 * T; }
  // précession J2000 -> date (angles de Lieske), sur un vecteur équatorial [x, y, z]
  function precess(v, ms) {
    const T = (jd(ms) - 2451545) / 36525, as = DEG / 3600;
    const z0 = (2306.2181 * T + 0.30188 * T * T) * as, z = (2306.2181 * T + 1.09468 * T * T) * as, th = (2004.3109 * T - 0.42665 * T * T) * as;
    const cz0 = Math.cos(z0), sz0 = Math.sin(z0), cz = Math.cos(z), sz = Math.sin(z), ct = Math.cos(th), st = Math.sin(th);
    return [
      (cz0 * ct * cz - sz0 * sz) * v[0] + (-sz0 * ct * cz - cz0 * sz) * v[1] + (-st * cz) * v[2],
      (cz0 * ct * sz + sz0 * cz) * v[0] + (-sz0 * ct * sz + cz0 * cz) * v[1] + (-st * sz) * v[2],
      (cz0 * st) * v[0] + (-sz0 * st) * v[1] + ct * v[2],
    ];
  }
  // écliptique -> équatorial (même date)
  function ecl2eq(v, epsDeg) {
    const e = epsDeg * DEG, c = Math.cos(e), s = Math.sin(e);
    return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c];
  }
  const radec = (v) => { const r = Math.hypot(v[0], v[1], v[2]); return { ra: wrap360(Math.atan2(v[1], v[0]) / DEG), dec: Math.asin(v[2] / r) / DEG, r }; };
  const vecRaDec = (raDeg, decDeg) => [Math.cos(decDeg * DEG) * Math.cos(raDeg * DEG), Math.cos(decDeg * DEG) * Math.sin(raDeg * DEG), Math.sin(decDeg * DEG)];
  function altaz(raDeg, decDeg, ms) {
    const H = (gmstDeg(ms) + place.lon - raDeg) * DEG, d = decDeg * DEG, la = place.lat * DEG;
    const sinAlt = Math.sin(la) * Math.sin(d) + Math.cos(la) * Math.cos(d) * Math.cos(H);
    const alt = Math.asin(Math.max(-1, Math.min(1, sinAlt)));
    const az = Math.atan2(-Math.cos(d) * Math.sin(H), Math.sin(d) * Math.cos(la) - Math.cos(d) * Math.sin(la) * Math.cos(H));
    let a = alt / DEG;
    if (a > -1) a += 1.02 / Math.tan((a + 10.3 / (a + 5.11)) * DEG) / 60; // réfraction atmosphérique
    return { alt: a, az: wrap360(az / DEG) };
  }

  // Soleil et planètes : éléments du JPL (solar.js), géocentriques, équatorial de la date
  function helioEq(name, ms) { const p = Solar.helioEcl(name, ms); return precess(ecl2eq(p, 23.4392911), ms); }
  function sunEq(ms) { const e = helioEq("Terre", ms); return radec([-e[0], -e[1], -e[2]]); }
  function planetEq(name, ms) {
    const p = helioEq(name, ms), e = helioEq("Terre", ms);
    const g = [p[0] - e[0], p[1] - e[1], p[2] - e[2]];
    const r = Math.hypot(p[0], p[1], p[2]), D = Math.hypot(g[0], g[1], g[2]);
    const cosI = (r * r + D * D - Math.hypot(e[0], e[1], e[2]) ** 2) / (2 * r * D), i = Math.acos(Math.max(-1, Math.min(1, cosI))) / DEG;
    return Object.assign(radec(g), { mag: planetMag(name, r, D, i), rSun: r, phase: i });
  }
  // magnitude apparente approchée (formules de l'Astronomical Almanac, simplifiées)
  function planetMag(n, r, D, i) {
    const b = 5 * Math.log10(r * D);
    switch (n) {
      case "Mercure": return -0.6 + b + 0.0498 * i - 0.000488 * i * i + 3.02e-6 * i ** 3;
      case "Vénus": return -4.47 + b + 0.0103 * i + 0.000057 * i * i + 1.3e-7 * i ** 3;
      case "Mars": return -1.52 + b + 0.016 * i;
      case "Jupiter": return -9.4 + b + 0.005 * i;
      case "Saturne": return -8.88 + b + 0.044 * i;
      case "Uranus": return -7.19 + b;
      case "Neptune": return -6.87 + b;
    }
    return 99;
  }
  // Lune : longitude et latitude écliptiques de la date (série tronquée de Schlyter, précision ~ 0,1°)
  function moonEq(ms) {
    const d = jd(ms) - 2451545.0;
    const L = 218.316 + 13.176396 * d, Mm = (134.963 + 13.064993 * d) * DEG, F = (93.272 + 13.229350 * d) * DEG;
    const Ls = 280.459 + 0.98564736 * d, Ms = (357.529 + 0.98560028 * d) * DEG, D = (L - Ls) * DEG;
    const s = Math.sin;
    const lon = L + 6.289 * s(Mm) - 1.274 * s(Mm - 2 * D) + 0.658 * s(2 * D) - 0.186 * s(Ms) - 0.059 * s(2 * Mm - 2 * D) - 0.057 * s(Mm - 2 * D + Ms)
      + 0.053 * s(Mm + 2 * D) + 0.046 * s(2 * D - Ms) + 0.041 * s(Mm - Ms) - 0.035 * s(D) - 0.031 * s(Mm + Ms) - 0.015 * s(2 * F - 2 * D) + 0.011 * s(Mm - 4 * D);
    const lat = 5.128 * s(F) - 0.173 * s(F - 2 * D) - 0.055 * s(Mm - F - 2 * D) - 0.046 * s(Mm + F - 2 * D) + 0.033 * s(F + 2 * D) + 0.017 * s(2 * Mm + F);
    const km = 385001 - 20905 * Math.cos(Mm) - 3699 * Math.cos(2 * D - Mm) - 2956 * Math.cos(2 * D);
    const v = ecl2eq(vecRaDec(lon, lat).map(x => x), oblDeg(ms)); // vecRaDec sert ici de (longitude, latitude) -> vecteur
    return Object.assign(radec(v), { lon: wrap360(lon), km });
  }
  function moonInfo(ms) {
    const m = moonEq(ms), sn = sunEq(ms);
    const cosE = Math.sin(m.dec * DEG) * Math.sin(sn.dec * DEG) + Math.cos(m.dec * DEG) * Math.cos(sn.dec * DEG) * Math.cos((m.ra - sn.ra) * DEG);
    const frac = (1 - cosE) / 2;
    const sunLon = Math.atan2(Math.sin(sn.ra * DEG) * Math.cos(oblDeg(ms) * DEG) + Math.tan(sn.dec * DEG) * Math.sin(oblDeg(ms) * DEG), Math.cos(sn.ra * DEG)) / DEG;
    const age = wrap360(m.lon - sunLon); // 0 = nouvelle lune, 180 = pleine lune
    const names = ["Nouvelle lune", "Premier croissant", "Premier quartier", "Lune gibbeuse croissante", "Pleine lune", "Lune gibbeuse décroissante", "Dernier quartier", "Dernier croissant"];
    return Object.assign(m, { frac, age, phaseName: names[Math.round(age / 45) % 8], waxing: age < 180 });
  }
  // prochaine date où l'âge de la Lune (écart Lune - Soleil) atteint target (0 : nouvelle lune, 180 : pleine lune)
  function nextPhase(ms, target) {
    const f = (t) => wrap360(moonInfo(t).age - target + 180) - 180; // passe de négatif à positif au moment cherché
    let t = ms, a = f(t);
    for (let k = 0; k < 31 * 8; k++) {
      const u = t + 3 * 3600e3, b = f(u);
      if (a < 0 && b >= 0 && b - a < 90) { let lo = t, hi = u; for (let j = 0; j < 16; j++) { const m = (lo + hi) / 2; if (f(m) < 0) lo = m; else hi = m; } return hi; }
      t = u; a = b;
    }
    return null;
  }
  // altitude topocentrique de la Lune (parallaxe ~ 1°)
  function moonAltaz(ms) { const m = moonEq(ms), h = altaz(m.ra, m.dec, ms); h.alt -= 0.95 * Math.cos(h.alt * DEG); return h; }

  // ---------- Événements de la nuit ----------
  const sunAlt = (ms) => { const s = sunEq(ms); return altaz(s.ra, s.dec, ms).alt; };
  // premier instant après t où f(t) franchit le seuil dans le sens voulu
  function crossing(f, t, th, rising, span = 1.5 * DAY, step = 6e5) {
    let a = f(t) - th;
    for (let u = t + step; u <= t + span; u += step) {
      const b = f(u) - th;
      if ((rising ? a < 0 && b >= 0 : a > 0 && b <= 0)) {
        let lo = u - step, hi = u;
        for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2, fm = f(m) - th; if ((rising ? fm < 0 : fm > 0)) lo = m; else hi = m; }
        return hi;
      }
      a = b;
    }
    return null;
  }
  // la nuit étudiée : de ce soir (coucher du Soleil) à demain matin, ou la nuit en cours
  function nightWindow(now) {
    const alt = sunAlt(now);
    const start = alt < -0.833 ? (crossing(sunAlt, now - DAY, -0.833, false, DAY) || now - 3 * 3600e3) : crossing(sunAlt, now, -0.833, false);
    if (start === null) { // jour polaire : pas de coucher du Soleil
      return { sunset: now, sunrise: now + 12 * 3600e3, dusk: now, dawn: now, polar: true };
    }
    const end = crossing(sunAlt, Math.max(start, now - 1), -0.833, true) || start + 24 * 3600e3;
    return { sunset: start, sunrise: end, dusk: crossing(sunAlt, start - 3600e3, -12, false, 5 * 3600e3) || start, dawn: (crossing(sunAlt, end - 5 * 3600e3, -12, true, 5 * 3600e3) || end) };
  }

  // objets suivis
  const PLANETS = ["Mercure", "Vénus", "Mars", "Jupiter", "Saturne", "Uranus", "Neptune"];
  const PCOL = { Mercure: "#c9b9a6", Vénus: "#fff3d0", Mars: "#ff9a6b", Jupiter: "#f3d8b0", Saturne: "#f0dc9a", Uranus: "#a8f0f0", Neptune: "#8fb0ff" };
  let BRIGHT = null;
  function brightStars() {
    if (BRIGHT || !(window.Sky && Sky.ready)) return BRIGHT || [];
    const seen = new Set();
    BRIGHT = Sky.catalog.map((c, i) => ({ c, i, m: c.sun ? 99 : c.M + 5 * Math.log10(c.ly / 32.6156) }))
      .filter(x => x.c.name && !x.c.far && (x.m < 1.6 || x.c.name === "Étoile polaire") && !seen.has(x.c.name) && seen.add(x.c.name))
      .map(x => ({ name: x.c.name, ra: x.c.ra, dec: x.c.dec, mag: x.m, key: x.c.app ? "star:" + STARS.indexOf(x.c.app) : "cat:" + x.i, col: Sky.bvToTemp ? tempCol(Sky.bvToTemp(x.c.bv)) : "#fff" }));
    return BRIGHT;
  }
  const tempCol = (t) => t < 3700 ? "#ffb07a" : t < 5200 ? "#ffd2a1" : t < 6000 ? "#fff1c8" : t < 7500 ? "#f8f7ff" : t < 10000 ? "#cad7ff" : "#aabfff";
  function bodiesAt(ms) {
    const out = [];
    const mi = moonInfo(ms), mh = moonAltaz(ms);
    out.push({ name: "Lune", key: "sol:Lune", type: "moon", alt: mh.alt, az: mh.az, mag: -12.7 + 2.5 * (1 - mi.frac) * 2.5, col: "#f4f1e6", frac: mi.frac, waxing: mi.waxing });
    PLANETS.forEach(n => { const p = planetEq(n, ms), h = altaz(p.ra, p.dec, ms); out.push({ name: n, key: "sol:" + n, type: "planet", alt: h.alt, az: h.az, mag: p.mag, col: PCOL[n] }); });
    brightStars().forEach(s => { const pr = radec(precess(vecRaDec(s.ra, s.dec), ms)), h = altaz(pr.ra, pr.dec, ms); out.push(Object.assign({}, s, { type: "star", alt: h.alt, az: h.az })); });
    return out;
  }
  const DIRS = ["nord", "nord-est", "est", "sud-est", "sud", "sud-ouest", "ouest", "nord-ouest"];
  const dirName = (az) => DIRS[Math.round(az / 45) % 8];
  const DIRS_S = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];
  const eyeWord = (m) => m < 4.5 ? "à l'œil nu" : m < 8 ? "aux jumelles" : "au télescope";
  const fmtMag = (m) => { const r = Math.round(m * 10) / 10; return (r < 0 ? "−" : "") + fmtNum(Math.abs(r), 1); };

  // visibilité de chaque objet pendant la nuit noire (Soleil sous −6°), par pas de 10 minutes
  function nightSummary(W) {
    const from = W.sunset, to = W.sunrise, step = 6e5, rows = {};
    for (let t = from; t <= to; t += step) {
      const dark = sunAlt(t) < -6;
      bodiesAt(t).forEach(b => {
        const r = rows[b.name] || (rows[b.name] = { b, first: null, last: null, max: -90, maxT: 0, maxAz: 0 });
        const minAlt = b.type === "star" ? 10 : 5;
        if (dark && b.alt > minAlt && (b.type !== "planet" || b.mag < 8.5)) { if (r.first === null) r.first = t; r.last = t; }
        if (b.alt > r.max) { r.max = b.alt; r.maxT = t; r.maxAz = b.az; }
      });
    }
    return rows;
  }

  // ---------- Station spatiale internationale ----------
  // TLE de secours (CelesTrak, 2 décembre 2026) si le téléchargement échoue ; utilisé seulement s'il a moins de 10 jours
  const ISS_TLE = ["1 25544U 98067A   26336.81239735  .00006265  00000+0  11889-3 0  9996", "2 25544  51.6311 185.5790 0007431  88.8101 271.3739 15.49691666597898"];
  let issCache = null;
  function loadScript(src) { return new Promise((ok, ko) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); }); }
  async function issPasses(now) {
    if (!window.satellite) await loadScript("https://cdn.jsdelivr.net/npm/satellite.js@5.0.0/dist/satellite.min.js");
    let tle = null, src = "";
    try {
      const r = await fetch("https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=tle");
      const lines = (await r.text()).split(/\r?\n/).map(l => l.trim()).filter(l => /^[12] /.test(l));
      if (lines.length >= 2) { tle = lines.slice(0, 2); src = "orbite mise à jour aujourd'hui (CelesTrak)"; }
    } catch (e) {}
    if (!tle) { tle = ISS_TLE; src = "orbite du 2 décembre 2026 (hors ligne)"; }
    const sat = satellite.twoline2satrec(tle[0], tle[1]);
    const epoch = (sat.jdsatepoch - 2440587.5) * DAY;
    if (Math.abs(now - epoch) > 10 * DAY) return { passes: [], src, stale: true };
    const gd = { latitude: place.lat * DEG, longitude: place.lon * DEG, height: 0.05 };
    const passes = []; let cur = null;
    for (let t = now; t < now + 10 * DAY && passes.length < 6; t += 20e3) {
      const d = new Date(t), pv = satellite.propagate(sat, d);
      if (!pv.position) continue;
      const look = satellite.ecfToLookAngles(gd, satellite.eciToEcf(pv.position, satellite.gstime(d)));
      const el = look.elevation / DEG, az = wrap360(look.azimuth / DEG);
      if (el > 10) {
        // l'ISS est-elle éclairée par le Soleil ? (ombre cylindrique de la Terre)
        const s = sunEq(t), sv = vecRaDec(s.ra, s.dec), p = pv.position;
        const dot = p.x * sv[0] + p.y * sv[1] + p.z * sv[2];
        const perp = Math.hypot(p.x - dot * sv[0], p.y - dot * sv[1], p.z - dot * sv[2]);
        const lit = dot > 0 || perp > 6378;
        const dark = sunAlt(t) < -6;
        if (!cur) cur = { start: t, startAz: az, max: el, maxT: t, maxAz: az, vis: false };
        if (el > cur.max) { cur.max = el; cur.maxT = t; cur.maxAz = az; }
        if (lit && dark) cur.vis = true;
        cur.end = t; cur.endAz = az;
      } else if (cur) { if (cur.vis) passes.push(cur); cur = null; }
    }
    return { passes, src };
  }

  // ---------- Interface ----------
  const box = document.getElementById("tonight");
  const body = document.getElementById("tnBody");
  let W = null, tSel = null, summary = null;
  function chart(ms) {
    const S = 320, C = S / 2, R = C - 22;
    const sa = sunAlt(ms);
    const sky = sa > -0.8 ? "#2c4f86" : sa > -6 ? "#1f3561" : sa > -12 ? "#14213f" : sa > -18 ? "#0c1429" : "#070b18";
    const P = (alt, az) => { const r = R * (90 - alt) / 90; return [C - r * Math.sin(az * DEG), C - r * Math.cos(az * DEG)]; };
    let g = `<circle cx="${C}" cy="${C}" r="${R}" fill="${sky}" stroke="rgba(140,160,255,0.45)"/>`;
    [30, 60].forEach(a => { g += `<circle cx="${C}" cy="${C}" r="${R * (90 - a) / 90}" fill="none" stroke="rgba(140,160,255,0.14)"/>`; });
    DIRS_S.forEach((d, k) => { const [x, y] = P(-7, k * 45); g += `<text x="${x}" y="${y + 4}" class="tcard${k % 2 ? " sm" : ""}">${d}</text>`; });
    // écliptique : le chemin du Soleil, de la Lune et des planètes
    let path = "", pen = false;
    for (let l = 0; l <= 360; l += 4) {
      const v = precess(ecl2eq(vecRaDec(l, 0), 23.4392911), ms), rd = radec(v), h = altaz(rd.ra, rd.dec, ms);
      if (h.alt > 0) { const [x, y] = P(h.alt, h.az); path += (pen ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1); pen = true; } else pen = false;
    }
    if (path) g += `<path d="${path}" class="tecl"/>`;
    const list = bodiesAt(ms).filter(b => b.alt > 0).sort((a, b) => b.mag - a.mag);
    list.forEach(b => {
      const [x, y] = P(b.alt, b.az);
      const r = b.type === "moon" ? 7 : Math.max(1.6, Math.min(5, 3.2 - 0.55 * b.mag));
      if (b.type === "moon") {
        g += `<g class="tobj" data-key="${b.key}"><circle cx="${x}" cy="${y}" r="${r}" fill="#2a2d38"/><path d="${moonPath(x, y, r, b.frac, b.waxing)}" fill="${b.col}"/></g>`;
      } else g += `<circle class="tobj" data-key="${esc(b.key)}" cx="${x}" cy="${y}" r="${r}" fill="${b.col}" style="filter:drop-shadow(0 0 ${b.type === "planet" ? 4 : 2}px ${b.col})"/>`;
      if ((b.type !== "star" && b.mag < 5) || b.type === "moon" || b.mag < 0.6) g += `<text x="${x + r + 3}" y="${y + 3.5}" class="tlbl${b.type === "planet" || b.type === "moon" ? " pl" : ""}" data-key="${esc(b.key)}">${esc(b.name)}</text>`;
    });
    const sun = sunEq(ms), sh = altaz(sun.ra, sun.dec, ms);
    if (sh.alt > -0.8) { const [x, y] = P(Math.max(sh.alt, 0), sh.az); g += `<circle cx="${x}" cy="${y}" r="8" fill="#ffe28a"/><text x="${x + 11}" y="${y + 4}" class="tlbl pl">Soleil</text>`; }
    return `<svg viewBox="0 0 ${S} ${S}" class="tchart" role="img" aria-label="Carte du ciel à ${hhmm(ms)}">${g}</svg>`;
  }
  // croissant ou gibbeuse vu depuis la Terre (hémisphère nord, sans tenir compte de l'orientation)
  function moonPath(x, y, r, frac, waxing) {
    const k = 1 - 2 * frac, rx = Math.abs(k) * r, s = waxing ? 1 : -1;
    const top = `${x} ${y - r}`, bot = `${x} ${y + r}`;
    return `M${top} A${r} ${r} 0 0 ${s > 0 ? 1 : 0} ${bot} A${rx} ${r} 0 0 ${(k > 0) === (s > 0) ? 0 : 1} ${top}Z`;
  }
  function stateText(ms) {
    const a = sunAlt(ms);
    return a > -0.8 ? "Soleil levé" : a > -6 ? "crépuscule civil" : a > -12 ? "crépuscule nautique" : a > -18 ? "crépuscule astronomique" : "nuit noire";
  }
  function render() {
    const now = Date.now();
    W = nightWindow(now);
    if (tSel === null || tSel < W.sunset || tSel > W.sunrise) tSel = Math.max(Math.min(now, W.sunrise), W.dusk + 3600e3 < W.sunrise ? Math.min(W.dusk + 3600e3, W.sunrise) : W.sunset);
    if (now > W.sunset && now < W.sunrise) tSel = now;
    summary = nightSummary(W);
    const mi = moonInfo(tSel);
    const moonRise = crossing(t => moonAltaz(t).alt, W.sunset - 6 * 3600e3, 0, true, 30 * 3600e3), moonSet = crossing(t => moonAltaz(t).alt, Math.max(moonRise || 0, W.sunset - 6 * 3600e3), 0, false, 30 * 3600e3);
    const rows = Object.values(summary);
    const vis = (r) => r.first !== null;
    const planetRows = rows.filter(r => r.b.type === "planet").sort((a, b) => (vis(b) - vis(a)) || a.b.mag - b.b.mag);
    const starRows = rows.filter(r => r.b.type === "star" && vis(r)).sort((a, b) => a.b.mag - b.b.mag);
    const prow = (r) => {
      const b = r.b;
      const when = vis(r) ? `visible de ${hhmm(r.first)} à ${hhmm(r.last + 6e5)}` : r.max > 0 ? "trop près du Soleil cette nuit" : "sous l'horizon cette nuit";
      const where = vis(r) ? ` · au plus haut à ${hhmm(r.maxT)}, ${fmtNum(Math.max(0, r.max), 0)}° au-dessus de l'horizon ${dirName(r.maxAz)}` : "";
      return `<button class="orow${vis(r) ? "" : " off"}" data-key="${esc(b.key)}"><span class="odot" style="background:${b.col};color:${b.col}"></span>
        <span class="on">${esc(b.name)}<small>${when}${where}</small></span><span class="od">mag. ${fmtMag(b.mag)}<small>${vis(r) ? eyeWord(b.mag) : ""}</small></span></button>`;
    };
    body.innerHTML = `
      <div class="tplace"><span>📍 <b>${esc(place.name || `${fmtNum(Math.abs(place.lat), 2)}° ${place.lat >= 0 ? "N" : "S"}, ${fmtNum(Math.abs(place.lon), 2)}° ${place.lon >= 0 ? "E" : "O"}`)}</b></span>
        <button class="chip" id="tnLocate">Me localiser</button></div>
      <p class="vnote">Nuit du ${dayName(W.sunset)} : coucher du Soleil à ${hhmm(W.sunset)}, nuit noire de ${hhmm(W.dusk)} à ${hhmm(W.dawn)}, lever à ${hhmm(W.sunrise)}.</p>
      <div class="tchartbox">${chart(tSel)}
        <div class="ttime"><b id="tnTime">${hhmm(tSel)}</b> <span id="tnState">${stateText(tSel)}</span>
          <input type="range" id="tnRange" min="${W.sunset}" max="${W.sunrise}" step="300000" value="${tSel}" aria-label="Heure de la nuit"></div>
        <p class="vnote">Carte du ciel au-dessus de vous : le centre est le zénith, le bord l'horizon. Tournez-vous vers le sud et tenez la carte au-dessus de la tête. Pointillés : l'écliptique, le chemin des planètes.</p></div>
      <h3 class="th">La Lune</h3>
      <button class="orow" data-key="sol:Lune"><span class="odot" style="background:#f4f1e6;color:#f4f1e6"></span>
        <span class="on">${mi.phaseName}<small>${moonRise ? "lever " + hhmm(moonRise) : ""}${moonRise && moonSet ? " · " : ""}${moonSet ? "coucher " + hhmm(moonSet) : ""} · à ${fmtNum(Math.round(mi.km / 100) * 100)} km</small></span><span class="od">${fmtNum(mi.frac * 100, 0)} %<small>éclairée</small></span></button>
      <p class="vnote">${[[0, "Nouvelle lune"], [90, "Premier quartier"], [180, "Pleine lune"], [270, "Dernier quartier"]].map(([a, n]) => [n, nextPhase(Date.now(), a)]).filter(x => x[1]).sort((a, b) => a[1] - b[1])
        .map(([n, t]) => `${n} : ${new Date(t).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" })} à ${hhmm(t)}`).join(" · ")}</p>
      <h3 class="th">Les planètes</h3>${planetRows.map(prow).join("")}
      <h3 class="th">Station spatiale internationale</h3><div id="tnIss"><p class="vnote">Calcul des passages…</p></div>
      <h3 class="th">Étoiles les plus brillantes visibles</h3>${starRows.map(prow).join("") || `<p class="vnote">Aucune étoile brillante au-dessus de l'horizon en nuit noire.</p>`}
      <p class="src">Calculs dans votre appareil : éléments orbitaux du JPL pour les planètes, théorie simplifiée de la Lune (précision ~ 0,1°), réfraction atmosphérique incluse. Heures à la minute près, magnitudes approchées. Pour aller plus loin : <a href="https://www.heavens-above.com/main.aspx?lat=${place.lat}&lng=${place.lon}" target="_blank" rel="noopener">Heavens-Above</a>, <a href="https://stellarium-web.org/" target="_blank" rel="noopener">Stellarium Web</a>, <a href="https://www.imcce.fr/" target="_blank" rel="noopener">IMCCE</a>.</p>`;
    document.getElementById("tnRange").oninput = (e) => {
      tSel = +e.target.value;
      body.querySelector(".tchart").outerHTML = chart(tSel);
      document.getElementById("tnTime").textContent = hhmm(tSel);
      document.getElementById("tnState").textContent = stateText(tSel);
    };
    document.getElementById("tnLocate").onclick = locate;
    renderIss(now);
  }
  async function renderIss(now) {
    const el = document.getElementById("tnIss");
    try {
      const r = issCache && issCache.place === place && now - issCache.t < 3600e3 ? issCache.r : await issPasses(now);
      issCache = { t: now, place, r };
      if (!document.body.contains(el)) return;
      if (r.stale) { el.innerHTML = `<p class="vnote">Orbite trop ancienne pour prédire les passages. Consultez <a href="https://spotthestation.nasa.gov/" target="_blank" rel="noopener">Spot the Station (NASA)</a>.</p>`; return; }
      el.innerHTML = (r.passes.length ? r.passes.map(p => `<div class="orow static"><span class="odot" style="background:#9ff0c8;color:#9ff0c8"></span>
        <span class="on">${dayName(p.start).replace(/^\w/, c => c.toUpperCase())}, ${hhmm(p.start)}<small>apparaît au ${dirName(p.startAz)}, monte à ${fmtNum(p.max, 0)}° au ${dirName(p.maxAz)} à ${hhmm(p.maxT)}, disparaît au ${dirName(p.endAz)} à ${hhmm(p.end)}</small></span>
        <span class="od">${Math.round((p.end - p.start) / 60e3)} min<small>${p.max > 40 ? "très bien placée" : p.max > 25 ? "bien placée" : "basse"}</small></span></div>`).join("")
        : `<p class="vnote">Aucun passage visible dans les 10 prochains jours : en ce moment, la Station passe au-dessus de vous en plein jour.</p>`)
        + `<p class="src">Passages visibles (Station éclairée par le Soleil, ciel sombre), au-dessus de 10°. Elle brille comme une étoile très brillante qui traverse le ciel en quelques minutes, sans clignoter. Source : ${r.src}, modèle SGP4.</p>`;
    } catch (e) {
      el.innerHTML = `<p class="vnote">Calcul impossible hors connexion. Voir <a href="https://spotthestation.nasa.gov/" target="_blank" rel="noopener">Spot the Station (NASA)</a>.</p>`;
    }
  }
  function locate() {
    const btn = document.getElementById("tnLocate");
    if (!navigator.geolocation) { btn.textContent = "Localisation indisponible"; return; }
    btn.textContent = "Localisation…";
    navigator.geolocation.getCurrentPosition(pos => {
      place = { lat: Math.round(pos.coords.latitude * 100) / 100, lon: Math.round(pos.coords.longitude * 100) / 100, name: "" };
      place.name = `Votre position (${fmtNum(Math.abs(place.lat), 2)}° ${place.lat >= 0 ? "N" : "S"}, ${fmtNum(Math.abs(place.lon), 2)}° ${place.lon >= 0 ? "E" : "O"})`;
      store.set("vs-place", JSON.stringify(place));
      tSel = null; render();
    }, () => { btn.textContent = "Position refusée"; }, { timeout: 10000, maximumAge: 3600e3 });
  }
  function open() { box.hidden = false; document.body.classList.add("tonight-open"); tSel = null; render(); }
  function close() { box.hidden = true; document.body.classList.remove("tonight-open"); }
  document.getElementById("btnTonight").onclick = () => box.hidden ? open() : close();
  document.getElementById("tnClose").onclick = close;
  box.addEventListener("click", e => {
    const el = e.target.closest("[data-key]");
    if (el && window.Info) Info.open(el.dataset.key, false); // la fiche s'ouvre par-dessus ; la fermer revient ici
  });
  addEventListener("keydown", e => { if (e.key === "Escape" && !box.hidden) close(); });
  window.Tonight = { open, close, moonInfo, planetEq, altaz, sunAlt, nightWindow, setPlace: (p) => { place = p; } };
})();
