// Voyage stellaire : vue rapprochée du Système solaire.
// On s'approche d'une planète, de la Lune ou du Soleil, à leur vraie taille et à leur vraie position du jour (ou de la date
// choisie), éclairés par le Soleil : on voit leurs phases. On peut aussi se placer sur un astre et regarder un autre,
// par exemple la Lune depuis la Terre, avec sa vraie taille apparente, et zoomer comme avec des jumelles.
// Rendu en deux couches : le vrai ciel étoilé (sky.js), puis les astres proches dans une scène locale en milliers de km.
(function () {
  const DEG = Math.PI / 180, AU = 149597.87; // 1 unité = 1 000 km
  const AU_LY = 1 / 63241.077;
  // rayons (km), pôle nord (ascension droite, déclinaison en degrés, IAU), aspect
  const BODIES = {
    "Soleil": { r: 696000, pole: [286.13, 63.87] },
    "Mercure": { r: 2440, pole: [281.01, 61.42] },
    "Vénus": { r: 6052, pole: [272.76, 67.16] },
    "Terre": { r: 6371, pole: [0, 90] },
    "Lune": { r: 1737, pole: [269.99, 66.54] },
    "Mars": { r: 3390, pole: [317.68, 52.89] },
    "Jupiter": { r: 69911, pole: [268.06, 64.5] },
    "Saturne": { r: 58232, pole: [40.59, 83.54], ring: [74658, 136775] },
    "Uranus": { r: 25362, pole: [257.31, -15.18] },
    "Neptune": { r: 24622, pole: [299.36, 43.46] },
    "Pluton": { r: 1188, pole: [132.99, -6.16] },
    "Cérès": { r: 470, pole: [291.42, 66.76] },
  };
  const NAMES = Object.keys(BODIES);
  const DE = { Soleil: "du Soleil", Mercure: "de Mercure", Vénus: "de Vénus", Terre: "de la Terre", Lune: "de la Lune", Mars: "de Mars", Jupiter: "de Jupiter", Saturne: "de Saturne", Uranus: "d'Uranus", Neptune: "de Neptune", Pluton: "de Pluton", Cérès: "de Cérès" };
  const LE = { Soleil: "le Soleil", Terre: "la Terre", Lune: "la Lune", Vénus: "Vénus" };
  const le = (n) => LE[n] || n;
  const cap = (t) => t[0].toUpperCase() + t.slice(1);

  // ---------- Textures procédurales (équirectangulaires) ----------
  function hash(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function vnoise(x, y, s, px) { // périodique en x (px cellules)
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const m = (k) => ((k % px) + px) % px;
    const a = hash(m(xi), yi, s), b = hash(m(xi + 1), yi, s), c = hash(m(xi), yi + 1, s), d = hash(m(xi + 1), yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, s, oct = 5, px = 8) { let f = 0, a = 0.5, fr = 1; for (let k = 0; k < oct; k++) { f += a * vnoise(x * fr, y * fr, s + k * 13, px * fr); a *= 0.5; fr *= 2; } return f; }
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // f(lon, lat) en degrés -> [r, g, b] 0..255 ; u = longitude, v = latitude
  function equiTex(f, W = 512) {
    const H = W / 2, c = document.createElement("canvas"); c.width = W; c.height = H;
    const g = c.getContext("2d"), img = g.createImageData(W, H), d = img.data;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const col = f(i / W, j / H, (i / W) * 360 - 180, 90 - (j / H) * 180), k = (j * W + i) * 4;
      d[k] = col[0]; d[k + 1] = col[1]; d[k + 2] = col[2]; d[k + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
  }
  const lerp = (a, b, t) => a.map((x, k) => x + (b[k] - x) * t);
  const spot = (lon, lat, lon0, lat0, r) => { const dl = Math.min(Math.abs(lon - lon0), 360 - Math.abs(lon - lon0)) * Math.cos(lat * DEG); return Math.exp(-((dl * dl + (lat - lat0) ** 2) / (r * r))); };
  // la Lune : mers sombres à leur vraie place (face visible centrée sur la longitude 0), cratère Tycho et ses rayons
  const MARIA = [[-16, 33, 13], [17, 28, 8], [31, 8, 10], [59, 17, 6], [51, -8, 7], [-17, -21, 9], [-50, 15, 20], [-60, 0, 14], [35, -15, 5], [-39, -24, 5], [3, 10, 8], [26, 47, 6], [-30, 52, 10]];
  const TEX = {
    "Lune": () => equiTex((u, v, lon, lat) => {
      const n = fbm(u * 8, v * 4, 1, 6, 8), cr = fbm(u * 32, v * 16, 2, 4, 32);
      let mare = 0; MARIA.forEach(([l0, b0, r]) => { mare = Math.max(mare, spot(lon, lat, l0, b0, r) * (0.8 + 0.4 * n)); });
      const tycho = spot(lon, lat, -11, -43, 1.6), ray = spot(lon, lat, -11, -43, 25) * sm(0.62, 0.75, fbm(Math.atan2(lat + 43, lon + 11) * 3 + 10, 0.5, 3, 3, 64)) * 0.5;
      const b = 170 + 50 * (n - 0.5) + 35 * (cr - 0.5) - 85 * sm(0.35, 0.75, mare) + 70 * tycho + 45 * ray;
      return [b, b * 0.98, b * 0.95];
    }),
    "Mercure": () => equiTex((u, v) => { const n = fbm(u * 10, v * 5, 3, 6, 10), cr = fbm(u * 40, v * 20, 4, 3, 40); const b = 140 + 60 * (n - 0.5) + 40 * (cr - 0.5); return [b * 1.02, b * 0.95, b * 0.88]; }),
    "Vénus": () => equiTex((u, v, lon, lat) => { const n = fbm(u * 6 + lat * 0.02, v * 8, 5, 5, 6); const b = 0.88 + 0.12 * n + 0.04 * Math.sin(lat * 0.2 + n * 6); return [240 * b, 220 * b, 170 * b]; }),
    "Terre": () => equiTex((u, v, lon, lat) => {
      // aspect schématique : océans, terres, banquises et nuages (pas une vraie carte)
      const land = fbm(u * 5, v * 2.5, 6, 6, 5), cl = fbm(u * 9 + 3, v * 6, 7, 6, 9), ice = sm(62, 72, Math.abs(lat));
      let c = land > 0.56 ? lerp([70, 110, 60], [150, 130, 90], sm(0.56, 0.7, land)) : lerp([10, 40, 110], [20, 70, 140], land);
      if (land > 0.56 && Math.abs(lat) < 35 && Math.abs(lat) > 12) c = lerp(c, [200, 170, 120], 0.5);
      c = lerp(c, [240, 245, 250], ice);
      const cloud = sm(0.5, 0.72, cl) * (0.6 + 0.4 * sm(0, 50, Math.abs(Math.abs(lat) - 5)));
      return lerp(c, [245, 248, 252], cloud * 0.85);
    }),
    "Mars": () => equiTex((u, v, lon, lat) => {
      const n = fbm(u * 8, v * 4, 8, 6, 8), dk = fbm(u * 4, v * 2, 9, 4, 4);
      let c = lerp([200, 110, 60], [150, 75, 45], sm(0.45, 0.65, dk));
      c = c.map(x => x * (0.85 + 0.3 * n));
      return lerp(c, [245, 240, 235], sm(78, 84, Math.abs(lat)));
    }),
    "Jupiter": () => equiTex((u, v, lon, lat) => {
      const w = fbm(u * 16, v * 40, 10, 5, 16) - 0.5, y = lat + 2.2 * w;
      // ceintures sombres (NEB, SEB, NTB, STB…) et zones claires, d'après les latitudes observées
      const BELTS = [[15, 6, 0.75], [-14, 6, 0.7], [27, 3, 0.45], [-28, 3, 0.4], [37, 3, 0.3], [-38, 3, 0.3], [47, 3, 0.25], [-47, 3, 0.25]];
      let belt = 0; BELTS.forEach(([c0, hw, k]) => { belt = Math.max(belt, k * sm(hw + 1.5, hw - 1.5, Math.abs(y - c0))); });
      let c = lerp([238, 228, 210], [165, 112, 78], belt * (0.85 + 0.3 * fbm(u * 24, v * 12, 16, 3, 24)));
      c = c.map(x => x * (0.9 + 0.2 * fbm(u * 30, v * 15, 11, 3, 30)));
      const grs = spot(lon, lat * 1.6, 40, -36, 7) * (0.8 + 0.2 * w);
      c = lerp(c, [200, 95, 65], Math.min(1, grs * 1.4));
      return lerp(c, [150, 140, 130], sm(55, 80, Math.abs(lat)) * 0.6);
    }),
    "Saturne": () => equiTex((u, v, lon, lat) => {
      const w = fbm(u * 8, v * 20, 12, 4, 8) - 0.5, band = Math.sin((lat + 3 * w) * 0.25) * 0.5 + 0.5;
      const c = lerp([200, 170, 115], [235, 215, 165], band);
      return lerp(c, [150, 160, 160], sm(65, 85, Math.abs(lat)) * 0.6);
    }),
    "Uranus": () => equiTex((u, v, lon, lat) => { const b = 0.94 + 0.06 * Math.sin(lat * 0.15); return [170 * b, 225 * b, 230 * b]; }),
    "Neptune": () => equiTex((u, v, lon, lat) => { const w = fbm(u * 8, v * 16, 13, 4, 8); const b = 0.85 + 0.15 * Math.sin(lat * 0.2 + w * 4); const c = [60 * b, 100 * b, 220 * b]; return lerp(c, [30, 40, 120], spot(lon, lat, -60, -20, 6)); }),
    "Pluton": () => equiTex((u, v, lon, lat) => { const n = fbm(u * 8, v * 4, 14, 5, 8); let c = lerp([150, 110, 80], [225, 205, 185], n); return lerp(c, [240, 230, 220], spot(lon, lat, 175, 20, 25)); }),
    "Cérès": () => equiTex((u, v, lon, lat) => { const n = fbm(u * 10, v * 5, 15, 5, 10); const b = 95 + 50 * n + 150 * spot(lon, lat, -120, 20, 1.5); return [b, b, b * 0.97]; }),
  };

  // vraies cartes de la Terre et de la Lune (NASA, distribuées avec les exemples de three.js), si on est en ligne
  const REAL = {
    "Terre": "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r128/examples/textures/planets/earth_atmos_2048.jpg",
    "Lune": "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r128/examples/textures/planets/moon_1024.jpg",
  };
  function realTex(n, mat) {
    if (!REAL[n]) return;
    new THREE.TextureLoader().load(REAL[n], t => { t.anisotropy = 4; mat.map = t; mat.needsUpdate = true; }, undefined, () => {});
  }

  // ---------- Scène locale ----------
  const scene3 = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.001, 2e7);
  const skyCam = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 1e-3, 1e9);
  const sunLight = new THREE.PointLight(0xffffff, 1.5, 0, 0);
  scene3.add(sunLight, new THREE.AmbientLight(0x223040, 0.12));
  const meshes = {};
  let built = false;
  function poleQuat(ra, dec) {
    const a = ra * DEG, d = dec * DEG;
    const p = new THREE.Vector3(Math.cos(d) * Math.cos(a), Math.sin(d), -Math.cos(d) * Math.sin(a));
    return new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), p);
  }
  function glowTex() {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d"), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,250,235,1)"); gr.addColorStop(0.25, "rgba(255,235,190,0.5)"); gr.addColorStop(0.5, "rgba(255,210,150,0.12)"); gr.addColorStop(1, "rgba(255,200,140,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
  }
  function build() {
    built = true;
    const dotTex = glowTex();
    NAMES.forEach(n => {
      const b = BODIES[n], R = b.r / 1000;
      let mat;
      if (n === "Soleil") mat = new THREE.MeshBasicMaterial({ color: 0xfff4dc });
      else { mat = new THREE.MeshStandardMaterial({ map: TEX[n](), roughness: 1, metalness: 0 }); realTex(n, mat); }
      const m = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), mat);
      m.quaternion.copy(poleQuat(b.pole[0], b.pole[1]));
      if (b.ring) {
        const rg = new THREE.RingGeometry(b.ring[0] / 1000, b.ring[1] / 1000, 160, 1);
        // texture radiale des anneaux : anneaux C, B (brillant), division de Cassini, A
        const c = document.createElement("canvas"); c.width = 512; c.height = 4; const g = c.getContext("2d");
        for (let i = 0; i < 512; i++) {
          const r = b.ring[0] + (b.ring[1] - b.ring[0]) * i / 511;
          let a = r < 92000 ? 0.25 : r < 117580 ? 0.85 : r < 122170 ? 0.06 : r < 133400 ? 0.6 : r < 133800 ? 0.1 : 0.5;
          a *= 0.85 + 0.15 * Math.sin(i * 1.7) * Math.sin(i * 0.37);
          g.fillStyle = `rgba(${r < 92000 ? "170,160,145" : "225,205,170"},${a})`; g.fillRect(i, 0, 1, 4);
        }
        const rt = new THREE.CanvasTexture(c);
        const uv = rg.attributes.uv, pos = rg.attributes.position;
        for (let k = 0; k < uv.count; k++) { const r = Math.hypot(pos.getX(k), pos.getY(k)); uv.setXY(k, (r - b.ring[0] / 1000) / ((b.ring[1] - b.ring[0]) / 1000), 0.5); }
        const ring = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ map: rt, color: 0xd8d0c0, transparent: true, side: THREE.DoubleSide, depthWrite: false })); // glace diffusante : visible même éclairée de biais
        ring.rotation.x = -Math.PI / 2; // dans le plan équatorial de la planète
        m.add(ring);
      }
      // point lumineux quand l'astre est trop petit pour être vu en disque
      const dot = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: n === "Soleil" ? 0xfff0d0 : 0xffffff, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }));
      scene3.add(m, dot);
      const el = document.createElement("div"); el.className = "lbl cu"; el.textContent = n; el.style.display = "none";
      el.addEventListener("click", () => { if (active) go(n, mode === "from" ? from : null); });
      labelsEl.appendChild(el);
      meshes[n] = { m, dot, R, el, pos: new THREE.Vector3() };
    });
    // couronne du Soleil
    meshes.Soleil.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: 0xffe6b0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 }));
    meshes.Soleil.glow.scale.setScalar(696 * 7);
    scene3.add(meshes.Soleil.glow);
  }

  // positions (unités locales, origine au Soleil) pour la date de la carte
  function computePositions() {
    const objs = Solar.objects(), ms = simNow();
    NAMES.forEach(n => {
      if (n === "Soleil") { meshes[n].pos.set(0, 0, 0); return; }
      if (n === "Lune") return;
      const it = objs.find(x => x.o.n === n);
      if (it) meshes[n].pos.copy(it.o.pos).multiplyScalar(AU);
    });
    // la Lune : position géocentrique réelle (théorie de « Ce soir »)
    const mi = Tonight.moonInfo(ms), a = mi.ra * DEG, d = mi.dec * DEG;
    meshes.Lune.pos.set(Math.cos(d) * Math.cos(a), Math.sin(d), -Math.cos(d) * Math.sin(a)).multiplyScalar(mi.km / 1000).add(meshes.Terre.pos);
    // la Terre tourne : le méridien de Greenwich pointe vers l'ascension droite égale au temps sidéral
    const gmst = (280.46061837 + 360.98564736629 * (ms / 864e5 + 2440587.5 - 2451545)) % 360;
    meshes.Terre.m.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), gmst * DEG);
    // rotation synchrone : la Lune montre toujours la même face à la Terre
    const toE = meshes.Terre.pos.clone().sub(meshes.Lune.pos).normalize();
    const L = meshes.Lune.m, q = poleQuat(269.99, 66.54);
    const front = new THREE.Vector3(1, 0, 0).applyQuaternion(q); // longitude 0 de la texture = +x local de la sphère
    const pole = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
    const proj = toE.clone().sub(pole.clone().multiplyScalar(toE.dot(pole))).normalize();
    const ang = Math.atan2(front.clone().cross(proj).dot(pole), front.dot(proj));
    L.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(pole, ang).multiply(q));
  }

  // ---------- État ----------
  let active = false, target = "Lune", from = null, mode = "orbit";
  const orbit = { yaw: 0, pitch: 0.25, dist: 4 }; // distance en rayons de la cible
  const look = { yaw: 0, pitch: 0 };
  let fov = 50, lastT = 0;
  const bar = document.createElement("div");
  bar.id = "cuBar"; bar.hidden = true;
  bar.innerHTML = `
    <div class="cutitle"><b id="cuTitle"></b><span id="cuInfo"></span></div>
    <div class="curow">
      <label>Regarder <select id="cuTarget">${NAMES.map(n => `<option>${n}</option>`).join("")}</select></label>
      <label>Depuis <select id="cuFrom"><option value="">l'espace, tout près</option>${NAMES.map(n => `<option value="${n}">${n}</option>`).join("")}</select></label>
    </div>
    <div class="curow">
      <button class="chip" id="cuOut" aria-label="Dézoomer">−</button><button class="chip" id="cuIn" aria-label="Zoomer">+</button>
      <button class="chip" id="cuSwap" title="Échanger : se placer sur l'astre regardé">⇄</button>
      <button class="chip on" id="cuBack">Retour à la carte</button>
    </div>`;
  document.body.appendChild(bar);
  const $ = (id) => document.getElementById(id);

  function go(t, f) {
    if (!built) build();
    target = t; from = f && f !== t ? f : null; mode = from ? "from" : "orbit";
    $("cuTarget").value = target; $("cuFrom").value = from || "";
    computePositions();
    look.yaw = look.pitch = 0;
    if (mode === "orbit") {
      // on arrive du côté éclairé, en biais, pour voir la phase
      orbit.yaw = target === "Soleil" ? 0 : 0.75; orbit.pitch = BODIES[target].ring ? 0.42 : 0.25;
      orbit.dist = target === "Soleil" ? 6 : BODIES[target].ring ? 7 : 4;
      fov = 50;
    } else {
      // champ de vision : la cible occupe environ un tiers de la hauteur de l'écran (comme avec des jumelles)
      const d = meshes[target].pos.distanceTo(meshes[from].pos), angD = 2 * Math.atan(meshes[target].R / d) / DEG;
      fov = THREE.MathUtils.clamp(angD * 3, 0.02, 60);
    }
  }
  function open(t, f) {
    if (!window.Solar || !window.Tonight || !(window.Sky && Sky.ready)) return;
    stopTrip();
    if (window.Info) Info.close();
    if (window.Tonight) Tonight.close();
    active = true; bar.hidden = false;
    Sky.closeupSky(true);
    go(t || "Lune", f);
  }
  function close() {
    active = false; bar.hidden = true;
    NAMES.forEach(n => { if (meshes[n]) meshes[n].el.style.display = "none"; });
    Sky.closeupSky(false);
  }
  $("cuBack").onclick = close;
  $("cuTarget").onchange = (e) => go(e.target.value, from);
  $("cuFrom").onchange = (e) => go(target, e.target.value || null);
  $("cuSwap").onclick = () => { if (from) go(from, target); else go(target === "Terre" ? "Lune" : "Terre", target); };
  const zoom = (k) => { if (mode === "orbit") orbit.dist = THREE.MathUtils.clamp(orbit.dist * k, 1.15, 3000); else fov = THREE.MathUtils.clamp(fov * k, 0.01, 100); };
  $("cuIn").onclick = () => zoom(1 / 1.5); $("cuOut").onclick = () => zoom(1.5);
  addEventListener("keydown", e => { if (active && e.key === "Escape") close(); });

  // glisser pour tourner, pincer ou molette pour zoomer
  const touches = new Map(); let drag = null, pinch0 = null;
  renderer.domElement.addEventListener("pointerdown", e => {
    if (!active) return;
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size === 2) { const [a, b] = [...touches.values()]; pinch0 = { d: Math.hypot(a.x - b.x, a.y - b.y), v: mode === "orbit" ? orbit.dist : fov }; drag = null; }
    else drag = { x: e.clientX, y: e.clientY };
  });
  addEventListener("pointermove", e => {
    if (!active) return;
    if (touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch0 && touches.size === 2) {
      const [a, b] = [...touches.values()], k = pinch0.d / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y));
      if (mode === "orbit") orbit.dist = THREE.MathUtils.clamp(pinch0.v * k, 1.15, 3000); else fov = THREE.MathUtils.clamp(pinch0.v * k, 0.01, 100);
      return;
    }
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY };
    if (mode === "orbit") { orbit.yaw -= dx * 0.006; orbit.pitch = THREE.MathUtils.clamp(orbit.pitch + dy * 0.006, -1.5, 1.5); }
    else { const k = 0.004 * fov / 50; look.yaw += dx * k; look.pitch = THREE.MathUtils.clamp(look.pitch + dy * k, -1.5, 1.5); }
  });
  const endPtr = (e) => { touches.delete(e.pointerId); if (touches.size < 2) pinch0 = null; drag = null; };
  addEventListener("pointerup", endPtr); addEventListener("pointercancel", endPtr);
  renderer.domElement.addEventListener("wheel", e => { if (!active) return; e.preventDefault(); zoom(Math.exp(e.deltaY * 0.0015)); }, { passive: false });

  // ---------- Image ----------
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
  const fmtKm = (u) => { const km = u * 1000; return km < 1e6 ? fmtNum(Math.round(km / 100) * 100) + " km" : km < 1e9 ? fmtNum(km / 1e6, 1) + " millions de km" : fmtNum(km / 1e9, 2) + " milliards de km"; };
  const fmtAng = (deg) => deg >= 1 ? fmtNum(deg, 1) + "°" : deg * 60 >= 1 ? fmtNum(deg * 60, 1) + "′" : fmtNum(deg * 3600, 1) + "″";
  function frame(now) {
    if (now - lastT > 2000) { computePositions(); lastT = now; }
    const T = meshes[target], tp = T.pos;
    let eye, dir, up = new THREE.Vector3(0, 1, 0);
    if (mode === "orbit") {
      // repère de l'astre : son pôle nord, et la direction du Soleil projetée sur son équateur
      const d = orbit.dist * T.R, p = new THREE.Vector3(0, 1, 0).applyQuaternion(poleQuat(...BODIES[target].pole));
      const toSun = target === "Soleil" ? new THREE.Vector3(1, 0, 0) : meshes.Soleil.pos.clone().sub(tp).normalize();
      const e1 = toSun.sub(p.clone().multiplyScalar(toSun.dot(p))).normalize(), e2 = p.clone().cross(e1);
      eye = e1.multiplyScalar(Math.cos(orbit.pitch) * Math.cos(orbit.yaw)).add(e2.multiplyScalar(Math.cos(orbit.pitch) * Math.sin(orbit.yaw))).add(p.multiplyScalar(Math.sin(orbit.pitch))).multiplyScalar(d).add(tp);
      dir = tp.clone().sub(eye).normalize();
      up = new THREE.Vector3(0, 1, 0).applyQuaternion(poleQuat(...BODIES[target].pole)); // le nord de l'astre en haut
      if (Math.abs(up.dot(dir)) > 0.98) up.set(1, 0, 0);
    } else {
      const F = meshes[from], toT = tp.clone().sub(F.pos).normalize();
      eye = F.pos.clone().add(toT.clone().multiplyScalar(F.R * 1.002)); // juste au-dessus du sol, du côté de la cible
      const right = toT.clone().cross(up).normalize(), upv = right.clone().cross(toT).normalize();
      dir = toT.clone().applyAxisAngle(upv, -look.yaw); dir.applyAxisAngle(right.clone().applyAxisAngle(upv, -look.yaw), -look.pitch);
      up = upv;
    }
    // la scène locale est recentrée sur l'œil (précision des nombres à virgule)
    cam.position.set(0, 0, 0); cam.up.copy(up); cam.lookAt(dir);
    cam.fov = fov; cam.aspect = innerWidth / innerHeight;
    const nearest = Math.min(...NAMES.filter(n => !(mode === "from" && n === from)).map(n => meshes[n].pos.distanceTo(eye) - meshes[n].R * (BODIES[n].ring ? 2.4 : 1)));
    cam.near = Math.max(1e-4, nearest * 0.3); cam.far = 3e7; cam.updateProjectionMatrix();
    sunLight.position.copy(meshes.Soleil.pos).sub(eye);
    const pxPerRad = innerHeight / (fov * DEG);
    NAMES.forEach(n => {
      const B = meshes[n], rel = v1.copy(B.pos).sub(eye), d = rel.length();
      B.m.position.copy(rel);
      const px = B.R / d * pxPerRad; // rayon apparent en pixels
      const hidden = mode === "from" && n === from;
      B.m.visible = !hidden;
      B.m.renderOrder = -d; // du plus loin au plus proche
      B.m.material.depthTest = true;
      B.dot.visible = !hidden && px < 2.5 && rel.dot(dir) > 0;
      B.dot.position.copy(rel); B.dot.scale.setScalar(d / pxPerRad * (n === "Soleil" ? 26 : 7));
      if (B.glow) { B.glow.position.copy(rel); B.glow.visible = !hidden; }
      // étiquettes des astres hors de la cible
      v2.copy(rel).project(cam);
      if (hidden || v2.z > 1 || Math.abs(v2.x) > 1 || Math.abs(v2.y) > 1 || (n === target && px > 40)) { B.el.style.display = "none"; return; }
      B.el.style.display = "block";
      B.el.style.left = ((v2.x + 1) / 2 * innerWidth + Math.min(px, 200) * 0.7) + "px";
      B.el.style.top = ((1 - v2.y) / 2 * innerHeight) + "px";
    });
    // le vrai ciel étoilé, dans la même direction
    skyCam.position.set(0, 0, 0); skyCam.up.copy(up); skyCam.lookAt(dir);
    skyCam.fov = fov; skyCam.aspect = cam.aspect; skyCam.updateProjectionMatrix();
    const eyeLy = eye.clone().multiplyScalar(AU_LY / AU);
    skyCam.position.copy(eyeLy); skyCam.lookAt(eyeLy.clone().add(dir));
    Sky.skyFrame(skyCam, eyeLy);
    renderer.autoClear = false; renderer.clearDepth(); renderer.render(scene3, cam); renderer.autoClear = true;
    // textes
    const dT = eye.distanceTo(tp) - (mode === "from" ? 0 : 0), ang = 2 * Math.atan(T.R / eye.distanceTo(tp)) / DEG;
    let phase = "";
    if (target !== "Soleil") {
      const s = meshes.Soleil.pos.clone().sub(tp).normalize(), e = eye.clone().sub(tp).normalize();
      phase = ` · éclairée à ${fmtNum((1 + s.dot(e)) / 2 * 100, 0)} %`;
    }
    $("cuTitle").textContent = mode === "from" ? `${cap(le(target))} vu${/^(la|La) /.test(le(target)) ? "e" : ""} depuis ${le(from)}` : cap(le(target)) + " de près";
    $("cuInfo").textContent = ` · à ${fmtKm(dT)} · taille apparente ${fmtAng(ang)}${phase}${mode === "from" ? ` · champ ${fmtAng(fov)}` : ""}${simTime !== null ? " · " + new Date(simNow()).toLocaleDateString("fr-FR") : ""}`;
  }
  window.Closeup = { open, close, frame, get active() { return active; }, names: NAMES };
})();
