// Voyage stellaire : descriptions des objets.
// Chaque objet de l'app a une courte description, même sans connexion :
//  - textes écrits pour les planètes, quelques lunes, les objets Messier remarquables et les « repères »
//    (zones du Système solaire, nuages interstellaires, bras de la galaxie…) ;
//  - descriptions composées à partir des données du catalogue pour les milliers d'étoiles,
//    les exoplanètes et les autres objets du ciel profond.
(function () {
  const Desc = (window.Desc = {});
  const nf = (x, d = 0) => Number(x).toLocaleString("fr-FR", { maximumFractionDigits: d });
  const big = (x) => x >= 1e9 ? `${nf(x / 1e9, x < 1e10 ? 1 : 0)} milliard${x >= 2e9 ? "s" : ""}` : x >= 1e6 ? `${nf(x / 1e6, x < 1e7 ? 1 : 0)} million${x >= 2e6 ? "s" : ""}` : nf(x);
  const years = (ly) => ly < 1 ? "moins d'un an" : `${big(Math.round(ly))} an${ly >= 2 ? "s" : ""}`;
  const cap = (t) => t ? t[0].toUpperCase() + t.slice(1) : t;

  // ---------- Système solaire : planètes et lunes sans texte ----------
  Desc.sol = {
    "Mercure": "La plus petite planète et la plus proche du Soleil. Sans atmosphère pour garder la chaleur, elle passe de 430 °C le jour à −180 °C la nuit, et une de ses journées dure 176 jours terrestres.",
    "Vénus": "La planète la plus chaude (465 °C) : son épaisse atmosphère de gaz carbonique et ses nuages d'acide sulfurique piègent la chaleur. Elle tourne à l'envers, et son jour est plus long que son année. C'est l'« étoile du berger », l'astre le plus brillant après le Soleil et la Lune.",
    "Terre": "Notre planète, la seule où l'on connaît la vie. L'eau liquide couvre 71 % de sa surface et son champ magnétique la protège du vent solaire. Elle s'est formée il y a 4,5 milliards d'années.",
    "Mars": "La planète rouge, couleur de la rouille de son sol. Elle abrite Olympus Mons, le plus grand volcan du Système solaire, et d'anciennes vallées creusées par l'eau ; les robots Curiosity et Perseverance y cherchent des traces de vie passée.",
    "Jupiter": "La plus grande planète : plus de deux fois la masse de toutes les autres réunies. Cette boule de gaz a une tempête plus grande que la Terre, la Grande Tache rouge, et près d'une centaine de lunes.",
    "Saturne": "La planète aux anneaux : des milliards de blocs de glace sur 280 000 km de large mais quelques dizaines de mètres d'épaisseur. Moins dense que l'eau, elle détient le record de lunes connues (plus de 270), dont Titan et Encelade.",
    "Uranus": "Géante de glace couchée sur le côté : son axe est incliné de 98°, si bien que chaque pôle connaît 42 ans de jour puis 42 ans de nuit. Une seule sonde l'a visitée, Voyager 2, en 1986.",
    "Neptune": "La planète la plus lointaine, découverte en 1846 par le calcul (Urbain Le Verrier) avant d'être vue au télescope. Ses vents, les plus rapides du Système solaire, dépassent 2 000 km/h.",
    "Makemake": "Planète naine de la ceinture de Kuiper, d'environ 1 430 km, découverte peu après Pâques 2005 et nommée d'après le dieu créateur de l'île de Pâques. Une petite lune sombre tourne autour d'elle.",
    "Téthys": "Lune de Saturne de 1 060 km, faite presque entièrement de glace d'eau. Elle porte un cratère géant, Ulysse (450 km), et un canyon qui fait les trois quarts de son tour.",
    "Dioné": "Lune de Saturne de 1 120 km, striée de falaises de glace brillantes. Les mesures de la sonde Cassini suggèrent un océan d'eau liquide sous sa croûte.",
    "Ariel": "Lune d'Uranus de 1 160 km, la plus brillante et à la surface la plus jeune, sillonnée de canyons. Comme ses sœurs, elle porte un nom tiré de Shakespeare (La Tempête).",
    "Umbriel": "Lune d'Uranus de 1 170 km, la plus sombre des grandes lunes d'Uranus. Un mystérieux anneau clair, au bord du cratère Wunda, tranche sur sa surface.",
    "Obéron": "La plus éloignée des grandes lunes d'Uranus (1 520 km), criblée de cratères. Son nom est celui du roi des fées du Songe d'une nuit d'été de Shakespeare.",
  };

  // ---------- Ciel profond : objets Messier ----------
  const M = {
    M4: "Le plus proche des amas globulaires, à environ 7 000 années-lumière, près d'Antarès dans le Scorpion. Il contient de vieilles naines blanches qui ont servi à mesurer l'âge de la galaxie.",
    M6: "Amas ouvert du Scorpion dont les étoiles dessinent un papillon aux ailes déployées, visible aux jumelles.",
    M7: "Amas ouvert brillant du Scorpion, visible à l'œil nu : l'astronome Ptolémée le décrivait déjà vers l'an 130, d'où son surnom d'amas de Ptolémée.",
    M8: "Grande pouponnière d'étoiles du Sagittaire, visible à l'œil nu sous un ciel noir : une lueur rose coupée d'une bande sombre, qui lui donne l'air d'un lagon.",
    M11: "Un des amas ouverts les plus riches (près de 3 000 étoiles) ; ses étoiles brillantes forment un V qui rappelle un vol de canards.",
    M15: "Amas globulaire très dense de Pégase, parmi les plus vieux connus (environ 12 milliards d'années) ; il abrite une nébuleuse planétaire, chose rare.",
    M17: "Pouponnière d'étoiles du Sagittaire, aussi appelée nébuleuse du Cygne pour sa forme ; ses jeunes étoiles massives illuminent le gaz.",
    M20: "Nébuleuse du Sagittaire découpée en trois par des bandes de poussière ; la partie rouge brille par elle-même, la partie bleue reflète la lumière d'étoiles voisines.",
    M22: "Un des amas globulaires les plus brillants et proches, dans le Sagittaire, visible à l'œil nu sous un bon ciel. Il fut l'un des premiers découverts (1665).",
    M27: "La première nébuleuse planétaire découverte (Messier, 1764) : la coquille de gaz rejetée par une étoile mourante, en forme de pomme ou d'haltère.",
    M32: "Petite galaxie elliptique compagne de la galaxie d'Andromède ; elle a sans doute perdu ses étoiles extérieures, arrachées par sa grande voisine.",
    M35: "Amas ouvert des Gémeaux, visible aux jumelles près du pied de Castor.",
    M41: "Amas ouvert brillant situé juste au sud de Sirius, visible à l'œil nu sous un ciel noir.",
    M43: "Petite partie de la grande nébuleuse d'Orion, séparée d'elle par une bande de poussière sombre.",
    M44: "La Crèche, ou amas de la Ruche : un essaim d'étoiles du Cancer visible à l'œil nu comme une tache laiteuse. Galilée fut le premier à y voir des étoiles en 1609.",
    M54: "Amas globulaire qui n'appartient pas à notre galaxie : il est au cœur de la galaxie naine du Sagittaire, en train d'être absorbée par la Voie lactée.",
    M64: "Galaxie surnommée l'Œil noir : une épaisse bande de poussière passe devant son noyau brillant. Son gaz extérieur tourne en sens inverse de ses étoiles.",
    M65: "Galaxie spirale du Lion qui forme, avec M66 et NGC 3628, le célèbre Triplet du Lion.",
    M66: "Galaxie spirale du Lion, déformée par l'attraction de ses voisines du Triplet du Lion (M65 et NGC 3628).",
    M74: "Galaxie spirale vue parfaitement de face, aux bras bien dessinés ; elle est si pâle qu'on la surnomme la galaxie fantôme.",
    M76: "Nébuleuse planétaire de Persée, l'une des plus pâles du catalogue de Messier, qui ressemble à une petite M27.",
    M77: "Galaxie à noyau actif (galaxie de Seyfert) : un trou noir géant y avale de la matière et fait briller son centre.",
    M78: "La plus brillante des nébuleuses par réflexion : de la poussière d'Orion qui renvoie la lumière bleutée d'étoiles jeunes voisines.",
    M81: "Grande galaxie spirale de la Grande Ourse, dite galaxie de Bode, à 12 millions d'années-lumière. Elle déforme sa voisine M82.",
    M82: "Galaxie du Cigare : vue par la tranche, elle forme des étoiles à un rythme effréné depuis sa rencontre avec M81, et des vents de gaz s'échappent de son centre.",
    M83: "Le Moulinet austral, galaxie spirale barrée de l'Hydre ; elle a connu un nombre record d'explosions de supernovæ observées.",
    M84: "Galaxie du cœur de l'amas de la Vierge ; avec M86, elle ouvre la chaîne de Markarian, un alignement de galaxies.",
    M86: "Galaxie de l'amas de la Vierge qui fonce vers nous à 240 km/s, l'un des rares objets du ciel profond à se rapprocher.",
    M87: "Galaxie géante du centre de l'amas de la Vierge. Son trou noir central, de 6,5 milliards de masses solaires, est le premier jamais photographié (Event Horizon Telescope, 2019).",
    M97: "Nébuleuse planétaire de la Grande Ourse dont deux taches sombres évoquent les yeux d'un hibou.",
    M101: "Le Moulinet, grande galaxie spirale vue de face, près de deux fois plus large que la Voie lactée.",
    M102: "L'identité de cet objet est discutée : on pense qu'il s'agit de la galaxie lenticulaire du Fuseau (NGC 5866), vue par la tranche.",
    M104: "La galaxie du Sombrero : vue presque par la tranche, son gros bulbe lumineux est barré d'une bande de poussière, comme le bord d'un chapeau.",
    M106: "Galaxie spirale des Chiens de Chasse dont le trou noir central projette des jets qui dessinent deux bras supplémentaires.",
    M110: "Petite galaxie elliptique compagne de la galaxie d'Andromède.",
  };
  const KIND_NOTE = {
    "amas globulaire": "Amas globulaire : une boule serrée de centaines de milliers d'étoiles parmi les plus vieilles de la galaxie (plus de 10 milliards d'années), qui tourne autour du centre de la Voie lactée.",
    "amas ouvert": "Amas ouvert : quelques centaines d'étoiles nées ensemble dans le même nuage de gaz. Elles se disperseront peu à peu dans la galaxie.",
    "nébuleuse": "Nuage de gaz et de poussières éclairé par de jeunes étoiles : une pouponnière où naissent de nouvelles étoiles.",
    "nébuleuse planétaire": "Coquille de gaz rejetée par une étoile comme le Soleil en fin de vie ; son cœur devient une naine blanche. Rien à voir avec une planète : le nom vient de leur aspect de petit disque dans les premières lunettes.",
    "rémanent de supernova": "Les débris d'une étoile massive qui a explosé en supernova, toujours en expansion.",
    "galaxie": "Une autre galaxie, qui compte des milliards d'étoiles.",
  };
  Desc.dso = (o) => {
    const m = (/\b(M\d+)\b/.exec(o.name) || [])[1];
    let t = (m && M[m]) || KIND_NOTE[o.kind] || "";
    if (o.kind === "galaxie" && !(m && M[m]) && o.ly > 4.5e7 && o.ly < 6.6e7) t += " Elle fait partie de l'amas de la Vierge, le grand amas de galaxies le plus proche.";
    if (o.ly >= 1e6) t += ` Sa lumière est partie il y a ${big(Math.round(o.ly / 1e5) * 1e5)} d'années.`;
    else if (o.ly) t += ` Sa lumière a voyagé ${years(o.ly)} pour nous parvenir.`;
    return t.trim();
  };

  // ---------- Étoiles du catalogue ----------
  const COLOR = { O: "bleue", B: "bleu-blanc", A: "blanche", F: "blanc-jaune", G: "jaune", K: "orange", M: "rouge", C: "rouge (étoile carbonée)", S: "rouge", N: "rouge (étoile carbonée)", R: "rouge (étoile carbonée)" };
  const colorBV = (bv) => bv == null ? "" : bv < 0 ? "bleu-blanc" : bv < 0.3 ? "blanche" : bv < 0.58 ? "blanc-jaune" : bv < 0.81 ? "jaune" : bv < 1.4 ? "orange" : "rouge";
  // abréviation de constellation dans un nom de Bayer ou de Flamsteed (« ζ Oph », « 61 Cyg »)
  let conById = null, conByStar = null;
  function constellationOf(c) {
    if (!(window.Const && Const.ready)) return null;
    if (!conById) {
      conById = new Map(Const.list.map(x => [x.id.toLowerCase(), x]));
      conByStar = new Map();
      Const.list.forEach(x => x.stars && x.stars.forEach((s, n) => conByStar.set(n, x)));
    }
    const ab = / ([A-Z][A-Za-z]{2})$/.exec(c.name || "");
    return (ab && conById.get(ab[1].toLowerCase())) || conByStar.get(c.name) || null;
  }
  const PERSON = new Set(["Andromède", "Cassiopée", "Céphée", "Hercule", "Ophiuchus", "Orion", "Pégase", "Persée", "Eridan"]);
  const FEM = new Set(["Machine Pneumatique", "Girafe", "Carène", "Baleine", "Colombe", "Chevelure de Bérénice", "Couronne Australe", "Couronne Boréale", "Coupe", "Croix du Sud",
    "Dorade", "Grue", "Horloge", "Hydre Femelle", "Hydre Mâle", "Balance", "Lyre", "Table", "Licorne", "Mouche", "Règle", "Poupe", "Boussole", "Flèche", "Grande Ourse", "Petite Ourse", "Vierge"]);
  const deLa = (fr) => PERSON.has(fr) ? (/^([AEÉIOU]|H)/.test(fr) ? `d'${fr}` : `de ${fr}`) : /^(Poissons|Gémeaux|Chiens|Voiles)/.test(fr) ? `des ${fr}` : /^([AEÉIOU]|Hydre|Horloge)/.test(fr) ? `de l'${fr}` : FEM.has(fr) ? `de la ${fr}` : `du ${fr}`;
  Desc.star = (c) => {
    const sp = c.sp || "", L0 = sp[0] || "", lum0 = (/(Iab|Ia|Ib|III|II|IV|VI|V|I)(?![IV])/.exec(sp.slice(1)) || [])[1] || "";
    // pas de classe de luminosité : une étoile rouge ou orange aussi faible est une naine
    const lum = lum0 || (/[KM]/.test(L0) && c.M > 6 ? "V" : "");
    const col = COLOR[L0] || colorBV(c.bv);
    let type, what = "";
    if (L0 === "D") { type = "Naine blanche"; what = "le cœur mis à nu d'une étoile morte : aussi massive que le Soleil mais de la taille de la Terre."; }
    else if (/^I/.test(lum) && !/^IV/.test(lum) && lum !== "III" && lum !== "II") { type = `Supergéante ${col}`; what = "une des étoiles les plus lumineuses de la galaxie, qui finira sans doute en supernova."; }
    else if (lum === "II") { type = `Géante lumineuse ${col}`; what = "une étoile massive en fin de vie, devenue énorme."; }
    else if (lum === "III") { type = `Géante ${col}`; what = /[KMCSNR]/.test(L0) ? "une étoile en fin de vie : son cœur a épuisé son hydrogène et elle a gonflé jusqu'à des dizaines de fois la taille du Soleil." : "une étoile qui a épuisé l'hydrogène de son cœur et commence à grossir."; }
    else if (lum === "IV") { type = `Sous-géante ${col}`; what = "elle a commencé à épuiser son hydrogène et à grossir."; }
    else if (lum === "V" || lum === "VI") {
      type = L0 === "M" ? "Naine rouge" : L0 === "K" ? "Naine orange" : L0 === "G" ? "Naine jaune" : `Étoile ${col}`;
      what = { O: "une des étoiles les plus chaudes et massives qui soient ; elle ne vivra que quelques millions d'années.", B: "une étoile jeune, chaude et massive, qui brûle vite son carburant.",
        A: "une étoile deux à trois fois plus massive que le Soleil, comme Sirius ou Véga.", F: "un peu plus grande et plus chaude que le Soleil.",
        G: "une étoile de la même famille que notre Soleil.", K: "un peu plus petite et plus froide que le Soleil, elle vivra plus longtemps que lui.",
        M: "petite et froide, c'est le type d'étoile le plus répandu de la galaxie ; elle peut briller des centaines de milliards d'années." }[L0] || "";
    } else type = col ? `Étoile ${col}` : "Étoile";
    const parts = [what ? `${type} : ${what}` : `${type}.`];
    if (c.M != null && c.ly && !c.far) {
      const L = Math.pow(10, (4.83 - c.M) / 2.5);
      const r2 = (x) => { const k = Math.pow(10, Math.max(0, Math.floor(Math.log10(x)) - 1)); return Math.round(x / k) * k; }; // 2 chiffres significatifs
      if (L >= 1.5) parts.push(`Elle brille environ ${big(r2(L))} fois plus que le Soleil.`);
      else if (L <= 0.67) parts.push(`Elle brille environ ${big(r2(1 / L))} fois moins que le Soleil.`);
    }
    const app = c.M + 5 * Math.log10(Math.max(c.ly, 1) / 32.6156);
    const con = constellationOf(c);
    const where = con ? ` dans la constellation ${deLa(con.fr)}` : "";
    parts.push(app < 1.5 ? `C'est l'une des étoiles les plus brillantes du ciel${where ? "," + where : ""}.` : app < 6 ? `Visible à l'œil nu${where}.` : `Trop pâle pour l'œil nu${where ? `, elle se trouve${where}` : ""} : il faut des jumelles ou un télescope.`);
    if (c.ly) parts.push(c.far ? "Sa distance est mal connue." : `Sa lumière a voyagé ${years(c.ly)} pour nous parvenir.`);
    return parts.join(" ");
  };

  // ---------- Exoplanètes ----------
  Desc.exo = (s, p) => {
    const kind = { rocheuse: "Planète rocheuse", terre: "Planète rocheuse", superterre: "Super-Terre", glacée: "Géante de glace", gazeuse: "Géante gazeuse", lave: "Planète de lave" }[p.k] || "Planète";
    const size = p.r ? (p.r < 0.9 ? ", un peu plus petite que la Terre" : p.r < 1.15 ? ", de la taille de la Terre" : p.r < 2 ? `, ${nf(p.r, 1)} fois plus large que la Terre` : `, ${nf(p.r, 1)} fois plus large que la Terre`)
      : p.m ? (p.m < 0.7 ? `, plus légère que la Terre (${nf(p.m, 2)} fois sa masse)` : p.m < 1.5 ? ", d'une masse proche de celle de la Terre" : p.m > 50 ? `, ${nf(p.m / 317.8, 1)} fois la masse de Jupiter` : `, ${nf(p.m, 1)} fois la masse de la Terre`) : "";
    const yr = p.per < 2 ? `${nf(p.per * 24, 0)} heures` : p.per < 700 ? `${nf(p.per, 0)} jours` : `${nf(p.per / 365.25, 1)} ans`;
    const near = p.a < 0.39 ? `, bien plus près de son étoile que Mercure du Soleil` : p.a < 1.5 ? "" : p.a > 5 ? `, plus loin de son étoile que Jupiter du Soleil` : "";
    let t = `${kind}${size}, qui fait le tour de ${s.n} en ${yr}${near}.`;
    if (p.hz) t += " Elle est dans la zone habitable : ni trop chaude ni trop froide pour que de l'eau liquide puisse couler à sa surface.";
    else if (p.k === "lave") t += " Si proche de son étoile que sa surface est sans doute couverte de roche en fusion.";
    else if (p.a < 0.1 && (p.k === "gazeuse")) t += " Une « Jupiter chaude », brûlée par son étoile.";
    t += ` Sa lumière met ${years(s.d)} à nous parvenir.`;
    return t;
  };

  // ---------- Repères : zones du Système solaire, voisinage du Soleil, galaxie ----------
  // key : « lieu:<nom> » ; grp : famille ; sol : zone du Système solaire (vue rapprochée), sinon panneau « Où sommes-nous ? »
  const P = (name, kind, note, facts, wiki, opt = {}) => ({ name, kind, note, facts, wiki, ...opt });
  Desc.places = [
    P("Ceinture d'astéroïdes", "zone du Système solaire", "Anneau de petits corps rocheux entre Mars et Jupiter. On y connaît plus d'un million d'astéroïdes de plus d'un kilomètre, mais tous réunis pèsent à peine 3 % de la Lune, dont Cérès représente le tiers. Ils sont si espacés que les sondes la traversent sans danger.",
      [["Distance au Soleil", "de 2,1 à 3,3 ua"], ["Plus gros membres", "Cérès, Vesta, Pallas, Hygie"]], "Ceinture d'astéroïdes", { sol: 1 }),
    P("Troyens de Jupiter (L4)", "zone du Système solaire", "Des milliers d'astéroïdes qui partagent l'orbite de Jupiter, 60° devant elle, au point de Lagrange L4 où l'attraction du Soleil et de Jupiter les maintient. Ceux-ci portent des noms de héros grecs de la guerre de Troie. La sonde Lucy de la NASA va les survoler.",
      [["Distance au Soleil", "5,2 ua, comme Jupiter"], ["Exemples", "Eurybate, Hektor (exception : un Troyen dans le camp grec)"]], "Astéroïde troyen de Jupiter", { sol: 1 }),
    P("Troyens de Jupiter (L5)", "zone du Système solaire", "Le second essaim d'astéroïdes troyens, 60° derrière Jupiter sur son orbite (point de Lagrange L5). Ceux-ci portent des noms de héros troyens. La sonde Lucy de la NASA doit en survoler plusieurs.",
      [["Distance au Soleil", "5,2 ua, comme Jupiter"], ["Exemple", "le couple Patrocle et Ménoetios"]], "Astéroïde troyen de Jupiter", { sol: 1 }),
    P("Ceinture de Kuiper", "zone du Système solaire", "Un immense anneau de corps glacés au-delà de Neptune, restes de la formation des planètes. Pluton en est le membre le plus célèbre ; New Horizons a survolé Arrokoth en 2019. Il est la source des comètes à courte période.",
      [["Distance au Soleil", "de 30 à 50 ua environ"], ["Membres connus", "Pluton, Makemake, Hauméa, Quaoar, Arrokoth"]], "Ceinture de Kuiper", { sol: 1 }),
    P("Disque des objets épars", "zone du Système solaire", "Des corps glacés aux orbites très allongées et inclinées, éjectés de la ceinture de Kuiper par l'attraction de Neptune. Éris, presque aussi grande que Pluton, en fait partie.",
      [["Distance au Soleil", "de 30 à plus de 100 ua"], ["Membres connus", "Éris, Gonggong"]], "Objet épars", { sol: 1 }),
    P("Choc terminal", "frontière de l'héliosphère", "L'endroit où le vent solaire, qui file à 400 km/s, ralentit brusquement en heurtant le gaz interstellaire. Voyager 1 l'a franchi en 2004, Voyager 2 en 2007.",
      [["Distance au Soleil", "environ 85 à 95 ua"], ["Franchi par", "Voyager 1 (94 ua, 2004) et Voyager 2 (84 ua, 2007)"]], "Choc terminal", { sol: 1 }),
    P("Héliopause", "frontière de l'héliosphère", "La frontière de la bulle soufflée par le vent solaire, l'héliosphère : au-delà commence l'espace interstellaire. Voyager 1 l'a traversée en août 2012, Voyager 2 en novembre 2018, les deux seuls objets humains à l'avoir fait.",
      [["Distance au Soleil", "environ 120 ua du côté où avance le Soleil"], ["Franchie par", "Voyager 1 (121 ua, 2012) et Voyager 2 (119 ua, 2018)"]], "Héliopause", { sol: 1 }),
    P("D'où vient le vent interstellaire", "direction", "Le Soleil traverse le gaz interstellaire à environ 26 km/s : pour nous, ce gaz semble souffler depuis la direction du Scorpion et d'Ophiuchus. De ce côté, l'héliosphère est comprimée comme la proue d'un bateau. Les sondes IBEX et IMAP mesurent ce vent.",
      [["Vitesse du gaz", "environ 26 km/s"]], "Héliosphère", { sol: 1 }),
    P("Nuage de Hills (Oort interne)", "zone du Système solaire", "La partie intérieure et plus dense du nuage d'Oort, un réservoir de comètes en forme de disque épais. Sedna, sur son orbite très lointaine, en est peut-être un membre.",
      [["Distance au Soleil", "environ 2 000 à 20 000 ua"]], "Nuage de Hills", { sol: 1 }),
    P("Nuage d'Oort", "zone du Système solaire", "Une immense sphère de milliards de comètes qui entoure le Système solaire, jusqu'à plus d'un an-lumière. On ne l'a jamais vue directement : on la déduit des comètes à longue période, comme Hale-Bopp, qui en tombent. Voyager 1 y entrera dans environ 300 ans et mettra 30 000 ans à la traverser.",
      [["Distance au Soleil", "environ 2 000 à 100 000 ua (1,5 année-lumière)"]], "Nuage d'Oort", { sol: 1 }),
    P("Nuage interstellaire local", "nuage de gaz interstellaire", "Le nuage de gaz très ténu que le Soleil traverse en ce moment : environ 0,3 atome par centimètre cube, à 7 000 °C. Il fait une trentaine d'années-lumière ; le Soleil, qui est près de son bord, en sortira d'ici quelques milliers d'années.",
      [["Taille", "environ 30 années-lumière"], ["Densité", "environ 0,3 atome par cm³"]], "Nuage interstellaire local"),
    P("Nuage G (Alpha du Centaure)", "nuage de gaz interstellaire", "Nuage de gaz voisin du nôtre, dans lequel se trouve Alpha du Centaure. Le Soleil est à sa lisière et pourrait y entrer d'ici quelques milliers d'années.",
      [["Étoiles à l'intérieur", "Alpha du Centaure, Proxima"]], "Nuage interstellaire local"),
    P("Bulle locale", "cavité de gaz chaud", "Une cavité d'environ 1 000 années-lumière, remplie de gaz très chaud et raréfié, creusée par une série de supernovæ depuis environ 14 millions d'années. Le Soleil est en son milieu. Du fer radioactif venu de ces explosions a été retrouvé au fond des océans.",
      [["Taille", "environ 1 000 années-lumière"], ["Âge", "environ 14 millions d'années"]], "Bulle locale"),
    P("Bras d'Orion (le nôtre)", "bras de la Voie lactée", "Le petit bras de la galaxie où se trouve le Soleil, entre les grands bras du Sagittaire et de Persée. Il doit son nom à la nébuleuse d'Orion et à ses étoiles, qui en font partie.",
      [["Largeur", "environ 3 500 années-lumière"], ["On y trouve", "la nébuleuse d'Orion, les Pléiades, Bételgeuse, Rigel"]], "Bras d'Orion"),
    P("Bras de Persée", "bras de la Voie lactée", "Un des grands bras de la galaxie, le prochain vers l'extérieur, à environ 6 500 années-lumière du Soleil. Il abrite le double amas de Persée et Cassiopée A, reste d'une supernova.",
      [["Distance au Soleil", "environ 6 500 années-lumière"]], "Bras de Persée"),
    P("Bras du Sagittaire-Carène", "bras de la Voie lactée", "Le bras de la galaxie le plus proche vers le centre, à environ 5 000 années-lumière. Riche en pouponnières d'étoiles : nébuleuses de la Lagune, de l'Aigle, Oméga, de la Carène.",
      [["Distance au Soleil", "environ 5 000 années-lumière vers le centre"]], "Bras du Sagittaire"),
    P("Bras de l'Écu-Croix-Centaure", "bras de la Voie lactée", "Un des deux grands bras de la galaxie, qui part d'une extrémité de la barre centrale. Il est très riche en gaz et en jeunes étoiles.",
      [["Distance au centre", "environ 15 000 années-lumière"]], "Bras de l'Écu-Croix"),
    P("Bras de la Règle", "bras de la Voie lactée", "Bras intérieur de la galaxie, qui part de la barre centrale. Il se prolonge de l'autre côté de la galaxie par le bras extérieur.",
      [["Distance au centre", "environ 10 000 années-lumière à sa base"]], "Bras de la Règle"),
    P("Bras extérieur", "bras de la Voie lactée", "Le bras le plus éloigné du centre que l'on connaisse, au-delà du bras de Persée : sans doute le prolongement du bras de la Règle.",
      [["Distance au centre", "environ 50 000 années-lumière"]], "Bras extérieur"),
    P("Bord du disque galactique", "repère de la Voie lactée", "Au-delà d'environ 50 000 années-lumière du centre, les étoiles se font rares. Le disque de la galaxie est immense mais très mince : 100 000 années-lumière de large pour un millier d'épaisseur.",
      [["Diamètre du disque", "environ 100 000 années-lumière"], ["Épaisseur", "environ 1 000 années-lumière"]], "Voie lactée"),
    P("Notre course autour de la galaxie (230 km/s)", "mouvement du Soleil", "Le Soleil, et nous avec, tourne autour du centre de la galaxie à environ 230 km/s, en direction de la constellation du Cygne. Un tour complet, une « année galactique », dure environ 230 millions d'années : le Soleil en a fait une vingtaine depuis sa naissance.",
      [["Vitesse", "environ 230 km/s (830 000 km/h)"], ["Durée d'un tour", "environ 230 millions d'années"]], "Année galactique"),
    P("Apex solaire : vers Hercule (20 km/s)", "mouvement du Soleil", "Par rapport aux étoiles voisines, le Soleil avance à environ 20 km/s vers la constellation d'Hercule, non loin de Véga. William Herschel l'a découvert en 1783 en observant le mouvement des étoiles.",
      [["Vitesse", "environ 20 km/s"], ["Direction", "Hercule, près de Véga"]], "Apex solaire"),
    P("Vous êtes ici", "notre adresse dans l'Univers", "Notre adresse cosmique : la Terre, troisième planète du Système solaire, dans le Nuage interstellaire local, au milieu de la Bulle locale, sur le bras d'Orion de la Voie lactée, à 26 000 années-lumière de son centre. La Voie lactée fait partie du Groupe local, lui-même dans le superamas Laniakea.",
      [["Distance au centre de la galaxie", "environ 26 000 années-lumière"]], "Système solaire"),
    P("Voie lactée", "galaxie (la nôtre)", "Notre galaxie : une spirale barrée de 100 000 années-lumière de large, avec 100 à 400 milliards d'étoiles. En son centre se cache Sagittarius A*, un trou noir de 4 millions de fois la masse du Soleil. De la Terre, nous la voyons par la tranche : c'est la bande laiteuse qui traverse le ciel.",
      [["Diamètre", "environ 100 000 années-lumière"], ["Nombre d'étoiles", "100 à 400 milliards"], ["Âge", "environ 13,6 milliards d'années"]], "Voie lactée"),
  ];
  Desc.placeByName = new Map(Desc.places.map(p => [p.name, p]));
  Desc.placeByName.set("Vous êtes ici (Soleil)", Desc.placeByName.get("Vous êtes ici"));
})();
