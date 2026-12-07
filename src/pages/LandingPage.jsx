import { useState, useEffect, useRef, useCallback, lazy, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import Icon, { BrandMark } from './landing/Icon.jsx';
import {
    CARD_COLORS, PACKS, TICKER, BEFORE, AFTER,
    TESTIMONIALS, FAQ, GALLERY, DEMO_PROFILE_URL, formatPrice,
} from './landing/landingData.js';
import { GestureScene, Benefits, Stats } from './landing/Scenes.jsx';
import { OrderModal, QuestionPanel } from './landing/Forms.jsx';
import './landing/landing.css';

// La carte Three.js n'est chargée que sur les écrans qui peuvent l'afficher.
const HeroScene3D = lazy(() => import('./landing/HeroScene3D.jsx'));

const NAV_LINKS = [
    { href: '#fonctionnement', label: 'Fonctionnement' },
    { href: '#avantages', label: 'Avantages' },
    { href: '#demo', label: 'Démo' },
    { href: '#tarifs', label: 'Tarifs' },
    { href: '#faq', label: 'FAQ' },
];

const peutAfficher3D = () => {
    if (typeof window === 'undefined' || !window.matchMedia('(min-width: 861px)').matches) return false;
    try {
        const c = document.createElement('canvas');
        return !!(c.getContext('webgl2') || c.getContext('webgl'));
    } catch {
        return false;
    }
};

// « ?mouvement=1 » force les animations, même si l'appareil demande de les réduire (pour tester).
const forceMotion = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('mouvement') === '1';

const usePrefersReducedMotion = () => {
    const [reduced, setReduced] = useState(
        () => !forceMotion && typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
    useEffect(() => {
        const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
        const onChange = () => setReduced(!forceMotion && mq.matches);
        mq.addEventListener('change', onChange);
        return () => mq.removeEventListener('change', onChange);
    }, []);
    return reduced;
};

const fallbackTo = (src) => (e) => {
    if (!e.currentTarget.dataset.fallback) {
        e.currentTarget.dataset.fallback = '1';
        e.currentTarget.src = src;
    }
};

/* ───────────────────────── Navigation ───────────────────────── */
function Nav({ session, onOrder }) {
    const navigate = useNavigate();
    const [scrolled, setScrolled] = useState(false);
    const [open, setOpen] = useState(false);

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 24);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    useEffect(() => {
        document.body.style.overflow = open ? 'hidden' : '';
        return () => { document.body.style.overflow = ''; };
    }, [open]);

    const account = session
        ? { label: 'Tableau de bord', to: '/dashboard' }
        : { label: 'Connexion', to: '/login' };

    return (
        <header className={`lp-nav ${scrolled ? 'is-scrolled' : ''} ${open ? 'is-open' : ''}`}>
            <div className="lp-nav__inner">
                <a href="#top" className="lp-nav__brand" onClick={() => setOpen(false)}>
                    <BrandMark />
                    <span>NFCrafter</span>
                </a>
                <nav className="lp-nav__links" aria-label="Navigation principale">
                    {NAV_LINKS.map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}
                </nav>
                <div className="lp-nav__actions">
                    <button className="lp-link-btn" onClick={() => navigate(account.to)}>{account.label}</button>
                    <button className="lp-btn lp-btn--light lp-btn--sm" onClick={() => onOrder()}>Commander</button>
                    <button
                        className="lp-nav__burger"
                        aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}
                        aria-expanded={open}
                        onClick={() => setOpen((o) => !o)}
                    >
                        <span /><span />
                    </button>
                </div>
            </div>
            <div className="lp-nav__sheet" hidden={!open}>
                {NAV_LINKS.map((l) => (
                    <a key={l.href} href={l.href} onClick={() => setOpen(false)}>{l.label}</a>
                ))}
                <button className="lp-btn lp-btn--ghost-light" onClick={() => { setOpen(false); navigate(account.to); }}>
                    {account.label}
                </button>
            </div>
        </header>
    );
}

/* ───────────────────────── Hero ───────────────────────── */
// Animation reprise de l'ancienne page : la carte fait un tour complet en 6 s, sans s'arrêter,
// et change de couleur toutes les 3 s (quand elle est de profil), en même temps que le profil.
function CssCard({ color, spinning }) {
    return (
        <div className={`lp-card3d ${spinning ? 'is-spinning' : ''}`} aria-hidden="true" style={{ '--edge': color.hex }}>
            <span className="lp-card3d__tilt">
                <span className="lp-card3d__flip">
                    {/* Couches empilées : donnent de l'épaisseur à la carte quand elle est de profil */}
                    {[-1, 0, 1].map((z) => <span key={z} className="lp-card3d__layer" style={{ '--z': `${z * 0.9}px` }} />)}
                    <img className="lp-card3d__face" src={color.recto} alt="" onError={fallbackTo('/card-recto.png')} />
                    <img className="lp-card3d__face lp-card3d__face--back" src={color.verso} alt="" onError={fallbackTo('/card-verso.png')} />
                </span>
            </span>
        </div>
    );
}

function HeroCard({ reduced, index, setIndex }) {
    const [use3D] = useState(() => peutAfficher3D());
    const [ready3D, setReady3D] = useState(false);
    const [pulse, setPulse] = useState(0);
    const pause = useRef(0); // passages de profil à sauter après un choix du visiteur
    const stageRef = useRef(null);

    const suivante = useCallback(() => {
        if (pause.current > 0) { pause.current -= 1; return; }
        setIndex((i) => (i + 1) % CARD_COLORS.length);
    }, [setIndex]);

    // Version CSS (mobile) : mêmes temps que l'ancienne page (premier changement à 1,5 s, puis toutes les 3 s)
    useEffect(() => {
        if (reduced || use3D) return undefined;
        let iv;
        const t = setTimeout(() => { suivante(); iv = setInterval(suivante, 3000); }, 1500);
        return () => { clearTimeout(t); clearInterval(iv); };
    }, [reduced, use3D, suivante]);

    const onPointerMove = (e) => {
        if (reduced || e.pointerType !== 'mouse') return;
        const r = stageRef.current.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        stageRef.current.style.setProperty('--ry', `${x * 18}deg`);
        stageRef.current.style.setProperty('--rx', `${-y * 14}deg`);
    };
    const onPointerLeave = () => {
        stageRef.current?.style.setProperty('--ry', '0deg');
        stageRef.current?.style.setProperty('--rx', '0deg');
    };

    const pick = (i) => {
        pause.current = 2; // la couleur choisie reste un tour complet (recto et verso)
        setIndex(i);
        setPulse((n) => n + 1);
    };

    const color = CARD_COLORS[index];

    return (
        <div className="lp-hero__visual">
            <div className={`lp-stage ${use3D ? 'lp-stage--3d' : ''} ${ready3D ? 'is-ready' : ''}`} ref={stageRef} onPointerMove={onPointerMove} onPointerLeave={onPointerLeave}>
                <div className="lp-waves" aria-hidden="true"><span /><span /><span /></div>
                {pulse > 0 && <div key={pulse} className="lp-burst" aria-hidden="true" style={{ '--c': color.hex }} />}

                {(!use3D || !ready3D) && <CssCard color={color} spinning={!reduced && !use3D} />}

                <div className="lp-phone" aria-hidden="true">
                    <div className="lp-phone__screen">
                        {CARD_COLORS.map((c, i) => (
                            <img
                                key={c.id}
                                src={c.profile}
                                alt=""
                                loading={i === 0 ? 'eager' : 'lazy'}
                                className={i === index ? 'is-active' : ''}
                                onError={fallbackTo('/placeholder-public-profile.jpg')}
                            />
                        ))}
                    </div>
                </div>

                {use3D && (
                    <Suspense fallback={null}>
                        <HeroScene3D colorIndex={index} calm={reduced} onReady={() => setReady3D(true)} onEdge={suivante} />
                    </Suspense>
                )}
            </div>

            <div className="lp-swatches lp-swatches--hero" role="radiogroup" aria-label="Couleur de la carte">
                {CARD_COLORS.map((c, i) => (
                    <button
                        key={c.id}
                        role="radio"
                        aria-checked={i === index}
                        aria-label={c.name}
                        title={c.name}
                        className={`lp-swatch ${i === index ? 'is-active' : ''}`}
                        style={{ '--sw': c.hex }}
                        onClick={() => pick(i)}
                    />
                ))}
                <span className="lp-swatches__label">{color.name}</span>
            </div>
        </div>
    );
}

function Hero({ reduced, index, setIndex, onOrder }) {
    return (
        <section className="lp-hero lp-dark" id="top">
            <div className="lp-hero__glow" aria-hidden="true" />
            <div className="lp-container lp-hero__grid">
                <div className="lp-hero__copy">
                    <p className="lp-eyebrow lp-eyebrow--light lp-rise" style={{ '--d': '0ms' }}><span className="lp-dot" />La carte de visite NFC</p>
                    <h1 className="lp-hero__title">
                        <span className="lp-line"><span style={{ '--d': '80ms' }}>Ne perdez plus</span></span>{' '}
                        <span className="lp-line"><em style={{ '--d': '200ms' }}>un seul contact.</em></span>
                    </h1>
                    <p className="lp-hero__lead lp-rise" style={{ '--d': '360ms' }}>
                        Un geste et votre profil s'ouvre sur le téléphone de la personne en face : numéro, réseaux,
                        boutique. Elle vous enregistre en une seconde, et vous ne réimprimez plus jamais de cartes.
                    </p>
                    <div className="lp-hero__ctas lp-rise" style={{ '--d': '480ms' }}>
                        <button className="lp-btn lp-btn--light" onClick={() => onOrder({ packId: 'physical', colorIndex: index })}>
                            Commander ma carte <Icon name="arrow" size={18} />
                        </button>
                        <a href="#fonctionnement" className="lp-btn lp-btn--ghost-light">
                            <span className="lp-play"><Icon name="play" size={10} /></span>
                            Voir comment ça marche
                        </a>
                    </div>
                    <ul className="lp-hero__proof lp-rise" style={{ '--d': '600ms' }}>
                        <li><Icon name="check" size={16} />Paiement unique</li>
                        <li><Icon name="check" size={16} />Livrée en 3 à 7 jours</li>
                        <li><Icon name="check" size={16} />Mises à jour gratuites à vie</li>
                    </ul>
                </div>
                <HeroCard reduced={reduced} index={index} setIndex={setIndex} />
            </div>

            <div className="lp-ticker" aria-hidden="true">
                <div className="lp-ticker__row">
                    {[...TICKER, ...TICKER].map((t, i) => <span key={i} aria-hidden={i >= TICKER.length || undefined}>{t}<i>✦</i></span>)}
                </div>
            </div>
        </section>
    );
}

/* ───────────────────────── Sections ───────────────────────── */
function SectionHead({ eyebrow, title, lead, light, center }) {
    return (
        <div className={`lp-head reveal ${center ? 'lp-head--center' : ''}`}>
            {eyebrow && <p className={`lp-eyebrow ${light ? 'lp-eyebrow--light' : ''}`}>{eyebrow}</p>}
            <h2 className="lp-h2">{title}</h2>
            {lead && <p className="lp-lead">{lead}</p>}
        </div>
    );
}

function Problem() {
    return (
        <section className="lp-section">
            <div className="lp-container">
                <SectionHead
                    eyebrow="Le constat"
                    title={<>Les cartes papier vous font <em>perdre des contacts.</em></>}
                    lead="Chaque rencontre non sauvegardée est une opportunité, amicale ou professionnelle, qui s'envole."
                />
                <div className="lp-versus">
                    <div className="lp-versus__col reveal">
                        <h3 className="lp-versus__title">Avant</h3>
                        <ul>
                            {BEFORE.map((b) => (
                                <li key={b.title}>
                                    <span className="lp-versus__icon"><Icon name="x" size={14} strokeWidth={2.2} /></span>
                                    <div><h4>{b.title}</h4><p>{b.text}</p></div>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div className="lp-versus__col lp-versus__col--after reveal">
                        <h3 className="lp-versus__title"><BrandMark className="lp-mark--sm" />Avec NFCrafter</h3>
                        <ul>
                            {AFTER.map((a) => (
                                <li key={a.title}>
                                    <span className="lp-versus__icon"><Icon name="check" size={14} strokeWidth={2.4} /></span>
                                    <div><h4>{a.title}</h4><p>{a.text}</p></div>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </div>
        </section>
    );
}

function Demo() {
    const [colorIndex, setColorIndex] = useState(0);
    const c = CARD_COLORS[colorIndex];
    const url = `${DEMO_PROFILE_URL}?theme_color=${encodeURIComponent(c.theme)}&bg_color=${encodeURIComponent(c.bg)}`;

    return (
        <section className="lp-section lp-dark lp-demo" id="demo">
            <div className="lp-container lp-demo__grid">
                <div className="lp-demo__copy">
                    <SectionHead
                        light
                        eyebrow="Démo en direct"
                        title={<>Voici ce que <em>vos interlocuteurs</em> verront.</>}
                        lead="Un vrai profil NFCrafter, en direct. Changez la couleur du thème pour voir votre page s'adapter."
                    />
                    <div className="lp-demo__picker reveal">
                        <p className="lp-label">Couleur du thème · <strong>{c.name}</strong></p>
                        <div className="lp-swatches" role="radiogroup" aria-label="Couleur du thème du profil">
                            {CARD_COLORS.map((col, i) => (
                                <button
                                    key={col.id}
                                    role="radio"
                                    aria-checked={i === colorIndex}
                                    aria-label={col.name}
                                    title={col.name}
                                    className={`lp-swatch lp-swatch--lg ${i === colorIndex ? 'is-active' : ''}`}
                                    style={{ '--sw': col.hex }}
                                    onClick={() => setColorIndex(i)}
                                />
                            ))}
                        </div>
                        <a href={url} target="_blank" rel="noopener noreferrer" className="lp-btn lp-btn--ghost-light">
                            Ouvrir en plein écran <Icon name="external" size={16} />
                        </a>
                    </div>
                </div>
                <div className="lp-demo__device reveal">
                    <div className="lp-device">
                        <div className="lp-device__notch" />
                        <div className="lp-device__screen" style={{ background: c.bg }}>
                            <iframe key={url} src={url} title="Profil NFCrafter de démonstration" loading="lazy" />
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

function Gallery({ onOrder }) {
    return (
        <section className="lp-section lp-section--paper2 lp-gallery">
            <div className="lp-container">
                <SectionHead
                    eyebrow="Sur mesure"
                    title={<>Une carte <em>à votre image.</em></>}
                    lead="Votre nom, votre photo, votre logo : nous concevons avec vous une carte NFC qui parle à votre place."
                />
            </div>
            <div className="lp-marquee">
                <div className="lp-marquee__row">
                    {[...GALLERY, ...GALLERY].map((src, i) => (
                        <figure key={i} className="lp-marquee__item" aria-hidden={i >= GALLERY.length || undefined}>
                            <img src={src} alt={i < GALLERY.length ? `Carte NFCrafter personnalisée ${i + 1}` : ''} loading="lazy" onError={fallbackTo('/placeholder-qr-custom.jpg')} />
                        </figure>
                    ))}
                </div>
            </div>
            <div className="lp-center reveal">
                <button className="lp-btn lp-btn--dark" onClick={() => onOrder({ packId: 'premium' })}>
                    Commander ma carte personnalisée · {formatPrice(10000)} <Icon name="arrow" size={18} />
                </button>
            </div>
        </section>
    );
}

function Pricing({ onOrder, heroColor }) {
    const [packId, setPackId] = useState('physical');
    // Suit la couleur du haut de page tant que le visiteur n'en choisit pas une autre ici
    const [ownColor, setColorIndex] = useState(null);
    const colorIndex = ownColor ?? heroColor;
    const pack = PACKS.find((p) => p.id === packId);
    const color = CARD_COLORS[colorIndex];

    const visual = packId === 'digital'
        ? (
            <div className="lp-config__digital">
                <BrandMark className="lp-mark--art" />
                <p className="lp-config__url">nfcrafter.com/u/<strong>votre-nom</strong></p>
                <p>Partageable partout, tout de suite.</p>
            </div>
        )
        : packId === 'premium'
            ? <img src="/gallery-2.jpg" alt="Exemple de carte Premium personnalisée" onError={fallbackTo('/card-recto.png')} />
            : <img key={color.id} src={color.combined} alt={`Carte NFCrafter ${color.name}, recto et verso`} onError={fallbackTo('/card-recto.png')} />;

    return (
        <section className="lp-section lp-pricing" id="tarifs">
            <div className="lp-container">
                <SectionHead
                    center
                    eyebrow="Tarifs · paiement unique"
                    title={<>Choisissez <em>votre identité.</em></>}
                    lead="Pas d'abonnement. Vous payez une fois, votre profil est à vous, à vie."
                />

                <div className="lp-packs" role="radiogroup" aria-label="Choix du pack">
                    {PACKS.map((p) => (
                        <button
                            key={p.id}
                            role="radio"
                            aria-checked={p.id === packId}
                            className={`lp-pack reveal ${p.id === packId ? 'is-active' : ''} ${p.id === 'premium' ? 'lp-pack--premium' : ''}`}
                            onClick={() => setPackId(p.id)}
                        >
                            {p.popular && <span className="lp-pack__badge">Le plus choisi</span>}
                            <span className="lp-pack__name">{p.name}</span>
                            <span className="lp-pack__price">{p.price.toLocaleString('fr-FR')}<small> FCFA</small></span>
                            <span className="lp-pack__tagline">{p.tagline}</span>
                            <ul>
                                {p.perks.map((k) => <li key={k}><Icon name="check" size={15} strokeWidth={2.2} />{k}</li>)}
                            </ul>
                            <span className="lp-pack__radio" aria-hidden="true" />
                        </button>
                    ))}
                </div>

                <div className="lp-config reveal">
                    <div className={`lp-config__visual lp-config__visual--${packId}`}>{visual}</div>
                    <div className="lp-config__panel">
                        <p className="lp-eyebrow">Pack {pack.name}</p>
                        <p className="lp-config__desc">{pack.description}</p>

                        {packId === 'physical' && (
                            <div>
                                <p className="lp-label">Couleur de la carte · <strong>{color.name}</strong></p>
                                <div className="lp-swatches" role="radiogroup" aria-label="Couleur de la carte">
                                    {CARD_COLORS.map((c, i) => (
                                        <button
                                            key={c.id}
                                            role="radio"
                                            aria-checked={i === colorIndex}
                                            aria-label={c.name}
                                            title={c.name}
                                            className={`lp-swatch lp-swatch--lg lp-swatch--onlight ${i === colorIndex ? 'is-active' : ''}`}
                                            style={{ '--sw': c.hex }}
                                            onClick={() => setColorIndex(i)}
                                        />
                                    ))}
                                </div>
                            </div>
                        )}
                        {packId === 'premium' && (
                            <p className="lp-note">
                                <strong>Design 100% sur mesure.</strong> Notre équipe conçoit votre carte selon vos préférences
                                (couleur, logo, photo, police…). Vous précisez vos souhaits dans le formulaire de commande.
                            </p>
                        )}

                        <button
                            className="lp-btn lp-btn--dark lp-btn--block"
                            onClick={() => onOrder({ packId, colorIndex })}
                        >
                            {pack.cta}{packId === 'physical' ? ` ${color.name}` : ''} · {formatPrice(pack.price)}
                        </button>
                        <p className="lp-config__fine">Rien à payer en ligne : nous vous contactons pour confirmer · MTN MoMo, Moov Money, Wave, Visa/Mastercard</p>
                    </div>
                </div>
            </div>
        </section>
    );
}

function Testimonials() {
    return (
        <section className="lp-section lp-section--paper2">
            <div className="lp-container">
                <SectionHead
                    eyebrow="Ils nous font confiance"
                    title={<>Les pros qui avancent <em>utilisent NFCrafter.</em></>}
                    lead="Plus de 200 professionnels en Afrique de l'Ouest."
                />
                <div className="lp-quotes">
                    {TESTIMONIALS.map((t, i) => (
                        <figure key={t.name} className="lp-quote reveal" style={{ '--d': `${i * 70}ms` }}>
                            <div className="lp-quote__stars" aria-label="5 étoiles sur 5">★★★★★</div>
                            <blockquote>« {t.quote} »</blockquote>
                            <figcaption>
                                <span className="lp-quote__avatar">{t.name.replace(/^Dr\.\s*/, '')[0]}</span>
                                <span><strong>{t.name}</strong>{t.role}</span>
                            </figcaption>
                        </figure>
                    ))}
                </div>
            </div>
        </section>
    );
}

function WebsiteOffer({ onAsk }) {
    return (
        <section className="lp-section lp-section--tight">
            <div className="lp-container">
                <div className="lp-offer lp-dark reveal">
                    <div className="lp-offer__copy">
                        <p className="lp-eyebrow lp-eyebrow--gold">Offre spéciale</p>
                        <h2 className="lp-h2">Besoin de plus qu'un profil ? <em>Nous créons votre site web.</em></h2>
                        <p className="lp-lead">
                            Notre équipe conçoit des sites professionnels, performants et fidèles à votre image de marque.
                        </p>
                        <p className="lp-offer__deal">
                            1 site web commandé = <strong>1 carte Premium offerte</strong> (valeur {formatPrice(10000)})
                        </p>
                        <button className="lp-btn lp-btn--gold" onClick={() => onAsk('Site web sur mesure')}>
                            En parler avec nous <Icon name="arrow" size={18} />
                        </button>
                    </div>
                    <ul className="lp-offer__list">
                        <li><Icon name="layout" /><div><strong>Sites vitrines</strong><span>Présentez vos services avec élégance</span></div></li>
                        <li><Icon name="store" /><div><strong>E-commerce</strong><span>Vendez vos produits en ligne 24h/24</span></div></li>
                        <li><Icon name="code" /><div><strong>Applications web</strong><span>Des outils sur mesure pour votre gestion</span></div></li>
                    </ul>
                </div>
            </div>
        </section>
    );
}

function Faq({ onAsk }) {
    return (
        <section className="lp-section" id="faq">
            <div className="lp-container lp-faq">
                <div className="lp-faq__side">
                    <SectionHead eyebrow="FAQ" title={<>Questions <em>fréquentes.</em></>} lead="Tout ce qu'il faut savoir avant de commander." />
                    <div className="lp-faq__help reveal">
                        <p><strong>Une autre question ?</strong> Écrivez-nous, nous répondons en général dans la journée.</p>
                        <button className="lp-btn lp-btn--outline" onClick={() => onAsk()}>
                            <Icon name="chat" size={18} /> Poser ma question
                        </button>
                    </div>
                </div>
                <div className="lp-faq__list">
                    {FAQ.map((f, i) => (
                        <details key={f.q} className="lp-faq__item reveal" open={i === 0}>
                            <summary>{f.q}<span className="lp-faq__plus" aria-hidden="true" /></summary>
                            <p>{f.a}</p>
                        </details>
                    ))}
                </div>
            </div>
        </section>
    );
}

function FinalCta({ onOrder, onAsk }) {
    return (
        <section className="lp-final lp-dark">
            <div className="lp-hero__glow lp-hero__glow--bottom" aria-hidden="true" />
            <div className="lp-container lp-final__inner reveal">
                <BrandMark className="lp-mark--hero" />
                <h2 className="lp-final__title">Le futur du networking <em>vous attend.</em></h2>
                <p className="lp-lead">Commandez votre carte en une minute. Nous vous rappelons pour confirmer, et votre prochain contact ne vous échappera plus.</p>
                <div className="lp-hero__ctas lp-hero__ctas--center">
                    <button className="lp-btn lp-btn--light" onClick={() => onOrder()}>Commander maintenant <Icon name="arrow" size={18} /></button>
                    <button className="lp-btn lp-btn--ghost-light" onClick={() => onAsk()}>Poser une question</button>
                </div>
            </div>
        </section>
    );
}

function Footer({ session }) {
    return (
        <footer className="lp-footer lp-dark">
            <div className="lp-container lp-footer__inner">
                <a href="#top" className="lp-nav__brand"><BrandMark /><span>NFCrafter</span></a>
                <nav aria-label="Liens de pied de page">
                    {NAV_LINKS.map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}
                    <a href={session ? '/dashboard' : '/login'}>{session ? 'Tableau de bord' : 'Connexion'}</a>
                </nav>
                <p>Fait avec passion au Bénin 🇧🇯 pour toute l'Afrique. © {new Date().getFullYear()}</p>
            </div>
        </footer>
    );
}


/* ───────────────────────── Page ───────────────────────── */
export default function LandingPage() {
    const [session, setSession] = useState(null);
    const [showTop, setShowTop] = useState(false);
    const [colorIndex, setColorIndex] = useState(0);
    const [order, setOrder] = useState(null);
    const [ask, setAsk] = useState({ open: false, sujet: '' });
    const reduced = usePrefersReducedMotion();
    const rootRef = useRef(null);

    useEffect(() => {
        supabase.auth.getSession().then(({ data }) => setSession(data.session));
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
        return () => subscription?.unsubscribe();
    }, []);

    useEffect(() => {
        const onScroll = () => setShowTop(window.scrollY > 1200);
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    // Apparition douce des blocs au défilement
    useEffect(() => {
        const els = rootRef.current.querySelectorAll('.reveal');
        if (reduced || !('IntersectionObserver' in window)) {
            els.forEach((el) => el.classList.add('is-in'));
            return undefined;
        }
        const io = new IntersectionObserver((entries) => {
            entries.forEach((en) => {
                if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
            });
        }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
        els.forEach((el) => io.observe(el));
        return () => io.disconnect();
    }, [reduced]);

    const onOrder = useCallback((init) => setOrder(init || { packId: 'physical', colorIndex }), [colorIndex]);
    const onAsk = useCallback((sujet = '') => setAsk({ open: true, sujet }), []);
    const closeOrder = useCallback(() => setOrder(null), []);
    const closeAsk = useCallback(() => setAsk((a) => ({ ...a, open: false })), []);

    return (
        <div className={`lp ${forceMotion ? 'lp--force-motion' : ''}`} ref={rootRef}>
            <Nav session={session} onOrder={onOrder} />
            <main>
                <Hero reduced={reduced} index={colorIndex} setIndex={setColorIndex} onOrder={onOrder} />
                <GestureScene colorIndex={colorIndex} reduced={reduced} />
                <Benefits colorIndex={colorIndex} />
                <Stats reduced={reduced} />
                <Problem />
                <Demo />
                <Gallery onOrder={onOrder} />
                <Pricing onOrder={onOrder} heroColor={colorIndex} />
                <Testimonials />
                <WebsiteOffer onAsk={onAsk} />
                <Faq onAsk={onAsk} />
                <FinalCta onOrder={onOrder} onAsk={onAsk} />
            </main>
            <Footer session={session} />

            <button
                className={`lp-fab lp-fab--ask ${ask.open ? 'is-open' : ''}`}
                onClick={() => (ask.open ? closeAsk() : onAsk())}
                aria-label={ask.open ? 'Fermer le formulaire de question' : 'Poser une question'}
                aria-expanded={ask.open}
            >
                <Icon name={ask.open ? 'x' : 'chat'} size={22} />
                <span className="lp-fab__label">Une question ?</span>
            </button>
            {ask.open && <QuestionPanel sujet={ask.sujet} onClose={closeAsk} />}

            <button
                className={`lp-fab lp-fab--top ${showTop ? 'is-visible' : ''}`}
                onClick={() => window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })}
                aria-label="Revenir en haut de la page"
                tabIndex={showTop ? 0 : -1}
            >
                <Icon name="arrowUp" size={18} strokeWidth={2.2} />
            </button>

            {order && <OrderModal key={`${order.packId}-${order.colorIndex}`} initial={order} onClose={closeOrder} />}
        </div>
    );
}
