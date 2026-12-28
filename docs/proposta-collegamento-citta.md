# Il vaso di Vasco in Top Pop Ville: proposta di collegamento

27 dicembre 2026, aggiornata il 28. La parte del gioco è fatta: vale il protocollo in `integrazione/PROTOCOLLO.md`. Nella città da qui non è stato cambiato niente.

Il gioco dei fiori entra in città nello stesso modo di Top-Pet: resta un gioco a sé, si apre a tutto schermo sopra la città e, quando si chiude, la città ritrova il giocatore dov'era.

## Che cosa vede il bambino

1. Entra nella casetta di Fiorenza, che si apre come il parco. Sul banco da lavoro c'è Vasco: lo tocca e parte il gioco.
2. Pianta, incrocia e sistema i sei vasi del giardino.
3. Preme "Torna in città".
4. Davanti alla casetta di Fiorenza ci sono sei vasi. Dentro ci sono i fiori che ha scelto, disegnati in 2D proprio come nel gioco.
5. In giro per la città, o alla fine di una storia, può ricevere un seme. Quando torna da Vasco trova la scheda "Un regalo!".

Fiorenza sta in città, accanto alla porta del negozio. Oggi la sua scheda la fa comparire solo durante una storia: andrebbe resa presente di giorno. Vasco sta dentro la casetta, sul banco da lavoro: serve quindi anche lui in città.

## Che cosa manca prima di cominciare

- **Il sì di Mara.** Nelle note della città l'incrocio dei fiori è un'idea "non ancora approvata".
- **La chiusura della F2**, che è in corso.
- **Top-Pet già collegato.** È il primo gioco ospite: i fiori riusano la stessa strada.

## Decisioni da prendere

| Domanda | La mia proposta |
|---|---|
| Quando si apre il negozio? | Alla fine della storia breve "Il girasole testardo", già proposta nelle note. Prima, il negozio mostra le sue frasi come adesso. |
| Che cosa regala quella storia? | I due semi con cui il gioco comincia già: girasole e cactus. |
| Quanti altri semi dà la città? | Due, come premio di storie o nascosti in giro. Gli altri si trovano nel gioco. I cinque semi delle gite (fungo, soffione, ninfea, carota, mirtillo) la città non li regala mai: si trovano solo in gita. |
| E se il bambino ha già quel seme? | La città ne regala uno che gli manca, tra i sei del negozio. Se li ha tutti, Fiorenza lo ringrazia con una frase. |
| Dove si vede la raccolta? | Solo nell'erbario del gioco. Le note proponevano una pagina dell'album: sarebbe un doppione. |
| Le piante vanno anche in casa? | Non subito. Prima i sei vasi davanti alla casetta di Fiorenza, poi si vede. |
| Il nome Fiorenza? | Confermarlo: nella città è ancora segnato come provvisorio. |

## Come funziona il collegamento

*Da qui in poi è la parte tecnica.*

La città apre il gioco in un iframe della stessa origine, `flower-shop/index.html#incorporato`. I due si parlano con `postMessage`. Ogni messaggio ha `type` e `version: 1`, e chi lo riceve controlla origine e mittente. È il protocollo di Top-Pet con il prefisso `flower-shop:`.

**Dal gioco alla città**

| Messaggio | Contenuto | Quando |
|---|---|---|
| `ready` | `catalog`: id di semi e piante | All'avvio, ripetuto finché arriva `open` |
| `state` | `state` | A ogni cambiamento, al massimo ogni 400 ms |
| `close` | `state` finale | Il bambino esce, o la città lo ha chiesto |
| `error` | `code`: `version`, `open`, `state` | Qualcosa non va |

**Dalla città al gioco**

| Messaggio | Contenuto | Quando |
|---|---|---|
| `open` | `state` o `null`, `seeds`, `sound`, `reducedMotion` | Una volta, dopo `ready` |
| `key` | `key`, `down` | Tasti della console: croce, A e B |
| `pause` | `on` | La città copre il gioco o va in secondo piano |
| `close` | niente | La città vuole chiudere; dopo un secondo toglie comunque l'iframe |

### I semi regalati

`seeds` è l'elenco di **tutti** i semi regalati finora dalla città, non solo degli ultimi. Il gioco chiama `giveSeed` per ognuno, e `giveSeed` ignora già quelli trovati. Così un seme non si perde e non arriva due volte, anche se il gioco si chiude male. Non serve un messaggio di conferma.

### I salvataggi

La città è l'unica a salvare, dentro `top-pop:save`. Aggiunge un campo:

```ts
flowerShop: { state: FlowerShopState | null; seeds: string[] }
```

- `state` appartiene al gioco: la città lo conserva com'è e legge solo `garden`, `potStyles` e `foundSeeds`.
- `seeds` appartiene alla città.
- La città oggi scarta i campi che non conosce, e un campo obbligatorio mancante rende nullo il salvataggio. Quindi il campo va aggiunto insieme a `newGame()`, a `validate.ts` e a un passaggio dalla versione 1 alla 2 in `migrate.ts`, dove l'elenco dei passaggi è pronto ma ancora vuoto. Se Top-Pet avrà già portato i salvataggi alla versione 2, i fiori useranno la successiva.
- Uno stato dei fiori rovinato non deve mai far perdere i progressi della città: in quel caso diventa `null`.
- Gli id di semi e piante non si rinominano e non si riusano.

### I vasi in città

`garden` è un elenco di sei posti, ognuno con l'id di una pianta o `null`. I fiori restano in 2D: ogni pianta è una figurina piatta con lo sfondo trasparente, infilata nel vaso e sempre girata verso chi guarda. Non serve modellare nessuna pianta in 3D. Lo script di copia esporta dal gioco un'immagine per ognuna delle 120 piante, `flowers/<id>.svg`, e la città carica solo quelle nei vasi. Un id sconosciuto, o un'immagine che manca, lascia il vaso vuoto.

`potStyles` ha gli stessi sei posti e dice che vaso c'è in ognuno: `null` è il vaso classico, gli altri si vincono nelle gite. Sono `forest` (tronco), `park` (palla), `river` (barchetta), `countryside` (secchio) e `mountain` (scarpone). In 3D si fanno solo questi sei vasi. Uno stile sconosciuto diventa il vaso classico.

La velocità con i sei vasi va misurata sul telefono prima di decidere, come dicono già le note della città.

### Le due versioni sul sito

Sul sito il gioco si presenta come gli altri, con i pulsanti "Telefono" e "Console". Le cornici riprendono quelle di Top-Pet e Top Pop Ville e stanno nella pagina del sito, in `site/frame.js`. Il gioco in sé non ne contiene e si adatta allo schermo che riceve, quindi in città arriva senza cornice.

| Versione | Schermo del gioco | Disposizione |
|---|---|---|
| Console | Orizzontale 16:10, da 598x374 a 1430x894 e oltre | Scena a sinistra e semi a destra. Sopra i 700 px di altezza, con almeno 1000 px di larghezza, l'erbario resta aperto di lato. |
| Telefono | Verticale, da 281x574 a 421x860 | Scena sopra, semi sotto, schede in basso. |

Un limite: con una finestra del computer alta solo 560 px la cornice del telefono è larga 237 px, troppo poco per cinque semi per riga facili da toccare. Per questo "Telefono" c'è solo da 650 px di altezza in su; sotto quella misura compare la console.

## Il lavoro

**Nel gioco dei fiori: fatto il 28 dicembre 2026**

1. Modalità incorporata: messaggi, pulsante "Torna in città", suoni e movimento ridotto decisi dalla città.
2. Un avviso a ogni cambiamento di stato.
3. Controllo dello stato ricevuto: i pezzi rovinati si correggono, e un gioco chiuso a metà crescita riparte da fermo.
4. Tasti della console: arrivano con i messaggi `key`. A preme il pulsante scelto, B torna indietro.
5. Caratteri dentro il gioco, senza Google Fonts.
6. Ponte `flower-shop-bridge.ts` e script di copia, sul modello di quelli di Top-Pet. Lo script esporta anche le 120 immagini dei fiori.

**In città, dopo il sì**

1. Copia del gioco in `public/flower-shop`, con `garden.jpg` accanto alla pagina, disponibile anche senza rete.
2. Nuovo campo nel salvataggio, con prova sui salvataggi vecchi.
3. La casetta che si apre, con il banco e Vasco. Toccare Vasco apre il gioco. Oggi `use-visits.ts` conosce tre esiti: storia, ingresso in un luogo, frase. Il gioco ospite è il quarto. Intanto il 3D si ferma.
4. Storia "Il girasole testardo" e semi regalati.
5. I sei vasi davanti alla casetta di Fiorenza, con i fiori in 2D.

I primi tre passi bastano per giocare dalla città. Storia e vasi possono arrivare dopo, uno alla volta.

## Quando è finito

- Un salvataggio vecchio della città si apre senza perdere niente.
- Un seme regalato arriva una volta sola, anche chiudendo e riaprendo.
- Le piante messe nei vasi si vedono in città dopo la chiusura e dopo aver ricaricato la pagina.
- Chiudere a metà di un incrocio non blocca il gioco.
- Funziona senza rete, al tocco, con la tastiera e con i tasti della console.
- Sul telefono la città resta fluida con i sei vasi pieni.

## Da dove vengono le informazioni

**Letto nei file, il 27 dicembre 2026:** salvataggi, visite, schede del fioraio e di Fiorenza e note di Top Pop Ville (commit `12c2a3d`); protocollo, ponte e script di Top-Pet; codice del gioco dei fiori.

**Provato il 28 dicembre 2026** con una città finta (`integrazione/prova.html`): apertura, chiusura, semi regalati, stato rovinato, tasti, pausa, movimento ridotto, misure da console e da telefono.

**Non provato:** la città vera, il ponte `flower-shop-bridge.ts` in funzione (controllati solo i tipi), un telefono vero, il gioco senza rete.
