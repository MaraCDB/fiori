# Il vaso di Vasco

Pianta i semi, incrocia le piante e scopri fiori nuovi. Per bambini dai 7 anni che sanno leggere. Il nome è provvisorio.

Indirizzo: https://lab.maramelchiori.it/fiori/

## Struttura

| Percorso | Contenuto |
|---|---|
| `site/index.html` | tutto il gioco: pagina, stili, disegni e codice |
| `site/frame.js` | cornici Console e Telefono, comandi della console, posto del bottone "Torna al Lab" |
| `site/embed.js` | modalità incorporata: il gioco aperto dentro Top Pop Ville |
| `site/logo.webp` | logo della schermata iniziale, copia di `assets/logo-card.webp` |
| `site/garden.jpg` | prato dietro ai vasi del giardino, immagine fornita da chi cura il progetto |
| `site/font/` | Bagel Fat One e Lexend, licenza SIL Open Font License 1.1 |
| `assets/logo-card.webp` | logo con la scritta per lo scaffale del Lab |
| `assets/logo-card.html` | disegno del logo: si modifica qui, poi si fotografa a 640x640 con sfondo trasparente |
| `docs/proposta-collegamento-citta.md` | progetto del collegamento con Top Pop Ville: la parte del gioco è fatta, quella della città no |
| `integrazione/` | protocollo, ponte, script di copia e pagina di prova per Top Pop Ville |
| `test/` | prove del salvataggio, delle cornici e della modalità incorporata |
| `publish.json` | scheda per lo scaffale del Lab |

È un sito statico, senza build né dipendenze. Nessun account, nessuna pubblicità, nessun dato inviato.

I progressi si salvano da soli nel browser (`localStorage`, chiave `fiori.v1`) e restano su quel dispositivo. Il gioco si apre su una schermata iniziale con il logo, da cui si continua o si cancellano i progressi, dopo una conferma. Ci si torna toccando il titolo in alto. Dentro Top Pop Ville questa schermata non c'è.

Un gioco che ospita questo non chiama `keepProgress()` e salva lui lo stato.

Sul computer il gioco sta dentro una cornice, come Top-Pet e Top Pop Ville: Telefono o Console, a scelta (chiave `fiori.frame`). Con una finestra più bassa di 650 px o più stretta di 1120 px la cornice si sceglie da sola. Sui dispositivi a tocco non c'è cornice e "Torna al Lab" sta nella barra in alto. Dentro un altro sito, in un iframe, la cornice non compare.

Il pulsante "Schermo intero" sta in alto a destra in ogni schermata e sparisce quando il gioco è a schermo intero. Non compare se il browser non lo permette (di solito iPhone), nel gioco installato e dentro un altro sito.

## Provarlo in locale

```
npx serve site
```

Per provarlo dentro una città finta: `npx serve .`, poi aprire `/integrazione/prova`.

## Prove automatiche

```
node --test
```

## Pubblicare

Ogni push su `main` va online da solo in circa 2 minuti. Per togliere l'etichetta "in sviluppo" dallo scaffale: `"inDevelopment": false` in `publish.json`.
