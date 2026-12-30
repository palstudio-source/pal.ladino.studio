// collezione.js – tutto quello che serve sia alla galleria (index.html) sia alla pagina di un occhiale (occhiale.html):
// l'elenco dei modelli, la "pulizia" dei file, le finiture, lo studio fotografico e le miniature

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// 1. l'elenco degli occhiali, in ordine alfabetico.
//    Quando più persone hanno consegnato LO STESSO modello (stessa geometria, vertice per vertice)
//    lo mostro una volta sola, con un nome scelto per il gruppo e tutti gli autori sotto.
//    file      = il file che uso per tutto il gruppo
//    ruota     = gradi attorno all'asse verticale per mettere il frontale verso di noi
//    capovolgi = true se nel file gli occhiali sono sottosopra (li giro di 180° attorno all'asse Z)
//    rimuovi   = pezzi da togliere: se il nome della mesh o del suo materiale contiene una di queste parole
//    finiture  = i colori "da occhiale vero" (vedi il punto 4):
//                materiali = numero del materiale nel file → la parte che rappresenta
//                            ('montatura', 'aste', 'lenti', 'metallo', 'naselli')
//                            'auto:montatura' = nel file lenti e montatura hanno lo stesso materiale:
//                            riconosco le lenti dalla forma, il resto diventa montatura
//                poi, per ogni parte, la sua finitura:
//                tipo    = 'acetato' (plastica lucida), 'opaco', 'metallo', 'lente', 'silicone'
//                colore, opacita (1 = pieno), sfumato (lente più scura in alto), specchio (lente a specchio)
export const CARTELLA = 'models/modelli_occhiali_glbxweb/';

export const MODELLI = [
    {
        nome: 'Brezza',
        descrizione: 'Montatura in acetato avana dalle linee morbide, con aste sottili. Le lenti marroni sfumate schermano il sole dall\'alto e lasciano passare più luce in basso, per leggere e guardare a terra senza toglierli.',
        autori: ['Giacomo Cerioni', 'Jacopo Del Bianco', 'Gianmarco Tito'],
        file: CARTELLA + 'Jacopo_Del_Bianco.glb',
        ruota: 180,
        // acetato avana miele, lenti marroni sfumate
        finiture: {
            materiali: { 0: 'auto:montatura', 1: 'aste', 2: 'aste' },
            montatura: { tipo: 'acetato', colore: '#7a3f17', opacita: 0.9 },
            aste:      { tipo: 'acetato', colore: '#7a3f17', opacita: 0.9 },
            lenti:     { tipo: 'lente', colore: '#6b4424', opacita: 0.8, sfumato: true }
        }
    },
    {
        nome: 'Corallo',
        descrizione: 'Montatura rossa dal frontale deciso, con naselli e cerniere ben visibili: un occhiale da tutti i giorni dal carattere forte.',
        autori: ['Martina Carnevali', 'Edoardo Fabbri'],
        file: CARTELLA + 'martinacarnevali.glb',
        capovolgi: true   // nel file è sottosopra
    },
    {
        nome: 'SG-01',
        descrizione: 'Montatura in acetato cristallo, leggera e luminosa, con naselli e terminali in gomma arancio e cerniere in metallo.',
        autori: ['Takwa Guezguez', 'Federico Palladino', 'Anna Porcellini'],
        file: 'assets/models/sg-01.gltf'
    },
    {
        nome: 'Onda',
        descrizione: 'Nero opaco e lenti verdi G15, il filtro classico che scurisce senza alterare i colori. Un modello essenziale con cerniere color canna di fucile.',
        autori: ['Luigi Boccarossa', 'Davide Sebastianelli'],
        file: CARTELLA + 'luigiboccarossa.glb',
        // nero opaco, lenti verdi G15, cerniere canna di fucile
        finiture: {
            materiali: { 0: 'metallo', 1: 'montatura', 2: 'auto:metallo' },
            montatura: { tipo: 'opaco', colore: '#141414' },
            lenti:     { tipo: 'lente', colore: '#2f4a30', opacita: 0.88 },
            metallo:   { tipo: 'metallo', colore: '#55565b' }
        }
    },
    {
        nome: 'Orizzonte',
        descrizione: 'Ispirato agli occhiali da aviatore: montatura sottile in metallo dorato e lenti blu a specchio, più scure in alto per proteggere dal sole diretto.',
        autori: ['Federica Cancello', 'Camila Saravia Ruiz'],
        file: CARTELLA + 'federicacancello.glb',
        rimuovi: ['testa', 'lente_esterna'],   // via la testa e lo schermo rettangolare davanti alle lenti
        // aviatore in metallo oro, lenti blu specchiate e sfumate
        finiture: {
            materiali: { 1: 'lenti', 2: 'montatura' },
            montatura: { tipo: 'metallo', colore: '#c9a24a' },
            lenti:     { tipo: 'lente', colore: '#1f4f8f', opacita: 0.75, sfumato: true, specchio: true }
        }
    },
    {
        nome: 'Prisma',
        descrizione: 'Acetato blu notte con ponte in metallo argentato e naselli in silicone trasparente. Le lenti grigio fumo danno una visione neutra e riposante.',
        autori: ['Luca Giorgetti', 'Viola Mongiusti'],
        file: CARTELLA + 'lucagiorgetti.glb',
        // acetato blu notte, lenti grigio fumo, ponte argento e naselli in silicone
        finiture: {
            materiali: { 0: 'auto:montatura', 1: 'metallo', 2: 'naselli', 3: 'auto:montatura', 4: 'aste' },
            montatura: { tipo: 'acetato', colore: '#1b2744' },
            aste:      { tipo: 'acetato', colore: '#1b2744' },
            lenti:     { tipo: 'lente', colore: '#2a2a2a', opacita: 0.85 },
            metallo:   { tipo: 'metallo', colore: '#cfd0d3' },
            naselli:   { tipo: 'silicone', colore: '#e8ecee' }
        }
    },
    {
        nome: 'Riviera',
        descrizione: 'Acetato rosa cristallo trasparente e lenti rosa-bronzo sfumate: un occhiale da sole estivo, leggero anche alla vista.',
        autori: ['Giulia Camasso', 'Adele De Marini', 'Francesca Galli'],
        file: CARTELLA + 'giuliacamasso.glb',
        // acetato rosa cristallo trasparente, lenti rosa-bronzo sfumate
        finiture: {
            materiali: { 0: 'auto:montatura', 1: 'aste' },
            montatura: { tipo: 'acetato', colore: '#e7a3ad', opacita: 0.6 },
            aste:      { tipo: 'acetato', colore: '#e7a3ad', opacita: 0.6 },
            lenti:     { tipo: 'lente', colore: '#8a4c40', opacita: 0.7, sfumato: true }
        }
    },
    {
        nome: 'Sprint',
        descrizione: 'Un occhiale sportivo: frontale bianco opaco, aste blu e lenti rosse a specchio che respingono la luce più intensa.',
        autori: ['Linda Garnaroli', 'Alessandro Morri', 'Valentina Vicinanza'],
        file: CARTELLA + 'alessandromorri.glb',
        // sportivo: montatura bianca opaca, aste blu, lenti rosse a specchio
        finiture: {
            materiali: { 0: 'aste', 1: 'auto:montatura', 2: 'metallo', 3: 'metallo', 4: 'metallo' },
            montatura: { tipo: 'opaco', colore: '#f0f0ec' },
            aste:      { tipo: 'opaco', colore: '#1e5bbf' },
            lenti:     { tipo: 'lente', colore: '#c4321c', opacita: 0.85, specchio: true },
            metallo:   { tipo: 'metallo', colore: '#bfc1c4' }
        }
    },
    {
        nome: 'Vetta',
        descrizione: 'Una maschera da montagna con lente unica avvolgente, cornice morbida e fascia elastica che la tiene ferma sul casco.',
        autori: ['Sofia Bezzicheri', 'Eleonora Nobili'],
        file: CARTELLA + 'SofiaBezzicheri.glb'
    }
];

// tutti gli occhiali vengono portati alla stessa larghezza (in unità della scena)
export const LARGHEZZA = 3;

// la direzione da cui la camera guarda ogni occhiale: davanti, un po' a destra e un po' dall'alto
export const DIREZIONE_CAMERA = new THREE.Vector3(0.55, 0.32, 1).normalize();
const DISTANZA_CAMERA = 9;


// 2. lo "studio fotografico": ambiente riflesso, luci e un piano che mostra solo l'ombra
export function creaStudio(rendererStudio) {
    const scena = new THREE.Scene();

    const pmrem = new THREE.PMREMGenerator(rendererStudio);
    scena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scena.environmentIntensity = 0.45;

    const luce = new THREE.DirectionalLight('#fff6ea', 2.2);
    luce.position.set(-3, 6, 4);
    luce.castShadow = true;
    luce.shadow.mapSize.set(1024, 1024);
    luce.shadow.radius = 8;
    luce.shadow.camera.left = -4;
    luce.shadow.camera.right = 4;
    luce.shadow.camera.top = 4;
    luce.shadow.camera.bottom = -4;
    scena.add(luce);

    const controluce = new THREE.DirectionalLight('#dce6ff', 1.4);
    controluce.position.set(2, 3, -5);
    scena.add(controluce);

    const piano = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.ShadowMaterial({ opacity: 0.12 }));
    piano.rotation.x = -Math.PI / 2;
    piano.receiveShadow = true;
    scena.add(piano);

    return scena;
}


// 3. le finiture "da occhiale vero"
// crea il materiale di una parte a partire dalla sua descrizione (tipo, colore, opacita, ...)
function creaMateriale(f) {
    const m = new THREE.MeshPhysicalMaterial({ color: f.colore });

    if (f.tipo === 'acetato') {
        // plastica lucida: superficie liscia con uno strato di lucido sopra
        m.roughness = 0.25;
        m.clearcoat = 0.8;
        m.clearcoatRoughness = 0.12;
    } else if (f.tipo === 'opaco') {
        // plastica gommata, senza riflessi netti
        m.roughness = 0.65;
        m.clearcoat = 0;
    } else if (f.tipo === 'metallo') {
        m.metalness = 1;
        m.roughness = 0.22;
    } else if (f.tipo === 'silicone') {
        // naselli: morbidi e quasi trasparenti
        m.roughness = 0.4;
        f = Object.assign({ opacita: 0.6 }, f);
    } else if (f.tipo === 'lente') {
        // il filtro: vetro colorato, liscissimo e lucido
        m.roughness = 0.04;
        m.clearcoat = 1;
        m.clearcoatRoughness = 0.02;
        m.side = THREE.DoubleSide;
        if (f.specchio) {
            // lente a specchio: il trattamento riflette la luce e cambia colore con l'angolo (iridescenza)
            m.metalness = 0.6;
            m.roughness = 0.06;
            m.iridescence = 0.7;
            m.iridescenceIOR = 1.8;
        }
        if (f.sfumato) {
            // il colore viene moltiplicato per i "colori dei vertici": scuri in alto, chiari in basso
            m.vertexColors = true;
        }
    }

    const opacita = f.opacita === undefined ? 1 : f.opacita;
    if (opacita < 1) {
        m.transparent = true;
        m.opacity = opacita;
        m.depthWrite = false;   // le parti trasparenti non "tagliano" quelle dietro
    }
    return m;
}

// guardando gli occhiali di fronte (piano X-Y), quanto è "piena" la faccia di una mesh?
// - una lente è una superficie piena: occupa gran parte del suo rettangolo (circa 0.8)
// - la cornice è un anello con il buco: ne occupa poco (circa 0.2-0.4)
function misuraFrontale(mesh) {
    const pos = mesh.geometry.attributes.position;
    const indici = mesh.geometry.index;
    const n = indici ? indici.count : pos.count;
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const box = new THREE.Box3();
    let area = 0;

    function vertice(v, i) {
        v.fromBufferAttribute(pos, indici ? indici.getX(i) : i).applyMatrix4(mesh.matrixWorld);
        box.expandByPoint(v);
    }

    for (let i = 0; i + 2 < n; i += 3) {
        vertice(a, i);
        vertice(b, i + 1);
        vertice(c, i + 2);
        // area del triangolo vista di fronte (solo x e y)
        area += Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / 2;
    }

    const dim = box.getSize(new THREE.Vector3());
    return { box: box, larghezza: dim.x, altezza: dim.y, riempimento: area / (dim.x * dim.y || 1) };
}

function sembraLente(mesh, misuraTotale) {
    const totale = misuraTotale.getSize(new THREE.Vector3());
    const f = misuraFrontale(mesh);
    mesh.userData.frontale = f;
    return f.larghezza > totale.x * 0.25 &&    // grande almeno come mezza lente
           f.altezza > totale.y * 0.4 &&       // alta quasi come il frontale
           f.riempimento > 0.55;              // piena, non un anello
}

// filtro sfumato: ogni vertice della lente riceve un grigio, scuro in alto e chiaro in basso
function sfumaLente(mesh) {
    const geo = mesh.geometry;
    const pos = geo.attributes.position;
    const box = misuraFrontale(mesh).box;   // misurata dove si trova adesso la lente
    const colori = new Float32Array(pos.count * 3);
    const v = new THREE.Vector3();

    for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
        const t = (v.y - box.min.y) / (box.max.y - box.min.y || 1);   // 0 in basso, 1 in alto
        const luce = 1 - 0.65 * t;                                    // in alto il filtro è più scuro
        colori[i * 3] = colori[i * 3 + 1] = colori[i * 3 + 2] = luce;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colori, 3));
}

// applica a tutto il modello le finiture descritte in info.finiture
function applicaFiniture(gltf, info) {
    const fin = info.finiture;
    const grezzo = gltf.scene;
    grezzo.updateMatrixWorld(true);
    const misuraTotale = new THREE.Box3().setFromObject(grezzo, true);

    // un materiale per ogni parte, condiviso da tutte le mesh di quella parte
    const materiali = {};
    function materialeDi(parte) {
        if (!materiali[parte]) {
            materiali[parte] = creaMateriale(fin[parte] || fin.montatura);
            // me lo segno per la pagina di dettaglio (elenco "Materiali e finiture")
            materiali[parte].userData.parte = parte;
            materiali[parte].userData.finitura = fin[parte] || fin.montatura;
        }
        return materiali[parte];
    }

    grezzo.traverse(function(nodo) {
        if (!nodo.isMesh) return;

        // quale materiale del file usava questa mesh? (il GLTFLoader se lo ricorda)
        const legame = gltf.parser.associations.get(nodo.material);
        const indice = legame ? legame.materials : undefined;
        let parte = fin.materiali[indice];
        if (!parte) return;   // materiale non elencato: lo lascio com'è

        if (parte.startsWith('auto:')) {
            parte = sembraLente(nodo, misuraTotale) ? 'lenti' : parte.slice(5);
        }

        nodo.material = materialeDi(parte);

        if (parte === 'lenti') {
            nodo.renderOrder = 1;          // le lenti trasparenti si disegnano dopo la montatura
            nodo.castShadow = false;       // e fanno poca ombra
            if (fin.lenti.sfumato) sfumaLente(nodo);
        }
    });
}

// 3b. per poter cambiare i colori, ogni mesh deve sapere che parte è: 'montatura', 'aste', 'lenti' o 'altro'
//     (cerniere, naselli, gomma: quelle restano come sono)
function riconosciParte(nodo, misuraTotale) {
    const m = nodo.material;

    // i modelli con le "finiture": la parte la so già
    if (m.userData.parte) {
        return ['montatura', 'aste', 'lenti'].includes(m.userData.parte) ? m.userData.parte : 'altro';
    }

    // dai nomi della mesh, dei gruppi che la contengono e del materiale
    let nomi = m.name || '';
    for (let n = nodo; n; n = n.parent) nomi += ' ' + n.name;
    nomi = nomi.toLowerCase();

    if (/gomma|ferrament|metal|cernier|vit[ei]|nasell/.test(nomi)) return 'altro';
    if (/ast[ae]|stang|temple|elastic/.test(nomi)) return 'aste';

    const trasparente = (m.transparent && m.opacity < 0.9) || m.transmission > 0.3;
    if (trasparente || sembraLente(nodo, misuraTotale)) return 'lenti';

    // dalla forma: lunga in profondità e stretta = un'asta
    const dim = new THREE.Box3().setFromObject(nodo).getSize(new THREE.Vector3());
    const totale = misuraTotale.getSize(new THREE.Vector3());
    if (dim.z > totale.z * 0.45 && dim.x < totale.x * 0.3) return 'aste';

    return 'montatura';
}

// cambia la finitura di una parte di un occhiale già pronto (pagina di dettaglio)
// finitura = come in MODELLI (tipo, colore, opacita, sfumato, specchio); null = torna all'originale
export function coloraParte(gruppo, parte, finitura) {
    gruppo.updateMatrixWorld(true);
    let materiale = null;
    if (finitura) {
        materiale = creaMateriale(finitura);
        materiale.userData.parte = parte;
        materiale.userData.finitura = finitura;
    }

    gruppo.traverse(function(nodo) {
        if (!nodo.isMesh || nodo.userData.parte !== parte) return;
        if (!materiale) {
            nodo.material = nodo.userData.materialeOriginale;
            return;
        }
        nodo.material = materiale;
        if (parte === 'lenti') {
            nodo.renderOrder = 1;
            if (finitura.sfumato) sfumaLente(nodo);   // servono i "colori dei vertici" per la sfumatura
        }
    });
}

// quali parti (montatura, aste, lenti) ha questo occhiale?
export function partiPresenti(gruppo) {
    const parti = new Set();
    gruppo.traverse(function(nodo) {
        if (nodo.isMesh && nodo.userData.parte && nodo.userData.parte !== 'altro') parti.add(nodo.userData.parte);
    });
    return parti;
}

// 4. "pulisco" e sistemo un modello appena caricato
export function preparaOcchiali(gltf, info) {
    const grezzo = gltf.scene;
    const parole = info.rimuovi || [];

    // 4a. cerco quello che NON è occhiale:
    //     - linee e punti (le curve di costruzione esportate da Rhino)
    //     - camere e luci salvate nel file
    //     - le mesh indicate in "rimuovi" (es. la testa)
    const daTogliere = [];
    let pezzi = 0;
    grezzo.traverse(function(nodo) {
        if (nodo.isLine || nodo.isPoints || nodo.isCamera || nodo.isLight) {
            daTogliere.push(nodo);
        } else if (nodo.isMesh) {
            const materiali = Array.isArray(nodo.material) ? nodo.material : [nodo.material];
            const nomi = (nodo.name + ' ' + materiali.map(function(m) { return m.name; }).join(' ')).toLowerCase();
            const daRimuovere = parole.some(function(p) { return nomi.includes(p); });

            if (daRimuovere) {
                daTogliere.push(nodo);
            } else {
                nodo.castShadow = true;
                pezzi++;
            }
        }
    });
    daTogliere.forEach(function(nodo) {
        nodo.removeFromParent();
    });

    // colori, filtri e materiali realistici (solo per i modelli che hanno "finiture")
    if (info.finiture) {
        applicaFiniture(gltf, info);
    }

    // ogni mesh si ricorda la sua parte e il suo materiale di partenza (per "Originale")
    grezzo.updateMatrixWorld(true);
    const misuraFile = new THREE.Box3().setFromObject(grezzo, true);
    grezzo.traverse(function(nodo) {
        if (!nodo.isMesh || Array.isArray(nodo.material)) return;
        nodo.userData.parte = riconosciParte(nodo, misuraFile);
        nodo.userData.materialeOriginale = nodo.material;
    });

    // 4b. lo giro perché il frontale guardi verso di noi (+Z), come tutti gli altri
    const orientato = new THREE.Group();
    orientato.add(grezzo);
    orientato.rotation.y = THREE.MathUtils.degToRad(info.ruota || 0);
    if (info.capovolgi) {
        orientato.rotation.z = Math.PI;   // sottosopra → dritto, il frontale resta verso di noi
    }

    // 4c. misuro SOLO gli occhiali rimasti (precise = true: misura i vertici veri, non i box)
    const misura = new THREE.Box3().setFromObject(orientato, true);
    const dimensioni = misura.getSize(new THREE.Vector3());
    const centro = misura.getCenter(new THREE.Vector3());

    // 4d. tutti alla stessa larghezza, centrati e appoggiati sul piano (y = 0)
    const scala = LARGHEZZA / dimensioni.x;
    orientato.scale.setScalar(scala);
    orientato.position.set(-centro.x * scala, -misura.min.y * scala, -centro.z * scala);

    // il gruppo esterno è quello che gira attorno al suo centro
    const modello = new THREE.Group();
    modello.add(orientato);

    return {
        modello: modello,
        altezza: dimensioni.y * scala,   // altezza in unità della scena, per inquadrarlo
        // i modelli sono in metri: le misure vere in millimetri
        mm: {
            l: Math.round(dimensioni.x * 1000),
            a: Math.round(dimensioni.y * 1000),
            p: Math.round(dimensioni.z * 1000)
        },
        pezzi: pezzi
    };
}



// 5. inquadra un occhiale: la camera guarda il suo centro dalla direzione scelta
export function inquadra(cam, altezza, distanza) {
    const centro = new THREE.Vector3(0, altezza / 2, 0);
    cam.position.copy(DIREZIONE_CAMERA).multiplyScalar(distanza).add(centro);
    cam.lookAt(centro);
    return centro;
}


// 6. testi per la pagina di dettaglio
// i nomi "da catalogo" delle parti e delle finiture
const NOMI_PARTI = { montatura: 'Frame', aste: 'Temples', lenti: 'Lenses', metallo: 'Hinges and bridge', naselli: 'Nose pads' };
const NOMI_TIPI = { acetato: 'glossy acetate', opaco: 'matte plastic', metallo: 'metallo', silicone: 'silicone', lente: 'coloured filter' };

// l'elenco dei materiali, letto direttamente dal modello 3D
export function elencoMateriali(modello) {
    const visti = new Set();
    const elenco = [];

    modello.traverse(function(nodo) {
        if (!nodo.isMesh) return;
        const lista = Array.isArray(nodo.material) ? nodo.material : [nodo.material];

        lista.forEach(function(m) {
            let nome, finitura;

            if (m.userData.parte) {
                // modelli con le "finiture" scelte da noi
                const f = m.userData.finitura;
                nome = NOMI_PARTI[m.userData.parte] || m.userData.parte;
                finitura = NOMI_TIPI[f.tipo] || f.tipo;
                if (f.sfumato) finitura += ', sfumato';
                if (f.specchio) finitura += ', a specchio';
                if (f.opacita !== undefined && f.opacita < 1 && f.tipo !== 'lente') finitura += ', trasparente';
            } else {
                // modelli con i materiali originali del file: deduco la finitura dalle proprietà
                nome = m.name ? m.name.replace(/\s*\(\d+\)$/, '') : 'Material';
                if (m.transmission > 0.5 || m.opacity < 1) finitura = 'trasparente';
                else if (m.metalness > 0.5) finitura = 'metallo';
                else if (m.roughness > 0.5) finitura = 'opaco';
                else finitura = 'lucido';
            }

            const colore = '#' + m.color.getHexString();
            const chiave = nome + colore + finitura;
            if (visti.has(chiave)) return;
            visti.add(chiave);
            elenco.push({ nome: nome, finitura: finitura, colore: colore, trasparente: m.transparent || m.transmission > 0.5 });
        });
    });
    return elenco;
}

// "Brezza" → "brezza": il nome nell'indirizzo della pagina (occhiale.html?modello=brezza)
export function slug(nome) {
    return nome.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-');
}



// 7. carica un modello e lo restituisce già pulito e sistemato (Promise)
const loader = new GLTFLoader();

export function caricaModello(info) {
    return new Promise(function(risolvi, rifiuta) {
        // pal.ladino.studio: il modello di SG-01 è già nella pagina (assets/models/sg-01.js),
        // così gli occhiali si vedono anche aprendo l'HTML con un doppio clic, senza server
        if (window.SG01_GLTF && /sg-01\.gltf$/.test(info.file)) {
            loader.parse(window.SG01_GLTF, '', function(gltf) {
                risolvi(preparaOcchiali(gltf, info));
            }, rifiuta);
            return;
        }
        loader.load(encodeURI(info.file), function(gltf) {
            risolvi(preparaOcchiali(gltf, info));
        }, undefined, rifiuta);
    });
}

// trova un modello dal suo nome nell'indirizzo (es. "brezza")
export function trovaModello(nomeSlug) {
    return MODELLI.find(function(info) { return slug(info.nome) === nomeSlug; }) || null;
}

// l'indirizzo della pagina di un occhiale
export function indirizzoPagina(info) {
    return 'occhiale.html?modello=' + slug(info.nome);
}


// 8. le miniature: una scheda per ogni occhiale, che è un link alla sua pagina.
//    UN solo renderer per tutte: il browser non regge tanti canvas WebGL insieme.
//    Disegno ogni occhiale qui e poi copio l'immagine nel <canvas> della sua scheda.
let rendererMiniature = null;
let studioMiniature = null;
let cameraMiniature = null;
const tutteLeSchede = [];   // tutte le schede della pagina, per l'animazione al passaggio del mouse

function preparaRendererMiniature() {
    if (rendererMiniature) return;
    rendererMiniature = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    rendererMiniature.setPixelRatio(1);   // la dimensione la gestisco io (vedi misuraCanvas)
    rendererMiniature.toneMapping = THREE.ACESFilmicToneMapping;
    rendererMiniature.toneMappingExposure = 1.1;
    rendererMiniature.shadowMap.enabled = true;
    rendererMiniature.shadowMap.type = THREE.PCFSoftShadowMap;
    studioMiniature = creaStudio(rendererMiniature);
    cameraMiniature = new THREE.PerspectiveCamera(26, 4 / 3, 0.05, 100);

    requestAnimationFrame(animaMiniature);
    window.addEventListener('resize', function() {
        tutteLeSchede.forEach(function(scheda) {
            if (scheda.modello) disegnaMiniatura(scheda);
        });
    });
}

function misuraCanvas(canvas) {
    const dpr = Math.min(window.devicePixelRatio, 2);
    const w = Math.round(canvas.clientWidth * dpr);
    const h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
    }
}

// metto l'occhiale nello studio, scatto, copio l'immagine nella scheda
function disegnaMiniatura(scheda) {
    const canvas = scheda.canvas;
    misuraCanvas(canvas);
    if (canvas.width === 0) return;

    rendererMiniature.setSize(canvas.width, canvas.height, false);
    cameraMiniature.aspect = canvas.width / canvas.height;
    cameraMiniature.updateProjectionMatrix();

    scheda.modello.modello.rotation.y = scheda.angolo;
    inquadra(cameraMiniature, scheda.modello.altezza, DISTANZA_CAMERA);

    studioMiniature.add(scheda.modello.modello);
    rendererMiniature.render(studioMiniature, cameraMiniature);
    studioMiniature.remove(scheda.modello.modello);

    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(rendererMiniature.domElement, 0, 0);
}

// passando con il mouse su una scheda, gli occhiali girano; quando esco tornano al loro posto
const orologio = new THREE.Clock();

function animaMiniature() {
    const delta = orologio.getDelta();

    tutteLeSchede.forEach(function(scheda) {
        if (!scheda.modello) return;

        if (scheda.inGiro) {
            scheda.angolo += delta * 0.9;
            disegnaMiniatura(scheda);
        } else if (scheda.angolo !== 0) {
            // ritorno morbido alla posizione di partenza (sulla strada più corta)
            const giro = Math.PI * 2;
            let resto = ((scheda.angolo % giro) + giro) % giro;
            if (resto > Math.PI) resto -= giro;
            resto *= 0.85;
            scheda.angolo = Math.abs(resto) < 0.002 ? 0 : resto;
            disegnaMiniatura(scheda);
        }
    });

    requestAnimationFrame(animaMiniature);
}

// crea le schede di "elenco" dentro "contenitore"
// opzioni.piccole = schede ridotte (solo nome e autori), per i consigli sotto la pagina di un occhiale
export function creaMiniature(contenitore, elenco, opzioni) {
    opzioni = opzioni || {};
    preparaRendererMiniature();
    const schede = [];

    elenco.forEach(function(info) {
        // la scheda è un link: porta alla pagina dell'occhiale
        const articolo = document.createElement('a');
        articolo.className = 'scheda-occhiali' + (opzioni.piccole ? ' scheda-piccola' : '');
        articolo.href = indirizzoPagina(info);
        articolo.innerHTML =
            '<div class="scheda-anteprima">' +
                '<canvas></canvas>' +
                '<p class="scheda-stato">Caricamento…</p>' +
            '</div>' +
            '<div class="scheda-testo">' +
                '<h3 class="scheda-nome"></h3>' +
                '<p class="scheda-autori"></p>' +
                (opzioni.piccole ? '' :
                    '<p class="scheda-misure">&nbsp;</p>' +
                    '<p class="scheda-pezzi">&nbsp;</p>' +
                    '<span class="scheda-guarda">Dettagli</span>') +
            '</div>';
        articolo.querySelector('.scheda-nome').textContent = info.nome;
        // gli autori, uno per riga
        info.autori.forEach(function(nome) {
            const riga = document.createElement('span');
            riga.textContent = nome;
            articolo.querySelector('.scheda-autori').appendChild(riga);
        });
        contenitore.appendChild(articolo);

        const scheda = {
            info: info,
            articolo: articolo,
            canvas: articolo.querySelector('canvas'),
            stato: articolo.querySelector('.scheda-stato'),
            modello: null,       // il gruppo 3D pronto, quando è caricato
            angolo: 0,           // rotazione attuale nella miniatura
            inGiro: false        // true quando il mouse è sopra la scheda
        };
        articolo.addEventListener('mouseenter', function() { scheda.inGiro = true; });
        articolo.addEventListener('mouseleave', function() { scheda.inGiro = false; });

        schede.push(scheda);
        tutteLeSchede.push(scheda);
    });

    // carico i modelli uno alla volta (sono tanti e alcuni pesano 14 MB)
    function caricaInFila(indice) {
        if (indice >= schede.length) return;
        const scheda = schede[indice];

        caricaModello(scheda.info).then(function(modello) {
            scheda.modello = modello;
            const misure = scheda.articolo.querySelector('.scheda-misure');
            if (misure) {
                misure.textContent = 'L ' + modello.mm.l + ' × A ' + modello.mm.a + ' × P ' + modello.mm.p + ' mm';
                scheda.articolo.querySelector('.scheda-pezzi').textContent = modello.pezzi + (modello.pezzi === 1 ? ' pezzo' : ' pezzi');
            }
            scheda.stato.style.display = 'none';
            scheda.articolo.classList.add('pronta');
            disegnaMiniatura(scheda);
            caricaInFila(indice + 1);
        }).catch(function(errore) {
            // se un file manca o non è un .glb valido, la scheda lo dice
            console.error(scheda.info.file, errore);
            scheda.stato.textContent = 'Model could not be read';
            scheda.articolo.classList.add('errore');
            caricaInFila(indice + 1);
        });
    }

    // comincio a caricare solo quando le schede stanno per entrare nello schermo
    const osservatore = new IntersectionObserver(function(voci) {
        if (voci[0].isIntersecting) {
            osservatore.disconnect();
            caricaInFila(0);
        }
    }, { rootMargin: '600px' });
    osservatore.observe(contenitore);

    return schede;
}
