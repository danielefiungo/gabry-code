# Officina delle invenzioni

**[Gioca](https://danielefiungo.github.io/gabry-code/)**

Un gioco di logica per bambini curiosi, dai 7 anni in su. Si parte da un ponte che fa passare la corrente e si arriva a costruire una macchina che fa uno più uno. Per strada si incontrano diodi e LED, si fa funzionare un luna park e si aprono le scatole: con i transistor si rifanno i pezzi usati all'inizio. Alla fine porte logiche, transistor e pila lavorano insieme nelle grandi macchine, dall'ascensore al razzo.

Funziona nel browser, su computer, tablet e telefono. Non ha pubblicità, account o server: i progressi restano nel browser di chi gioca.

## Installarlo come app

Nella schermata iniziale c'è il pulsante **Installa il gioco**, quando il browser lo permette. Su iPhone e iPad il pulsante spiega come fare a mano: **Condividi**, poi **Aggiungi alla schermata Home**.

Dopo la prima apertura con internet il gioco funziona anche senza rete. Se esce una versione nuova si scarica da sola e compare all'apertura successiva, mai a metà di un livello.

Su iPhone e iPad l'app installata ha una memoria separata da quella di Safari: i progressi fatti nel browser non passano all'app.

## Il quaderno degli appunti

Dalla mappa, il pulsante **Appunti** apre un quaderno a quadretti con una pagina per ogni pezzo: la tabella di verità, il simbolo degli schemi, come è fatto con i ponti e come è fatto dentro, con i transistor. Dopo il razzo le pagine spiegano le idee dei capitoli nuovi: i numeri binari, le somme, la memoria, il tempo, gli indirizzi, il programma. Toccando una riga della tabella, una leva o un pulsante, i disegni cambiano. Le pagine si aprono con le stelle; nell'indice, «Apri tutte le pagine» le mostra tutte.

Quattro pagine insegnano tecniche invece di pezzi: dalla tabella alla macchina (un AND per ogni riga con 1, poi un OR), le regole di Boole, dal numero alle leve (con le dita e con le carte che indovinano), e le macchine furbe, cioè i circuiti particolari già risolti. Gli esempi sono di livelli già fatti o inventati: una pagina non mostra mai la soluzione di un livello che viene dopo.

Quando la stella apre una pagina su una cosa che esiste davvero, il pulsante «Apri il premio» mostra un foglio con il suo vero nome e con un posto dove si trova nella vita vera: la porta AND, i numeri binari, il flip-flop, la RAM. I premi sono 26: li hanno tutte le pagine che si aprono con una stella, tranne il ripasso e quelle che rileggono un livello. Da lì si va alla pagina o avanti. Il foglio non arriva mai in mezzo a una scoperta: nei livelli «scopri» aspetta la fine, e la luce delle scale va prima rimontata, perché la sua pagina mostra i fili. Finché la pagina non è stata aperta, sulla mappa il pulsante Appunti dice «nuova pagina!», e il premio torna se si rigioca il livello.

Sette pagine rileggono un livello di esempio, un passo alla volta: la macchina, i passi raccontati a parole, la tabella o la storia, e un biglietto giallo con una curiosità. Un'altra risponde alla domanda che fanno in tanti davanti al NOT: se la leva è giù, da dove viene la corrente? Queste pagine non hanno un premio: si aprono con un pulsante in più quando il livello è finito, e si possono rileggere quando si vuole.

In fondo ci sono dieci pagine da portare sul tavolo, due per ogni circuito: AND e OR con due pulsanti, un NOT, un NAND, un allarme che ricorda e due luci che lampeggiano. A sinistra si legge che cosa comprare e come gira la corrente, a destra dove va ogni pezzo sulla breadboard, che cosa guardare se non funziona e come si salda, con un adulto accanto. Si aprono con la stella che insegna la stessa macchina nel gioco.

**Stampa** prepara un foglio A4 per pagina: per avere il PDF, nella finestra di stampa si sceglie «Salva come PDF».

## Gli esempi

Prima delle idee più difficili c'è un livello che le mostra già montate. Nel primo giro la macchina è pronta, e le domande la fanno funzionare un pezzo alla volta: muovi questa leva, tocca il filo che tiene chiuso il forziere, stacca questo e guarda che cosa succede. Nel secondo giro sul banco c'è la stessa macchina, o una molto simile, con qualche filo in meno: quei fili li mette chi gioca. Sono sette: «Il numero segreto», «Il portone del castello», «Un anno in più», «La prossima fermata», «Le pecorelle», «L'asciugamani» e «Il diario segreto».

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
| Tieni premuto un pulsante | Resta giù finché non lo lasci; un tocco è un colpo solo |
| Tocca una casella nella tabella delle note, nel carillon | Mette la nota in quel cassetto, o la toglie |
| Trascina da un morsetto a un altro | Collega un filo |
| Tocca due morsetti, uno dopo l'altro | Collega un filo |
| Tocca un filo o un pezzo, poi la × | Lo toglie |
| Trascina un pezzo dalla cassetta, o toccalo | Lo mette sul banco |
| Trascina un pezzo già sul banco | Lo sposta; se il posto è occupato si mette accanto |
| **Riordina**, sul telefono dove si costruisce da zero | Rimette in ordine i pezzi senza toccare i collegamenti; Annulla li riporta dov'erano |
| Tocca una bandierina A o B, sul telefono | Mostra il suo filo e la × per toglierlo; trascinata via, lo stacca |
| Tocca una pallina con la lettera | Aggiunge quel filo al quaderno |
| Tocca una prova nella cassetta, sotto il banco | La macchina la fa davvero, e si vede se la lampada si accende |
| Tocca una storia nel quaderno, nelle macchine che ricordano | La macchina la recita, una scena alla volta |
| Tocca un filo di mezzo, quando il gioco lo chiede | Risponde alla domanda |
| Tocca un diodo o un LED | Lo gira dall'altra parte |
| Tocca un pezzo già messo, dove i posti vuoti sono più di uno | Torna nella cassetta, e se ne prova un altro |
| Tocca un pezzo, nella caccia al guasto | Lo indica come rotto: vale solo se con quelle leve si vede che sbaglia |
| Tasti `A`, `B`, e `C`, `D` dove ci sono altre leve; `Ctrl`/`Cmd`+`Z` | Leve e pulsanti, annulla |
| Le lettere dopo, e `1`–`4` | Palline dei fili, prove da scegliere |
| Tocca di nuovo **Prova tutto** mentre la macchina fa le prove | Lo fa finire più in fretta |
| Ingranaggio, poi «Ricomincia il livello» | Riporta alla prima prova del livello; le stelle prese restano |
| Tasto Indietro del browser o del telefono | Dal livello alla mappa, dalla mappa al titolo |

## Com'è fatto

- `src/game`: regole, livelli, simulatore dei circuiti e salvataggio. Non sa niente della grafica.
- `src/game/circuit.ts` tiene insieme porte logiche e componenti veri. Con i componenti più fili possono arrivare allo stesso morsetto, e la corrente può tornare indietro. Porte e componenti possono stare sullo stesso banco: dove serve la pila, leve e porte danno una corrente piccola, che comanda un transistor ma non muove un motore (`weak`). In quei livelli i fili sono sottili dove corre quella piccola e grossi dove corre quella della pila: lo decide `powered`, guardando i collegamenti.
- Una macchina che ricorda non ha una tabella: con le stesse leve può dare risposte diverse, secondo che cosa è successo prima. Al posto delle prove ha le storie (`stories` in `src/game/levels.ts`): ognuna parte da ferma con le leve giù e in ogni scena si muove una leva sola. `memory` segna invece i livelli che ricordano ma non hanno storie: lì il quaderno scrive le mosse di chi gioca. Il simulatore riceve lo stato di prima e da lì trova quello nuovo. Le storie devono passare da tutte le situazioni, anche quella in cui chi era acceso si spegne: una macchina sbagliata che nessuna storia mette in difficoltà prenderebbe la stella. Dopo un errore il collaudo ricomincia dalla storia sbagliata; `hint` in una storia è l'indizio per quella sola, `spin` quello per un giro che cambia idea di continuo (lì il simulatore dà `null`, e sul banco si legge «?»). Le storie si disegnano in `src/ui/Stories.svelte`.
- Un esempio è un livello con due giri: il primo comincia con una domanda `watch`, che chiede di far succedere una cosa (`steps`: come devono stare le leve e quello che si deve vedere, una situazione dopo l'altra). Il gioco lo riconosce da lì (`isExample`), salta l'obiettivo e parte dalle domande. Il secondo giro ha gli stessi pezzi con meno fili in `wires`.
- Dove passa il tempo il livello ha `beat`, i millisecondi di un battito: l'orologio di `game.svelte.ts` chiama `beat()`, e durante una storia i battiti li conta lei (`beats` in ogni scena). In queste macchine il simulatore avanza un istante alla volta e guarda tutti i pezzi insieme (`instant` in `src/game/circuit.ts`), quindi l'ordine in cui sono scritti non conta. I pezzi che ricordano scattano quando il colpo finisce, cioè quando si lascia. Come va a finire non basta a dire se una macchina è giusta: `look` dice che cosa si deve vedere durante la scena (lampeggia, resta fermo, i numeri corrono, scendono tre biglie, suona i cassetti in fila) e lo controlla `src/game/judge.ts`, che guarda anche quanto dura ogni numero, quale cassetto si apre a ogni nota e che senza un colpo non succeda niente. `held` in una scena dice che cosa si deve vedere mentre il pulsante è ancora giù. Un tocco veloce vale sempre un colpo intero: se ne arriva un altro, quello di prima si chiude subito. Cambiare un filo rimette la macchina a zero.
- `buttons` trasforma una leva in un pulsante, che resta giù solo finché si tiene premuto; nelle storie un colpo si scrive con `taps`. `store` è il quaderno della memoria, con quello che c'è in ogni posto (con `copy` c'è anche il disegno da copiare, e il gioco dice quale posto è sbagliato e come si corregge); `notes` sono le note nei cassetti e `compose` il livello in cui le scrive chi gioca (`src/ui/Melody.svelte`, salvate in `tune`).
- Le leve possono essere fino a quattro (`LEVERS` in `src/game/circuit.ts`), e le lettere dei fili di mezzo proseguono da lì. Con tre leve i nomi stanno su una riga sola, se no sul banco si coprono. Dove la macchina fa un numero, `tally` dice quanto vale ogni lampada: la verifica guarda il totale, non quale lampada lo fa, e le domande `count` chiedono un numero da fare con le leve. `show` è un oggetto solo che raccoglie tutte le lampade, come il dado: accanto ai morsetti restano delle tesserine (`src/scene/numbers.ts`).
- Il PIÙ (`PIU` in `src/game/circuit.ts`) è «Uno più uno» chiuso in una scatola: il primo pezzo con due uscite, `p1` che vale due e `p1.u` che vale uno. Quanto vale un filo si dice con i puntini, come sul dado, perché le cifre sui morsetti restano 0 e 1. `outsOf` elenca le uscite di un pezzo e `answers` dice che cosa risponde. Che cosa c'è dentro non è scritto da nessuna parte: «Uno più uno» è una sfida ancora aperta.
- Con `adds` le quattro leve fanno due numeri, e nel quaderno c'è la tabella delle addizioni (`src/ui/Sums.svelte`) al posto di sedici righe.
- Dove l'obiettivo ha più di una regola, all'apertura del livello lo spiega un fumetto (`comic` in `src/game/levels.ts`, `src/ui/Comic.svelte`): fino a quattro vignette con l'oggetto vero, le leve e che cosa succede. Nel livello si scrivono solo le leve e le parole: che cosa si accende lo ricava `comicOf` dal compito della macchina, quindi le vignette non possono contraddire la verifica. I disegni li fa `Stage.panels`, la prima volta che servono. Si apre da solo finché manca la stella, poi con «Guarda».
- `src/scene`: il banco in 3D, con Three.js. Disegna quello che dice il gioco e gli riporta i gesti. `src/scene/route.ts` cerca la strada dei fili appoggiati sulla breadboard: angoli retti, intorno ai pezzi, mai due correnti diverse una sull'altra; dove si incrociano, un filo scavalca l'altro. Mentre si trascina un pezzo i suoi fili sono curve morbide.
- Gli oggetti che le macchine fanno funzionare sono in `src/scene/objects.ts` (i primi), `rides.ts` (il luna park), `machines.ts` (le grandi macchine), `numbers.ts` (numeri e somme), `memories.ts` (le macchine che ricordano), `time.ts` (il tempo), `orders.ts` (gli indirizzi e il carillon) e `practice.ts` (gli esempi). I pezzi che sono macchine già costruite, da RICORDO in poi, hanno la loro scatola in `boxes.ts`; `things.ts` li mette insieme. Per aggiungerne uno: il nome in `ObjectKind` (`src/game/levels.ts`), il disegno in uno di questi file, e la figura per la mappa in `pictures` (`src/scene/stage.ts`).
- Per non consumare batteria la scena si ridisegna solo quando è cambiato qualcosa (`src/scene/rest.ts`): a riposo 30 volte al secondo, 20 se dopo mezzo minuto senza tocchi scorre solo la corrente, mai dopo cinque minuti. Se ne accorge da sola guardando posizioni, colori e luci di quello che c'è sul banco: un oggetto nuovo non deve fare niente. Chi cambia la scena in un altro modo, per esempio la camera, mette `stale = true` in `stage.ts`.
- `src/ui`: scheda, quaderno, cassetta, pulsanti e mappa, con Svelte. Ogni cosa ha il suo posto: si legge sulla carta (la scheda in alto, il quaderno), si prende dalla cassetta sotto il banco, si preme in basso a destra. L'ultima frase di ogni obiettivo è la mossa da fare, e la scheda la evidenzia da sola. Sul telefono il banco prende più spazio possibile e il quaderno diventa un taccuino piccolo (nella scheda in verticale, in alto a destra in orizzontale): un tocco lo apre in grande sopra il banco, un altro lo chiude. Sul banco libero, da cinque pezzi in su, pezzi e palline si stringono: ci deve stare una macchina di soli NAND.
- Sul telefono, nei livelli con tanti fili (`wide` in `src/game/levels.ts`) e dove si costruisce da zero, il banco è fatto in un altro modo (`band` in `src/scene/layout.ts`): leve e lampadine stanno in una striscia in alto e i pezzi prendono tutta la larghezza; al posto dei fili delle leve ci sono bandierine A e B, e i fili si rivedono per un momento quando si muove la leva. `src/scene/tidy.ts` è il tasto «Riordina»: prova molte disposizioni e tiene quella con meno incroci e fili più corti. Guarda solo i collegamenti che ci sono, quindi non aiuta a trovare la soluzione.
- `src/ui/cues.svelte.ts` fa la regia dei messaggi: prima la stella, poi la risposta sul foglietto, poi l'obiettivo nuovo sulla scheda in alto, poi un richiamo su quello che si può toccare. Se nessuno si muove, il richiamo torna. Che cosa indicare lo decide `turn`, in `src/game/game.svelte.ts`.
- `src/notes`: il quaderno degli appunti. `pages.ts` ha i testi e dice con quale stella si apre ogni pagina; `plans.ts` gli schemi, calcolati con lo stesso simulatore del gioco, così il disegno e la tabella non possono contraddirsi. Gli schemi con `memory` ricordano: contano anche le mosse già fatte (`past`), e al posto della tabella di verità hanno una storia (`story`), una riga per mossa. Con `prize` una pagina arriva con il foglio del premio (`src/ui/Prize.svelte`): il disegno è uno schizzo oppure uno schema dopo certe mosse, e `prize.lock` è la stella che lo porta, se viene dopo quella che apre la pagina; `late` è la stella che serve per leggere «Nella vita vera», se non basta quella della pagina. Un riquadro può avere anche i passi numerati (`steps`) e, con `curio`, diventa il biglietto delle curiosità. `invite` è il pulsante che porta a una pagina senza premio dal banco che la apre. `parts.ts` disegna i pezzi, `sketches.ts` gli altri disegni, `pencil.ts` è la matita, `workshop.ts` i circuiti da costruire davvero. Di questi `builds.ts` dice in quale buco della breadboard va ogni gamba: da lì partono il disegno e i test, che controllano le istruzioni e la spesa, e con `tests/bench.ts` calcolano le correnti vere, anche con pile scariche, pezzi imprecisi e i guasti di «Se qualcosa non va». Il calcolo non basta: i cinque circuiti sono calcolati, ma nessuno li ha ancora montati con i pezzi della lista. Chi ne monta uno, tolga questa riga o corregga la pagina. Le misure delle pagine sono in `src/ui/Sheet.svelte`: se una pagina si allunga, va controllato che stia ancora in un foglio A4.
- `src/audio`: musica ed effetti, creati dal browser senza file audio. `songs.ts` ha gli spartiti, scritti nota per nota, e `music.ts` è il suonatore. `moments.ts` decide che cosa si sente: la canzone cambia solo da un capitolo all'altro (la mappa non la interrompe), e chi resta a lungo in un capitolo ne sente altre. Durante una domanda o una prova cambia soltanto il ritmo: la melodia non si ferma. Un capitolo nuovo va aggiunto a `CHAPTER`, in `moments.ts`: se manca, un test lo segnala. Le tonalità restano vicine a Do, perché gli effetti suonano in Do.
- `public`: icone, `manifest.webmanifest` (nome, colori e icone dell'app installata) e `sw.js`, che tiene una copia del gioco per usarlo senza rete. La parte nel gioco è in `src/pwa.svelte.ts`.
- `tests`: giocano tutti i livelli dall'inizio alla fine. Si lanciano con `npm test`.

I testi e i livelli sono in `src/game/levels.ts`: si cambiano senza toccare il resto. Le stelle si salvano per posizione: se cambi l'ordine o il numero di quelle di un livello, aggiungi il passaggio in `src/game/save.ts`, altrimenti chi ha già giocato le perde.

Caratteri [Lexend](https://www.lexend.com) e Patrick Hand, licenza SIL Open Font.
