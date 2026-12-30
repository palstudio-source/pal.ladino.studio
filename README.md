# pal.ladino.studio

Sito portfolio di Federico Palladino.

## Pagine

| File | Pagina |
|---|---|
| `index.html` | Home: logo animato, progetti, contatti |
| `profile.html` | Profile |
| `passion.html` | Passion, con luogo e coordinate di ogni foto |
| `beecon.html` | Progetto beecon |
| `binni.html` | Progetto binni |
| `tuff.html` | Progetto TUFF |
| `sg-01.html` | Progetto SG-01: modellazione in Rhino, racconto 3D, colori e prova virtuale |
| `chrysolithos.html` | Progetto Chrysolíthos |

## Cartelle

- `css/main.css`: Bootstrap Grid 5.3.3 (solo la griglia)
- `css/style.css`: lo stile del sito (colori, font, misure dei testi, menu, footer)
- `js/sg01/`: le parti interattive della pagina SG-01, riprese dal sito del workshop (luce.js, collezione.js, lenti.js, prova.js), tradotte in inglese
- `js/sg01/sg01.bundle.js`: tutto il 3D di SG-01 (i 4 file qui sopra + three.js 0.170, licenza MIT) in un unico file normale: è quello che usa la pagina
- `assets/models/sg-01.js`: il modello 3D degli occhiali SG-01 dentro un file JavaScript
- `js/main.js`: favicon che cambia quando cambi scheda, foto che compaiono mentre scorri, video che partono quando sono visibili
- `assets/img/`: foto in formato `.webp`, lato lungo massimo 2400 px
- `assets/video/`: video in formato `.mp4`
- `assets/fonts/`: font Inter
- `assets/favicon/`: icone della scheda (gruppo / figura singola, nere e bianche)

## Video

- `home-logo-intro.mp4`: intro del logo (l'omino singolo che diventa il gruppo), parte una volta.
- `home-logo.mp4`: loop del gruppo che gira, all'infinito dopo l'intro.
- `tuff-stopmotion.mp4`: TUFF sfogliato, nella home e nella pagina TUFF.
- `chry-cover.mp4`: proiezione sulla cupola, copertina di Chrysolíthos e card nella home; `chry-13`, `chry-17`, `chry-18`: video nella galleria.
- `beecon-02b.mp4`: colata della cera, nella pagina beecon.

Tutti i video sono muti e in H.264, così partono da soli in tutti i browser.

I video partono da soli appena compaiono sullo schermo. Il logo animato gira all'infinito e riparte dall'inizio quando ricarichi la pagina.

Tutte le pagine, compresa SG-01 con il 3D, si aprono anche con un doppio clic sull'HTML. La prova virtuale scarica il riconoscimento del viso da Google (MediaPipe) solo quando premi "Turn on the camera".

## Se modifichi il 3D di SG-01

La pagina usa `js/sg01/sg01.bundle.js`. Se cambi `luce.js`, `collezione.js`, `lenti.js` o `prova.js`,
rigenera il bundle dal terminale di VS Code, nella cartella del sito:

    npm i three@0.170.0 esbuild
    npx esbuild js/sg01/luce.js --bundle --format=iife --minify --outfile=js/sg01/sg01.bundle.js
