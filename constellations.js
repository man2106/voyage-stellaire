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
    Ant: "Elle représente la pompe à air, inventée au XVIIe siècle. Une des 14 constellations créées vers 1752 par l'abbé Nicolas-Louis de Lacaille, qui cartographia le ciel austral depuis le cap de Bonne-Espérance et leur donna des noms d'instruments des sciences et des arts. Ses étoiles sont toutes pâles.",
    Aps: "Oiseau de paradis, oiseau exotique de Nouvelle-Guinée, tout près du pôle sud céleste. Créée par les navigateurs néerlandais Keyser et de Houtman lors de leur voyage vers les Indes (1595-1597), pour cartographier le ciel austral.",
    Aqr: "Le porteur d'eau, verse sa cruche vers le Poisson austral. Elle contient la nébuleuse de l'Hélice, une des nébuleuses planétaires les plus proches, et l'amas globulaire M2.",
    Ara: "L'autel sur lequel les dieux de l'Olympe jurèrent fidélité avant d'affronter les Titans. Une des 48 constellations décrites par Ptolémée au IIe siècle.",
    Ari: "Le bélier à la toison d'or de la légende de Jason. Il y a 2 000 ans, le Soleil s'y trouvait à l'équinoxe de printemps ; on appelle encore ce point le « point vernal », ou point gamma.",
    Cae: "Le burin du graveur. Une des 14 constellations créées vers 1752 par l'abbé Nicolas-Louis de Lacaille, qui cartographia le ciel austral depuis le cap de Bonne-Espérance et leur donna des noms d'instruments des sciences et des arts.",
    Cam: "Une grande constellation très pâle près du pôle nord céleste, créée par Petrus Plancius vers 1613. La girafe y figure à côté de l'étoile polaire.",
    Cnc: "Le crabe envoyé par Héra contre Héraclès, écrasé sous son pied. Ses étoiles sont pâles mais elle abrite l'amas de la Crèche (M44), visible à l'œil nu.",
    CVn: "Les deux lévriers du Bouvier, qui chassent les Ourses autour du pôle. Créée par l'astronome Johannes Hevelius de Dantzig, publiée en 1690 pour combler un vide entre des constellations plus anciennes. On y trouve la galaxie du Tourbillon (M51) et l'étoile Cor Caroli, « le cœur de Charles ».",
    CMi: "Le petit chien d'Orion. Son étoile Procyon forme avec Sirius et Bételgeuse le grand triangle d'hiver.",
    Cap: "La chèvre à queue de poisson, image du dieu Pan. Le tropique du Capricorne doit son nom au fait que le Soleil s'y trouvait, il y a 2 000 ans, au solstice de décembre.",
    Car: "La carène du navire Argo de Jason, ancienne constellation découpée en trois par Lacaille. Elle contient Canopus, deuxième étoile la plus brillante du ciel, et Eta Carinae, une étoile géante instable.",
    Cep: "Le roi Céphée, époux de Cassiopée et père d'Andromède. Son étoile Delta Cephei a donné son nom aux céphéides, étoiles pulsantes qui servent à mesurer les distances des galaxies.",
    Cet: "Le monstre marin auquel Andromède devait être sacrifiée. Elle abrite Mira, la « merveilleuse », première étoile variable connue, et Tau Ceti, une étoile semblable au Soleil à 12 années-lumière.",
    Cha: "Le caméléon, près du pôle sud céleste. Créée par les navigateurs néerlandais Keyser et de Houtman lors de leur voyage vers les Indes (1595-1597), pour cartographier le ciel austral.",
    Cir: "Le compas des dessinateurs et des géomètres. Une des 14 constellations créées vers 1752 par l'abbé Nicolas-Louis de Lacaille, qui cartographia le ciel austral depuis le cap de Bonne-Espérance et leur donna des noms d'instruments des sciences et des arts.",
    Col: "La colombe de Noé qui revint avec un rameau d'olivier. Créée par Petrus Plancius en 1592 avec des étoiles situées sous Orion et le Lièvre.",
    Com: "La chevelure de la reine Bérénice d'Égypte, qui offrit ses cheveux aux dieux pour le retour de son mari. Le pôle nord de notre galaxie s'y trouve : en regardant de ce côté, on voit loin hors de la Voie lactée, vers l'amas de galaxies de Coma.",
    CrA: "La couronne australe, petit arc d'étoiles aux pieds du Sagittaire. Une des 48 constellations décrites par Ptolémée au IIe siècle.",
    CrB: "La couronne offerte à Ariane par Dionysos : un joli demi-cercle d'étoiles. Elle abrite T Coronae Borealis, une étoile qui explose en nova environ tous les 80 ans (1866, 1946).",
    Crv: "Le corbeau d'Apollon, puni pour avoir menti. Ses quatre étoiles forment un trapèze ; à côté se trouvent les galaxies des Antennes, deux galaxies en collision.",
    Crt: "La coupe d'Apollon, posée sur le dos de l'Hydre près du Corbeau. Une des 48 constellations décrites par Ptolémée au IIe siècle.",
    Del: "Le dauphin de Poséidon, petite constellation en forme de losange. Deux de ses étoiles, Sualocin et Rotanev, cachent à l'envers le nom de l'astronome Nicolaus Venator, qui les nomma en 1814.",
    Dor: "La dorade (le coryphène), un poisson des mers chaudes. Créée par les navigateurs néerlandais Keyser et de Houtman lors de leur voyage vers les Indes (1595-1597), pour cartographier le ciel austral. Elle abrite la plus grande partie du Grand Nuage de Magellan, une galaxie satellite de la nôtre.",
    Dra: "Le dragon Ladon, gardien des pommes d'or du jardin des Hespérides. Son étoile Thuban était l'étoile polaire à l'époque des pyramides d'Égypte, il y a 4 700 ans.",
    Equ: "Le petit cheval, deuxième plus petite des 88 constellations, juste à côté de Pégase. Une des 48 constellations décrites par Ptolémée au IIe siècle.",
    Eri: "Le fleuve Éridan, long serpent d'étoiles qui part d'Orion et coule jusqu'au ciel austral. Il se termine par Achernar, « la fin du fleuve » ; Epsilon Eridani, à 10,5 années-lumière, a une planète.",
    For: "Le fourneau des chimistes. Une des 14 constellations créées vers 1752 par l'abbé Nicolas-Louis de Lacaille, qui cartographia le ciel austral depuis le cap de Bonne-Espérance et leur donna des noms d'instruments des sciences et des arts. Le télescope Hubble y a pris l'image la plus profonde de l'Univers (Hubble Ultra Deep Field).",
    Gru: "La grue, un échassier. Créée par les navigateurs néerlandais Keyser et de Houtman lors de leur voyage vers les Indes (1595-1597), pour cartographier le ciel austral.",
    Hor: "L'horloge à pendule, alors l'instrument le plus précis des astronomes. Une des 14 constellations créées vers 1752 par l'abbé Nicolas-Louis de Lacaille, qui cartographia le ciel austral depuis le cap de Bonne-Espérance et leur donna des noms d'instruments des sciences et des arts.",
    Hya: "L'hydre de Lerne, monstre à plusieurs têtes tué par Héraclès. C'est la plus grande des 88 constellations ; son étoile principale, Alphard, est « la solitaire » car aucune étoile brillante ne l'entoure.",
    Hyi: "Le serpent d'eau mâle, près du pôle sud céleste, entre les deux Nuages de Magellan. Créée par les navigateurs néerlandais Keyser et de Houtman lors de leur voyage vers les Indes (1595-1597), pour cartographier le ciel austral.",
    Ind: "Un Indien d'Amérique ou des Indes, armé de flèches. Créée par les navigateurs néerlandais Keyser et de Houtman lors de leur voyage vers les Indes (1595-1597), pour cartographier le ciel austral. Epsilon Indi, une naine orange à 12 années-lumière, est accompagnée de deux naines brunes et d'une planète géante.",
    Lac: "Le lézard, petite constellation en zigzag entre le Cygne et Andromède. Créée par l'astronome Johannes Hevelius de Dantzig, publiée en 1690 pour combler un vide entre des constellations plus anciennes. Son objet BL Lacertae a donné son nom aux blazars, des galaxies dont le jet est pointé vers nous.",
    LMi: "Le petit lion, posé au-dessus du Lion. Créée par l'astronome Johannes Hevelius de Dantzig, publiée en 1690 pour combler un vide entre des constellations plus anciennes.",
    Lep: "Le lièvre chassé par Orion, sous ses pieds. Une des 48 constellations décrites par Ptolémée au IIe siècle.",
    Lib: "La balance de la justice : la seule constellation du zodiaque qui représente un objet. Ses étoiles formaient autrefois les pinces du Scorpion, d'où leurs noms arabes, Zubenelgenubi et Zubeneschamali, « la pince du sud » et « la pince du nord ».",
    Lup: "Le loup, animal tenu par le Centaure. Une des 48 constellations décrites par Ptolémée au IIe siècle.",
    Lyn: "Le lynx : ses étoiles sont si pâles qu'il faudrait, selon son créateur, des yeux de lynx pour la voir. Créée par l'astronome Johannes Hevelius de Dantzig, publiée en 1690 pour combler un vide entre des constellations plus anciennes.",
    Men: "La montagne de la Table, qui domine la ville du Cap, d'où Lacaille observait : la seule constellation qui porte le nom d'un lieu sur Terre. Une des 14 constellations créées vers 1752 par l'abbé Nicolas-Louis de Lacaille, qui cartographia le ciel austral depuis le cap de Bonne-Espérance et leur donna des noms d'instruments des sciences et des arts. Une partie du Grand Nuage de Magellan s'y trouve.",
    Mic: "Le microscope. Une des 14 constellations créées vers 1752 par l'abbé Nicolas-Louis de Lacaille, qui cartographia le ciel austral depuis le cap de Bonne-Espérance et leur donna des noms d'instruments des sciences et des arts.",
    Mon: "La licorne, créée par Petrus Plancius vers 1613, entre Orion et le Petit Chien. Pâle à l'œil nu, elle est riche en nébuleuses : la Rosette, le Cône, l'amas de l'Arbre de Noël.",
    Mus: "La mouche, juste sous la Croix du Sud. Créée par les navigateurs néerlandais Keyser et de Houtman lors de leur voyage vers les Indes (1595-1597), pour cartographier le ciel austral.",
    Nor: "L'équerre et la règle des dessinateurs. Une des 14 constellations créées vers 1752 par l'abbé Nicolas-Louis de Lacaille, qui cartographia le ciel austral depuis le cap de Bonne-Espérance et leur donna des noms d'instruments des sciences et des arts.",
    Oct: "L'octant, instrument de navigation. Une des 14 constellations créées vers 1752 par l'abbé Nicolas-Louis de Lacaille, qui cartographia le ciel austral depuis le cap de Bonne-Espérance et leur donna des noms d'instruments des sciences et des arts. Elle contient le pôle sud céleste ; l'étoile polaire du sud, Sigma Octantis, est à peine visible à l'œil nu.",
    Pav: "Le paon, l'oiseau d'Héra. Créée par les navigateurs néerlandais Keyser et de Houtman lors de leur voyage vers les Indes (1595-1597), pour cartographier le ciel austral. Elle contient NGC 6752, un des plus beaux amas globulaires du ciel.",
    Phe: "Le phénix, l'oiseau qui renaît de ses cendres. Créée par les navigateurs néerlandais Keyser et de Houtman lors de leur voyage vers les Indes (1595-1597), pour cartographier le ciel austral.",
    Pic: "Le chevalet du peintre. Une des 14 constellations créées vers 1752 par l'abbé Nicolas-Louis de Lacaille, qui cartographia le ciel austral depuis le cap de Bonne-Espérance et leur donna des noms d'instruments des sciences et des arts. L'étoile Bêta Pictoris est entourée d'un disque de poussière où se forment des planètes.",
    Psc: "Deux poissons reliés par un ruban : Aphrodite et Éros se changèrent en poissons pour fuir le monstre Typhon. Le point vernal, où se trouve le Soleil à l'équinoxe de printemps, est aujourd'hui dans cette constellation.",
    PsA: "Le poisson austral, qui boit l'eau versée par le Verseau. Son étoile Fomalhaut, « la bouche du poisson », est entourée d'un anneau de poussière photographié par Hubble et James Webb.",
    Pup: "La poupe du navire Argo de Jason, ancienne constellation découpée par Lacaille. Son étoile Naos est l'une des étoiles les plus chaudes visibles à l'œil nu.",
    Pyx: "La boussole des marins. Une des 14 constellations créées vers 1752 par l'abbé Nicolas-Louis de Lacaille, qui cartographia le ciel austral depuis le cap de Bonne-Espérance et leur donna des noms d'instruments des sciences et des arts.",
    Ret: "Le réticule, les fils croisés de la lunette avec laquelle Lacaille mesurait la position des étoiles. Une des 14 constellations créées vers 1752 par l'abbé Nicolas-Louis de Lacaille, qui cartographia le ciel austral depuis le cap de Bonne-Espérance et leur donna des noms d'instruments des sciences et des arts.",
    Sge: "La flèche, troisième plus petite constellation, au milieu de la Voie lactée d'été. Une des 48 constellations décrites par Ptolémée au IIe siècle.",
    Scl: "L'atelier du sculpteur. Une des 14 constellations créées vers 1752 par l'abbé Nicolas-Louis de Lacaille, qui cartographia le ciel austral depuis le cap de Bonne-Espérance et leur donna des noms d'instruments des sciences et des arts. Le pôle sud de notre galaxie s'y trouve ; elle abrite la galaxie du Sculpteur (NGC 253).",
    Sct: "Le bouclier du roi de Pologne Jean III Sobieski, vainqueur des Ottomans à Vienne en 1683, créé en son honneur par Hevelius. Elle est posée sur une partie très brillante de la Voie lactée et contient l'amas du Canard sauvage (M11).",
    Ser: "Le serpent tenu par Ophiuchus : la seule constellation en deux morceaux, la Tête et la Queue, de part et d'autre de son porteur. Les Piliers de la création, dans la nébuleuse de l'Aigle, se trouvent dans la Queue.",
    Sex: "Le sextant avec lequel Hevelius mesurait les étoiles, détruit dans l'incendie de son observatoire en 1679. Créée par l'astronome Johannes Hevelius de Dantzig, publiée en 1690 pour combler un vide entre des constellations plus anciennes.",
    Tel: "Le télescope, l'instrument roi des astronomes. Une des 14 constellations créées vers 1752 par l'abbé Nicolas-Louis de Lacaille, qui cartographia le ciel austral depuis le cap de Bonne-Espérance et leur donna des noms d'instruments des sciences et des arts.",
    Tri: "Un petit triangle d'étoiles près d'Andromède, connu depuis l'Antiquité. Il abrite la galaxie du Triangle (M33), troisième grande galaxie du Groupe local, que l'on devine à l'œil nu sous un ciel très noir.",
    TrA: "Un triangle bien visible près d'Alpha du Centaure. Créée par les navigateurs néerlandais Keyser et de Houtman lors de leur voyage vers les Indes (1595-1597), pour cartographier le ciel austral.",
    Tuc: "Le toucan, oiseau d'Amérique du Sud au grand bec. Créée par les navigateurs néerlandais Keyser et de Houtman lors de leur voyage vers les Indes (1595-1597), pour cartographier le ciel austral. Il abrite le Petit Nuage de Magellan et le splendide amas globulaire 47 Tucanae.",
    Vel: "Les voiles du navire Argo de Jason, ancienne constellation découpée par Lacaille. On y trouve les filaments d'une supernova vieille de 11 000 ans et son pulsar, qui tourne 11 fois par seconde.",
    Vir: "La vierge, souvent associée à Déméter ou à Astrée, déesse de la justice. Deuxième plus grande constellation, elle contient Spica et l'amas de galaxies de la Vierge, dont la galaxie M87, dont le trou noir géant a été photographié en 2019.",
    Vol: "Le poisson volant, qui jaillit des mers tropicales. Créée par les navigateurs néerlandais Keyser et de Houtman lors de leur voyage vers les Indes (1595-1597), pour cartographier le ciel austral.",
    Vul: "Le petit renard tenant une oie. Créée par l'astronome Johannes Hevelius de Dantzig, publiée en 1690 pour combler un vide entre des constellations plus anciennes. Elle abrite la nébuleuse de l'Haltère (M27), et le premier pulsar y a été découvert en 1967 par Jocelyn Bell.",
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
