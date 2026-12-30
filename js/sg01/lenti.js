// lenti.js – il simulatore delle lenti di SG-01: la fotocamera vista attraverso ogni filtro
//
// Come funziona:
// 1. disegno il video della fotocamera in un <canvas> (specchiato, come uno specchio)
// 2. "moltiplico" tutta l'immagine per il colore del filtro: è quello che fa una lente vera,
//    che lascia passare solo una parte di ogni colore
// 3. con il confronto il filtro copre solo la metà sinistra
// Il colore del filtro si calcola dalla tinta della lente e da quanta luce lascia passare (trasmissione).
// Il video non esce dal computer: viene solo disegnato nella pagina.

// la categoria del filtro secondo la norma EN ISO 12312-1, dalla luce che passa
export function categoria(trasmissione) {
    if (trasmissione > 0.8) return 0;
    if (trasmissione > 0.43) return 1;
    if (trasmissione > 0.18) return 2;
    if (trasmissione > 0.08) return 3;
    return 4;
}

// da una finitura delle lenti: tinta e luce che passa (anche per il colore libero, che non le ha)
export function datiLente(f) {
    return {
        tinta: f.tinta || f.colore,
        trasmissione: f.trasmissione !== undefined ? f.trasmissione : 1 - (f.opacita === undefined ? 0.2 : f.opacita) * 0.85,
        contrasto: !!f.contrasto
    };
}

// il colore per cui moltiplicare l'immagine: la tinta della lente, scurita finché lascia passare "trasmissione"
function coloreFiltro(tinta, trasmissione) {
    const n = parseInt(tinta.slice(1), 16);
    // da sRGB a luce "vera" (lineare)
    const lin = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(function(c) { return Math.pow(c / 255, 2.2); });
    const lum = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2] || 0.0001;
    const k = trasmissione / lum;
    const rgb = lin.map(function(c) { return Math.round(Math.pow(Math.min(1, c * k), 1 / 2.2) * 255); });
    return 'rgb(' + rgb.join(',') + ')';
}


// opzioni: canvas, video, contenitore
export function creaSimulatore(opzioni) {
    const canvas = opzioni.canvas;
    const ctx = canvas.getContext('2d');
    const video = opzioni.video;
    const filtriSupportati = 'filter' in ctx;

    let lente = { tinta: '#ffffff', trasmissione: 0.92, contrasto: false };
    let senza = false;         // tieni premuto = senza occhiali
    let confronta = false;     // metà con e metà senza
    let visibile = false;
    let flusso = null;

    // il canvas prende le proporzioni della fotocamera
    function misura() {
        if (!video.videoWidth) return;
        opzioni.contenitore.style.aspectRatio = video.videoWidth + ' / ' + video.videoHeight;
        const dpr = Math.min(window.devicePixelRatio, 2);
        const w = Math.round(canvas.clientWidth * dpr);
        const h = Math.round(canvas.clientHeight * dpr);
        if (w && h && (canvas.width !== w || canvas.height !== h)) {
            canvas.width = w;
            canvas.height = h;
        }
    }

    // il video, specchiato e a riempire tutto il riquadro
    function disegnaVideo() {
        const W = canvas.width, H = canvas.height;
        const scala = Math.max(W / video.videoWidth, H / video.videoHeight);
        const w = video.videoWidth * scala, h = video.videoHeight * scala;
        ctx.save();
        ctx.translate(W, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(video, (W - w) / 2, (H - h) / 2, w, h);
        ctx.restore();
    }

    function disegna() {
        const W = canvas.width, H = canvas.height;
        if (!W || !H || !video.videoWidth) return;

        disegnaVideo();
        if (senza) return;

        // il filtro su tutta l'immagine (o solo sulla metà sinistra, nel confronto)
        ctx.save();
        if (confronta) {
            ctx.beginPath();
            ctx.rect(0, 0, W / 2, H);
            ctx.clip();
        }
        if (lente.contrasto && filtriSupportati) {
            // ambra, verde G15 e oro aumentano un po' il contrasto
            ctx.filter = 'contrast(1.15) saturate(1.1)';
            disegnaVideo();
            ctx.filter = 'none';
        }
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = coloreFiltro(lente.tinta, lente.trasmissione);
        ctx.fillRect(0, 0, W, H);
        ctx.restore();

        // il confronto: una linea al centro
        if (confronta) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
            ctx.fillRect(W / 2 - 1, 0, 2, H);
        }
    }

    function anima() {
        if (visibile && flusso) {
            misura();
            disegna();
        }
        requestAnimationFrame(anima);
    }
    requestAnimationFrame(anima);

    new IntersectionObserver(function(voci) {
        visibile = voci[0].isIntersecting;
    }).observe(opzioni.contenitore);

    return {
        // cambia filtro (una finitura delle lenti del configuratore)
        imposta: function(finitura) {
            lente = datiLente(finitura);
        },
        accendi: async function() {
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                throw new Error('This browser does not allow the camera (it needs https or localhost).');
            }
            flusso = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 } }, audio: false });
            video.srcObject = flusso;
            await video.play();
        },
        spegni: function() {
            if (flusso) {
                flusso.getTracks().forEach(function(t) { t.stop(); });
                flusso = null;
            }
            video.srcObject = null;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        },
        senza: function(valore) { senza = valore; },
        confronta: function(valore) { confronta = valore; }
    };
}
