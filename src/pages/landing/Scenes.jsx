// Scènes animées de la landing : le geste (au défilement), les bénéfices, les chiffres.
import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { BENEFITS, CARD_COLORS, STATS } from './landingData.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => 1 - Math.pow(1 - t, 3);

/* Heure et date réelles du visiteur, mises à jour à chaque nouvelle minute. */
function useHorloge() {
    const [maintenant, setMaintenant] = useState(() => new Date());
    useEffect(() => {
        let id = 0;
        const planifier = () => {
            const d = new Date();
            id = setTimeout(() => { setMaintenant(new Date()); planifier(); }, 60000 - (d.getSeconds() * 1000 + d.getMilliseconds()) + 50);
        };
        planifier();
        return () => clearTimeout(id);
    }, []);
    return {
        heure: maintenant.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        date: maintenant.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }),
    };
}

/* ───────────── Le geste : la carte touche le téléphone, le profil s'ouvre ───────────── */
const GESTE = [
    { titre: 'Approchez la carte', texte: 'Pas d’application, pas de dictée de numéro. La carte effleure le téléphone de votre interlocuteur.' },
    { titre: 'Votre profil s’ouvre', texte: 'Photo, bannière, réseaux, boutique : tout s’affiche en une seconde. Téléphone ancien ? Le QR code au dos fait la même chose.' },
    { titre: 'Le contact est enregistré', texte: 'Un bouton ajoute vos coordonnées dans son répertoire, avec votre photo. Il ne vous perdra plus.' },
];

export function GestureScene({ colorIndex, reduced }) {
    const section = useRef(null);
    const card = useRef(null);
    const [pScroll, setP] = useState(0);
    const p = reduced ? 1 : pScroll;
    const color = CARD_COLORS[colorIndex];
    const horloge = useHorloge();

    useEffect(() => {
        if (reduced) return undefined;
        let raf = 0;
        const update = () => {
            raf = 0;
            const el = section.current;
            if (!el) return;
            const r = el.getBoundingClientRect();
            const total = r.height - window.innerHeight;
            const v = clamp(-r.top / (total || 1));
            setP(v);
            // La carte suit le défilement image par image (sans passer par React)
            const a = ease(clamp(v / 0.3));
            const back = ease(clamp((v - 0.62) / 0.3));
            const x = lerp(-62, -16, a) - back * 34;
            const y = lerp(-30, 4, a) + back * 26;
            const ry = lerp(-50, -8, a) - back * 14;
            const rz = lerp(-24, -14, a);
            if (card.current) card.current.style.transform = `translate(${x}%, ${y}%) rotateY(${ry}deg) rotateZ(${rz}deg)`;
        };
        const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
        update();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);
        return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); };
    }, [reduced]);

    const step = p < 0.3 ? 0 : p < 0.64 ? 1 : 2;

    return (
        <section className={`lp-gesture lp-dark ${reduced ? 'is-static' : ''}`} ref={section} id="fonctionnement" aria-label="Comment ça marche">
            <div className="lp-gesture__sticky">
                <div className="lp-container lp-gesture__grid">
                    <div className="lp-gesture__copy">
                        <p className="lp-eyebrow lp-eyebrow--light">Comment ça marche</p>
                        <h2 className="lp-h2">Un geste. <em>Un contact gagné.</em></h2>
                        <ol className="lp-gesture__steps">
                            {GESTE.map((g, i) => (
                                <li key={g.titre} className={i === step ? 'is-active' : i < step ? 'is-done' : ''}>
                                    <span className="lp-gesture__num">{i + 1}</span>
                                    <div><h3>{g.titre}</h3><p>{g.texte}</p></div>
                                </li>
                            ))}
                        </ol>
                        <div className="lp-gesture__bar" aria-hidden="true"><span style={{ transform: `scaleX(${p})` }} /></div>
                    </div>

                    <div className="lp-gesture__stage" aria-hidden="true">
                        <div className={`lp-gesture__waves ${step >= 1 ? 'is-on' : ''}`}><span /><span /><span /></div>
                        <div className="lp-gphone">
                            <div className="lp-gphone__screen">
                                <div className={`lp-gphone__lock ${step === 0 ? 'is-on' : ''}`}>
                                    <span className="lp-gphone__time">{horloge.heure}</span>
                                    <span className="lp-gphone__date">{horloge.date}</span>
                                    <span className="lp-gphone__hint"><Icon name="nfc" size={18} />Approchez une carte NFC</span>
                                </div>
                                <img className={`lp-gphone__profile ${step >= 1 ? 'is-on' : ''}`} src={color.profile} alt="" />
                                <div className={`lp-gphone__toast ${step === 2 ? 'is-on' : ''}`}>
                                    <span><Icon name="userPlus" size={18} /></span>
                                    <div><strong>Contact enregistré</strong><small>Ajouté au répertoire, avec la photo</small></div>
                                </div>
                            </div>
                        </div>
                        <div className="lp-gcard" ref={card}>
                            <img src={color.recto} alt="" />
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

/* ───────────── Les trois bénéfices ───────────── */
function VisuelContact({ color }) {
    return (
        <div className="lp-bv lp-bv--contact">
            <div className="lp-bv__phone"><img src={color.profile} alt="" loading="lazy" /></div>
            <div className="lp-bv__chip lp-bv__chip--a"><Icon name="userPlus" size={16} /> Enregistrer le contact</div>
            <div className="lp-bv__chip lp-bv__chip--b"><Icon name="check" size={16} strokeWidth={2.4} /> Enregistré</div>
        </div>
    );
}

function VisuelBoutique() {
    return (
        <div className="lp-bv lp-bv--shop">
            {[0, 1, 2].map((i) => (
                <div className="lp-bv__item" key={i} style={{ '--d': `${i * 120}ms` }}>
                    <span className="lp-bv__thumb" />
                    <span className="lp-bv__lines"><i /><i /></span>
                    <span className="lp-bv__buy"><Icon name="bag" size={15} /></span>
                </div>
            ))}
        </div>
    );
}

function VisuelStats() {
    const jours = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
    const hauteurs = [38, 52, 44, 70, 62, 88, 56];
    return (
        <div className="lp-bv lp-bv--stats">
            <p className="lp-bv__title"><Icon name="chart" size={16} /> Vues du profil, cette semaine</p>
            <div className="lp-bv__bars">
                {hauteurs.map((h, i) => (
                    <span key={i} style={{ '--h': `${h}%`, '--d': `${i * 70}ms` }}><b />{jours[i]}</span>
                ))}
            </div>
            <p className="lp-bv__update"><Icon name="refresh" size={15} /> Profil mis à jour · visible tout de suite</p>
        </div>
    );
}

export function Benefits({ colorIndex }) {
    const color = CARD_COLORS[colorIndex];
    return (
        <section className="lp-section" id="avantages">
            <div className="lp-container">
                <div className="lp-head reveal">
                    <p className="lp-eyebrow">Ce que vous y gagnez</p>
                    <h2 className="lp-h2">Une carte qui travaille <em>pour vous.</em></h2>
                </div>
                <div className="lp-benefits">
                    {BENEFITS.map((b) => (
                        <article key={b.id} className="lp-benefit reveal">
                            <div className="lp-benefit__copy">
                                <span className="lp-benefit__kicker">{b.kicker}</span>
                                <h3>{b.title}</h3>
                                <p>{b.text}</p>
                                <ul>
                                    {b.features.map((x) => <li key={x}><Icon name="check" size={15} strokeWidth={2.3} />{x}</li>)}
                                </ul>
                            </div>
                            <div className="lp-benefit__art">
                                {b.visual === 'contact' && <VisuelContact color={color} />}
                                {b.visual === 'boutique' && <VisuelBoutique />}
                                {b.visual === 'stats' && <VisuelStats />}
                            </div>
                        </article>
                    ))}
                </div>
            </div>
        </section>
    );
}

/* ───────────── Chiffres qui défilent ───────────── */
function Compteur({ value, suffix, reduced }) {
    const ref = useRef(null);
    const [n, setN] = useState(0);
    const statique = reduced || typeof IntersectionObserver === 'undefined';
    useEffect(() => {
        if (statique) return undefined;
        let raf = 0;
        const io = new IntersectionObserver(([en]) => {
            if (!en.isIntersecting) return;
            io.disconnect();
            const t0 = performance.now();
            const tick = (t) => {
                const k = ease(clamp((t - t0) / 1400));
                setN(Math.round(value * k));
                if (k < 1) raf = requestAnimationFrame(tick);
            };
            raf = requestAnimationFrame(tick);
        }, { threshold: 0.6 });
        if (ref.current) io.observe(ref.current);
        return () => { io.disconnect(); cancelAnimationFrame(raf); };
    }, [value, statique]);
    return <strong ref={ref}>{(statique ? value : n).toLocaleString('fr-FR')}{suffix}</strong>;
}

export function Stats({ reduced }) {
    return (
        <section className="lp-stats" aria-label="NFCrafter en chiffres">
            <div className="lp-container lp-stats__row">
                {STATS.map((s) => (
                    <div key={s.label} className="lp-stat reveal">
                        <Compteur value={s.value} suffix={s.suffix} reduced={reduced} />
                        <span>{s.label}</span>
                    </div>
                ))}
            </div>
        </section>
    );
}
