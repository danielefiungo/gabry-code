# Officina delle invenzioni

**[Gioca](https://danielefiungo.github.io/gabry-code/)**

Un gioco di logica per bambini curiosi, dai 7 anni in su. Si parte da un ponte che fa passare la corrente e si arriva a costruire una macchina che fa uno più uno. Per strada si incontrano diodi e LED, si fa funzionare un luna park e si aprono le scatole: con i transistor si rifanno i pezzi usati all'inizio. Alla fine porte logiche, transistor e pila lavorano insieme nelle grandi macchine, dall'ascensore al razzo.

Funziona nel browser, su computer, tablet e telefono. Non ha pubblicità, account o server: i progressi restano nel browser di chi gioca.

## Installarlo come app

Nella schermata iniziale c'è il pulsante **Installa il gioco**, quando il browser lo permette. Su iPhone e iPad il pulsante spiega come fare a mano: **Condividi**, poi **Aggiungi alla schermata Home**.

Dopo la prima apertura con internet il gioco funziona anche senza rete. Se esce una versione nuova si scarica da sola e compare all'apertura successiva, mai a metà di un livello.

Su iPhone e iPad l'app installata ha una memoria separata da quella di Safari: i progressi fatti nel browser non passano all'app.

## Il quaderno degli appunti

Dalla mappa, il pulsante **Appunti** apre un quaderno a quadretti con una pagina per ogni pezzo: la tabella di verità, il simbolo degli schemi, come è fatto con i ponti e come è fatto dentro, con i transistor. Toccando una riga della tabella o una leva, i disegni cambiano. Le pagine si aprono con le stelle; nell'indice, «Apri tutte le pagine» le mostra tutte.

**Stampa** prepara un foglio A4 per pagina: per avere il PDF, nella finestra di stampa si sceglie «Salva come PDF».

## Provarlo sul computer

Serve [Node.js](https://nodejs.org) 22.12 o più recente.

```sh
npm install
npm run dev
```

Poi apri l'indirizzo che compare nel terminale. Per provarlo da un tablet sulla stessa rete Wi-Fi usa `npm run dev -- --host`.

## Pubblicazione

Ogni `git push` su `main` aggiorna il sito da solo, con GitHub Actions, ma solo se i test passano. Le istruzioni sono in `.github/workflows/pages.yml`.

Dopo una pubblicazione, chi ha già giocato vede ancora la versione di prima per una volta. Lo stesso succede con `npm run preview`; con `npm run dev` no, perché lì la copia per giocare senza rete è spenta.

I PNG delle icone sono fatti a partire da `public/icon.svg`: se la cambi, vanno rifatti. `icon-maskable-512.png` e `apple-touch-icon.png` sono senza angoli arrotondati, perché il ritaglio lo fa il telefono.

Serve una sola impostazione, una volta: in **Settings → Pages**, alla voce **Source**, va scelto **GitHub Actions**.

## Comandi in gioco

| Gesto | Che cosa fa |
| --- | --- |
| Tocca una leva o un ponte | La alza o la abbassa |
| Trascina da un morsetto a un altro | Collega un filo |
| Tocca due morsetti, uno dopo l'altro | Collega un filo |
| Tocca un filo o un pezzo, poi la × | Lo toglie |
| Trascina un pezzo dalla cassetta, o toccalo | Lo mette sul banco |
| Trascina un pezzo già sul banco | Lo sposta; se il posto è occupato si mette accanto |
| **Riordina**, sul telefono dove si costruisce da zero | Rimette in ordine i pezzi senza toccare i collegamenti; Annulla li riporta dov'erano |
| Tocca una bandierina A o B, sul telefono | Mostra il suo filo e la × per toglierlo; trascinata via, lo stacca |
| Tocca una pallina con la lettera | Aggiunge quel filo al quaderno |
| Tocca una prova nella cassetta, sotto il banco | La macchina la fa davvero, e si vede se la lampada si accende |
| Tocca un filo di mezzo, quando il gioco lo chiede | Risponde alla domanda |
| Tocca un diodo o un LED | Lo gira dall'altra parte |
| Tocca un pezzo già messo, dove i posti vuoti sono più di uno | Torna nella cassetta, e se ne prova un altro |
| Tocca un pezzo, nella caccia al guasto | Lo indica come rotto: vale solo se con quelle leve si vede che sbaglia |
| Tasti `A` e `B`, `Ctrl`/`Cmd`+`Z` | Leve, annulla |
| Tasti `C`, `D`… e `1`–`4` | Palline dei fili, prove da scegliere |
| Tocca di nuovo **Prova tutto** mentre la macchina fa le prove | Lo fa finire più in fretta |
| Ingranaggio, poi «Ricomincia il livello» | Riporta alla prima prova del livello; le stelle prese restano |
| Tasto Indietro del browser o del telefono | Dal livello alla mappa, dalla mappa al titolo |

## Com'è fatto

- `src/game`: regole, livelli, simulatore dei circuiti e salvataggio. Non sa niente della grafica.
- `src/game/circuit.ts` tiene insieme porte logiche e componenti veri. Con i componenti più fili possono arrivare allo stesso morsetto, e la corrente può tornare indietro. Porte e componenti possono stare sullo stesso banco: dove serve la pila, leve e porte danno una corrente piccola, che comanda un transistor ma non muove un motore.
- `src/scene`: il banco in 3D, con Three.js. Disegna quello che dice il gioco e gli riporta i gesti. `src/scene/route.ts` cerca la strada dei fili appoggiati sulla breadboard: angoli retti, intorno ai pezzi, mai due correnti diverse una sull'altra; dove si incrociano, un filo scavalca l'altro. Mentre si trascina un pezzo i suoi fili sono curve morbide.
- Gli oggetti che le macchine fanno funzionare sono in `src/scene/objects.ts` (i primi), `rides.ts` (il luna park) e `machines.ts` (le grandi macchine); `things.ts` li mette insieme. Per aggiungerne uno: il nome in `ObjectKind` (`src/game/levels.ts`), il disegno in uno di questi file, e la figura per la mappa in `pictures` (`src/scene/stage.ts`).
- Per non consumare batteria la scena si ridisegna solo quando è cambiato qualcosa (`src/scene/rest.ts`): a riposo 30 volte al secondo, 20 se dopo mezzo minuto senza tocchi scorre solo la corrente, mai dopo cinque minuti. Se ne accorge da sola guardando posizioni, colori e luci di quello che c'è sul banco: un oggetto nuovo non deve fare niente. Chi cambia la scena in un altro modo, per esempio la camera, mette `stale = true` in `stage.ts`.
- `src/ui`: scheda, quaderno, cassetta, pulsanti e mappa, con Svelte. Ogni cosa ha il suo posto: si legge sulla carta (la scheda in alto, il quaderno), si prende dalla cassetta sotto il banco, si preme in basso a destra. L'ultima frase di ogni obiettivo è la mossa da fare, e la scheda la evidenzia da sola. Sul telefono il banco prende più spazio possibile e il quaderno diventa un taccuino piccolo (nella scheda in verticale, in alto a destra in orizzontale): un tocco lo apre in grande sopra il banco, un altro lo chiude. Sul banco libero, da cinque pezzi in su, pezzi e palline si stringono: ci deve stare una macchina di soli NAND.
- Sul telefono, nei livelli con tanti fili (`wide` in `src/game/levels.ts`) e dove si costruisce da zero, il banco è fatto in un altro modo (`band` in `src/scene/layout.ts`): leve e lampadine stanno in una striscia in alto e i pezzi prendono tutta la larghezza; al posto dei fili delle leve ci sono bandierine A e B, e i fili si rivedono per un momento quando si muove la leva. `src/scene/tidy.ts` è il tasto «Riordina»: prova molte disposizioni e tiene quella con meno incroci e fili più corti. Guarda solo i collegamenti che ci sono, quindi non aiuta a trovare la soluzione.
- `src/ui/cues.svelte.ts` fa la regia dei messaggi: prima la stella, poi la risposta sul foglietto, poi l'obiettivo nuovo sulla scheda in alto, poi un richiamo su quello che si può toccare. Se nessuno si muove, il richiamo torna. Che cosa indicare lo decide `turn`, in `src/game/game.svelte.ts`.
- `src/notes`: il quaderno degli appunti. `pages.ts` ha i testi e dice con quale stella si apre ogni pagina; `plans.ts` gli schemi, calcolati con lo stesso simulatore del gioco, così il disegno e la tabella non possono contraddirsi; `sketches.ts` gli altri disegni; `pencil.ts` è la matita. Le misure delle pagine sono in `src/ui/Sheet.svelte`: se una pagina si allunga, va controllato che stia ancora in un foglio A4.
- `src/audio`: musica ed effetti, creati dal browser senza file audio. `songs.ts` ha gli spartiti, scritti nota per nota, e `music.ts` è il suonatore. `moments.ts` decide che cosa si sente: la canzone cambia solo da un capitolo all'altro (la mappa non la interrompe), e chi resta a lungo in un capitolo ne sente altre. Durante una domanda o una prova cambia soltanto il ritmo: la melodia non si ferma. Un capitolo nuovo va aggiunto a `CHAPTER`, in `moments.ts`: se manca, un test lo segnala. Le tonalità restano vicine a Do, perché gli effetti suonano in Do.
- `public`: icone, `manifest.webmanifest` (nome, colori e icone dell'app installata) e `sw.js`, che tiene una copia del gioco per usarlo senza rete. La parte nel gioco è in `src/pwa.svelte.ts`.
- `tests`: giocano tutti i livelli dall'inizio alla fine. Si lanciano con `npm test`.

I testi e i livelli sono in `src/game/levels.ts`: si cambiano senza toccare il resto. Le stelle si salvano per posizione: se cambi l'ordine o il numero di quelle di un livello, aggiungi il passaggio in `src/game/save.ts`, altrimenti chi ha già giocato le perde.

Caratteri [Lexend](https://www.lexend.com) e Patrick Hand, licenza SIL Open Font.
