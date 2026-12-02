// Voyage stellaire : le système solaire du jour.
// Planètes (éléments orbitaux approchés du JPL), planètes naines, comètes, ceintures, nuage d'Oort,
// objets interstellaires et sondes en activité.
const AU_KM = 1.495978707e8;
function fmtSignal(au) {
  const h = au * 499.005 / 3600;
  return h < 1 ? fmtNum(h * 60, 1) + " min" : h < 48 ? fmtNum(h, 1) + " h" : fmtNum(h / 24, 1) + " jours";
}
const Solar = (window.Solar = { ready: false });
const probeGroup = new THREE.Group();
scene.add(probeGroup);
const PROBES = [];

(function () {
  const DEG = Math.PI / 180, EPS = 23.4393 * DEG;
  const J2000 = Date.UTC(2000, 0, 1, 12);
  const DAY = 864e5;
  const AU_LY_ = 1 / 63241.077;

  // ---------- Mécanique orbitale ----------
  function kepler(M, e) {
    M = ((M % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
    let E = e < 0.8 ? M : Math.PI * Math.sign(M || 1);
    for (let k = 0; k < 60; k++) {
      const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
      E -= d; if (Math.abs(d) < 1e-10) break;
    }
    return E;
  }
  // position héliocentrique écliptique (ua) à partir de a, e, i, Ω, ω (degrés) et de l'anomalie excentrique E
  function orbitPoint(o, E) {
    const xp = o.a * (Math.cos(E) - o.e), yp = o.a * Math.sqrt(1 - o.e * o.e) * Math.sin(E);
    const cO = Math.cos(o.O * DEG), sO = Math.sin(o.O * DEG), cw = Math.cos(o.w * DEG), sw = Math.sin(o.w * DEG), ci = Math.cos(o.i * DEG), si = Math.sin(o.i * DEG);
    return [
      (cO * cw - sO * sw * ci) * xp + (-cO * sw - sO * cw * ci) * yp,
      (sO * cw + cO * sw * ci) * xp + (-sO * sw + cO * cw * ci) * yp,
      (sw * si) * xp + (cw * si) * yp,
    ];
  }
  function meanAnomaly(o, ms) {
    if (o.L0 !== undefined) { // éléments du JPL : longitude moyenne
      const T = (ms - J2000) / (36525 * DAY);
      return ((o.L0 + o.Ldot * T) - o.wbar) * DEG;
    }
    const n = 2 * Math.PI / (365.25 * Math.pow(o.a, 1.5)); // rad par jour
    return n * (ms - o.tp) / DAY;
  }
  function helio(o, ms) { return orbitPoint(o, kepler(meanAnomaly(o, ms), o.e)); }
  // écliptique -> repère de la scène (x vers le point vernal, y vers le pôle nord céleste)
  function ecl2scene(p) {
    const ys = p[1] * Math.cos(EPS) - p[2] * Math.sin(EPS), zs = p[1] * Math.sin(EPS) + p[2] * Math.cos(EPS);
    return new THREE.Vector3(p[0], zs, -ys);
  }
  function eqDir(raDeg, decDeg) {
    const a = raDeg * DEG, d = decDeg * DEG;
    return new THREE.Vector3(Math.cos(d) * Math.cos(a), Math.sin(d), -Math.cos(d) * Math.sin(a));
  }
  // échelle de la carte : logarithmique, de 0,03 ua à 100 000 ua
  const R = (au) => 0.25 + 0.5 * Math.log10(1 + au / 0.05);
  function mapPos(v) { const au = v.length(); return au ? v.clone().multiplyScalar(R(au) / au) : v.clone(); }

  // ---------- Catalogue ----------
  const tp = (y, m, d) => Date.UTC(y, m - 1, d);
  // Planètes : éléments J2000 du JPL (Standish), a en ua, angles en degrés, L en degrés par siècle
  const PLANETS_EL = [
    { n: "Mercure", a: 0.38709927, e: 0.20563593, i: 7.00497902, L0: 252.25032350, Ldot: 149472.67411175, wbar: 77.45779628, O: 48.33076593, c: 0xb8a898, mag: 30.5, temp: 4500 },
    { n: "Vénus", a: 0.72333566, e: 0.00677672, i: 3.39467605, L0: 181.97909950, Ldot: 58517.81538729, wbar: 131.60246718, O: 76.67984255, c: 0xf2ddb0, mag: 29, temp: 5200 },
    { n: "Terre", a: 1.00000261, e: 0.01671123, i: 0, L0: 100.46457166, Ldot: 35999.37244981, wbar: 102.93768193, O: 0, c: 0x5b9bff, mag: 29.5, temp: 12000 },
    { n: "Mars", a: 1.52371034, e: 0.09339410, i: 1.84969142, L0: -4.55343205, Ldot: 19140.30268499, wbar: -23.94362959, O: 49.55953891, c: 0xe07a4a, mag: 30.5, temp: 3000 },
    { n: "Jupiter", a: 5.20288700, e: 0.04838624, i: 1.30439695, L0: 34.39644051, Ldot: 3034.74612775, wbar: 14.72847983, O: 100.47390909, c: 0xe4c08e, mag: 27.5, temp: 4600 },
    { n: "Saturne", a: 9.53667594, e: 0.05386179, i: 2.48599187, L0: 49.95424423, Ldot: 1222.49362201, wbar: 92.59887831, O: 113.66242448, c: 0xe8d39c, mag: 28.5, temp: 4800, ring: true },
    { n: "Uranus", a: 19.18916464, e: 0.04725744, i: 0.77263783, L0: 313.23810451, Ldot: 428.48202785, wbar: 170.95427630, O: 74.01692503, c: 0x9fe3ea, mag: 29.5, temp: 9000 },
    { n: "Neptune", a: 30.06992276, e: 0.00859048, i: 1.77004347, L0: -55.12002969, Ldot: 218.45945325, wbar: 44.96476227, O: 131.78422574, c: 0x5f86ff, mag: 29.5, temp: 11000 },
  ].map(p => ({ ...p, w: p.wbar - p.O, kind: "planète" }));
  // Planètes naines et petits corps (éléments approchés, date du passage au périhélie)
  const SMALL = [
    { n: "Cérès", kind: "planète naine", a: 2.767, e: 0.0785, i: 10.59, O: 80.3, w: 73.6, tp: tp(2022, 12, 7), c: 0xbdb6a8, mag: 33, temp: 5000, note: "La plus grande des astéroïdes, visitée par la sonde Dawn." },
    { n: "Pluton", kind: "planète naine", a: 39.48, e: 0.2488, i: 17.14, O: 110.30, w: 113.83, tp: tp(1989, 9, 5), c: 0xd9c3a5, mag: 31, temp: 5200, note: "Survolée par New Horizons en 2015." },
    { n: "Haumea", kind: "planète naine", a: 43.1, e: 0.195, i: 28.2, O: 122.2, w: 239, tp: tp(2133, 1, 1), c: 0xdddddd, mag: 32, temp: 6000, note: "Allongée comme un ballon de rugby, elle tourne sur elle-même en 4 heures." },
    { n: "Makemake", kind: "planète naine", a: 45.4, e: 0.16, i: 29.0, O: 79.6, w: 294.8, tp: tp(1881, 1, 1), c: 0xd8a07a, mag: 32, temp: 4500 },
    { n: "Éris", kind: "planète naine", a: 67.8, e: 0.44, i: 44.0, O: 35.95, w: 151.6, tp: tp(2257, 1, 1), c: 0xe8e8e8, mag: 31.5, temp: 7000, note: "Presque aussi grande que Pluton ; sa découverte a fait créer la catégorie des planètes naines." },
    { n: "Sedna", kind: "objet transneptunien", a: 506, e: 0.85, i: 11.9, O: 144.4, w: 311.3, tp: tp(2076, 3, 1), c: 0xd06a4a, mag: 33, temp: 3500, note: "Une année de Sedna dure environ 11 000 ans." },
    { n: "Comète de Halley", kind: "comète", a: 17.83, e: 0.967, i: 162.26, O: 58.42, w: 111.33, tp: tp(1986, 2, 9), c: 0xbfe8ff, mag: 32, temp: 9000, note: "Revient tous les 76 ans ; prochain passage en 2061." },
    { n: "Tchourioumov-Guérassimenko", kind: "comète", a: 3.46, e: 0.641, i: 7.04, O: 50.14, w: 12.78, tp: tp(2021, 11, 2), c: 0xbfe8ff, mag: 33, temp: 9000, note: "La comète 67P, sur laquelle s'est posé l'atterrisseur Philae en 2014." },
    { n: "Comète d'Encke", kind: "comète", a: 2.215, e: 0.848, i: 11.78, O: 334.57, w: 186.55, tp: tp(2023, 10, 22), c: 0xbfe8ff, mag: 33, temp: 9000, note: "La période la plus courte connue : 3,3 ans." },
    { n: "Hale-Bopp", kind: "comète", a: 186, e: 0.995, i: 89.4, O: 282.47, w: 130.59, tp: tp(1997, 4, 1), c: 0xbfe8ff, mag: 33, temp: 9000, note: "La grande comète de 1997, visible à l'œil nu pendant 18 mois." },
    { n: "Tempel-Tuttle", kind: "comète", a: 10.3, e: 0.906, i: 162.5, O: 235.27, w: 172.5, tp: tp(1998, 2, 28), c: 0xbfe8ff, mag: 33, temp: 9000, note: "Ses poussières donnent les étoiles filantes des Léonides en novembre." },
  ];
  // Objets interstellaires : direction de sortie et vitesse (positions approximatives)
  const INTERSTELLAR = [
    { n: "ʻOumuamua", kind: "objet interstellaire", ra: 357.8, dec: 24.7, t0: tp(2017, 9, 9), au0: 0.26, rate: 5.55, approx: true, note: "Premier objet venu d'un autre système stellaire, découvert en 2017." },
    { n: "Borissov", kind: "comète interstellaire", ra: 213, dec: -59, t0: tp(2019, 12, 8), au0: 2.0, rate: 6.8, approx: true, note: "Deuxième visiteur interstellaire, découvert en 2019." },
    { n: "3I/ATLAS", kind: "comète interstellaire", ra: 101, dec: 19, t0: tp(2025, 10, 29), au0: 1.36, rate: 12.2, approx: true, note: "Troisième visiteur interstellaire, passé au plus près du Soleil en octobre 2025." },
  ];
  // Sondes en activité. Modes : "deep" (direction + vitesse), "at" (près d'un astre), "L1"/"L2", "orbit" (éléments), "near" (sur l'orbite terrestre, décalée)
  const SONDES = [
    { n: "Voyager 1", grp: "Espace interstellaire", mode: "deep", ra: 258.3, dec: 12.2, t0: tp(2026, 11, 15), au0: 173.1, rate: 3.58, kms: 17.0, year: 1977, note: "Objet humain le plus lointain, dans l'espace interstellaire depuis 2012." },
    { n: "Voyager 2", grp: "Espace interstellaire", mode: "deep", ra: 302, dec: -60.0, t0: tp(2026, 11, 15), au0: 143.9, rate: 3.25, kms: 15.4, year: 1977, note: "Seule sonde à avoir survolé Uranus et Neptune." },
    { n: "New Horizons", grp: "Ceinture de Kuiper", mode: "deep", ra: 292.5, dec: -20.3, t0: tp(2024, 1, 1), au0: 58.0, rate: 2.9, kms: 13.7, year: 2006, approx: true, note: "A survolé Pluton en 2015 puis Arrokoth en 2019." },
    { n: "Parker Solar Probe", grp: "Autour du Soleil", mode: "orbit", a: 0.388, e: 0.8815, i: 3.4, O: 76, w: 0, tp: tp(2024, 12, 24), year: 2018, approx: true, note: "Frôle le Soleil à 6 millions de km et à 192 km/s : l'objet le plus rapide jamais construit." },
    { n: "Solar Orbiter", grp: "Autour du Soleil", mode: "orbit", a: 0.6, e: 0.5, i: 17, O: 60, w: 180, tp: tp(2025, 3, 31), year: 2020, approx: true, note: "Photographie les pôles du Soleil pour la première fois." },
    { n: "SOHO", grp: "Autour du Soleil", mode: "L1", year: 1995, note: "Observe le Soleil sans interruption depuis 1995, au point de Lagrange L1." },
    { n: "Aditya-L1", grp: "Autour du Soleil", mode: "L1", off: 1, year: 2023, note: "Première mission solaire de l'Inde." },
    { n: "James Webb", grp: "Près de la Terre", mode: "L2", year: 2021, note: "Le plus grand télescope spatial, à 1,5 million de km de la Terre." },
    { n: "Euclid", grp: "Près de la Terre", mode: "L2", off: 1, year: 2023, note: "Cartographie la matière noire et l'énergie noire." },
    { n: "LRO", grp: "Lune", mode: "at", body: "Terre", off: 2, year: 2009, note: "Cartographie la Lune en haute résolution." },
    { n: "Chandrayaan-2", grp: "Lune", mode: "at", body: "Terre", off: 3, year: 2019, note: "Orbiteur lunaire indien." },
    { n: "Danuri", grp: "Lune", mode: "at", body: "Terre", off: 4, year: 2022, note: "Première mission lunaire de la Corée du Sud." },
    { n: "Queqiao-2", grp: "Lune", mode: "at", body: "Terre", off: 5, year: 2024, note: "Relais radio pour les missions chinoises sur la face cachée de la Lune." },
    { n: "BepiColombo", grp: "Mercure", mode: "at", body: "Mercure", off: 0, year: 2018, note: "Mission européenne et japonaise ; arrivée en orbite de Mercure prévue fin 2026." },
    { n: "Mars Odyssey", grp: "Mars", mode: "at", body: "Mars", off: 0, year: 2001, note: "La plus ancienne sonde en activité autour d'une autre planète." },
    { n: "Mars Express", grp: "Mars", mode: "at", body: "Mars", off: 1, year: 2003, note: "Première mission européenne vers une autre planète." },
    { n: "Mars Reconnaissance Orbiter", grp: "Mars", mode: "at", body: "Mars", off: 2, year: 2005, note: "Sa caméra HiRISE distingue des objets d'un mètre au sol." },
    { n: "ExoMars TGO", grp: "Mars", mode: "at", body: "Mars", off: 3, year: 2016, note: "Analyse les gaz de l'atmosphère martienne." },
    { n: "Tianwen-1", grp: "Mars", mode: "at", body: "Mars", off: 4, year: 2020, note: "Orbiteur chinois, qui a déposé le rover Zhurong." },
    { n: "Hope", grp: "Mars", mode: "at", body: "Mars", off: 5, year: 2020, note: "Sonde des Émirats arabes unis, étudie le climat martien." },
    { n: "Curiosity", grp: "Mars", mode: "at", body: "Mars", off: 6, year: 2011, note: "Rover qui gravit le mont Sharp depuis 2012." },
    { n: "Perseverance", grp: "Mars", mode: "at", body: "Mars", off: 7, year: 2020, note: "Rover qui prélève des échantillons dans le cratère Jezero." },
    { n: "Juno", grp: "Jupiter", mode: "at", body: "Jupiter", off: 0, year: 2011, note: "En orbite de Jupiter depuis 2016 ; la fin de sa mission était prévue vers fin 2025." },
    { n: "Juice", grp: "En route", mode: "near", r: 1.1, dl: 12, year: 2023, approx: true, note: "Vers les lunes glacées de Jupiter, arrivée en 2031." },
    { n: "Europa Clipper", grp: "En route", mode: "near", r: 1.05, dl: -6, year: 2024, approx: true, note: "Vers Europe, la lune de Jupiter et son océan caché, arrivée en 2030." },
    { n: "Psyche", grp: "En route", mode: "near", r: 1.7, dl: -60, year: 2023, approx: true, note: "Vers l'astéroïde métallique Psyché, arrivée en 2029." },
    { n: "Lucy", grp: "En route", mode: "near", r: 3.0, dl: 95, year: 2021, approx: true, note: "Visite les astéroïdes troyens de Jupiter jusqu'en 2033." },
    { n: "Hera", grp: "En route", mode: "near", r: 1.25, dl: 40, year: 2024, approx: true, note: "Étudie l'astéroïde Dimorphos, dévié par la sonde DART en 2022." },
    { n: "OSIRIS-APEX", grp: "En route", mode: "near", r: 0.9, dl: -120, year: 2016, approx: true, note: "Vers l'astéroïde Apophis, qui frôlera la Terre en 2029." },
    { n: "Hayabusa2", grp: "En route", mode: "near", r: 1.1, dl: 150, year: 2014, approx: true, note: "Après Ryugu, en route vers le petit astéroïde 1998 KY26 (2031)." },
    { n: "Tianwen-2", grp: "En route", mode: "near", r: 1.0, dl: 4, year: 2025, approx: true, note: "Vers Kamoʻoalewa, quasi-satellite de la Terre, pour en rapporter des échantillons." },
  ];

  // ---------- Positions du jour ----------
  const bodies = {}; // nom -> position héliocentrique (Vector3 scène, ua)
  function computePositions(ms) {
    PLANETS_EL.concat(SMALL).forEach(o => { o.pos = ecl2scene(helio(o, ms)); bodies[o.n] = o.pos; });
    INTERSTELLAR.forEach(o => { o.pos = eqDir(o.ra, o.dec).multiplyScalar(o.au0 + o.rate * (ms - o.t0) / (365.25 * DAY)); });
    const earth = bodies["Terre"];
    SONDES.forEach((s, k) => {
      let p;
      const jitter = (n) => new THREE.Vector3(Math.cos(n * 2.4), Math.sin(n * 1.3) * 0.5, Math.sin(n * 2.4));
      if (s.mode === "deep") p = eqDir(s.ra, s.dec).multiplyScalar(s.au0 + s.rate * (ms - s.t0) / (365.25 * DAY));
      else if (s.mode === "orbit") p = ecl2scene(helio(s, ms));
      else if (s.mode === "L1") p = earth.clone().multiplyScalar(0.99).add(jitter(k).multiplyScalar(0.0005));
      else if (s.mode === "L2") p = earth.clone().multiplyScalar(1.01).add(jitter(k).multiplyScalar(0.0005));
      else if (s.mode === "at") p = bodies[s.body].clone().add(jitter(s.off + 1).multiplyScalar(0.0001 * bodies[s.body].length()));
      else { // sur une orbite proche, décalée en longitude par rapport à la Terre
        const lon = Math.atan2(-earth.z, earth.x) + s.dl * DEG;
        p = new THREE.Vector3(Math.cos(lon) * s.r, 0, -Math.sin(lon) * s.r);
      }
      s.pos = p;
      s.au = p.length();
      s.fromEarth = p.distanceTo(earth);
    });
  }

  // ---------- Affichage sur la carte ----------
  const group = probeGroup;
  const labelsList = [];
  const orbitMat = (c, op) => new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: op });
  function drawOrbit(o, color, op) {
    const pts = [], N = o.e > 0.9 ? 600 : 220;
    for (let k = 0; k <= N; k++) {
      // échantillonnage plus serré près du périhélie pour les orbites très allongées
      const E = o.e > 0.9 ? Math.PI * (2 * Math.pow(k / N, 1) - 1) * 1 : (k / N) * 2 * Math.PI;
      pts.push(mapPos(ecl2scene(orbitPoint(o, E))));
    }
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), orbitMat(color, op));
    group.add(line);
    return line;
  }
  function glowSprite(color, size) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    sp.scale.setScalar(size); group.add(sp); return sp;
  }
  function addLabel(text, cls) {
    const el = document.createElement("div"); el.className = "lbl " + cls; el.textContent = text; el.style.display = "none";
    labelsEl.appendChild(el); return el;
  }
  function particles(n, gen, color, size, op) {
    const pos = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) { const v = mapPos(gen(k)); pos.set([v.x, v.y, v.z], k * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ color, size, sizeAttenuation: false, transparent: true, opacity: op, depthWrite: false }));
    group.add(pts); return pts;
  }
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const now = Date.now();
  function build() {
    computePositions(now);
    // Soleil (petite boule lumineuse au centre en vue rapprochée)
    PLANETS_EL.forEach(o => {
      drawOrbit(o, o.n === "Terre" ? 0x7ee0b0 : 0x6f7fb8, o.n === "Terre" ? 0.6 : 0.35);
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: o.c }));
      m.scale.setScalar({ Jupiter: 0.07, Saturne: 0.06, Uranus: 0.045, Neptune: 0.045 }[o.n] || 0.032);
      if (o.ring) { const r = new THREE.Mesh(new THREE.RingGeometry(1.5, 2.4, 40), new THREE.MeshBasicMaterial({ color: 0xd9c49a, side: THREE.DoubleSide, transparent: true, opacity: 0.6 })); r.rotation.x = 1.2; m.add(r); }
      group.add(m); o.mesh = m;
      o.label = addLabel(o.n, "plbl");
      labelsList.push(o);
    });
    // la Lune, à côté de la Terre
    const moon = { n: "Lune", label: addLabel("Lune", "plbl"), mesh: glowSprite(0xdddddd, 0.035) };
    moon.posFn = () => bodies["Terre"].clone().add(new THREE.Vector3(0.0026, 0, 0));
    labelsList.push(moon);
    SMALL.forEach(o => {
      drawOrbit(o, o.kind === "comète" ? 0x7fc8e8 : 0xa08a7a, o.kind === "comète" ? 0.3 : 0.25);
      o.mesh = glowSprite(o.c, o.kind === "comète" ? 0.07 : 0.06);
      o.label = addLabel(o.n, "plbl small");
      labelsList.push(o);
    });
    INTERSTELLAR.forEach(o => {
      o.mesh = glowSprite(0xffb0e0, 0.07);
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([mapPos(eqDir(o.ra, o.dec).multiplyScalar(0.5)), mapPos(o.pos)]),
        new THREE.LineDashedMaterial({ color: 0xffb0e0, dashSize: 0.04, gapSize: 0.04, transparent: true, opacity: 0.5 }));
      l.computeLineDistances(); group.add(l);
      o.label = addLabel(o.n, "plbl small isl");
      labelsList.push(o);
    });
    // ceinture d'astéroïdes, ceinture de Kuiper, nuage d'Oort
    const randOrbit = (a0, a1, emax, imax) => () => ({ a: a0 + rnd() * (a1 - a0), e: rnd() * emax, i: rnd() * imax, O: rnd() * 360, w: rnd() * 360 });
    const belt = randOrbit(2.1, 3.3, 0.15, 15), kuiper = randOrbit(39, 48, 0.2, 20);
    particles(1400, () => ecl2scene(orbitPoint(belt(), rnd() * 6.283)), 0xa89c8c, 1.4, 0.55);
    particles(1400, () => ecl2scene(orbitPoint(kuiper(), rnd() * 6.283)), 0x8aa0c8, 1.4, 0.45);
    particles(2000, () => {
      const u = rnd() * 2 - 1, th = rnd() * 6.283, r = 2000 * Math.pow(50, rnd()), s = Math.sqrt(1 - u * u);
      return new THREE.Vector3(r * s * Math.cos(th), r * u, r * s * Math.sin(th));
    }, 0x7f9fd8, 1.2, 0.25);
    // héliopause : la frontière du vent solaire, franchie par les Voyager vers 120 ua
    const hp = [];
    for (let k = 0; k <= 128; k++) { const t = k / 128 * 6.283; hp.push(mapPos(ecl2scene([Math.cos(t) * 120, Math.sin(t) * 120, 0]))); }
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(hp), new THREE.LineDashedMaterial({ color: 0x9ff0c8, transparent: true, opacity: 0.25 })));
    const zoneLbl = [
      { n: "Ceinture d'astéroïdes", p: ecl2scene([2.7, 0.6, 0]) },
      { n: "Ceinture de Kuiper", p: ecl2scene([-44, 8, 0]) },
      { n: "Héliopause", p: ecl2scene([0, -120, 0]) },
      { n: "Nuage d'Oort", p: ecl2scene([9000, 9000, 6000]) },
    ];
    zoneLbl.forEach(z => { z.label = addLabel(z.n, "plbl zone"); z.posFn = () => z.p; labelsList.push(z); });
    // sondes
    SONDES.forEach(s => {
      s.mesh = glowSprite(0x9ff0c8, s.mode === "deep" ? 0.12 : 0.05);
      s.label = addLabel(s.n, "probelbl");
      if (s.mode === "deep") {
        s.line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), mapPos(s.pos)]),
          new THREE.LineDashedMaterial({ color: 0x9ff0c8, dashSize: 0.06, gapSize: 0.05, transparent: true, opacity: 0.5 }));
        s.line.computeLineDistances(); group.add(s.line);
      }
      PROBES.push(s);
    });
    renderList();
  }

  function renderList() {
    const groups = {};
    SONDES.forEach(s => { (groups[s.grp] = groups[s.grp] || []).push(s); });
    let html = "";
    for (const g in groups) {
      html += `<div class="pgroup">${g}</div>`;
      html += groups[g].map(s => `<div class="prow"><span class="pn">${s.n}<small>${s.note}</small></span>
        <span class="pd">${s.approx ? "≈ " : ""}${fmtDist(s.fromEarth)}<br><small>signal ${fmtSignal(s.fromEarth)}</small></span></div>`).join("");
    }
    html += `<div class="pgroup">Planètes naines, comètes et visiteurs</div>`;
    html += SMALL.concat(INTERSTELLAR).map(o => `<div class="prow"><span class="pn body">${o.n}<small>${o.kind}${o.note ? " · " + o.note : ""}</small></span>
      <span class="pd">${o.approx ? "≈ " : ""}${fmtNum(o.pos.length(), 1)} ua<br><small>du Soleil</small></span></div>`).join("");
    document.getElementById("probeList").innerHTML = html;
    document.getElementById("pbCount").textContent = `${SONDES.length} sondes`;
  }
  function fmtDist(au) {
    const km = au * AU_KM;
    if (km < 2e6) return fmtNum(km / 1000, 0) + " 000 km".replace(/^ /, "");
    if (au < 0.1) return fmtNum(km / 1e6, 1) + " M km";
    return fmtNum(au, au < 10 ? 2 : 1) + " ua";
  }

  // mise à jour de la carte (appelée à chaque image par la boucle principale)
  const tmp = new THREE.Vector3();
  window.updateProbes = function () {
    const sun = STARS[0];
    group.position.copy(sun.pos);
    const dist = camera.position.distanceTo(sun.pos);
    const near = dist < 14 && !(window.Sky && Sky.cockpit);
    group.visible = near;
    const box = document.getElementById("probeBox");
    if (box.hidden !== !near) box.hidden = !near;
    labelsList.forEach(o => {
      const p = o.posFn ? o.posFn() : o.pos;
      const mp = mapPos(p);
      if (o.mesh) o.mesh.position.copy(mp);
      if (!near) { o.label.style.display = "none"; return; }
      tmp.copy(mp).add(group.position).project(camera);
      // les étiquettes des petits corps n'apparaissent qu'en vue rapprochée
      const small = o.label.classList.contains("small") || o.label.classList.contains("zone");
      if (tmp.z > 1 || (small && dist > 7)) { o.label.style.display = "none"; return; }
      o.label.style.display = "block";
      o.label.style.left = ((tmp.x + 1) / 2 * innerWidth) + "px";
      o.label.style.top = ((1 - tmp.y) / 2 * innerHeight) + "px";
    });
    PROBES.forEach(s => {
      const mp = mapPos(s.pos);
      s.mesh.position.copy(mp);
      // seules les sondes lointaines ont une étiquette permanente, les autres en vue très rapprochée
      if (!near || (s.mode !== "deep" && dist > 3.2)) { s.label.style.display = "none"; return; }
      tmp.copy(mp).add(group.position).project(camera);
      if (tmp.z > 1) { s.label.style.display = "none"; return; }
      s.label.style.display = "block";
      s.label.textContent = s.mode === "deep" ? `${s.n} · ${fmtNum(s.au, 1)} ua` : s.n;
      s.label.style.left = ((tmp.x + 1) / 2 * innerWidth) + "px";
      s.label.style.top = ((1 - tmp.y) / 2 * innerHeight) + "px";
    });
  };
  document.getElementById("btnProbes").onclick = () => { stopTrip(); viewSystem(0, 6.5); };
  document.getElementById("pbToggle").onclick = (e) => {
    const box = document.getElementById("probeBox"); box.classList.toggle("min");
    e.currentTarget.setAttribute("aria-expanded", !box.classList.contains("min"));
  };
  if (innerWidth <= 640) document.getElementById("probeBox").classList.add("min");

  // ---------- Pour la vue cockpit : positions en années-lumière ----------
  Solar.hideLabels = () => { labelsList.forEach(o => { o.label.style.display = "none"; }); PROBES.forEach(o => { o.label.style.display = "none"; }); };
  Solar.earthLy = () => bodies["Terre"].clone().multiplyScalar(AU_LY_);
  Solar.cockpitBodies = () => {
    const out = [];
    PLANETS_EL.forEach(o => out.push({ name: o.n, real: o.pos.clone().multiplyScalar(AU_LY_), mag: o.mag, temp: o.temp, kind: "planète" }));
    SMALL.forEach(o => out.push({ name: o.n, real: o.pos.clone().multiplyScalar(AU_LY_), mag: o.mag, temp: o.temp, kind: o.kind, note: o.note }));
    INTERSTELLAR.forEach(o => out.push({ name: o.n, real: o.pos.clone().multiplyScalar(AU_LY_), mag: 34, temp: 8000, kind: o.kind, note: o.note }));
    SONDES.forEach(s => out.push({ name: s.n, real: s.pos.clone().multiplyScalar(AU_LY_), mag: 35, temp: 9000, kind: "sonde", note: s.note, probe: true }));
    return out;
  };
  build();
  Solar.ready = true;
})();
