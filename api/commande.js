// Reçoit une commande du formulaire de la landing page.
import { PACKS, CARD_COLORS, COUNTRIES, formatPrice } from '../src/pages/landing/landingData.js';
import { essai, tropDeDemandes, propre, ipDe, lireCorps, reference, enregistrer, prevenir, origineDe } from './_outils.js';

export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).json({ erreur: 'Méthode non autorisée.' });
    if (tropDeDemandes(ipDe(req), 6)) return res.status(429).json({ erreur: 'Trop de commandes envoyées. Réessayez dans une heure.' });

    const d = lireCorps(req);
    if (!d) return res.status(400).json({ erreur: 'Commande illisible.' });
    if (propre(d.site, 100)) return res.status(200).json({ ok: true }); // champ piège rempli : robot

    // Le prix est repris ici : on ne fait pas confiance à ce qu'envoie le navigateur.
    const pack = PACKS.find((p) => p.id === d.pack);
    if (!pack) return res.status(400).json({ erreur: 'Choisissez un pack.' });
    const couleur = pack.id === 'physical' ? CARD_COLORS.find((c) => c.id === d.couleur) : null;
    if (pack.id === 'physical' && !couleur) return res.status(400).json({ erreur: 'Choisissez la couleur de la carte.' });

    const nom = propre(d.nom, 80);
    const telephone = propre(d.telephone, 30);
    const email = propre(d.email, 120);
    const pays = COUNTRIES.includes(d.pays) ? d.pays : COUNTRIES[0];
    const ville = propre(d.ville, 160);
    const souhaits = propre(d.souhaits, 600);
    const note = propre(d.note, 500);

    if (nom.length < 2) return res.status(400).json({ erreur: 'Indiquez votre nom.' });
    if (!/^\+?[\d\s.-]{8,22}$/.test(telephone)) return res.status(400).json({ erreur: 'Votre numéro de téléphone ne semble pas valide.' });
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ erreur: 'Votre adresse e-mail ne semble pas valide.' });
    if (pack.delivery && ville.length < 3) return res.status(400).json({ erreur: 'Indiquez la ville et le quartier de livraison.' });
    if (pack.id === 'premium' && souhaits.length < 5) return res.status(400).json({ erreur: 'Décrivez ce que vous voulez sur la carte.' });

    const ref = reference();
    if (essai()) return res.status(200).json({ ok: true, reference: ref, essai: true });

    const [enregistree, envoyee] = await Promise.all([
        enregistrer('commandes', {
            reference: ref, pack: pack.id, couleur: couleur?.id || null, prix: pack.price,
            nom, telephone, email: email || null, pays, ville: ville || null,
            souhaits: souhaits || null, note: note || null,
        }),
        prevenir(process.env.COMMANDE_EMAIL, origineDe(req), {
            _subject: `Nouvelle commande ${ref} : ${pack.name}${couleur ? ` ${couleur.name}` : ''} (${formatPrice(pack.price)})`,
            Référence: ref,
            Pack: `${pack.name} · ${formatPrice(pack.price)}`,
            Couleur: couleur?.name || '-',
            Client: nom,
            Téléphone: telephone,
            'E-mail': email || '-',
            Livraison: pack.delivery ? `${ville}, ${pays}` : `Sans livraison (${pays})`,
            Souhaits: souhaits || '-',
            Remarque: note || '-',
        }),
    ]);

    if (!enregistree && !envoyee) {
        return res.status(502).json({ erreur: 'La commande n’a pas pu partir. Réessayez dans un instant.' });
    }
    return res.status(200).json({ ok: true, reference: ref });
}
