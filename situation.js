// Voyage stellaire : notre situation dans l'Univers.
// Repère « Vous êtes ici », nuages interstellaires autour du Soleil, bulle locale, bras spiraux de la Voie lactée,
// centre galactique, sens de notre mouvement, et panneau « Où sommes-nous ? » (notre adresse cosmique, de la Terre à Laniakea).
(function () {
  const DEG = Math.PI / 180;
  const Sit = (window.Situation = {});
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- Repères ----------
  // matrice de passage équatorial (ICRS) -> galactique ; on utilise sa transposée pour revenir à l'équatorial
  const T = [[-0.0548755604, -0.8734370902, -0.4838350155], [0.4941094279, -0.4448296300, 0.7469822445], [-0.8676661490, -0.1980763734, 0.4559837762]];
  // cartésien galactique héliocentrique (x vers le centre galactique, y vers l = 90°, z vers le pôle nord galactique), en al -> scène
  function galXYZ(x, y, z) {
    const e = [0, 1, 2].map(i => T[0][i] * x + T[1][i] * y + T[2][i] * z);
    return new THREE.Vector3(e[0], e[2], -e[1]); // même repère que realPos (index.html)
  }
  function gal(lDeg, bDeg, d) {
    const l = lDeg * DEG, b = bDeg * DEG;
    return galXYZ(d * Math.cos(b) * Math.cos(l), d * Math.cos(b) * Math.sin(l), d * Math.sin(b));
  }
  Sit.gal = gal;
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) / 0.8165; // à peu près normale, écart type 1

  const group = new THREE.Group();
  scene.add(group);
  const layers = []; // { pts: THREE.Points|Line, real: [Vector3] } recalculés quand l'échelle change
  // deux familles de calques : « loc » (voisinage, même échelle que les étoiles) et « gal » (la Voie lactée entière, à l'échelle
  // réelle et réduite pour que son centre tombe sur le « Centre galactique » de la carte ; en échelle réelle, tout coïncide)
  function addPoints(real, color, size, op, mode = "loc") {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(real.length * 3), 3));
    const obj = new THREE.Points(g, new THREE.PointsMaterial({ color, size, sizeAttenuation: false, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending }));
    group.add(obj); layers.push({ obj, real, mode }); return obj;
  }
  function addLine(real, color, op, dashed, mode = "loc") {
    const g = new THREE.BufferGeometry().setFromPoints(real.map(() => new THREE.Vector3()));
    const mat = dashed ? new THREE.LineDashedMaterial({ color, transparent: true, opacity: op, dashSize: 2, gapSize: 2, depthWrite: false })
      : new THREE.LineBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false });
    const obj = new THREE.Line(g, mat);
    group.add(obj); layers.push({ obj, real, dashed, mode }); return obj;
  }
  const GC_LY = 26673; // 8,178 kpc
  const toScene = (v, mode) => mode === "gal" ? v.clone().multiplyScalar(mapRadius(GC_LY) / GC_LY) : scenePos(v);
  function relayout() {
    layers.forEach(L => {
      const a = L.obj.geometry.attributes.position;
      L.real.forEach((v, k) => { const p = toScene(v, L.mode); a.setXYZ(k, p.x, p.y, p.z); });
      a.needsUpdate = true;
      L.obj.geometry.computeBoundingSphere();
      if (L.dashed) L.obj.computeLineDistances();
    });
    labels.forEach(z => { z.pos = toScene(z.real, z.mode); });
  }

  // nuage de points en forme d'ellipsoïde flou (centre et demi-axes en al, repère galactique)
  function cloud(n, center, ax, ay, az, fuzz) {
    const out = [];
    for (let k = 0; k < n; k++) {
      const u = rnd() * 2 - 1, th = rnd() * 2 * Math.PI, s = Math.sqrt(1 - u * u), r = Math.pow(rnd(), 0.6) * (1 + fuzz * gauss() * 0.3);
      out.push(center.clone().add(galXYZ(ax * r * s * Math.cos(th), ay * r * s * Math.sin(th), az * r * u)));
    }
    return out;
  }

  // ---------- Le voisinage du Soleil ----------
  // Nuages interstellaires locaux (formes approchées d'après Redfield et Linsky, 2008) : le Soleil est au bord du
  // Nuage interstellaire local, côté centre galactique ; Alpha du Centaure baigne dans le nuage G, tout proche.
  const LIC_C = gal(180, 8, 13), G_C = gal(330, 5, 7);
  addPoints(cloud(1400, LIC_C, 14, 12, 9, 1), 0x7fb8ff, 2.2, 0.5);
  addPoints(cloud(900, G_C, 6.5, 6, 5, 1), 0xffc27f, 2.2, 0.45);
  // Bulle locale : cavité de gaz très chaud et raréfié, d'environ 1 000 al, creusée par une quinzaine de supernovas depuis
  // 14 millions d'années (Zucker et al., Nature 2022). Plus étirée vers les pôles galactiques, où elle s'ouvre en « cheminée ».
  const bubble = [];
  for (let k = 0; k < 2200; k++) {
    const u = rnd() * 2 - 1, th = rnd() * 2 * Math.PI, s = Math.sqrt(1 - u * u);
    const r = (430 + 260 * u * u) * (1 + 0.12 * Math.sin(3 * th + 2 * u) + 0.06 * gauss());
    bubble.push(galXYZ(r * s * Math.cos(th) + 40, r * s * Math.sin(th) - 30, r * u));
  }
  addPoints(bubble, 0xc890ff, 2.2, 0.5);

  // ---------- La Voie lactée ----------
  // Bras spiraux : modèle de Reid et al. (2019, mesures de parallaxe des masers), R0 = 8,15 kpc. Tracé approché :
  // la face cachée de la galaxie, derrière le centre, est extrapolée.
  const KPC = 3261.56, R0 = 8.178; // distance du centre : collaboration GRAVITY (2019)
  const ARMS = [
    { n: "Bras de la Règle et bras extérieur", bk: 18, rk: 4.46, p1: -1.0, p2: 19.5, b0: -20, b1: 100, c: 0x8fa8ff },
    { n: "Bras de l'Écu-Croix-Centaure", bk: 23, rk: 4.91, p1: 14.1, p2: 12.1, b0: -20, b1: 210, c: 0x9fb8ff },
    { n: "Bras du Sagittaire-Carène", bk: 24, rk: 6.04, p1: 17.1, p2: 1.0, b0: -30, b1: 200, c: 0xb8c8ff },
    { n: "Bras d'Orion (le nôtre)", bk: 9, rk: 8.26, p1: 11.4, p2: 11.4, b0: -12, b1: 28, c: 0x9ff0d8, local: true },
    { n: "Bras de Persée", bk: 40, rk: 8.87, p1: 10.3, p2: 8.7, b0: -30, b1: 200, c: 0xb8c8ff },
    { n: "Bras extérieur", bk: 18, rk: 12.24, p1: 3.0, p2: 9.4, b0: -20, b1: 110, c: 0x8fa8ff },
  ];
  const armR = (a, b) => a.rk * Math.exp(-(b - a.bk) * DEG * Math.tan((b < a.bk ? a.p1 : a.p2) * DEG));
  const armXYZ = (R, b, dz = 0) => galXYZ((R0 - R * Math.cos(b * DEG)) * KPC, R * Math.sin(b * DEG) * KPC, dz);
  ARMS.forEach(a => {
    const pts = [], spine = [];
    const n = a.local ? 900 : 2200;
    for (let k = 0; k < n; k++) {
      const b = a.b0 + rnd() * (a.b1 - a.b0), R = armR(a, b) + gauss() * (a.local ? 0.12 : 0.25);
      if (R < 2.5 || R > 17) continue;
      pts.push(armXYZ(R, b, gauss() * 300));
    }
    for (let b = a.b0; b <= a.b1; b += 2) { const R = armR(a, b); if (R > 2.5 && R < 17) spine.push(armXYZ(R, b)); }
    addPoints(pts, a.c, 1.2, a.local ? 0.5 : 0.22, "gal");
    a.spine = spine;
    const lb = a.local ? 14 : a.n === "Bras de Persée" ? 30 : a.n === "Bras du Sagittaire-Carène" ? 20 : a.n === "Bras extérieur" ? 60 : a.n.startsWith("Bras de l'Écu") ? 100 : -25;
    a.lblReal = armXYZ(armR(a, lb), lb);
  });
  // le bulbe et la barre centrale (environ 10 000 al, inclinée d'environ 30° sur la direction du Soleil)
  const bulge = [];
  for (let k = 0; k < 1500; k++) {
    const t = gauss() * 1.6, w = gauss() * 0.45, ang = 30 * DEG;
    const x = t * Math.cos(ang) - w * Math.sin(ang), y = t * Math.sin(ang) + w * Math.cos(ang);
    bulge.push(galXYZ(R0 * KPC - x * KPC, y * KPC, gauss() * 0.4 * KPC));
  }
  addPoints(bulge, 0xffe0b0, 1.3, 0.25, "gal");
  // ---------- Image de la galaxie vue de dessus ----------
  // dessinée une fois dans un canevas d'après le même modèle de bras : disque d'étoiles qui pâlit vers l'extérieur,
  // bras bleutés (étoiles jeunes), nébuleuses roses où naissent les étoiles, bandes sombres de poussière sur le bord
  // intérieur des bras, bulbe et barre dorés (vieilles étoiles). Repère galactocentrique : X vers le Soleil, Y vers l = 90°.
  const GL = 19; // demi-côté de l'image, en kpc
  function galaxyTexture() {
    const S = 2048, k = S / 2 / GL, cv = document.createElement("canvas");
    cv.width = cv.height = S;
    const g = cv.getContext("2d");
    const px = (X, Y) => [S / 2 + X * k, S / 2 - Y * k];
    g.fillStyle = "#000"; g.fillRect(0, 0, S, S);
    // tache douce teintée, réutilisée des milliers de fois
    const blob = (rgb) => {
      const c = document.createElement("canvas"); c.width = c.height = 64;
      const x = c.getContext("2d"), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.4, `rgba(${rgb},0.45)`); gr.addColorStop(1, `rgba(${rgb},0)`);
      x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return c;
    };
    const BLUE = blob("150,180,255"), WHITE = blob("235,235,255"), PINK = blob("255,110,170"), GOLD = blob("255,214,150"), DARK = blob("0,0,0");
    const stamp = (img, X, Y, r, a) => { const [x, y] = px(X, Y); g.globalAlpha = a; g.drawImage(img, x - r, y - r, 2 * r, 2 * r); };
    g.globalCompositeOperation = "lighter";
    // disque : profil exponentiel (longueur d'échelle environ 2,6 kpc)
    const disk = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, 17 * k);
    for (let r = 0; r <= 17; r += 1) disk.addColorStop(r / 17, `rgba(150,160,200,${(0.42 * Math.exp(-r / 2.6)).toFixed(3)})`);
    g.globalAlpha = 1; g.fillStyle = disk; g.fillRect(0, 0, S, S);
    // poussière d'étoiles diffuse du disque
    for (let n = 0; n < 9000; n++) {
      const R = -2.6 * Math.log(1 - rnd() * 0.998), t = rnd() * 2 * Math.PI;
      if (R > 17) continue;
      stamp(WHITE, R * Math.cos(t), R * Math.sin(t), 1.2 + rnd() * 1.5, 0.25 + 0.5 * rnd());
    }
    // bras : modèle de Reid et al. prolongé tout autour de la galaxie
    const MAJOR = { "Bras de l'Écu-Croix-Centaure": 1, "Bras de Persée": 1 };
    const lanes = [];
    ARMS.forEach(a => {
      const w = MAJOR[a.n] ? 1 : a.local ? 0.45 : 0.75;
      const b0 = a.local ? a.b0 - 10 : -50, b1 = a.local ? a.b1 + 15 : MAJOR[a.n] ? 270 : 220;
      for (let b = b0; b <= b1; b += 0.25) {
        const R = armR(a, b);
        if (R < 3 || R > 16.5) continue;
        const X = R * Math.cos(b * DEG), Y = R * Math.sin(b * DEG), fade = w * Math.min(1, Math.exp(-(R - 4) / 7));
        stamp(BLUE, X + gauss() * 0.15, Y + gauss() * 0.15, (0.55 + rnd() * 0.4) * k * (a.local ? 0.6 : 1), 0.032 * fade);
        for (let m = 0; m < 3; m++) stamp(WHITE, X + gauss() * 0.3, Y + gauss() * 0.3, 1 + rnd() * 2, 0.35 * fade);
        if (rnd() < 0.05 * w) stamp(PINK, X + gauss() * 0.2, Y + gauss() * 0.2, (2 + rnd() * 5), 0.55 * fade);
        if (R > 3.5) lanes.push([R - 0.22, b, fade]);
      }
    });
    // bulbe et barre : environ 5 kpc de long, inclinée d'environ 30° sur la direction du Soleil
    for (let n = 0; n < 2500; n++) {
      const t = gauss() * 1.5, u = gauss() * 0.42, ang = 30 * DEG;
      stamp(GOLD, t * Math.cos(ang) - u * Math.sin(ang), t * Math.sin(ang) + u * Math.cos(ang), 4 + rnd() * 10, 0.05);
    }
    const core = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, 2.2 * k);
    core.addColorStop(0, "rgba(255,240,205,0.95)"); core.addColorStop(0.35, "rgba(255,215,150,0.45)"); core.addColorStop(1, "rgba(255,200,140,0)");
    g.globalAlpha = 1; g.fillStyle = core; g.fillRect(0, 0, S, S);
    // bandes de poussière : on retire de la lumière sur le bord intérieur des bras
    g.globalCompositeOperation = "destination-out";
    lanes.forEach(([R, b, f]) => { if (rnd() < 0.6) stamp(DARK, R * Math.cos(b * DEG) + gauss() * 0.05, R * Math.sin(b * DEG) + gauss() * 0.05, 3 + rnd() * 5, 0.22 * Math.min(1, f * 1.5)); });
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
    const tex = new THREE.CanvasTexture(cv);
    tex.anisotropy = 4;
    return tex;
  }
  {
    // un carré dans le plan galactique, centré sur le centre galactique
    const corner = (X, Y) => galXYZ((R0 - X) * KPC, Y * KPC, 0);
    const quad = [corner(-GL, -GL), corner(GL, -GL), corner(GL, GL), corner(-GL, GL)];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(12), 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: galaxyTexture(), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    mesh.renderOrder = -1;
    group.add(mesh); layers.push({ obj: mesh, real: quad, mode: "gal" });
  }
  // bord du disque : environ 100 000 al de diamètre
  const edge = [];
  for (let k = 0; k <= 200; k++) { const t = k / 200 * 2 * Math.PI; edge.push(galXYZ(R0 * KPC + 50000 * Math.cos(t), 50000 * Math.sin(t), 0)); }
  addLine(edge, 0x6f7fb8, 0.22, true, "gal");
  // notre course : autour du centre galactique vers le Cygne (l = 90°), et par rapport aux étoiles voisines vers Hercule (apex solaire)
  addLine([new THREE.Vector3(), gal(90, 0, 15000)], 0x9ff0d8, 0.6, true, "gal");
  const APEX = (() => { const a = 277 * DEG, d = 30 * DEG; /* RA 18 h 28 min, déclinaison +30° */ return new THREE.Vector3(Math.cos(d) * Math.cos(a), Math.sin(d), -Math.cos(d) * Math.sin(a)); })();
  addLine([new THREE.Vector3(), APEX.clone().multiplyScalar(60)], 0xffd27a, 0.55, true);

  // ---------- Étiquettes ----------
  const labelsEl = document.getElementById("labels");
  const labels = [];
  function lbl(text, real, show, cls = "", mode = "loc") {
    const el = document.createElement("div");
    el.className = "lbl sit " + cls; el.textContent = text; el.style.display = "none";
    labelsEl.appendChild(el);
    const z = { el, real, show, mode }; labels.push(z); return z;
  }
  // show(d) : d = distance de la caméra au Soleil (unités de carte) ; chaque étiquette a sa plage d'échelle
  const near = (a, b) => (d) => d > a && d < b;
  const GAL_D = 450; // au-delà de cette distance de la caméra au Soleil, on montre la galaxie entière plutôt que le voisinage
  lbl("Nuage interstellaire local", LIC_C.clone().add(gal(180, 40, 8)), near(25, 420), "top");
  lbl("Nuage G (Alpha du Centaure)", G_C.clone().add(gal(330, -30, 4)), near(25, 300), "top");
  lbl("Bulle locale", galXYZ(60, 420, 380), near(60, GAL_D), "top");
  ARMS.forEach(a => lbl(a.n, a.lblReal, near(GAL_D, 4000), a.local ? "arm local" : "arm", "gal"));
  lbl("Bord du disque galactique", galXYZ(R0 * KPC + 50000 * Math.cos(2.2), 50000 * Math.sin(2.2), 0), near(GAL_D, 4000), "", "gal");
  lbl("Notre course autour de la galaxie (230 km/s)", gal(90, 0, 15000), near(GAL_D, 4000), "motion", "gal");
  lbl("Apex solaire : vers Hercule (20 km/s)", APEX.clone().multiplyScalar(60), near(30, 400), "motion");
  const here = document.createElement("div");
  here.className = "lbl here"; here.textContent = "📍 Vous êtes ici"; here.style.display = "none";
  labelsEl.appendChild(here);

  relayout();
  // l'échelle (log ou réelle) change : on replace tout
  const _layout = window.layoutStars;
  if (typeof _layout === "function") { layoutStars = function () { _layout(); relayout(); }; }

  // ---------- Image par image ----------
  const tmp = new THREE.Vector3();
  function hideAll() { labels.forEach(z => { z.el.style.display = "none"; }); here.style.display = "none"; }
  function place(el, v) {
    tmp.copy(v).project(camera);
    if (tmp.z > 1 || Math.abs(tmp.x) > 1.1 || Math.abs(tmp.y) > 1.1) { el.style.display = "none"; return false; }
    el.style.display = "block";
    el.style.left = ((tmp.x + 1) / 2 * innerWidth) + "px";
    el.style.top = ((1 - tmp.y) / 2 * innerHeight) + "px";
    return true;
  }
  function frame() {
    const on = !!VIEW.cat.situation;
    group.visible = on;
    const sun = STARS[0].pos, d = camera.position.distanceTo(sun);
    // fondu entre le voisinage (de près) et la galaxie entière (de loin)
    const f = logScale ? THREE.MathUtils.smoothstep(d, GAL_D * 0.75, GAL_D * 1.25) : 1;
    layers.forEach(L => {
      const m = L.obj.material, w = L.mode === "gal" ? f : (logScale ? 1 - f : 1);
      if (m.userData.op === undefined) m.userData.op = m.opacity;
      m.opacity = m.userData.op * w;
      L.obj.visible = w > 0.01;
    });
    // près du Soleil, on peut s'approcher assez pour voir la Terre et la Lune, ou les lunes de Jupiter
    const td = controls.target.distanceTo(sun);
    controls.minDistance = td < 4 ? 0.004 : 2;
    const cd = camera.position.distanceTo(controls.target), nn = THREE.MathUtils.clamp(cd * 0.02, 1e-4, 0.05);
    if (Math.abs(nn - camera.near) / camera.near > 0.25) { camera.near = nn; camera.updateProjectionMatrix(); }
    if (!on || VIEW.labels === "aucun") { hideAll(); return; }
    labels.forEach(z => { if (!z.show(d)) z.el.style.display = "none"; else place(z.el, z.pos); });
    // « Vous êtes ici » : sur la Terre en vue du Système solaire, sur le Soleil de plus loin
    const b = Solar.near && Solar.body && Solar.body("Terre");
    if (place(here, b ? b.map : sun)) here.style.top = (parseFloat(here.style.top) + 16) + "px"; // sous le nom de l'astre
    here.textContent = b ? "📍 Vous êtes ici" : "📍 Vous êtes ici (Soleil)";
  }
  const _up = window.updateProbes;
  window.updateProbes = function () { if (_up) _up(); frame(); };
  // cockpit et vue rapprochée : la boucle de la carte ne tourne plus, on masque nos étiquettes
  const _hide = window.Solar && Solar.hideLabels;
  if (window.Solar) Solar.hideLabels = () => { if (_hide) _hide(); hideAll(); group.visible = false; };
  (function watch() {
    requestAnimationFrame(watch);
    if ((window.Closeup && Closeup.active) || (window.Sky && Sky.cockpit)) { hideAll(); group.visible = false; }
  })();

  // ---------- Panneau « Où sommes-nous ? » ----------
  const box = document.getElementById("where"), body = document.getElementById("whBody");
  const AU_KM_ = 1.495978707e8;
  const fmtMkm = (au) => `${fmtNum(au * AU_KM_ / 1e6, 1)} millions de km`;
  function nearestPlanet() {
    let best = null;
    Solar.planetNames().forEach(n => { if (n === "Terre") return; const b = Solar.body(n); const d = Solar.earth().distanceTo(b.real.clone().multiplyScalar(63241.077)); if (!best || d < best.d) best = { n, d }; });
    return best;
  }
  // vue d'en haut : la caméra regarde la cible depuis une direction donnée (repère galactique), à une distance donnée
  function lookFrom(target, dir, dist) {
    stopTrip();
    camAnim = { t0: performance.now(), dur: 1500, fromT: controls.target.clone(), toT: target.clone(), fromP: camera.position.clone(), toP: target.clone().add(dir.clone().normalize().multiplyScalar(dist)) };
  }
  const NGP = () => galXYZ(-0.35, 0.25, 1); // presque à la verticale du plan galactique, un peu incliné
  const look = {
    terre: () => Solar.focus("Terre", 0.09),
    lune: () => Solar.focus("Terre", 0.05),
    sys: () => { stopTrip(); viewSystem(0, 6.5); },
    oort: () => { stopTrip(); viewSystem(0, 11); },
    nuages: () => lookFrom(scenePos(LIC_C.clone().multiplyScalar(0.35)), galXYZ(-0.2, 0.3, 1), 120),
    bulle: () => lookFrom(STARS[0].pos, galXYZ(0.3, 1, 0.45), 400),
    bras: () => lookFrom(STARS[0].pos, NGP(), 650),
    galaxie: () => lookFrom(toScene(galXYZ(GC_LY * 0.75, 0, 0), "gal"), NGP(), 1000),
    groupe: () => focusOn(STARS[0].pos, 900),
  };
  function render() {
    const ready = window.Solar && Solar.ready;
    const e = ready ? Solar.earth().length() : 1, np = ready ? nearestPlanet() : null;
    const v1 = ready && Solar.body("Voyager 1"), v1au = v1 ? v1.real.length() * 63241.077 : 0;
    const rows = [
      ["terre", "🌍", "La Terre", `Troisième planète en partant du Soleil, à ${fmtMkm(e)} de lui ${simDay()}. Elle file sur son orbite à 30 km/s (107 000 km/h).${np ? ` Planète la plus proche ${simDay()} : ${np.n}, à ${fmtMkm(np.d)}.` : ""}`],
      ["lune", "🌙", "La Lune et l'espace proche", "La Lune, à 384 400 km en moyenne (1,3 seconde-lumière). Les points de Lagrange L1 et L2, à 1,5 million de km, accueillent SOHO et le télescope James Webb. Kamoʻoalewa, un petit astéroïde, accompagne la Terre autour du Soleil."],
      ["sys", "☀︎", "Le Système solaire", `Le Soleil, 8 planètes et plus de 400 lunes connues, la ceinture d'astéroïdes, les troyens de Jupiter, la ceinture de Kuiper. Le vent solaire s'arrête à l'héliopause, vers 120 ua, que Voyager 1 a franchie en 2012 : elle est aujourd'hui à ${v1au ? fmtNum(v1au, 1) : "170"} ua.`],
      ["oort", "☄️", "Le nuage d'Oort", "Un immense réservoir de comètes, peut-être des centaines de milliards, de 2 000 ua jusqu'à environ 100 000 ua (1,6 année-lumière) : la limite de l'influence du Soleil. Personne ne l'a encore vu directement."],
      ["nuages", "🌫", "Les nuages interstellaires locaux", "Le Soleil traverse un nuage de gaz ténu, le Nuage interstellaire local (environ 7 000 degrés, mais à peine 0,3 atome par cm³), dont il est tout près du bord. Il passera dans le nuage G, celui d'Alpha du Centaure, d'ici quelques milliers d'années. L'étoile la plus proche, Proxima du Centaure, est à 4,24 années-lumière."],
      ["bulle", "🫧", "La Bulle locale", "Une cavité de gaz très chaud et presque vide d'environ 1 000 années-lumière, creusée par une quinzaine de supernovas depuis 14 millions d'années. Le Soleil est près de son centre ; les régions où naissent les étoiles proches (Orion, Taureau, Ophiuchus…) se trouvent sur sa paroi."],
      ["bras", "🌀", "Le bras d'Orion", "Un petit bras de la Voie lactée, entre le bras du Sagittaire, côté centre, et le bras de Persée, côté extérieur. La nébuleuse d'Orion et la plupart des étoiles visibles à l'œil nu en font partie."],
      ["galaxie", "🌌", "La Voie lactée", "Une galaxie spirale barrée d'environ 100 000 années-lumière, 100 à 400 milliards d'étoiles. Nous sommes à 26 700 années-lumière de son centre, où se cache Sagittarius A*, un trou noir de 4 millions de masses solaires. Le Soleil en fait le tour à 230 km/s, en environ 230 millions d'années, en direction du Cygne."],
      ["groupe", "✨", "Le Groupe local", "Plus de 80 galaxies sur une dizaine de millions d'années-lumière, dominées par la Voie lactée et Andromède (2,5 millions d'al), avec le Triangle et les Nuages de Magellan."],
      [null, "🕸", "Laniakea", "Notre superamas : environ 100 000 galaxies sur 520 millions d'années-lumière, dont l'amas de la Vierge. Au-delà, l'Univers observable mesure environ 93 milliards d'années-lumière de diamètre. Trop loin pour la carte."],
    ];
    body.innerHTML = `<p class="whintro">Notre adresse dans l'Univers, de la plus proche à la plus vaste. Touchez une ligne pour la voir sur la carte.</p>` +
      rows.map(([k, ic, t, txt], i) => `<button class="orow wrap whrow${k ? "" : " static"}" ${k ? `data-wh="${k}"` : ""}><span class="aicon">${ic}</span><span class="on"><b>${esc(t)}</b><small>${esc(txt)}</small></span>${k ? `<span class="od">Voir ›</span>` : ""}</button>`).join("") +
      `<p class="src">Nuages interstellaires : formes approchées (Redfield et Linsky, 2008). Bulle locale : Zucker et al. (Nature, 2022). Bras spiraux : Reid et al. (2019), face cachée extrapolée. Centre galactique : collaboration GRAVITY (2019). Lunes et astéroïdes : JPL Horizons (NASA).</p>`;
  }
  function open() { box.hidden = false; document.body.classList.add("tonight-open"); if (window.Tonight) Tonight.close(); if (window.Info) Info.close(); render(); }
  function close() { box.hidden = true; document.body.classList.remove("tonight-open"); }
  document.getElementById("btnWhere").onclick = () => box.hidden ? open() : close();
  document.getElementById("whClose").onclick = close;
  box.addEventListener("click", e => {
    const r = e.target.closest("[data-wh]");
    if (!r) return;
    if (!VIEW.cat.situation) { VIEW.cat.situation = 1; if (window.View && View.refresh) View.refresh(); }
    look[r.dataset.wh]();
    if (innerWidth <= 640) close();
  });
  addEventListener("keydown", e => { if (e.key === "Escape" && !box.hidden) close(); });
  Sit.open = open; Sit.close = close;
})();
