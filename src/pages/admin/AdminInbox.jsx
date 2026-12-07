// Commandes et questions envoyées depuis la landing page (tables Supabase « commandes » et « questions »).
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { CARD_COLORS, PACKS, formatPrice } from '../landing/landingData.js';

const STATUTS = {
    commandes: [
        { id: 'nouvelle', label: 'Nouvelle', bg: '#EEF2FF', fg: '#3730A3' },
        { id: 'confirmee', label: 'Confirmée', bg: '#FEF3C7', fg: '#92400E' },
        { id: 'livree', label: 'Livrée', bg: '#DCFCE7', fg: '#166534' },
        { id: 'annulee', label: 'Annulée', bg: '#F1F5F9', fg: '#64748B' },
    ],
    questions: [
        { id: 'nouvelle', label: 'Nouvelle', bg: '#EEF2FF', fg: '#3730A3' },
        { id: 'repondue', label: 'Répondue', bg: '#DCFCE7', fg: '#166534' },
    ],
};

const date = (d) => new Date(d).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const lienWhatsApp = (tel) => `https://wa.me/${tel.replace(/[^\d]/g, '')}`;

const carte = { background: 'white', borderRadius: '20px', padding: '20px 22px', border: '1px solid #E2E8F0', display: 'flex', flexDirection: 'column', gap: '12px' };
const petit = { fontSize: '13px', color: '#64748B' };

export default function AdminInbox({ type, toast }) {
    const [lignes, setLignes] = useState([]);
    const [etat, setEtat] = useState('chargement');
    const [filtre, setFiltre] = useState('toutes');

    const charger = useCallback(async () => {
        const { data, error } = await supabase.from(type).select('*').order('created_at', { ascending: false }).limit(300);
        if (error) {
            // Table absente : le script SQL n'a pas encore été lancé dans Supabase
            setEtat(error.code === '42P01' || /does not exist|schema cache/i.test(error.message) ? 'table-absente' : 'erreur');
            return;
        }
        setLignes(data || []);
        setEtat('ok');
    }, [type]);

    useEffect(() => {
        let actif = true;
        supabase.from(type).select('*').order('created_at', { ascending: false }).limit(300).then(({ data, error }) => {
            if (!actif) return;
            if (error) {
                setEtat(error.code === '42P01' || /does not exist|schema cache/i.test(error.message) ? 'table-absente' : 'erreur');
                return;
            }
            setLignes(data || []);
            setEtat('ok');
        });
        return () => { actif = false; };
    }, [type]);

    const changerStatut = async (id, statut) => {
        const { error } = await supabase.from(type).update({ statut }).eq('id', id);
        if (error) { toast?.('Le statut n’a pas pu être changé', 'error'); return; }
        setLignes((ls) => ls.map((l) => (l.id === id ? { ...l, statut } : l)));
        toast?.('Statut mis à jour', 'success');
    };

    if (etat === 'chargement') return <div style={{ textAlign: 'center', padding: '80px', color: '#64748B' }}>Chargement…</div>;
    if (etat === 'table-absente') {
        return (
            <div style={{ ...carte, maxWidth: 640 }}>
                <strong style={{ fontSize: 18 }}>La table « {type} » n’existe pas encore</strong>
                <p style={petit}>Ouvrez Supabase, puis SQL Editor &gt; New query. Collez le contenu du fichier <code>supabase/commandes_questions.sql</code> et cliquez sur Run. Revenez ensuite sur cette page.</p>
            </div>
        );
    }
    if (etat === 'erreur') {
        return (
            <div style={{ ...carte, maxWidth: 640 }}>
                <strong>Impossible de charger les {type}.</strong>
                <button onClick={charger} className="btn-primary" style={{ alignSelf: 'flex-start', padding: '10px 16px', borderRadius: 12 }}>Réessayer</button>
            </div>
        );
    }

    const statuts = STATUTS[type];
    const visibles = filtre === 'toutes' ? lignes : lignes.filter((l) => l.statut === filtre);
    const compte = (id) => lignes.filter((l) => l.statut === id).length;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                {[{ id: 'toutes', label: 'Toutes' }, ...statuts].map((s) => (
                    <button
                        key={s.id}
                        onClick={() => setFiltre(s.id)}
                        style={{ padding: '9px 14px', borderRadius: 999, border: '1px solid #E2E8F0', fontWeight: 700, fontSize: 13, cursor: 'pointer', background: filtre === s.id ? '#1A1265' : 'white', color: filtre === s.id ? 'white' : '#475569' }}
                    >
                        {s.label} ({s.id === 'toutes' ? lignes.length : compte(s.id)})
                    </button>
                ))}
                <button onClick={charger} style={{ marginLeft: 'auto', padding: '9px 14px', borderRadius: 999, border: '1px solid #E2E8F0', background: 'white', fontWeight: 700, fontSize: 13, cursor: 'pointer', color: '#475569' }}>Actualiser</button>
            </div>

            {visibles.length === 0 && (
                <div style={{ ...carte, alignItems: 'center', padding: 48, color: '#64748B' }}>
                    {type === 'commandes' ? 'Aucune commande pour le moment.' : 'Aucune question pour le moment.'}
                </div>
            )}

            {visibles.map((l) => {
                const s = statuts.find((x) => x.id === l.statut) || statuts[0];
                const pack = PACKS.find((p) => p.id === l.pack);
                const couleur = CARD_COLORS.find((c) => c.id === l.couleur);
                return (
                    <article key={l.id} style={carte}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
                            <strong style={{ fontSize: 17, color: '#0F172A' }}>{l.nom}</strong>
                            <span style={{ padding: '4px 10px', borderRadius: 999, fontSize: 12, fontWeight: 700, background: s.bg, color: s.fg }}>{s.label}</span>
                            {type === 'commandes' && <span style={petit}>{l.reference}</span>}
                            <span style={{ ...petit, marginLeft: 'auto' }}>{date(l.created_at)}</span>
                        </div>

                        {type === 'commandes' ? (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px 20px', fontSize: 14, color: '#334155' }}>
                                <div><span style={petit}>Pack</span><br /><b>{pack?.name || l.pack}</b>{couleur ? ` · ${couleur.name}` : ''} · {formatPrice(l.prix)}</div>
                                <div><span style={petit}>Téléphone</span><br /><a href={lienWhatsApp(l.telephone)} target="_blank" rel="noopener noreferrer" style={{ color: '#1A1265', fontWeight: 700 }}>{l.telephone}</a></div>
                                {l.email && <div><span style={petit}>E-mail</span><br /><a href={`mailto:${l.email}`} style={{ color: '#1A1265' }}>{l.email}</a></div>}
                                <div><span style={petit}>Livraison</span><br />{l.ville ? `${l.ville}, ${l.pays}` : `Sans livraison (${l.pays || '-'})`}</div>
                                {l.souhaits && <div style={{ gridColumn: '1 / -1' }}><span style={petit}>Souhaits pour la carte</span><br />{l.souhaits}</div>}
                                {l.note && <div style={{ gridColumn: '1 / -1' }}><span style={petit}>Remarque</span><br />{l.note}</div>}
                            </div>
                        ) : (
                            <div style={{ fontSize: 14, color: '#334155', display: 'flex', flexDirection: 'column', gap: 8 }}>
                                <span style={petit}>{l.sujet || 'Question'}{l.contact.split(' · ').map((c) => (
                                    <span key={c}> · {/@/.test(c)
                                        ? <a href={`mailto:${c}`} style={{ color: '#1A1265', fontWeight: 700 }}>{c}</a>
                                        : <a href={lienWhatsApp(c)} target="_blank" rel="noopener noreferrer" style={{ color: '#1A1265', fontWeight: 700 }}>{c}</a>}</span>
                                ))}
                                </span>
                                <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{l.message}</p>
                            </div>
                        )}

                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {statuts.filter((x) => x.id !== l.statut).map((x) => (
                                <button key={x.id} onClick={() => changerStatut(l.id, x.id)} style={{ padding: '7px 12px', borderRadius: 10, border: '1px solid #E2E8F0', background: 'white', fontSize: 12.5, fontWeight: 700, cursor: 'pointer', color: '#475569' }}>
                                    Marquer « {x.label} »
                                </button>
                            ))}
                        </div>
                    </article>
                );
            })}
        </div>
    );
}
