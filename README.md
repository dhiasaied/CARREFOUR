# CARREFOUR — supermarché virtuel 3D

Visite à la première personne d’un hypermarché, caddie filaire en main : caisses automatiques numérotées à l’entrée, bannière « Everyday Essentials », présentoirs rouges « Low prices every day », **41 rayons** signalés par des panneaux bleus numérotés, galerie de services, réserve, parking et station-service, clients, personnel, sécurité et robots animés, rayons blancs à bords bleus, puis paiement simulé (CartVisa, Mastercard, PayPal, BBVA) avec ticket numérique.

## Gestion opérationnelle et commerciale (v4)

Le magasin s’ouvre directement sur la vue 3D (aucun écran ni animation de chargement). Le sélecteur **Visite 3D · Commerce · Administration** du HUD (ou `K`) bascule en **mode gérant** ; la simulation 3D continue en arrière-plan et chaque action y a une conséquence visible.

- **Commerce** : tableau de bord temps réel (CA du jour live, CA / résultat / dépenses sur 7-30-90 j, top & flop produits, commandes, ruptures, livraisons, personnel) · **caisse** (scan EAN ou recherche, promotions appliquées, carte / sans contact / espèces avec rendu monnaie — paiements simulés —, ticket PDF avec code-barres CODE128 + QR code, facture A4) · **promotions** (%, 2+1, prix barré, vente flash horaire, anti-gaspi) et **campagnes marketing** · **commandes en ligne** (Drive, Click & Collect, livraison : préparateur, livreur, heure d’arrivée, facture) · **stocks & péremption** (rayon + réserve, DLC/DDM par lot, démarque, casse, rappels produits) · **achats** (fournisseurs, bons de commande, factures, paiements) · **retours, remboursements, réclamations** · **rapports** filtrables avec export **Excel (.xlsx), CSV, PDF** sur chaque tableau.
- **Administration** : supervision (alertes automatiques, automatisations, météo, volumes, annonces micro, horloge) · **RH** (dossiers, contrats, salaires) · **plannings**, absences/congés, heures sup · **performance** individuelle alimentée par la simulation · **incidents & interventions** (chronologie, envoi d’un agent) · sécurité & vidéo · journal d’audit.
- **Espace client** dans l’appli (onglet *Compte*) : niveau de fidélité, notifications (commandes, rappels produits), suivi live des commandes, factures PDF, favoris (cœur sur la fiche produit), recommandations.

### Ce qui est synchronisé avec la 3D (`src/biz/engine.js`)

| Côté gestion | Conséquence dans le magasin 3D |
| --- | --- |
| Promotion créée / vente flash | étiquettes électroniques repeintes (prix barré + badge), prix en caisse, clients attirés par l’offre, annonce micro |
| Stock réserve épuisé | bon de commande automatique → camion au quai 2 → chariot élévateur qui décharge les palettes → réserve et facture fournisseur |
| Réassort d’un rayon | les produits réapparaissent facing par facing |
| Planning, repos, absences approuvées | nombre de caisses pouvant ouvrir ; annonce « la caisse n° … ouvre » |
| Incident (sol glissant, borne en panne, froid, client) | panneau « sol glissant », voyant rouge sur la borne bloquée, agent envoyé sur place puis incident clos |
| Rappel produit | produit retiré des rayons et bloqué en caisse, clients notifiés dans l’appli |
| DLC J-1 / dépassée | démarque −30 % automatique / retrait du lot |
| Horaires 8h30–21h | rideau métallique de l’entrée, éclairage commercial ou de veille, annonces d’ouverture et de fermeture |
| Météo (soleil, nuages, pluie, orage, vent) | ciel couvert, pluie autour du joueur, parking mouillé, éclairs + tonnerre, drapeaux au vent, ambiance sonore |

Les personnages réagissent aux promotions, aux ruptures (haussement d’épaules, réclamation), aux files d’attente (impatience, abandon), aux alarmes (regards vers le portique) et à la fermeture ; techniciens, agents d’entretien et de tri des déchets se déplacent pour intervenir.

**Son** (WebAudio procédural, sans fichier) : musique d’ambiance, brouhaha selon la foule proche, caddie, bips scanners, portes automatiques, pluie, vent, oiseaux, tonnerre ; annonces micro avec carillon, sous-titrées et lues en français (synthèse vocale du navigateur). Le son démarre au premier clic (règle d’autoplay des navigateurs).

**Icônes** : uniquement Lucide (`lucide-react` dans l’interface, `lucide` peint sur les textures des panneaux, étiquettes et écrans publicitaires) — aucun emoji.

Données de gestion : persistées localement (`localStorage`, clé `crf3d.biz`), générées de façon déterministe (12 fournisseurs, 64 salariés, 120 jours de ventes). Aucune donnée bancaire n’est saisie ni stockée.

## L’hypermarché complet (v3)

### Plan du site

```
z −50  ┌──────────── Réserve : entrepôt, 3 quais, chambres froides, recyclage, monte-charge, robots ─────┐
       │ bureaux : direction · réunion · administratif · gestion des stocks · informatique · repos · vestiaires │
z −27  ├──── Hall Maison · High-Tech · Loisirs · Marché frais ────┬──────── Hall alimentaire (rayons 1–20) ───────┤
       │ rayons 21–40, comptoirs à la coupe, vrac, bijouterie       │ caisses auto 1–8 · caisses 9–13              │
z 13.5 └────────────────────────────────────────────────────────────┼──────── Galerie marchande & services ─────────┤
                                                                     │ accueil, pharmacie, banque, voyages, café…  │
z 34                                                                 └──── façade vitrée, portes automatiques ──────┘
            parking numéroté (≈200 places), Drive, station-service, bornes de recharge, zone de livraison camions
```

### Rayons 21 à 41 (en plus des 20 rayons)

21 Bio & Naturels · 22 Locaux & Régionaux · 23 Produits du Monde · 24 Sans gluten & Diététique · 25 Vrac (silos) · 26 Charcuterie & Fromagerie (comptoir) · 27 Traiteur (comptoir) · 28 Rôtisserie (broches animées) · 29 Boucherie traditionnelle (comptoir) · 30 Cave & Accessoires de cuisine · 31 Petit électroménager · 32 Gros électroménager (podiums) · 33 Téléphonie & Informatique · 34 TV, Audio & Vidéo (mur d’écrans) · 35 Bijouterie & Horlogerie (vitrines fermées) · 36 Linge & Literie · 37 Puériculture · 38 Automobile · 39 Camping & Loisirs · 40 Sports & Fitness · 41 Pharmacie & Parapharmacie. 191 produits au total.

### Services

Accueil & Service Client, Point Information, caisses automatiques (1–8) et traditionnelles (9–13, ouverture automatique selon la file), Drive (6 bornes), Click & Collect, Livraison à domicile, Retrait de colis (consignes), Pharmacie, Banque & Assurance, Agence de voyages, Billetterie, Photomaton (capture réelle de la vue 3D), Reproduction de clés, Location de véhicules, Station-service, Cafétéria & Restaurant, Sandwicherie, Toilettes & Espace bébé, Parking & bornes de recharge, escalators et ascenseur (parking −1). Chaque service est interactif (viser + `E`). Les réservations, commandes de menus et rendez-vous sont **simulés**.

### Personnages et comportements

~90 personnages simultanés (1 draw call par type de pièce, ≈9 au total) : clients de tous âges (familles avec enfants, personnes âgées) avec caddie, panier ou sacs, qui choisissent des produits, discutent entre eux, font la queue et paient ; employés en bleu/rouge (responsables de rayon avec tablette, mise en rayon, hôtes de caisse, accueil, boulangerie, comptoirs), agents d’entretien, agents de sécurité en uniforme (portes, tourniquet, poste vidéo, ronde), animateurs, robots de nettoyage, de réassort et d’inventaire. Animations procédurales : marche, poussée de caddie, prise en rayon, conversation, paiement, assis, cuisine, danse. Parler à un employé ouvre l’assistante.

### Sécurité

Vidéoprotection : 29 dômes + 6 caméras **réellement rendues en direct** sur le mur d’écrans du poste de sécurité et dans l’Espace Direction. Portiques antivol EAS (sortie principale, entrée) : sortir avec un article **étiqueté antivol et non payé** déclenche l’alarme, la sirène et l’intervention de l’agent le plus proche ; l’antivol est désactivé au paiement. Tourniquet d’entrée à sens unique, portes coulissantes automatiques, porte personnel à badge, extincteurs, détecteurs de fumée, déclencheurs manuels, flashs/sirènes, sorties de secours éclairées (leur ouverture déclenche une alarme de porte), plans d’évacuation, point de rassemblement. Alarme incendie : évacuation de tous les personnages vers le parking.

### Fonctions « magasin connecté »

- **Appli Carrefour** (`J`) : carte fidélité numérique (code-barres, points, cagnotte), Scan & Go (scan en rayon, paiement dans l’appli, reconnaissance du produit visé), recherche par nom **et par la voix** (Web Speech API fr-FR), listes de courses (cochées automatiquement), coupons, historique d’achats et tickets, recommandations, promotions personnalisées, assistante « Carla ».
- **Fiche produit** (`I`) : avis clients (avis de démonstration + vos avis), comparateur de prix au kg/L dans le rayon, stock en rayon, antivol, « Me guider ».
- **Caisse** : coupons et cagnotte déduits avec ventilation de la TVA au prorata, points gagnés, commandes Drive / Click & Collect / Livraison créées depuis le caddie.
- **Caddie intelligent** : écran tactile sur la poignée (total, Scan & Go, prochain article de la liste) ; viser un article dans le panier + `E` le retire.
- **Balances électroniques** pour les fruits, légumes et le vrac, étiquettes électroniques de prix (e-paper), bornes interactives, écrans publicitaires animés.
- **Espace Direction** (`B`) : chiffre d’affaires, clients présents, panier moyen ; ventes horaires ; détection des files et gestion intelligente des caisses ; carte de chaleur des flux clients ; stocks avec détection des ruptures (les produits disparaissent du rayon) et réassort automatique par robot ; prévision de la demande (lissage exponentiel de Holt, 14 j → 7 j) ; pipeline des commandes ; journal des événements ; vidéo en direct ; test d’alarme incendie.
- **Navigation** : vue FPS / TPS (`V`, avatar qui pousse le caddie), mini-carte de tout le site, téléportation et itinéraire guidé par flèches au sol (`T`), ascenseur.
- **Cycle jour/nuit** visible par les fenêtres, la façade et à l’extérieur (ciel, soleil, lune, étoiles, éclairage public, enseigne lumineuse) ; horaires d’ouverture qui pilotent l’affluence ; vitesse réglable.
- **Animations commerciales** : dégustation (gagne un coupon), démonstration culinaire, espace enfants, roue du jeu-concours ; décors **Noël** (sapin, guirlandes, neige), **Ramadan** (lanternes, croissant), **Black Friday**, **Soldes** — automatique selon la date ou au choix (Réglages).

### Limites honnêtes

- Personnages stylisés (primitives instanciées) pour tenir ~90 personnes animées en temps réel ; pas de modèles riggés.
- L’« IA » (recommandations, prévisions, reconnaissance produit, assistante) est **locale et déterministe** : règles de co-achat, lissage de Holt, raycast sur le produit visé, moteur d’intentions. Pour un vrai LLM ou un vrai modèle de vision, brancher un service serveur.
- Les escalators et l’ascenseur téléportent vers le parking −1 (pas d’étage modélisé).
- Avis « de démonstration », offres de voyages, billets, banque, location : contenus simulés.
- Mémoire GPU des atlas procéduraux : ≈ 150 Mo (packshots 4096×3072, signalétique 2048×4096, étiquettes 2048×3072…).

## Les 20 rayons du hall alimentaire

| N° | Rayon | Espace dédié |
| --- | --- | --- |
| 1 | Fruits & Légumes | étals en bois inclinés, cagettes de fruits (côté gauche) |
| 2 | Boucherie & Volaille | vitrines réfrigérées à bandeau rouge (mur du fond) |
| 3 | Poissonnerie | comptoir bas sur lit de glace avec pare-haleine vitré (mur du fond) |
| 4 | Produits laitiers | vitrines réfrigérées murales (mur du fond) |
| 5 | Boulangerie & Pâtisserie | étagères murales en bois + îlot, près de l’entrée (droite) |
| 6 | Épicerie | allée 2, avant et arrière |
| 7 | Snacks & Confiseries | allée 3, avant |
| 8 | Boissons | allée 4, avant et arrière |
| 9 | Produits surgelés | allée 3, arrière : congélateurs à portes vitrées |
| 10 | Entretien & Nettoyage | allée 5, arrière |
| 11 | Hygiène & Beauté | allée 5, avant |
| 12 | Bébé | allée 1, avant |
| 13 | Électronique & High-Tech | allée 6, avant |
| 14 | Maison & Décoration | allée 6, arrière |
| 15 | Animalerie | allée 1, arrière |
| 16 | Vêtements & Accessoires | allée 8 (mur droit), avant |
| 17 | Jouets & Jeux | allée 7, avant |
| 18 | Papeterie & Fournitures scolaires | allée 7, arrière |
| 19 | Jardinage & Bricolage | allée 8 (mur droit), arrière |
| 20 | Promotions & Offres spéciales | allée centrale : 2 présentoirs rouges + têtes de gondole |

Les gondoles sont coupées par une allée transversale : chaque allée porte un rayon à l’avant et un à l’arrière, chacun avec son panneau suspendu (ceux de l’arrière sont plus hauts pour rester visibles depuis l’entrée). Le HUD affiche « Rayon N · nom » selon votre position, et le plan (`M`) montre les 20 numéros. Toute la disposition est décrite par des données dans `src/world/layout.js` (`COLUMNS`, `buildFaces`) et `src/data/catalog.js` (`DEPARTMENTS`).

**Stack :** React 18 + Vite 6 · React Three Fiber 8 / Three.js r169 (WebGL) · drei · Tailwind CSS 4 · Zustand.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # dist/ (le checkout est un chunk séparé, chargé à la demande)
```

## Commandes

| Action | Clavier / souris | Tactile |
| --- | --- | --- |
| Avancer / reculer / pas de côté | ZQSD (AZERTY) ou WASD, flèches | joystick gauche |
| Regarder | glisser la souris, ← →, `L` = verrouillage souris | glisser à droite |
| Courir | Maj | — |
| Prendre l’article visé / payer à une caisse | `E`, Entrée, Espace, clic | bouton « Ajouter » |
| Caddie · liste accessible · plan · perfs · aide | `C` · `F` · `M` · `P` · `H` | boutons du HUD |
| Mode gérant (Commerce / Administration) | `K`, sélecteur du HUD | sélecteur du HUD |

## Architecture

```
src/
  data/catalog.js        20 rayons + catalogue (122 produits emballés + 6 fruits), dimensions réelles en mètres, TVA
  world/layout.js        génération déterministe du magasin → buffers typés prêts à instancier
  world/labels.js        peintre procédural : atlas packshots, étiquettes prix, signalétique, sol
  world/resources.js     matériaux PBR « atlas-aware » (attribut aUvRect par instance), géométries unitaires
  world/instancing.js    fabrique InstancedMesh + registre de picking
  scene/                 Experience (Canvas, IBL, PerformanceMonitor), StoreShell, Fixtures, Products (streaming + LOD),
                         Player (déplacement + collisions), Cart3D, Interaction (raycast), Stats (profiler)
  ui/                    HUD, plan, toasts, panneaux accessibles, contrôles tactiles, mode gérant (sélecteur)
  checkout/              modale de caisse (lazy), récapitulatif TVA, formulaires, états, ticket
  payments/              gateway.js (interface + MockGateway), providers.jsx (registre), validation.js, logos
  state/useStore.js      état global (Zustand) + entrées temps réel hors React
  biz/                   back-office : store.js (Zustand persisté), seed.js, pricing.js (moteur de promotions),
                         engine.js (synchronisation gestion ↔ 3D), export.js (CSV/XLSX/PDF), docs.js (tickets, factures)
  ui/manager/            mode gérant : Commerce, Caisse, Administration, kit de tableaux/graphiques
  scene/Operations.jsx   camion, chariot élévateur, rideau, presse à cartons, panneaux sol glissant, drapeaux
  scene/Weather.jsx      nuages, pluie, éclairs · scene/Soundscape.jsx + audio/engine.js : ambiance sonore
```

## Optimisation temps réel

- **Instanciation + atlas** : ~20 000 produits rendus via 4 géométries (boîte, bouteille, canette, bocal) et **un seul atlas 4096×2048 (128 packshots)** ; chaque instance lit sa cellule via un attribut `aUvRect` injecté dans `MeshStandardMaterial` (`onBeforeCompile`). Même principe pour les étiquettes prix, la signalétique et les façades d’imposteurs.
- **Budget draw calls** : ~65 (qualité SD) à ~80 (HD, réflexion du sol incluse) dans une allée complète. Tablettes, bords, montants, néons et kiosques : 1 draw call par type.
- **LOD** : chaque demi-gondole (11,25 m) est peinte dans un atlas de façades ; au-delà de 24 m (HD) / 15 m (SD), la cellule détaillée est masquée et remplacée par un quad imposteur (64 imposteurs = 1 draw call). Hystérésis contre le scintillement.
- **Culling** : produits regroupés en cellules spatiales 8,4 × 12,5 m avec bounding spheres serrées → frustum culling natif de Three.js.
- **Chargement progressif** : cellules montées 2 par frame, les plus proches du point d’entrée d’abord ; checkout en code-splitting ; aucun asset à télécharger (textures procédurales sur canvas, mipmaps + anisotropie).
- **Qualité adaptative** : `PerformanceMonitor` ajuste le DPR puis bascule en SD (sol sans réflexion, 1 rangée de profondeur) si les FPS chutent ; bouton HD/SD dans le HUD.
- **Profilage** : touche `P` → FPS, temps CPU, draw calls et triangles cumulés sur toutes les passes, géométries, textures, shaders.
- **Compression** : build Vite minifié (three ≈ 176 kB gzip). Pour de futurs modèles glTF : Draco/Meshopt + textures KTX2 (Basis) via `useGLTF`/`KTX2Loader`.

## Paiement (simulation)

- Moyens : **CartVisa** (Visa), **Mastercard**, **PayPal** (fenêtre d’approbation simulée), **BBVA** (validation par code à usage unique).
- États : traitement en 3 étapes → accepté / refusé (motif + code) → ticket numérique imprimable et téléchargeable.
- Cartes de test : `4242 4242 4242 4242` (Visa OK), `4000 0000 0000 0002` (refus), `5555 5555 5555 4444` (MC OK), `5105 1051 0510 5100` (fonds insuffisants). PayPal : e-mail contenant « refus » → refus. BBVA : mobile finissant par `0000` → refus, 3 codes faux → échec SCA.
- **Aucune donnée réelle** : les champs carte restent dans l’état local du formulaire, sont échangés contre un jeton puis effacés ; rien n’est persisté ni envoyé.
- **Passage en production** : implémenter `createPaymentIntent / tokenizeCard / authorizeWallet / confirmPayment` dans un adaptateur PSP (Stripe Elements, Adyen Drop-in, PayPal JS SDK, TPV virtuel BBVA/Redsys avec 3-D Secure 2), créer les intents côté serveur et remplacer les champs carte par les champs hébergés du prestataire (PCI-DSS SAQ-A). Remplacer aussi les logos SVG simplifiés de `payments/logos.jsx` par les fichiers officiels des chartes de marque.

## Accessibilité

Liste de produits sans 3D (recherche + ajout au clavier), dialogues `aria-modal` avec piège de focus et `Échap`, annonces `aria-live` (zone, ajouts, statut de paiement), contrastes AA, focus visible, `prefers-reduced-motion` (balancement de caméra et animations coupés), commandes clavier indépendantes de la disposition (`event.code`).
