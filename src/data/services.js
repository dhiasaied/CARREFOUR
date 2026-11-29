// Store services directory. `icon` is a Lucide icon name (see ui/icons.jsx). `spot` = where the teleport drops you [x, z, yaw].
// yaw: 0 faces −Z (towards the back of the store), π faces +Z (towards the facade).
export const SERVICES = {
  accueil: { label: 'Accueil & Service Client', icon: 'ConciergeBell', hours: '8h30 – 21h00', spot: [9.0, 20.6, -Math.PI / 2], desc: 'Retours et échanges, carte de fidélité, réclamations, objets trouvés, cartes cadeaux.' },
  info: { label: 'Point Information', icon: 'Info', hours: '8h30 – 21h00', spot: [1.6, 31.8, 0], desc: 'Trouvez un produit, un rayon ou un service. Plan interactif du magasin.' },
  caisses_auto: { label: 'Caisses automatiques', icon: 'ScanBarcode', hours: '8h30 – 21h00', spot: [-9, 8.6, Math.PI], desc: '8 caisses en libre-service, paiement carte, mobile et espèces.' },
  caisses_trad: { label: 'Caisses traditionnelles', icon: 'ShoppingCart', hours: '8h30 – 21h00', spot: [4.8, 7.4, Math.PI], desc: 'Caisses 9 à 13 tenues par nos hôtes et hôtesses. Ouverture automatique selon l’affluence.' },
  drive: { label: 'Carrefour Drive', icon: 'Car', hours: '9h00 – 20h30', spot: [-26, 47.5, Math.PI / 2], desc: 'Commandez en ligne, retirez en 5 minutes sans sortir de votre voiture.' },
  clickcollect: { label: 'Click & Collect', icon: 'ShoppingBag', hours: '9h00 – 20h00', spot: [-14.9, 25.6, Math.PI], desc: 'Retrait en magasin des commandes passées sur carrefour.fr (alimentaire et non-alimentaire).' },
  livraison: { label: 'Livraison à domicile', icon: 'Truck', hours: 'Créneaux 8h – 22h', spot: [-13.4, 25.6, Math.PI], desc: 'Vos courses livrées chez vous sur le créneau de votre choix.' },
  colis: { label: 'Retrait de colis', icon: 'Package', hours: '24h/24 · 7j/7', spot: [-17.4, 28.2, -Math.PI / 2], desc: 'Consignes automatiques : saisissez votre code de retrait.' },
  pharmacie: { label: 'Pharmacie & Parapharmacie', icon: 'Pill', hours: '9h00 – 20h00', spot: [-16.3, 16.6, 0], desc: 'Conseil pharmaceutique, parapharmacie, dermo-cosmétique et bien-être.' },
  banque: { label: 'Banque & Assurance', icon: 'Landmark', hours: '9h30 – 19h00', spot: [-12.3, 17.4, Math.PI], desc: 'Carrefour Banque & Assurance : carte Pass, crédit, assurances auto, habitation, santé.' },
  voyages: { label: 'Agence de Voyages', icon: 'Plane', hours: '10h00 – 19h00', spot: [-8.8, 17.4, Math.PI], desc: 'Séjours, week-ends, vols et locations de vacances.' },
  billetterie: { label: 'Billetterie & Spectacles', icon: 'Ticket', hours: '10h00 – 19h00', spot: [-5.8, 17.4, Math.PI], desc: 'Concerts, spectacles, parcs de loisirs, événements sportifs.' },
  photomaton: { label: 'Photomaton & Impression photo', icon: 'Camera', hours: '24h/24', spot: [-11.3, 25.6, Math.PI], desc: 'Photos d’identité conformes, tirages, livres photo.' },
  cles: { label: 'Reproduction de clés', icon: 'KeyRound', hours: '9h00 – 19h30', spot: [-9.4, 25.6, Math.PI], desc: 'Clés, badges, cordonnerie express, gravure.' },
  location: { label: 'Location de véhicules', icon: 'CarFront', hours: '8h30 – 19h30', spot: [-6.4, 25.6, Math.PI], desc: 'Voitures et utilitaires à l’heure, à la journée ou au week-end.' },
  station: { label: 'Station-Service', icon: 'Fuel', hours: '24h/24 (automate)', spot: [41, 60.5, 0], desc: 'Carburants, lavage, gonflage et recharge électrique rapide.' },
  cafeteria: { label: 'Cafétéria & Restaurant', icon: 'UtensilsCrossed', hours: '11h30 – 15h00 · 18h30 – 21h00', spot: [8.0, 29.0, -Math.PI / 2], desc: 'Cuisine maison, menu du jour, espace enfants.' },
  sandwicherie: { label: 'Sandwicherie', icon: 'Sandwich', hours: '8h30 – 20h00', spot: [15.6, 24.4, 0], desc: 'Sandwichs, salades et boissons à emporter.' },
  toilettes: { label: 'Toilettes & Espace Bébé', icon: 'Toilet', hours: 'Heures d’ouverture', spot: [12.2, 19.8, -Math.PI / 2], desc: 'Toilettes accessibles PMR, table à langer, espace allaitement.' },
  ev: { label: 'Parking & Bornes de recharge', icon: 'PlugZap', hours: '24h/24', spot: [30, 55, Math.PI], desc: '22 bornes de recharge (22 kW) et 2 bornes rapides (150 kW) à la station.' },
  securite: { label: 'Poste de sécurité', icon: 'ShieldCheck', hours: '24h/24', spot: [12.8, 15.8, -Math.PI / 2], desc: 'Vidéoprotection, premiers secours, objets trouvés.' },
}

export const SERVICE_LIST = Object.entries(SERVICES).map(([id, s]) => ({ id, ...s }))
