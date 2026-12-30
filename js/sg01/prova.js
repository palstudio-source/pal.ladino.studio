// prova.js – "Provali addosso": gli occhiali sul viso, ripreso dalla fotocamera del computer
//
// Come funziona:
// 1. la fotocamera riprende il viso (il video NON esce dal computer: viene analizzato nel browser)
// 2. MediaPipe Face Landmarker trova i visi (fino a PERSONE_MAX), 478 punti per viso e la "matrice del viso":
//    dove si trova la testa e come è girata, in CENTIMETRI rispetto alla fotocamera
// 3. una scena Three.js trasparente, sopra il video, mette gli occhiali in quel punto,
//    girati come la testa e alla loro misura vera (grandezza naturale)

import * as THREE from 'three';
import { creaStudio, LARGHEZZA } from './collezione.js';

// la libreria di riconoscimento del viso (si scarica solo quando si preme "Provali addosso")
const VERSIONE_MEDIAPIPE = '0.10.14';
const CDN_MEDIAPIPE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@' + VERSIONE_MEDIAPIPE;
const MODELLO_VISO = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

// MediaPipe calcola la posizione della testa immaginando una fotocamera con questo angolo di campo verticale:
// la camera Three.js deve essere uguale, così gli occhiali cadono esattamente sul viso
const ANGOLO_CAMERA = 63;

// punti del viso (numeri di MediaPipe): angoli esterni e interni dei due occhi
const PUNTI_OCCHI = [33, 133, 362, 263];

// nel "viso modello" di MediaPipe (in cm): un punto all'altezza degli occhi, sulla superficie dell'occhio
const PUNTO_OCCHI_VISO = new THREE.Vector3(0, 2.6, 4.5);

// quanto sta davanti agli occhi il frontale degli occhiali (cm)
const DISTANZA_DAGLI_OCCHI = 1.5;

// quanto "ammorbidisco" i movimenti per togliere il tremolio (0 = fermo, 1 = nessun filtro)
const MORBIDEZZA = 0.55;

// quante persone possono provare gli occhiali insieme davanti alla fotocamera
const PERSONE_MAX = 4;


// carica MediaPipe una volta sola (anche se si accende e spegne la fotocamera più volte)
let riconoscitorePromessa = null;

function caricaRiconoscitore() {
    if (!riconoscitorePromessa) {
        riconoscitorePromessa = (async function() {
            const vision = await import(CDN_MEDIAPIPE + '/vision_bundle.mjs');
            const fileset = await vision.FilesetResolver.forVisionTasks(CDN_MEDIAPIPE + '/wasm');

            function opzioni(delegate) {
                return {
                    baseOptions: { modelAssetPath: MODELLO_VISO, delegate: delegate },
                    runningMode: 'VIDEO',
                    numFaces: PERSONE_MAX,
                    outputFacialTransformationMatrixes: true   // la posizione 3D della testa in cm
                };
            }

            // prima provo con la scheda grafica (più veloce), se non va uso il processore
            try {
                return await vision.FaceLandmarker.createFromOptions(fileset, opzioni('GPU'));
            } catch (e) {
                return await vision.FaceLandmarker.createFromOptions(fileset, opzioni('CPU'));
            }
        })();
        // se il caricamento fallisce, la prossima volta riprovo da capo
        riconoscitorePromessa.catch(function() { riconoscitorePromessa = null; });
    }
    return riconoscitorePromessa;
}


// crea la prova virtuale dentro "riquadro" (che contiene già il <video>)
// restituisce le funzioni per accendere, spegnere, regolare e scattare una foto
export function creaProva(riquadro, video, scriviStato) {

    // la scena trasparente sopra il video
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.domElement.className = 'prova-canvas';
    riquadro.appendChild(renderer.domElement);

    const scena = creaStudio(renderer);   // stesse luci e riflessi del visore
    const camera = new THREE.PerspectiveCamera(ANGOLO_CAMERA, 4 / 3, 1, 1000);   // unità: centimetri

    let modelloOcchiali = null;   // l'occhiale da mettere a tutti
    let cmPerUnita = 1;           // quanti cm vale un'unità del modello (per la grandezza naturale)
    let dimensione = 1;           // regolazione "Dimensione" (1 = 100%)
    let altezza = 0;              // regolazione "Altezza sul naso" (cm)


    // una "persona": la sua testa invisibile e il suo paio di occhiali
    function creaPersona() {
        // la testa: un ovale invisibile che "copre" le aste dietro le orecchie
        // (scrive solo la profondità, non il colore: si vede il video, ma le aste dietro spariscono)
        const testa = new THREE.Group();
        testa.matrixAutoUpdate = false;   // la sua posizione la dà direttamente la matrice di MediaPipe
        const ovale = new THREE.Mesh(
            new THREE.SphereGeometry(1, 40, 28),
            new THREE.MeshBasicMaterial({ colorWrite: false })
        );
        ovale.scale.set(7.4, 11, 8);
        ovale.position.set(0, 1, -4);
        ovale.renderOrder = -1;           // si disegna prima degli occhiali
        testa.add(ovale);

        // gli occhiali: supporto (segue il viso) → regolazione (altezza, distanza) → scala (cm) → modello
        const supporto = new THREE.Group();
        const regolazione = new THREE.Group();
        const scala = new THREE.Group();
        supporto.add(regolazione);
        regolazione.add(scala);

        testa.visible = false;
        supporto.visible = false;
        scena.add(testa, supporto);

        return { testa: testa, supporto: supporto, regolazione: regolazione, scala: scala, nuova: true };
    }

    const persone = [];
    for (let i = 0; i < PERSONE_MAX; i++) persone.push(creaPersona());


    // mette a ogni persona una copia degli occhiali del modello caricato (vedi preparaOcchiali in collezione.js)
    // si richiama anche quando cambiano i colori, per rifare le copie con i materiali nuovi
    function impostaOcchiali(modello) {
        modelloOcchiali = modello;
        const campione = modello.modello.clone();
        campione.rotation.set(0, 0, 0);
        campione.updateMatrixWorld(true);

        // il punto degli occhiali che va davanti agli occhi: il centro del frontale
        // (misuro solo i pezzi davanti, così le aste che scendono non spostano il centro)
        const tutto = new THREE.Box3().setFromObject(campione);
        const profondita = tutto.max.z - tutto.min.z;
        const frontale = new THREE.Box3();
        campione.traverse(function(nodo) {
            if (!nodo.isMesh) return;
            const b = new THREE.Box3().setFromObject(nodo);
            if (b.max.z > tutto.max.z - profondita * 0.25) frontale.union(b);
        });
        const centroFrontale = frontale.isEmpty() ? tutto.getCenter(new THREE.Vector3()) : frontale.getCenter(new THREE.Vector3());
        campione.position.set(0, -centroFrontale.y, -tutto.max.z);

        // grandezza naturale: il modello è largo LARGHEZZA unità, nella realtà mm.l millimetri
        cmPerUnita = (modello.mm.l / 10) / LARGHEZZA;

        persone.forEach(function(p, i) {
            p.scala.clear();
            p.scala.add(i === 0 ? campione : campione.clone());
        });
        aggiornaRegolazioni();
    }

    function aggiornaRegolazioni() {
        persone.forEach(function(p) {
            p.scala.scale.setScalar(cmPerUnita * dimensione);
            p.regolazione.position.set(0, altezza, DISTANZA_DAGLI_OCCHI);
        });
    }

    // regolazioni dall'utente: dimensione (es. 1.05 = +5%) e altezza sul naso (in mm)
    function regola(nuovaDimensione, altezzaMm) {
        dimensione = nuovaDimensione;
        altezza = altezzaMm / 10;
        aggiornaRegolazioni();
    }

    // il riquadro prende le proporzioni del video, e la scena 3D la stessa misura
    function adatta() {
        if (!video.videoWidth) return;
        riquadro.style.aspectRatio = video.videoWidth + ' / ' + video.videoHeight;
        camera.aspect = video.videoWidth / video.videoHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(riquadro.clientWidth, riquadro.clientHeight);
    }
    window.addEventListener('resize', adatta);

    // un punto dell'immagine (x, y da 0 a 1) portato nello spazio 3D alla profondità z (cm, negativa)
    const tangente = Math.tan(THREE.MathUtils.degToRad(ANGOLO_CAMERA / 2));
    function puntoNelloSpazio(x, y, z) {
        return new THREE.Vector3(
            (2 * x - 1) * tangente * camera.aspect * -z,
            (1 - 2 * y) * tangente * -z,
            z
        );
    }

    // per ogni viso trovato: dove va il centro degli occhiali, come è girata la testa
    function leggiViso(punti, datiMatrice) {
        const matrice = new THREE.Matrix4().fromArray(datiMatrice);
        const posizione = new THREE.Vector3();
        const rotazione = new THREE.Quaternion();
        const scalaTesta = new THREE.Vector3();
        matrice.decompose(posizione, rotazione, scalaTesta);

        // al centro fra i due occhi (dai punti del viso, molto precisi sull'immagine),
        // alla profondità degli occhi (dalla matrice, in cm)
        let x = 0, y = 0;
        PUNTI_OCCHI.forEach(function(i) {
            x += punti[i].x / PUNTI_OCCHI.length;
            y += punti[i].y / PUNTI_OCCHI.length;
        });
        const profondita = PUNTO_OCCHI_VISO.clone().applyMatrix4(matrice).z;

        return { matrice: matrice, rotazione: rotazione, centro: puntoNelloSpazio(x, y, profondita) };
    }

    // con più persone, MediaPipe può cambiare l'ordine dei visi da un fotogramma all'altro:
    // ogni viso va alla persona che nel fotogramma prima era più vicina (così gli occhiali non "saltano")
    function abbinaVisi(visi) {
        const libere = persone.slice();
        const abbinamenti = [];

        visi.forEach(function(viso) {
            let migliore = null;
            let distanzaMigliore = Infinity;
            libere.forEach(function(p) {
                const d = p.nuova ? 1e6 : p.supporto.position.distanceTo(viso.centro);
                if (d < distanzaMigliore) {
                    distanzaMigliore = d;
                    migliore = p;
                }
            });
            libere.splice(libere.indexOf(migliore), 1);
            abbinamenti.push([migliore, viso]);
        });

        // chi non ha un viso in questo fotogramma sparisce
        libere.forEach(function(p) {
            p.testa.visible = false;
            p.supporto.visible = false;
            p.nuova = true;
        });
        return abbinamenti;
    }

    let flusso = null;         // il flusso della fotocamera
    let riconoscitore = null;
    let ultimoTempoVideo = -1;
    let personeInScena = 0;

    function fotogramma() {
        // analizzo solo quando arriva un fotogramma nuovo dalla fotocamera
        if (video.currentTime !== ultimoTempoVideo && video.readyState >= 2) {
            ultimoTempoVideo = video.currentTime;
            const risultato = riconoscitore.detectForVideo(video, performance.now());
            const matrici = risultato.facialTransformationMatrixes || [];

            const visi = [];
            risultato.faceLandmarks.forEach(function(punti, i) {
                if (matrici[i]) visi.push(leggiViso(punti, matrici[i].data));
            });
            personeInScena = visi.length;

            abbinaVisi(visi).forEach(function(coppia) {
                const p = coppia[0];
                const viso = coppia[1];

                // la testa invisibile segue esattamente la matrice
                p.testa.matrix.copy(viso.matrice);
                p.testa.matrixWorldNeedsUpdate = true;

                if (p.nuova) {
                    p.supporto.position.copy(viso.centro);
                    p.supporto.quaternion.copy(viso.rotazione);
                    p.nuova = false;
                } else {
                    p.supporto.position.lerp(viso.centro, MORBIDEZZA);
                    p.supporto.quaternion.slerp(viso.rotazione, MORBIDEZZA);
                }
                p.testa.visible = true;
                p.supporto.visible = true;
            });

            if (visi.length === 0) {
                scriviStato('I can’t see a face: stand in front of the camera with your face well lit.');
            } else {
                scriviStato('');
            }
        }
        renderer.render(scena, camera);
    }

    async function avvia() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            throw new Error('This browser does not allow the camera (it needs https or localhost).');
        }

        scriviStato('Turning on the camera…');
        flusso = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
            audio: false
        });
        video.srcObject = flusso;
        await video.play();
        adatta();

        scriviStato('Loading face tracking…');
        riconoscitore = await caricaRiconoscitore();

        // se nel frattempo è stata spenta, mi fermo
        if (!flusso) return;

        persone.forEach(function(p) { p.nuova = true; });
        scriviStato('');
        renderer.setAnimationLoop(fotogramma);
    }

    function ferma() {
        renderer.setAnimationLoop(null);
        if (flusso) {
            flusso.getTracks().forEach(function(traccia) { traccia.stop(); });
            flusso = null;
        }
        video.srcObject = null;
        persone.forEach(function(p) {
            p.testa.visible = false;
            p.supporto.visible = false;
        });
        renderer.clear();
        scriviStato('');
    }

    // la FOTO: unisco in un'unica immagine il video e gli occhiali 3D, specchiati come si vedono
    // restituisce una Promise con il file PNG (Blob)
    function scatta(didascalia) {
        const w = video.videoWidth;
        const h = video.videoHeight;
        const foto = document.createElement('canvas');
        foto.width = w;
        foto.height = h;
        const ctx = foto.getContext('2d');

        // 1. video e occhiali, specchiati (come allo specchio, come nel riquadro)
        ctx.save();
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(video, 0, 0, w, h);
        renderer.render(scena, camera);   // ridisegno subito prima di copiare, così l'immagine c'è di sicuro
        ctx.drawImage(renderer.domElement, 0, 0, w, h);
        ctx.restore();

        // 2. la firma in basso a sinistra
        if (didascalia) {
            const misura = Math.round(h * 0.035);
            ctx.font = '600 ' + misura + 'px Helvetica, Arial, sans-serif';
            const larghezzaTesto = ctx.measureText(didascalia).width;
            ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
            ctx.fillRect(misura, h - misura * 2.6, larghezzaTesto + misura * 1.2, misura * 1.7);
            ctx.fillStyle = '#222222';
            ctx.fillText(didascalia, misura * 1.6, h - misura * 1.35);
        }

        return new Promise(function(risolvi) {
            foto.toBlob(risolvi, 'image/png');
        });
    }

    return {
        impostaOcchiali: impostaOcchiali,
        regola: regola,
        avvia: avvia,
        ferma: ferma,
        scatta: scatta,
        persone: function() { return personeInScena; }
    };
}
