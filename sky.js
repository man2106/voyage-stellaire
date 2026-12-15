// Voyage stellaire : ciel réaliste et vue cockpit.
// Catalogue réel (étoiles avec distance, objets du ciel profond, Voie lactée), rendu avec un shader
// qui calcule la luminosité apparente depuis le vaisseau, l'aberration et l'effet Doppler relativistes.
(function () {
  const Sky = (window.Sky = { ready: false, cockpit: false });
  const DEG = Math.PI / 180;
  const LOG_K = 14; // même échelle que mapRadius()

  function eqDir(raDeg, decDeg) {
    const a = raDeg * DEG, d = decDeg * DEG;
    return new THREE.Vector3(Math.cos(d) * Math.cos(a), Math.sin(d), -Math.cos(d) * Math.sin(a));
  }
  const bvToTemp = (bv) => 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62));
  function spToAbsMag(t) {
    const m = /^([OBAFGKM])([0-9.]*)(.*)$/.exec(t || "");
    if (!m) return 5;
    const sub = parseFloat(m[2]) || 5, lum = m[3];
    if (/^I(a|b)/.test(lum)) return -6.5;
    if (/^II/.test(lum)) return /^III/.test(lum) ? 0 : -2.5;
    return { O: -4.5 + sub * 0.1, B: -3 + sub * 0.45, A: 0.6 + sub * 0.2, F: 2.6 + sub * 0.14, G: 4.4 + sub * 0.15, K: 5.9 + sub * 0.3, M: 8.8 + sub * 1.1 }[m[1]];
  }
  const spToBV = (t) => ({ O: -0.3, B: -0.15, A: 0.1, F: 0.45, G: 0.65, K: 1.1, M: 1.6 }[(t || "G")[0]] ?? 0.65);
  const DSO_FR = { "galaxie": "galaxie", "amas globulaire": "amas globulaire", "amas ouvert": "amas ouvert", "nébuleuse": "nébuleuse",
    "nébuleuse planétaire": "nébuleuse planétaire", "rémanent de supernova": "rémanent de supernova", "autre": "objet du ciel profond" };

  // ---------- Textures procédurales des objets du ciel profond ----------
  function makeTex(draw, size = 256) {
    const c = document.createElement("canvas"); c.width = c.height = size;
    const g = c.getContext("2d"); g.scale(size / 128, size / 128); draw(g, 128);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
  }
  let seed = 12345;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  function blob(g, x, y, r, col, a) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  const TEX = {
    "galaxie": makeTex((g, S) => {
      const c = S / 2;
      blob(g, c, c, S * 0.5, "200,190,255", 0.25);
      for (let i = 0; i < 900; i++) { // deux bras spiraux
        const arm = i % 2, t = rnd() * 3.2, r = 4 + t * S * 0.13;
        const a = t * 1.9 + arm * Math.PI + (rnd() - 0.5) * 0.5;
        blob(g, c + Math.cos(a) * r, c + Math.sin(a) * r * 0.55, 2 + rnd() * 3, rnd() < 0.3 ? "255,170,200" : "190,210,255", 0.35);
      }
      blob(g, c, c, S * 0.16, "255,240,210", 0.95);
      for (let i = 0; i < 120; i++) { // poussière sombre le long des bras
        const arm = i % 2, t = 0.4 + rnd() * 2.6, r = 4 + t * S * 0.13, a = t * 1.9 + arm * Math.PI + 0.25;
        g.globalCompositeOperation = "destination-out"; blob(g, c + Math.cos(a) * r, c + Math.sin(a) * r * 0.55, 1.5 + rnd() * 2, "0,0,0", 0.25);
      }
      g.globalCompositeOperation = "source-over";
    }),
    "amas globulaire": makeTex((g, S) => {
      const c = S / 2; blob(g, c, c, S * 0.42, "255,230,180", 0.5);
      for (let i = 0; i < 500; i++) { const r = Math.pow(rnd(), 2) * S * 0.45, a = rnd() * 6.3; blob(g, c + Math.cos(a) * r, c + Math.sin(a) * r, 1.5, "255,240,210", 0.8); }
    }),
    "amas ouvert": makeTex((g, S) => {
      const c = S / 2; blob(g, c, c, S * 0.45, "150,180,255", 0.18);
      for (let i = 0; i < 40; i++) { const r = rnd() * S * 0.4, a = rnd() * 6.3; blob(g, c + Math.cos(a) * r, c + Math.sin(a) * r, 1.5 + rnd() * 2.5, "210,225,255", 1); }
    }),
    "nébuleuse": makeTex((g, S) => {
      for (let i = 0; i < 70; i++) {
        const r = S * (0.08 + rnd() * 0.22), x = S / 2 + (rnd() - 0.5) * S * 0.55, y = S / 2 + (rnd() - 0.5) * S * 0.55;
        blob(g, x, y, r, ["255,90,130", "255,140,90", "90,200,220", "200,110,255"][i % 4], 0.12);
      }
      blob(g, S / 2, S / 2, S * 0.15, "255,230,240", 0.5);
    }),
    "nébuleuse sombre": makeTex((g, S) => {
      blob(g, S / 2, S / 2, S * 0.5, "220,80,90", 0.45);
      g.globalCompositeOperation = "destination-out";
      blob(g, S * 0.55, S * 0.55, S * 0.25, "0,0,0", 0.9);
    }),
    "nébuleuse planétaire": makeTex((g, S) => {
      const c = S / 2;
      for (let i = 0; i < 160; i++) { const a = rnd() * 6.3, r = S * (0.25 + rnd() * 0.08); blob(g, c + Math.cos(a) * r, c + Math.sin(a) * r * 0.85, 6, i % 3 ? "110,230,220" : "255,120,140", 0.2); }
      blob(g, c, c, S * 0.2, "160,200,255", 0.25); blob(g, c, c, 3, "255,255,255", 1);
    }),
    "rémanent de supernova": makeTex((g, S) => {
      const c = S / 2;
      for (let i = 0; i < 200; i++) { const a = rnd() * 6.3, r = rnd() * S * 0.38; blob(g, c + Math.cos(a) * r, c + Math.sin(a) * r, 3 + rnd() * 4, rnd() < 0.5 ? "255,120,90" : "130,170,255", 0.25); }
      blob(g, c, c, 4, "220,230,255", 1);
    }),
    "trou noir supermassif": makeTex((g, S) => {
      const c = S / 2; blob(g, c, c, S * 0.5, "255,200,120", 0.6);
      for (let i = 0; i < 300; i++) { const r = Math.pow(rnd(), 1.5) * S * 0.48, a = rnd() * 6.3; blob(g, c + Math.cos(a) * r, c + Math.sin(a) * r * 0.5, 2, "255,225,180", 0.6); }
    }),
  };
  TEX["autre"] = TEX["amas ouvert"];

  // ---------- Shader des étoiles ----------
  const starUniforms = {
    uLog: { value: 1 }, uCockpit: { value: 0 }, uViewer: { value: new THREE.Vector3() },
    uBeta: { value: 0 }, uVel: { value: new THREE.Vector3(1, 0, 0) }, uLim: { value: 9 },
    uPix: { value: Math.min(window.devicePixelRatio || 1, 2) }, uFade: { value: 1 }, uClamp: { value: -99 }, uOffset: { value: new THREE.Vector3() },
    // filtres de la carte : catalogue affiché, distance max (al), types spectraux (bits O..M), magnitude vue de la Terre
    uCat: { value: 1 }, uMaxD: { value: 1e12 }, uMask: { value: 127 }, uMagLim: { value: 99 },
  };
  const STAR_VS = `
    uniform float uLog, uCockpit, uBeta, uLim, uPix, uFade, uClamp, uCat, uMaxD, uMask, uMagLim;
    uniform vec3 uViewer, uVel, uOffset;
    attribute float aMag;
    attribute float aTemp;
    varying vec3 vColor;
    varying float vAlpha;
    varying float vSize;
    vec3 tempColor(float t) {
      t = clamp(t, 1200.0, 40000.0) / 100.0;
      float r = t <= 66.0 ? 1.0 : clamp(1.292936 * pow(t - 60.0, -0.1332047), 0.0, 1.0);
      float g = t <= 66.0 ? clamp(0.3900816 * log(t) - 0.6318414, 0.0, 1.0) : clamp(1.1298909 * pow(t - 60.0, -0.0755148), 0.0, 1.0);
      float b = t >= 66.0 ? 1.0 : (t <= 19.0 ? 0.0 : clamp(0.5432068 * log(t - 10.0) - 1.1962541, 0.0, 1.0));
      return vec3(r, g, b);
    }
    void main() {
      vec3 real = position;
      vec3 p;
      float app;
      float D = 1.0;
      if (uCockpit > 0.5) {
        vec3 rel = real - uViewer;
        float d = max(length(rel), 1e-12);
        vec3 n = rel / d;
        if (uBeta > 0.0005) {
          float c = dot(n, uVel);
          float cp = (c + uBeta) / (1.0 + uBeta * c);
          vec3 perp = n - c * uVel;
          float pl = length(perp);
          vec3 pn = pl > 1e-6 ? perp / pl : vec3(0.0);
          n = cp * uVel + sqrt(max(0.0, 1.0 - cp * cp)) * pn;
          float gam = 1.0 / sqrt(1.0 - uBeta * uBeta);
          D = 1.0 / (gam * (1.0 - uBeta * c));
        }
        p = uOffset + uViewer + n * clamp(d, 1.0, 5.0e7);
        app = aMag + 5.0 * log(d / 32.6156) / log(10.0) - 7.5 * log(D) / log(10.0);
      } else {
        float d = length(real);
        p = (uLog > 0.5 && d > 0.0) ? real * (${LOG_K.toFixed(1)} * log2(1.0 + d) / d) : real;
        vec4 mv0 = modelViewMatrix * vec4(p, 1.0);
        app = 0.45 * aMag + 3.0 * log(max(-mv0.z, 0.5)) / log(10.0);
      }
      float hide = 0.0;
      if (uCockpit < 0.5) {
        float dd = length(real);
        if (dd > 0.0) {
          float t = aTemp;
          float k = t >= 30000.0 ? 0.0 : t >= 10000.0 ? 1.0 : t >= 7500.0 ? 2.0 : t >= 6000.0 ? 3.0 : t >= 5200.0 ? 4.0 : t >= 3700.0 ? 5.0 : 6.0;
          if (uCat < 0.5 || dd > uMaxD || mod(floor(uMask / exp2(k) + 0.001), 2.0) < 0.5) hide = 1.0;
          if (aMag + 5.0 * log(dd / 32.6156) / log(10.0) > uMagLim) hide = 1.0;
        }
      }
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mv;
      app = max(app, uClamp);
      float b = uLim - app;
      vColor = tempColor(aTemp * D);
      vAlpha = clamp(0.2 + b * 0.45, 0.0, 1.0) * uFade;
      vSize = (b <= 0.0 || hide > 0.5) ? 0.0 : clamp(1.4 + b * 1.25, 1.0, 72.0);
      gl_PointSize = vSize * uPix;
    }`;
  const STAR_FS = `
    varying vec3 vColor;
    varying float vAlpha;
    varying float vSize;
    void main() {
      vec2 q = gl_PointCoord * 2.0 - 1.0;
      float r2 = dot(q, q);
      if (r2 > 1.0 || vAlpha <= 0.0) discard;
      float k0 = smoothstep(24.0, 72.0, vSize); // astres très brillants : disque éblouissant plus large
      float core = exp(-r2 * mix(22.0, 7.0, k0));
      float halo = exp(-r2 * 9.0) * (0.18 + 0.22 * k0);
      // aigrettes de diffraction pour les astres les plus brillants
      float k = smoothstep(16.0, 44.0, vSize);
      float spike = k * 0.55 * (exp(-abs(q.x) * 70.0) * exp(-abs(q.y) * 2.8) + exp(-abs(q.y) * 70.0) * exp(-abs(q.x) * 2.8)) * (1.0 - r2);
      float glow = core + halo + spike;
      gl_FragColor = vec4(vColor * (core * 1.3 + halo + spike) + vec3(core * 0.35 + spike * 0.3), glow * vAlpha);
    }`;

  // ---------- Shader de la Voie lactée ----------
  const mwUniforms = {
    uTex: { value: null }, uBeta: { value: 0 }, uVel: { value: new THREE.Vector3(1, 0, 0) }, uFade: { value: 1 }, uGain: { value: 0.55 },
  };
  const MW_VS = `
    varying vec3 vDir;
    void main() { vDir = normalize((modelMatrix * vec4(position, 0.0)).xyz); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w; }`;
  const MW_FS = `
    uniform sampler2D uTex;
    uniform float uBeta, uFade, uGain;
    uniform vec3 uVel;
    varying vec3 vDir;
    void main() {
      vec3 n = normalize(vDir);
      float D = 1.0;
      if (uBeta > 0.0005) { // direction dans le repère de la galaxie (aberration inverse)
        float c = dot(n, uVel);
        float c0 = (c - uBeta) / (1.0 - uBeta * c);
        vec3 perp = n - c * uVel; float pl = length(perp);
        vec3 pn = pl > 1e-6 ? perp / pl : vec3(0.0);
        n = c0 * uVel + sqrt(max(0.0, 1.0 - c0 * c0)) * pn;
        float gam = 1.0 / sqrt(1.0 - uBeta * uBeta);
        D = gam * (1.0 + uBeta * c);
      }
      vec3 s = vec3(n.x, -n.z, n.y); // repère équatorial standard
      vec3 g = mat3(-0.0548755604, 0.4941094279, -0.8676661490,
                    -0.8734370902, -0.4448296300, -0.1980763734,
                    -0.4838350155, 0.7469822445, 0.4559837762) * s;
      float l = atan(g.y, g.x) / 6.2831853;
      if (l < 0.0) l += 1.0;
      float b = asin(clamp(g.z, -1.0, 1.0)) * 57.29578;
      float v = (b + 30.0) / 60.0;
      float lum = (v > 0.0 && v < 1.0) ? texture2D(uTex, vec2(l, v)).r : 0.0;
      float grain = fract(sin(dot(floor(vec2(l * 2400.0, v * 900.0)), vec2(12.9898, 78.233))) * 43758.5453);
      lum = pow(lum, 1.6) * uGain * min(D * D, 6.0) * (0.8 + 0.4 * grain);
      lum = lum / (1.0 + 1.2 * lum); // compression douce : le bulbe galactique ne sature plus en tache blanche
      float core = exp(-pow(min(l, 1.0 - l) * 12.0, 2.0)) * exp(-b * b / 60.0);
      vec3 col = mix(vec3(0.55, 0.62, 0.85), vec3(1.0, 0.86, 0.62), core);
      col = mix(col, D > 1.0 ? vec3(0.6, 0.75, 1.0) : vec3(1.0, 0.55, 0.4), clamp(abs(D - 1.0) * 0.5, 0.0, 0.8));
      gl_FragColor = vec4(col * lum * uFade + vec3(0.006, 0.008, 0.018), 1.0);
    }`;

  // ---------- Construction ----------
  let points, mwMesh, catalog = [], dsoList = [], labelObjs = [];
  const skyGroup = new THREE.Group();
  scene.add(skyGroup);
  const cockpitCam = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.01, 1e9);
  addEventListener("resize", () => {
    cockpitCam.aspect = innerWidth / innerHeight; cockpitCam.updateProjectionMatrix();
    if (composer) { composer.setSize(innerWidth, innerHeight); bloom.setSize(innerWidth / 2, innerHeight / 2); }
  });

  // ---------- Qualité : halo lumineux (bloom) ----------
  let composer = null, bloom = null, renderPass = null;
  const btnQuality = document.getElementById("btnQuality");
  let hdPref = null;
  try { hdPref = localStorage.getItem("vs-hd"); } catch (e) {}
  Sky.hd = hdPref !== "0";
  try {
    if (THREE.EffectComposer && THREE.UnrealBloomPass && THREE.RenderPass) {
      composer = new THREE.EffectComposer(renderer);
      renderPass = new THREE.RenderPass(scene, camera);
      composer.addPass(renderPass);
      bloom = new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.45, 0.35, 0.72);
      composer.addPass(bloom);
      composer.setSize(innerWidth, innerHeight); bloom.setSize(innerWidth / 2, innerHeight / 2);
    }
  } catch (e) { console.warn("bloom indisponible", e); composer = null; }
  function setHD(on, save) {
    Sky.hd = on && !!composer;
    btnQuality.classList.toggle("on", Sky.hd);
    btnQuality.title = Sky.hd ? "Haute qualité (halo lumineux) : activée" : "Haute qualité : désactivée";
    if (save) try { localStorage.setItem("vs-hd", on ? "1" : "0"); } catch (e) {}
  }
  setHD(Sky.hd, false);
  btnQuality.onclick = () => { setHD(!Sky.hd, true); perf.manual = true; };
  // si l'appareil peine, on coupe le halo tout seul (une fois)
  const perf = { n: 0, sum: 0, last: 0, manual: hdPref !== null, done: false };
  Sky.render = (cam) => {
    const now = performance.now();
    if (Sky.hd && !perf.done && !perf.manual && perf.last) {
      const dt = now - perf.last;
      if (dt < 500) { perf.sum += dt; perf.n++; }
      if (perf.n >= 120) {
        if (perf.sum / perf.n > 40) setHD(false, false);
        perf.done = true;
      }
    }
    perf.last = now;
    if (Sky.hd && composer) { renderPass.camera = cam; composer.render(); }
    else renderer.render(scene, cam);
  };

  function buildMilkyWay(mw) {
    const text = atob(mw.packed);
    const data = new Uint8Array(mw.cols * mw.rows);
    let at = 0;
    for (let i = 0; i < text.length; i++) {
      const byte = text.charCodeAt(i), v = Math.round(((byte >> 3) / mw.levels) * 255);
      for (let n = (byte & 7) + 1; n > 0; n--) data[at++] = v;
    }
    // lissage : agrandissement ×2 puis flou, pour effacer les marches de la grille
    const W = mw.cols * 2, H = mw.rows * 2;
    let f = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) f[y * W + x] = data[Math.floor(y / 2) * mw.cols + Math.floor(x / 2)];
    for (let pass = 0; pass < 3; pass++) {
      const g = new Float32Array(W * H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        let sum = 0, n = 0;
        for (let dy = -2; dy <= 2; dy++) { const yy = y + dy; if (yy < 0 || yy >= H) continue;
          for (let dx = -2; dx <= 2; dx++) { sum += f[yy * W + ((x + dx + W) % W)]; n++; } }
        g[y * W + x] = sum / n;
      }
      f = g;
    }
    const smooth = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) smooth[i] = Math.min(255, Math.round(f[i]));
    const tex = new THREE.DataTexture(smooth, W, H, THREE.LuminanceFormat, THREE.UnsignedByteType);
    tex.magFilter = tex.minFilter = THREE.LinearFilter;
    tex.wrapS = THREE.RepeatWrapping;
    tex.needsUpdate = true;
    mwUniforms.uTex.value = tex;
    mwMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32),
      new THREE.ShaderMaterial({ uniforms: mwUniforms, vertexShader: MW_VS, fragmentShader: MW_FS, side: THREE.BackSide, depthWrite: false, depthTest: false }));
    mwMesh.renderOrder = -10;
    mwMesh.frustumCulled = false;
    scene.add(mwMesh);
    scene.background = null;
    renderer.setClearColor(0x020309);
  }

  function hash01(i) { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); }

  function buildStars(data) {
    const C = data.cols; // ra, dec, ly, absMag, bv, nom, type
    // étoiles du catalogue avec distance
    data.stars.forEach(r => catalog.push({ ra: r[0], dec: r[1], ly: r[2], M: r[3], bv: r[4], name: r[5], sp: r[6] }));
    // étoiles brillantes sans distance fiable : placées loin (800 à 3 000 al), sans effet visible sur les trajets proches
    data.far.forEach((r, i) => {
      const ly = 800 + hash01(i + 1) * 2200;
      catalog.push({ ra: r[0], dec: r[1], ly, M: r[2] - 5 * Math.log10(ly / 32.6156), bv: r[3], name: "", far: true });
    });
    // le Soleil
    catalog.push({ ra: 0, dec: 0, ly: 0, M: 4.83, bv: 0.65, name: "Soleil", sun: true });
    // relier les étoiles de l'app à celles du catalogue ; ajouter celles qui manquent
    STARS.forEach(s => {
      if (s.k || s.n === "Soleil") return;
      const dir = eqDir(s.ra * 15, s.dec);
      let best = null, bestA = 0.6 * DEG;
      catalog.forEach(c => {
        if (c.sun) return;
        const a = dir.angleTo(c.dir || (c.dir = eqDir(c.ra, c.dec)));
        if (a < bestA && c.M + 5 * Math.log10(Math.max(c.ly, 1) / 32.6) < 13) { bestA = a; best = c; }
      });
      if (best) {
        const m = best.M + 5 * Math.log10(best.ly / 32.6156);
        best.ly = s.d; best.M = m - 5 * Math.log10(s.d / 32.6156); best.name = s.n; best.app = s;
        best.dir = dir; best.ra = s.ra * 15; best.dec = s.dec; // même position que la destination
        s.vmag = m;
      } else {
        catalog.push({ ra: s.ra * 15, dec: s.dec, ly: s.d, M: spToAbsMag(s.t), bv: spToBV(s.t), name: s.n, app: s });
        s.vmag = spToAbsMag(s.t) + 5 * Math.log10(s.d / 32.6156);
      }
    });
    const n = catalog.length;
    const pos = new Float32Array(n * 3), mag = new Float32Array(n), temp = new Float32Array(n);
    catalog.forEach((c, i) => {
      c.dir = c.dir || eqDir(c.ra, c.dec);
      c.real = c.dir.clone().multiplyScalar(c.ly);
      pos.set([c.real.x, c.real.y, c.real.z], i * 3);
      mag[i] = c.M; temp[i] = bvToTemp(c.bv);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aMag", new THREE.BufferAttribute(mag, 1));
    geo.setAttribute("aTemp", new THREE.BufferAttribute(temp, 1));
    points = new THREE.Points(geo, new THREE.ShaderMaterial({ uniforms: starUniforms, vertexShader: STAR_VS, fragmentShader: STAR_FS,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    points.frustumCulled = false;
    skyGroup.add(points);
  }

  function buildDSO(data) {
    const curatedM = new Set(STARS.filter(s => s.m).map(s => s.m));
    const list = [];
    // destinations de l'app
    STARS.forEach(s => { if (s.k) list.push({ name: s.n, kind: s.k, ly: s.d, size: s.sz, dir: eqDir(s.ra * 15, s.dec), app: s, desc: s.desc }); });
    // catalogue Messier
    data.dso.forEach(o => {
      if (curatedM.has(o.n)) return;
      const ly = o.ly, size = Math.max(0.5, ly * (o.sz / 60) * DEG);
      list.push({ name: o.fr ? `${o.fr} (${o.n})` : o.n, kind: o.k, ly, size, dir: eqDir(o.ra, o.dec) });
    });
    // la Voie lactée vue de l'extérieur
    const gc = STARS.find(s => s.n === "Centre galactique");
    list.push({ name: "Voie lactée", kind: "galaxie", ly: gc.d, size: 100000, dir: eqDir(gc.ra * 15, gc.dec), milky: true });
    list.forEach(o => {
      o.real = o.dir.clone().multiplyScalar(o.ly);
      const mat = new THREE.SpriteMaterial({ map: TEX[o.kind] || TEX["autre"], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 });
      o.sprite = new THREE.Sprite(mat);
      o.sprite.material.rotation = hash01(o.ly) * 6.28;
      o.nebKey = /nébuleuse|rémanent/.test(o.kind) ? (o.app ? o.app.m || o.app.n : (o.name.match(/\b(M\d+)\b/) || [])[1]) : null;
      skyGroup.add(o.sprite);
      o.label = document.createElement("div");
      o.label.className = "lbl sky dso"; o.label.textContent = o.name; o.label.style.display = "none";
      o.key = o.app ? "star:" + STARS.indexOf(o.app) : o.milky ? "lieu:Voie lactée" : "dso:" + list.indexOf(o);
      if (o.key) o.label.dataset.key = o.key;
      labelsEl.appendChild(o.label);
    });
    dsoList = list;
    // textures réalistes des nébuleuses, calculées une à une sans bloquer le démarrage
    const todo = list.filter(o => /nébuleuse|rémanent/.test(o.kind) && !o.milky);
    const next = () => {
      const o = todo.shift();
      if (!o || !window.Nebulae) return;
      const t = Nebulae.tex(o.nebKey) || (o.kind === "nébuleuse" ? Nebulae.generic(Math.round(o.ly)) : null);
      if (t) { o.sprite.material.map = t; o.sprite.material.rotation = 0; o.sprite.material.needsUpdate = true; }
      if (window.requestIdleCallback) requestIdleCallback(next, { timeout: 500 }); else setTimeout(next, 30);
    };
    setTimeout(next, 800);
  }

  // ---------- Positions en mode carte ----------
  function mapPos(real) {
    const d = real.length();
    if (!logScale || d === 0) return real.clone();
    return real.clone().multiplyScalar(LOG_K * Math.log2(1 + d) / d);
  }
  function layoutMap() {
    dsoList.forEach(o => {
      o.sprite.position.copy(mapPos(o.real));
      const base = o.milky ? 0 : o.kind === "galaxie" ? 9 : o.kind === "amas globulaire" ? 4 : 5;
      o.sprite.scale.setScalar(logScale ? base * (o.app ? 1.3 : 0.8) : Math.max(base, o.size));
      o.sprite.visible = !o.milky && dsoShown(o);
      o.sprite.material.opacity = o.app ? 0.9 : 0.55;
      if (o.app) o.app.sprite.userData.baseScale = 0.9;
    });
  }

  // ---------- Filtres d'affichage (voir VIEW dans index.html) ----------
  function dsoShown(o) {
    if (o.app) return starShown(STARS.indexOf(o.app));
    return !!VIEW.cat.ciel && !!VIEW.dso[dsoFam(o.kind)] && o.ly <= VIEW.maxLy;
  }
  Sky.dsoShown = dsoShown;
  Sky.applyView = () => {
    starUniforms.uCat.value = VIEW.cat.catalogue ? 1 : 0;
    starUniforms.uMaxD.value = isFinite(VIEW.maxLy) ? VIEW.maxLy : 1e12;
    starUniforms.uMask.value = "OBAFGKM".split("").reduce((m, c, k) => m + (VIEW.cls.includes(c) ? 1 << k : 0), 0);
    starUniforms.uMagLim.value = VIEW.mag;
    if (!Sky.cockpit) dsoList.forEach(o => { o.sprite.visible = !o.milky && dsoShown(o); });
  };
  // étoile du catalogue visible avec les filtres actuels (même règle que le shader)
  Sky.catShown = (c) => {
    if (c.sun) return true;
    if (!VIEW.cat.catalogue || c.ly > VIEW.maxLy) return false;
    const t = bvToTemp(c.bv), k = t >= 30000 ? 0 : t >= 10000 ? 1 : t >= 7500 ? 2 : t >= 6000 ? 3 : t >= 5200 ? 4 : t >= 3700 ? 5 : 6;
    if (!VIEW.cls.includes("OBAFGKM"[k])) return false;
    return c.M + 5 * Math.log10(c.ly / 32.6156) <= VIEW.mag;
  };

  // ---------- Aberration (même calcul que le shader) ----------
  const tmpV = new THREE.Vector3();
  function aberrate(real, viewer, beta, vel, out) {
    const rel = tmpV.copy(real).sub(viewer);
    const d = Math.max(rel.length(), 1e-14);
    const n = rel.divideScalar(d);
    let D = 1;
    if (beta > 0.0005) {
      const c = n.dot(vel), cp = (c + beta) / (1 + beta * c);
      const perp = n.clone().addScaledVector(vel, -c), pl = perp.length();
      if (pl > 1e-6) perp.divideScalar(pl);
      n.copy(vel).multiplyScalar(cp).addScaledVector(perp, Math.sqrt(Math.max(0, 1 - cp * cp)));
      D = 1 / (Math.sqrt(1 - beta * beta) ** -1 * (1 - beta * c));
    }
    out.copy(viewer).addScaledVector(n, Math.min(Math.max(d, 1), 5e7));
    return { d, D };
  }

  // ---------- Vue cockpit ----------
  let trip = null, look = { yaw: 0, pitch: 0 }, discoveries = [], discShown = -1, discTimer = 0;
  const bar = document.getElementById("cockpitBar");
  const btnView = document.getElementById("btnView"), btnFast = document.getElementById("btnFast"), btnSkip = document.getElementById("btnSkip");
  const disc = document.getElementById("discovery");

  function shipReal(T) {
    const head = T.toR.clone().sub(T.fromR);
    const L = head.length();
    if (L < 1e-12) return T.fromR.clone();
    const x = T.st ? T.st.x : (T.x0 || 0);
    // x est compté sur la distance catalogue (T.dist) : on le ramène au segment réel pour arriver pile au bon endroit
    return T.fromR.clone().addScaledVector(head, Math.min(1, x / Math.max(T.dist, 1e-12)));
  }
  const AU = 63241.077;
  const fmtDist = fmtD;

  // ---------- Astres proches visibles du cockpit : planètes, sondes, comètes, exoplanètes ----------
  // Chaque groupe est positionné par rapport à son étoile (ancre) : en float32, une position à 40 al
  // n'a qu'une précision d'environ 0,1 ua, trop peu pour voir un système planétaire de près.
  let nearSets = [], solarObjs = [], hiddenCat = [];
  function makeSet(list, anchor, clamp) {
    const n = list.length;
    const pos = new Float32Array(n * 3), mag = new Float32Array(n), temp = new Float32Array(n);
    list.forEach((o, i) => { const r = o.real.clone().sub(anchor); pos.set([r.x, r.y, r.z], i * 3); mag[i] = o.mag; temp[i] = o.temp; });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aMag", new THREE.BufferAttribute(mag, 1));
    geo.setAttribute("aTemp", new THREE.BufferAttribute(temp, 1));
    const uniforms = Object.assign({}, starUniforms, { uClamp: { value: clamp }, uViewer: { value: new THREE.Vector3() }, uOffset: { value: anchor.clone() } });
    const pts = new THREE.Points(geo, new THREE.ShaderMaterial({ uniforms, vertexShader: STAR_VS, fragmentShader: STAR_FS,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    pts.frustumCulled = false; pts.visible = Sky.cockpit;
    skyGroup.add(pts);
    nearSets.push({ pts, uniforms, anchor: anchor.clone() });
  }
  function clearNearBodies() {
    nearSets.forEach(n => { skyGroup.remove(n.pts); n.pts.geometry.dispose(); n.pts.material.dispose(); });
    nearSets = [];
    solarObjs.forEach(o => o.label.remove()); solarObjs = [];
    if (hiddenCat.length && points) {
      const a = points.geometry.attributes.aMag;
      hiddenCat.forEach(h => { a.array[h.i] = h.M; }); a.needsUpdate = true;
    }
    hiddenCat = [];
  }
  function buildNearBodies(T) {
    clearNearBodies();
    const zero = new THREE.Vector3();
    const solar = (window.Solar && Solar.ready) ? Solar.cockpitBodies() : [];
    if (solar.length) makeSet(solar, zero, -1.5);
    const head = T.toR.clone().sub(T.fromR).normalize();
    const e1 = new THREE.Vector3(0, 1, 0).cross(head); if (e1.lengthSq() < 1e-6) e1.set(1, 0, 0); e1.normalize();
    const e2 = head.clone().cross(e1).normalize();
    const extra = [];
    [T.origin, T.dest].forEach(i => {
      const s = STARS[i];
      if (!s || i === 0 || s.k) return;
      // l'étoile elle-même, retirée du catalogue pendant le voyage
      const ci = catalog.findIndex(c => c.app === s);
      if (ci >= 0) {
        const c = catalog[ci];
        hiddenCat.push({ i: ci, M: c.M });
        points.geometry.attributes.aMag.array[ci] = 99;
        makeSet([{ real: s.real, mag: c.M, temp: bvToTemp(c.bv) }], s.real, -99);
      }
      const planets = [];
      (PLANETS[s.n] || []).forEach((p, k) => {
        const ang = hash01(k * 3.1 + i * 7.7) * 6.283;
        const off = e1.clone().multiplyScalar(Math.cos(ang)).add(e2.clone().multiplyScalar(0.75 * Math.sin(ang)).addScaledVector(head, 0.66 * Math.sin(ang)));
        planets.push({ name: p.n, real: s.real.clone().addScaledVector(off.normalize(), p.a / AU), mag: 31 - 1.3 * Math.log10(Math.max(p.m || 1, 0.05)),
          temp: (p.m || 1) > 50 ? 4800 : 6000, kind: "exoplanète", key: `exo:${i}:${k}` });
      });
      if (planets.length) { makeSet(planets, s.real, -1.5); planets.forEach(o => extra.push(o)); }
    });
    if (hiddenCat.length) points.geometry.attributes.aMag.needsUpdate = true;
    solarObjs = solar.concat(extra);
    solarObjs.forEach(o => {
      o.label = document.createElement("div");
      o.label.className = "lbl sky near" + (o.probe ? " probe" : ""); o.label.style.display = "none";
      o.label.dataset.key = o.key || "sol:" + o.name;
      labelsEl.appendChild(o.label);
    });
  }

  // ---------- Tableau de bord ----------
  const $ = (id) => document.getElementById(id);
  const dash = { arc: $("gArc"), speed: $("dSpeed"), dest: $("dDest"), left: $("dLeft"), bar: $("dBar"), near: $("dNear"), earth: $("dEarth"), ship: $("dShip"), gamma: $("dGamma") };
  let dashAt = 0, nearText = "";
  function updateDash(T, now) {
    if (now - dashAt < 120) return;
    dashAt = now;
    const st = T.st || { beta: 0, tau: 0, x: 0 };
    const b = Math.max(0, st.beta);
    dash.speed.textContent = fmtSpeed(b);
    const frac = b <= 0 ? 0 : THREE.MathUtils.clamp((Math.log10(b) + 5) / 5, 0.02, 1);
    dash.arc.style.strokeDashoffset = 157 * (1 - frac);
    dash.dest.textContent = T.destName;
    dash.left.textContent = `encore ${fmtDist(Math.max(0, T.dist - T.stopDist - st.x))}`;
    dash.bar.style.width = ((T.u || 0) * 100) + "%";
    dash.earth.textContent = fmtYearsShort(T.t || 0);
    dash.ship.textContent = fmtYearsShort(st.tau || 0);
    const g = 1 / Math.sqrt(Math.max(1e-12, 1 - b * b));
    dash.gamma.textContent = "×" + fmtNum(g, g < 10 ? 2 : g < 100 ? 1 : 0);
    dash.near.textContent = nearText;
  }

  function fmtMag(m) { return (m < 0 ? "−" : "") + fmtNum(Math.abs(m), 1); }
  function brightWords(m) {
    if (m < -20) return "éblouissante, comme un soleil";
    if (m < -10) return "plus brillante que la pleine lune";
    if (m < -4.5) return "plus brillante que Vénus";
    if (m < -1.5) return "plus brillante que Sirius";
    if (m < 1) return "parmi les plus brillantes du ciel";
    if (m < 6) return "visible à l'œil nu";
    return "trop faible pour l'œil nu";
  }

  function planDiscoveries(T) {
    const A = T.fromR, B = T.toR, AB = B.clone().sub(A), L = AB.length();
    if (L < 1e-6) return [];
    const u = AB.clone().divideScalar(L);
    const found = [];
    const near = (real) => {
      const t = THREE.MathUtils.clamp(real.clone().sub(A).dot(u) / L, 0, 1);
      const closest = A.clone().addScaledVector(u, t * L);
      return { t, dmin: real.distanceTo(closest) };
    };
    const lim = Math.max(2.5, Math.min(0.1 * L, 40));
    catalog.forEach(c => {
      if (c.far || (!c.name && !c.app)) return;
      if (c.app && (c.app === STARS[T.origin] || c.app === STARS[T.dest]) || (c.sun && T.origin === 0)) return;
      const { t, dmin } = near(c.real);
      if (t < 0.04 || t > 0.96) return;
      const peak = c.M + 5 * Math.log10(Math.max(dmin, 1e-4) / 32.6156);
      if (dmin < lim || peak < -3) found.push({ obj: c, t, dmin, peak, star: true, score: peak - (c.app ? 3 : 0) });
    });
    dsoList.forEach(o => {
      if (o.milky || o.app && (o.app === STARS[T.dest] || o.app === STARS[T.origin]) || o.real.distanceTo(T.toR) < 1e-6) return;
      const { t, dmin } = near(o.real);
      if (t < 0.04 || t > 0.96) return;
      if (dmin < Math.max(o.size * 4, 0.1 * L)) found.push({ obj: o, t, dmin, star: false, score: -8 + Math.log10(dmin / o.size) });
    });
    found.sort((a, b) => a.score - b.score);
    const keep = found.slice(0, 10).sort((a, b) => a.t - b.t);
    // espacer les annonces
    const out = [];
    keep.forEach(k => { if (!out.length || k.t - out[out.length - 1].t > 0.05) out.push(k); });
    return out;
  }

  function showCard(kicker, name, meta, desc) {
    document.getElementById("discKicker").textContent = kicker;
    document.getElementById("discName").textContent = name;
    document.getElementById("discMeta").textContent = meta;
    document.getElementById("discDesc").textContent = desc || "";
    disc.hidden = false;
    disc.style.animation = "none"; void disc.offsetWidth; disc.style.animation = "";
  }

  function describe(k) {
    const o = k.obj;
    if (k.star) {
      const s = o.app;
      const kind = s ? typeName(s.t) : o.sp ? typeName(o.sp.replace(/\s/g, "")) : "étoile";
      const meta = `${kind} · passage à ${fmtLy(k.dmin)} al · magnitude ${fmtMag(k.peak)}, ${brightWords(k.peak)}`;
      return [s ? s.n : o.name, meta, s ? s.desc : `Située à ${fmtLy(o.ly)} al du Soleil.`];
    }
    const meta = `${o.kind} · passage à ${fmtLy(k.dmin)} al · ${fmtLy(o.size)} al de diamètre`;
    return [o.name, meta, o.desc || `À ${fmtLy(o.ly)} al du Soleil.`];
  }

  function setCockpit(on, cls = "cockpit") {
    if (cls === "cockpit") Sky.cockpit = on;
    document.body.classList.toggle(cls, on);
    controls.enabled = !on;
    starUniforms.uCockpit.value = on ? 1 : 0;
    starUniforms.uLim.value = on ? 7.6 : 9;
    btnView.textContent = on ? "Vue carte" : "Vue cockpit";
    // éléments propres à la carte
    [starGroup, gridGroup, probeGroup, ship, trail].forEach(o => { if (o) o.visible = !on && (o !== gridGroup || gridVisible) && (o !== ship && o !== trail || !!tripAnim); });
    if (routeLine) routeLine.visible = !on;
    systems.forEach(sys => { sys.group.visible = !on; sys.planets.forEach(p => { p.label.style.display = "none"; }); });
    STARS.forEach(s => { s.label.style.display = "none"; });
    for (const el of labelsEl.children) el.style.visibility = "";
    PROBES.forEach(p => { p.label.style.display = "none"; });
    if (window.Solar && Solar.hideLabels) Solar.hideLabels();
    nearSets.forEach(n => { n.pts.visible = on; });
    if (!on) solarObjs.forEach(o => { o.label.style.display = "none"; });
    if (!on) {
      labelObjs.forEach(o => { o.label.style.display = "none"; });
      starUniforms.uBeta.value = mwUniforms.uBeta.value = 0;
      mwUniforms.uFade.value = 1; starUniforms.uFade.value = 1;
      dsoList.forEach(o => { o.label.style.display = "none"; });
      layoutMap();
    }
  }

  Sky.onTripStart = (T) => {
    trip = T;
    T.dur = 34000 + 8000 * Math.log10(1 + T.dist);
    buildNearBodies(T);
    cockpitCam.fov = 65; cockpitCam.updateProjectionMatrix();
    btnFront.textContent = "Regarder derrière";
    discoveries = planDiscoveries(T);
    discShown = -1; disc.hidden = true;
    look = { yaw: 0, pitch: 0 };
    T.mult = 1; btnFast.textContent = "Accélérer ×1";
    bar.hidden = false;
    // étiquettes du cockpit : destination, départ, découvertes, et les étoiles brillantes
    labelObjs.forEach(o => o.label.remove());
    labelObjs = [];
    const addLbl = (real, text, cls, ref, key) => {
      const el = document.createElement("div"); el.className = "lbl sky " + cls; el.textContent = text; el.style.display = "none";
      if (key) el.dataset.key = key;
      labelsEl.appendChild(el); labelObjs.push({ real, label: el, ref });
    };
    const keyOf = (o) => o.app ? "star:" + STARS.indexOf(o.app) : o.key || (catalog.indexOf(o) >= 0 ? "cat:" + catalog.indexOf(o) : "");
    addLbl(T.toR.clone(), T.destName, "hot", "dest", T.dKey);
    discoveries.forEach(k => addLbl(k.obj.real, k.star ? (k.obj.app ? k.obj.app.n : k.obj.name) : k.obj.name, k.star ? "" : "dso", k, keyOf(k.obj)));
    const AB = T.toR.clone().sub(T.fromR), L = Math.max(AB.length(), 1e-9);
    const distToRoute = (r) => { const t = THREE.MathUtils.clamp(r.clone().sub(T.fromR).dot(AB) / (L * L), 0, 1); return r.distanceTo(T.fromR.clone().addScaledVector(AB, t)); };
    catalog.filter(c => c.name && !c.far && c.M < 1 && distToRoute(c.real) < 45).slice(0, 60).forEach(c => {
      if (!discoveries.some(k => k.obj === c) && (!c.app || c.app !== STARS[T.dest]) && c.real.distanceTo(T.toR) > 1e-6) addLbl(c.real, c.app ? c.app.n : c.name, "", null, keyOf(c));
    });
    showCard("Départ", `${T.originName} → ${T.destName}`,
      `${fmtD(T.dist)} à parcourir · ${discoveries.length} astre${discoveries.length > 1 ? "s" : ""} remarquable${discoveries.length > 1 ? "s" : ""} sur la route`,
      T.prof.mode === "const" && T.prof.beta < 0.3
        ? "Vous êtes à bord. Glissez pour regarder autour du vaisseau, pincez ou utilisez la molette pour zoomer."
        : "Vous êtes à bord. Glissez pour regarder autour, pincez pour zoomer. À très grande vitesse, tout le ciel se resserre vers l'avant et bleuit : c'est l'aberration relativiste. Le bouton « Relativité » montre le ciel sans cet effet.");
    discTimer = performance.now() + 5000;
    setCockpit(true);
  };
  Sky.onTripStop = () => {
    trip = null; bar.hidden = true; disc.hidden = true;
    if (Sky.cockpit) setCockpit(false);
    labelObjs.forEach(o => o.label.remove()); labelObjs = [];
    clearNearBodies();
  };
  Sky.onTripEnd = (T) => {
    const dst = STARS[T.dest];
    showCard("Arrivée", T.destName, `trajet de ${fmtD(T.dist)} · ${fmtYears(T.trip.earth)} sur Terre, ${fmtYears(T.trip.ship)} à bord`, T.destDesc);
    discTimer = performance.now() + 7000;
    setTimeout(() => {
      if (tripAnim) return;
      bar.hidden = true;
      labelObjs.forEach(o => o.label.remove()); labelObjs = [];
      setCockpit(false);
      clearNearBodies();
      trip = null;
      ship.visible = trail.visible = false;
      // arrivée sur un corps du Système solaire : on le montre de près s'il a une vue rapprochée
      if (T.destSol && window.Closeup && Closeup.names.includes(T.destName)) Closeup.open(T.destName);
      else if (T.destSol) { viewSystem(0, 6.5); if (window.Info) Info.open(T.dKey); }
      else if (dst && PLANETS[dst.n]) viewSystem(T.dest);
      else focusOn(T.to.clone(), 10);
    }, 3500);
  };
  btnView.onclick = () => { if (trip && tripAnim) setCockpit(!Sky.cockpit); };
  btnFast.onclick = () => {
    if (!tripAnim) return;
    tripAnim.mult = tripAnim.mult >= 16 ? 1 : tripAnim.mult * 4;
    btnFast.textContent = `Accélérer ×${tripAnim.mult}`;
  };
  Sky.relativity = true;
  const btnRel = document.getElementById("btnRel");
  btnRel.onclick = () => { Sky.relativity = !Sky.relativity; btnRel.textContent = `Relativité : ${Sky.relativity ? "oui" : "non"}`; btnRel.classList.toggle("on", Sky.relativity); };
  btnSkip.onclick = () => { if (tripAnim) tripAnim.elapsed = tripAnim.dur; };
  const btnFront = $("btnFront");
  btnFront.onclick = () => {
    const back = Math.abs(look.yaw) < 0.3 && Math.abs(look.pitch) < 0.3;
    look = { yaw: back ? Math.PI : 0, pitch: 0 };
    btnFront.textContent = back ? "Regarder devant" : "Regarder derrière";
    cockpitCam.fov = 65; cockpitCam.updateProjectionMatrix();
  };
  const btnFrame = $("btnFrame");
  btnFrame.onclick = () => {
    const off = document.body.classList.toggle("noframe");
    btnFrame.textContent = `Cockpit : ${off ? "non" : "oui"}`; btnFrame.classList.toggle("on", !off);
  };
  btnFrame.classList.add("on");

  // regarder autour en glissant, zoomer en pinçant ou à la molette
  let drag = null;
  const touches = new Map();
  let pinch0 = null;
  const setFov = (f) => { cockpitCam.fov = THREE.MathUtils.clamp(f, 12, 100); cockpitCam.updateProjectionMatrix(); };
  renderer.domElement.addEventListener("pointerdown", e => {
    if (!Sky.cockpit) return;
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size === 2) {
      const [a, b] = [...touches.values()];
      pinch0 = { d: Math.hypot(a.x - b.x, a.y - b.y), fov: cockpitCam.fov }; drag = null;
    } else drag = { x: e.clientX, y: e.clientY };
  });
  addEventListener("pointermove", e => {
    if (!Sky.cockpit) return;
    if (touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch0 && touches.size === 2) {
      const [a, b] = [...touches.values()];
      setFov(pinch0.fov * pinch0.d / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)));
      return;
    }
    if (!drag) return;
    const k = 0.004 * cockpitCam.fov / 65;
    look.yaw -= (e.clientX - drag.x) * k; look.pitch = THREE.MathUtils.clamp(look.pitch + (e.clientY - drag.y) * k, -1.5, 1.5);
    drag = { x: e.clientX, y: e.clientY };
  });
  const endPtr = (e) => { touches.delete(e.pointerId); if (touches.size < 2) pinch0 = null; drag = null; };
  addEventListener("pointerup", endPtr); addEventListener("pointercancel", endPtr);
  renderer.domElement.addEventListener("wheel", e => { if (!Sky.cockpit) return; e.preventDefault(); setFov(cockpitCam.fov * Math.exp(e.deltaY * 0.001)); }, { passive: false });

  const proj = new THREE.Vector3();
  function placeLabel(el, world, cam) {
    proj.copy(world).project(cam);
    if (proj.z > 1 || Math.abs(proj.x) > 1.05 || Math.abs(proj.y) > 1.05) { el.style.display = "none"; return false; }
    el.style.display = "block";
    el.style.left = ((proj.x + 1) / 2 * innerWidth) + "px";
    el.style.top = ((1 - proj.y) / 2 * innerHeight) + "px";
    return true;
  }

  Sky.cockpitFrame = (now) => {
    const T = trip;
    if (!T) { setCockpit(false); return; }
    const pos = shipReal(T);
    const head = T.toR.clone().sub(T.fromR);
    if (head.lengthSq() < 1e-12) head.set(1, 0, 0);
    head.normalize();
    const beta = Sky.relativity ? Math.max(0, Math.min(0.99999, T.st ? T.st.beta : 0)) : 0;
    starUniforms.uViewer.value.copy(pos);
    nearSets.forEach(n => n.uniforms.uViewer.value.copy(pos).sub(n.anchor));
    starUniforms.uBeta.value = mwUniforms.uBeta.value = beta;
    starUniforms.uVel.value.copy(head); mwUniforms.uVel.value.copy(head);
    // la Voie lactée s'éloigne quand on quitte la galaxie
    const fromSun = pos.length();
    const out = THREE.MathUtils.clamp((fromSun - 40000) / 60000, 0, 1);
    mwUniforms.uFade.value = 1 - out;
    mwUniforms.uGain.value = 0.6;
    // caméra : dans l'axe du vaisseau, plus le regard de l'utilisateur
    const up = Math.abs(head.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const right = head.clone().cross(up).normalize();
    const upv = right.clone().cross(head).normalize();
    const dir = head.clone().applyAxisAngle(upv, look.yaw);
    dir.applyAxisAngle(right.clone().applyAxisAngle(upv, look.yaw), -look.pitch);
    cockpitCam.position.copy(pos);
    cockpitCam.up.copy(upv);
    cockpitCam.lookAt(pos.clone().add(dir));
    mwMesh.position.copy(pos);
    mwMesh.scale.setScalar(1e6);
    mwMesh.visible = true;
    // objets du ciel profond, à leur taille réelle
    const ab = new THREE.Vector3();
    dsoList.forEach(o => {
      const { d, D } = aberrate(o.real, pos, beta, head, ab);
      o.sprite.position.copy(ab);
      o.sprite.scale.setScalar(o.size / Math.max(D, 0.05));
      o.sprite.visible = o.milky ? out > 0.02 : true;
      const ang = o.size / d; // taille apparente en radians
      let op;
      if (o.kind === "galaxie") op = d < o.size * 3 ? 0.8 : THREE.MathUtils.clamp(ang * 4, 0.04, 0.3);
      else if (o.kind === "amas ouvert" && o.ly < 1500) op = 0.2; // ses étoiles sont déjà dans le catalogue
      else op = THREE.MathUtils.clamp(ang * 25, 0.05, 0.85);
      o.sprite.material.opacity = (o.milky ? out : 1) * op * Math.min(1, D * D);
      if (beta < 0.3 && ang > 0.03 && !discoveries.some(k => k.obj === o)) placeLabel(o.label, ab, cockpitCam);
      else o.label.style.display = "none";
    });
    // étiquettes
    labelObjs.forEach(l => {
      const { d, D } = aberrate(l.real, pos, beta, head, ab);
      if (l.ref && l.ref !== "dest") {
        const shown = Math.abs((T.f ?? 0) - l.ref.t) < 0.12 || d < 3 * l.ref.dmin;
        if (!shown) { l.label.style.display = "none"; return; }
      }
      if (placeLabel(l.label, ab, cockpitCam) && l.ref === "dest") {
        l.label.textContent = `${T.destName} · ${fmtDist(Math.max(0, T.dist - (T.st ? T.st.x : 0)))}`;
      }
      if (!l.ref && d > 60) l.label.style.display = "none";
    });
    // planètes, sondes et comètes proches : étiquettes pour les plus brillantes
    let nearest = null;
    const cand = [];
    solarObjs.forEach(o => {
      const d = o.real.distanceTo(pos);
      const app = o.mag + 5 * Math.log10(Math.max(d, 1e-9) / 32.6156);
      if (!nearest || d < nearest.d) nearest = { o, d };
      if (app < (o.probe ? 3 : 6) && d < 0.01) cand.push({ o, d, app }); else o.label.style.display = "none";
    });
    cand.sort((a, b) => a.app - b.app);
    const placed = [];
    const dl = labelObjs.find(l => l.ref === "dest");
    if (dl && dl.label.style.display === "block") placed.push([parseFloat(dl.label.style.left), parseFloat(dl.label.style.top)]);
    cand.forEach((c, i) => {
      if (i >= 12) { c.o.label.style.display = "none"; return; }
      aberrate(c.o.real, pos, beta, head, ab);
      if (!placeLabel(c.o.label, ab, cockpitCam)) return;
      // pas d'étiquettes empilées : la plus brillante l'emporte
      const x = parseFloat(c.o.label.style.left), y = parseFloat(c.o.label.style.top);
      if (placed.some(q => Math.abs(q[0] - x) < 90 && Math.abs(q[1] - y) < 16)) { c.o.label.style.display = "none"; return; }
      placed.push([x, y]);
      c.o.label.textContent = `${c.o.name} · ${fmtDist(c.d)}`;
    });
    if (nearest && nearest.d < 0.01) nearText = `Au plus près : ${nearest.o.name} (${nearest.o.kind}), ${fmtDist(nearest.d)}`;
    else if (discShown >= 0 && discShown < discoveries.length) nearText = `Dernier astre croisé : ${describe(discoveries[discShown])[0]}`;
    else nearText = `Distance au Soleil : ${fmtDist(pos.length())}`;
    updateDash(T, now);
    // sortie de la galaxie
    if (!T.leftMW && fromSun > 50000) {
      T.leftMW = true;
      showCard("Hors de la galaxie", "Vous quittez la Voie lactée",
        `${fmtLy(fromSun)} al du Soleil`, "Derrière le vaisseau, notre galaxie entière : quelque 200 milliards d'étoiles sur 100 000 années-lumière.");
      discTimer = now + 7000;
    }
    // annonces de découverte
    const f = T.f ?? 0;
    const next = discShown + 1;
    if (next < discoveries.length && f >= discoveries[next].t - 0.03 && now > discTimer - 3500) {
      discShown = next;
      const [name, meta, desc] = describe(discoveries[next]);
      showCard("En approche", name, meta, desc);
      discTimer = now + 6500 / Math.sqrt(tripAnim ? tripAnim.mult : 1);
    } else if (!disc.hidden && now > discTimer) disc.hidden = true;
    if (Sky.onFrame) Sky.onFrame(cockpitCam, pos, beta, head);
    Sky.render(cockpitCam);
  };

  // ---------- Vue rapprochée du Système solaire (closeup.js) : le vrai ciel vu depuis un point du Système solaire ----------
  Sky.closeupSky = (on) => { if (on) nearSets.forEach(n => { n.pts.visible = false; }); setCockpit(on, "closeup"); if (on) nearSets.forEach(n => { n.pts.visible = false; }); };
  Sky.skyFrame = (cam, pos) => {
    const head = new THREE.Vector3(1, 0, 0), ab = new THREE.Vector3();
    starUniforms.uViewer.value.copy(pos);
    starUniforms.uBeta.value = mwUniforms.uBeta.value = 0;
    mwUniforms.uFade.value = 1; mwUniforms.uGain.value = 0.6;
    mwMesh.position.copy(cam.position); mwMesh.scale.setScalar(1e6); mwMesh.visible = !!VIEW.cat.voie;
    dsoList.forEach(o => {
      const { d } = aberrate(o.real, pos, 0, head, ab);
      o.sprite.position.copy(ab); o.sprite.scale.setScalar(o.size);
      o.sprite.visible = !o.milky && dsoShown(o);
      const ang = o.size / d;
      o.sprite.material.opacity = o.kind === "galaxie" ? THREE.MathUtils.clamp(ang * 4, 0.04, 0.3) : o.kind === "amas ouvert" && o.ly < 1500 ? 0.2 : THREE.MathUtils.clamp(ang * 25, 0.05, 0.85);
      o.label.style.display = "none";
    });
    if (Sky.onFrame) Sky.onFrame(cam, pos, 0, head);
    Sky.render(cam);
  };

  Sky.mapFrame = () => {
    if (!mwMesh) return;
    mwMesh.position.copy(camera.position);
    mwMesh.scale.setScalar(camera.far * 0.9);
    mwUniforms.uGain.value = 0.8;
    mwMesh.visible = !!VIEW.cat.voie;
    if (logScale !== Sky._log) { Sky._log = logScale; starUniforms.uLog.value = logScale ? 1 : 0; layoutMap(); }
    if (tripAnim && !Sky.cockpit && trip) {
      if (!disc.hidden && performance.now() > discTimer) disc.hidden = true;
    }
    if (Sky.onFrame) Sky.onFrame(camera, null);
  };

  // ---------- Chargement ----------
  fetch("data/sky.json").then(r => r.json()).then(data => {
    buildMilkyWay(data.milkyWay);
    buildStars(data);
    buildDSO(data);
    Sky._log = logScale;
    starUniforms.uLog.value = logScale ? 1 : 0;
    layoutMap();
    Sky.applyView();
    Sky.aberrate = aberrate;
    Sky.catalog = catalog; Sky.dsoList = dsoList; Sky.mapPos = mapPos; Sky.bvToTemp = bvToTemp;
    Sky.ready = true;
    window.dispatchEvent(new Event("sky-ready"));
    document.getElementById("loading").hidden = true;
  }).catch(err => {
    document.getElementById("loading").textContent = "Catalogue d'étoiles indisponible : la carte reste utilisable.";
    console.error(err);
  });
})();
