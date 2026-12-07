// Formulaires de la landing : commande (fenêtre) et question (bouton flottant).
// Les deux envoient vers les fonctions serveur /api/commande et /api/question,
// qui enregistrent la demande et préviennent NFCrafter par e-mail.
import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { CARD_COLORS, PACKS, COUNTRIES, formatPrice } from './landingData.js';
import { PAYS, PAYS_EN_TETE, paysParCode, drapeau, chercherPays } from './pays.js';

async function envoyer(url, data) {
    let r;
    try {
        r = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
    } catch {
        throw new Error('Pas de connexion. Vérifiez votre internet et réessayez.');
    }
    const json = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(json.erreur || 'L’envoi n’a pas marché. Réessayez dans un instant.');
    return json;
}

function useEscape(onClose) {
    useEffect(() => {
        const onKey = (e) => e.key === 'Escape' && onClose();
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);
}

function Field({ label, hint, children, full }) {
    return (
        <label className={`lp-field ${full ? 'lp-field--full' : ''}`}>
            <span className="lp-field__label">{label}{hint && <small>{hint}</small>}</span>
            {children}
        </label>
    );
}

// Champ piège invisible : seuls les robots le remplissent.
const Piege = ({ value, onChange }) => (
    <input className="lp-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" name="site" value={value} onChange={(e) => onChange(e.target.value)} />
);

/* Téléphone : le pays (drapeau + indicatif) est choisi dans la liste, le client tape seulement la suite. */
const chiffres = (t) => t.replace(/[^\d]/g, '');
const numeroComplet = (tel) => (chiffres(tel.numero) ? `+${paysParCode(tel.pays).indicatif} ${tel.numero.trim()}` : '');
const numeroValide = (tel) => { const n = chiffres(tel.numero).length; return n >= 6 && n <= 14; };

function ChampTelephone({ id, label, hint, value, onChange, required }) {
    const [ouvert, setOuvert] = useState(false);
    const [q, setQ] = useState('');
    const zone = useRef(null);
    const recherche = useRef(null);
    const pays = paysParCode(value.pays);

    useEffect(() => {
        if (!ouvert) return undefined;
        const dehors = (e) => { if (!zone.current?.contains(e.target)) setOuvert(false); };
        document.addEventListener('mousedown', dehors);
        const t = setTimeout(() => recherche.current?.focus(), 30);
        return () => { document.removeEventListener('mousedown', dehors); clearTimeout(t); };
    }, [ouvert]);

    const choisir = (code) => {
        onChange({ ...value, pays: code });
        setOuvert(false);
        setQ('');
        setTimeout(() => document.getElementById(id)?.focus(), 0);
    };

    const resultats = chercherPays(q);
    const enTete = q ? [] : PAYS_EN_TETE.map((c) => PAYS.find((p) => p.code === c)).filter(Boolean);

    const ligne = (p) => (
        <li key={`${p.code}-${enTete.includes(p) ? 't' : 'a'}`}>
            <button type="button" className={p.code === value.pays ? 'is-active' : ''} onClick={() => choisir(p.code)}>
                <img src={drapeau(p.code)} alt="" loading="lazy" width="22" height="16" />
                <span>{p.nom}</span>
                <small>+{p.indicatif}</small>
            </button>
        </li>
    );

    return (
        <div className="lp-field lp-tel" ref={zone}>
            <label className="lp-field__label" htmlFor={id}>{label}{hint && <small>{hint}</small>}</label>
            <div className="lp-tel__row">
                <button
                    type="button"
                    className="lp-tel__pays"
                    aria-haspopup="listbox"
                    aria-expanded={ouvert}
                    aria-label={`Pays : ${pays.nom} (+${pays.indicatif}). Changer de pays`}
                    onClick={() => setOuvert((o) => !o)}
                >
                    <img src={drapeau(pays.code)} alt="" width="22" height="16" />
                    <span>+{pays.indicatif}</span>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
                </button>
                <input
                    id={id}
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel-national"
                    required={required}
                    value={value.numero}
                    onChange={(e) => onChange({ ...value, numero: e.target.value.replace(/[^\d\s.-]/g, '') })}
                    placeholder={pays.code === 'BJ' ? '01 97 00 00 00' : 'Votre numéro'}
                />
            </div>
            {ouvert && (
                <div className="lp-tel__liste" onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setOuvert(false); } }}>
                    <input ref={recherche} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un pays ou un indicatif" aria-label="Rechercher un pays" />
                    <ul role="listbox" aria-label="Pays">
                        {enTete.map(ligne)}
                        {enTete.length > 0 && <li className="lp-tel__sep" aria-hidden="true" />}
                        {resultats.map(ligne)}
                        {resultats.length === 0 && <li className="lp-tel__vide">Aucun pays trouvé</li>}
                    </ul>
                </div>
            )}
        </div>
    );
}

/* ───────────────────────── Commande ───────────────────────── */
export function OrderModal({ initial, onClose }) {
    const [packId, setPackId] = useState(initial?.packId || 'physical');
    const [colorIndex, setColorIndex] = useState(initial?.colorIndex ?? 0);
    const [f, setF] = useState({ nom: '', email: '', pays: COUNTRIES[0], ville: '', souhaits: '', note: '', site: '' });
    const [tel, setTel] = useState({ pays: 'BJ', numero: '' });
    const [etat, setEtat] = useState({ statut: 'saisie', erreur: '', reference: '' });
    const premier = useRef(null);
    useEscape(onClose);

    useEffect(() => {
        document.body.style.overflow = 'hidden';
        premier.current?.focus();
        return () => { document.body.style.overflow = ''; };
    }, []);

    const pack = PACKS.find((p) => p.id === packId);
    const color = CARD_COLORS[colorIndex];
    const set = (k) => (e) => setF((v) => ({ ...v, [k]: e.target.value }));

    const submit = async (e) => {
        e.preventDefault();
        if (!numeroValide(tel)) { setEtat({ statut: 'saisie', erreur: 'Votre numéro de téléphone semble incomplet.', reference: '' }); return; }
        setEtat({ statut: 'envoi', erreur: '', reference: '' });
        try {
            const r = await envoyer('/api/commande', {
                ...f,
                telephone: numeroComplet(tel),
                pack: packId,
                couleur: packId === 'physical' ? color.id : '',
            });
            setEtat({ statut: 'ok', erreur: '', reference: r.reference || '' });
        } catch (err) {
            setEtat({ statut: 'saisie', erreur: err.message, reference: '' });
        }
    };

    const visuel = packId === 'digital'
        ? <div className="lp-order__digital"><Icon name="nfc" size={40} /><p>nfcrafter.com/u/<strong>{f.nom ? f.nom.toLowerCase().trim().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') || 'votre-nom' : 'votre-nom'}</strong></p></div>
        : packId === 'premium'
            ? <img src="/gallery-2.jpg" alt="" />
            : <img key={color.id} src={color.recto} alt="" />;

    return (
        <div className="lp-modal lp-modal--form" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="lp-order-title">
            <div className="lp-order" onClick={(e) => e.stopPropagation()}>
                <button className="lp-modal__close" onClick={onClose} aria-label="Fermer"><Icon name="x" size={18} /></button>

                <aside className={`lp-order__aside lp-order__aside--${packId}`}>
                    <p className="lp-eyebrow lp-eyebrow--light">Votre commande</p>
                    <div className="lp-order__visual">{visuel}</div>
                    <dl className="lp-order__recap">
                        <div><dt>Pack</dt><dd>{pack.name}</dd></div>
                        {packId === 'physical' && <div><dt>Couleur</dt><dd>{color.name}</dd></div>}
                        <div><dt>Livraison</dt><dd>{pack.delivery ? '3 à 7 jours' : 'Activé en moins de 24 h'}</dd></div>
                        <div className="lp-order__total"><dt>Total</dt><dd>{formatPrice(pack.price)}</dd></div>
                    </dl>
                    <p className="lp-order__fine"><Icon name="shield" size={15} /> Rien à payer maintenant : nous vous contactons pour confirmer.</p>
                </aside>

                {etat.statut === 'ok' ? (
                    <div className="lp-order__done" role="status">
                        <span className="lp-order__check"><Icon name="check" size={30} strokeWidth={2.2} /></span>
                        <h3 id="lp-order-title">Commande reçue, merci {f.nom.split(' ')[0]} !</h3>
                        <p>Nous vous contactons au <strong>{numeroComplet(tel)}</strong> sous 24 h pour confirmer votre commande et le paiement (MTN MoMo, Moov Money, Wave ou carte bancaire).</p>
                        {etat.reference && <p className="lp-order__ref">Référence : <strong>{etat.reference}</strong></p>}
                        <button className="lp-btn lp-btn--dark" onClick={onClose}>Fermer</button>
                    </div>
                ) : (
                    <form className="lp-order__form" onSubmit={submit} noValidate={false}>
                        <h3 id="lp-order-title">Commander</h3>

                        <div className="lp-seg" role="radiogroup" aria-label="Pack">
                            {PACKS.map((p, i) => (
                                <button
                                    type="button" key={p.id} role="radio" aria-checked={p.id === packId}
                                    ref={i === 0 ? premier : undefined}
                                    className={p.id === packId ? 'is-active' : ''}
                                    onClick={() => setPackId(p.id)}
                                >
                                    <strong>{p.name}</strong><span>{formatPrice(p.price)}</span>
                                </button>
                            ))}
                        </div>

                        {packId === 'physical' && (
                            <div className="lp-field lp-field--full">
                                <span className="lp-field__label">Couleur · <b>{color.name}</b></span>
                                <div className="lp-swatches" role="radiogroup" aria-label="Couleur de la carte">
                                    {CARD_COLORS.map((c, i) => (
                                        <button
                                            type="button" key={c.id} role="radio" aria-checked={i === colorIndex} aria-label={c.name} title={c.name}
                                            className={`lp-swatch lp-swatch--lg lp-swatch--onlight ${i === colorIndex ? 'is-active' : ''}`}
                                            style={{ '--sw': c.hex }}
                                            onClick={() => setColorIndex(i)}
                                        />
                                    ))}
                                </div>
                            </div>
                        )}

                        <div className="lp-fields">
                            {packId === 'premium' && (
                                <Field label="Ce que vous voulez sur la carte" hint="nom, logo, couleurs, police…" full>
                                    <textarea required minLength={5} rows={3} value={f.souhaits} onChange={set('souhaits')} placeholder="Ex. : mon nom en doré sur fond noir, avec le logo de mon entreprise" />
                                </Field>
                            )}
                            <Field label="Nom et prénom">
                                <input required minLength={2} autoComplete="name" value={f.nom} onChange={set('nom')} />
                            </Field>
                            <ChampTelephone id="lp-order-tel" label="Téléphone" hint="WhatsApp de préférence" value={tel} onChange={setTel} required />
                            <Field label="E-mail" hint="facultatif">
                                <input type="email" autoComplete="email" value={f.email} onChange={set('email')} />
                            </Field>
                            <Field label="Pays">
                                <select value={f.pays} onChange={set('pays')}>
                                    {COUNTRIES.map((c) => <option key={c}>{c}</option>)}
                                </select>
                            </Field>
                            {pack.delivery && (
                                <Field label="Ville et quartier de livraison" full>
                                    <input required minLength={3} autoComplete="address-level2" value={f.ville} onChange={set('ville')} placeholder="Ex. : Cotonou, Fidjrossè" />
                                </Field>
                            )}
                            <Field label="Remarque" hint="facultatif" full>
                                <textarea rows={2} value={f.note} onChange={set('note')} />
                            </Field>
                        </div>
                        <Piege value={f.site} onChange={(v) => setF((x) => ({ ...x, site: v }))} />

                        {etat.erreur && <p className="lp-form-error" role="alert">{etat.erreur}</p>}
                        <button className="lp-btn lp-btn--dark lp-btn--block" disabled={etat.statut === 'envoi'}>
                            {etat.statut === 'envoi' ? 'Envoi…' : <>Envoyer ma commande · {formatPrice(pack.price)} <Icon name="send" size={17} /></>}
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
}

/* ───────────────────────── Question ───────────────────────── */
export function QuestionPanel({ sujet, onClose }) {
    const [f, setF] = useState({ nom: '', email: '', message: '', site: '' });
    const [tel, setTel] = useState({ pays: 'BJ', numero: '' });
    const [etat, setEtat] = useState({ statut: 'saisie', erreur: '' });
    const zone = useRef(null);
    useEscape(onClose);

    useEffect(() => {
        const id = setTimeout(() => zone.current?.querySelector('input')?.focus(), 60);
        return () => clearTimeout(id);
    }, []);

    const set = (k) => (e) => setF((v) => ({ ...v, [k]: e.target.value }));

    const submit = async (e) => {
        e.preventDefault();
        const aTel = chiffres(tel.numero).length > 0;
        if (aTel && !numeroValide(tel)) { setEtat({ statut: 'saisie', erreur: 'Votre numéro de téléphone semble incomplet.' }); return; }
        if (!aTel && !f.email.trim()) { setEtat({ statut: 'saisie', erreur: 'Laissez un numéro de téléphone ou un e-mail pour qu’on vous réponde.' }); return; }
        setEtat({ statut: 'envoi', erreur: '' });
        try {
            await envoyer('/api/question', { ...f, telephone: numeroComplet(tel), sujet: sujet || 'Question' });
            setEtat({ statut: 'ok', erreur: '' });
            setF((v) => ({ ...v, message: '', site: '' }));
        } catch (err) {
            setEtat({ statut: 'saisie', erreur: err.message });
        }
    };

    return (
        <div className="lp-ask" ref={zone} role="dialog" aria-modal="false" aria-labelledby="lp-ask-title">
            <div className="lp-ask__head">
                <div>
                    <p id="lp-ask-title">{sujet && sujet !== 'Question' ? sujet : 'Une question ?'}</p>
                    <span>Nous répondons en général dans la journée.</span>
                </div>
                <button onClick={onClose} aria-label="Fermer"><Icon name="x" size={16} /></button>
            </div>
            {etat.statut === 'ok' ? (
                <div className="lp-ask__done" role="status">
                    <span className="lp-order__check"><Icon name="check" size={24} strokeWidth={2.2} /></span>
                    <p><strong>Message envoyé.</strong> Nous vous répondons au {numeroComplet(tel) || f.email}.</p>
                    <button className="lp-btn lp-btn--outline lp-btn--sm" onClick={() => setEtat({ statut: 'saisie', erreur: '' })}>Poser une autre question</button>
                </div>
            ) : (
                <form onSubmit={submit} className="lp-ask__form">
                    <Field label="Votre nom"><input required minLength={2} autoComplete="name" value={f.nom} onChange={set('nom')} /></Field>
                    <ChampTelephone id="lp-ask-tel" label="Téléphone" hint="ou e-mail ci-dessous" value={tel} onChange={setTel} />
                    <Field label="E-mail" hint="facultatif si téléphone"><input type="email" autoComplete="email" value={f.email} onChange={set('email')} /></Field>
                    <Field label="Votre question"><textarea required minLength={5} rows={4} value={f.message} onChange={set('message')} /></Field>
                    <Piege value={f.site} onChange={(v) => setF((x) => ({ ...x, site: v }))} />
                    {etat.erreur && <p className="lp-form-error" role="alert">{etat.erreur}</p>}
                    <button className="lp-btn lp-btn--dark lp-btn--block" disabled={etat.statut === 'envoi'}>
                        {etat.statut === 'envoi' ? 'Envoi…' : <>Envoyer <Icon name="send" size={16} /></>}
                    </button>
                </form>
            )}
        </div>
    );
}
