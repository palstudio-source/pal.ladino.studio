// luce.js – la pagina dell'occhiale SG-01 (Takwa Guezguez, Federico Palladino, Anna Porcellini)
//
// La pagina ha tre "palcoscenici" 3D che usano LO STESSO occhiale e GLI STESSI materiali:
//   1. il racconto: un palco fermo sullo schermo mentre si scorre
//      → video d'apertura, viste generali, esploso, aste che si chiudono e si aprono mentre ruota
//   2. il configuratore: colori di ogni componente, viste, tour, aste, esploso
//   3. la prova virtuale con la fotocamera (js/prova.js)
// Cambiando un colore nel configuratore cambia il materiale condiviso: si vede ovunque.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { creaStudio, caricaModello } from './collezione.js';
import { creaProva } from './prova.js';
import { creaSimulatore, datiLente, categoria } from './lenti.js';

const INFO = { nome: 'SG-01', file: 'assets/models/sg-01.gltf' };

// chi preferisce meno movimento: il video parte fermo
const MENO_MOVIMENTO = window.matchMedia('(prefers-reduced-motion: reduce)').matches;


// =====================================================================
// 1. I COMPONENTI E I LORO COLORI
// =====================================================================

// i 5 gruppi del file Occhiali3D_Visual.gltf
const PARTI = ['struttura', 'lenti', 'aste', 'gomma', 'ferramenta'];

// le finiture di ogni componente
// tipo: 'acetato' (plastica lucida), 'opaco', 'gomma', 'metallo', 'lente'
// opacita: 1 = pieno, meno di 1 = trasparente · specchio: lente a specchio
const MONTATURA = [
    { nome: 'Crystal',      tipo: 'acetato', colore: '#d3d8dc', opacita: 0.5 },
    { nome: 'Smoke',           tipo: 'acetato', colore: '#5c5f63', opacita: 0.55 },
    { nome: 'Pink crystal', tipo: 'acetato', colore: '#e7a3ad', opacita: 0.6 },
    { nome: 'Black',           tipo: 'acetato', colore: '#151515' },
    { nome: 'Havana',          tipo: 'acetato', colore: '#6b3d1f', opacita: 0.92 },
    { nome: 'Midnight blue',      tipo: 'acetato', colore: '#23314f' },
    { nome: 'Red',          tipo: 'acetato', colore: '#a3161a' },
    { nome: 'Forest green',    tipo: 'acetato', colore: '#2f4a36' },
    { nome: 'Matte white',   tipo: 'opaco',   colore: '#f0f0ec' }
];

const FINITURE = {
    struttura: MONTATURA,
    aste: MONTATURA,
    // per il simulatore: tinta = il colore che il filtro dà al mondo, trasmissione = quanta luce passa (0-1),
    // contrasto = aumenta il contrasto, uso = quando sono adatte
    lenti: [
        { nome: 'Transparent',     tipo: 'lente', colore: '#ffffff', opacita: 0.18, tinta: '#ffffff', trasmissione: 0.92,
          uso: 'No filter: for every day, indoors and in the evening. They protect your eyes without changing the colours.' },
        { nome: 'Smoke',            tipo: 'lente', colore: '#2f2f2f', opacita: 0.8, tinta: '#8a8a8a', trasmissione: 0.13,
          uso: 'They darken evenly without changing the colours. For full sun, in the city and at the seaside.' },
        { nome: 'G15 green',       tipo: 'lente', colore: '#2f4a30', opacita: 0.82, tinta: '#7b8f6c', trasmissione: 0.15, contrasto: true,
          uso: 'The classic filter: natural colours with a slight green tone and a little more contrast. For strong sun.' },
        { nome: 'Amber',           tipo: 'lente', colore: '#c98a2b', opacita: 0.62, tinta: '#d6a35a', trasmissione: 0.32, contrasto: true,
          uso: 'They cut blue light and raise the contrast: shapes and details read better. For the mountains and hazy days.' },
        { nome: 'Light blue',         tipo: 'lente', colore: '#6f9fd8', opacita: 0.55, tinta: '#9ebde6', trasmissione: 0.5,
          uso: 'A light, cool filter, more aesthetic than technical. They freshen warm colours, not suited to full sun.' },
        { nome: 'Pink',            tipo: 'lente', colore: '#d98a96', opacita: 0.55, tinta: '#e3a8b0', trasmissione: 0.4,
          uso: 'They warm and brighten the scene, the sky becomes softer. For cloudy days and low light.' },
        { nome: 'Blue mirror',  tipo: 'lente', colore: '#1f4f8f', opacita: 0.82, specchio: true, tinta: '#7f8ea6', trasmissione: 0.11,
          uso: 'Mirrored outside, a dark grey-blue filter inside. For glare off the sea and snow.' },
        { nome: 'Gold mirror',  tipo: 'lente', colore: '#c9962a', opacita: 0.82, specchio: true, tinta: '#a48d63', trasmissione: 0.1, contrasto: true,
          uso: 'Mirrored outside, a brown base inside: very dark and contrasty. For the strongest sun, high in the mountains.' }
    ],
    gomma: [
        { nome: 'Orange',    tipo: 'gomma', colore: '#ff7a00' },
        { nome: 'Black',       tipo: 'gomma', colore: '#1a1a1a' },
        { nome: 'White',     tipo: 'gomma', colore: '#ececec' },
        { nome: 'Red',      tipo: 'gomma', colore: '#c8102e' },
        { nome: 'Blue',        tipo: 'gomma', colore: '#1e5bbf' },
        { nome: 'Lime green', tipo: 'gomma', colore: '#9be22d' }
    ],
    ferramenta: [
        { nome: 'Silver',         tipo: 'metallo', colore: '#d4d4d6' },
        { nome: 'Gold',             tipo: 'metallo', colore: '#c9a24a' },
        { nome: 'Rose gold',        tipo: 'metallo', colore: '#d4a08a' },
        { nome: 'Gunmetal', tipo: 'metallo', colore: '#4a4a4f' },
        { nome: 'Black',            tipo: 'metallo', colore: '#1c1c1e' }
    ]
};

// gli accostamenti: il nome della finitura da scegliere per ogni componente
const ACCOSTAMENTI = [
    { nome: 'Original',   colore: '#f4f6f7', scelte: { struttura: 'Crystal', aste: 'Crystal', lenti: 'Transparent', gomma: 'Orange', ferramenta: 'Silver' } },
    { nome: 'Total black', colore: '#151515', scelte: { struttura: 'Black', aste: 'Black', lenti: 'Smoke', gomma: 'Black', ferramenta: 'Gunmetal' } },
    { nome: 'Havana',       colore: '#6b3d1f', scelte: { struttura: 'Havana', aste: 'Havana', lenti: 'Amber', gomma: 'Black', ferramenta: 'Gold' } },
    { nome: 'Riviera',     colore: '#e7a3ad', scelte: { struttura: 'Pink crystal', aste: 'Pink crystal', lenti: 'Pink', gomma: 'White', ferramenta: 'Rose gold' } },
    { nome: 'Sport',       colore: '#1e5bbf', scelte: { struttura: 'Matte white', aste: 'Midnight blue', lenti: 'Blue mirror', gomma: 'Blue', ferramenta: 'Silver' } }
];

// UN materiale per componente, condiviso da tutte le copie dell'occhiale (racconto, configuratore, fotocamera)
const MATERIALI = {};
PARTI.forEach(function(parte) {
    MATERIALI[parte] = new THREE.MeshPhysicalMaterial();
});

// il nome della finitura scelta per ogni componente (per le etichette dell'esploso)
const SCELTA = {};

// trasforma un materiale secondo la finitura (lo modifico, non lo sostituisco: così cambia ovunque)
function applicaFinitura(m, f) {
    m.color.set(f.colore);
    m.metalness = 0;
    m.roughness = 0.3;
    m.clearcoat = 0;
    m.clearcoatRoughness = 0.1;
    m.specularIntensity = 0.4;
    m.iridescence = 0;

    if (f.tipo === 'acetato') {
        m.roughness = 0.22;       // plastica lucida
        m.clearcoat = 0.5;        // con un velo di lucido sopra
        m.clearcoatRoughness = 0.2;
    } else if (f.tipo === 'opaco') {
        m.roughness = 0.7;
        m.specularIntensity = 0.3;
    } else if (f.tipo === 'gomma') {
        m.roughness = 0.55;       // satinata, niente riflessi netti
        m.specularIntensity = 0.3;
    } else if (f.tipo === 'metallo') {
        m.metalness = 1;
        m.roughness = 0.25;
    } else if (f.tipo === 'lente') {
        m.roughness = 0.05;       // vetro liscissimo
        m.clearcoat = 1;
        m.clearcoatRoughness = 0.03;
        if (f.specchio) {
            // il trattamento a specchio riflette e cambia colore con l'angolo
            m.metalness = 0.6;
            m.roughness = 0.06;
            m.iridescence = 0.7;
            m.iridescenceIOR = 1.8;
        }
    }

    const opacita = f.opacita === undefined ? 1 : f.opacita;
    m.transparent = opacita < 1;
    m.opacity = opacita;
    m.depthWrite = !m.transparent;   // le parti trasparenti non "tagliano" quelle dietro
    m.needsUpdate = true;
}


// =====================================================================
// 2. L'OCCHIALE CHE SI MUOVE: aste sulle cerniere ed esploso
// =====================================================================

// le cerniere: i punti (in metri, coordinate del file) attorno a cui girano le aste
const CERNIERA_SX = new THREE.Vector3(-0.06715, 0.034, 0.01168);
const CERNIERA_DX = new THREE.Vector3(0.07151, 0.034, 0.01168);

let base = null;   // l'occhiale caricato (vedi caricaModello in collezione.js), da cui faccio le copie

// divide i pezzi di un gruppo in sinistra / centro / destra guardando dove stanno sull'asse X
function dividiPerLato(radice, nomeGruppo) {
    const lati = { sinistra: [], centro: [], destra: [] };
    radice.getObjectByName(nomeGruppo).traverse(function(nodo) {
        if (!nodo.isMesh) return;
        nodo.geometry.computeBoundingBox();
        const x = nodo.geometry.boundingBox.getCenter(new THREE.Vector3()).x;
        if (x < -0.02) lati.sinistra.push(nodo);
        else if (x > 0.02) lati.destra.push(nodo);
        else lati.centro.push(nodo);
    });
    return lati;
}

// una copia dell'occhiale con le aste agganciate alle cerniere e i pezzi pronti per l'esploso
function creaOcchialeAnimato() {
    const gruppo = base.modello.clone();          // clone() condivide i materiali
    const file = gruppo.getObjectByName('struttura').parent;   // il livello con le coordinate del file

    const pernoSx = new THREE.Object3D();
    pernoSx.position.copy(CERNIERA_SX);
    const pernoDx = new THREE.Object3D();
    pernoDx.position.copy(CERNIERA_DX);
    file.add(pernoSx, pernoDx);
    gruppo.updateMatrixWorld(true);

    const struttura = dividiPerLato(file, 'struttura');
    const lenti = dividiPerLato(file, 'lenti');
    const aste = dividiPerLato(file, 'aste');
    const gomma = dividiPerLato(file, 'gomma');
    const ferramenta = dividiPerLato(file, 'ferramenta');

    // aste e terminali di ogni lato girano con la loro cerniera
    aste.sinistra.concat(gomma.sinistra).forEach(function(m) { pernoSx.attach(m); });
    aste.destra.concat(gomma.destra).forEach(function(m) { pernoDx.attach(m); });

    // per ogni pezzo: di quanto si sposta quando è esploso (metri, coordinate del file)
    const pezzi = [];
    function sposta(lista, x, y, z) {
        lista.forEach(function(m) {
            pezzi.push({ mesh: m, base: m.position.clone(), offset: new THREE.Vector3(x, y, z) });
        });
    }
    sposta(lenti.sinistra, -0.012, 0, 0.055);         // lenti in avanti
    sposta(lenti.destra, 0.012, 0, 0.055);
    sposta(aste.sinistra, -0.045, 0, -0.02);          // aste verso l'esterno
    sposta(aste.destra, 0.045, 0, -0.02);
    sposta(gomma.sinistra, -0.045, 0, -0.06);         // terminali indietro
    sposta(gomma.destra, 0.045, 0, -0.06);
    sposta(gomma.centro, 0, -0.018, -0.03);           // naselli sotto e dietro il ponte
    sposta(ferramenta.sinistra, -0.02, 0.035, 0);     // viti e cerniere verso l'alto
    sposta(ferramenta.destra, 0.02, 0.035, 0);
    // la montatura resta ferma al centro

    // i punti a cui si attaccano le etichette dell'esploso
    const scatola = new THREE.Box3();
    const tmp = new THREE.Box3();
    function scatolaDi(lista) {
        scatola.makeEmpty();
        lista.forEach(function(m) { scatola.union(tmp.setFromObject(m)); });
        return scatola;
    }
    const astaDx = aste.destra.filter(function(m) {
        m.geometry.computeBoundingBox();
        return m.geometry.boundingBox.min.z < -0.05;   // solo i pezzi lunghi dell'asta
    });
    const ancore = {
        struttura:  function(v) { const b = scatolaDi(struttura.centro.concat(struttura.sinistra, struttura.destra)); return v.set(b.min.x + (b.max.x - b.min.x) * 0.22, b.max.y, b.min.z + (b.max.z - b.min.z) * 0.85); },
        lenti:      function(v) { return scatolaDi(lenti.sinistra).getCenter(v); },
        aste:       function(v) { return scatolaDi(astaDx.length ? astaDx : aste.destra).getCenter(v); },
        gomma:      function(v) { return scatolaDi(gomma.destra).getCenter(v); },
        ferramenta: function(v) { const b = scatolaDi(ferramenta.destra); return v.set((b.min.x + b.max.x) / 2, b.max.y, (b.min.z + b.max.z) / 2); }
    };

    return {
        gruppo: gruppo,
        ancore: ancore,
        // esplosione: 0 = montato, 1 = esploso · chiusura: 0 = aste aperte, 1 = chiuse
        imposta: function(esplosione, chiusura) {
            pezzi.forEach(function(p) {
                p.mesh.position.copy(p.base).addScaledVector(p.offset, esplosione);
            });
            pernoSx.rotation.y = -chiusura * 1.53;
            pernoDx.rotation.y = chiusura * 1.45;
        }
    };
}

// curva morbida: parte e arriva piano (0 → 1)
function morbido(t) {
    t = Math.min(Math.max(t, 0), 1);
    return t * t * (3 - 2 * t);
}

function limita(x, min, max) {
    return Math.min(Math.max(x, min), max);
}


// =====================================================================
// 3. IL RACCONTO: il palco fermo sullo schermo
// =====================================================================

const racconto = document.getElementById('racconto');
const palco = document.getElementById('palco');
const statoPalco = document.getElementById('palco-stato');

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;   // sul bianco un po' meno luce, così l'acetato cristallo si legge
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('palco-3d').appendChild(renderer.domElement);

const scena = creaStudio(renderer);
scena.environmentIntensity = 0.7;   // riflessi un po' più forti: l'acetato cristallo brilla
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);

// una luce calda che gira attorno agli occhiali durante il video
const luceAccento = new THREE.PointLight('#ffb36b', 0, 14);
scena.add(luceAccento);

function ridimensionaPalco() {
    const w = palco.clientWidth;
    const h = palco.clientHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
}
ridimensionaPalco();
window.addEventListener('resize', ridimensionaPalco);

// lo "stato" di una inquadratura: tutto quello che serve per disegnarla
// az = angolo attorno agli occhiali (0 = davanti), el = altezza (0 = orizzontale, 1.5 = dall'alto)
// d = distanza (misurata come se l'obiettivo fosse da 30°), fov = obiettivo (piccolo = teleobiettivo)
// t* = il punto guardato, larg = mezza larghezza che deve entrare nello schermo (telefono in verticale)
function stato(valori) {
    return Object.assign({
        az: 0, el: 0.2, d: 8.5, fov: 30, tx: 0, ty: 0.45, tz: 0, larg: 2.0,
        esplosione: 0, chiusura: 0, rot: 0,
        spost: 0   // sugli schermi larghi sposta l'immagine a destra (frazione della larghezza), per lasciare posto al testo
    }, valori);
}
const CAMPI = Object.keys(stato({}));

function mescola(a, b, t) {
    const r = {};
    CAMPI.forEach(function(k) { r[k] = a[k] + (b[k] - a[k]) * t; });
    return r;
}

// 3a. IL VIDEO D'APERTURA: quattro inquadrature, con un taglio al nero fra l'una e l'altra
// u va da 0 a 1 durante l'inquadratura
const SCENE_VIDEO = [
    {
        nome: 'SG-01', durata: 6,
        stato: function(u) {
            // giro su se stesso, le aste si chiudono e si riaprono; finisce nella posa d'inizio del racconto
            const c = u < 0.2 ? 0 : u < 0.4 ? morbido((u - 0.2) / 0.2) : u < 0.6 ? 1 : u < 0.8 ? 1 - morbido((u - 0.6) / 0.2) : 0;
            return stato({ az: 0.55, el: 0.3, d: 8.5, ty: 0.8, chiusura: c, rot: (u - 1) * Math.PI });
        }
    },
    {
        nome: 'Hinge', durata: 4.5,
        stato: function(u) {
            // primo piano sulla cerniera destra: l'asta si chiude a metà e si riapre
            return stato({ az: 0.85 + 0.7 * u, el: 0.24, d: 2.5 - 0.35 * u, fov: 26, tx: 1.39, ty: 0.68, tz: 0.64, larg: 0,
                           chiusura: 0.7 * Math.pow(Math.sin(Math.PI * u), 2) });
        }
    },
    {
        nome: 'Front', durata: 4.5,
        stato: function(u) {
            // carrellata in avanti, di fronte
            return stato({ az: -0.3 + 0.6 * u, el: 0.06, d: 9.5 - 1.6 * u, fov: 22, ty: 0.7 });
        }
    },
    {
        nome: 'Exploded', durata: 5,
        stato: function(u) {
            const e = u < 0.3 ? morbido(u / 0.3) : u < 0.75 ? 1 : 1 - morbido((u - 0.75) / 0.25);
            return stato({ az: 0.4 + 0.9 * u, el: 0.45 - 0.1 * u, d: 11, larg: 3, ty: 0.6, esplosione: e });
        }
    }
];
const DURATA_VIDEO = SCENE_VIDEO.reduce(function(s, scena) { return s + scena.durata; }, 0);
const TAGLIO = 0.35;   // secondi di dissolvenza al nero a ogni taglio

// lo stato del video al secondo "tempo"; restituisce anche il velo nero e il nome della scena
function statoVideo(tempo) {
    let t = tempo % DURATA_VIDEO;
    for (let i = 0; i < SCENE_VIDEO.length; i++) {
        const s = SCENE_VIDEO[i];
        if (t <= s.durata || i === SCENE_VIDEO.length - 1) {
            const vicinoAlTaglio = Math.min(t, s.durata - t);
            return {
                stato: s.stato(limita(t / s.durata, 0, 1)),
                // all'apertura della pagina niente velo: gli occhiali si vedono subito
                velo: tempo < TAGLIO ? 0 : 1 - morbido(vicinoAlTaglio / TAGLIO),
                nome: String(i + 1).padStart(2, '0') + ' · ' + s.nome
            };
        }
        t -= s.durata;
    }
}

// 3b. LO SCORRIMENTO: le pose chiave (s = frazione del racconto, da 0 a 1)
// fra una posa e l'altra la camera si muove morbida; due pose uguali di fila = sosta
const FRONTALE   = { az: 0, el: 0, d: 8.4, fov: 12 };
const LATERALE   = { az: Math.PI / 2, el: 0, d: 9.5, fov: 12, larg: 2.0 };
const ALTO       = { az: 0, el: 1.5, d: 9.5, fov: 12 };
const PROSPETTICA = { az: 0.65, el: 0.42, d: 8.5 };
const ESPLOSO_A  = { az: 0.8, el: 0.4, d: 11.5, larg: 3, esplosione: 1, spost: 0.08 };
const ESPLOSO_B  = { az: -0.5, el: 0.3, d: 11.5, larg: 3, esplosione: 1, spost: 0.08 };
const ESPLOSO_C  = { az: -0.85, el: 0.55, d: 11.5, larg: 3, esplosione: 1, spost: 0.08 };
const GIRO       = { az: 0.5, el: 0.35, d: 9 };

const POSE = [
    [0.00,  stato({ az: 0.55, el: 0.3, d: 8.5, ty: 0.8 })],    // dove finisce il video
    [0.06,  stato({ az: 0, el: 0.03, d: 8.4 })],
    [0.09,  stato(FRONTALE)],                                    // viste generali (teleobiettivo: quasi un disegno tecnico)
    [0.17,  stato(FRONTALE)],
    [0.215, stato(LATERALE)],
    [0.285, stato(LATERALE)],
    [0.33,  stato(ALTO)],
    [0.39,  stato(ALTO)],
    [0.44,  stato(PROSPETTICA)],
    [0.49,  stato(PROSPETTICA)],
    [0.535, stato(ESPLOSO_A)],                                   // esploso: si apre e la camera ci gira attorno
    [0.60,  stato(ESPLOSO_B)],
    [0.665, stato(ESPLOSO_C)],
    [0.71,  stato({ az: -0.4, el: 0.35, d: 9 })],                // si ricompone
    [0.745, stato(GIRO)],                                        // movimento: si chiude, ruota, si apre
    [0.80,  stato(Object.assign({}, GIRO, { chiusura: 1, rot: Math.PI * 0.4 }))],
    [0.86,  stato(Object.assign({}, GIRO, { chiusura: 1, rot: Math.PI * 1.4 }))],
    [0.93,  stato(Object.assign({}, GIRO, { chiusura: 0, rot: Math.PI * 2 }))],
    [1.00,  stato({ az: 0.5, el: 0.3, d: 8.5, rot: Math.PI * 2 })]
];

function statoRacconto(s) {
    for (let i = 0; i < POSE.length - 1; i++) {
        const a = POSE[i];
        const b = POSE[i + 1];
        if (s <= b[0]) {
            return mescola(a[1], b[1], morbido((s - a[0]) / (b[0] - a[0])));
        }
    }
    return POSE[POSE.length - 1][1];
}

// 3c. mette camera e occhiale nello stato scelto
const TAN_15 = Math.tan(THREE.MathUtils.degToRad(15));
const guardato = new THREE.Vector3();

// zona = durante il video, la parte di schermo libera dalle scritte: { peso, alto, basso } in pixel
// (peso 1 = tutto nel video, 0 = racconto: allora la zona non conta)
function inquadra(cam, st, zona) {
    const w = palco.clientWidth;
    const h = palco.clientHeight;
    cam.fov = st.fov;
    // se lo schermo è stretto (telefono) mi allontano finché la larghezza entra
    let d = Math.max(st.d, st.larg / (TAN_15 * cam.aspect) * 1.15);
    // stessa inquadratura con un obiettivo diverso: più è stretto, più mi allontano
    d *= TAN_15 / Math.tan(THREE.MathUtils.degToRad(st.fov / 2));

    // nel video gli occhiali stanno nella zona sotto le scritte: mi allontano quanto basta perché ci entrino
    let py = 0;
    if (zona && zona.peso > 0) {
        const altezzaZona = Math.max(zona.basso - zona.alto, h * 0.3);
        const zoom = limita(h / altezzaZona * 0.92, 1, 2.4);
        d *= 1 + (zoom - 1) * zona.peso;
        py = ((zona.alto + zona.basso) / 2 - h / 2) * zona.peso;   // e li abbasso al centro della zona
    }
    guardato.set(st.tx, st.ty, st.tz);
    cam.position.set(
        guardato.x + d * Math.sin(st.az) * Math.cos(st.el),
        guardato.y + d * Math.sin(st.el),
        guardato.z + d * Math.cos(st.az) * Math.cos(st.el)
    );
    cam.far = d + 30;
    cam.lookAt(guardato);

    // spostamento dell'immagine: a destra (solo su schermi larghi, dove il testo sta a sinistra) e in basso (video)
    const px = cam.aspect > 1.2 ? st.spost * w : 0;
    if (px > 0.5 || py > 0.5) cam.setViewOffset(w, h, -px, -py, w, h);   // aggiorna anche la proiezione
    else cam.clearViewOffset();
}

// dove finiscono le scritte del video (in pixel dall'alto del palco) e dove cominciano i comandi
const testoHero = palco.querySelector('.didascalia-hero');
const comandiVideo = palco.querySelector('.video-comandi');
const palco3d = document.getElementById('palco-3d');

function zonaVideo(peso) {
    const fineTesto = testoHero.offsetTop + testoHero.offsetHeight;
    // la maschera CSS fa sparire il 3D sotto le scritte
    palco3d.style.setProperty('--fine', Math.round(fineTesto) + 'px');
    palco3d.style.setProperty('--m', peso.toFixed(3));
    return { peso: peso, alto: fineTesto + 24, basso: comandiVideo.offsetTop - 16 };
}

// 3d. le didascalie, i capitoli, il velo e i comandi del video
const didascalie = Array.from(palco.querySelectorAll('.didascalia')).map(function(el) {
    return { el: el, da: Number(el.dataset.da), a: Number(el.dataset.a), lato: el.classList.contains('didascalia-lato') || el.classList.contains('didascalia-hero') };
});
const capitoli = Array.from(palco.querySelectorAll('.capitoli a'));
const velo = document.getElementById('palco-velo');
const DISSOLVENZA = 0.014;   // quanto scorrimento serve a una didascalia per comparire

function visibilita(s, da, a) {
    const entra = da <= 0 ? 1 : limita((s - da) / DISSOLVENZA, 0, 1);
    const esce = limita((a - s) / DISSOLVENZA, 0, 1);
    return morbido(entra) * morbido(esce);
}

function aggiornaDidascalie(s) {
    didascalie.forEach(function(d) {
        const v = visibilita(s, d.da, d.a);
        d.el.style.opacity = v;
        d.el.style.visibility = v > 0.001 ? 'visible' : 'hidden';
        if (d.lato) d.el.style.translate = '0 ' + ((1 - v) * 24).toFixed(1) + 'px';
    });
    capitoli.forEach(function(c) {
        c.classList.toggle('attivo', s >= Number(c.dataset.da) && s < Number(c.dataset.a));
    });
}

// comandi del video
const btnPlay = document.getElementById('video-play');
const avanzamento = document.getElementById('video-avanzamento');
const tempoTesto = document.getElementById('video-tempo');
const scenaTesto = document.getElementById('video-scena');
let videoInPlay = !MENO_MOVIMENTO;
let tempoVideo = MENO_MOVIMENTO ? DURATA_VIDEO - 0.5 : 0;   // fermo: mostro l'ultima inquadratura

function aggiornaPlay() {
    btnPlay.textContent = videoInPlay ? 'Pause' : 'Play';
    btnPlay.setAttribute('aria-label', videoInPlay ? 'Pause' : 'Play');
}
aggiornaPlay();
btnPlay.addEventListener('click', function() {
    videoInPlay = !videoInPlay;
    aggiornaPlay();
});

// 3e. le etichette dell'esploso
const NOMI_PARTI = {
    struttura: 'Frame',
    lenti: 'Lenses',
    aste: 'Temples',
    gomma: 'Nose pads and temple tips',
    ferramenta: 'Screws and hinges'
};
const contenitoreEtichette = document.getElementById('etichette');
const etichette = PARTI.map(function(parte) {
    const el = document.createElement('div');
    el.className = 'etichetta';
    el.innerHTML = '<span class="etichetta-punto"></span><span class="etichetta-linea"></span>' +
                   '<span class="etichetta-testo"><span class="etichetta-nome"></span><small></small></span>';
    el.querySelector('.etichetta-nome').textContent = NOMI_PARTI[parte];
    contenitoreEtichette.appendChild(el);
    return { parte: parte, el: el, piccolo: el.querySelector('small') };
});

function aggiornaNomiEtichette() {
    etichette.forEach(function(e) { e.piccolo.textContent = SCELTA[e.parte] || ''; });
}

const punto = new THREE.Vector3();
function aggiornaEtichette(occhiale, quanto) {
    const w = palco.clientWidth;
    const h = palco.clientHeight;
    etichette.forEach(function(e) {
        if (quanto <= 0.001) {
            e.el.style.opacity = 0;
            return;
        }
        occhiale.ancore[e.parte](punto);
        punto.project(camera);
        const x = (punto.x + 1) / 2 * w;
        const y = (1 - punto.y) / 2 * h;
        // il nome va verso l'esterno, ma mai fuori dallo schermo
        let aSinistra = x < w / 2;
        if (!aSinistra && x > w - 180) aSinistra = true;
        if (aSinistra && x < 180) aSinistra = false;
        e.el.classList.toggle('a-sinistra', aSinistra);
        e.el.style.transform = 'translate(' + x.toFixed(1) + 'px, ' + y.toFixed(1) + 'px)';
        e.el.style.opacity = quanto;
    });
}

// 3f. quanto è stato scorso il racconto (0 = all'inizio, 1 = alla fine)
// il palco si ferma a "sopra" pixel dall'alto (sotto la barra dell'occhiale)
function leggiScorrimento() {
    const r = racconto.getBoundingClientRect();
    const sopra = parseFloat(getComputedStyle(palco).top) || 0;
    const tratto = r.height - palco.clientHeight;
    return tratto > 0 ? limita((sopra - r.top) / tratto, 0, 1) : 0;
}

// disegno solo quando il racconto è sullo schermo
let raccontoVisibile = true;
new IntersectionObserver(function(voci) {
    raccontoVisibile = voci[0].isIntersecting;
}).observe(racconto);

let occhialeRacconto = null;
let sLiscio = leggiScorrimento();
const orologio = new THREE.Clock();

function animaRacconto() {
    const delta = Math.min(orologio.getDelta(), 0.1);
    if (!raccontoVisibile || !occhialeRacconto) return;

    // lo scorrimento "ammorbidito": la camera insegue la rotella, non salta
    const s = leggiScorrimento();
    sLiscio += (s - sLiscio) * (1 - Math.pow(0.0005, delta));
    if (Math.abs(s - sLiscio) < 0.00005) sLiscio = s;

    // il video va avanti solo quando si è in cima
    if (videoInPlay && sLiscio < 0.002) tempoVideo += delta;
    const video = statoVideo(tempoVideo);

    // all'inizio comanda il video, poi lo scorrimento
    const pesoVideo = 1 - morbido(sLiscio / 0.05);
    const st = mescola(statoRacconto(sLiscio), video.stato, pesoVideo);

    occhialeRacconto.imposta(st.esplosione, st.chiusura);
    occhialeRacconto.gruppo.rotation.y = st.rot;
    inquadra(camera, st, zonaVideo(pesoVideo));

    // la luce calda gira attorno durante il video
    luceAccento.intensity = 18 * pesoVideo;
    luceAccento.position.set(Math.cos(tempoVideo * 0.8) * 3.2, 1.6, Math.sin(tempoVideo * 0.8) * 3.2);

    velo.style.opacity = (video.velo * pesoVideo).toFixed(3);
    aggiornaDidascalie(sLiscio);
    aggiornaEtichette(occhialeRacconto, morbido((st.esplosione - 0.6) / 0.4));

    // i comandi del video
    const t = tempoVideo % DURATA_VIDEO;
    avanzamento.style.width = (t / DURATA_VIDEO * 100).toFixed(2) + '%';
    tempoTesto.textContent = '00:' + String(Math.floor(t)).padStart(2, '0');
    scenaTesto.textContent = video.nome;

    renderer.render(scena, camera);
}


// =====================================================================
// 4. IL CONFIGURATORE
// =====================================================================

const visore = document.getElementById('visore-luce');
const etichettaVisore = document.getElementById('etichetta-visore');

const rendererConf = new THREE.WebGLRenderer({ antialias: true, alpha: true });
rendererConf.setPixelRatio(Math.min(window.devicePixelRatio, 2));
rendererConf.setSize(visore.clientWidth, visore.clientHeight);
rendererConf.toneMapping = THREE.ACESFilmicToneMapping;
rendererConf.toneMappingExposure = 1.1;
rendererConf.shadowMap.enabled = true;
rendererConf.shadowMap.type = THREE.PCFSoftShadowMap;
visore.appendChild(rendererConf.domElement);

const scenaConf = creaStudio(rendererConf);
scenaConf.environmentIntensity = 0.7;
const cameraConf = new THREE.PerspectiveCamera(30, visore.clientWidth / visore.clientHeight, 0.05, 100);

const controlli = new OrbitControls(cameraConf, rendererConf.domElement);
controlli.enableDamping = true;
controlli.enablePan = false;
controlli.minDistance = 2.5;
controlli.maxDistance = 16;
controlli.maxPolarAngle = Math.PI / 2 - 0.02;   // non si va sotto il piano
controlli.autoRotate = !MENO_MOVIMENTO;
controlli.autoRotateSpeed = 1.2;

// Due gesti diversi, così la pagina si può sempre scorrere:
// - rotella normale = scorre la pagina (non avvicina/allontana gli occhiali)
// - Ctrl/⌘ + rotella, o pizzico sul trackpad = zoom sugli occhiali
// - trascinare = ruotare; sul telefono lo swipe verticale scorre la pagina
visore.addEventListener('wheel', function(e) {
    if (!e.ctrlKey && !e.metaKey) e.stopPropagation();   // non arriva ai controlli: scorre la pagina
}, { capture: true });
rendererConf.domElement.style.touchAction = 'pan-y';

window.addEventListener('resize', function() {
    cameraConf.aspect = visore.clientWidth / visore.clientHeight;
    cameraConf.updateProjectionMatrix();
    rendererConf.setSize(visore.clientWidth, visore.clientHeight);
});

// 4a. le viste: da dove guarda la camera e verso quale punto
const CENTRO = new THREE.Vector3(0, 0.45, 0);
const CERNIERA = new THREE.Vector3(1.39, 0.68, 0.64);
const VISTE = {
    prospettica: { nome: 'Perspective', pos: new THREE.Vector3(0.55, 0.32, 1).normalize().multiplyScalar(9).add(CENTRO), target: CENTRO },
    frontale:    { nome: 'Front',    pos: new THREE.Vector3(0, 0.08, 1).normalize().multiplyScalar(9).add(CENTRO), target: CENTRO },
    laterale:    { nome: 'Side',    pos: new THREE.Vector3(1, 0.08, 0).normalize().multiplyScalar(9).add(CENTRO), target: CENTRO },
    alto:        { nome: 'Top',  pos: new THREE.Vector3(0, 1, 0.02).normalize().multiplyScalar(9).add(CENTRO), target: CENTRO },
    cerniera:    { nome: 'Hinge',    pos: new THREE.Vector3(3.1, 1.5, 2.6), target: CERNIERA }
};

let occhialeConf = null;
let arrivo = null;   // la vista verso cui la camera sta scivolando
let esplosioneMeta = 0, esplosioneOra = 0;
let chiusuraMeta = 0, chiusuraOra = 0;
let confVisibile = false;
const orologioConf = new THREE.Clock();

new IntersectionObserver(function(voci) {
    confVisibile = voci[0].isIntersecting;
}).observe(visore);

function animaConfiguratore() {
    const delta = Math.min(orologioConf.getDelta(), 0.1);
    if (!confVisibile || !occhialeConf) return;

    // aste ed esploso arrivano piano al valore scelto
    const k = 1 - Math.pow(0.01, delta);
    esplosioneOra += (esplosioneMeta - esplosioneOra) * k;
    chiusuraOra += (chiusuraMeta - chiusuraOra) * k;
    occhialeConf.imposta(esplosioneOra, chiusuraOra);

    if (arrivo) {
        cameraConf.position.lerp(arrivo.pos, 0.08);
        controlli.target.lerp(arrivo.target, 0.08);
        if (cameraConf.position.distanceTo(arrivo.pos) < 0.01) arrivo = null;
    }
    controlli.update();
    rendererConf.render(scenaConf, cameraConf);
}

const bottoniViste = document.querySelectorAll('#viste-luce .vista');
const valoreVista = document.getElementById('valore-vista');
const btnGiro = document.getElementById('btn-giro');

function impostaGiro(acceso) {
    controlli.autoRotate = acceso;
    btnGiro.classList.toggle('selected', acceso);
    btnGiro.textContent = acceso ? 'Stop rotation' : 'Rotate';
}
impostaGiro(controlli.autoRotate);

function vaiAllaVista(nome) {
    bottoniViste.forEach(function(b) { b.classList.toggle('selected', b.dataset.vista === nome); });
    valoreVista.textContent = VISTE[nome].nome;
    etichettaVisore.textContent = VISTE[nome].nome;
    impostaGiro(false);
    arrivo = { pos: VISTE[nome].pos, target: VISTE[nome].target };
}

bottoniViste.forEach(function(b) {
    b.addEventListener('click', function() {
        fermaTour();
        vaiAllaVista(b.dataset.vista);
    });
});
btnGiro.addEventListener('click', function() { impostaGiro(!controlli.autoRotate); });

// se trascino io, si fermano rotazione, spostamento e tour
controlli.addEventListener('start', function() {
    impostaGiro(false);
    arrivo = null;
    fermaTour();
});

// 4b. aste ed esploso
const btnAste = document.getElementById('btn-aste');
const btnEsploso = document.getElementById('btn-esploso');

btnAste.addEventListener('click', function() {
    chiusuraMeta = chiusuraMeta ? 0 : 1;
    btnAste.classList.toggle('selected', chiusuraMeta === 1);
    btnAste.textContent = chiusuraMeta ? 'Open the temples' : 'Fold the temples';
});

btnEsploso.addEventListener('click', function() {
    esplosioneMeta = esplosioneMeta ? 0 : 1;
    btnEsploso.classList.toggle('selected', esplosioneMeta === 1);
    btnEsploso.textContent = esplosioneMeta ? 'Reassemble' : 'Exploded';
});

// 4c. il tour: le viste una dopo l'altra, 3 secondi su ognuna
const PAUSA_TOUR = 3000;
const btnTour = document.getElementById('btn-tour');
const nomiViste = Object.keys(VISTE);
let tourAttivo = false;
let indiceTour = 0;
let timerTour = null;

function avviaTour() {
    tourAttivo = true;
    indiceTour = 0;
    btnTour.classList.add('selected');
    btnTour.querySelector('.icona-tour').textContent = '■';
    btnTour.querySelector('.testo-tour').textContent = 'Stop the tour';
    prossimaVista();
}

function fermaTour() {
    tourAttivo = false;
    clearTimeout(timerTour);
    btnTour.classList.remove('selected');
    btnTour.querySelector('.icona-tour').textContent = '▶';
    btnTour.querySelector('.testo-tour').textContent = 'Start the tour of the views';
}

function prossimaVista() {
    if (!tourAttivo) return;
    vaiAllaVista(nomiViste[indiceTour]);
    indiceTour = (indiceTour + 1) % nomiViste.length;
    aspettaArrivo();
}

function aspettaArrivo() {
    if (!tourAttivo) return;
    timerTour = setTimeout(arrivo === null ? prossimaVista : aspettaArrivo, arrivo === null ? PAUSA_TOUR : 100);
}

btnTour.addEventListener('click', function() {
    if (tourAttivo) fermaTour();
    else avviaTour();
});

// 4d. i campioni di colore di ogni componente
const gruppiColore = {};   // parte → { valore, bottoni: [{ bottone, finitura }] }
const valoreAccostamento = document.getElementById('valore-accostamento');
const bottoniAccostamento = [];

function classeCampione(b, f) {
    if (f.tipo === 'metallo') b.classList.add('campione-metallo');
    else if (f.specchio) b.classList.add('campione-specchio');
    else if (f.opacita !== undefined && f.opacita < 1) b.classList.add('campione-trasparente');
}

// sceglie una finitura per un componente: materiale, cerchio selezionato, nome accanto al titolo
function scegli(parte, finitura, elemento) {
    const g = gruppiColore[parte];
    g.bottoni.forEach(function(x) { x.bottone.classList.remove('selected'); });
    elemento.classList.add('selected');
    g.valore.textContent = finitura.nome;
    SCELTA[parte] = finitura.nome;
    applicaFinitura(MATERIALI[parte], finitura);
    aggiornaNomiEtichette();
    if (parte === 'lenti' && window.__simAggiorna) window.__simAggiorna(finitura);   // le stesse lenti anche nel simulatore
}

function segnaPersonalizzato() {
    bottoniAccostamento.forEach(function(b) { b.classList.remove('selected'); });
    valoreAccostamento.textContent = 'Custom';
}

document.querySelectorAll('#pannello-luce .opzione[data-parte]').forEach(function(opzione) {
    const parte = opzione.dataset.parte;
    const contenitore = opzione.querySelector('.campioni');
    const g = { valore: opzione.querySelector('.opzione-valore'), bottoni: [] };
    gruppiColore[parte] = g;

    FINITURE[parte].forEach(function(f) {
        const b = document.createElement('button');
        b.className = 'campione';
        b.style.backgroundColor = f.colore;
        b.title = f.nome;
        b.setAttribute('aria-label', f.nome);
        classeCampione(b, f);
        b.addEventListener('click', function() {
            scegli(parte, f, b);
            segnaPersonalizzato();
        });
        contenitore.appendChild(b);
        g.bottoni.push({ bottone: b, finitura: f });
    });
});

// 4e. gli accostamenti
function scegliAccostamento(acc, bottone) {
    bottoniAccostamento.forEach(function(b) { b.classList.remove('selected'); });
    bottone.classList.add('selected');
    valoreAccostamento.textContent = acc.nome;
    PARTI.forEach(function(parte) {
        const trovato = gruppiColore[parte].bottoni.find(function(x) { return x.finitura.nome === acc.scelte[parte]; });
        if (trovato) scegli(parte, trovato.finitura, trovato.bottone);
    });
}

const contenitoreAccostamenti = document.getElementById('accostamenti');
ACCOSTAMENTI.forEach(function(acc) {
    const b = document.createElement('button');
    b.className = 'accostamento';
    b.innerHTML = '<span class="pallino"></span>';
    b.querySelector('.pallino').style.backgroundColor = acc.colore;
    b.appendChild(document.createTextNode(acc.nome));
    b.addEventListener('click', function() { scegliAccostamento(acc, b); });
    contenitoreAccostamenti.appendChild(b);
    bottoniAccostamento.push(b);
});


// =====================================================================
// 4f. IL SIMULATORE DELLE LENTI (tutto il disegno è in lenti.js)
// =====================================================================

if (document.getElementById('simulatore')) {
const contenitoreSimulatore = document.getElementById('simulatore');
const statoSimulatore = document.getElementById('simulatore-stato');
const etichettaSimulatore = document.getElementById('simulatore-etichetta');

const simulatore = creaSimulatore({
    canvas: document.getElementById('simulatore-canvas'),
    video: document.getElementById('simulatore-video'),
    contenitore: contenitoreSimulatore
});

function statoSim(testo) {
    statoSimulatore.textContent = testo;
    statoSimulatore.style.display = testo ? 'block' : 'none';
}

// i campioni delle lenti del simulatore: scelgono la lente anche nel configuratore
const campioniSimulatore = document.getElementById('lente-campioni');
const bottoniSimulatore = FINITURE.lenti.map(function(f, i) {
    const b = document.createElement('button');
    b.className = 'campione';
    b.style.backgroundColor = f.colore;
    b.title = f.nome;
    b.setAttribute('aria-label', f.nome);
    classeCampione(b, f);
    b.addEventListener('click', function() {
        gruppiColore.lenti.bottoni[i].bottone.click();
    });
    campioniSimulatore.appendChild(b);
    return b;
});

const categorieFiltro = document.querySelectorAll('#lente-categorie span');

function aggiornaSimulatore(finitura) {
    simulatore.imposta(finitura);
    const dati = datiLente(finitura);
    const percento = Math.round(dati.trasmissione * 100);
    const cat = categoria(dati.trasmissione);

    bottoniSimulatore.forEach(function(b, i) {
        b.classList.toggle('selected', FINITURE.lenti[i] === finitura);
    });
    document.getElementById('lente-nome').textContent = finitura.nome;
    document.getElementById('lente-valore').textContent = finitura.nome;
    document.getElementById('lente-uso').textContent = finitura.uso ||
        'Your colour: a category ' + cat + ' lens, letting through about ' + percento + '% of the light.';
    document.getElementById('lente-trasmissione').textContent = percento + '%';
    document.getElementById('lente-barra').style.width = percento + '%';
    document.getElementById('lente-categoria').textContent = cat;
    categorieFiltro.forEach(function(span, i) { span.classList.toggle('attiva', i === cat); });
}

// accendi e spegni la fotocamera del simulatore
const invitoSimulatore = document.getElementById('simulatore-invito');
const btnAvviaSim = document.getElementById('simulatore-avvia');
const btnFermaSim = document.getElementById('simulatore-ferma');

btnAvviaSim.addEventListener('click', async function() {
    btnAvviaSim.disabled = true;
    statoSim('Turning on the camera…');
    try {
        await simulatore.accendi();
        invitoSimulatore.style.display = 'none';
        btnFermaSim.disabled = false;
        statoSim('');
    } catch (errore) {
        console.error(errore);
        simulatore.spegni();
        btnAvviaSim.disabled = false;
        statoSim(errore.name === 'NotAllowedError'
            ? 'I can’t use the camera: allow access in your browser and try again.'
            : errore.name === 'NotFoundError'
                ? 'No camera found on this computer.'
                : 'Camera not available: ' + errore.message);
    }
});

function spegniSimulatore() {
    simulatore.spegni();
    invitoSimulatore.style.display = '';
    btnAvviaSim.disabled = false;
    btnFermaSim.disabled = true;
    statoSim('');
}
btnFermaSim.addEventListener('click', spegniSimulatore);

// tieni premuto sull'immagine = senza occhiali
function premuto(valore) {
    simulatore.senza(valore);
    etichettaSimulatore.textContent = valore ? 'Without lenses' : (confronto ? 'With | without' : 'With lenses');
}
contenitoreSimulatore.addEventListener('pointerdown', function() { premuto(true); });
['pointerup', 'pointerleave', 'pointercancel'].forEach(function(evento) {
    contenitoreSimulatore.addEventListener(evento, function() { premuto(false); });
});

// confronta: metà con le lenti, metà senza
const btnConfronta = document.getElementById('lente-confronta');
let confronto = false;
btnConfronta.addEventListener('click', function() {
    confronto = !confronto;
    simulatore.confronta(confronto);
    btnConfronta.classList.toggle('selected', confronto);
    premuto(false);
});

window.addEventListener('pagehide', function() { simulatore.spegni(); });


// si parte con i colori originali di SG-01
scegliAccostamento(ACCOSTAMENTI[0], bottoniAccostamento[0]);


    window.__simAggiorna = aggiornaSimulatore;
}  // fine simulatore

// =====================================================================
// 5. "PROVALI ADDOSSO": la fotocamera (tutto il lavoro è in prova.js)
// =====================================================================

const riquadroProva = document.getElementById('prova-riquadro');
const invitoProva = document.getElementById('prova-invito');
const statoProva = document.getElementById('prova-stato');
const btnAvvia = document.getElementById('prova-avvia');
const btnFerma = document.getElementById('prova-ferma');
const cursoreDimensione = document.getElementById('prova-dimensione');
const cursoreAltezza = document.getElementById('prova-altezza');

btnAvvia.disabled = true;   // si abilita quando l'occhiale è caricato

const prova = creaProva(riquadroProva, document.getElementById('prova-video'), function(testo) {
    statoProva.textContent = testo;
    statoProva.style.display = testo ? 'block' : 'none';
});

btnAvvia.addEventListener('click', async function() {
    btnAvvia.disabled = true;
    invitoProva.style.display = 'none';
    riquadroProva.classList.add('attiva');
    btnFerma.disabled = false;
    try {
        await prova.avvia();
    } catch (errore) {
        console.error(errore);
        spegniProva();
        const testo = errore.name === 'NotAllowedError'
            ? 'I can’t use the camera: allow access in your browser and try again.'
            : errore.name === 'NotFoundError'
                ? 'No camera found on this computer.'
                : 'Something went wrong: ' + errore.message;
        statoProva.textContent = testo;
        statoProva.style.display = 'block';
    }
});

function spegniProva() {
    prova.ferma();
    riquadroProva.classList.remove('attiva');
    invitoProva.style.display = '';
    btnAvvia.disabled = false;
    btnFerma.disabled = true;
}
btnFerma.addEventListener('click', spegniProva);

function aggiornaRegolazioni() {
    const dimensione = Number(cursoreDimensione.value);
    const altezza = Number(cursoreAltezza.value);
    document.getElementById('valore-dimensione').textContent = dimensione + '%';
    document.getElementById('valore-altezza').textContent = (altezza > 0 ? '+' : '') + altezza + ' mm';
    prova.regola(dimensione / 100, altezza);
}
cursoreDimensione.addEventListener('input', aggiornaRegolazioni);
cursoreAltezza.addEventListener('input', aggiornaRegolazioni);

window.addEventListener('pagehide', function() { prova.ferma(); });

// le foto: scatta, anteprima, salva, elimina
const btnScatta = document.getElementById('prova-scatta');
const btnAutoscatto = document.getElementById('prova-autoscatto');
const conto = document.getElementById('prova-conto');
const lampo = document.getElementById('prova-flash');
const galleriaFoto = document.getElementById('prova-galleria');
const contenitoreFoto = document.getElementById('prova-foto');
let numeroFoto = 0;
let autoscattoInCorso = false;

async function scattaFoto() {
    if (!riquadroProva.classList.contains('attiva')) return;

    lampo.classList.remove('scatto');
    void lampo.offsetWidth;   // fa ripartire l'animazione CSS
    lampo.classList.add('scatto');

    const blob = await prova.scatta('SG-01 · 3D Visual · UNIRSM Design');
    if (!blob) return;
    numeroFoto++;
    aggiungiFoto(blob, 'occhiali-sg-01-' + numeroFoto + '.png');
}

function aggiungiFoto(blob, nomeFile) {
    const indirizzo = URL.createObjectURL(blob);

    const scheda = document.createElement('figure');
    scheda.className = 'prova-scatto';

    const img = document.createElement('img');
    img.src = indirizzo;
    img.alt = 'Photo wearing SG-01 glasses';
    img.addEventListener('click', function() { window.open(indirizzo, '_blank'); });

    const salva = document.createElement('a');
    salva.className = 'prova-salva';
    salva.href = indirizzo;
    salva.download = nomeFile;
    salva.textContent = '↓ Salva';

    const elimina = document.createElement('button');
    elimina.className = 'prova-elimina';
    elimina.setAttribute('aria-label', 'Delete the photo');
    elimina.textContent = '✕';
    elimina.addEventListener('click', function() {
        URL.revokeObjectURL(indirizzo);
        scheda.remove();
        if (!contenitoreFoto.children.length) galleriaFoto.classList.remove('piena');
    });

    const piede = document.createElement('figcaption');
    piede.append(salva, elimina);
    scheda.append(img, piede);
    contenitoreFoto.prepend(scheda);
    galleriaFoto.classList.add('piena');
}

btnScatta.addEventListener('click', scattaFoto);

btnAutoscatto.addEventListener('click', function() {
    if (autoscattoInCorso) return;
    autoscattoInCorso = true;
    let secondi = 3;
    conto.textContent = secondi;
    conto.classList.add('visibile');

    const timer = setInterval(function() {
        secondi--;
        if (secondi > 0) {
            conto.textContent = secondi;
        } else {
            clearInterval(timer);
            conto.classList.remove('visibile');
            autoscattoInCorso = false;
            scattaFoto();
        }
    }, 1000);
});

document.addEventListener('keydown', function(e) {
    if (e.code === 'Space' && riquadroProva.classList.contains('attiva') && e.target === document.body) {
        e.preventDefault();
        scattaFoto();
    }
});


// =====================================================================
// 6. CARICO L'OCCHIALE E ACCENDO TUTTO
// =====================================================================

caricaModello(INFO).then(function(modello) {
    base = modello;

    // ogni componente prende il suo materiale condiviso
    const file = base.modello.getObjectByName('struttura').parent;
    PARTI.forEach(function(parte) {
        file.getObjectByName(parte).traverse(function(nodo) {
            if (!nodo.isMesh) return;
            nodo.material = MATERIALI[parte];
            nodo.castShadow = parte !== 'lenti';
            if (parte === 'lenti') nodo.renderOrder = 1;   // le lenti trasparenti si disegnano dopo
        });
    });
    MATERIALI.lenti.side = THREE.DoubleSide;
    MATERIALI.lenti.needsUpdate = true;

    // le misure vere, nella scheda e nelle didascalie delle viste
    const mm = base.mm;
    document.getElementById('mm-l').textContent = mm.l;
    document.getElementById('mm-a').textContent = mm.a;
    document.getElementById('mm-p').textContent = mm.p;
    document.getElementById('misura-frontale').innerHTML = 'Width <strong>' + mm.l + ' mm</strong> · height <strong>' + mm.a + ' mm</strong>. A low bridge and wide, almost round lenses.';
    document.getElementById('misura-laterale').innerHTML = 'Depth <strong>' + mm.p + ' mm</strong>, from the front to the tips of the temples, which hook down behind the ear.';
    document.getElementById('misura-alto').innerHTML = 'In pianta: <strong>' + mm.l + ' × ' + mm.p + ' mm</strong>. The front curves slightly, the temples run parallel.';

    // il racconto
    occhialeRacconto = creaOcchialeAnimato();
    scena.add(occhialeRacconto.gruppo);
    statoPalco.style.display = 'none';
    renderer.setAnimationLoop(animaRacconto);

    // il configuratore
    occhialeConf = creaOcchialeAnimato();
    scenaConf.add(occhialeConf.gruppo);
    cameraConf.position.copy(VISTE.prospettica.pos);
    controlli.target.copy(CENTRO);
    controlli.update();
    visore.querySelector('.visore-segnaposto').style.display = 'none';
    rendererConf.setAnimationLoop(animaConfiguratore);

    // la prova virtuale: stesso occhiale, stessi materiali
    prova.impostaOcchiali(base);
    btnAvvia.disabled = false;

}).catch(function(errore) {
    console.error(errore);
    const testo = 'Could not load ' + INFO.file + ' – open the page with a local server (e.g. Live Server).';
    statoPalco.textContent = testo;
    visore.querySelector('.visore-segnaposto').textContent = testo;
});
