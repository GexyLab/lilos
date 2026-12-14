# Grafici

`logicstudio-charts` · richiede il motore (`logicstudio-engine`) e le [Componenti UI standard](logicstudio-ui) (`logicstudio-ui`)

I **grafici** da mettere nelle finestre (`.lsui`) dei tuoi progetti: linee, aree, colonne, barre, torta e ciambella, dispersione, istogramma, tempo reale, gradini, mappa di calore, radar, mini linea, spettrogramma, steli, barre di errore e box plot. Sono **Componenti UI**, come pulsanti e campi: stanno in una finestra, e uno schema parla con loro attraverso il loro **oggetto** (vedi [Componente UI](core.component)).

Il disegno lo fa la libreria dei grafici di lilOS: i grafici seguono il tema chiaro o scuro, la lingua di chi guarda (virgola o punto nei numeri, nomi dei mesi) e si usano anche da tastiera.

Da **Grafici 1.3.0** ci sono anche lo **Spettrogramma**, gli **Steli**, le **Barre di errore**, il **Box plot** e la **scala logaritmica** (Linee, Aree, Colonne, Barre, Dispersione, Istogramma). Queste novità richiedono **lilOS 1.66.0** o successivo: su un lilOS più vecchio i quattro grafici nuovi dicono «Serve lilOS 1.66.0 o successivo» e gli assi logaritmici sono disegnati lineari.

## Come si installa

Il pacchetto **non** arriva con Logic Studio IDE: un amministratore lo installa dall'**AppStore → Kernel** («Grafici»). L'AppStore installa con lui anche quello che gli serve: il motore e le Componenti UI standard (i contenitori in cui metti i grafici). Dopo l'installazione i grafici compaiono nella scheda **Componenti** dell'editor delle finestre, nel gruppo **Grafici**.

## I grafici

| Grafico | Tipo | A cosa serve |
|---|---|---|
| [Linee](charts.line) | `charts.line` | Una o più serie di valori unite da linee: andamenti, mesi, misure nel tempo. |
| [Aree](charts.area) | `charts.area` | Come Linee, con l'area sotto colorata; anche impilate o al 100%. |
| [Colonne](charts.column) | `charts.column` | Confronti tra categorie con colonne verticali, affiancate o impilate. |
| [Barre](charts.bar) | `charts.bar` | Confronti con barre orizzontali, ordinabili; buone per nomi lunghi. |
| [Torta · Ciambella](charts.pie) | `charts.pie` | Le parti di un totale, al massimo 6 fette. |
| [Dispersione](charts.scatter) | `charts.scatter` | Punti (x, y): il legame tra due misure. |
| [Istogramma](charts.histogram) | `charts.histogram` | Quanti valori cadono in ogni classe: la distribuzione di una misura. |
| [Tempo reale](charts.live) | `charts.live` | Gli ultimi secondi o minuti di valori che arrivano, che scorrono. |
| [Gradini](charts.step) | `charts.step` | Stati nel tempo: acceso/spento, aperto/chiuso o stati a parole. |
| [Mappa di calore](charts.heatmap) | `charts.heatmap` | Una griglia di valori colorati, più scuri dove il valore è più alto. |
| [Radar](charts.radar) | `charts.radar` | Più qualità di una o più cose, su assi a raggiera (da 3 a 12). |
| [Mini linea](charts.spark) | `charts.spark` | Una piccola linea senza assi con l'ultimo valore, da mettere in una riga. |
| [Spettrogramma](charts.spectrogram) | `charts.spectrogram` | Come cambia nel tempo l'energia di un segnale a ogni frequenza, in colori (dB), con la forma d'onda sopra; anche in tempo reale. |
| [Steli](charts.stem) | `charts.stem` | Un gambo per ogni valore: segnali discreti, risposta a un impulso. |
| [Barre di errore](charts.errorbar) | `charts.errorbar` | Punti con una barra che dice quanto sono incerti. |
| [Box plot](charts.box) | `charts.box` | Per ogni gruppo di valori: scatola dei quartili, mediana, baffi e valori anomali. |

## Come si usa un grafico

1. Apri una finestra del progetto in **Progetta**, scegli il grafico nella scheda **Componenti** (gruppo **Grafici**) e mettilo in un contenitore (per esempio una [Colonna](ui.column)).
2. Nelle **Proprietà** scegli titolo, altezza, unità, colori…
3. Sempre nelle Proprietà, sezione **Oggetti negli schemi**, premi **Crea il suo oggetto**: nello schema compare il blocco che rappresenta il grafico.
4. Collega a quel blocco i valori da mostrare (sugli ingressi **dati**, **aggiungi punto**, **pulisci**…) e, se vuoi, usa la sua uscita **punto scelto**.

Nell'editor della finestra (**Progetta**) ogni grafico mostra **dati inventati**, per farti vedere come apparirà; i pulsanti degli strumenti non ci sono. In **Anteprima**, in una **Prova** e nella finestra vera il grafico parte vuoto («Nessun dato») e mostra solo quello che gli manda lo schema.

Negli esempi di queste pagine `[Linee: Vendite]` è l'oggetto nello schema della componente Linee che ha come titolo «Vendite».

## Ingressi e uscite comuni

| Porta | Tipo | Dove c'è | Cosa fa |
|---|---|---|---|
| **dati** (`data`) | qualsiasi | Linee, Aree, Colonne, Barre, Torta, Dispersione, Radar, Steli, Barre di errore, Box plot | Sostituisce **tutti** i dati del grafico con quelli ricevuti. |
| **aggiungi punto** (`add`) | qualsiasi | Linee, Aree, Colonne, Barre, Dispersione | Aggiunge un punto in fondo, senza togliere gli altri. |
| **pulisci** (`clear`) | impulso | tutti tranne Torta, Mappa di calore e Radar | Toglie tutti i punti (le serie restano, vuote). |
| **abilitato** (`enabled`) | sì/no | tutti | `false` rende il grafico più chiaro e lo spegne: niente riquadro dei valori, clic, tastiera, pulsanti. `true` lo riaccende. |
| **visibile** (`visible`) | sì/no | tutti | `false` lo nasconde, `true` lo mostra. |
| **punto scelto** (`picked`) | oggetto | tutti tranne Mini linea | Esce quando chi guarda fa clic su un punto, una colonna, una fetta, una cella… (o preme **Invio** sul grafico). Il nome cambia: **colonna scelta**, **barra scelta**, **fetta scelta**, **classe scelta**, **cella scelta**, **asse scelto**, **scatola scelta**. |
| **Exception** (`error`) | oggetto | tutti | Come ogni blocco; per i grafici oggi non ci passa niente. |

## Che forma devono avere i dati

L'ingresso **dati** accetta molte forme. Il grafico le riconosce da solo:

| Forma | Esempio | Diventa |
|---|---|---|
| Lista di numeri | `[3, 5, 4]` | una serie; x = la posizione (0, 1, 2) |
| Lista di punti `{x, y}` | `[{"x": "Gen", "y": 3}, {"x": "Feb", "y": 5}]` | una serie con le sue x |
| Lista di coppie `[x, y]` | `[[1, 2.5], [2, 3.1]]` | una serie con le sue x |
| Oggetto nome → numero | `{"Nord": 3, "Sud": 5}` | una serie: le chiavi sono le categorie (per la Torta: le fette) |
| Oggetto nome → lista | `{"Nord": [3, 4], "Sud": [5, 6]}` | una serie per chiave |
| Oggetto categoria → (serie → numero) | `{"Gen": {"Nord": 3, "Sud": 5}, "Feb": {"Nord": 4}}` | categorie × serie (qui serie Nord e Sud; Sud di Feb manca) |
| Lista di serie | `[{"name": "Nord", "data": [3, 4]}, {"name": "Sud", "data": {"Gen": 5}}]` | una serie per elemento; `data` può essere una lista o un oggetto nome → numero |
| Oggetto con `series` | `{"series": [ … ]}` | come la lista di serie |
| Righe di una tabella | `[{"mese": "Gen", "Nord": 3, "Sud": 5}, {"mese": "Feb", "Nord": 4, "Sud": 6}]` | il primo campo di testo è la x, ogni campo con numeri è una serie |
| Un testo JSON di una di queste | `"[1, 2, 3]"` | come la forma che contiene |

Dettagli che contano:

- **Dentro un punto** la x si cerca, in quest'ordine, nei campi `x`, `t`, `time`, `date`, `name`, `label`, `category`, `key`; la y in `y`, `value`, `v`, `state`, `count`. Un punto senza y vale «vuoto» e interrompe la linea.
- **I numeri scritti come testo** valgono: `"21,5"` e `"21.5"` sono 21,5. Un testo che non è un numero, come y, vale vuoto (tranne nel grafico a [Gradini](charts.step), dove è uno stato).
- **Il tipo dell'asse x** lo decide il grafico: se una x è un testo che non è un numero e non è una data, le x sono **categorie** (nell'ordine in cui arrivano); se le x sono date in formato ISO (`"2026-11-11"`, `"2026-11-11T08:30:00Z"`), l'asse è il **tempo**; altrimenti sono **numeri** (in ordine crescente). Colonne, Barre, Radar e Torta hanno sempre categorie; Tempo reale e Gradini hanno sempre il tempo, e così Linee con porte serie aggiunte.
- **I millisecondi non sono date**: un numero come `1762848000000` resta un numero sull'asse. Per un asse del tempo manda le date come testo ISO (per esempio l'uscita **ISO** di [Now (data e ora)](core.now)).
- **Il colore di una serie** si può dare nei dati: `{"name": "Nord", "data": [3, 4], "color": "#e5484d"}`. Sono accettati solo `#rgb`…`#rrggbbaa`, `rgb(…)`, `rgba(…)`, `hsl(…)`, `hsla(…)` con numeri; ogni altro colore è ignorato.
- **Le serie senza nome** si chiamano «Serie 1», «Serie 2»… nella legenda; se c'è una sola serie senza nome, la legenda non c'è e nei valori di **punto scelto** si chiama «Valore».
- Un valore che non si può leggere (`null`, `""`, un testo JSON rovinato) **svuota** il grafico: è come ricevere dati vuoti.

L'ingresso **aggiungi punto** accetta:

| Valore | Cosa aggiunge |
|---|---|
| un numero (o un testo con un numero, o sì/no) | un punto in fondo alla prima serie |
| una coppia `[x, y]` | il punto (x, y) nella prima serie |
| `{"y": 5}`, `{"x": "Mar", "y": 5}`, `{"value": 5}` | un punto nella prima serie |
| `{"x": "Mar", "y": 5, "series": "Sud"}` | un punto nella serie «Sud» (creata se non c'è) |
| `{"Nord": 3, "Sud": 5}` | un punto per ogni serie, con la x che segue |
| `{"x": "Mar", "Nord": 3, "Sud": 5}` | un punto per ogni serie, alla x «Mar» |

Quando un punto arriva senza x, la x la mette il grafico: sull'asse dei numeri è quella dopo l'ultimo punto della serie (0, 1, 2…), sull'asse del tempo è **l'ora in cui il punto arriva nella finestra**, tra le categorie è una categoria nuova («1», «2»…).

## Quanti punti tiene un grafico

- Ogni serie tiene al massimo **Punti tenuti per serie** (proprietà, 1000 se non la cambi). Quando arriva un punto in più, va via **il più vecchio**; con **dati** si tengono gli ultimi della lista (sull'asse dei numeri e del tempo: quelli con la x più grande).
- C'è anche un limite per tutti, deciso da un amministratore: **Punti tenuti per serie dei grafici** (Pannello di controllo → Logic Studio → Limiti, 1000 di serie, da 10 a 100000). Vale il **più piccolo** dei due: alzare la proprietà sopra 1000 non serve finché l'amministratore non alza il limite. Vedi [Limiti](logicstudio-engine/limits).
- Tempo reale e Gradini tolgono anche i punti usciti dal **Tempo mostrato** (ne tengono uno appena prima, perché la linea o lo stato entrino dal bordo sinistro).

## I punti stanno nella finestra, non nel programma

Un grafico tiene i suoi punti **nella finestra aperta**. Il programma, invece, ricorda per ogni ingresso **solo l'ultimo valore** che ha mandato (se nelle Opzioni del progetto è acceso **Una finestra riaperta mostra subito gli ultimi valori**, di serie sì). Quindi:

- i valori mandati con **aggiungi punto** mentre la finestra è chiusa **non** si vedono quando la apri: vedi solo l'ultimo;
- se chiudi e riapri la finestra, la storia costruita con **aggiungi punto** si perde: restano l'ultimo **dati** e l'ultimo punto aggiunto.

Se il grafico deve mostrare la storia anche a chi apre la finestra più tardi, tieni la lista nello schema (per esempio con [Accumula (push con limite)](coll.accumulate)) e mandala intera su **dati**: vedi l'esempio 2 qui sotto.

## Le cose che hanno tutti

- **Legenda**: compare da due serie in su (proprietà **Legenda**). Un clic su una voce spegne o riaccende quella serie; una serie spenta tiene il suo colore e il suo posto.
- **Colori**: `standard` (8 colori, sempre nello stesso ordine; dalla nona serie le linee sono tratteggiate) o `blue` (6 toni di blu). Nell'IDE le due scelte si vedono con questi nomi.
- **Un asse dei valori**, a sinistra (per Barre: in basso); Linee, Tempo reale, Dispersione, Aree e Steli possono averne fino a 4 (vedi «Più assi, grafici collegati e cursori»). **Minimo** e **Massimo** lo fissano; vuoti, si adattano ai dati con numeri tondi.
- **Unità**: scritta sopra l'asse, dopo ogni valore nel riquadro e nell'intestazione della vista tabella. **Decimali**: le cifre dopo la virgola nel riquadro e nella tabella (da 0 a 10; vuoto: fino a 3, quante servono). Le etichette dell'asse usano i decimali del passo dell'asse.
- **Riquadro dei valori**: passando con il mouse compare un riquadro con i valori del punto più vicino; una linea guida segna la x.
- **Strumenti** (proprietà **Pulsanti vista tabella, PNG e CSV**): in alto a destra tre pulsanti: **Mostra come tabella** (gli stessi dati in una tabella, al massimo 500 righe a schermo: «Sono mostrate solo le prime 500 righe.»), **Salva come PNG** (l'immagine con titolo e legenda, a doppia risoluzione) e **Salva come CSV** (tutte le righe; virgola come separatore, punto nei decimali, date ISO, UTF-8). Il file si chiama come il titolo del grafico (o come il tipo, per esempio «Grafico a linee.csv»). La tabella e il CSV contengono anche le serie spente.
- **Nessun dato**: è la scritta al centro di un grafico vuoto.

## Scala logaritmica

Linee, Aree, Colonne, Barre, Dispersione, Istogramma, Steli, Barre di errore e Box plot hanno la proprietà **Scala dei valori** (Lineare o Logaritmica); Linee e Dispersione hanno anche **Scala dell'asse x (numeri)**. Su una scala logaritmica a passi uguali corrispondono rapporti uguali (×10 a ogni decade): serve per valori che vanno da pochi a moltissimi, come un guadagno o una potenza.

- Lo 0 e i numeri negativi non hanno posto: si disegnano **solo i valori maggiori di 0**, e una nota in alto a destra dice quanti sono stati lasciati fuori («3 valori ≤ 0 non mostrati»).
- L'asse copre **decadi intere** (1, 10, 100…); con meno di due decadi hanno un'etichetta anche il 2 e il 5. **Minimo** e **Massimo**, se sono maggiori di 0, fissano gli estremi (negli Steli, nelle Barre di errore e nel Box plot non contano).
- Colonne, Barre e Aree partono dal **fondo dell'asse**, perché lo 0 non esiste.
- L'asse x è logaritmico solo quando le x sono **numeri**: con date o categorie non conta.
- **Etichette degli assi logaritmici**: **Prefissi** (di serie: 1, 10, 100, 1k, 10k, 1M; da 0,001 a 999 in cifre) o **Potenze** (10⁰, 10³, 2·10³). Fuori da 10⁻¹² … 10¹⁵ sono sempre potenze.
- Serve lilOS 1.66.0; su un lilOS più vecchio l'asse è lineare.

Anche il [Piano cartesiano](cart.plane) può avere gli assi logaritmici.

## Tastiera e lettori di schermo

Il grafico si raggiunge con **Tab**. Poi:

| Tasto | Cosa fa |
|---|---|
| **→** **↓** / **←** **↑** | passa al valore dopo / prima (nella Mappa di calore **↑** **↓** cambiano riga) |
| **Inizio** / **Fine** | il primo / l'ultimo valore |
| **Invio** o **Spazio** | sceglie il valore: lo manda su **punto scelto** |
| **Esc** | toglie la scelta |

Un lettore di schermo legge un riassunto del grafico (titolo, tipo, quante serie e quanti punti, dal valore più basso al più alto) e annuncia ogni valore raggiunto con le frecce. La vista tabella è una tabella vera, leggibile riga per riga.

## Esempi

### 1. Vendite per mese, da un file JSON

Il file `~/vendite.json` contiene `{"Gen": {"Nord": 12, "Sud": 9}, "Feb": {"Nord": 15, "Sud": 11}, "Mar": {"Nord": 13, "Sud": 14}}`.

```
Finestra «Vendite»
└ Colonna (radice)
  ├ Colonne  col1  Titolo «Vendite per mese»  Unità «k€»
  └ Barre    bar1  Titolo «Totale per zona»   Ordine desc
```

```
[All'avvio (main)] impulso ──▶ leggi [readFile: ~/vendite.json, JSON] contenuto ──▶ dati [Colonne: Vendite per mese]
[Costante · Variabile: {"Nord": 40, "Sud": 34}] valore ──▶ dati [Barre: Totale per zona]
```

Le Colonne mostrano tre mesi con due colonne ciascuno (Nord e Sud) e la legenda; le Barre mostrano Nord sopra (40) e Sud sotto (34), con i valori in fondo alle barre. [readFile](lilos.fileRead) è del pacchetto [Blocchi di lilOS](logicstudio-lilos).

### 2. Una misura ogni 10 secondi, con la storia che resta

```
[Intervallo (setInterval): 10 s] impulso ──▶ leggi [readFile: ~/sensore.txt] contenuto ──▶ aggiungi [Accumula (push con limite): max 360] lista ──▶ dati [Linee: Temperatura]
                                                            contenuto ──▶ valore [Mini linea: Ora]
```

[Accumula (push con limite)](coll.accumulate) tiene le ultime 360 letture (un'ora). Ogni 10 secondi la lista intera va su **dati**: chi apre la finestra dopo vede subito l'ultima ora, non solo l'ultima lettura. La [Mini linea](charts.spark) accanto mostra l'andamento recente e il valore attuale.

### 3. Un clic sul grafico apre i dettagli

```
[Colonne: Vendite per mese] colonna scelta ──▶ oggetto [Get proprietà (obj.campo): category] valore ──▶ testo [Etichetta: Mese scelto]
```

Un clic sulla colonna di febbraio manda `{"category": "Feb", "values": {"Nord": 15, "Sud": 11}, "index": 1, "series": "Nord", "y": 15}`; [Get proprietà (obj.campo)](core.get) ne prende `category` e l'[Etichetta](ui.label) mostra «Feb».

## Più assi, grafici collegati e cursori

Da **Grafici 1.4.0** (lilOS 1.68.0, SDK 0.52.0):

- **Più assi dei valori**: Linee, Tempo reale, Dispersione, Aree (non impilate) e Steli hanno fino a **4 assi dei valori** (proprietà **Assi dei valori**): l'asse 1 dentro a sinistra, il 2 dentro a destra, il 3 fuori a sinistra, il 4 fuori a destra. Ogni serie sceglie il suo asse con l'impostazione **Asse dei valori** della sua porta (Linee e Tempo reale) o con il campo `axis: n` nei dati, per esempio `[{ "name": "pressione", "axis": 2, "data": [...] }]`. In Linee e Tempo reale **Disposizione degli assi** può dare un pannello per asse, uno sopra l'altro, con la stessa x.
- **Zoom**: rotella e trascinamento cambiano la x; **Maiusc + trascina** un rettangolo ingrandisce la x e tutti gli assi; la rotella sopra un asse ingrandisce solo quello; doppio clic o tasto **0** per la vista intera; tasti **+** e **−**. Si spegne con **Zoom con il mouse**.
- **Collega la x con**: i grafici della stessa finestra con lo stesso nome condividono zoom, spostamento e cursore, se la loro x è dello stesso tipo (tempo con tempo, numeri con numeri). Vale per Linee, Aree, Dispersione, Tempo reale, Gradini, Steli, Barre di errore, Spettrogramma e per [Bode](ctlc.bode) e [Risposta nel tempo](ctlc.time).
- **Cursori A e B**: un clic mette A, il successivo B; **Esc** li toglie; un riquadro mostra Δx, 1/Δx e il Δ di ogni serie.
- **Porte nascoste** (si mostrano quando le colleghi): ingresso **vista x** e uscite **vista x**, **cursore** e **differenza**.

Ogni pagina dei grafici elenca le sue impostazioni. Su un lilOS più vecchio queste impostazioni sono ignorate.

## Limiti noti

- I grafici nel tempo mostrano gli ultimi secondi che scegli; con **Zoom con il mouse** si possono ingrandire e spostare (da Grafici 1.4.0, lilOS 1.68.0).
- Colonne, Barre, Istogramma, Box plot, Torta, Radar e Mappa di calore hanno un solo asse dei valori: due misure con scale molto diverse (gradi e percentuali) stanno meglio in due grafici, o in Linee con più assi.
- La storia costruita con **aggiungi punto** vive nella finestra aperta: vedi sopra «I punti stanno nella finestra, non nel programma».
- Torta: al massimo 6 fette (le più piccole diventano «Altro»). Radar: da 3 a 12 assi.

## Vedi anche

- [Componente UI](core.component): l'oggetto di una componente nello schema
- [Componenti UI standard](logicstudio-ui)
- [Accumula (push con limite)](coll.accumulate), [Intervallo (setInterval)](core.every), [Now (data e ora)](core.now)
- [Limiti](logicstudio-engine/limits)
- [Componenti delle finestre](ide/components), [Finestre](ide/windows)
