// Carte NFC en vraie 3D (Three.js) pour le haut de page.
// La carte tourne sur elle-même devant le téléphone (lui aussi en 3D, dans la même scène). Quand la couleur change,
// la face cachée prend la nouvelle couleur : on ne voit jamais l'image « sauter ».
import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import { CARD_COLORS } from './landingData.js';

const W = 3.37;
const H = 2.125;
const R = 0.13;
// Épaisseur proche d'une vraie carte (à peine exagérée), avec une tranche arrondie
const T = 0.028;
const B = 0.016;

function cardShape(w = W, h = H, r = R) {
    const s = new THREE.Shape();
    const x = -w / 2;
    const y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return s;
}

// ShapeGeometry donne des UV égaux aux positions : on les ramène entre 0 et 1.
function faceGeometry(shape, w, h) {
    const g = new THREE.ShapeGeometry(shape, 12);
    const pos = g.attributes.position;
    const uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i += 1) {
        uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) + h / 2) / h);
    }
    uv.needsUpdate = true;
    return g;
}

// Charge les textures recto/verso à la demande et les garde en mémoire.
function useTextureCache() {
    const gl = useThree((s) => s.gl);
    const cache = useRef(new Map());
    const loader = useMemo(() => new THREE.TextureLoader(), []);

    const prepare = (t, back) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
        if (back) { t.center.set(0.5, 0.5); t.repeat.set(-1, 1); }
        return t;
    };

    const get = (index) => {
        const c = CARD_COLORS[index];
        let entry = cache.current.get(c.id);
        if (!entry) {
            entry = { recto: null, verso: null, profil: null };
            cache.current.set(c.id, entry);
            loader.load(c.recto, (t) => { entry.recto = prepare(t, false); });
            loader.load(c.verso, (t) => { entry.verso = prepare(t, true); });
            loader.load(c.profile, (t) => { entry.profil = prepare(t, false); });
        }
        return entry;
    };

    useEffect(() => () => {
        cache.current.forEach((e) => { e.recto?.dispose(); e.verso?.dispose(); e.profil?.dispose(); });
    }, []);

    return get;
}

// Comme l'ancienne page : un tour complet en 6 s, vitesse constante.
// À chaque fois que la carte passe de profil (toutes les 3 s), elle change de couleur
// en même temps que le profil du téléphone.
const TOUR = 6;

function Card({ colorIndex, getTextures, pointerRef, calm, onReady, onEdge }) {
    const group = useRef();
    const front = useRef();
    const back = useRef();
    const shown = useRef(-1);
    const angle = useRef(0);
    const ready = useRef(false);

    // Le corps est la forme réduite du biseau : avec le biseau, il retrouve la taille de la carte.
    const { body, face } = useMemo(() => {
        const inner = cardShape(W - 2 * B, H - 2 * B, R - B);
        const body = new THREE.ExtrudeGeometry(inner, { depth: T, bevelEnabled: true, bevelThickness: B, bevelSize: B, bevelSegments: 6, curveSegments: 16 });
        body.translate(0, 0, -T / 2);
        return { body, face: faceGeometry(cardShape(W - 2 * B, H - 2 * B, R - B), W - 2 * B, H - 2 * B) };
    }, []);

    // Toutes les couleurs servent toutes les 3 s : on les charge tout de suite
    useEffect(() => { CARD_COLORS.forEach((_, i) => getTextures(i)); }, [getTextures]);

    useFrame((state, delta) => {
        const g = group.current;
        if (!g) return;
        const dt = Math.min(delta, 0.05);

        if (!calm && ready.current) {
            const avant = Math.floor((angle.current + Math.PI / 2) / Math.PI);
            angle.current += (Math.PI * 2 / TOUR) * dt;
            const apres = Math.floor((angle.current + Math.PI / 2) / Math.PI);
            if (apres !== avant) onEdge?.(); // la carte est de profil
        }
        g.rotation.y = angle.current;

        // Légère inclinaison vers la souris
        g.rotation.x += ((pointerRef.current.y * 0.18 - 0.08) - g.rotation.x) * Math.min(1, dt * 4);
        g.position.x = -0.5 + pointerRef.current.x * 0.12;

        // Recto et verso prennent la couleur choisie en même temps
        const tex = getTextures(colorIndex);
        if (shown.current !== colorIndex && tex.recto && tex.verso && tex.profil) {
            front.current.map = tex.recto;
            back.current.map = tex.verso;
            front.current.needsUpdate = true;
            back.current.needsUpdate = true;
            shown.current = colorIndex;
            const edge = g.children[2]?.material;
            if (edge) edge.color.set(CARD_COLORS[colorIndex].hex).multiplyScalar(0.7);
            if (!ready.current) { ready.current = true; onReady?.(); }
        }
    });

    return (
        <group ref={group} position={[-0.5, 0.15, 0]} rotation={[-0.08, 0, -0.1]}>
            <mesh geometry={face} position={[0, 0, T / 2 + B + 0.002]}>
                <meshPhysicalMaterial ref={front} color="#ffffff" roughness={0.32} clearcoat={0.6} clearcoatRoughness={0.25} />
            </mesh>
            <mesh geometry={face} position={[0, 0, -(T / 2 + B + 0.002)]} rotation={[0, Math.PI, 0]}>
                <meshPhysicalMaterial ref={back} color="#ffffff" roughness={0.32} clearcoat={0.6} clearcoatRoughness={0.25} />
            </mesh>
            <mesh geometry={body}>
                <meshPhysicalMaterial color="#222222" roughness={0.35} metalness={0.15} clearcoat={0.8} clearcoatRoughness={0.2} />
            </mesh>
        </group>
    );
}

/* ───── Téléphone en 3D : de la géométrie simple, aucun fichier en plus à télécharger ───── */
const PW = 1.8;
const PH = 3.7;
const PR = 0.28;
const PD = 0.12;
const PB = 0.04;
const BORD = 0.07; // bordure noire autour de l'écran
const FONDU = 0.45; // durée du fondu entre deux profils (s)

// Affiche l'image comme « object-fit: cover » calé en haut, comme l'ancien téléphone.
function cadrer(t, ratioEcran) {
    const img = t.image;
    if (!img?.width) return;
    const f = (img.width / img.height) / ratioEcran;
    if (f <= 1) { t.repeat.set(1, f); t.offset.set(0, 1 - f); } else { t.repeat.set(1 / f, 1); t.offset.set((1 - 1 / f) / 2, 0); }
    t.center.set(0, 0);
}

function Phone({ colorIndex, getTextures, pointerRef }) {
    const group = useRef();
    const dessous = useRef();
    const dessus = useRef();
    const shown = useRef(-1);
    const fondu = useRef(1);

    const ecranW = PW - 2 * BORD;
    const ecranH = PH - 2 * BORD;
    const geo = useMemo(() => {
        const inner = cardShape(PW - 2 * PB, PH - 2 * PB, PR - PB);
        const corps = new THREE.ExtrudeGeometry(inner, { depth: PD, bevelEnabled: true, bevelThickness: PB, bevelSize: PB, bevelSegments: 5, curveSegments: 18 });
        corps.translate(0, 0, -PD / 2);
        const avant = new THREE.ShapeGeometry(cardShape(PW - 0.02, PH - 0.02, PR - 0.01), 18);
        const ecran = faceGeometry(cardShape(ecranW, ecranH, PR - BORD), ecranW, ecranH);
        const encoche = new THREE.ShapeGeometry(cardShape(0.5, 0.13, 0.065), 8);
        return { corps, avant, ecran, encoche };
    }, [ecranW, ecranH]);

    useFrame((state, delta) => {
        const g = group.current;
        if (!g) return;
        const dt = Math.min(delta, 0.05);
        // Suit un peu la souris, dans l'autre sens que la carte (effet de profondeur)
        g.rotation.y += ((-0.28 - pointerRef.current.x * 0.12) - g.rotation.y) * Math.min(1, dt * 3);
        g.rotation.x += ((0.04 + pointerRef.current.y * 0.08) - g.rotation.x) * Math.min(1, dt * 3);

        // Nouveau profil : l'ancien reste dessous, le nouveau apparaît par-dessus en fondu
        const tex = getTextures(colorIndex);
        if (shown.current !== colorIndex && tex.profil) {
            cadrer(tex.profil, ecranW / ecranH);
            dessous.current.map = dessus.current.map ?? tex.profil;
            dessus.current.map = tex.profil;
            dessous.current.needsUpdate = true;
            dessus.current.needsUpdate = true;
            fondu.current = shown.current === -1 ? 1 : 0;
            shown.current = colorIndex;
        }
        if (fondu.current < 1) fondu.current = Math.min(1, fondu.current + dt / FONDU);
        dessus.current.opacity = fondu.current;
    });

    const zAvant = PD / 2 + PB;
    return (
        <group ref={group} position={[1.6, -0.2, -0.7]} rotation={[0.04, -0.28, -0.1]}>
            <mesh geometry={geo.corps}>
                <meshPhysicalMaterial color="#1B1940" roughness={0.3} metalness={0.55} clearcoat={1} clearcoatRoughness={0.15} />
            </mesh>
            <mesh geometry={geo.avant} position={[0, 0, zAvant + 0.001]}>
                <meshStandardMaterial color="#05040F" roughness={0.2} />
            </mesh>
            <mesh geometry={geo.ecran} position={[0, 0, zAvant + 0.003]}>
                <meshBasicMaterial ref={dessous} color="#ffffff" toneMapped={false} />
            </mesh>
            <mesh geometry={geo.ecran} position={[0, 0, zAvant + 0.005]}>
                <meshBasicMaterial ref={dessus} color="#ffffff" toneMapped={false} transparent />
            </mesh>
            <mesh geometry={geo.encoche} position={[0, PH / 2 - BORD - 0.16, zAvant + 0.007]}>
                <meshBasicMaterial color="#05040F" />
            </mesh>
            {/* Reflet de la vitre */}
            <mesh geometry={geo.avant} position={[0, 0, zAvant + 0.009]}>
                <meshPhysicalMaterial color="#ffffff" transparent opacity={0.1} roughness={0.05} metalness={0} clearcoat={1} depthWrite={false} />
            </mesh>
            {/* Boutons sur la tranche */}
            <mesh position={[PW / 2 + 0.005, 0.75, 0]}>
                <boxGeometry args={[0.04, 0.42, 0.07]} />
                <meshStandardMaterial color="#2A2752" metalness={0.6} roughness={0.3} />
            </mesh>
            <mesh position={[-PW / 2 - 0.005, 0.95, 0]}>
                <boxGeometry args={[0.04, 0.26, 0.07]} />
                <meshStandardMaterial color="#2A2752" metalness={0.6} roughness={0.3} />
            </mesh>
        </group>
    );
}

function Scene({ colorIndex, pointerRef, calm, onReady, onEdge }) {
    const getTextures = useTextureCache();
    return (
        <>
            <Phone colorIndex={colorIndex} getTextures={getTextures} pointerRef={pointerRef} />
            <Card colorIndex={colorIndex} getTextures={getTextures} pointerRef={pointerRef} calm={calm} onReady={onReady} onEdge={onEdge} />
        </>
    );
}

export default function HeroScene3D({ colorIndex, calm, onReady, onEdge }) {
    const pointer = useRef({ x: 0, y: 0 });

    useEffect(() => {
        const onMove = (e) => {
            pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
            pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
        };
        window.addEventListener('pointermove', onMove, { passive: true });
        return () => window.removeEventListener('pointermove', onMove);
    }, []);

    return (
        <Canvas
            className="lp-scene3d"
            dpr={[1, 2]}
            camera={{ position: [0, 0, 8.4], fov: 35 }}
            gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
            flat={false}
            aria-hidden="true"
        >
            <Environment resolution={128}>
                <Lightformer form="rect" intensity={2.2} position={[0, 3, 4]} scale={[8, 2, 1]} />
                <Lightformer form="rect" intensity={1.2} color="#8C93FF" position={[-5, 0, 2]} rotation-y={Math.PI / 2} scale={[6, 4, 1]} />
                <Lightformer form="circle" intensity={1.5} position={[4, -2, 3]} scale={2} />
            </Environment>
            <ambientLight intensity={0.6} />
            <directionalLight position={[3, 4, 5]} intensity={1.4} />
            <Scene colorIndex={colorIndex} pointerRef={pointer} calm={calm} onReady={onReady} onEdge={onEdge} />
            <ContactShadows position={[0.4, -2.15, 0]} opacity={0.4} scale={9} blur={2.8} far={3.5} color="#000000" />
        </Canvas>
    );
}
