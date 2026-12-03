// Voyage stellaire : aspect des nébuleuses.
// Chaque grande nébuleuse a sa propre texture, dessinée d'après sa forme photographiée et les couleurs de ses gaz :
// rouge de l'hydrogène (Hα), vert-bleu de l'oxygène ionisé ([O III]), bleu de la poussière qui diffuse la lumière des étoiles,
// bandes sombres de poussière, filaments. Le bruit fractal donne l'aspect nuageux. Textures calculées une fois, à la demande.
(function () {
  const S = 192;
  // ---------- bruit fractal (valeurs aléatoires lissées) ----------
  function hash(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function vnoise(x, y, s) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, s, oct = 5) { let f = 0, amp = 0.5, fr = 1; for (let k = 0; k < oct; k++) { f += amp * vnoise(x * fr, y * fr, s + k * 17); amp *= 0.5; fr *= 2.03; } return f; }
  // bruit « en crêtes » : fins filaments (rémanents de supernova, bords de nuages)
  function ridge(x, y, s, oct = 5) { let f = 0, amp = 0.5, fr = 1; for (let k = 0; k < oct; k++) { f += amp * (1 - Math.abs(2 * vnoise(x * fr, y * fr, s + k * 31) - 1)) ** 2; amp *= 0.5; fr *= 2.1; } return f; }
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const gauss = (x, y, cx, cy, rx, ry) => Math.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2));
  // couleurs des gaz (lumière émise, en 0..1)
  const HA = [1.0, 0.22, 0.32], SII = [0.95, 0.45, 0.18], OIII = [0.25, 0.85, 0.8], REFL = [0.35, 0.55, 1.0], HOT = [1.0, 0.95, 0.9];

  // f(x, y) renvoie [r, g, b] (lumière ajoutée au ciel), x et y entre -1 et 1
  // warp : déformation fractale des formes (aspect nuageux) ; clump : grumeaux et vides du gaz
  function render(f, warp = 0.14, clump = 0.6) {
    const c = document.createElement("canvas"); c.width = c.height = S;
    const g = c.getContext("2d"), img = g.createImageData(S, S), d = img.data;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const x = (i + 0.5) / S * 2 - 1, y = (j + 0.5) / S * 2 - 1;
      const edge = sm(1.0, 0.72, Math.hypot(x, y)); // rien au bord du carré
      const wx = x + warp * 2 * (fbm(x * 2.2 + 9, y * 2.2, 91, 4) - 0.5), wy = y + warp * 2 * (fbm(x * 2.2, y * 2.2 + 5, 92, 4) - 0.5);
      let [r, gg, b] = f(wx, wy);
      if (clump) { const q = (1 - clump) + clump * 1.6 * sm(0.28, 0.75, fbm(wx * 4.5, wy * 4.5, 93, 5)); r *= q; gg *= q; b *= q; }
      r *= edge; gg *= edge; b *= edge;
      const m = Math.max(r, gg, b, 1e-4), k = (j * S + i) * 4;
      // rendu additif : couleur pure en rgb, intensité dans alpha
      d[k] = Math.min(255, r / m * 255); d[k + 1] = Math.min(255, gg / m * 255); d[k + 2] = Math.min(255, b / m * 255); d[k + 3] = Math.min(255, m * 255);
    }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
  }
  const mix = (...parts) => { const o = [0, 0, 0]; parts.forEach(([col, w]) => { o[0] += col[0] * w; o[1] += col[1] * w; o[2] += col[2] * w; }); return o; };
  const dark = (o, k) => o.map(v => v * Math.max(0, 1 - k));

  const DESIGNS = {
    // Grande nébuleuse d'Orion : cœur blanc-vert autour du Trapèze, ailes rouges en éventail, « bouche du poisson » sombre, M43 au-dessus
    M42(x, y) {
      const n = fbm(x * 3 + 4, y * 3, 1), w = ridge(x * 4, y * 4, 2);
      const fan = Math.exp(-((x * 1.1) ** 2 + ((y - 0.05) * 1.5) ** 2) * 2.2) * (0.55 + 0.9 * n) * (0.7 + 0.5 * w);
      const core = gauss(x, y, 0.02, 0.05, 0.16, 0.13), m43 = gauss(x, y, 0.1, -0.5, 0.12, 0.1) * (0.6 + 0.6 * n);
      const lane = gauss(x, y, 0.18, -0.25, 0.22, 0.07) * 0.85 + gauss(x, y, -0.25, -0.12, 0.08, 0.2) * 0.4;
      return dark(mix([HA, 0.75 * fan + 0.5 * m43], [OIII, 0.6 * core], [HOT, 1.1 * core * core], [REFL, 0.15 * fan * (1 - n)]), lane * (1 - core));
    },
    M43(x, y) {
      const n = fbm(x * 3, y * 3, 3);
      return dark(mix([HA, gauss(x, y, 0, 0, 0.5, 0.45) * (0.5 + 0.8 * n)], [HOT, 0.6 * gauss(x, y, 0.05, 0.05, 0.08, 0.08)]), gauss(x, y, -0.2, -0.1, 0.12, 0.45) * 0.8);
    },
    // Lagune : nuage rouge allongé, coupé par une bande de poussière, « sablier » brillant
    M8(x, y) {
      const n = fbm(x * 3.5, y * 3.5, 4), w = ridge(x * 5, y * 5, 5);
      const body = gauss(x, y, 0, 0, 0.8, 0.38) * (0.5 + 0.9 * n) * (0.75 + 0.4 * w);
      const lane = Math.exp(-(((y - 0.05 + 0.25 * x) / 0.08) ** 2)) * sm(0.7, 0.1, Math.abs(x)) * 0.85;
      const glass = gauss(x, y, -0.32, 0.02, 0.07, 0.06);
      return dark(mix([HA, 0.85 * body], [OIII, 0.12 * body], [HOT, 0.9 * glass]), lane);
    },
    // Trifide : disque rouge partagé en trois par des bandes sombres, lobe bleu de poussière éclairée au-dessus
    M20(x, y) {
      const n = fbm(x * 3, y * 3, 6);
      const red = gauss(x, y, 0, 0.12, 0.45, 0.42) * (0.6 + 0.7 * n);
      const blue = gauss(x, y, 0, -0.55, 0.42, 0.3) * (0.5 + 0.7 * fbm(x * 3, y * 3, 7));
      const a = Math.atan2(y - 0.12, x), r = Math.hypot(x, y - 0.12);
      const lanes = [Math.PI / 2, -Math.PI / 6 - 0.15, -5 * Math.PI / 6 + 0.2].reduce((s, l) => { const da = Math.abs(Math.atan2(Math.sin(a - l), Math.cos(a - l))); return Math.max(s, Math.exp(-(((da * r) / (0.025 + 0.05 * r)) ** 2)) * sm(0.02, 0.1, r) * sm(0.6, 0.3, r)); }, 0);
      return mix([HA, 0.85 * red * (1 - 0.95 * lanes)], [REFL, 0.7 * blue], [HOT, 0.7 * gauss(x, y, 0, 0.12, 0.04, 0.04)]);
    },
    // Aigle : nuage rouge et doré, avec les Piliers de la création, colonnes sombres dressées au centre
    M16(x, y) {
      const n = fbm(x * 3, y * 3, 8), w = ridge(x * 6, y * 6, 9);
      const cloud = gauss(x, y, 0, -0.05, 0.62, 0.55) * (0.55 + 0.8 * n);
      const pillar = (cx, top, wid) => sm(top, top + 0.06, y) * sm(0.62, 0.5, y) * Math.exp(-(((x - cx - 0.12 * (y - 0.5)) / wid) ** 2));
      const pil = Math.min(1, pillar(-0.15, -0.15, 0.06) + pillar(0.0, 0.05, 0.05) + pillar(0.16, 0.2, 0.045)) * (0.8 + 0.2 * w);
      const rim = Math.min(1, pillar(-0.15, -0.19, 0.09) + pillar(0.0, 0.01, 0.08) + pillar(0.16, 0.16, 0.07)) - pil;
      return dark(mix([HA, 0.6 * cloud], [SII, 0.35 * cloud], [OIII, 0.2 * cloud * (1 - n)], [HOT, 0.5 * Math.max(0, rim) * cloud]), pil * 0.95);
    },
    // Oméga (le Cygne) : barre lumineuse allongée et crochet, rose et blanche
    M17(x, y) {
      const n = fbm(x * 3, y * 3, 10), w = ridge(x * 5, y * 5, 11);
      const bar = Math.exp(-(((y - 0.1 - 0.15 * x) / 0.13) ** 2)) * sm(0.75, 0.1, Math.abs(x + 0.05));
      const hook = gauss(x, y, 0.45, -0.15, 0.15, 0.3) * 0.7;
      const halo = gauss(x, y, 0, 0, 0.7, 0.55) * 0.35;
      const e = (bar + hook + halo) * (0.55 + 0.7 * n) * (0.8 + 0.3 * w);
      return mix([HA, 0.85 * e], [HOT, 0.45 * bar * bar], [OIII, 0.12 * e]);
    },
    // Carène : immense nuage rouge marbré, bande sombre en V, Eta Carinae orangée et sa nébuleuse « Homoncule »
    "Nébuleuse de la Carène"(x, y) {
      const n = fbm(x * 2.5, y * 2.5, 12), w = ridge(x * 4, y * 4, 13);
      const cloud = gauss(x, y, 0, 0, 0.75, 0.62) * (0.45 + 0.9 * n) * (0.7 + 0.5 * w);
      const v = Math.exp(-((((Math.abs(x) * 0.9 - (y + 0.05) * 0.6)) / 0.07) ** 2)) * sm(-0.2, 0.15, y) * sm(0.75, 0.35, y) * 0.75;
      const eta = gauss(x, y, -0.05, -0.12, 0.035, 0.035);
      return dark(mix([HA, 0.8 * cloud], [OIII, 0.25 * cloud * n], [SII, 0.15 * cloud], [[1, 0.7, 0.4], 1.2 * eta]), v * (1 - eta));
    },
    // M78 : nébuleuse par réflexion, éventail bleu entouré de poussière sombre
    M78(x, y) {
      const n = fbm(x * 3, y * 3, 14);
      const fan = gauss(x, y, 0.05, 0.1, 0.4, 0.5) * (0.4 + 0.9 * n);
      return dark(mix([REFL, 0.75 * fan], [HOT, 0.4 * gauss(x, y, 0, -0.1, 0.06, 0.06)]), gauss(x, y, -0.35, 0.2, 0.12, 0.4) * 0.8);
    },
    // Tête de Cheval : rideau rouge d'hydrogène (IC 434) devant lequel se découpe la silhouette sombre
    "Tête de Cheval"(x, y) {
      const n = fbm(x * 3, y * 3, 15), w = ridge(x * 5, y * 5, 16);
      const curtain = sm(0.75, -0.2, x) * gauss(x, y, -0.1, 0, 0.9, 0.85) * (0.5 + 0.7 * n) * (0.8 + 0.3 * w);
      // la tête : cou vertical, tête penchée vers la gauche, museau
      const neck = Math.exp(-(((x - 0.05) / 0.11) ** 2)) * sm(0.05, 0.15, y);
      const head = gauss(x, y, -0.05, -0.05, 0.16, 0.13) + gauss(x, y, -0.22, 0.02, 0.1, 0.07) + gauss(x, y, 0.06, -0.2, 0.06, 0.08);
      const horse = Math.min(1, neck + head);
      const base = sm(0.45, 0.6, y) * 0.9; // nuage sombre à la base
      return dark(mix([HA, 0.8 * curtain]), Math.min(1, horse + base));
    },
    // Anneau (M57) : anneau ovale, bord rouge, intérieur vert-bleu, centre presque vide
    M57(x, y) {
      const r = Math.hypot(x / 0.95, y / 0.75), n = fbm(x * 6, y * 6, 17);
      const ring = Math.exp(-(((r - 0.42) / 0.11) ** 2)) * (0.75 + 0.4 * n), outer = Math.exp(-(((r - 0.55) / 0.08) ** 2)) * 0.6;
      const inner = sm(0.42, 0.1, r) * 0.25;
      return mix([OIII, 0.55 * ring + 0.7 * inner], [HA, 0.7 * outer + 0.25 * ring], [HOT, 0.8 * gauss(x, y, 0, 0, 0.025, 0.025)]);
    },
    // Hélice : anneau épais rouge à l'extérieur, bleu-vert à l'intérieur, petits nœuds en rayons
    "Nébuleuse de l'Hélice"(x, y) {
      const r = Math.hypot(x, y * 1.08), a = Math.atan2(y, x), n = fbm(x * 5, y * 5, 18);
      const ring = Math.exp(-(((r - 0.4) / 0.16) ** 2)) * (0.65 + 0.6 * n);
      const knots = sm(0.6, 0.85, ridge(a * 6, r * 14, 23)) * sm(0.25, 0.32, r) * sm(0.48, 0.36, r);
      return mix([HA, 0.75 * ring * sm(0.3, 0.5, r) + 0.4 * knots], [OIII, 0.6 * ring * sm(0.55, 0.25, r) + 0.15 * sm(0.3, 0, r)], [HOT, 0.6 * gauss(x, y, 0, 0, 0.025, 0.025)]);
    },
    // Haltère (M27) : « trognon de pomme » vert-bleu, halo rouge plus large
    M27(x, y) {
      const n = fbm(x * 5, y * 5, 19), r = Math.hypot(x / 0.75, y / 0.62);
      const lobes = (gauss(x, y, 0, -0.28, 0.38, 0.32) + gauss(x, y, 0, 0.28, 0.38, 0.32)) * sm(0.02, 0.25, Math.abs(y) + 0.6 * (1 - Math.abs(x))) * (0.6 + 0.6 * n);
      const halo = sm(0.95, 0.4, r) * 0.35 * (0.6 + 0.8 * n);
      return mix([OIII, 0.6 * lobes], [HA, 0.55 * halo + 0.12 * lobes], [HOT, 0.7 * gauss(x, y, 0, 0, 0.025, 0.025)]);
    },
    M76(x, y) {
      const n = fbm(x * 5, y * 5, 20);
      const bar = gauss(x, y, 0, 0, 0.32, 0.14), lobes = gauss(x, y, -0.15, -0.3, 0.3, 0.22) + gauss(x, y, 0.15, 0.3, 0.3, 0.22);
      return mix([HA, 0.7 * bar + 0.35 * lobes * (0.5 + n)], [OIII, 0.35 * bar], [HOT, 0.6 * gauss(x, y, 0, 0, 0.025, 0.025)]);
    },
    // Hibou (M97) : disque vert-bleu terne, deux « yeux » sombres
    M97(x, y) {
      const r = Math.hypot(x, y), n = fbm(x * 5, y * 5, 21);
      const disk = sm(0.55, 0.42, r) * (0.55 + 0.4 * n);
      const eyes = gauss(x, y, -0.17, -0.08, 0.12, 0.12) + gauss(x, y, 0.17, 0.05, 0.12, 0.12);
      return dark(mix([OIII, 0.6 * disk], [HA, 0.15 * disk]), Math.min(0.75, eyes));
    },
    // Crabe (M1) : lueur bleutée du rayonnement du pulsar, prise dans un filet de filaments orangés
    M1(x, y) {
      const r = Math.hypot(x / 0.85, y / 0.6), w = ridge(x * 5 + 2, y * 5, 22, 6);
      const inside = sm(0.62, 0.3, r);
      const fil = sm(0.45, 0.8, w) * sm(0.7, 0.5, r);
      return mix([REFL, 0.5 * inside], [[1, 0.55, 0.3], 0.6 * fil], [HA, 0.4 * fil], [HOT, 0.25 * inside * inside * inside]);
    },
  };
  DESIGNS["Nébuleuse d'Orion"] = DESIGNS.M42;
  const cache = {};
  window.Nebulae = {
    // clé : identifiant Messier (« M42 ») ou nom de la destination
    tex(key) {
      if (!key || !DESIGNS[key]) return null;
      const PN = { M57: [0.04, 0.25], "Nébuleuse de l'Hélice": [0.06, 0.4], M27: [0.06, 0.4], M76: [0.08, 0.4], M97: [0.03, 0.2], M1: [0.05, 0.2], "Tête de Cheval": [0.06, 0.5] }[key] || [0.14, 0.6];
      return cache[key] || (cache[key] = render(DESIGNS[key], PN[0], PN[1]));
    },
    // nébuleuse diffuse quelconque : nuage rouge d'hydrogène irrégulier
    generic(seed) {
      const k = "gen" + (seed % 6);
      return cache[k] || (cache[k] = render((x, y) => {
        const n = fbm(x * 3 + seed, y * 3, seed), w = ridge(x * 5, y * 5, seed + 1);
        const e = gauss(x, y, 0, 0, 0.6, 0.5) * (0.4 + 0.9 * n) * (0.7 + 0.4 * w);
        return mix([HA, 0.8 * e], [OIII, 0.15 * e * n]);
      }));
    },
  };
})();
