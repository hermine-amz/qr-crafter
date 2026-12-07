// Contenu de la landing page NFCrafter (textes, prix, couleurs).
// Modifiez ici pour changer le contenu sans toucher à la mise en page.

export const DEMO_PROFILE_URL = 'https://www.nfcrafter.com/nfcrafter';
export const DEMO_VIDEO_SRC = '/demo-video.mp4';

// Couleurs des cartes Signature + couleur de thème du profil associé
export const CARD_COLORS = [
    { id: 'black', name: 'Noir Onyx', hex: '#111827', theme: '#111827', bg: '#0F172A' },
    { id: 'white', name: 'Blanc Neige', hex: '#F9FAFB', theme: '#111827', bg: '#F8FAFC', light: true },
    { id: 'blue', name: 'Bleu Océan', hex: '#2563EB', theme: '#2563EB', bg: '#EFF6FF' },
    { id: 'gold', name: 'Or Premium', hex: '#D97706', theme: '#D97706', bg: '#FEF3C7' },
    { id: 'red', name: 'Rouge Rubis', hex: '#DC2626', theme: '#DC2626', bg: '#FEF2F2' },
    { id: 'green', name: 'Vert Émeraude', hex: '#059669', theme: '#059669', bg: '#ECFDF5' },
    { id: 'purple', name: 'Violet Améthyste', hex: '#7C3AED', theme: '#7C3AED', bg: '#F5F3FF' },
    { id: 'pink', name: 'Rose Poudré', hex: '#DB2777', theme: '#DB2777', bg: '#FDF2F8' },
].map((c) => ({
    ...c,
    recto: `/assets/cards/${c.id}-recto.png`,
    verso: `/assets/cards/${c.id}-verso.png`,
    combined: `/assets/cards/${c.id}-combined.png`,
    profile: `/assets/cards/${c.id}-profile.png`,
}));

export const PACKS = [
    {
        id: 'digital',
        name: 'Digital',
        price: 5000,
        tagline: 'Profil digital, sans carte',
        description: 'Un profil complet accessible via votre lien personnalisé. Partagez-le sur WhatsApp, Instagram, TikTok ou par QR code imprimable, sans jamais dicter votre numéro.',
        perks: ['Lien nfcrafter.com/u/votre-nom', 'QR code haute résolution', 'Activé en moins de 24h'],
        cta: 'Créer mon profil digital',
        delivery: false,
    },
    {
        id: 'physical',
        name: 'Signature',
        price: 7000,
        popular: true,
        tagline: 'Carte NFC couleur + profil',
        description: 'Une carte NFC dans la couleur de votre choix, et votre profil digital. Un simple effleurement et votre contact est transmis instantanément.',
        perks: ['8 couleurs au choix', 'NFC + QR code de secours', 'Livrée en 3 à 7 jours'],
        cta: 'Commander ma carte',
        delivery: true,
    },
    {
        id: 'premium',
        name: 'Premium',
        price: 10000,
        tagline: 'Carte 100% sur mesure + profil',
        description: 'Une carte ultra personnalisée avec votre nom, votre photo et votre logo, conçue par notre équipe selon vos préférences. L’identité professionnelle ultime.',
        perks: ['Nom, photo et logo', 'Couleurs et police sur mesure', 'Maquette validée avec vous'],
        cta: 'Commander ma carte Premium',
        delivery: true,
    },
];

export const formatPrice = (n) => `${n.toLocaleString("fr-FR").replace(/\s/g, ' ')} FCFA`;

export const TICKER = [
    'Livraison rapide',
    'Tous vos réseaux sociaux en une seule touche',
    'Lien vers votre boutique inclus',
    'Mini site web personnel',
    'Paiement unique',
    'Mises à jour gratuites à vie',
];

export const BEFORE = [
    { title: '88% finissent à la poubelle', text: 'Les cartes papier se perdent ou finissent froissées dans un sac en moins de 7 jours.' },
    { title: 'Limite d’écriture', text: 'Le papier se limite à des informations figées. Impossible d’y mettre vos réseaux sociaux, votre portfolio ou votre boutique.' },
    { title: 'La dictée pénible du numéro', text: '« Zéro-six… » Vous épelez pendant 2 minutes. Votre interlocuteur note mal votre numéro et ne vous rappelle jamais.' },
    { title: 'Coûteuse réimpression', text: 'Un simple changement de numéro ou de logo vous oblige à réimprimer tout un lot (plus de 10 000 FCFA perdus).' },
];

export const AFTER = [
    { title: 'Un simple « tap »', text: 'La carte effleure le téléphone de votre interlocuteur : votre profil s’ouvre en une seconde.' },
    { title: 'Enregistrement direct', text: 'Numéro, email, réseaux et lien de votre page s’enregistrent dans son répertoire, sans aucune erreur.' },
    { title: 'Boutique & commande', text: 'Le client parcourt votre mini-site, choisit un produit et finalise sa commande sur votre boutique en ligne.' },
    { title: 'Aucune application requise', text: 'Dans le bruit ou pressé, un effleurement suffit. Votre interlocuteur n’a rien à installer.' },
];

export const STEPS = [
    { title: 'La commande', text: 'Choisissez votre pack : profil sans carte (5 000 FCFA), carte Signature (7 000 FCFA) ou carte personnalisée avec votre nom, photo ou logo (10 000 FCFA).' },
    { title: 'L’activation', text: 'Vous avez une carte ? Scannez le QR code au dos : vous êtes redirigé vers une page pour créer votre compte et accéder à votre tableau de bord.' },
    { title: 'La personnalisation', text: 'Ajoutez photo, bannière, réseaux sociaux, liens utiles, compétences, portfolio, galerie… Tout est optionnel : votre page vous ressemble.' },
    { title: 'Le partage', text: 'Approchez la carte d’un téléphone, vos coordonnées sont transmises en une seconde. Téléphone ancien ? Le QR code au dos fait le travail.' },
];

// icon: clé de l'icône dans <Icon />
export const FEATURES = [
    { icon: 'wifiOff', title: 'Le partage qui marche sans internet', text: 'Plus de connexion ? Le QR code de secours transmet vos contacts même en mode avion, depuis l’application installable via votre tableau de bord.', big: true },
    { icon: 'userPlus', title: 'Bouton « Enregistrer le contact »', text: 'Vos infos vont directement dans le répertoire de votre interlocuteur, avec votre photo et tous vos liens.' },
    { icon: 'bag', title: 'Catalogue & e-commerce', text: 'Affichez vos produits et redirigez vers WhatsApp ou votre boutique (Maketou, Shopify…).' },
    { icon: 'globe', title: 'Mini-site web personnel', text: 'Une vraie page pro avec photo, bannière de couverture et tous vos réseaux sociaux.' },
    { icon: 'message', title: 'Avis clients privés', text: 'Recevez des avis de vos contacts via votre page, et consultez-les dans votre espace.' },
    { icon: 'image', title: 'Galerie de réalisations', text: 'Mettez en avant vos plus beaux travaux grâce à une galerie d’images fluide.' },
    { icon: 'calendar', title: 'Promotion d’évènements', text: 'Formation, coaching, conférence : annoncez-les et ajoutez le lien de billetterie ou WhatsApp.' },
    { icon: 'layers', title: 'Gestion multi-cartes', text: 'Gérez plusieurs cartes, ou celles de votre équipe, depuis un seul compte.' },
    { icon: 'chart', title: 'Statistiques des scans', text: 'Découvrez combien de fois votre profil a été consulté après vos rencontres.' },
    { icon: 'refresh', title: 'Mises à jour gratuites à vie', text: 'Votre numéro change ? Modifiez vos infos instantanément, sans débourser un centime.' },
    { icon: 'award', title: 'Certifications & compétences', text: 'Affichez vos compétences et certifications directement sur votre profil.' },
    { icon: 'move', title: 'Mise en page en glisser-déposer', text: 'Réorganisez portfolio, boutique et liens depuis l’onglet « Mise en page ». Appliqué à la seconde.' },
];

export const CHANNELS = [
    { icon: 'at', title: 'Lien en bio', text: 'Placez nfcrafter.com/u/votre-nom dans votre bio Instagram, TikTok, Facebook ou YouTube et dirigez tout votre trafic vers un seul hub.' },
    { icon: 'whatsapp', title: 'WhatsApp Business', text: 'Indiquez votre lien NFCrafter comme site web de votre profil WhatsApp Business : catalogues et portfolio accessibles depuis le chat.' },
    { icon: 'qr', title: 'Affiches, flyers & vitrines', text: 'Téléchargez votre QR code haute résolution depuis le tableau de bord et imprimez-le sur vos flyers, menus ou vitrines.' },
];

export const TESTIMONIALS = [
    { quote: '3 contrats signés en une semaine. Mes clients scannent, mon profil s’ouvre. Fini les cartes papier.', name: 'Romuald K.', role: 'Architecte · Cotonou' },
    { quote: 'Ma boutique WhatsApp intégrée a doublé mes ventes. Zéro commission, mes clientes commandent en direct.', name: 'Mariam D.', role: 'Mode et prêt-à-porter · Calavi' },
    { quote: 'Je présente mes services d’un seul tap lors des séminaires. Les investisseurs apprécient le professionnalisme.', name: 'Kofi A.', role: 'Entrepreneur · Lomé' },
    { quote: 'Mon agenda est plein depuis que j’ai la carte NFCrafter. Mes patients trouvent mes horaires directement.', name: 'Dr. Aïssatou M.', role: 'Médecin généraliste · Abidjan' },
];

export const COMPARISON = [
    { label: 'Partage instantané', paper: 'Non', nfc: 'Oui, par NFC et QR code' },
    { label: 'Boutique intégrée', paper: 'Non', nfc: 'Incluse' },
    { label: 'Mise à jour des infos', paper: 'Réimpression', nfc: 'Gratuite, instantanée' },
    { label: 'Durée de vie', paper: 'Se perd, se déchire', nfc: 'À vie' },
];

export const FAQ = [
    { q: 'Est-ce compatible avec tous les téléphones ?', a: 'Oui. Les téléphones récents utilisent le NFC : un simple effleurement suffit. Pour les anciens modèles, un QR code est gravé au dos de la carte et fonctionne avec n’importe quel appareil photo.' },
    { q: 'Que faire si je change de numéro ou d’adresse ?', a: 'Pas besoin de racheter une carte. Connectez-vous à votre tableau de bord NFCrafter et modifiez vos infos en 2 clics : la mise à jour est instantanée et sans frais.' },
    { q: 'Combien de temps pour recevoir ma carte ?', a: 'Le Pack Digital est activé en moins de 24h. Pour les cartes physiques (Signature et Premium), comptez 3 à 7 jours ouvrés selon votre ville.' },
    { q: 'Comment se passe le paiement ?', a: 'Vous envoyez votre commande avec le formulaire. Nous vous contactons ensuite pour la confirmer et vous indiquer comment payer : MTN MoMo, Moov Money, Wave ou carte bancaire (Visa/Mastercard).' },
    { q: 'Comment activer ma carte ?', a: 'Scannez le QR code au dos de la carte : une page s’ouvre pour créer votre compte. Vous remplissez ensuite votre profil depuis votre tableau de bord, et la carte est prête à partager.' },
    { q: 'Puis-je personnaliser le design de ma carte ?', a: 'Oui. Le Pack Signature propose 8 couleurs. Le Pack Premium est 100% sur mesure : nom, photo, logo et couleurs selon vos préférences, avec une maquette validée avec vous avant l’impression.' },
    { q: 'Mes données sont-elles sécurisées ?', a: 'Oui. Vos données sont hébergées sur des serveurs sécurisés (chiffrement SSL). Vous contrôlez ce qui est visible et pouvez supprimer votre profil à tout moment.' },
    { q: 'Livrez-vous dans toute l’Afrique de l’Ouest ?', a: 'Oui : Bénin, Côte d’Ivoire, Sénégal, Togo, et d’autres pays sur demande. Posez-nous la question avec le formulaire pour connaître le délai chez vous.' },
];

export const GALLERY = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `/gallery-${n}.jpg`);

// Les trois bénéfices principaux. Chaque bénéfice regroupe les fonctionnalités qui le rendent possible.
export const BENEFITS = [
    {
        id: 'contacts',
        kicker: '01',
        title: 'Ne perdez plus aucun contact.',
        text: 'Un effleurement suffit : votre profil s’ouvre sur le téléphone de votre interlocuteur, et un bouton enregistre vos coordonnées dans son répertoire, avec votre photo.',
        features: ['Bouton « Enregistrer le contact »', 'QR code de secours, même sans internet', 'Aucune application à installer', 'Lien en bio, WhatsApp Business, affiches'],
        visual: 'contact',
    },
    {
        id: 'ventes',
        kicker: '02',
        title: 'Vendez pendant que vous parlez.',
        text: 'Votre profil devient une vitrine : vos produits, vos réalisations et vos événements sont à un geste de vos clients, qui commandent directement chez vous.',
        features: ['Catalogue et lien vers votre boutique', 'Mini-site avec photo et bannière', 'Galerie de réalisations', 'Annonces d’événements', 'Avis de vos clients'],
        visual: 'boutique',
    },
    {
        id: 'jour',
        kicker: '03',
        title: 'Toujours à jour, sans rien réimprimer.',
        text: 'Nouveau numéro, nouveau logo, nouvelle offre : vous modifiez votre profil en deux clics et votre carte affiche tout de suite la bonne version.',
        features: ['Mises à jour gratuites à vie', 'Statistiques des scans', 'Plusieurs cartes dans un seul compte', 'Mise en page en glisser-déposer'],
        visual: 'stats',
    },
];

// Chiffres animés (repris du contenu existant du site)
export const STATS = [
    { value: 200, suffix: '+', label: 'professionnels équipés' },
    { value: 1, suffix: ' s', label: 'pour partager votre contact' },
    { value: 8, suffix: '', label: 'couleurs de carte' },
    { value: 0, suffix: ' FCFA', label: 'pour chaque mise à jour' },
];

export const COUNTRIES = ['Bénin', 'Côte d’Ivoire', 'Sénégal', 'Togo', 'Autre pays'];
