# Données ajoutées en décembre 2026 (versions 18 à 21)

Ce document décrit les données ajoutées pour situer la Terre dans le Système solaire et dans la galaxie : leur source, leur date, la façon dont l'app s'en sert et leurs limites. Les autres sources sont listées dans le [README](../README.md#sources-des-données).

## 1. Lunes des planètes

| | |
|---|---|
| Fichier | [`horizons-2026-12-13-lunes.json`](horizons-2026-12-13-lunes.json), recopié dans `solar.js` (tableau `MOONS`) |
| Source | JPL Horizons (NASA), éphémérides DE441 et solutions des satellites du JPL |
| Date de référence | 13 décembre 2026, 0 h TDB |
| Contenu | Éléments orbitaux osculateurs de 20 lunes autour de leur planète, plan de l'écliptique J2000, distances en km |
| Requête | `EPHEM_TYPE=ELEMENTS`, `CENTER=500@<planète>` (499 Mars, 599 Jupiter, 699 Saturne, 799 Uranus, 899 Neptune, 999 Pluton), `OUT_UNITS=KM-S`, `REF_PLANE=ECLIPTIC` |
| Obtenu via | Firecrawl Alexandria, fournisseur `ssd-jpl-nasa-gov`, capacité `ephemerides/osculating_elements` |

Les 20 lunes : Phobos et Déimos (Mars) ; Io, Europe, Ganymède et Callisto (Jupiter) ; Mimas, Encelade, Téthys, Dioné, Rhéa, Titan et Japet (Saturne) ; Miranda, Ariel, Umbriel, Titania et Obéron (Uranus) ; Triton (Neptune) ; Charon (Pluton).

**Calcul dans l'app.** La position d'une lune est celle de sa planète plus son orbite képlérienne autour d'elle : anomalie moyenne `M + n × (t − 13 décembre 2026)`, puis équation de Kepler.

**Limites.** La précession des orbites et les perturbations entre lunes ne sont pas calculées. La position est fiable à quelques degrés près sur quelques mois autour du 13 décembre 2026. Elle reste approchée au-delà, notamment avec la machine à remonter le temps. Les diamètres et les notes viennent des valeurs publiées par la NASA et l'Union astronomique internationale.

**Affichage.** Les distances lune-planète sont à la même échelle que la taille des astres (comme la Lune autour de la Terre). Une lune n'apparaît que lorsqu'on s'approche de sa planète.

## 2. Petits corps ajoutés

| | |
|---|---|
| Fichier | [`horizons-2026-12-02.json`](horizons-2026-12-02.json) (14 dernières entrées), recopié dans `solar.js` (tableau `HZ`) |
| Source | JPL Horizons (NASA), solutions orbitales de la Small-Body Database |
| Date de référence | 2 décembre 2026, 0 h TDB, comme les autres objets de ce fichier |
| Contenu | Vecteurs d'état héliocentriques (position en ua, vitesse en ua/jour), écliptique J2000 |
| Requête | `EPHEM_TYPE=VECTORS`, `CENTER=500@10`, `COMMAND='DES=<SPK>;'` avec SPK = 2 000 000 + numéro de l'astéroïde |

| Objet | Numéro | Famille |
|---|---|---|
| Pallas | 2 | ceinture d'astéroïdes |
| Hygie | 10 | ceinture d'astéroïdes |
| Psyché | 16 | astéroïde métallique, cible de la sonde Psyche (2029) |
| Hilda | 153 | astéroïdes de Hilda (résonance 3:2 avec Jupiter) |
| Hektor | 624 | troyen de Jupiter |
| Eurybate | 3548 | troyen de Jupiter, survol par Lucy en août 2027 |
| Kamoʻoalewa | 469219 | quasi-satellite de la Terre, cible de Tianwen-2 |
| Chiron | 2060 | centaure |
| Quaoar | 50000 | ceinture de Kuiper |
| Orcus | 90482 | ceinture de Kuiper (plutino) |
| Varuna | 20000 | ceinture de Kuiper |
| Salacia | 120347 | ceinture de Kuiper |
| Gonggong | 225088 | disque des objets épars |
| Leleākūhonua | 541132 | objet détaché (orbite de 65 à environ 2 100 ua) |

**Calcul dans l'app.** Les éléments orbitaux sont déduits du vecteur d'état (`stateToElements`), puis la position est propagée par la mécanique de Kepler autour du Soleil. Les perturbations des planètes ne sont pas calculées, ce qui suffit à l'échelle de la carte sur quelques années.

## 3. Zones du Système solaire

Ces zones sont dessinées d'après des valeurs publiées. Les particules sont placées au hasard : elles montrent l'étendue d'une zone, pas des objets réels.

| Zone | Valeurs utilisées | Source |
|---|---|---|
| Troyens de Jupiter | deux essaims à ±60° de Jupiter (points L4 et L5), à 5,2 ua ± 0,25, recalculés avec la position de Jupiter à la date affichée | dynamique des points de Lagrange |
| Disque des objets épars | périhélie de 30 à 40 ua, demi-grand axe de 50 à 300 ua, inclinaison jusqu'à 35° | ordres de grandeur de la littérature |
| Choc terminal | 90 ua à l'avant ; Voyager 1 l'a franchi à 94 ua (2004), Voyager 2 à 84 ua (2007) | NASA |
| Héliopause | 120 ua à l'avant ; Voyager 1 à 121 ua (2012), Voyager 2 à 119 ua (2018) | NASA |
| Forme de l'héliosphère | avant aplati face au vent interstellaire (longitude écliptique 255,4°, latitude +5,2°), queue étirée (forme schématique) | mesures IBEX |
| Nuage de Hills, nuage d'Oort | de 2 000 à environ 100 000 ua | estimations théoriques (jamais observé directement) |

## 4. Le voisinage du Soleil

| Structure | Ce que montre l'app | Source et limites |
|---|---|---|
| Nuage interstellaire local | nuage d'environ 30 al ; le Soleil est près de son bord, côté centre galactique | Redfield et Linsky (2008). Forme simplifiée en ellipsoïde : la vraie forme est irrégulière et mal connue |
| Nuage G | nuage tout proche, qui contient Alpha du Centaure | même source, même simplification |
| Bulle locale | cavité de gaz chaud d'environ 1 000 al, plus étirée vers les pôles galactiques | Zucker et al., *Nature* 601, 2022. Forme schématique avec un relief aléatoire |
| Apex solaire | direction où le Soleil va par rapport aux étoiles voisines : ascension droite 18 h 28 min, déclinaison +30° (Hercule), 20 km/s | valeur classique |

Ces structures sont placées dans le même repère que les étoiles (échelle logarithmique ou réelle).

## 5. La Voie lactée

| | |
|---|---|
| Bras spiraux | quatre grands bras en spirales logarithmiques symétriques (pas de 12,5°), calés sur les rayons mesurés par Reid et al. (*ApJ* 885, 2019) au niveau du Soleil : Persée, Sagittaire-Carène, Écu-Croix-Centaure, Règle (qui devient le bras extérieur un tour plus loin). Le bras d'Orion, le nôtre, suit directement le modèle de Reid (pas de 11,4°) |
| Distance du centre | 8,178 kpc, soit 26 673 al (collaboration GRAVITY, 2019) |
| Bulbe et barre | environ 5 kpc de long, inclinée d'environ 30° sur la direction du Soleil (valeur moyenne de la littérature) |
| Disque | profil de lumière exponentiel (longueur d'échelle d'environ 2,6 kpc), environ 100 000 al de diamètre |
| Notre course | vers le Cygne (longitude galactique 90°), à environ 230 km/s, un tour en environ 230 millions d'années |

**Image de la galaxie (version 20).** La galaxie est peinte en temps réel par un shader (programme exécuté par la carte graphique), inspiré de l'illustration de la Voie lactée de NASA/JPL-Caltech (R. Hurt). Elle contient :
- la barre et le bulbe, dorés par les vieilles étoiles, entourés de l'anneau des bras de 3 kpc ;
- le disque, qui pâlit vers l'extérieur, et une lueur diffuse entre les bras, striée d'éperons ;
- les bras, bleutés par les étoiles jeunes, ondulés et grumeleux grâce à un bruit fractal ;
- des bandes sombres de poussière sur le bord intérieur des bras, et des filaments diffus ;
- des nébuleuses roses (régions où naissent les étoiles) et des amas bleus le long des bras.

L'image est empilée sur sept couches, de −0,5 à +0,5 kpc autour du plan : vue de profil, le disque a une épaisseur, plus grande pour le bulbe que pour les bras.

**Limites.**
- La face cachée de la galaxie, derrière le centre, n'est pas mesurée : les bras y sont prolongés.
- Les quatre bras symétriques sont une simplification : les mesures montrent des bras irréguliers, avec des coudes. Les nébuleuses, les amas, les éperons et les bandes de poussière de l'image sont décoratifs : ils ne sont pas à leur vraie place.
- **Échelle :** la galaxie entière est dessinée à l'échelle réelle, réduite pour que son centre tombe sur le « Centre galactique » de la carte. Les étoiles de la carte restent à l'échelle compressée : une étoile lointaine n'est donc pas forcément sur le bras où elle se trouve en réalité. En « Échelle réelle », tout coïncide.
- De près, l'app montre le voisinage ; de loin, la galaxie entière. Le passage de l'un à l'autre est progressif.

## 6. Mise à jour du 13 décembre 2026 (version 21)

| | |
|---|---|
| Fichier | [`horizons-2026-12-13.json`](horizons-2026-12-13.json), recopié dans `solar.js` (tableau `HZ`, champ `t` = date du vecteur) |
| Source | JPL Horizons (NASA), vecteurs d'état héliocentriques, écliptique J2000, 13 décembre 2026 à 0 h TDB |
| Contenu | Les 16 sondes suivies par Horizons, plus le télescope Roman (identifiant −211) |
| Obtenu via | Firecrawl Alexandria, fournisseur `ssd-jpl-nasa-gov`, capacité `ephemerides/state_vectors` |

Les sondes manœuvrent : leurs vecteurs du 2 décembre vieillissaient vite. Europa Clipper, en particulier, a survolé la Terre le 3 décembre ; sa position d'avant le survol ne valait plus rien. Les comètes, astéroïdes et planètes naines gardent les vecteurs du 2 décembre, qui restent justes à l'échelle de la carte.

**Nouvelles de la semaine reprises dans l'app** (sources : NASA, ESA, JAXA, CNSA, Planetary Society) :

| Date | Événement | Effet dans l'app |
|---|---|---|
| 3 déc. 2026 | Europa Clipper survole la Terre à 3 228 km | nouvelle position, trajectoire Terre → Jupiter recalée |
| 5 déc. 2026 | Tianwen-2 prélève un premier échantillon sur Kamoʻoalewa | sonde placée sur l'astéroïde (plus « ≈ ») |
| 7 déc. 2026 | Fin de Mars Odyssey (25 ans, plus de 100 000 orbites) | sonde masquée après cette date, visible avant avec la machine à remonter le temps |
| 8 déc. 2026 | Le télescope Roman (lancé le 30 août) arrive au point L2 | nouvelle sonde, science à partir de janvier 2027 |
| 8 déc. 2026 | Premières cartes de l'héliosphère par IMAP : bord festonné, Soleil là où le nuage local et le nuage G se chevauchent | fiches IMAP et « Où sommes-nous ? » |
| 9 déc. 2026 | Perseverance retrouve une liaison radio normale | fiche |
| 9-10 déc. 2026 | BepiColombo : MPO et Mio se séparent en orbite de Mercure | fiche, agenda (16 déc.) |
| novembre 2026 | Hera en orbite autour de Didymos | fiche, groupe « Astéroïdes » |

L'agenda ajoute aussi le début de la mission Roman (1er janvier 2027) et le passage de la comète d'Encke au périhélie (10 février 2027).
