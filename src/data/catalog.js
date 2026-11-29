// Product catalogue. Dimensions are real-world packaging sizes in metres
// [width, height, depth] so shelves fill with faithful proportions.
// Brands are Carrefour own-labels or fictional — no third-party trademarks.

// The 41 store departments ("rayons"), numbered as on the hanging signs.
export const DEPARTMENTS = [
  { id: 'fruits', number: 1, label: 'Fruits & Légumes', sub: 'Origine France · Vrac · Bio', vat: 0.055 },
  { id: 'boucherie', number: 2, label: 'Boucherie & Volaille', sub: 'Bœuf · Porc · Volaille · Charcuterie', vat: 0.055 },
  { id: 'poissonnerie', number: 3, label: 'Poissonnerie', sub: 'Marée du jour · Crustacés · Coquillages', vat: 0.055 },
  { id: 'laitiers', number: 4, label: 'Produits laitiers', sub: 'Lait · Yaourts · Fromages · Beurre', vat: 0.055 },
  { id: 'boulangerie', number: 5, label: 'Boulangerie & Pâtisserie', sub: 'Pains · Viennoiseries · Gâteaux', vat: 0.055 },
  { id: 'epicerie', number: 6, label: 'Épicerie', sub: 'Pâtes · Riz · Conserves · Petit-déjeuner', vat: 0.055 },
  { id: 'snacks', number: 7, label: 'Snacks & Confiseries', sub: 'Chips · Biscuits · Chocolat · Bonbons', vat: 0.055 },
  { id: 'boissons', number: 8, label: 'Boissons', sub: 'Eaux · Jus · Sodas · Thés glacés', vat: 0.055 },
  { id: 'surgeles', number: 9, label: 'Produits surgelés', sub: 'Pizzas · Légumes · Poissons · Glaces', vat: 0.055 },
  { id: 'entretien', number: 10, label: 'Entretien & Nettoyage', sub: 'Lessive · Vaisselle · Ménage', vat: 0.2 },
  { id: 'hygiene', number: 11, label: 'Hygiène & Beauté', sub: 'Douche · Soins · Papier', vat: 0.2 },
  { id: 'bebe', number: 12, label: 'Bébé', sub: 'Couches · Repas · Soins', vat: 0.055 },
  { id: 'electronique', number: 13, label: 'Électronique & High-Tech', sub: 'Audio · Câbles · Piles · Éclairage', vat: 0.2 },
  { id: 'maison', number: 14, label: 'Maison & Décoration', sub: 'Bougies · Cadres · Textile · Arts de la table', vat: 0.2 },
  { id: 'animalerie', number: 15, label: 'Animalerie', sub: 'Chiens · Chats · Litières', vat: 0.2 },
  { id: 'vetements', number: 16, label: 'Vêtements & Accessoires', sub: 'Femme · Homme · Enfant', vat: 0.2 },
  { id: 'jouets', number: 17, label: 'Jouets & Jeux', sub: 'Puzzles · Peluches · Jeux de société', vat: 0.2 },
  { id: 'papeterie', number: 18, label: 'Papeterie & Fournitures scolaires', sub: 'Cahiers · Stylos · Classeurs', vat: 0.2 },
  { id: 'jardinage', number: 19, label: 'Jardinage & Bricolage', sub: 'Terreau · Graines · Outillage · Peinture', vat: 0.2 },
  { id: 'promotions', number: 20, label: 'Promotions & Offres spéciales', sub: 'Prix bas tous les jours', vat: 0.055 },
  { id: 'bio', number: 21, label: 'Produits Bio & Naturels', sub: 'Agriculture biologique · Naturel', vat: 0.055 },
  { id: 'local', number: 22, label: 'Produits locaux & Régionaux', sub: 'Producteurs de nos régions', vat: 0.055 },
  { id: 'monde', number: 23, label: 'Produits du Monde', sub: 'Cuisine internationale · Asie · Orient', vat: 0.055 },
  { id: 'sansgluten', number: 24, label: 'Sans gluten & Diététique', sub: 'Sans gluten · Sans lactose · Minceur', vat: 0.055 },
  { id: 'vrac', number: 25, label: 'Produits en Vrac', sub: 'Zéro déchet · Servez-vous', vat: 0.055 },
  { id: 'charcuterie', number: 26, label: 'Charcuterie & Fromagerie', sub: 'À la coupe · AOP · Affinage', vat: 0.055 },
  { id: 'traiteur', number: 27, label: 'Traiteur & Plats préparés', sub: 'Cuisiné chaque jour', vat: 0.055 },
  { id: 'rotisserie', number: 28, label: 'Rôtisserie', sub: 'Poulets rôtis · Grillades', vat: 0.055 },
  { id: 'boucherie_trad', number: 29, label: 'Boucherie traditionnelle', sub: 'Viandes maturées · Découpe à la demande', vat: 0.055 },
  { id: 'cave', number: 30, label: 'Cave & Accessoires de cuisine', sub: 'Vins · Champagnes · Ustensiles', vat: 0.2 },
  { id: 'petitelectro', number: 31, label: 'Petit Électroménager', sub: 'Petit-déjeuner · Cuisine · Soin', vat: 0.2 },
  { id: 'grostelectro', number: 32, label: 'Gros Électroménager', sub: 'Lavage · Froid · Cuisson', vat: 0.2 },
  { id: 'telephonie', number: 33, label: 'Téléphonie & Informatique', sub: 'Smartphones · PC · Accessoires', vat: 0.2 },
  { id: 'tv', number: 34, label: 'TV, Audio & Vidéo', sub: 'Téléviseurs · Barres de son', vat: 0.2 },
  { id: 'bijouterie', number: 35, label: 'Bijouterie & Horlogerie', sub: 'Montres · Bijoux · Or & argent', vat: 0.2 },
  { id: 'linge', number: 36, label: 'Linge de maison & Literie', sub: 'Couettes · Oreillers · Draps', vat: 0.2 },
  { id: 'puericulture', number: 37, label: 'Puériculture', sub: 'Poussettes · Sièges auto · Repas', vat: 0.2 },
  { id: 'auto', number: 38, label: 'Automobile & Accessoires', sub: 'Entretien · Équipement', vat: 0.2 },
  { id: 'camping', number: 39, label: 'Camping & Loisirs', sub: 'Tentes · Couchage · Glacières', vat: 0.2 },
  { id: 'sport', number: 40, label: 'Sports & Fitness', sub: 'Musculation · Yoga · Ballons', vat: 0.2 },
  { id: 'pharmacie', number: 41, label: 'Pharmacie & Parapharmacie', sub: 'Conseil · Soin · Bien-être', vat: 0.2 },
]

export const CATEGORIES = Object.fromEntries(DEPARTMENTS.map((d) => [d.id, d]))
export const deptByNumber = (n) => DEPARTMENTS[n - 1]

const p = (id, cat, name, brand, price, shape, dims, bg, accent, illus, net, extra = {}) => ({
  id,
  cat,
  name,
  brand,
  price,
  shape,
  dims,
  illus,
  net,
  colors: { bg, accent, bg2: extra.bg2, cap: extra.cap, text: extra.text },
  promo: !!extra.promo,
  vat: extra.vat,
  nutri: extra.nutri,
  unit: extra.unit,
})

export const PRODUCTS = [
  // Épicerie salée
  p('spaghetti', 'epicerie', 'Spaghetti n°5', "Carrefour Classic'", 0.89, 'box', [0.075, 0.27, 0.035], '#1d4f91', '#f2c230', 'pasta', [0.5, 'kg'], { nutri: 'A', promo: true }),
  p('penne', 'epicerie', 'Penne rigate', 'Bonne Terre', 1.15, 'box', [0.12, 0.2, 0.06], '#c8102e', '#fff3d6', 'pasta', [0.5, 'kg'], { nutri: 'A' }),
  p('riz', 'epicerie', 'Riz basmati', 'Carrefour', 2.49, 'box', [0.13, 0.2, 0.07], '#f5efe0', '#2e7d32', 'grain', [1, 'kg'], { nutri: 'A', text: '#1b3a1c' }),
  p('sauce', 'epicerie', 'Sauce tomate basilic', 'Maison Duval', 1.79, 'jar', [0.075, 0.11, 0.075], '#b71c1c', '#ffe082', 'tomato', [0.4, 'kg'], { cap: '#2e7d32', nutri: 'B' }),
  p('huile', 'epicerie', "Huile d'olive vierge extra", 'Carrefour Bio', 7.99, 'bottle', [0.085, 0.3, 0.085], '#335c1e', '#c9a227', 'leaf', [1, 'L'], { cap: '#c9a227', nutri: 'B' }),
  p('chips', 'snacks', 'Chips nature', 'Croustillo', 1.39, 'box', [0.18, 0.26, 0.07], '#ffd400', '#d32f2f', 'chips', [0.15, 'kg'], { nutri: 'D', promo: true, text: '#7a1010' }),
  // Épicerie sucrée
  p('petitbeurre', 'snacks', 'Petit beurre', "Carrefour Classic'", 1.09, 'box', [0.21, 0.065, 0.06], '#f1d58a', '#1d4f91', 'biscuit', [0.2, 'kg'], { nutri: 'D', text: '#13305e' }),
  p('chocolat', 'snacks', 'Chocolat noir 70%', 'Choco Lune', 1.99, 'box', [0.085, 0.17, 0.015], '#3e2116', '#d4a017', 'moon', [0.1, 'kg'], { nutri: 'D' }),
  p('tartiner', 'snacks', 'Pâte à tartiner noisettes', 'Carrefour', 3.29, 'jar', [0.085, 0.12, 0.085], '#5d3a1a', '#e30613', 'hazelnut', [0.4, 'kg'], { cap: '#ffffff', nutri: 'E' }),
  p('confiture', 'epicerie', 'Confiture fraise', 'Maison Duval', 2.39, 'jar', [0.075, 0.1, 0.075], '#c2185b', '#fff1f4', 'strawberry', [0.37, 'kg'], { cap: '#f5f0e1', nutri: 'D' }),
  p('bonbons', 'snacks', 'Bonbons fruités', 'Simpl', 1.29, 'box', [0.16, 0.22, 0.05], '#ff6f91', '#7cd3ff', 'candy', [0.25, 'kg'], { nutri: 'E', promo: true, vat: 0.2 }),
  p('sucre', 'epicerie', 'Sucre en morceaux', 'Carrefour', 1.49, 'box', [0.17, 0.11, 0.1], '#ffffff', '#1d4f91', 'cubes', [1, 'kg'], { text: '#13305e' }),
  // Petit-déjeuner
  p('cereales', 'epicerie', 'Céréales chocolat', 'Carrefour Kids', 2.65, 'box', [0.19, 0.29, 0.07], '#ff8f00', '#5d2e0f', 'bowl', [0.375, 'kg'], { nutri: 'C', promo: true }),
  p('muesli', 'epicerie', 'Muesli fruits secs', 'Carrefour Bio', 3.95, 'box', [0.19, 0.28, 0.065], '#7cb342', '#fff8e1', 'bowl', [0.75, 'kg'], { nutri: 'A' }),
  p('cornflakes', 'epicerie', 'Corn flakes', 'Matin Doré', 2.19, 'box', [0.2, 0.3, 0.07], '#f9c80e', '#d32f2f', 'sun', [0.5, 'kg'], { nutri: 'B', text: '#7a1010' }),
  p('cafe', 'epicerie', 'Café moulu arabica', 'Carrefour', 2.99, 'box', [0.09, 0.14, 0.06], '#2b1b14', '#c9a227', 'cup', [0.25, 'kg']),
  p('the', 'epicerie', 'Thé vert menthe', "Les Jardins d'Aya", 2.29, 'box', [0.13, 0.07, 0.07], '#2e7d32', '#e8f5e9', 'leaf', [0.0375, 'kg']),
  p('miel', 'epicerie', 'Miel de fleurs', 'Bonne Terre', 4.49, 'jar', [0.08, 0.12, 0.08], '#f0a500', '#5d3a1a', 'honey', [0.5, 'kg'], { cap: '#5d3a1a', nutri: 'D' }),
  // Boissons
  p('eau', 'boissons', 'Eau minérale naturelle', 'Aqua Alpina', 0.55, 'bottle', [0.09, 0.32, 0.09], '#d9eefc', '#0277bd', 'mountain', [1.5, 'L'], { cap: '#0277bd', text: '#01416e', nutri: 'A', promo: true }),
  p('gazeuse', 'boissons', 'Eau gazeuse', 'Fines Bulles', 0.79, 'bottle', [0.08, 0.29, 0.08], '#2e7d32', '#ffffff', 'bubbles', [1, 'L'], { cap: '#c62828', nutri: 'A' }),
  p('orange', 'boissons', "Jus d'orange 100% pur jus", 'Carrefour', 1.89, 'box', [0.07, 0.24, 0.07], '#ff9800', '#2e7d32', 'orange', [1, 'L'], { nutri: 'C' }),
  p('cola', 'boissons', 'Cola', 'Simpl', 0.45, 'can', [0.066, 0.115, 0.066], '#c62828', '#ffffff', 'wave', [0.33, 'L'], { nutri: 'E' }),
  p('limonade', 'boissons', 'Limonade', 'Carrefour', 0.99, 'bottle', [0.09, 0.32, 0.09], '#e8f5e9', '#fdd835', 'lemon', [1.5, 'L'], { cap: '#43a047', text: '#1b5e20', nutri: 'E' }),
  p('theglace', 'boissons', 'Thé glacé pêche', 'Sanoa', 0.69, 'can', [0.066, 0.115, 0.066], '#f4a261', '#ffffff', 'peach', [0.33, 'L'], { nutri: 'D' }),
  // Hygiène
  p('gel', 'hygiene', 'Gel douche fleur de coton', 'Doucéa', 1.99, 'bottle', [0.07, 0.21, 0.05], '#e1f5fe', '#0288d1', 'flower', [0.25, 'L'], { cap: '#0288d1', text: '#01416e' }),
  p('shampoing', 'hygiene', 'Shampooing doux', 'Doucéa', 2.49, 'bottle', [0.075, 0.22, 0.05], '#7e57c2', '#f3e5f5', 'drop', [0.3, 'L'], { cap: '#ffffff' }),
  p('dentifrice', 'hygiene', 'Dentifrice menthe fraîche', 'Sourire+', 1.49, 'box', [0.2, 0.045, 0.04], '#ffffff', '#e53935', 'star', [0.075, 'L'], { text: '#b71c1c', promo: true }),
  p('deo', 'hygiene', 'Déodorant 48h', 'Sanoa Men', 2.79, 'can', [0.05, 0.17, 0.05], '#263238', '#29b6f6', 'wave', [0.2, 'L']),
  p('pq', 'hygiene', 'Papier toilette x12', 'Carrefour', 4.99, 'box', [0.3, 0.25, 0.2], '#e3f2fd', '#1d4f91', 'cloud', null, { text: '#13305e' }),
  p('coton', 'hygiene', 'Coton démaquillant x80', 'Carrefour Soft', 1.29, 'box', [0.1, 0.15, 0.1], '#fce4ec', '#ad1457', 'cloud', null, { text: '#880e4f' }),
  // Entretien
  p('lessive', 'entretien', 'Lessive liquide 40 lavages', 'Brillor', 8.49, 'box', [0.16, 0.3, 0.1], '#1565c0', '#ffeb3b', 'bubbles', [2, 'L'], { promo: true }),
  p('vaisselle', 'entretien', 'Liquide vaisselle citron', 'Brillor', 1.69, 'bottle', [0.07, 0.25, 0.05], '#fdd835', '#2e7d32', 'lemon', [0.75, 'L'], { cap: '#2e7d32', text: '#1b5e20' }),
  p('multi', 'entretien', 'Nettoyant multi-surfaces', 'Carrefour Expert', 2.19, 'bottle', [0.09, 0.28, 0.06], '#00acc1', '#ffffff', 'star', [1, 'L'], { cap: '#e53935' }),
  p('eponges', 'entretien', 'Éponges grattantes x4', 'Simpl', 1.15, 'box', [0.12, 0.12, 0.04], '#43a047', '#ffeb3b', 'cubes', null),
  p('sacs', 'entretien', 'Sacs poubelle 50 L x20', 'Carrefour', 2.39, 'box', [0.12, 0.16, 0.06], '#212121', '#ffd400', 'wave', null),
  p('essuietout', 'entretien', 'Essuie-tout x4', 'Carrefour', 3.49, 'box', [0.25, 0.24, 0.13], '#ffffff', '#43a047', 'leaf', null, { text: '#1b5e20' }),
  // Bébé
  p('couches', 'bebe', 'Couches taille 4 x44', 'Petit Lou', 12.9, 'box', [0.25, 0.3, 0.12], '#81d4fa', '#ffffff', 'baby', null, { vat: 0.2, text: '#01416e', promo: true }),
  p('petitpot', 'bebe', 'Petits pots pomme-poire', 'Petit Lou', 2.79, 'jar', [0.06, 0.08, 0.06], '#aed581', '#33691e', 'apple', [0.4, 'kg'], { cap: '#ffffff', text: '#1b3a1c', nutri: 'A' }),
  p('laitbebe', 'bebe', 'Lait de croissance', 'Carrefour Baby', 1.95, 'box', [0.07, 0.22, 0.07], '#ffffff', '#64b5f6', 'baby', [1, 'L'], { text: '#0d47a1', nutri: 'A' }),
  p('lingettes', 'bebe', 'Lingettes bébé x64', 'Petit Lou', 1.69, 'box', [0.2, 0.08, 0.11], '#e1f5fe', '#f48fb1', 'cloud', null, { vat: 0.2, text: '#01416e' }),
  p('biscuitbebe', 'bebe', 'Biscuits bébé', 'Carrefour Baby', 1.59, 'box', [0.13, 0.17, 0.05], '#ffe082', '#ef6c00', 'biscuit', [0.18, 'kg'], { text: '#6d3200', nutri: 'C' }),
  p('gourdes', 'bebe', 'Gourdes compote x4', 'Bonne Terre', 2.49, 'box', [0.16, 0.14, 0.06], '#ef5350', '#fff59d', 'apple', [0.36, 'kg'], { nutri: 'A' }),
  // Conserves
  p('thon', 'epicerie', 'Thon entier au naturel', "Mer d'Iroise", 2.15, 'can', [0.085, 0.045, 0.085], '#0d47a1', '#ffca28', 'fish', [0.14, 'kg'], { nutri: 'A' }),
  p('pois', 'epicerie', 'Petits pois carottes', 'Carrefour', 1.09, 'can', [0.075, 0.11, 0.075], '#388e3c', '#ff9800', 'peas', [0.4, 'kg'], { nutri: 'A' }),
  p('mais', 'epicerie', 'Maïs doux', 'Carrefour', 0.99, 'can', [0.075, 0.1, 0.075], '#fbc02d', '#2e7d32', 'corn', [0.3, 'kg'], { text: '#1b5e20', nutri: 'B', promo: true }),
  p('haricots', 'epicerie', 'Haricots verts extra-fins', 'Bonne Terre', 1.35, 'can', [0.075, 0.11, 0.075], '#1b5e20', '#c5e1a5', 'peas', [0.4, 'kg'], { nutri: 'A' }),
  p('raviolis', 'epicerie', 'Raviolis pur bœuf', 'Maison Duval', 2.89, 'can', [0.1, 0.12, 0.1], '#8d1b1b', '#ffd54f', 'pasta', [0.8, 'kg'], { nutri: 'B' }),
  p('sardines', 'epicerie', "Sardines à l'huile d'olive", "Mer d'Iroise", 1.89, 'box', [0.12, 0.03, 0.08], '#0277bd', '#fff59d', 'fish', [0.135, 'kg'], { nutri: 'A' }),
  // Produits frais
  p('lait', 'laitiers', 'Lait demi-écrémé', 'Carrefour', 1.05, 'box', [0.07, 0.2, 0.07], '#ffffff', '#1e88e5', 'cow', [1, 'L'], { text: '#0d47a1', nutri: 'A', promo: true }),
  p('yaourts', 'laitiers', 'Yaourts nature x4', 'Les Prés Verts', 1.49, 'box', [0.13, 0.08, 0.13], '#ffffff', '#43a047', 'cow', [0.5, 'kg'], { text: '#1b5e20', nutri: 'A' }),
  p('beurre', 'laitiers', 'Beurre doux', 'Les Prés Verts', 2.59, 'box', [0.12, 0.04, 0.065], '#fff3c4', '#1565c0', 'cow', [0.25, 'kg'], { text: '#0d47a1', nutri: 'E' }),
  p('camembert', 'laitiers', 'Camembert de Normandie', 'Bonne Terre', 2.99, 'can', [0.11, 0.04, 0.11], '#f5f0e1', '#c62828', 'cow', [0.25, 'kg'], { text: '#7a1010', nutri: 'D' }),
  p('creme', 'laitiers', 'Crème fraîche épaisse', 'Carrefour', 1.29, 'jar', [0.08, 0.07, 0.08], '#ffffff', '#1565c0', 'drop', [0.2, 'L'], { cap: '#1565c0', text: '#0d47a1', nutri: 'D' }),
  p('jusfrais', 'laitiers', 'Jus multifruits frais', 'Carrefour Bio', 2.49, 'bottle', [0.085, 0.25, 0.085], '#ff7043', '#7cb342', 'orange', [1, 'L'], { cap: '#7cb342', nutri: 'C' }),
  // Fruits & légumes (sold by weight, rendered as instanced produce, no packshot)
  { id: 'pommes', cat: 'fruits', name: 'Pommes Gala', brand: 'Origine France', price: 2.49, shape: 'fruit', unit: 'kg', fruit: { color: '#c62828', color2: '#f9a825', r: 0.038, elong: 1 } },
  { id: 'oranges', cat: 'fruits', name: 'Oranges à jus', brand: 'Origine Espagne', price: 1.99, shape: 'fruit', unit: 'kg', fruit: { color: '#fb8c00', color2: '#ef6c00', r: 0.04, elong: 1 } },
  { id: 'citrons', cat: 'fruits', name: 'Citrons jaunes', brand: 'Origine Espagne', price: 2.99, shape: 'fruit', unit: 'kg', fruit: { color: '#fdd835', color2: '#f9a825', r: 0.031, elong: 1.25 } },
  { id: 'tomates', cat: 'fruits', name: 'Tomates grappe', brand: 'Origine France', price: 2.79, shape: 'fruit', unit: 'kg', fruit: { color: '#e53935', color2: '#b71c1c', r: 0.034, elong: 0.9 } },
  { id: 'avocats', cat: 'fruits', name: 'Avocats Hass', brand: 'Origine Pérou', price: 1.2, shape: 'fruit', unit: 'pièce', fruit: { color: '#33441a', color2: '#4e6b25', r: 0.036, elong: 1.35 } },
  { id: 'bananes', cat: 'fruits', name: 'Bananes Cavendish', brand: 'Origine Martinique', price: 1.69, shape: 'fruit', unit: 'kg', fruit: { color: '#f5d33b', color2: '#d4b106', r: 0.025, elong: 3.6 } },
  p('cacahuetes', 'snacks', 'Cacahuètes grillées salées', 'Croustillo', 1.89, 'box', [0.16, 0.24, 0.06], '#d84315', '#ffcc80', 'hazelnut', [0.2, 'kg'], { nutri: 'C' }),
  p('barres', 'snacks', 'Barres céréales chocolat x6', 'Matin Doré', 2.29, 'box', [0.16, 0.12, 0.04], '#6d4c41', '#f9c80e', 'biscuit', [0.125, 'kg'], { nutri: 'C' }),
  // Boucherie & Volaille (barquettes: the accent band is what you see from above)
  p('steak', 'boucherie', 'Steaks hachés 5% MG x4', 'Le Boucher', 4.99, 'box', [0.2, 0.045, 0.14], '#ffffff', '#b71c1c', 'meat', [0.4, 'kg'], { text: '#7a1010', nutri: 'A', promo: true }),
  p('poulet', 'boucherie', 'Poulet fermier Label Rouge', "Les Fermiers d'Ici", 9.9, 'box', [0.26, 0.11, 0.18], '#fff3e0', '#e0a96d', 'chicken', [1.4, 'kg'], { text: '#5d2e0f' }),
  p('cotes', 'boucherie', 'Côtes de porc x4', 'Carrefour', 6.49, 'box', [0.24, 0.04, 0.16], '#ffffff', '#e57373', 'meat', [0.6, 'kg'], { text: '#7a1010' }),
  p('escalopes', 'boucherie', 'Escalopes de dinde x2', 'Volailles de France', 5.29, 'box', [0.2, 0.04, 0.14], '#ffffff', '#f4c2a1', 'chicken', [0.3, 'kg'], { text: '#5d2e0f' }),
  p('saucisses', 'boucherie', 'Saucisses de Toulouse x6', 'Maison Duval', 4.59, 'box', [0.22, 0.05, 0.15], '#ffffff', '#a1453a', 'meat', [0.6, 'kg'], { text: '#7a1010' }),
  p('roti', 'boucherie', 'Rôti de bœuf', 'Le Boucher', 13.9, 'box', [0.2, 0.08, 0.14], '#ffffff', '#8e1b1b', 'meat', [0.8, 'kg'], { text: '#7a1010' }),
  // Poissonnerie
  p('saumon', 'poissonnerie', 'Pavés de saumon x2', "Mer d'Iroise", 7.49, 'box', [0.18, 0.04, 0.12], '#0277bd', '#ff8a65', 'fish', [0.25, 'kg'], { promo: true }),
  p('cabillaud', 'poissonnerie', 'Dos de cabillaud', 'Marée du jour', 9.95, 'box', [0.2, 0.04, 0.14], '#01579b', '#f5f5f5', 'fish', [0.3, 'kg']),
  p('crevettes', 'poissonnerie', 'Crevettes cuites', 'Marée du jour', 6.29, 'box', [0.18, 0.05, 0.12], '#0277bd', '#ff7043', 'shrimp', [0.3, 'kg']),
  p('moules', 'poissonnerie', 'Moules de bouchot', 'Marée du jour', 5.99, 'box', [0.22, 0.1, 0.15], '#01579b', '#263238', 'shell', [1.4, 'kg']),
  p('merlu', 'poissonnerie', 'Filets de merlu MSC', "Mer d'Iroise", 8.49, 'box', [0.2, 0.04, 0.14], '#0288d1', '#eceff1', 'fish', [0.4, 'kg']),
  p('surimi', 'poissonnerie', 'Bâtonnets de surimi x24', 'Carrefour', 2.99, 'box', [0.18, 0.035, 0.12], '#ffffff', '#ff5252', 'shrimp', [0.4, 'kg'], { text: '#b71c1c' }),
  // Boulangerie & Pâtisserie
  p('baguette', 'boulangerie', 'Baguette tradition', 'Boulangerie Carrefour', 1.15, 'box', [0.55, 0.065, 0.07], '#e0b06a', '#b9792f', 'bread', [0.25, 'kg'], { text: '#4e2a0a', promo: true }),
  p('campagne', 'boulangerie', 'Pain de campagne', 'Boulangerie Carrefour', 2.49, 'box', [0.25, 0.12, 0.18], '#c08a4a', '#7b4a1e', 'bread', [0.5, 'kg'], { text: '#3e1f05' }),
  p('croissants', 'boulangerie', 'Croissants pur beurre x6', 'Boulangerie Carrefour', 3.29, 'box', [0.24, 0.09, 0.15], '#f6e3b4', '#d4a017', 'croissant', [0.3, 'kg'], { text: '#5d3a1a', promo: true }),
  p('painmie', 'boulangerie', 'Pain de mie complet', 'Carrefour', 1.79, 'box', [0.12, 0.12, 0.22], '#fff8e1', '#8d6e63', 'bread', [0.5, 'kg'], { text: '#4e342e' }),
  p('brioche', 'boulangerie', 'Brioche tressée', 'Maison Duval', 2.69, 'box', [0.12, 0.11, 0.3], '#ffcc80', '#e65100', 'croissant', [0.4, 'kg'], { text: '#5d2e0f' }),
  p('tarte', 'boulangerie', 'Tarte aux pommes', 'Pâtisserie Carrefour', 4.95, 'box', [0.26, 0.06, 0.26], '#fff3e0', '#d4a017', 'cake', [0.6, 'kg'], { text: '#5d3a1a' }),
  // Produits surgelés
  p('pizza', 'surgeles', 'Pizza 4 fromages', 'Carrefour', 2.99, 'box', [0.28, 0.28, 0.04], '#0d47a1', '#ffd54f', 'pizza', [0.4, 'kg'], { promo: true, nutri: 'C' }),
  p('frites', 'surgeles', 'Frites allumettes', 'Simpl', 1.99, 'box', [0.2, 0.3, 0.06], '#d32f2f', '#ffeb3b', 'fries', [1, 'kg'], { nutri: 'B' }),
  p('glace', 'surgeles', 'Glace vanille', 'Carrefour Sensation', 3.49, 'jar', [0.14, 0.12, 0.14], '#fff8e1', '#795548', 'icecream', [1, 'L'], { cap: '#5d4037', text: '#3e2723', nutri: 'D' }),
  p('poelee', 'surgeles', 'Poêlée de légumes', 'Bonne Terre', 2.59, 'box', [0.2, 0.28, 0.05], '#1b5e20', '#ffb74d', 'peas', [0.75, 'kg'], { nutri: 'A' }),
  p('panes', 'surgeles', 'Poissons panés x10', "Mer d'Iroise", 3.39, 'box', [0.2, 0.12, 0.06], '#0277bd', '#ffca28', 'fish', [0.5, 'kg'], { nutri: 'B' }),
  p('epinards', 'surgeles', 'Épinards hachés', 'Carrefour', 1.49, 'box', [0.15, 0.2, 0.05], '#2e7d32', '#a5d6a7', 'leaf', [1, 'kg'], { nutri: 'A' }),
  // Électronique & High-Tech
  p('ecouteurs', 'electronique', 'Écouteurs sans fil', 'Sonik', 29.99, 'box', [0.12, 0.16, 0.05], '#212121', '#00e5ff', 'headphones', null),
  p('cable', 'electronique', 'Câble USB-C 1 m', 'Sonik', 7.99, 'box', [0.1, 0.2, 0.02], '#eceff1', '#1e88e5', 'plug', null, { text: '#0d47a1' }),
  p('piles', 'electronique', 'Piles alcalines AA x8', 'Carrefour', 5.49, 'box', [0.12, 0.16, 0.02], '#212121', '#ffc107', 'battery', null, { promo: true }),
  p('usb', 'electronique', 'Clé USB 64 Go', 'Sonik', 9.99, 'box', [0.1, 0.16, 0.02], '#1565c0', '#ffffff', 'plug', null),
  p('ampoule', 'electronique', 'Ampoules LED E27 x2', 'Lumio', 6.99, 'box', [0.07, 0.14, 0.07], '#ffffff', '#fbc02d', 'bulb', null, { text: '#5d4037' }),
  p('enceinte', 'electronique', 'Enceinte Bluetooth', 'Sonik', 24.99, 'box', [0.16, 0.12, 0.1], '#263238', '#ff4081', 'speaker', null),
  // Maison & Décoration
  p('bougie', 'maison', 'Bougie parfumée vanille', 'Maison & Co', 6.99, 'jar', [0.09, 0.1, 0.09], '#f5e6d3', '#c9a227', 'candle', null, { cap: '#c9a227', text: '#5d4037' }),
  p('cadre', 'maison', 'Cadre photo 13x18', 'Maison & Co', 5.99, 'box', [0.17, 0.22, 0.03], '#ffffff', '#795548', 'frame', null, { text: '#3e2723' }),
  p('mug', 'maison', 'Mug céramique', 'Maison & Co', 3.99, 'box', [0.1, 0.11, 0.1], '#4db6ac', '#ffffff', 'cup', null),
  p('coussin', 'maison', 'Coussin déco 40x40', 'Tex Home', 9.99, 'box', [0.38, 0.3, 0.12], '#9575cd', '#ede7f6', 'cloud', null, { promo: true }),
  p('plaid', 'maison', 'Plaid polaire', 'Tex Home', 12.99, 'box', [0.3, 0.3, 0.1], '#8d6e63', '#d7ccc8', 'wave', null),
  p('vase', 'maison', 'Vase en verre', 'Maison & Co', 8.49, 'jar', [0.11, 0.25, 0.11], '#b2dfdb', '#00796b', 'flower', null, { cap: '#b2dfdb', text: '#004d40' }),
  // Animalerie
  p('croqchien', 'animalerie', 'Croquettes chien adulte 4 kg', 'Fidèle', 11.99, 'box', [0.3, 0.33, 0.09], '#c62828', '#ffd54f', 'dog', [4, 'kg'], { promo: true }),
  p('patee', 'animalerie', 'Pâtée pour chat au saumon', 'Minou', 0.89, 'can', [0.085, 0.045, 0.085], '#7b1fa2', '#ffab91', 'cat', [0.085, 'kg']),
  p('litiere', 'animalerie', 'Litière agglomérante 10 L', 'Minou', 5.99, 'box', [0.25, 0.32, 0.12], '#eceff1', '#7b1fa2', 'paw', null, { text: '#4a148c' }),
  p('friandises', 'animalerie', 'Friandises pour chien', 'Fidèle', 2.49, 'box', [0.13, 0.18, 0.04], '#ef6c00', '#fff3e0', 'paw', [0.15, 'kg']),
  p('croqchat', 'animalerie', 'Croquettes chat stérilisé', 'Minou', 7.99, 'box', [0.2, 0.3, 0.08], '#4a148c', '#f8bbd0', 'cat', [1.5, 'kg']),
  p('jouetchien', 'animalerie', 'Jouet corde pour chien', 'Fidèle', 3.99, 'box', [0.12, 0.25, 0.05], '#1565c0', '#ffeb3b', 'dog', null),
  // Vêtements & Accessoires
  p('tshirt', 'vetements', 'T-shirt coton bio', 'Tex', 6.99, 'box', [0.22, 0.3, 0.04], '#1e88e5', '#ffffff', 'tshirt', null, { promo: true }),
  p('chaussettes', 'vetements', 'Chaussettes x5', 'Tex', 7.99, 'box', [0.12, 0.24, 0.03], '#37474f', '#ff7043', 'sock', null),
  p('casquette', 'vetements', 'Casquette coton', 'Tex', 8.99, 'box', [0.2, 0.14, 0.2], '#ffffff', '#c62828', 'cap', null, { text: '#7a1010' }),
  p('legging', 'vetements', 'Legging de sport', 'Tex', 9.99, 'box', [0.18, 0.26, 0.03], '#212121', '#e91e63', 'tshirt', null),
  p('pyjama', 'vetements', 'Pyjama enfant', 'Tex', 12.99, 'box', [0.24, 0.3, 0.05], '#81d4fa', '#ffeb3b', 'star', null, { text: '#01416e' }),
  p('parapluie', 'vetements', 'Parapluie pliant', 'Tex', 9.99, 'box', [0.07, 0.28, 0.07], '#283593', '#90caf9', 'umbrella', null),
  // Jouets & Jeux
  p('puzzle', 'jouets', 'Puzzle 1000 pièces', 'Ludika', 12.99, 'box', [0.33, 0.23, 0.06], '#00897b', '#ffeb3b', 'puzzle', null, { promo: true }),
  p('voiture', 'jouets', 'Voiture miniature', 'Ludika', 4.99, 'box', [0.15, 0.1, 0.06], '#e53935', '#ffffff', 'car', null),
  p('peluche', 'jouets', 'Peluche ourson', 'Ludika', 14.99, 'box', [0.2, 0.3, 0.15], '#fff3e0', '#8d6e63', 'teddy', null, { text: '#4e342e' }),
  p('jeusociete', 'jouets', 'Jeu de société famille', 'Ludika', 24.99, 'box', [0.27, 0.27, 0.07], '#3949ab', '#ffca28', 'dice', null),
  p('modeler', 'jouets', 'Pâte à modeler x4', 'Ludika', 5.99, 'jar', [0.07, 0.08, 0.07], '#ffeb3b', '#e91e63', 'candy', null, { cap: '#e91e63', text: '#880e4f' }),
  p('ballon', 'jouets', 'Ballon de football', 'Ludika', 7.99, 'box', [0.22, 0.22, 0.22], '#43a047', '#ffffff', 'ball', null),
  // Papeterie & Fournitures scolaires
  p('cahier', 'papeterie', 'Cahier grands carreaux 96 p.', 'Carrefour', 1.49, 'box', [0.17, 0.22, 0.015], '#e53935', '#ffffff', 'notebook', null, { promo: true }),
  p('stylos', 'papeterie', 'Stylos bille x10', 'Scripto', 2.99, 'box', [0.12, 0.18, 0.02], '#1e88e5', '#ffffff', 'pencil', null),
  p('classeur', 'papeterie', 'Classeur A4 dos 7 cm', 'Carrefour', 3.49, 'box', [0.07, 0.32, 0.28], '#fbc02d', '#1d4f91', 'binder', null, { text: '#13305e' }),
  p('trousse', 'papeterie', 'Trousse double', 'Scripto', 6.99, 'box', [0.22, 0.1, 0.06], '#8e24aa', '#ffffff', 'pencil', null),
  p('colle', 'papeterie', 'Bâtons de colle x3', 'Scripto', 2.49, 'box', [0.1, 0.15, 0.03], '#ffffff', '#43a047', 'glue', null, { text: '#1b5e20' }),
  p('ramette', 'papeterie', 'Ramette papier A4 500 f.', 'Carrefour', 4.99, 'box', [0.21, 0.05, 0.297], '#ffffff', '#1d4f91', 'paper', null, { text: '#13305e' }),
  // Jardinage & Bricolage
  p('terreau', 'jardinage', 'Terreau universel 40 L', 'Jardin Vert', 6.99, 'box', [0.32, 0.33, 0.12], '#2e7d32', '#795548', 'plant', null, { promo: true }),
  p('graines', 'jardinage', 'Graines de tomates', 'Jardin Vert', 1.99, 'box', [0.09, 0.14, 0.01], '#fff8e1', '#e53935', 'tomato', null, { text: '#7a1010' }),
  p('gants', 'jardinage', 'Gants de jardinage', 'Jardin Vert', 4.99, 'box', [0.13, 0.25, 0.03], '#558b2f', '#ffeb3b', 'glove', null),
  p('tournevis', 'jardinage', 'Coffret tournevis x6', 'Outilpro', 12.99, 'box', [0.25, 0.18, 0.05], '#ff6f00', '#212121', 'tool', null),
  p('peinture', 'jardinage', 'Peinture acrylique blanche 2,5 L', 'Outilpro', 19.99, 'can', [0.18, 0.2, 0.18], '#ffffff', '#1e88e5', 'paint', [2.5, 'L'], { text: '#0d47a1' }),
  p('scotch', 'jardinage', 'Ruban adhésif x3', 'Outilpro', 3.49, 'box', [0.12, 0.06, 0.05], '#ffca28', '#212121', 'tape', null, { text: '#212121' }),
  // Produits Bio & Naturels
  p('quinoa', 'bio', 'Quinoa blanc bio', 'Carrefour Bio', 3.49, 'box', [0.13, 0.2, 0.06], '#8bc34a', '#fff8e1', 'grain', [0.5, 'kg'], { nutri: 'A' }),
  p('laitavoine', 'bio', "Boisson à l'avoine bio", 'Carrefour Bio', 1.89, 'box', [0.07, 0.24, 0.07], '#f5f0e1', '#7cb342', 'grain', [1, 'L'], { text: '#33691e', nutri: 'B' }),
  p('huilecoco', 'bio', 'Huile de coco vierge bio', 'Carrefour Bio', 5.99, 'jar', [0.08, 0.12, 0.08], '#ffffff', '#4caf50', 'leaf', [0.5, 'L'], { cap: '#4caf50', text: '#1b5e20' }),
  // Produits locaux & Régionaux
  p('cidre', 'local', 'Cidre brut de Normandie', 'Ferme du Bocage', 3.29, 'bottle', [0.085, 0.3, 0.085], '#c58a2a', '#2e7d32', 'apple', [0.75, 'L'], { cap: '#2e7d32', vat: 0.2 }),
  p('rillettes', 'local', 'Rillettes du Mans', 'Maison Duval', 3.19, 'jar', [0.085, 0.08, 0.085], '#f5e6c8', '#8e1b1b', 'meat', [0.22, 'kg'], { cap: '#8e1b1b', text: '#5d1a0a' }),
  p('galettes', 'local', 'Galettes bretonnes pur beurre', 'Biscuiterie de Bretagne', 2.79, 'box', [0.14, 0.16, 0.05], '#0d47a1', '#ffffff', 'biscuit', [0.25, 'kg'], { promo: true }),
  // Produits du Monde
  p('soja', 'monde', 'Sauce soja salée', 'Saveurs du Monde', 2.49, 'bottle', [0.065, 0.2, 0.065], '#212121', '#e53935', 'drop', [0.25, 'L'], { cap: '#e53935' }),
  p('ramen', 'monde', 'Nouilles ramen poulet', 'Saveurs du Monde', 1.29, 'box', [0.14, 0.12, 0.04], '#e53935', '#ffeb3b', 'pasta', [0.12, 'kg']),
  p('couscous', 'monde', 'Couscous moyen', 'Saveurs du Monde', 1.99, 'box', [0.13, 0.2, 0.06], '#f9a825', '#1565c0', 'grain', [1, 'kg'], { text: '#0d47a1' }),
  // Sans gluten & Diététique
  p('pastessg', 'sansgluten', 'Pâtes sans gluten', 'Carrefour Sans Gluten', 2.29, 'box', [0.12, 0.2, 0.06], '#26a69a', '#ffffff', 'nogluten', [0.5, 'kg'], { nutri: 'A' }),
  p('painsg', 'sansgluten', 'Pain de mie sans gluten', 'Carrefour Sans Gluten', 3.49, 'box', [0.12, 0.12, 0.2], '#ffffff', '#26a69a', 'nogluten', [0.35, 'kg'], { text: '#004d40' }),
  p('galettesriz', 'sansgluten', 'Galettes de riz complet', 'Bonne Terre', 1.59, 'can', [0.1, 0.18, 0.1], '#fff8e1', '#8d6e63', 'grain', [0.13, 'kg'], { text: '#4e342e', nutri: 'A' }),
  // Produits en Vrac (silos distributeurs, prix au kg)
  p('amandes', 'vrac', 'Amandes décortiquées', 'Vrac Carrefour', 17.9, 'jar', [0.22, 0.38, 0.22], '#f3e5d0', '#a0522d', 'hazelnut', [1, 'kg'], { cap: '#455a64', text: '#4e2a0a', unit: 'kg' }),
  p('lentilles', 'vrac', 'Lentilles vertes', 'Vrac Carrefour', 4.2, 'jar', [0.22, 0.38, 0.22], '#eef2e0', '#558b2f', 'peas', [1, 'kg'], { cap: '#455a64', text: '#1b3a1c', unit: 'kg' }),
  p('mueslivrac', 'vrac', 'Muesli croustillant', 'Vrac Carrefour', 6.5, 'jar', [0.22, 0.38, 0.22], '#fbf1dc', '#c58a3e', 'bowl', [1, 'kg'], { cap: '#455a64', text: '#4e2a0a', unit: 'kg' }),
  // Charcuterie & Fromagerie
  p('jambon', 'charcuterie', 'Jambon de Bayonne IGP', 'Charcuterie Carrefour', 3.99, 'box', [0.2, 0.03, 0.14], '#ffffff', '#c2185b', 'ham', [0.08, 'kg'], { text: '#880e4f' }),
  p('comte', 'charcuterie', 'Comté AOP 18 mois', 'Fromagerie Carrefour', 4.59, 'box', [0.14, 0.05, 0.1], '#fff8e1', '#f9a825', 'cheese', [0.2, 'kg'], { text: '#5d4037', promo: true }),
  p('saucisson', 'charcuterie', 'Saucisson sec pur porc', 'Charcuterie Carrefour', 3.29, 'box', [0.24, 0.05, 0.06], '#5d4037', '#d7ccc8', 'meat', [0.25, 'kg']),
  // Traiteur & Plats préparés
  p('lasagnes', 'traiteur', 'Lasagnes bolognaise', 'Traiteur Carrefour', 4.49, 'box', [0.2, 0.06, 0.15], '#c62828', '#ffd54f', 'cake', [0.6, 'kg'], { nutri: 'B' }),
  p('taboule', 'traiteur', 'Taboulé oriental', 'Traiteur Carrefour', 2.59, 'box', [0.16, 0.06, 0.12], '#7cb342', '#fff8e1', 'leaf', [0.3, 'kg'], { nutri: 'A' }),
  p('quiche', 'traiteur', 'Quiche lorraine', 'Traiteur Carrefour', 3.99, 'box', [0.24, 0.05, 0.24], '#ffe082', '#795548', 'cake', [0.4, 'kg'], { text: '#4e342e' }),
  // Rôtisserie
  p('pouletroti', 'rotisserie', 'Poulet rôti fermier', 'Rôtisserie Carrefour', 8.9, 'box', [0.25, 0.12, 0.18], '#fff3e0', '#a0522d', 'chicken', null, { text: '#5d2e0f', promo: true }),
  p('pommesterre', 'rotisserie', 'Pommes de terre grenaille rôties', 'Rôtisserie Carrefour', 2.99, 'box', [0.16, 0.06, 0.12], '#fff3e0', '#d4a017', 'potato', [0.4, 'kg'], { text: '#5d2e0f' }),
  p('travers', 'rotisserie', 'Travers de porc caramélisés', 'Rôtisserie Carrefour', 6.49, 'box', [0.22, 0.05, 0.15], '#fff3e0', '#8d3a1a', 'meat', [0.5, 'kg'], { text: '#5d2e0f' }),
  // Boucherie traditionnelle
  p('entrecote', 'boucherie_trad', 'Entrecôte maturée 21 jours', 'Boucherie traditionnelle', 9.99, 'box', [0.2, 0.04, 0.14], '#ffffff', '#a31515', 'meat', [0.3, 'kg'], { text: '#7a1010' }),
  p('gigot', 'boucherie_trad', "Gigot d'agneau", 'Boucherie traditionnelle', 18.9, 'box', [0.28, 0.1, 0.16], '#ffffff', '#b5534a', 'meat', [1.2, 'kg'], { text: '#7a1010' }),
  p('cotebeuf', 'boucherie_trad', 'Côte de bœuf', 'Boucherie traditionnelle', 24.9, 'box', [0.26, 0.06, 0.18], '#ffffff', '#8e1b1b', 'meat', [1, 'kg'], { text: '#7a1010' }),
  // Cave & Accessoires de cuisine
  p('bordeaux', 'cave', 'Bordeaux rouge AOC', 'Château Belle-Rive', 6.99, 'bottle', [0.075, 0.3, 0.075], '#4a0e1e', '#d4af37', 'wine', [0.75, 'L'], { cap: '#4a0e1e', promo: true }),
  p('champagne', 'cave', 'Champagne brut', 'Maison Valcourt', 21.9, 'bottle', [0.085, 0.31, 0.085], '#1b2a1b', '#d4af37', 'wine', [0.75, 'L'], { cap: '#d4af37' }),
  p('poele', 'cave', 'Poêle antiadhésive 28 cm', 'Cuisine & Co', 14.99, 'box', [0.3, 0.32, 0.06], '#212121', '#ff7043', 'pan', null),
  // Petit électroménager
  p('bouilloire', 'petitelectro', 'Bouilloire électrique 1,7 L', 'Ménagio', 24.99, 'box', [0.24, 0.27, 0.18], '#eceff1', '#1e88e5', 'kettle', null, { text: '#0d47a1' }),
  p('cafetiere', 'petitelectro', 'Cafetière filtre 12 tasses', 'Ménagio', 29.99, 'box', [0.26, 0.3, 0.2], '#212121', '#d7a86e', 'cup', null, { promo: true }),
  p('grillepain', 'petitelectro', 'Grille-pain 2 fentes', 'Ménagio', 19.99, 'box', [0.3, 0.2, 0.18], '#ffffff', '#e53935', 'toaster', null, { text: '#7a1010' }),
  // Gros électroménager (modèles d'exposition au sol)
  p('lavelinge', 'grostelectro', 'Lave-linge hublot 8 kg', 'Ménagio', 399, 'box', [0.6, 0.85, 0.6], '#f5f5f5', '#1e88e5', 'washer', null, { text: '#0d47a1', promo: true }),
  p('frigo', 'grostelectro', 'Réfrigérateur combiné 300 L', 'Ménagio', 549, 'box', [0.6, 1.76, 0.65], '#eceff1', '#90a4ae', 'fridge', null, { text: '#37474f' }),
  p('lavevaisselle', 'grostelectro', 'Lave-vaisselle 13 couverts', 'Ménagio', 349, 'box', [0.6, 0.85, 0.6], '#f5f5f5', '#43a047', 'washer', null, { text: '#1b5e20' }),
  // Téléphonie & Informatique
  p('smartphone', 'telephonie', 'Smartphone 6,5" 128 Go', 'Nova', 249, 'box', [0.09, 0.17, 0.04], '#111111', '#7c4dff', 'phone', null, { promo: true }),
  p('laptop', 'telephonie', 'Ordinateur portable 15,6"', 'Nova', 599, 'box', [0.42, 0.3, 0.08], '#263238', '#29b6f6', 'laptop', null),
  p('souris', 'telephonie', 'Souris sans fil', 'Sonik', 14.99, 'box', [0.12, 0.18, 0.05], '#eceff1', '#212121', 'mouse', null, { text: '#212121' }),
  // TV, Audio & Vidéo
  p('tv55', 'tv', 'TV LED 55" 4K UHD', 'Nova Vision', 499, 'box', [1.23, 0.72, 0.06], '#111111', '#00b0ff', 'tv', null, { promo: true }),
  p('tv43', 'tv', 'TV LED 43" Full HD', 'Nova Vision', 299, 'box', [0.97, 0.57, 0.06], '#111111', '#ff4081', 'tv', null),
  p('barreson', 'tv', 'Barre de son 2.1', 'Sonik', 129, 'box', [0.9, 0.09, 0.1], '#212121', '#ff9100', 'speaker', null),
  // Bijouterie & Horlogerie
  p('montre', 'bijouterie', 'Montre automatique acier', 'Horlogia', 189, 'box', [0.09, 0.06, 0.09], '#1a237e', '#d4af37', 'watch', null),
  p('bague', 'bijouterie', 'Bague argent 925', 'Bijou & Moi', 39.9, 'box', [0.06, 0.05, 0.06], '#880e4f', '#e0e0e0', 'ring', null),
  p('collier', 'bijouterie', 'Collier plaqué or', 'Bijou & Moi', 59, 'box', [0.14, 0.05, 0.1], '#3e2723', '#d4af37', 'ring', null, { promo: true }),
  // Linge de maison & Literie
  p('couette', 'linge', 'Couette tempérée 220x240', 'Tex Home', 49.99, 'box', [0.45, 0.3, 0.25], '#e3f2fd', '#1565c0', 'cloud', null, { text: '#0d47a1', promo: true }),
  p('oreiller', 'linge', 'Oreillers 60x60 x2', 'Tex Home', 19.99, 'box', [0.35, 0.25, 0.2], '#ffffff', '#90caf9', 'cloud', null, { text: '#0d47a1' }),
  p('draps', 'linge', 'Parure de lit percale', 'Tex Home', 39.99, 'box', [0.3, 0.3, 0.06], '#b39ddb', '#ffffff', 'wave', null),
  // Puériculture
  p('poussette', 'puericulture', 'Poussette canne compacte', 'Petit Lou', 89.9, 'box', [0.3, 0.33, 0.25], '#81d4fa', '#ffffff', 'stroller', null, { text: '#01416e' }),
  p('siegeauto', 'puericulture', 'Siège auto groupe 1/2/3', 'Petit Lou', 119, 'box', [0.45, 0.33, 0.4], '#263238', '#81d4fa', 'baby', null),
  p('biberons', 'puericulture', 'Biberons 260 ml x2', 'Petit Lou', 12.99, 'box', [0.14, 0.22, 0.07], '#ffffff', '#f48fb1', 'drop', null, { text: '#880e4f' }),
  // Automobile & Accessoires
  p('huilemoteur', 'auto', 'Huile moteur 5W30', 'Moteo', 34.9, 'box', [0.28, 0.33, 0.12], '#212121', '#ffc107', 'drop', [5, 'L']),
  p('laveglace', 'auto', 'Lave-glace toutes saisons', 'Moteo', 4.99, 'box', [0.24, 0.32, 0.12], '#29b6f6', '#ffffff', 'drop', [5, 'L'], { promo: true }),
  p('ampouleh7', 'auto', 'Ampoules H7 x2', 'Moteo', 12.99, 'box', [0.12, 0.18, 0.04], '#212121', '#fdd835', 'bulb', null),
  // Camping & Loisirs
  p('tente', 'camping', 'Tente dôme 2 places', 'Évasion', 39.99, 'box', [0.5, 0.18, 0.18], '#2e7d32', '#ffeb3b', 'tent', null, { promo: true }),
  p('duvet', 'camping', 'Sac de couchage 10 °C', 'Évasion', 24.99, 'box', [0.25, 0.3, 0.25], '#1565c0', '#ff7043', 'tent', null),
  p('glaciere', 'camping', 'Glacière rigide 24 L', 'Évasion', 29.99, 'box', [0.42, 0.33, 0.3], '#1e88e5', '#ffffff', 'cooler', null),
  // Sports & Fitness
  p('halteres', 'sport', 'Haltères 2 x 5 kg', 'Fitlab', 24.99, 'box', [0.35, 0.15, 0.15], '#212121', '#ff1744', 'dumbbell', null),
  p('yoga', 'sport', 'Tapis de yoga 6 mm', 'Fitlab', 14.99, 'can', [0.13, 0.33, 0.13], '#7c4dff', '#ffffff', 'wave', null, { promo: true }),
  p('basket', 'sport', 'Ballon de basket T7', 'Fitlab', 19.99, 'box', [0.25, 0.25, 0.25], '#ef6c00', '#212121', 'ball', null),
  // Pharmacie & Parapharmacie
  p('solaire', 'pharmacie', 'Crème solaire SPF 50+', 'Dermanaturel', 12.9, 'bottle', [0.06, 0.18, 0.04], '#ffeb3b', '#ff6f00', 'sun', [0.2, 'L'], { cap: '#ff6f00', text: '#7a3600' }),
  p('vitaminec', 'pharmacie', 'Vitamine C 500 mg x30', 'PharmaVie', 6.49, 'can', [0.06, 0.12, 0.06], '#ff9800', '#ffffff', 'orange', null, { vat: 0.055 }),
  p('gelhydro', 'pharmacie', 'Gel hydroalcoolique', 'Dermanaturel', 3.99, 'bottle', [0.065, 0.2, 0.05], '#e1f5fe', '#0288d1', 'drop', [0.3, 'L'], { cap: '#0288d1', text: '#01416e' }),
]

// Departments whose goods carry an EAS anti-theft tag (plus anything from 30 €).
export const SENSITIVE_DEPTS = new Set(['electronique', 'telephonie', 'tv', 'bijouterie', 'petitelectro', 'cave'])

PRODUCTS.forEach((prod, i) => {
  prod.index = i
  if (!prod.unit) prod.unit = 'pièce'
  prod.antivol = SENSITIVE_DEPTS.has(prod.cat) || prod.price >= 30
})

export const PRODUCTS_BY_ID = Object.fromEntries(PRODUCTS.map((x) => [x.id, x]))
export const PACKAGED = PRODUCTS.filter((x) => x.shape !== 'fruit')

export const productsOf = (cat) => (cat === 'promotions' ? PRODUCTS.filter((x) => x.promo) : PRODUCTS.filter((x) => x.cat === cat))
export const vatOf = (prod) => prod.vat ?? CATEGORIES[prod.cat].vat

// "1,78 €/kg" style unit price shown on shelf tags.
export function unitPriceLabel(prod) {
  if (!prod.net) return prod.unit === 'kg' ? 'le kg' : "l'unité"
  const [amount, unit] = prod.net
  const v = (prod.price / amount).toFixed(2).replace('.', ',')
  return `${v} €/${unit}`
}

export function netLabel(prod) {
  if (!prod.net) return ''
  const [amount, unit] = prod.net
  if (unit === 'kg') return amount < 1 ? `${Math.round(amount * 1000)} g` : `${String(amount).replace('.', ',')} kg`
  return amount < 1 ? `${Math.round(amount * 100)} cl` : `${String(amount).replace('.', ',')} L`
}
