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
  // Bras spiraux : quatre bras symétriques en spirale logarithmique (pas de 12,5°), comme sur l'illustration NASA/JPL-Caltech
  // (R. Hurt) : deux bras majeurs, Écu-Croix-Centaure et Persée, et deux mineurs, Sagittaire-Carène et Règle (qui devient le
  // bras extérieur après un tour). Leurs rayons dans la direction du Soleil sont calés sur les mesures de parallaxe de masers
  // de Reid et al. (2019) ; le bras d'Orion suit leur modèle. La face cachée, derrière le centre, est extrapolée.
  const KPC = 3261.56, R0 = 8.178; // distance du centre : collaboration GRAVITY (2019)
  const PITCH = 12.5, TP = Math.tan(PITCH * DEG);
  const span = (r0) => [-Math.log(17 / r0) / TP / DEG, Math.log(r0 / 2.9) / TP / DEG]; // azimuts où le bras va de 17 à 2,9 kpc
  const arm4 = (n, r0, c, major) => { const [b0, b1] = span(r0); return { n, bk: 0, rk: r0, p1: PITCH, p2: PITCH, b0, b1, c, major }; };
  const ARMS = [
    arm4("Bras de Persée", 10.07, 0xb8c8ff, true),
    arm4("Bras du Sagittaire-Carène", 6.95, 0xb8c8ff, false),
    arm4("Bras de l'Écu-Croix-Centaure", 5.3, 0x9fb8ff, true),
    arm4("Bras de la Règle", 3.85, 0x8fa8ff, false),
    { n: "Bras d'Orion (le nôtre)", bk: 9, rk: 8.26, p1: 11.4, p2: 11.4, b0: -25, b1: 45, c: 0x9ff0d8, local: true },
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
    const lb = { "Bras de Persée": -40, "Bras du Sagittaire-Carène": 40, "Bras de l'Écu-Croix-Centaure": -170, "Bras de la Règle": -60 }[a.n] ?? 14;
    a.lblReal = armXYZ(armR(a, lb), lb);
    if (a.n === "Bras de la Règle") a.lblOuter = armXYZ(armR(a, -330), -330); // un tour plus loin, il devient le bras extérieur
  });
  // le bulbe et la barre centrale (environ 10 000 al, inclinée d'environ 30° sur la direction du Soleil)
  const bulge = [];
  for (let k = 0; k < 1500; k++) {
    const t = gauss() * 1.6, w = gauss() * 0.45, ang = 30 * DEG;
    const x = t * Math.cos(ang) - w * Math.sin(ang), y = t * Math.sin(ang) + w * Math.cos(ang);
    bulge.push(galXYZ(R0 * KPC - x * KPC, y * KPC, gauss() * 0.4 * KPC));
  }
  addPoints(bulge, 0xffe0b0, 1.3, 0.25, "gal");
  // ---------- La Voie lactée, dessinée par un shader ----------
  // Inspirée de l'illustration NASA/JPL-Caltech/R. Hurt (programme Spitzer) : une grande barre dorée de vieilles étoiles,
  // deux bras majeurs (Écu-Croix-Centaure et Persée) qui partent de ses extrémités, des bras mineurs plus pâles
  // (Règle, Sagittaire-Carène, bras extérieur), notre petit bras d'Orion, les deux bras de 3 kpc autour de la barre,
  // des bandes de poussière filamenteuses sur le bord intérieur des bras, des nébuleuses roses et des amas bleus.
  // La géométrie des bras est celle du modèle de Reid et al. (2019) ; les détails (poussière, nébuleuses) sont décoratifs.
  // Plusieurs couches empilées donnent son épaisseur au disque et un bulbe visible de profil.
  const GL = 19; // demi-côté du carré dessiné, en kpc
  const GAL_ARMS = ARMS.map(a => ({ b0: a.b0, b1: a.b1, w: a.local ? 0.2 : a.major ? 0.45 : 0.32, s: a.local ? 0.4 : a.major ? 1.0 : 0.55,
    bk: a.bk, rk: a.rk, t1: Math.tan(a.p1 * DEG), t2: Math.tan(a.p2 * DEG) }));
  while (GAL_ARMS.length < 6) GAL_ARMS.push({ b0: 0, b1: -1, w: 1, s: 0, bk: 0, rk: 1, t1: 0, t2: 0 });
  const galUniforms = {
    uOpacity: { value: 1 }, uLayer: { value: 0 },
    uArmA: { value: GAL_ARMS.map(g => new THREE.Vector4(g.bk, g.rk, g.t1, g.t2)) },
    uArmB: { value: GAL_ARMS.map(g => new THREE.Vector4(g.b0, g.b1, g.w, g.s)) },
  };
  const GAL_VS = `
    varying vec2 vP;
    void main() { vP = (uv * 2.0 - 1.0) * ${GL.toFixed(1)}; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const GAL_FS = `
    precision highp float;
    varying vec2 vP;
    uniform float uOpacity, uLayer;
    uniform vec4 uArmA[6], uArmB[6];
    const float DEG = 0.017453293;
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int k = 0; k < 5; k++) { s += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
    // rayon d'un bras à l'azimut b (degrés), spirale logarithmique avec un coude en bk (Reid et al. 2019)
    float armRad(vec4 A, float b) { return A.y * exp(-(b - A.x) * DEG * (b < A.x ? A.z : A.w)); }
    void main() {
      float R = length(vP);
      if (R > 18.5) discard;
      // coordonnées légèrement déformées par un bruit : les bras ondulent et s'effilochent, comme de vrais bras
      vec2 wp = vP + (vec2(fbm(vP * 0.45), fbm(vP * 0.45 + 5.3)) - 0.5) * 1.3;
      float Rw = length(wp);
      float beta = degrees(atan(wp.y, wp.x));
      float z = abs(uLayer);
      // ---- vieilles étoiles : disque, bulbe et barre (inclinée de 30° sur la direction du Soleil) ----
      float c = cos(0.5236), s = sin(0.5236);
      vec2 q = vec2(c * vP.x + s * vP.y, -s * vP.x + c * vP.y);
      float bar = exp(-pow(q.x / 4.3, 2.0) - pow(q.y / 0.95, 2.0)) * exp(-pow(z / 0.45, 2.0));
      float bulge = exp(-R * R / 0.45) * exp(-pow(z / 0.6, 2.0));
      float disk = exp(-R / 3.3) * smoothstep(17.5, 11.0, R) * exp(-z / 0.22) * (0.75 + 0.5 * fbm(vP * 1.1 + 2.0));
      // anneau des bras de 3 kpc autour de la barre
      float ring = exp(-pow((length(vec2(q.x / 1.45, q.y)) - 3.1) / 0.35, 2.0)) * exp(-z / 0.15);
      // ---- bras : étoiles jeunes ----
      float arms = 0.0, dust = 0.0, armNear = 0.0, halo = 0.0;
      for (int k = 0; k < 6; k++) {
        vec4 A = uArmA[k], B = uArmB[k];
        for (int n = -2; n <= 2; n++) {
          float b = beta + 360.0 * float(n);
          if (b < B.x || b > B.y) continue;
          float ra = armRad(A, b);
          float w = B.z * (0.75 + 0.03 * ra) * (0.7 + 0.7 * fbm(wp * 0.8 + float(k)));
          float d = Rw - ra;
          float fade = smoothstep(B.x, B.x + 25.0, b) * smoothstep(B.y, B.y - 45.0, b) * smoothstep(17.0, 12.0, ra) * smoothstep(1.8, 3.2, ra);
          float g = exp(-d * d / (w * w)) * fade;
          arms += B.w * g;
          // lueur large autour du bras : les vieilles étoiles et les éperons remplissent l'espace entre les bras
          float dw = d / (2.8 * w);
          halo += B.w * exp(-dw * dw) * fade;
          armNear = max(armNear, g * B.w);
          // poussière : sur le bord intérieur du bras (côté centre), en filaments
          float dd = (d + 0.75 * w) / (0.35 * w);
          dust += exp(-dd * dd) * fade * (0.55 + 0.6 * B.w);
        }
      }
      float clump = fbm(vP * 1.6) ; float fine = fbm(vP * 5.0 + 3.0);
      arms *= 0.2 + 1.7 * clump * clump * (0.6 + 0.8 * fine);
      // éperons et plumes : stries de bruit étirées le long de la rotation
      vec2 sp = vec2(Rw * 3.2, beta * DEG * 2.2);
      float feather = smoothstep(0.45, 0.8, fbm(sp + vec2(fbm(vP * 0.9) * 2.0, 0.0)));
      halo *= (0.35 + 0.9 * feather) * (0.6 + 0.6 * fine);
      // poussière filamenteuse diffuse dans le disque
      float fil = smoothstep(0.58, 0.85, fbm(vP * 2.4 + vec2(7.0, 2.0))) * smoothstep(13.0, 5.0, R) * smoothstep(1.5, 4.0, R) * 0.5;
      float dustAll = clamp((dust * (0.5 + 0.9 * fbm(vP * 4.0 + 11.0)) + fil) * exp(-z / 0.12), 0.0, 0.92);
      // ---- nébuleuses roses et amas bleus, le long des bras ----
      vec2 cell = floor(vP / 0.22), f = fract(vP / 0.22) - 0.5;
      float h = hash(cell), h2 = hash(cell + 31.7);
      vec2 o = vec2(hash(cell + 7.0), hash(cell + 13.0)) - 0.5;
      float spot = exp(-dot(f - o * 0.6, f - o * 0.6) / (0.012 + 0.02 * h2));
      float hii = spot * step(0.72, h) * smoothstep(0.15, 0.6, armNear) * exp(-z / 0.1);
      float clus = spot * step(0.7, h2) * step(h, 0.5) * smoothstep(0.1, 0.5, armNear) * exp(-z / 0.1);
      float spark = pow(hash(floor(vP * 90.0)), 40.0) * (0.25 + armNear) * exp(-z / 0.2);
      // ---- couleur ----
      vec3 col = vec3(1.0, 0.78, 0.5) * (bar * 0.75 + bulge * 0.8)
               + vec3(0.95, 0.85, 0.72) * disk * 0.75
               + vec3(1.0, 0.82, 0.65) * ring * 0.45
               + vec3(0.6, 0.74, 1.0) * arms * 0.7
               + vec3(0.62, 0.7, 0.92) * halo * 0.16
               + vec3(1.0, 0.32, 0.55) * hii * 2.6
               + vec3(0.7, 0.85, 1.0) * clus * 1.1
               + vec3(0.9, 0.95, 1.0) * spark;
      col *= 1.0 - dustAll * vec3(0.95, 1.0, 1.05);
      col = 1.0 - exp(-col * 0.9); // exposition douce
      col *= smoothstep(18.5, 15.5, R);
      gl_FragColor = vec4(col * uOpacity, 1.0);
    }`;
  const GAL_LAYERS = [0, 0.12, -0.12, 0.28, -0.28, 0.5, -0.5];
  {
    const corner = (X, Y, Z) => galXYZ((R0 - X) * KPC, Y * KPC, Z * KPC);
    GAL_LAYERS.forEach((zk, i) => {
      const quad = [corner(-GL, -GL, zk), corner(GL, -GL, zk), corner(GL, GL, zk), corner(-GL, GL, zk)];
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(12), 3));
      geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
      geo.setIndex([0, 1, 2, 0, 2, 3]);
      const u = THREE.UniformsUtils.clone(galUniforms);
      u.uLayer.value = zk;
      const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: GAL_VS, fragmentShader: GAL_FS, transparent: true,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      // la couche centrale porte l'essentiel ; les autres ajoutent l'épaisseur (vue de profil) sans trop éclaircir la vue de dessus
      mat.opacity = i === 0 ? 1 : 0.15;
      Object.defineProperty(mat, "opacity", { get() { return this._op; }, set(v) { this._op = v; u.uOpacity.value = v; } });
      mat.opacity = i === 0 ? 1 : 0.15;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.renderOrder = -1;
      group.add(mesh); layers.push({ obj: mesh, real: quad, mode: "gal" });
      Sit.galMeshes = (Sit.galMeshes || []).concat(mesh);
    });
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
    el.dataset.key = "lieu:" + text; // fiche « repère » (descriptions.js)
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
  ARMS.forEach(a => { if (a.lblOuter) lbl("Bras extérieur", a.lblOuter, near(GAL_D, 4000), "arm", "gal"); });
  lbl("Bord du disque galactique", galXYZ(R0 * KPC + 50000 * Math.cos(2.2), 50000 * Math.sin(2.2), 0), near(GAL_D, 4000), "", "gal");
  lbl("Notre course autour de la galaxie (230 km/s)", gal(90, 0, 15000), near(GAL_D, 4000), "motion", "gal");
  lbl("Apex solaire : vers Hercule (20 km/s)", APEX.clone().multiplyScalar(60), near(30, 400), "motion");
  const here = document.createElement("div");
  here.className = "lbl here"; here.textContent = "📍 Vous êtes ici"; here.style.display = "none"; here.dataset.key = "lieu:Vous êtes ici";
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
      L.obj.visible = w > 0.01 && !(Sit.isoGal && !(Sit.galMeshes || []).includes(L.obj));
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
      ["nuages", "🌫", "Les nuages interstellaires locaux", "Le Soleil traverse un nuage de gaz ténu, le Nuage interstellaire local (environ 7 000 degrés, mais à peine 0,3 atome par cm³), dont il est tout près du bord. Les premières cartes de la sonde IMAP (décembre 2026) indiquent même qu'il se trouve déjà là où ce nuage chevauche le nuage G, celui d'Alpha du Centaure, dans lequel il entrera complètement d'ici quelques milliers d'années. L'étoile la plus proche, Proxima du Centaure, est à 4,24 années-lumière."],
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
