// Voyage stellaire : les 88 constellations.
// Tracés et noms : d3-celestial (Olaf Frohn, licence BSD-3-Clause). Sur la carte, les figures sont dessinées sur la voûte
// céleste vue du Soleil ; dans le cockpit, chaque trait relie les vraies étoiles à leur vraie distance : en voyageant,
// on voit les constellations se déformer, puis disparaître.
(function () {
  const Const = (window.Const = { ready: false, list: [] });
  const DEG = Math.PI / 180;
  const NOTES = {
    Ori: "Le chasseur géant de la mythologie grecque. Sa ceinture de trois étoiles alignées et la nébuleuse d'Orion en font la constellation la plus reconnaissable des nuits d'hiver.",
    UMa: "Ses sept étoiles les plus brillantes forment la Grande Casserole (le Grand Chariot). En prolongeant le bord de la casserole, on trouve l'étoile polaire.",
    UMi: "L'étoile polaire est au bout de sa queue : elle indique le nord à moins d'un degré près.",
    Cas: "La reine d'Éthiopie de la mythologie grecque. Ses cinq étoiles principales dessinent un W bien visible toute l'année depuis la France.",
    Cyg: "Le Cygne vole le long de la Voie lactée. Son étoile Deneb forme, avec Véga et Altaïr, le grand triangle d'été.",
    Sco: "Le scorpion qui, selon la légende, piqua Orion : les deux constellations ne sont jamais visibles en même temps. Antarès, son cœur rouge, est une supergéante.",
    Leo: "Le lion de Némée vaincu par Héraclès. Régulus marque son cœur ; la pluie d'étoiles filantes des Léonides semble venir de sa tête.",
    Tau: "Aldébaran, l'œil rouge du Taureau, se détache devant l'amas des Hyades ; les Pléiades brillent sur son dos.",
    Cru: "La plus petite des 88 constellations, emblème de l'hémisphère sud : elle figure sur les drapeaux de l'Australie, de la Nouvelle-Zélande et du Brésil.",
    And: "La princesse enchaînée et sauvée par Persée. Elle abrite la galaxie d'Andromède, l'objet le plus lointain visible à l'œil nu (2,5 millions d'années-lumière).",
    Sgr: "Le centre de notre galaxie, avec son trou noir géant Sagittarius A*, se trouve dans sa direction. Ses étoiles principales dessinent une théière.",
    Lyr: "La lyre d'Orphée. Véga, son étoile principale, a été l'étoile polaire il y a 14 000 ans et le redeviendra dans 12 000 ans.",
    CMa: "Le grand chien d'Orion. Il contient Sirius, l'étoile la plus brillante du ciel nocturne, à seulement 8,6 années-lumière.",
    Gem: "Les jumeaux Castor et Pollux. La pluie d'étoiles filantes des Géminides, en décembre, semble en jaillir.",
    Peg: "Le cheval ailé de la mythologie. Son grand carré est le repère des nuits d'automne.",
    Per: "Le héros qui délivra Andromède. Les Perséides, la pluie d'étoiles filantes du mois d'août, semblent en provenir.",
    Cen: "Elle abrite Alpha du Centaure et Proxima, les étoiles les plus proches du Soleil, ainsi que l'amas géant Oméga du Centaure.",
    Aql: "L'aigle de Zeus. Altaïr, son étoile principale, tourne si vite sur elle-même qu'elle est nettement aplatie.",
    Boo: "Le bouvier qui conduit les ourses autour du pôle. Arcturus, son étoile principale, est la plus brillante de l'hémisphère nord céleste.",
    Aur: "Le cocher. Capella, son étoile principale, est en fait un couple de géantes jaunes.",
    Her: "Le héros Héraclès. Il contient le grand amas globulaire M13, visé en 1974 par le message d'Arecibo.",
    Oph: "Le porteur de serpent. Le Soleil le traverse chaque année du 29 novembre au 18 décembre : c'est la « 13e constellation du zodiaque ».",
  };
  const ZODIAC = new Set(["Ari", "Tau", "Gem", "Cnc", "Leo", "Vir", "Lib", "Sco", "Oph", "Sgr", "Cap", "Aqr", "Psc"]);
  Const.note = (c) => [NOTES[c.id], ZODIAC.has(c.id) ? "Constellation du zodiaque : le Soleil, la Lune et les planètes passent devant elle." : ""].filter(Boolean).join(" ");
  const dirOf = (ra, dec) => new THREE.Vector3(Math.cos(dec * DEG) * Math.cos(ra * DEG), Math.sin(dec * DEG), -Math.cos(dec * DEG) * Math.sin(ra * DEG));

  let lines = null, geo = null, verts = [], labels = [];
  const mat = new THREE.LineBasicMaterial({ color: 0x6f8fd8, transparent: true, opacity: 0.2, depthTest: false, depthWrite: false });

  function build(data) {
    Const.list = data.list;
    // chaque sommet est relié à l'étoile du catalogue la plus proche (pour sa vraie distance)
    const cat = (window.Sky && Sky.catalog) || [];
    const bright = cat.filter(c => !c.sun && c.M + 5 * Math.log10(Math.max(c.ly, 1) / 32.6156) < 6.8);
    const pairs = [];
    data.list.forEach(c => {
      c.stars = new Map();
      c.lines.forEach(seg => {
        const vs = seg.map(([ra, dec]) => {
          const dir = dirOf(ra, dec);
          let best = null, bestC = Math.cos(0.35 * DEG);
          for (const s of bright) { const c2 = dir.x * s.dir.x + dir.y * s.dir.y + dir.z * s.dir.z; if (c2 > bestC) { bestC = c2; best = s; } }
          if (best && best.name) c.stars.set(best.name, best);
          return { dir, real: best ? best.real.clone() : dir.clone().multiplyScalar(500), ra, dec };
        });
        for (let k = 0; k + 1 < vs.length; k++) pairs.push(vs[k], vs[k + 1]);
      });
      const el = document.createElement("div");
      el.className = "lbl con" + (c.rank === 1 ? " r1" : "");
      el.textContent = c.fr;
      el.dataset.key = "con:" + c.id;
      el.style.display = "none";
      labelsEl.appendChild(el);
      labels.push({ c, el, dir: dirOf(c.lbl[0], c.lbl[1]) });
    });
    verts = pairs;
    geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pairs.length * 3), 3));
    lines = new THREE.LineSegments(geo, mat);
    lines.frustumCulled = false; lines.renderOrder = -5;
    scene.add(lines);
    Const.ready = true;
    window.dispatchEvent(new Event("const-ready"));
  }

  const tmp = new THREE.Vector3(), ab = new THREE.Vector3();
  function place(el, world, cam) {
    tmp.copy(world).project(cam);
    if (tmp.z > 1 || Math.abs(tmp.x) > 1 || Math.abs(tmp.y) > 1) { el.style.display = "none"; return; }
    el.style.display = "block";
    el.style.left = ((tmp.x + 1) / 2 * innerWidth) + "px";
    el.style.top = ((1 - tmp.y) / 2 * innerHeight) + "px";
  }
  // appelé à chaque image par sky.js, avant le rendu : carte (viewer null) ou cockpit (position et vitesse du vaisseau)
  function onFrame(cam, viewer, beta, head) {
    if (!lines) return;
    const on = !!VIEW.cat.constellations && !(cam.fov < 12); // pas de figures dans un champ de jumelles
    lines.visible = on;
    if (!on) { labels.forEach(l => { l.el.style.display = "none"; }); return; }
    const pos = geo.attributes.position.array;
    if (!viewer) {
      // carte : voûte céleste autour de la caméra, vue depuis le Soleil
      const R = Math.min(cam.far * 0.8, 12000), o = cam.position;
      verts.forEach((v, k) => { pos[k * 3] = o.x + v.dir.x * R; pos[k * 3 + 1] = o.y + v.dir.y * R; pos[k * 3 + 2] = o.z + v.dir.z * R; });
      mat.opacity = 0.2;
      const show = VIEW.labels === "aucun" ? 0 : VIEW.labels === "tous" ? 3 : 1;
      labels.forEach(l => { if (l.c.rank > show) { l.el.style.display = "none"; return; } place(l.el, tmp.copy(l.dir).multiplyScalar(R).add(o), cam); });
    } else {
      // cockpit : les vraies étoiles vues du vaisseau, avec l'aberration de la lumière
      const R = 1e5;
      verts.forEach((v, k) => {
        Sky.aberrate(v.real, viewer, beta, head, ab);
        ab.sub(viewer).normalize().multiplyScalar(R).add(viewer);
        pos[k * 3] = ab.x; pos[k * 3 + 1] = ab.y; pos[k * 3 + 2] = ab.z;
      });
      // les figures n'ont plus de sens loin du Soleil : elles s'estompent au-delà de quelques centaines d'années-lumière
      const far = viewer.length();
      mat.opacity = 0.3 * Math.max(0, Math.min(1, 1.3 - far / 400));
      labels.forEach(l => {
        if (l.c.rank > 1 || mat.opacity < 0.05) { l.el.style.display = "none"; return; }
        const real = l.c.stars.size ? [...l.c.stars.values()].reduce((s, x) => s.add(x.real), new THREE.Vector3()).divideScalar(l.c.stars.size) : l.dir.clone().multiplyScalar(300);
        Sky.aberrate(real, viewer, beta, head, ab);
        place(l.el, ab, cam);
      });
    }
    geo.attributes.position.needsUpdate = true;
  }
  Const.brightest = (c) => [...c.stars.values()].map(s => ({ s, m: s.M + 5 * Math.log10(Math.max(s.ly, 1) / 32.6156) })).sort((a, b) => a.m - b.m);

  function start() {
    fetch("data/constellations.json").then(r => r.json()).then(d => { build(d); Sky.onFrame = onFrame; }).catch(e => console.warn("constellations indisponibles", e));
  }
  if (window.Sky && Sky.ready) start(); else window.addEventListener("sky-ready", start, { once: true });
})();
