# Civico7 · Gestionale Pizzeria

Gestionale web che uso ogni giorno nella mia pizzeria: prende le comande al tavolo, al banco, per il ritiro e per la consegna, le stampa in cucina e in sala sulle stampanti termiche di rete e tiene sotto controllo forno, consegne e magazzino bibite. Funziona da telefono, tablet e PC.

![Il gestionale su PC, tablet e telefono](docs/screenshots/vetrina.png)

> Progetto mostrato a scopo di portfolio. **Tutti i diritti riservati**: vedi [LICENSE](LICENSE).
> Gli screenshot usano dati di prova; nessun dato reale di clienti.

## Cosa fa

- **Comande in pochi tocchi**: tavolo, banco, ritiro o consegna; tavolo e coperti a pulsanti; prodotti a griglia per categoria con ricerca; extra, "senza" e note per riga. Lo stesso extra si applica in un colpo a più pizze uguali.
- **Stampa automatica in cucina e in sala** su stampanti Epson ESC/POS di rete, tramite un agente Windows che legge una coda Firestore con lease e nuovi tentativi. Quando modifico un ordine, la cucina riceve solo la **variazione** (aggiunto/tolto/cambiato) con il totale aggiornato e la sala solo l'**aggiunta**.
- **Carico forno per fascia oraria** (18-19 … 22-23): conta pizze, ripieni, panuozzi e polli di tavoli, banco, ritiri e consegne, con avviso quando ci si avvicina al limite. È un promemoria e non blocca mai una comanda.
- **Consegne**: elenco per orario, stato "da consegnare / in giro / consegnata", riepilogo per il rider con scorrimento interno.
- **Magazzino bibite**: carico e scarico a pezzi o a casse; ogni vendita scala la giacenza nella stessa transazione dell'ordine, il prodotto va in "esaurito" da solo a zero, con soglie di scorta colorate.
- **Menu gestito dal pannello**: categorie, prodotti, prezzi ed extra modificabili senza toccare il codice, con versione che invalida le cache.
- **Storico e incassi** per giornata, sconti e convenzioni (solo amministratore).
- **Funziona anche con rete instabile**: PWA con service worker, bozza della comanda salvata in locale e banner online/offline.

## Ruoli e sicurezza

| Ruolo | Cosa vede |
| --- | --- |
| Amministratore | Tutto, compresi storico e incassi |
| Sala (camerieri) | Comande, tavoli, menu e magazzino; niente storico e niente totali in denaro |
| Rider | Solo le consegne e il loro totale |

- Login con Firebase Auth e **cookie di sessione** verificato lato server; ogni pagina protetta è servita solo dopo il controllo del ruolo.
- Ogni endpoint verifica da solo i permessi (l'SDK Admin bypassa le regole Firestore) e le scritture richiedono la stessa origine.
- **Content Security Policy** rigida: niente script inline né CDN esterni; nessun `innerHTML` con dati non escapati.

## Screenshot

| | Telefono | Tablet | PC |
| --- | --- | --- | --- |
| Home | <img src="docs/screenshots/telefono-home.png" width="160"> | <img src="docs/screenshots/tablet-home.png" width="260"> | <img src="docs/screenshots/pc-home.png" width="300"> |
| Nuova comanda | <img src="docs/screenshots/telefono-ordini.png" width="160"> | <img src="docs/screenshots/tablet-ordini.png" width="260"> | <img src="docs/screenshots/pc-ordini.png" width="300"> |
| Tavoli | <img src="docs/screenshots/telefono-tavoli.png" width="160"> | <img src="docs/screenshots/tablet-tavoli.png" width="260"> | <img src="docs/screenshots/pc-tavoli.png" width="300"> |
| Consegne | <img src="docs/screenshots/telefono-consegne.png" width="160"> | <img src="docs/screenshots/tablet-consegne.png" width="260"> | <img src="docs/screenshots/pc-consegne.png" width="300"> |
| Magazzino | <img src="docs/screenshots/telefono-magazzino.png" width="160"> | <img src="docs/screenshots/tablet-magazzino.png" width="260"> | <img src="docs/screenshots/pc-magazzino.png" width="300"> |
| Tutti gli ordini | <img src="docs/screenshots/telefono-gestionale.png" width="160"> | <img src="docs/screenshots/tablet-gestionale.png" width="260"> | <img src="docs/screenshots/pc-gestionale.png" width="300"> |

## Tecnologie

- **Backend**: Node.js 22 su Vercel (una funzione serverless che instrada gli endpoint verso handler condivisi), Firebase Auth e Cloud Firestore con transazioni.
- **Frontend**: HTML, CSS e JavaScript vanilla, senza framework; PWA con service worker, asset versionati e minificati con esbuild in fase di build.
- **Stampa**: agente Node.js su Windows che invia comandi ESC/POS via TCP 9100, con supervisore e installazione automatica come servizio.
- **Qualità**: 548 test automatici con `node:test`, ESLint, controllo sintattico di tutti i file.
- **Legacy**: la prima versione era in Spring Boot / Java con SQLite; resta nel repository come storia del progetto e per i test di compatibilità del menu.

## Architettura

```
Telefono / Tablet / PC  ──HTTPS──▶  Vercel (api/router.js → lib/handlers/*)
                                         │
                                         ▼
                                  Firebase Auth + Firestore
                                         ▲
                                         │ coda stampe (lease)
PC della pizzeria: agente di stampa ─────┘──TCP 9100──▶ Stampanti Cucina / Sala
```

## Struttura

```
api/                      funzione Vercel unica
lib/handlers/             endpoint (ordini, menu, consegne, magazzino, stampa, auth, ...)
lib/                      logica condivisa: ordini, totali, variazioni, forno, magazzino
scripts/                  build, agente di stampa, script di amministrazione
src/main/resources/static interfaccia (HTML/CSS/JS)
tests-node/               test automatici
src/main/java             versione legacy Spring Boot
```

## Numeri

- circa 21.000 righe di interfaccia, 6.000 di backend e script, 16.000 di test
- 12 pagine, 17 endpoint, 548 test

---

© 2026 · Tutti i diritti riservati. Il codice è pubblicato solo per essere consultato.
