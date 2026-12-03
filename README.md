# Voyage stellaire

Carte 3D du voisinage stellaire pour préparer des voyages entre les étoiles.

- Un vrai ciel : 4 500 étoiles placées en 3D à leur distance mesurée, 3 700 étoiles lointaines, la Voie lactée et 107 nébuleuses, amas et galaxies
- 47 étoiles et 17 objets du ciel profond comme destinations, de Proxima du Centaure à la galaxie du Tourbillon
- Vue cockpit pendant le voyage : luminosité réelle des étoiles vue depuis le vaisseau, aberration et effet Doppler relativistes, annonces des astres croisés en chemin
- Les planètes connues de chaque étoile (système solaire, Proxima b, TRAPPIST-1…) avec leur orbite, leur année et leur taille, et une vue 3D animée du système
- Le système solaire aujourd'hui : planètes, planètes naines, comètes (Halley, 67P, Encke, Hale-Bopp…), objets interstellaires et 31 sondes en activité (Voyager, New Horizons, Parker, James Webb, Juno, Juice, Europa Clipper, Perseverance…), à leur position calculée pour la date du jour
- Le voyage vécu depuis le cockpit du vaisseau : tableau de bord (vitesse, distance restante, temps sur Terre et à bord), planètes, sondes et comètes croisées au départ, planètes du système d'arrivée, regard libre et zoom
- Rendu haute qualité : halo lumineux (bloom), aigrettes de diffraction, textures détaillées ; bouton « HD » pour le couper (coupé automatiquement si l'appareil peine)
- Choix du départ et de la destination, sur la carte ou dans les listes
- « Ce soir dans le ciel » : depuis votre position, carte du ciel de la nuit avec curseur d'heure, Lune (phase, lever, coucher, prochaines phases), planètes et étoiles brillantes visibles avec leurs heures et leur direction, prochains passages visibles de la Station spatiale internationale
- Panneau en trois onglets : « Voyage » (itinéraire, propulsion, temps de trajet), « Affichage » (filtres) et « Objets » (listes du système solaire, des étoiles, du ciel profond et des exoplanètes, avec filtre texte)
- Filtres de la carte : catégories (étoiles, ciel profond, Voie lactée, planètes, comètes, sondes, orbites…), type d'étoile (O à M), genre d'objet du ciel profond, distance maximale, éclat vu de la Terre, agence spatiale des sondes, étoiles à planètes, niveau de détail des noms ; vues rapides et réglages mémorisés
- Noms qui se chevauchent masqués automatiquement, en gardant les plus importants
- Recherche (🔍 ou touche « / ») parmi plus de 4 400 objets : étoiles, exoplanètes, planètes, lunes, comètes, astéroïdes, sondes, nébuleuses, galaxies
- Fiche détaillée pour tout astre cliqué (carte, cockpit, listes) : chiffres clés, position du jour, distance à la Terre, délai radio, statut vérifié des missions, résumé Wikipédia, données Wikidata, dernières actualités spatiales, et liens pour approfondir (NASA, ESA, JPL, SIMBAD, NED, exoplanet.eu…)
- Propulsions : Voyager 1, sonde Parker, Breakthrough Starshot, fractions de la vitesse de la lumière, fusée à 1 g, vitesse personnalisée
- Temps de voyage sur Terre et à bord du vaisseau (dilatation du temps relativiste)
- Animation du trajet avec compteurs en direct
- Échelle logarithmique ou réelle, grille de distances
- PWA installable, fonctionne hors ligne

Application statique : il suffit d'ouvrir `index.html` ou de publier le dépôt avec GitHub Pages.

## Sources des données

- Étoiles : Yale Bright Star Catalogue (Hoffleit et Warren, 1991, via NASA HEASARC) et Yale General Catalogue of Trigonometric Stellar Parallaxes (van Altena, Lee et Hoffleit, 1995, via le service VizieR du CDS)
- Objets du ciel profond et distances des galaxies : Wikidata (CC0)
- Voie lactée : comptages d'étoiles SAO, carte IRAS et COBE DIRBE (NASA)
- Tables extraites du paquet [hoshi-stars](https://github.com/johnmorrisdotca/hoshi-stars) de John Morris (licence MIT), qui détaille chaque source dans son fichier NOTICE.md
- Les étoiles brillantes sans parallaxe fiable sont placées entre 800 et 3 000 années-lumière : leur direction est exacte, leur distance est une approximation
- Ciel du soir : planètes d'après les éléments du JPL (écart inférieur à 0,1° avec JPL Horizons), Lune d'après une série simplifiée (Meeus, Schlyter), Station spatiale d'après son orbite publiée par CelesTrak et le modèle SGP4 ([satellite.js](https://github.com/shashwatak/satellite-js), licence MIT)
- Planètes : éléments orbitaux approchés du JPL (Standish, « Keplerian Elements for Approximate Positions of the Major Planets ») ; planètes naines et comètes : éléments orbitaux publiés (JPL Small-Body Database), arrondis
- Positions des sondes, comètes, astéroïdes et objets interstellaires : vecteurs d'état JPL Horizons au 2 décembre 2026 (`data/horizons-2026-12-02.json`), propagés par orbite képlérienne
- Statuts des missions vérifiés en décembre 2026 (sites NASA, ESA, JAXA, CNSA)
- En ligne, au moment de l'ouverture d'une fiche : Wikipédia (résumé), Wikidata (CC0) et Spaceflight News API (actualités) ; ces rubriques se masquent hors connexion
- Sondes sans vecteur Horizons : positions approchées d'après leur trajectoire publiée (NASA, ESA, JAXA, CNSA, ISRO…) ; les sondes en croisière sont marquées « ≈ » dans l'app
