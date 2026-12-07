// Reçoit une question du bouton « Une question ? » de la landing page.
import { essai, tropDeDemandes, propre, ipDe, lireCorps, enregistrer, prevenir, origineDe } from './_outils.js';

export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).json({ erreur: 'Méthode non autorisée.' });
    if (tropDeDemandes(ipDe(req), 8)) return res.status(429).json({ erreur: 'Trop de messages envoyés. Réessayez dans une heure.' });

    const d = lireCorps(req);
    if (!d) return res.status(400).json({ erreur: 'Message illisible.' });
    if (propre(d.site, 100)) return res.status(200).json({ ok: true });

    const nom = propre(d.nom, 80);
    const telephone = propre(d.telephone, 30);
    const email = propre(d.email, 120);
    const sujet = propre(d.sujet, 80) || 'Question';
    const message = propre(d.message, 2000);

    if (nom.length < 2) return res.status(400).json({ erreur: 'Indiquez votre nom.' });
    const estEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    const estTel = /^\+?[\d\s.-]{8,22}$/.test(telephone);
    if (email && !estEmail) return res.status(400).json({ erreur: 'Votre adresse e-mail ne semble pas valide.' });
    if (telephone && !estTel) return res.status(400).json({ erreur: 'Votre numéro de téléphone ne semble pas valide.' });
    if (!estEmail && !estTel) return res.status(400).json({ erreur: 'Laissez un numéro de téléphone ou une adresse e-mail pour qu’on vous réponde.' });
    const contact = [telephone, email].filter(Boolean).join(' · ');
    if (message.length < 5) return res.status(400).json({ erreur: 'Écrivez votre question.' });

    if (essai()) return res.status(200).json({ ok: true, essai: true });

    const [enregistree, envoyee] = await Promise.all([
        enregistrer('questions', { nom, contact, sujet, message }),
        prevenir(process.env.QUESTION_EMAIL || process.env.COMMANDE_EMAIL, origineDe(req), {
            _subject: `${sujet} : message de ${nom}`,
            ...(estEmail ? { _replyto: email } : {}),
            Nom: nom,
            Téléphone: telephone || '-',
            'E-mail': email || '-',
            Sujet: sujet,
            Message: message,
        }),
    ]);

    if (!enregistree && !envoyee) {
        return res.status(502).json({ erreur: 'Le message n’a pas pu partir. Réessayez dans un instant.' });
    }
    return res.status(200).json({ ok: true });
}
