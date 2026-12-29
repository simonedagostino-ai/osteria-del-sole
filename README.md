# Osteria del Sole — sito statico a pagina unica

Sito statico del ristorante Osteria del Sole. Solo HTML, CSS e JavaScript, una pagina con sezioni e menu a scorrimento.
La struttura, i font, gli effetti e le parti statiche vengono dal sito del ristorante Lumière (repository `simonedagostino-ai/LUMIERE`), adattati all'Osteria del Sole con testi, piatti, foto e palette nero/oro.

Dell'Osteria restano la galleria a due file di foto che scorrono con la pagina, la scia di scintille oro del cursore, i pulsanti nero/oro e i modelli 3D dei piatti.
Non ci sono parti che richiedono un backend: niente pannello di gestione, niente API, niente login, niente database.
I moduli di prenotazione e contatti compongono un'email nel browser e la mostrano in anteprima: l'email parte solo se il cliente la invia dal proprio Gmail.

Repository GitHub: `https://github.com/simonedagostino-ai/osteria-del-sole`

## Struttura

```text
ristorante/                 <- radice del sito (nel repo GitHub: radice del repo)
├── index.html              <- unica pagina: hero, esperienza, chef con piatti 3D, menu, bar 3D, galleria, prenota, recensioni, contatti
├── config.js               <- percorso dei contenuti (/assets/data/content.json)
├── sw.js                   <- service worker: sito disponibile anche offline
├── manifest.webmanifest    <- installazione come app (PWA)
├── offline.html            <- pagina mostrata senza connessione
├── robots.txt
├── _headers                <- regole di cache e sicurezza per Cloudflare Pages
├── icons/                  <- icone PWA (192, 512, maskable 512, apple-touch-icon)
├── models/                 <- modelli 3D dei piatti (pasta-plate, tiramisu-real, wine-glass, wine-bottle)
├── assets/
│   ├── css/site.css        <- tutti gli stili (palette nero/oro, tipografia, animazioni, responsive)
│   ├── data/content.json   <- testi, orari, categorie, piatti, galleria, esperienze, recensioni
│   └── js/
│       ├── app.js          <- navigazione, animazioni, menu, 3D, galleria, chef, scia del cursore, prenotazione, contatti, orari
│       ├── scene-3d.js     <- scena 3D dei piatti con i modelli .glb (Three.js, caricata solo quando serve)
│       ├── content.js      <- carica content.json e aggiorna i contenuti
│       ├── email.js        <- compone l'email di prenotazione e di contatto
│       ├── drink-model.js  <- modello 3D degli aperitivi (Three.js)
│       ├── pwa.js          <- service worker, avviso di aggiornamento, invito all'installazione
│       ├── chatbot.js      <- assistente informativo locale
│       └── chatbot-config.js <- risposte e domande rapide dell'assistente
├── fonts/                  <- font locali: Cormorant Garamond (normale e corsivo) e Jost
└── images/                 <- foto del sito (originali)
```

## Cosa arriva da Lumière

- Font: **Cormorant Garamond** (peso variabile 300-700, normale e corsivo) per i titoli e **Jost** (peso variabile 100-900) per i testi, ospitati in locale in `fonts/`.
- Struttura della pagina: nav fissa con menu mobile, hero con anelli 3D WebGL e particelle, tre valori, schede esperienza con inclinazione 3D, menu a schede con scheda piatto, Bar 3D con quattro aperitivi, prenotazione con email pronta, recensioni a carosello, contatti con mappa stilizzata e modulo, orari interattivi, footer, assistente informativo locale.
- Parti statiche PWA: manifest, icone, pagina offline, service worker e avviso di aggiornamento.
- Effetti: inclinazione delle schede, bottoni magnetici, rivelazioni allo scorrimento, contatori, barra di progresso.

## Cosa resta dell'Osteria del Sole

- **Sezione Chef**: foto di Marco Bianchi in una colonna che resta in vista mentre si scorre; a destra biografia, punti forti e citazione. La foto si muove con un effetto di parallasse.
- **Piatti in 3D**: nella sezione Chef ci sono i modelli 3D del sito precedente (pasta, tiramisù, vino) con i pulsanti Pasta, Tiramisù, Vino, Rotazione e Vista iniziale. Trascina per ruotare, rotellina o dita per lo zoom. Modelli in `models/`, crediti in `models/CREDITS.md`.
- **Pulsanti**: stile nero/oro del sito precedente (riflesso metallico, bordo oro, riempimento oro al passaggio) con il font Jost del sito attuale.
- **Galleria a due file**: 15 foto in due file orizzontali sfalsate, una spostata a destra e una a sinistra, che scorrono in direzioni opposte mentre si scorre la pagina. Clic su una foto: si apre il visore a schermo intero con frecce, swipe, tasti freccia e Esc.
- **Scia del cursore**: piccole scintille oro che seguono il puntatore (solo su computer con mouse, disattivata con "riduci movimento").
- Contenuti: 19 piatti in 6 categorie, 15 foto in galleria, 3 esperienze, 4 recensioni di esempio, orari, contatti e testi.
- Palette: `#080808`, `#111111`, `#D4AF37`, `#F5D76E`, `#8C6B20`, `#F4F0E6`.

## Sezioni

| Voce menu | Sezione (`id`) |
|---|---|
| Logo / Home | `#home` |
| Esperienza | `#esperienza` |
| Chef | `#chef` |
| Menu | `#menu` |
| Bar 3D | `#bar` |
| Galleria | `#galleria` |
| Prenota un tavolo (bottone) | `#prenota` |
| Recensioni | `#recensioni` |
| Contatti | `#contatti` |

## Modificare i contenuti

- Testi, orari, telefono, email, indirizzo, categorie, piatti, galleria, esperienze e recensioni stanno in `assets/data/content.json`.
- Dopo una modifica, aumenta `version` e aggiorna `updated_at` in `content.json`.
- Se cambi CSS o JS, aumenta `?v=N` nei link di `index.html` e in `sw.js` aumenta `BUILD` (così il service worker aggiorna la copia in cache).
- L'assistente informativo si personalizza in `assets/js/chatbot-config.js`.

## Preview in locale

Dalla cartella `ristorante/` (Git Bash su Windows):

```bash
cd ristorante
python -m http.server 8080 --bind 127.0.0.1
```

Poi apri il browser su **http://127.0.0.1:8080**.

## Pubblicare con Gestionale Siti / Cloudflare Pages

1. Il repository GitHub contiene già i file nella radice: `index.html`, `config.js`, `sw.js`, `manifest.webmanifest`, `offline.html`, `robots.txt`, `_headers`, `assets/`, `fonts/`, `images/`, `icons/`.
2. Nel Gestionale crea un sito nuovo, collega il repository `osteria-del-sole` e pubblica.

## Dati da sostituire prima di andare online

- Nome, indirizzo (`Via Roma 12`), telefono (`02 1234 5678`), email (`info@osteriadelsole.it`), orari, prezzi, descrizioni, recensioni e fotografie sono segnaposto.
- Dopo la pubblicazione, aggiorna `og:image` in `index.html` con l'indirizzo completo del sito.
- Le recensioni sono di esempio: nomi e volti sono di fantasia.

## Crediti

- Foto: immagini Pexels (licenza Pexels) e Unsplash (licenza Unsplash) già presenti nel sito e nel repository Lumière.
- Font: Cormorant Garamond e Jost (SIL Open Font License).
- Three.js: caricato da CDN (serve internet per gli effetti 3D; il resto del sito funziona anche senza).
