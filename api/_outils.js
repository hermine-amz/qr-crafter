// Outils communs aux fonctions /api/commande et /api/question (Vercel).
// Les fichiers qui commencent par « _ » ne deviennent pas des adresses publiques.
//
// Variables d'environnement (réglages Vercel du projet) :
//   COMMANDE_EMAIL  adresse qui reçoit les commandes (et les questions si QUESTION_EMAIL est vide).
//                   Elle reste sur le serveur : elle n'apparaît jamais dans la page.
//   QUESTION_EMAIL  facultatif, adresse dédiée aux questions.
//   SUPABASE_URL, SUPABASE_ANON_KEY  facultatifs, par défaut ceux du site.

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://bgcamawnqjwbegkbdqln.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY
    || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJnY2FtYXducWp3YmVna2JkcWxuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY2MzgyMTUsImV4cCI6MjA5MjIxNDIxNX0.hmq7cxTNFXS418J8Bp6PS_AIlVA_oyF1NddZWrSZHy8';

// En local (npm run dev), rien n'est envoyé : on simule une réussite.
export const essai = () => process.env.NFC_DRY_RUN === '1';

const journal = new Map();
export function tropDeDemandes(ip, max = 6) {
    const maintenant = Date.now();
    const recentes = (journal.get(ip) || []).filter((t) => maintenant - t < 3_600_000);
    if (recentes.length >= max) return true;
    recentes.push(maintenant);
    journal.set(ip, recentes);
    return false;
}

export const propre = (v, max) =>
    typeof v === 'string' ? v.replace(/[<>]/g, '').replace(/[ \t]+/g, ' ').trim().slice(0, max) : '';

export const ipDe = (req) => String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'inconnue';

export function lireCorps(req) {
    if (req.body && typeof req.body === 'object') return req.body;
    try { return JSON.parse(req.body || '{}'); } catch { return null; }
}

export function reference() {
    const a = Date.now().toString(36).slice(-4).toUpperCase();
    const b = Math.random().toString(36).slice(2, 4).toUpperCase();
    return `NFC-${a}${b}`;
}

// Enregistre une ligne dans Supabase. Les visiteurs peuvent seulement ajouter, jamais lire.
export async function enregistrer(table, ligne) {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
        method: 'POST',
        headers: {
            apikey: SUPABASE_ANON_KEY,
            Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
            Prefer: 'return=minimal',
        },
        body: JSON.stringify(ligne),
        signal: AbortSignal.timeout(10_000),
    }).catch((e) => ({ ok: false, status: 0, text: async () => String(e) }));
    if (!r.ok) console.warn(`Supabase ${table} :`, r.status, await r.text().catch(() => ''));
    return r.ok;
}

// Envoie un e-mail avec FormSubmit (gratuit, sans compte).
// La première fois, FormSubmit envoie un e-mail d'activation à l'adresse : il faut cliquer sur le lien.
export async function prevenir(destinataire, origine, champs) {
    if (!destinataire) return false;
    const r = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(destinataire)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', Origin: origine, Referer: `${origine}/` },
        body: JSON.stringify({ _template: 'table', _captcha: 'false', ...champs }),
        signal: AbortSignal.timeout(15_000),
    }).catch(() => null);
    const json = await r?.json().catch(() => null);
    const ok = !!r?.ok && String(json?.success) === 'true';
    if (!ok) console.warn('FormSubmit :', r?.status, json?.message);
    return ok;
}

export const origineDe = (req) => {
    const hote = req.headers['x-forwarded-host'] || req.headers.host || 'www.nfcrafter.com';
    const proto = req.headers['x-forwarded-proto'] || 'https';
    return `${proto}://${hote}`;
};
