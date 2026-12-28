# Il vaso di Vasco dentro un altro gioco: protocollo versione 1

Il gioco si apre in un `iframe` dello stesso sito, con `index.html#incorporato`. I messaggi passano con `postMessage` e hanno sempre `type` e `version: 1`. Ognuno dei due controlla origine e mittente. È lo stesso schema di Top-Pet, con il prefisso `flower-shop:`.

## Dal gioco alla città

| `type` | Contenuto | Quando |
|---|---|---|
| `flower-shop:ready` | `catalog`: `seeds`, `plants` (elenchi di id) | è pronto; si ripete ogni 500 ms finché non riceve `open` |
| `flower-shop:state` | `state` | a ogni cambiamento, al massimo ogni 400 ms |
| `flower-shop:close` | `state` finale | si torna in città: togliere l'`iframe` |
| `flower-shop:error` | `code`: `version`, `open`, `state` | richiesta non valida |

## Dalla città al gioco

| `type` | Contenuto |
|---|---|
| `flower-shop:open` | `state` (o `null`), `seeds` (obbligatorio, anche vuoto), `sound`, `reducedMotion` |
| `flower-shop:key` | `key`: `ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight`, `a`, `b`; `down`: premuto o rilasciato |
| `flower-shop:pause` | `on` |
| `flower-shop:close` | chiede di salvare e chiudere |

## Regole

- `seeds` è l'elenco di **tutti** i semi regalati finora dalla città. Quelli già trovati e quelli sconosciuti vengono ignorati, quindi un seme arriva una volta sola.
- La città non regala mai i semi delle gite: `mushroom`, `dandelion`, `waterlily`, `carrot`, `blueberry`.
- Chi ospita conserva `state` così com'è e legge solo `garden`, `potStyles` e `foundSeeds`. In questa modalità il gioco non usa mai `localStorage`.
- Uno stato rovinato viene corretto: il gioco si apre comunque. Una crescita interrotta a metà riparte da ferma.
- Il suono lo decide la città: il pulsante del suono nel gioco non si vede.
- `b` chiude schede, gite ed erbario, ma non esce dal gioco. Si esce con "Torna in città" o con `flower-shop:close`.
- Gli identificativi non si rinominano e non si riusano.

Identificativi attuali:

- **semi del negozio:** `sunflower`, `cactus` (il gioco comincia con questi due), `strawberry`, `tulip`, `cotton`, `bellflower`, `pumpkin`, `pineapple`, `lavender`, `clover`
- **vasi (`potStyles`):** `null` (classico), `forest`, `park`, `river`, `countryside`, `mountain`
- **piante:** elenco `catalog.plants`, 120

## Copiarlo in Top Pop Ville

Dalla cartella `top-pop`:

```
node ../fiori/integrazione/sync-flower-shop.mjs
```

| Percorso creato | Contenuto |
|---|---|
| `public/flower-shop/` | il gioco, con `VERSION.json` |
| `public/flower-shop/flowers/<id>.svg` | le 120 piante, 400x488, sfondo trasparente, gambo che arriva al bordo in basso |
| `src/flower-shop/flower-shop-bridge.ts` | il ponte con i tipi: `openFlowerShop`, `isFlowerShopState`, `flowerImageUrl` |

Lo script si ferma se in `fiori` ci sono modifiche non salvate in git.

## Provarlo

Dalla cartella `fiori`: `npx serve .`, poi aprire `/integrazione/prova`. Simula la casetta di Fiorenza, i semi regalati, le misure dello schermo e i tasti della console.
