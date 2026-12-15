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
  // échelle de la carte : quasi linéaire près du Soleil (les orbites gardent leur forme), logarithmique au-delà (jusqu'à 100 000 ua)
  const R = (au) => 0.5 * Math.log10(1 + au / 0.05);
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
  // Positions et vitesses officielles du JPL (Horizons) au 2 décembre 2026, 0 h TDB : vecteurs héliocentriques,
  // écliptique J2000, en ua et ua/jour. Les positions des jours suivants en sont déduites (mouvement képlérien
  // autour du Soleil, ou ligne droite pour les trajectoires qui quittent le système solaire).
  const HZ_EPOCH = Date.UTC(2026, 11, 2);
  const HZ_EPOCH2 = Date.UTC(2026, 11, 13); // sondes : vecteurs rafraîchis le 13 décembre 2026 (data/horizons-2026-12-13.json)
  const HZ = {
    "Voyager 1": { id: "-31", t: HZ_EPOCH2, r: [-32.2502766,-137.398466,99.4097428], v: [-0.00119499301,-0.00786125459,0.00567801476] },
    "Voyager 2": { id: "-32", t: HZ_EPOCH2, r: [40.0674922,-105.858141,-90.1804168], v: [0.0024277174,-0.00539437906,-0.00653535714] },
    "New Horizons": { id: "-98", t: HZ_EPOCH2, r: [21.0709049,-62.802266,2.31123619], v: [0.00306424942,-0.00720917094,0.000283696358] },
    "Parker Solar Probe": { id: "-96", t: HZ_EPOCH2, r: [0.204095196,-0.364735111,-0.0168107411], v: [0.0215074736,-0.0137268456,-0.00142925535] },
    "Solar Orbiter": { id: "-144", t: HZ_EPOCH2, r: [-0.362046875,0.715860707,0.0773576219], v: [-0.00983320116,-0.0114309026,-0.00337077461] },
    "SOHO": { id: "-21", t: HZ_EPOCH2, r: [0.162701882,0.96242306,0.000299995543], v: [-0.0169954325,0.00273847391,-2.33215049e-05] },
    "James Webb": { id: "-170", t: HZ_EPOCH2, r: [0.162543324,0.982311594,-0.00245740494], v: [-0.0172689799,0.00274587565,-4.57459695e-07] },
    "Euclid": { id: "-680", t: HZ_EPOCH2, r: [0.159361846,0.982205744,0.0022650903], v: [-0.0173063853,0.0027436905,4.60832916e-05] },
    "Juice": { id: "-28", t: HZ_EPOCH2, r: [-0.321879322,0.890531092,-6.70250387e-05], v: [-0.0209765289,-0.001872913,1.89930967e-07] },
    "Europa Clipper": { id: "-159", t: HZ_EPOCH2, r: [0.134826332,1.0260937,0.0103211577], v: [-0.0200468065,0.00879072432,0.00112379304] },
    "Psyche": { id: "-255", t: HZ_EPOCH2, r: [-1.09065446,1.64755705,-0.0526199428], v: [-0.0122941997,-0.00316702862,0.000360135002] },
    "Lucy": { id: "-49", t: HZ_EPOCH2, r: [-3.63615749,-3.82410441,-0.23273627], v: [0.00127959604,-0.00470824714,0.000153210502] },
    "Hera": { id: "-91", t: HZ_EPOCH2, r: [1.04063938,0.0918485259,-0.0577557145], v: [-0.0042479778,0.0191607128,0.000576726477] },
    "OSIRIS-APEX": { id: "-64", t: HZ_EPOCH2, r: [0.52088531,0.676504489,5.39449676e-05], v: [-0.0174482321,0.0105209892,6.23260887e-07] },
    "Hayabusa2": { id: "-37", t: HZ_EPOCH2, r: [0.761032483,0.707049327,-0.0435931575], v: [-0.0115635824,0.0105438328,0.00103026474] },
    "BepiColombo": { id: "-121", t: HZ_EPOCH2, r: [-0.314945675,-0.32006684,0.00270818929], v: [0.0143548316,-0.0181291449,-0.00320028294] },
    "3I/ATLAS": { id: "C/2025 N1", r: [-2.75814724,13.6328954,-0.768724732], v: [-0.00296027214,0.0339207805,-0.00210815466] },
    "Borissov": { id: "C/2019 Q4", r: [0.626633232,-42.9643544,-25.1821044], v: [0.00108847682,-0.0166082983,-0.0090820135] },
    "ʻOumuamua": { id: "A/2017 U1", r: [50.6817269,8.04896952,21.4699701], v: [0.0141478169,0.00210418469,0.00619119809] },
    "Comète de Halley": { id: "1P", r: [-19.3215972,27.4754386,-9.84569594], v: [0.000556293109,0.000107340512,0.000135834135] },
    "Tchourioumov-Guérassimenko": { id: "67P", r: [0.286447168,-4.23291532,-0.242031159], v: [0.00539872221,0.00495692121,5.41164225e-05] },
    "Comète d'Encke": { id: "2P", r: [1.22183471,0.688775677,0.231676913], v: [-0.0167092188,0.00149760073,-0.0011988052] },
    "Hale-Bopp": { id: "C/1995 O1", r: [4.46739593,-22.410595,-45.9859915], v: [0.00035531834,-0.00175748607,-0.00258427868] },
    "Tempel-Tuttle": { id: "55P", r: [-8.79601432,-7.9686001,0.857258482], v: [0.00183151381,0.0042017912,0.000277576266] },
    "Cérès": { id: "2000001", r: [-0.372271224,2.59726927,0.15079709], v: [-0.0104652222,-0.00229366778,0.00185509499] },
    "Haumea": { id: "136108", r: [-36.5548157,-24.1922218,23.5020563], v: [0.00141257828,-0.00173630859,-0.000153494872] },
    "Makemake": { id: "136472", r: [-45.9168627,-9.76751396,24.0310251], v: [0.000220140973,-0.00213792057,-0.000339861871] },
    "Sedna": { id: "90377", r: [38.5640653,71.2686441,-16.9834269], v: [-0.00249264799,0.000585790973,0.000204786957] },
    "Éris": { id: "136199", r: [85.0524393,39.7494926,-17.185332], v: [-0.000486664177,0.000850056203,0.000939395659] },
    "Pluton": { id: "999", r: [20.1301485,-29.3039178,-2.68644645], v: [0.00266748811,0.00106098926,-0.000897821651] },
    "Apophis": { id: "99942", r: [0.732218388,-0.165139517,0.0261276033], v: [0.00575466504,0.0208106224,-0.000974738772] },
    "Arrokoth": { id: "486958", r: [19.0997129,-38.5555682,1.24842004], v: [0.00234388341,0.00123735203,-8.53916258e-05] },
    "Vesta": { id: "4", r: [2.11550885,1.31034215,-0.296497785], v: [-0.00489738832,0.00931360606,0.000319899231] },
    "Bennu": { id: "101955", r: [0.0977029347,-1.31039316,-0.138763389], v: [0.0133785953,0.00245961906,0.000211300608] },
    "Ryugu": { id: "162173", r: [0.566892535,-1.28986253,0.0976834187], v: [0.0116485803,0.00583036217,0.000941424444] },
    // ajoutés le 13 décembre 2026 (même date de référence, 2 décembre 2026)
    "Pallas": { id: "2", r: [2.295376097,1.022456932,-0.907214966], v: [-0.00738218045,0.00665968914,-0.0039776311] },
    "Hygie": { id: "10", r: [-2.586508701,1.722762395,-0.142352816], v: [-0.00452802322,-0.00869549096,-0.00042632612] },
    "Psyché": { id: "16", r: [-2.639380247,1.682468743,-0.007311842], v: [-0.00592248683,-0.00725357323,0.000500973765] },
    "Hilda": { id: "153", r: [1.376182106,4.270513909,-0.251577926], v: [-0.00705436703,0.0025401198,-0.000955362629] },
    "Hektor": { id: "624", r: [-4.63751604,-2.032843268,-1.085921779], v: [0.00321542503,-0.00668556475,-0.00178158703] },
    "Eurybate": { id: "3548", r: [-4.367706306,-3.498949699,0.067088314], v: [0.0040243563,-0.00564799145,-0.000971142123] },
    "Kamoʻoalewa": { id: "469219", r: [0.21524924,0.927680204,0.025767761], v: [-0.0169946744,0.00554787317,0.00243572008] },
    "Chiron": { id: "2060", r: [15.991573044,8.709697032,0.027855468], v: [-0.00210686287,0.00250496742,-0.000391068672] },
    "Quaoar": { id: "50000", r: [8.665470199,-41.285217003,5.914580709], v: [0.0025783169,0.000624883375,-3.07585321e-05] },
    "Orcus": { id: "90482", r: [-43.987640738,9.56486515,-16.589495403], v: [-0.000352697662,-0.00216562154,-0.000109936894] },
    "Varuna": { id: "20000", r: [-28.515198734,33.043325724,7.444806398], v: [-0.00187629443,-0.0016100309,0.000636648406] },
    "Salacia": { id: "120347", r: [40.520377898,8.922882171,18.396774806], v: [-0.000360139617,0.00242186028,3.37979362e-05] },
    "Gonggong": { id: "225088", r: [81.911659884,-37.025821625,-1.091204], v: [0.00101114502,0.000814461395,0.000686694717] },
    "Leleākūhonua": { id: "541132", r: [71.838083662,17.925392158,14.626180688], v: [-0.00162804149,0.00222713308,-5.00298971e-05] },
  };
  const GM = 2.9591220828559115e-4; // ua³/jour², Soleil
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const norm = (a) => Math.sqrt(dot(a, a));
  // éléments orbitaux osculateurs à partir d'un vecteur d'état
  function stateToElements(r, v) {
    const rn = norm(r), h = cross(r, v), hn = norm(h);
    const ev = cross(v, h).map((x, k) => x / GM - r[k] / rn), e = norm(ev);
    const energy = dot(v, v) / 2 - GM / rn;
    if (e >= 0.999 || energy >= 0) return { e, hyper: true };
    const a = -GM / (2 * energy), i = Math.acos(h[2] / hn);
    const nv = [-h[1], h[0], 0], nn = norm(nv);
    let O = 0, w;
    if (nn > 1e-12) {
      O = Math.atan2(nv[1], nv[0]);
      w = Math.acos(Math.max(-1, Math.min(1, dot(nv, ev) / (nn * e))));
      if (ev[2] < 0) w = 2 * Math.PI - w;
    } else w = Math.atan2(ev[1], ev[0]);
    let nu = Math.acos(Math.max(-1, Math.min(1, dot(ev, r) / (e * rn))));
    if (dot(r, v) < 0) nu = 2 * Math.PI - nu;
    const E = 2 * Math.atan(Math.sqrt((1 - e) / (1 + e)) * Math.tan(nu / 2));
    return { a, e, i: i / DEG, O: O / DEG, w: w / DEG, M0: E - e * Math.sin(E), nday: Math.sqrt(GM / (a * a * a)), period: 2 * Math.PI / Math.sqrt(GM / (a * a * a)) / 365.25 };
  }
  // attache les données du JPL à un objet du catalogue
  function attachHZ(o, key) {
    const s = HZ[key || o.n];
    if (!s) return;
    o.hz = s; o.hzId = s.id;
    o.speed = norm(s.v) * AU_KM / 86400; // km/s à la date du vecteur JPL
    const el = stateToElements(s.r, s.v);
    if (!el.hyper) Object.assign(o, el); else o.hyper = true;
  }
  function hzPos(o, ms) {
    const dt = (ms - (o.hz.t || HZ_EPOCH)) / DAY;
    if (o.hyper) return o.hz.r.map((x, k) => x + o.hz.v[k] * dt);
    return orbitPoint(o, kepler(o.M0 + o.nday * dt, o.e));
  }

  // Planètes naines, astéroïdes et comètes (positions JPL)
  const SMALL = [
    { n: "Cérès", kind: "planète naine", c: 0xbdb6a8, mag: 33, temp: 5000, wiki: "Cérès (planète naine)", en: "Ceres", note: "Le plus gros objet de la ceinture d'astéroïdes, visité par la sonde Dawn (2015-2018)." },
    { n: "Vesta", kind: "astéroïde", c: 0xc8c0b0, mag: 33.5, temp: 5200, wiki: "(4) Vesta", en: "Vesta asteroid", note: "Deuxième plus gros astéroïde, cartographié par Dawn en 2011-2012." },
    { n: "Apophis", kind: "astéroïde géocroiseur", c: 0xd0b090, mag: 36, temp: 5200, wiki: "(99942) Apophis", en: "Apophis", note: "Frôlera la Terre le 13 avril 2029 à environ 32 000 km, plus près que les satellites géostationnaires." },
    { n: "Bennu", kind: "astéroïde géocroiseur", c: 0x9a9088, mag: 36, temp: 5000, wiki: "(101955) Bennu", en: "Bennu", note: "OSIRIS-REx en a rapporté 121 g d'échantillons sur Terre en 2023." },
    { n: "Ryugu", kind: "astéroïde géocroiseur", c: 0x8a8078, mag: 36, temp: 5000, wiki: "(162173) Ryugu", en: "Ryugu", note: "Hayabusa2 en a rapporté 5,4 g d'échantillons sur Terre en 2020." },
    { n: "Didymos", kind: "astéroïde binaire", hzKey: "Hera", c: 0xb0a898, mag: 36, temp: 5000, wiki: "(65803) Didymos", en: "Didymos", note: "Sa lune Dimorphos a été déviée par l'impact de la sonde DART en 2022 ; la sonde Hera l'étudie depuis novembre 2026." },
    { n: "Pluton", kind: "planète naine", c: 0xd9c3a5, mag: 31, temp: 5200, wiki: "Pluton (planète naine)", en: "Pluto", note: "Survolée par New Horizons en juillet 2015." },
    { n: "Arrokoth", kind: "objet de la ceinture de Kuiper", c: 0xc07050, mag: 36, temp: 4000, wiki: "(486958) Arrokoth", en: "Arrokoth", note: "L'objet le plus lointain jamais survolé, par New Horizons le 1er janvier 2019." },
    { n: "Haumea", kind: "planète naine", c: 0xdddddd, mag: 32, temp: 6000, wiki: "Hauméa (planète naine)", en: "Haumea", note: "Allongée comme un ballon de rugby, elle tourne sur elle-même en 4 heures." },
    { n: "Makemake", kind: "planète naine", c: 0xd8a07a, mag: 32, temp: 4500, wiki: "Makémaké (planète naine)", en: "Makemake" },
    { n: "Éris", kind: "planète naine", c: 0xe8e8e8, mag: 31.5, temp: 7000, wiki: "Éris (planète naine)", en: "Eris dwarf planet", note: "Presque aussi grande que Pluton ; sa découverte a fait créer la catégorie des planètes naines." },
    { n: "Sedna", kind: "objet transneptunien", c: 0xd06a4a, mag: 33, temp: 3500, wiki: "(90377) Sedna", en: "Sedna", note: "Une année de Sedna dure environ 11 000 ans." },
    { n: "Pallas", kind: "astéroïde", c: 0xb8b0a4, mag: 34, temp: 5200, wiki: "(2) Pallas", en: "Pallas asteroid", note: "Troisième plus gros astéroïde (512 km), sur une orbite très inclinée sur celle des planètes." },
    { n: "Hygie", kind: "astéroïde", c: 0x8f8a84, mag: 34.5, temp: 5000, wiki: "(10) Hygie", en: "Hygiea asteroid", note: "Quatrième plus gros objet de la ceinture (430 km), presque sphérique : candidate au titre de planète naine." },
    { n: "Psyché", kind: "astéroïde métallique", c: 0xc9c3b8, mag: 35, temp: 5500, wiki: "(16) Psyché", en: "16 Psyche", note: "Riche en métal, peut-être le cœur mis à nu d'une jeune planète. La sonde Psyche doit l'atteindre en 2029." },
    { n: "Hilda", kind: "astéroïde de Hilda", c: 0xa89880, mag: 35, temp: 4800, wiki: "(153) Hilda", en: "153 Hilda", note: "Chef de file des astéroïdes de Hilda, qui font trois tours du Soleil pendant que Jupiter en fait deux." },
    { n: "Hektor", kind: "astéroïde troyen de Jupiter", c: 0x9a7a6a, mag: 35, temp: 4200, wiki: "(624) Hektor", en: "624 Hektor", note: "Le plus gros des troyens (environ 225 km), en forme de cacahuète, avec une petite lune. Les troyens précèdent ou suivent Jupiter sur son orbite, à 60° d'elle." },
    { n: "Eurybate", kind: "astéroïde troyen de Jupiter", c: 0x8a8a8a, mag: 35.5, temp: 4500, wiki: "(3548) Eurybate", en: "3548 Eurybates", note: "Troyen de Jupiter que la sonde Lucy doit survoler en août 2027 ; il a une petite lune, Queta." },
    { n: "Kamoʻoalewa", kind: "quasi-satellite de la Terre", c: 0xc08a70, mag: 36.5, temp: 4500, wiki: "(469219) Kamoʻoalewa", en: "Kamooalewa", note: "Petit astéroïde (40 à 100 m) qui accompagne la Terre autour du Soleil ; peut-être un éclat arraché à la Lune. Cible de la sonde chinoise Tianwen-2." },
    { n: "Chiron", kind: "centaure", c: 0xb0b8c0, mag: 34.5, temp: 6000, wiki: "(2060) Chiron", en: "2060 Chiron", note: "Premier centaure découvert (1977) : un astre glacé entre Saturne et Uranus, qui montre parfois une chevelure de comète." },
    { n: "Quaoar", kind: "objet de la ceinture de Kuiper", c: 0xb07860, mag: 33.5, temp: 4000, wiki: "(50000) Quaoar", en: "Quaoar", note: "Environ 1 100 km. Il possède des anneaux très loin de lui, là où la théorie n'en prévoyait pas." },
    { n: "Orcus", kind: "objet de la ceinture de Kuiper", c: 0xa8a8b0, mag: 33.5, temp: 6000, wiki: "(90482) Orcus", en: "Orcus", note: "L'« anti-Pluton » : même année que Pluton, mais toujours à l'opposé sur son orbite. Sa lune s'appelle Vanth." },
    { n: "Varuna", kind: "objet de la ceinture de Kuiper", c: 0xb08060, mag: 34, temp: 4200, wiki: "(20000) Varuna", en: "Varuna", note: "Environ 670 km, allongé, il tourne sur lui-même en un peu plus de 6 heures." },
    { n: "Salacia", kind: "objet de la ceinture de Kuiper", c: 0x8c8c9c, mag: 34, temp: 5000, wiki: "(120347) Salacia", en: "Salacia", note: "Environ 850 km, accompagné d'une lune, Actée." },
    { n: "Gonggong", kind: "objet du disque des objets épars", c: 0xc05a40, mag: 33.5, temp: 3500, wiki: "(225088) Gonggong", en: "Gonggong", note: "Environ 1 230 km, l'un des plus gros objets au-delà de Neptune, très rouge, avec une lune (Xiangliu)." },
    { n: "Leleākūhonua", kind: "objet détaché", c: 0xd07a60, mag: 35, temp: 3800, wiki: "(541132) Leleākūhonua", en: "Leleakuhonua", note: "Orbite immense : il ne s'approche jamais à moins de 65 ua du Soleil et s'en éloigne à plus de 2 000 ua. Il fait partie des indices d'une possible planète lointaine encore inconnue." },
    { n: "Comète de Halley", kind: "comète", c: 0xbfe8ff, mag: 32, temp: 9000, wiki: "Comète de Halley", en: "Halley's Comet", note: "Revient tous les 76 ans ; passée au plus loin du Soleil fin 2023, retour en 2061." },
    { n: "Tchourioumov-Guérassimenko", kind: "comète", c: 0xbfe8ff, mag: 33, temp: 9000, wiki: "67P/Tchourioumov-Guérassimenko", en: "67P", note: "La comète 67P, explorée par Rosetta, sur laquelle s'est posé l'atterrisseur Philae en 2014." },
    { n: "Comète d'Encke", kind: "comète", c: 0xbfe8ff, mag: 33, temp: 9000, wiki: "2P/Encke", en: "Comet Encke", note: "La période la plus courte connue pour une grande comète : 3,3 ans. Prochain passage au plus près du Soleil le 10 février 2027." },
    { n: "Hale-Bopp", kind: "comète", c: 0xbfe8ff, mag: 33, temp: 9000, wiki: "C/1995 O1 (Hale-Bopp)", en: "Hale-Bopp", note: "La grande comète de 1997, visible à l'œil nu pendant 18 mois." },
    { n: "Tempel-Tuttle", kind: "comète", c: 0xbfe8ff, mag: 33, temp: 9000, wiki: "55P/Tempel-Tuttle", en: "Tempel-Tuttle", note: "Ses poussières donnent les étoiles filantes des Léonides en novembre." },
  ];
  SMALL.forEach(o => attachHZ(o, o.hzKey));
  // Principales lunes des planètes : éléments osculateurs du JPL (Horizons) au 13 décembre 2026, 0 h TDB, autour de leur
  // planète, écliptique J2000. a en km, angles en degrés, nm = mouvement moyen en degrés par seconde. Propagation képlérienne
  // (sans la précession des orbites : position fiable à quelques degrés près sur quelques mois, approchée au-delà).
  const MOON_EPOCH = Date.UTC(2026, 11, 13);
  const MOONS = [
    { n: "Phobos", p: "Mars", id: "401", r: 11, a: 9378.109, e: 0.014706, i: 25.7038, O: 83.7283, w: 307.0608, M: 201.9475, nm: 0.0130561626, wiki: "Phobos (lune)", note: "Si proche de Mars qu'il en fait le tour en 7 h 39 ; il s'en rapproche et finira brisé en anneau dans quelques dizaines de millions d'années." },
    { n: "Déimos", p: "Mars", id: "402", r: 6, a: 23458.458, e: 0.000356, i: 24.1009, O: 81.6529, w: 30.3770, M: 334.3997, nm: 0.0033001922, wiki: "Déimos (lune)", en: "Deimos moon", note: "La plus petite des deux lunes de Mars, environ 12 km." },
    { n: "Io", p: "Jupiter", id: "501", r: 1822, a: 422019.42, e: 0.003681, i: 2.2324, O: 338.3504, w: 345.5741, M: 214.3247, nm: 0.0023523363, wiki: "Io (lune)", en: "Io moon", note: "L'astre le plus volcanique du système solaire : plus de 400 volcans actifs." },
    { n: "Europe", p: "Jupiter", id: "502", r: 1561, a: 671227.53, e: 0.009354, i: 2.0602, O: 326.2628, w: 181.4300, M: 285.7912, nm: 0.0011727048, wiki: "Europe (lune)", en: "Europa moon", note: "Sous sa croûte de glace, un océan d'eau salée plus vaste que tous ceux de la Terre. Europa Clipper y arrive en 2030." },
    { n: "Ganymède", p: "Jupiter", id: "503", r: 2634, a: 1070780.2, e: 0.002338, i: 2.3444, O: 339.0357, w: 359.4967, M: 132.5195, nm: 0.00058204195, wiki: "Ganymède (lune)", en: "Ganymede moon", note: "La plus grosse lune du système solaire, plus grande que Mercure. La sonde Juice se mettra en orbite autour d'elle en 2034." },
    { n: "Callisto", p: "Jupiter", id: "504", r: 2410, a: 1882522.4, e: 0.007197, i: 1.9523, O: 336.7638, w: 34.3177, M: 341.3842, nm: 0.00024968355, wiki: "Callisto (lune)", en: "Callisto moon", note: "La surface la plus cratérisée du système solaire, presque inchangée depuis 4 milliards d'années." },
    { n: "Mimas", p: "Saturne", id: "601", r: 198, a: 186006.18, e: 0.017457, i: 29.5738, O: 170.3910, w: 240.9333, M: 137.2195, nm: 0.0043987563, wiki: "Mimas (lune)", en: "Mimas moon", note: "Son immense cratère Herschel lui donne l'air de l'Étoile de la mort." },
    { n: "Encelade", p: "Saturne", id: "602", r: 252, a: 238415.41, e: 0.006196, i: 28.0448, O: 169.5382, w: 213.2872, M: 347.3298, nm: 0.0030312345, wiki: "Encelade (lune)", en: "Enceladus", note: "Des geysers d'eau jaillissent de son pôle sud, venus d'un océan caché : l'un des meilleurs endroits où chercher la vie." },
    { n: "Téthys", p: "Saturne", id: "603", r: 531, a: 294977.62, e: 0.001155, i: 28.3962, O: 171.7152, w: 51.1754, M: 1.5555, nm: 0.00220261, wiki: "Téthys (lune)", en: "Tethys moon" },
    { n: "Dioné", p: "Saturne", id: "604", r: 561, a: 377648.64, e: 0.002448, i: 28.0263, O: 169.5546, w: 264.8288, M: 304.6829, nm: 0.0015205107, wiki: "Dioné (lune)", en: "Dione moon" },
    { n: "Rhéa", p: "Saturne", id: "605", r: 764, a: 527234.43, e: 0.001063, i: 28.2805, O: 169.9523, w: 189.6700, M: 91.4407, nm: 0.00092175647, wiki: "Rhéa (lune)", en: "Rhea moon", note: "Deuxième plus grosse lune de Saturne." },
    { n: "Titan", p: "Saturne", id: "606", r: 2575, a: 1221929.1, e: 0.028699, i: 27.7046, O: 169.0812, w: 178.4127, M: 243.4671, nm: 0.00026127831, wiki: "Titan (lune)", en: "Titan moon", note: "Seule lune à l'atmosphère épaisse, avec des lacs de méthane liquide. L'hélicoptère Dragonfly doit y arriver en 2034." },
    { n: "Japet", p: "Saturne", id: "608", r: 735, a: 3564725.9, e: 0.028034, i: 16.9713, O: 138.8703, w: 231.0562, M: 232.2117, nm: 5.243031e-05, wiki: "Japet (lune)", en: "Iapetus moon", note: "Une face noire comme du charbon, l'autre blanche comme la neige." },
    { n: "Miranda", p: "Uranus", id: "705", r: 236, a: 129873.83, e: 0.001424, i: 97.7319, O: 163.1798, w: 70.0056, M: 6.1930, nm: 0.0029466442, wiki: "Miranda (lune)", en: "Miranda moon", note: "Ses falaises de Verona Rupes, hautes d'environ 20 km, sont parmi les plus hautes connues." },
    { n: "Ariel", p: "Uranus", id: "701", r: 579, a: 190960.41, e: 0.000606, i: 97.7187, O: 167.6660, w: 249.7535, M: 8.1657, nm: 0.0016527156, wiki: "Ariel (lune)", en: "Ariel moon" },
    { n: "Umbriel", p: "Uranus", id: "702", r: 585, a: 265993.68, e: 0.003951, i: 97.7151, O: 167.7255, w: 56.7492, M: 196.3606, nm: 0.0010053245, wiki: "Umbriel (lune)", en: "Umbriel moon" },
    { n: "Titania", p: "Uranus", id: "703", r: 789, a: 436246.78, e: 0.001499, i: 97.7619, O: 167.6440, w: 222.8728, M: 254.9245, nm: 0.00047865217, wiki: "Titania (lune)", en: "Titania moon", note: "La plus grosse lune d'Uranus. Comme Uranus, ses lunes tournent couchées sur le côté." },
    { n: "Obéron", p: "Uranus", id: "704", r: 761, a: 583482.46, e: 0.001052, i: 97.9058, O: 167.7079, w: 224.3080, M: 146.5488, nm: 0.00030943992, wiki: "Obéron (lune)", en: "Oberon moon" },
    { n: "Triton", p: "Neptune", id: "801", r: 1353, a: 354767.42, e: 0.000123, i: 129.1216, O: 222.9118, w: 99.4493, M: 265.4068, nm: 0.00070896509, wiki: "Triton (lune)", en: "Triton moon", note: "Tourne à l'envers autour de Neptune : sans doute un objet de la ceinture de Kuiper capturé. Voyager 2 y a vu des geysers en 1989." },
    { n: "Charon", p: "Pluton", id: "901", r: 606, a: 19595.766, e: 0.000161, i: 112.8878, O: 227.3931, w: 172.7436, M: 136.7146, nm: 0.00065234404, wiki: "Charon (lune)", en: "Charon moon", note: "Si grosse par rapport à Pluton (la moitié de sa taille) que les deux tournent autour d'un point situé entre eux." },
  ];
  MOONS.forEach(m => { m.kind = (/^[AEIOUÉ]/.test(m.p) ? "lune d'" : "lune de ") + m.p; m.period = 360 / m.nm / 86400; m.c = 0xc8c8c8; });
  function moonOffset(m, ms) { // position par rapport à la planète, écliptique, en km
    const M = (m.M + m.nm * (ms - MOON_EPOCH) / 1000) * DEG;
    return orbitPoint(m, kepler(M, m.e));
  }
  // Objets interstellaires (trajectoires hyperboliques du JPL)
  const INTERSTELLAR = [
    { n: "ʻOumuamua", kind: "objet interstellaire", wiki: "1I/ʻOumuamua", en: "Oumuamua", note: "Premier objet venu d'un autre système stellaire, découvert en 2017." },
    { n: "Borissov", kind: "comète interstellaire", wiki: "2I/Borissov", en: "Borisov comet", note: "Deuxième visiteur interstellaire, découvert en 2019 par un astronome amateur de Crimée." },
    { n: "3I/ATLAS", kind: "comète interstellaire", wiki: "3I/ATLAS", en: "3I/ATLAS", note: "Troisième visiteur interstellaire, découvert le 1er juillet 2025, passé au plus près du Soleil en octobre 2025." },
  ];
  INTERSTELLAR.forEach(o => attachHZ(o));
  // Sondes en activité. Modes : "hz" (trajectoire JPL), "at" (en orbite ou posée sur un astre), "L1"/"L2" (points de Lagrange
  // Soleil-Terre, à 1,5 million de km de la Terre), "near" (position estimée, sans éphéméride publique)
  const NASA = "https://science.nasa.gov/mission/", ESA = "https://www.esa.int/Science_Exploration/Space_Science/";
  const SONDES = [
    { n: "Voyager 1", grp: "Espace interstellaire", mode: "hz", ag: "NASA", launch: "1977-09-05", wiki: "Voyager 1", site: NASA + "voyager/", note: "Objet humain le plus lointain, dans l'espace interstellaire depuis 2012. Elle a atteint un jour-lumière de la Terre le 18 novembre 2026." },
    { n: "Voyager 2", grp: "Espace interstellaire", mode: "hz", ag: "NASA", launch: "1977-08-20", wiki: "Voyager 2", site: NASA + "voyager/", note: "Seule sonde à avoir survolé Uranus et Neptune, dans l'espace interstellaire depuis 2018." },
    { n: "New Horizons", grp: "Ceinture de Kuiper", mode: "hz", ag: "NASA", launch: "2006-01-19", wiki: "New Horizons", site: NASA + "new-horizons/", note: "A survolé Pluton en 2015 puis Arrokoth en 2019." },
    { n: "Parker Solar Probe", grp: "Autour du Soleil", mode: "hz", ag: "NASA", launch: "2018-08-12", wiki: "Parker Solar Probe", site: NASA + "parker-solar-probe/", note: "Frôle le Soleil à 6,1 millions de km et à 192 km/s : l'objet le plus rapide jamais construit." },
    { n: "Solar Orbiter", grp: "Autour du Soleil", mode: "hz", ag: "ESA / NASA", launch: "2020-02-10", wiki: "Solar Orbiter", site: ESA + "Solar_Orbiter", note: "A photographié les pôles du Soleil pour la première fois en 2025." },
    { n: "SOHO", grp: "Autour du Soleil", mode: "L1", ag: "ESA / NASA", launch: "1995-12-02", wiki: "Solar and Heliospheric Observatory", note: "Observe le Soleil sans interruption depuis 1995 ; a découvert plus de 5 000 comètes." },
    { n: "Aditya-L1", grp: "Autour du Soleil", mode: "L1", off: 1, ag: "ISRO", launch: "2023-09-02", wiki: "Aditya-L1", note: "Première mission solaire de l'Inde." },
    { n: "IMAP", grp: "Autour du Soleil", mode: "L1", off: 2, ag: "NASA", launch: "2025-09-24", wiki: "Interstellar Mapping and Acceleration Probe", en: "IMAP", note: "Cartographie la frontière de l'héliosphère, là où le vent solaire rencontre le milieu interstellaire. Ses premières cartes (décembre 2026) révèlent un bord festonné, un filament en forme de tourbillon, et montrent que le Soleil se trouve là où se chevauchent deux nuages interstellaires." },
    { n: "James Webb", grp: "Près de la Terre", mode: "L2", ag: "NASA / ESA / ASC", launch: "2021-12-25", wiki: "Télescope spatial James-Webb", en: "James Webb Space Telescope", site: NASA + "webb/", note: "Le plus grand télescope spatial, au point L2 à 1,5 million de km de la Terre." },
    { n: "Roman", grp: "Près de la Terre", mode: "L2", off: 2, ag: "NASA", launch: "2026-08-30", wiki: "Nancy Grace Roman Space Telescope", en: "Nancy Grace Roman Space Telescope", site: NASA + "roman-space-telescope/", note: "Télescope Nancy Grace Roman, lancé le 30 août 2026 par une Falcon Heavy, arrivé au point L2 le 8 décembre 2026. Son champ de vue, cent fois celui de Hubble, cartographiera l'énergie noire et des milliers d'exoplanètes à partir de janvier 2027." },
    { n: "Euclid", grp: "Près de la Terre", mode: "L2", off: 1, ag: "ESA", launch: "2023-07-01", wiki: "Euclid (télescope spatial)", en: "Euclid telescope", site: ESA + "Euclid", note: "Cartographie un tiers du ciel pour comprendre la matière noire et l'énergie noire." },
    { n: "LRO", grp: "Lune", mode: "at", body: "Terre", off: 2, ag: "NASA", launch: "2009-06-18", wiki: "Lunar Reconnaissance Orbiter", en: "Lunar Reconnaissance Orbiter", note: "Cartographie la Lune en haute résolution depuis 2009." },
    { n: "Chandrayaan-2", grp: "Lune", mode: "at", body: "Terre", off: 3, ag: "ISRO", launch: "2019-07-22", wiki: "Chandrayaan-2", note: "Orbiteur lunaire indien." },
    { n: "Danuri", grp: "Lune", mode: "at", body: "Terre", off: 4, ag: "KARI", launch: "2022-08-04", wiki: "Korea Pathfinder Lunar Orbiter", en: "Danuri", note: "Première mission lunaire de la Corée du Sud." },
    { n: "Queqiao-2", grp: "Lune", mode: "at", body: "Terre", off: 5, ag: "CNSA", launch: "2024-03-20", wiki: "Queqiao-2", note: "Relais radio pour les missions chinoises sur la face cachée de la Lune." },
    { n: "BepiColombo", grp: "Mercure", mode: "at", body: "Mercure", off: 0, ag: "ESA / JAXA", launch: "2018-10-20", wiki: "BepiColombo", site: ESA + "BepiColombo", note: "En orbite de Mercure depuis le 21 novembre 2026. Ses deux orbiteurs, MPO (ESA) et Mio (JAXA), se sont séparés avec succès dans la nuit du 9 au 10 décembre 2026 ; début des observations scientifiques en avril 2027." },
    { n: "Mars Odyssey", grp: "Mars", mode: "at", body: "Mars", off: 0, ag: "NASA", launch: "2001-04-07", end: "2026-12-07", wiki: "2001 Mars Odyssey", en: "Mars Odyssey", note: "La doyenne des sondes martiennes, en orbite de 2001 à 2026. Après la panne d'une roue de réaction en novembre 2026, à court de carburant, elle a reçu son dernier message de la NASA le 7 décembre 2026, après 25 ans et plus de 100 000 orbites." },
    { n: "Mars Express", grp: "Mars", mode: "at", body: "Mars", off: 1, ag: "ESA", launch: "2003-06-02", wiki: "Mars Express", site: ESA + "Mars_Express", note: "Première mission européenne vers une autre planète." },
    { n: "Mars Reconnaissance Orbiter", grp: "Mars", mode: "at", body: "Mars", off: 2, ag: "NASA", launch: "2005-08-12", wiki: "Mars Reconnaissance Orbiter", site: NASA + "mars-reconnaissance-orbiter/", note: "Sa caméra HiRISE distingue des objets d'un mètre au sol." },
    { n: "ExoMars TGO", grp: "Mars", mode: "at", body: "Mars", off: 3, ag: "ESA / Roscosmos", launch: "2016-03-14", wiki: "ExoMars Trace Gas Orbiter", en: "Trace Gas Orbiter", note: "Analyse les gaz de l'atmosphère martienne et relaie les données des rovers." },
    { n: "Tianwen-1", grp: "Mars", mode: "at", body: "Mars", off: 4, ag: "CNSA", launch: "2020-07-23", wiki: "Tianwen-1", note: "Orbiteur chinois, qui a déposé le rover Zhurong en 2021." },
    { n: "Hope", grp: "Mars", mode: "at", body: "Mars", off: 5, ag: "MBRSC (Émirats arabes unis)", launch: "2020-07-19", wiki: "Emirates Mars Mission", en: "Hope Mars", note: "Première sonde du monde arabe, étudie le climat martien." },
    { n: "Curiosity", grp: "Mars", mode: "at", body: "Mars", off: 6, ag: "NASA", launch: "2011-11-26", wiki: "Curiosity (rover)", en: "Curiosity rover", site: NASA + "msl-curiosity/", note: "Rover qui gravit le mont Sharp, dans le cratère Gale, depuis 2012." },
    { n: "Perseverance", grp: "Mars", mode: "at", body: "Mars", off: 7, ag: "NASA", launch: "2020-07-30", wiki: "Perseverance (rover)", en: "Perseverance rover", site: NASA + "mars-2020-perseverance/", note: "Rover qui prélève des échantillons dans le cratère Jezero. Après une panne de sa radio UHF principale en novembre 2026, elle a retrouvé une liaison normale le 9 décembre 2026 et reprend ses analyses de roches." },
    { n: "Juno", grp: "Jupiter", mode: "at", body: "Jupiter", off: 0, ag: "NASA", launch: "2011-08-05", wiki: "Juno (sonde spatiale)", en: "Juno Jupiter", site: NASA + "juno/", note: "En orbite de Jupiter depuis 2016, toujours en service ; le Sénat américain propose de financer sa mission prolongée en 2027." },
    { n: "Juice", grp: "En route", mode: "hz", ag: "ESA", launch: "2023-04-14", wiki: "Jupiter Icy Moons Explorer", en: "JUICE", site: ESA + "Juice", note: "Vers les lunes glacées de Jupiter (Ganymède, Callisto, Europe), arrivée en juillet 2031." },
    { n: "Europa Clipper", grp: "En route", mode: "hz", ag: "NASA", launch: "2024-10-14", wiki: "Europa Clipper", site: NASA + "europa-clipper/", note: "Vers Europe, la lune de Jupiter et son océan caché, arrivée en avril 2030. A survolé la Terre le 3 décembre 2026 à 3 228 km d'altitude pour prendre de la vitesse vers Jupiter." },
    { n: "Psyche", grp: "En route", mode: "hz", ag: "NASA", launch: "2023-10-13", wiki: "Psyche (sonde spatiale)", en: "Psyche spacecraft", site: NASA + "psyche/", note: "Vers l'astéroïde métallique Psyché, arrivée en 2029." },
    { n: "Lucy", grp: "En route", mode: "hz", ag: "NASA", launch: "2021-10-16", wiki: "Lucy (sonde spatiale)", en: "Lucy spacecraft", site: NASA + "lucy/", note: "Visite les astéroïdes troyens de Jupiter ; prochain survol, Eurybate, en août 2027." },
    { n: "Hera", grp: "Astéroïdes", mode: "hz", ag: "ESA", launch: "2024-10-07", wiki: "Hera (sonde spatiale)", en: "Hera Didymos", site: "https://www.esa.int/Space_Safety/Hera", note: "Arrivée en novembre 2026 auprès de Didymos et Dimorphos, l'astéroïde dévié par la sonde DART en 2022. Tourne autour du couple à 20-30 km ; ses deux CubeSats, Milani et Juventas, doivent être largués pour étudier Dimorphos de plus près." },
    { n: "OSIRIS-APEX", grp: "En route", mode: "hz", ag: "NASA", launch: "2016-09-08", wiki: "OSIRIS-REx", en: "OSIRIS-APEX", note: "Ex-OSIRIS-REx : après avoir rapporté des échantillons de Bennu, elle rejoindra Apophis en 2029." },
    { n: "Hayabusa2", grp: "En route", mode: "hz", ag: "JAXA", launch: "2014-12-03", wiki: "Hayabusa 2", en: "Hayabusa2", note: "Après Ryugu, en route vers le petit astéroïde 1998 KY26 (arrivée en 2031)." },
    { n: "Tianwen-2", grp: "Astéroïdes", mode: "at", body: "Kamoʻoalewa", off: 0, ag: "CNSA", launch: "2025-05-28", wiki: "Tianwen-2", note: "Arrivée en juillet 2026 auprès de Kamoʻoalewa, quasi-satellite de la Terre. A prélevé un premier échantillon le 5 décembre 2026 en touchant la surface ; un second essai, avec ancrage, est prévu. Retour sur Terre fin 2027, puis cap sur la comète 311P vers 2035." },
  ];
  SONDES.forEach(s => { if (s.mode === "hz") attachHZ(s); s.deep = !!s.hyper; });
  // Trajectoires passées et futures (machine à remonter le temps) : étapes datées (lancement, survols, arrivée).
  // Entre deux étapes, la sonde est placée sur une spirale entre les deux astres (approximation) ; « hz » = position JPL.
  const PATHS = {
    "Voyager 1": [["1977-09-05", "Terre"], ["1979-03-05", "Jupiter"], ["1980-11-12", "Saturne"], [null, "hz"]],
    "Voyager 2": [["1977-08-20", "Terre"], ["1979-07-09", "Jupiter"], ["1981-08-26", "Saturne"], ["1986-01-24", "Uranus"], ["1989-08-25", "Neptune"], [null, "hz"]],
    "New Horizons": [["2006-01-19", "Terre"], ["2007-02-28", "Jupiter"], ["2015-07-14", "Pluton"], ["2019-01-01", "Arrokoth"], [null, "hz"]],
    "Parker Solar Probe": [["2018-08-12", "Terre"], ["2018-10-03", "Vénus"], [null, "hz"]],
    "Solar Orbiter": [["2020-02-10", "Terre"], [null, "hz"]],
    "Juno": [["2011-08-05", "Terre"], ["2013-10-09", "Terre"], ["2016-07-05", "Jupiter"]],
    "Juice": [["2023-04-14", "Terre"], ["2024-08-20", "Terre"], ["2025-08-31", "Vénus"], ["2026-09-29", "Terre"], [null, "hz"], ["2029-01-18", "Terre"], ["2031-07-15", "Jupiter"]],
    "Europa Clipper": [["2024-10-14", "Terre"], ["2025-03-01", "Mars"], ["2026-12-03", "Terre"], [null, "hz"], ["2030-04-11", "Jupiter"]],
    "Psyche": [["2023-10-13", "Terre"], ["2026-05-23", "Mars"], [null, "hz"]],
    "Lucy": [["2021-10-16", "Terre"], ["2022-10-16", "Terre"], ["2024-12-13", "Terre"], [null, "hz"]],
    "Hera": [["2024-10-07", "Terre"], ["2025-03-12", "Mars"], [null, "hz"]],
    "OSIRIS-APEX": [["2016-09-08", "Terre"], ["2017-09-22", "Terre"], ["2018-12-03", "Bennu"], ["2021-05-10", "Bennu"], ["2023-09-24", "Terre"], [null, "hz"], ["2029-04-13", "Apophis"]],
    "Hayabusa2": [["2014-12-03", "Terre"], ["2015-12-03", "Terre"], ["2018-06-27", "Ryugu"], ["2019-11-13", "Ryugu"], ["2020-12-05", "Terre"], [null, "hz"]],
    "BepiColombo": [["2018-10-20", "Terre"], ["2020-04-10", "Terre"], ["2020-10-15", "Vénus"], ["2021-08-10", "Vénus"], ["2026-11-21", "Mercure"]],
    "Mars Odyssey": [["2001-04-07", "Terre"], ["2001-10-24", "Mars"]],
    "Mars Express": [["2003-06-02", "Terre"], ["2003-12-25", "Mars"]],
    "Mars Reconnaissance Orbiter": [["2005-08-12", "Terre"], ["2006-03-10", "Mars"]],
    "ExoMars TGO": [["2016-03-14", "Terre"], ["2016-10-19", "Mars"]],
    "Tianwen-1": [["2020-07-23", "Terre"], ["2021-02-10", "Mars"]],
    "Hope": [["2020-07-19", "Terre"], ["2021-02-09", "Mars"]],
    "Curiosity": [["2011-11-26", "Terre"], ["2012-08-06", "Mars"]],
    "Perseverance": [["2020-07-30", "Terre"], ["2021-02-18", "Mars"]],
  };
  SONDES.forEach(s => { if (PATHS[s.n]) s.path = PATHS[s.n].map(([d, b]) => ({ t: d ? Date.parse(d) : (s.hz && s.hz.t) || HZ_EPOCH, b })); });
  function bodyAt(name, ms) {
    const pl = PLANETS_EL.find(p => p.n === name);
    if (pl) return ecl2scene(helio(pl, ms));
    const sm = SMALL.find(p => p.n === name);
    return sm ? ecl2scene(hzPos(sm, ms)) : new THREE.Vector3();
  }
  // interpolation en coordonnées polaires (rayon, longitude dans le sens direct, hauteur)
  function spiral(a, b, f) {
    const la = Math.atan2(-a.z, a.x), ra = Math.hypot(a.x, a.z);
    let lb = Math.atan2(-b.z, b.x); const rb = Math.hypot(b.x, b.z);
    while (lb < la) lb += 2 * Math.PI;
    const l = la + (lb - la) * f, r = ra + (rb - ra) * f;
    return new THREE.Vector3(Math.cos(l) * r, a.y + (b.y - a.y) * f, -Math.sin(l) * r);
  }
  function pathPos(s, ms) {
    const P = s.path, at = (w) => w.p || (w.p = w.b === "hz" ? ecl2scene(hzPos(s, w.t)) : bodyAt(w.b, w.t));
    if (ms <= P[0].t) return at(P[0]).clone();
    for (let k = 0; k + 1 < P.length; k++) {
      if (ms < P[k + 1].t) return spiral(at(P[k]), at(P[k + 1]), (ms - P[k].t) / (P[k + 1].t - P[k].t));
    }
    const last = P[P.length - 1];
    return last.b === "hz" ? ecl2scene(hzPos(s, ms)) : null; // null : reste auprès de l'astre d'arrivée
  }
  PLANETS_EL.forEach(p => { p.wiki = p.n === "Terre" ? "Terre" : p.n + " (planète)"; p.en = { Mercure: "Mercury", Vénus: "Venus", Terre: "", Mars: "Mars", Jupiter: "Jupiter", Saturne: "Saturn", Uranus: "Uranus", Neptune: "Neptune" }[p.n]; });

  // ---------- Positions du jour ----------
  const bodies = {}; // nom -> position héliocentrique (Vector3 scène, ua)
  function computePositions(ms) {
    PLANETS_EL.forEach(o => { o.pos = ecl2scene(helio(o, ms)); bodies[o.n] = o.pos; });
    SMALL.concat(INTERSTELLAR).forEach(o => { o.pos = ecl2scene(hzPos(o, ms)); bodies[o.n] = o.pos; });
    const earth = bodies["Terre"];
    SONDES.forEach((s, k) => {
      let p;
      const jitter = (n) => new THREE.Vector3(Math.cos(n * 2.4), Math.sin(n * 1.3) * 0.5, Math.sin(n * 2.4));
      const pp = s.path ? pathPos(s, ms) : null;
      if (pp) p = pp;
      else if (s.mode === "hz" && !s.path) p = ecl2scene(hzPos(s, ms));
      else if (s.mode === "hz") p = bodies[s.path[s.path.length - 1].b].clone().add(jitter(k).multiplyScalar(0.0002 * bodies[s.path[s.path.length - 1].b].length()));
      else if (s.mode === "L1") p = earth.clone().multiplyScalar(0.99).add(jitter(k).multiplyScalar(0.0005));
      else if (s.mode === "L2") p = earth.clone().multiplyScalar(1.01).add(jitter(k).multiplyScalar(0.0005));
      else if (s.mode === "at") p = bodies[s.body || s.path[s.path.length - 1].b].clone().add(jitter(s.off + 1).multiplyScalar(0.0001 * bodies[s.body].length()));
      else { // sur une orbite proche, décalée en longitude par rapport à la Terre
        const lon = Math.atan2(-earth.z, earth.x) + s.dl * DEG;
        p = new THREE.Vector3(Math.cos(lon) * s.r, 0, -Math.sin(lon) * s.r);
      }
      s.pos = p;
      s.au = p.length();
      s.fromEarth = p.distanceTo(earth);
    });
    MOONS.forEach(m => { m.off = moonOffset(m, ms); m.pos = bodies[m.p].clone().add(ecl2scene(m.off).multiplyScalar(1 / AU_KM)); m.fromEarth = m.pos.distanceTo(earth); m.fromPlanet = Math.hypot(...m.off); });
    SMALL.concat(INTERSTELLAR, PLANETS_EL).forEach(o => { o.fromEarth = o.pos.distanceTo(earth); });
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
  let MOON_MAP = null;
  function moonDir() {
    if (!window.Tonight || !Tonight.moonInfo) return new THREE.Vector3(1, 0, 0);
    const mi = Tonight.moonInfo(simNow()), a = mi.ra * DEG, d = mi.dec * DEG;
    return new THREE.Vector3(Math.cos(d) * Math.cos(a), Math.sin(d), -Math.cos(d) * Math.sin(a));
  }
  const SIZE_K = 0.045 / 696000; // unités de carte par km (le Soleil fait 0,045 de rayon, sous le périhélie de Parker)
  const RADIUS_KM = { Mercure: 2440, Vénus: 6052, Terre: 6371, Mars: 3390, Jupiter: 69911, Saturne: 58232, Uranus: 25362, Neptune: 24622 };
  // petit point lumineux de taille fixe à l'écran : repère les planètes trop petites pour être vues en disque
  function dotSprite(color) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: false }));
    sp.scale.setScalar(0.014); group.add(sp); return sp;
  }
  function glowSprite(color, size) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    sp.scale.setScalar(size); sp.userData.base = size; group.add(sp); return sp;
  }
  // de très près, un halo garde une taille raisonnable à l'écran (sinon une sonde près de la Terre la cacherait)
  function capGlow(sp) {
    if (!sp || !sp.isSprite || !sp.userData.base) return;
    const d = camera.position.distanceTo(tmp2.copy(sp.position).add(group.position));
    sp.scale.setScalar(Math.min(sp.userData.base, d * 0.03));
  }
  const tmp2 = new THREE.Vector3();
  function addLabel(text, cls) {
    const el = document.createElement("div"); el.className = "lbl " + cls; el.textContent = text; el.style.display = "none";
    el.dataset.key = (cls.includes("zone") ? "lieu:" : "sol:") + text; // une zone a sa fiche « repère » (descriptions.js)
    labelsEl.appendChild(el); return el;
  }
  function particles(n, gen, color, size, op) {
    const pos = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) { const v = mapPos(gen(k)); pos.set([v.x, v.y, v.z], k * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ color, size, sizeAttenuation: false, transparent: true, opacity: op, depthWrite: false }));
    group.add(pts); return pts;
  }
  const ZONES = [];
  // filtres d'affichage : catégorie et agence spatiale
  const agFam = (ag) => {
    const out = [];
    if (/NASA/.test(ag)) out.push("NASA");
    if (/ESA/.test(ag)) out.push("ESA");
    if (/CNSA/.test(ag)) out.push("Chine");
    if (/JAXA/.test(ag)) out.push("Japon");
    if (/ISRO/.test(ag)) out.push("Inde");
    return out.length ? out : ["Autres"];
  };
  const launched = (o) => !(o.vcat === "sondes" && (o.launch && Date.parse(o.launch) > simNow() || o.end && Date.parse(o.end) < simNow()));
  const shown = (o) => launched(o) && (window.infoKey === "sol:" + o.n || !!VIEW.cat[o.vcat] && (o.vcat !== "sondes" || agFam(o.ag || "").some(a => VIEW.ag[a])));
  // trajectoire parcourue par une sonde sélectionnée, de son lancement à la date affichée (étapes reconstituées)
  function drawTrack(o) {
    const t0 = o.path[0].t, t1 = Math.max(t0 + DAY, simNow()), pts = [];
    for (let k = 0; k <= 400; k++) { const t = t0 + (t1 - t0) * k / 400; pts.push(mapPos(pathPos(o, t) || bodyAt(o.path[o.path.length - 1].b, t))); }
    if (!o.track) {
      o.track = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.9 }));
      o.track.renderOrder = 5; group.add(o.track);
    }
    o.track.geometry.setFromPoints(pts);
    o.track.visible = true;
  }
  Solar.agFam = agFam;
  Solar.shown = shown;
  Solar.applyView = () => {
    labelsList.concat(PROBES).forEach(o => {
      const on = shown(o);
      if (o.mesh) o.mesh.visible = on;
      if (o.dot) o.dot.visible = on;
      const sel = window.infoKey === "sol:" + o.n;
      if (o.orbit) {
        // l'objet sélectionné : son orbite (ou sa trajectoire) ressort, même si les orbites sont masquées
        const m = o.orbit.material;
        if (m.userData.c === undefined) { m.userData.c = m.color.getHex(); m.userData.op = m.opacity; }
        m.color.setHex(sel ? 0xffd27a : m.userData.c); m.opacity = sel ? 0.95 : m.userData.op;
        o.orbit.renderOrder = sel ? 5 : 0;
        o.orbit.visible = on && (sel || !!VIEW.cat.orbites);
      }
      if (o.track) o.track.visible = false;
      if (sel && on && o.path) drawTrack(o);
      if (!on) o.label.style.display = "none";
    });
    ZONES.forEach(z => { z.visible = !!VIEW.cat.ceintures; });
    renderList();
  };
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const now = Date.now();
  function build() {
    computePositions(now);
    // Tailles : le Soleil et les planètes gardent leurs vraies proportions entre eux (Soleil = 109 fois la Terre,
    // Jupiter = 11 fois la Terre). Les distances, elles, sont compressées (échelle logarithmique) : à la même échelle
    // que les tailles, Neptune serait à 4,5 km du Soleil sur une carte où celui-ci fait 1 m.
    const sunM = new THREE.Mesh(new THREE.SphereGeometry(SIZE_K * 696000, 48, 32), new THREE.MeshBasicMaterial({ color: 0xfff1cf }));
    group.add(sunM);
    PLANETS_EL.forEach(o => {
      o.vcat = "planetes";
      o.orbit = drawOrbit(o, o.n === "Terre" ? 0x7ee0b0 : 0x6f7fb8, o.n === "Terre" ? 0.6 : 0.35);
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshBasicMaterial({ color: o.c }));
      m.scale.setScalar(SIZE_K * RADIUS_KM[o.n]);
      if (o.ring) { const r = new THREE.Mesh(new THREE.RingGeometry(1.28, 2.35, 64), new THREE.MeshBasicMaterial({ color: 0xd9c49a, side: THREE.DoubleSide, transparent: true, opacity: 0.6 })); r.rotation.x = 1.2; m.add(r); }
      group.add(m); o.mesh = m;
      o.dot = dotSprite(o.c);
      o.label = addLabel(o.n, "plbl");
      labelsList.push(o);
    });
    // la Lune : à 60 rayons terrestres de la Terre, dans sa vraie direction du jour
    const moon = { n: "Lune", vcat: "planetes", label: addLabel("Lune", "plbl"), mesh: new THREE.Mesh(new THREE.SphereGeometry(SIZE_K * 1737, 16, 12), new THREE.MeshBasicMaterial({ color: 0xcfcfcf })), dot: dotSprite(0xdddddd) };
    group.add(moon.mesh);
    moon.mapFn = MOON_MAP = () => mapPos(bodies["Terre"]).add(moonDir().multiplyScalar(SIZE_K * 384400));
    labelsList.push(moon);
    // les lunes des autres planètes : distances à la même échelle que les tailles (comme la Lune)
    MOONS.forEach(m => {
      m.vcat = "planetes"; m.isMoon = true;
      m.mesh = new THREE.Mesh(new THREE.SphereGeometry(SIZE_K * m.r, 12, 8), new THREE.MeshBasicMaterial({ color: m.c }));
      group.add(m.mesh);
      m.dot = dotSprite(0xd8dce8); m.dot.scale.setScalar(0.008);
      m.label = addLabel(m.n, "plbl small");
      m.mapFn = () => mapPos(bodies[m.p]).add(ecl2scene(m.off).multiplyScalar(SIZE_K));
      const pts = [];
      for (let k = 0; k <= 128; k++) pts.push(ecl2scene(orbitPoint(m, k / 128 * 2 * Math.PI)).multiplyScalar(SIZE_K));
      m.orbit = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), orbitMat(0x8f9fc8, 0.35));
      group.add(m.orbit);
      m.rMap = SIZE_K * m.a;
      labelsList.push(m);
    });
    SMALL.forEach(o => {
      o.vcat = o.kind === "comète" ? "cometes" : "naines";
      o.orbit = drawOrbit(o, o.kind === "comète" ? 0x7fc8e8 : 0xa08a7a, o.kind === "comète" ? 0.3 : 0.25);
      o.mesh = glowSprite(o.c, o.kind === "comète" ? 0.07 : 0.06);
      o.label = addLabel(o.n, "plbl small");
      labelsList.push(o);
    });
    INTERSTELLAR.forEach(o => {
      o.vcat = "interstellaires";
      o.mesh = glowSprite(0xffb0e0, 0.07);
      // trajectoire des dix dernières années (quasi rectiligne à cette échelle)
      const past = ecl2scene(o.hz.r.map((x, k) => x - o.hz.v[k] * 3652));
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([mapPos(past), mapPos(o.pos)]),
        new THREE.LineDashedMaterial({ color: 0xffb0e0, dashSize: 0.04, gapSize: 0.04, transparent: true, opacity: 0.5 }));
      l.computeLineDistances(); group.add(l); o.orbit = l;
      o.label = addLabel(o.n, "plbl small isl");
      labelsList.push(o);
    });
    // ceinture d'astéroïdes, ceinture de Kuiper, nuage d'Oort
    const randOrbit = (a0, a1, emax, imax) => () => ({ a: a0 + rnd() * (a1 - a0), e: rnd() * emax, i: rnd() * imax, O: rnd() * 360, w: rnd() * 360 });
    const belt = randOrbit(2.1, 3.3, 0.15, 15), kuiper = randOrbit(39, 48, 0.2, 20);
    ZONES.push(particles(1400, () => ecl2scene(orbitPoint(belt(), rnd() * 6.283)), 0xa89c8c, 1.4, 0.55));
    ZONES.push(particles(1400, () => ecl2scene(orbitPoint(kuiper(), rnd() * 6.283)), 0x8aa0c8, 1.4, 0.45));
    ZONES.push(particles(2000, () => {
      const u = rnd() * 2 - 1, th = rnd() * 6.283, r = 2000 * Math.pow(50, rnd()), s = Math.sqrt(1 - u * u);
      return new THREE.Vector3(r * s * Math.cos(th), r * u, r * s * Math.sin(th));
    }, 0x7f9fd8, 1.2, 0.25));
    // disque des objets épars : orbites très allongées, périhélie près de Neptune (30 à 40 ua), jusqu'à des centaines d'ua
    ZONES.push(particles(700, () => {
      const q = 30 + rnd() * 10, a = 50 + Math.pow(rnd(), 2) * 250;
      return ecl2scene(orbitPoint({ a, e: 1 - q / a, i: rnd() * 35, O: rnd() * 360, w: rnd() * 360 }, kepler(rnd() * 6.283, 1 - q / a)));
    }, 0x9a8ab8, 1.2, 0.35));
    // troyens de Jupiter : deux essaims, 60° devant (L4) et 60° derrière (L5) la planète, qui tournent avec elle
    const troj = [];
    for (let k = 0; k < 900; k++) troj.push({ side: k % 2 ? 1 : -1, dl: (rnd() + rnd() + rnd() - 1.5) * 30 * DEG, r: 5.2 + (rnd() - 0.5) * 0.5, b: (rnd() - 0.5) * 40 * DEG });
    const trojPts = particles(troj.length, () => new THREE.Vector3(), 0xc0a070, 1.3, 0.55);
    ZONES.push(trojPts);
    const jupLon = (ms) => { const p = helio(PLANETS_EL[4], ms); return Math.atan2(p[1], p[0]); };
    function placeTrojans(ms) {
      const L = jupLon(ms), arr = trojPts.geometry.attributes.position;
      troj.forEach((t, k) => {
        const lon = L + t.side * 60 * DEG + t.dl;
        const v = mapPos(ecl2scene([t.r * Math.cos(t.b) * Math.cos(lon), t.r * Math.cos(t.b) * Math.sin(lon), t.r * Math.sin(t.b)]));
        arr.setXYZ(k, v.x, v.y, v.z);
      });
      arr.needsUpdate = true;
    }
    placeTrojans(now);
    Solar._placeTrojans = placeTrojans;
    // héliosphère : la bulle du vent solaire. Le vent ralentit brutalement au choc terminal (Voyager 1 l'a franchi à 94 ua
    // en 2004, Voyager 2 à 84 ua en 2007) puis s'arrête à l'héliopause (121 ua pour Voyager 1 en 2012, 119 ua pour Voyager 2 en 2018).
    // Elle est aplatie à l'avant, face au vent interstellaire qui arrive de la direction du Scorpion et d'Ophiuchus
    // (longitude écliptique 255°, latitude +5°), et s'étire en une longue queue à l'arrière.
    const NOSE = ecl2scene([Math.cos(255.4 * DEG) * Math.cos(5.2 * DEG), Math.sin(255.4 * DEG) * Math.cos(5.2 * DEG), Math.sin(5.2 * DEG)]).normalize();
    const shell = (rNose, rTail, color, op, dash) => {
      // trois cercles (deux méridiens passant par le nez, et l'équateur) d'une surface allongée vers la queue
      const up = new THREE.Vector3(0, 1, 0).cross(NOSE).normalize(), side = NOSE.clone().cross(up).normalize();
      const rad = (c) => { const f = (1 - c) / 2; return rNose + (rTail - rNose) * f * f; }; // c = cos de l'angle au nez
      [[up, side], [side, up], [up, null]].forEach(([u, v]) => {
        const pts = [];
        for (let k = 0; k <= 160; k++) {
          const t = k / 160 * 2 * Math.PI;
          const d = v ? NOSE.clone().multiplyScalar(Math.cos(t)).addScaledVector(u, Math.sin(t)) : u.clone().multiplyScalar(Math.cos(t)).addScaledVector(side, Math.sin(t));
          pts.push(mapPos(d.multiplyScalar(rad(v ? Math.cos(t) : 0))));
        }
        const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), dash ? new THREE.LineDashedMaterial({ color, transparent: true, opacity: op, dashSize: 0.03, gapSize: 0.03 }) : new THREE.LineBasicMaterial({ color, transparent: true, opacity: op }));
        if (dash) l.computeLineDistances();
        group.add(l); ZONES.push(l);
      });
    };
    shell(90, 160, 0xffd27a, 0.18, true); // choc terminal
    shell(120, 300, 0x9ff0c8, 0.25, false); // héliopause
    const zoneLbl = [
      { n: "Ceinture d'astéroïdes", p: ecl2scene([2.7, 0.6, 0]) },
      { n: "Troyens de Jupiter (L4)", posFn: () => { const L = jupLon(simNow()) + 60 * DEG; return ecl2scene([5.2 * Math.cos(L), 5.2 * Math.sin(L), 0]); } },
      { n: "Troyens de Jupiter (L5)", posFn: () => { const L = jupLon(simNow()) - 60 * DEG; return ecl2scene([5.2 * Math.cos(L), 5.2 * Math.sin(L), 0]); } },
      { n: "Ceinture de Kuiper", p: ecl2scene([-44, 8, 0]) },
      { n: "Disque des objets épars", p: ecl2scene([60, 120, 30]) },
      { n: "Choc terminal", p: NOSE.clone().multiplyScalar(90) },
      { n: "Héliopause", p: NOSE.clone().multiplyScalar(-300) },
      { n: "D'où vient le vent interstellaire", p: NOSE.clone().multiplyScalar(400) },
      { n: "Nuage de Hills (Oort interne)", p: ecl2scene([2500, -2500, 1500]) },
      { n: "Nuage d'Oort", p: ecl2scene([9000, 9000, 6000]) },
    ];
    zoneLbl.forEach(z => { z.vcat = "ceintures"; z.label = addLabel(z.n, "plbl zone"); z.posFn = z.posFn || (() => z.p); labelsList.push(z); });
    // sondes
    SONDES.forEach(s => {
      s.mesh = glowSprite(0x9ff0c8, s.deep ? 0.12 : 0.05);
      s.label = addLabel(s.n, "probelbl");
      s.vcat = "sondes";
      if (s.mode === "hz" && !s.deep) s.orbit = drawOrbit(s, 0x9ff0c8, 0.12); // orbite actuelle autour du Soleil
      if (s.deep) {
        s.line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), mapPos(s.pos)]),
          new THREE.LineDashedMaterial({ color: 0x9ff0c8, dashSize: 0.06, gapSize: 0.05, transparent: true, opacity: 0.5 }));
        s.line.computeLineDistances(); group.add(s.line); s.orbit = s.line;
      }
      PROBES.push(s);
    });
    renderList();
  }

  // la liste des objets est affichée dans l'onglet « Objets » du panneau (view.js)
  function renderList() { if (window.View && View.refresh) View.refresh(); }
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
    if (Solar.near !== near) { Solar.near = near; window.dispatchEvent(new CustomEvent("solar-view", { detail: near })); }
    labelsList.forEach(o => {
      const mp = o.mapFn ? o.mapFn() : mapPos(o.posFn ? o.posFn() : o.pos);
      if (o.mesh) { o.mesh.position.copy(mp); capGlow(o.mesh); }
      if (o.isMoon) { // une lune n'apparaît que lorsqu'on s'approche de sa planète
        const pm = mapPos(bodies[o.p]);
        o.orbit.position.copy(pm);
        const close = near && camera.position.distanceTo(tmp.copy(pm).add(group.position)) < Math.max(0.04, 45 * o.rMap);
        const on = close && shown(o);
        o.mesh.visible = on; o.orbit.visible = on && (window.infoKey === "sol:" + o.n || !!VIEW.cat.orbites);
        if (!on) { o.dot.visible = false; o.label.style.display = "none"; return; }
      }
      if (o.dot) { // le point s'efface quand le disque devient visible
        o.dot.position.copy(mp);
        const pxR = o.mesh.geometry.parameters.radius * o.mesh.scale.x / Math.max(1e-6, camera.position.distanceTo(tmp.copy(mp).add(group.position))) * innerHeight / 2 / Math.tan(camera.fov * Math.PI / 360);
        o.dot.visible = o.mesh.visible && pxR < 3;
      }
      if (!near || !shown(o) || VIEW.labels === "aucun") { o.label.style.display = "none"; return; }
      tmp.copy(mp).add(group.position).project(camera);
      // les étiquettes des petits corps n'apparaissent qu'en vue rapprochée (ou toutes si on le demande)
      const small = o.label.classList.contains("small") || o.label.classList.contains("zone");
      const zone = o.label.classList.contains("zone");
      if (tmp.z > 1 || (small && !o.isMoon && !zone && (VIEW.labels === "essentiels" ? dist > 4.5 : dist > 9))) { o.label.style.display = "none"; return; }
      o.label.style.display = "block";
      o.label.style.left = ((tmp.x + 1) / 2 * innerWidth) + "px";
      o.label.style.top = ((1 - tmp.y) / 2 * innerHeight) + "px";
    });
    PROBES.forEach(s => {
      const mp = mapPos(s.pos);
      s.mesh.position.copy(mp); capGlow(s.mesh);
      // seules les sondes lointaines ont une étiquette permanente, les autres en vue très rapprochée
      if (!near || !shown(s) || VIEW.labels === "aucun" || (!s.deep && dist > (VIEW.labels === "tous" ? 4.5 : 2.6))) { s.label.style.display = "none"; return; }
      tmp.copy(mp).add(group.position).project(camera);
      if (tmp.z > 1) { s.label.style.display = "none"; return; }
      s.label.style.display = "block";
      s.label.textContent = s.deep ? `${s.n} · ${fmtNum(s.au, 1)} ua` : s.n;
      s.label.style.left = ((tmp.x + 1) / 2 * innerWidth) + "px";
      s.label.style.top = ((1 - tmp.y) / 2 * innerHeight) + "px";
    });
  };
  document.getElementById("btnProbes").onclick = () => { stopTrip(); viewSystem(0, 6.5); };

  // ---------- Pour la vue cockpit : positions en années-lumière ----------
  Solar.hideLabels = () => { labelsList.forEach(o => { o.label.style.display = "none"; }); PROBES.forEach(o => { o.label.style.display = "none"; }); };
  // ---------- Pour les fiches d'information ----------
  const MOON = { n: "Lune", vcat: "planetes", kind: "satellite naturel", wiki: "Lune", en: "Moon", note: "Le seul astre, après la Terre, où des humains ont marché (1969-1972).", hzId: "301" };
  Solar.objects = () => {
    MOON.pos = bodies["Terre"].clone().add(new THREE.Vector3(0.00257, 0, 0)); MOON.fromEarth = 0.00257;
    const out = [];
    PLANETS_EL.forEach(o => out.push({ key: "sol:" + o.n, type: "planet", o }));
    out.push({ key: "sol:Lune", type: "moon", o: MOON });
    SMALL.forEach(o => out.push({ key: "sol:" + o.n, type: "small", o }));
    INTERSTELLAR.forEach(o => out.push({ key: "sol:" + o.n, type: "interstellar", o }));
    MOONS.forEach(o => out.push({ key: "sol:" + o.n, type: "satellite", o }));
    SONDES.forEach(o => out.push({ key: "sol:" + o.n, type: "probe", o }));
    return out;
  };
  Solar.HZ_EPOCH = HZ_EPOCH;
  // machine à remonter le temps : recalcule toutes les positions pour une date
  Solar.setTime = (ms) => {
    computePositions(ms);
    placeTrojans(ms);
    INTERSTELLAR.forEach(o => { if (o.orbit) o.orbit.geometry.setFromPoints([mapPos(ecl2scene(hzPos(o, ms - 3652 * DAY))), mapPos(o.pos)]); if (o.orbit) o.orbit.computeLineDistances(); });
    SONDES.forEach(s => { if (s.line) { s.line.geometry.setFromPoints([new THREE.Vector3(), mapPos(s.pos)]); s.line.computeLineDistances(); } });
    Solar.applyView();
  };
  const placeTrojans = (ms) => Solar._placeTrojans && Solar._placeTrojans(ms);
  Solar.earth = () => bodies["Terre"];
  // position héliocentrique écliptique J2000 (ua) d'une planète à une date donnée (pour « Ce soir dans le ciel »)
  Solar.helioEcl = (name, ms) => { const o = PLANETS_EL.find(p => p.n === name); return o ? helio(o, ms) : null; };
  Solar.planetNames = () => PLANETS_EL.map(p => p.n);
  Solar.fmtDist = fmtDist;
  Solar.moons = MOONS;
  // approche la caméra d'un astre du Système solaire (dist : distance de la caméra, en unités de carte)
  Solar.focus = (name, dist) => {
    const b = Solar.body(name === "Soleil" ? "Terre" : name);
    if (!b) return;
    const to = name === "Soleil" ? group.position.clone() : b.map;
    stopTrip();
    // la caméra se place du côté du Soleil, un peu de biais et au-dessus : l'astre est vu éclairé, sans le Soleil derrière lui
    let dir;
    if (name === "Soleil") dir = camera.position.clone().sub(controls.target).normalize();
    else {
      const rad = to.clone().sub(group.position).normalize(), up = new THREE.Vector3(0, 1, 0), side = rad.clone().cross(up).normalize();
      dir = rad.multiplyScalar(-0.55).addScaledVector(side, 0.75).addScaledVector(up, 0.45).normalize();
    }
    camAnim = { t0: performance.now(), dur: 1400, fromT: controls.target.clone(), toT: to.clone(), fromP: camera.position.clone(), toP: to.clone().add(dir.multiplyScalar(dist)) };
  };
  Solar.mapPos = mapPos;
  Solar.R = R;
  Solar.ecl2scene = ecl2scene;
  Solar.earthLy = () => bodies["Terre"].clone().multiplyScalar(AU_LY_);
  Solar.cockpitBodies = () => {
    const out = [];
    PLANETS_EL.forEach(o => out.push({ name: o.n, real: o.pos.clone().multiplyScalar(AU_LY_), mag: o.mag, temp: o.temp, kind: "planète" }));
    out.push({ name: "Lune", real: Solar.body("Lune").real, mag: 31.5, temp: 5000, kind: "satellite naturel" });
    SMALL.forEach(o => out.push({ name: o.n, real: o.pos.clone().multiplyScalar(AU_LY_), mag: o.mag, temp: o.temp, kind: o.kind, note: o.note }));
    INTERSTELLAR.forEach(o => out.push({ name: o.n, real: o.pos.clone().multiplyScalar(AU_LY_), mag: 34, temp: 8000, kind: o.kind, note: o.note }));
    MOONS.forEach(m => out.push({ name: m.n, real: m.pos.clone().multiplyScalar(AU_LY_), mag: m.r > 1000 ? 33 : 35, temp: 5500, kind: m.kind, note: m.note }));
    SONDES.forEach(s => out.push({ name: s.n, real: s.pos.clone().multiplyScalar(AU_LY_), mag: 35, temp: 9000, kind: "sonde", note: s.note, probe: true }));
    return out;
  };
  // ---------- Pour les voyages vers un corps du Système solaire ----------
  // position réelle (années-lumière, repère des étoiles), position sur la carte et rayon (km)
  Solar.body = (name) => {
    const o = PLANETS_EL.concat(SMALL, INTERSTELLAR, SONDES).find(x => x.n === name);
    if (name === "Lune") return { name, real: bodies["Terre"].clone().addScaledVector(moonDir(), 384400 / AU_KM).multiplyScalar(AU_LY_),
      map: MOON_MAP().add(group.position), radiusKm: 1737, kind: "satellite naturel", note: MOON.note };
    const m = MOONS.find(x => x.n === name);
    if (m) return { name, real: m.pos.clone().multiplyScalar(AU_LY_), map: m.mapFn().add(group.position), radiusKm: m.r, kind: m.kind, note: m.note || "", color: m.c, planet: m.p };
    if (!o || !o.pos) return null;
    const probe = SONDES.includes(o);
    return { name, real: o.pos.clone().multiplyScalar(AU_LY_), map: mapPos(o.pos).add(group.position), radiusKm: RADIUS_KM[name] || 0,
      kind: probe ? "sonde spatiale" : o.kind || (PLANETS_EL.includes(o) ? "planète" : ""), note: o.note || "", probe, color: o.c };
  };
  build();
  Solar.ready = true;
})();
