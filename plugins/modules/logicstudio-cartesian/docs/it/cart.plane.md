# Piano cartesiano

`cart.plane` · Grafici · [Grafici cartesiani](logicstudio-cartesian) · versione 1

Punti (x, y) su un piano cartesiano con l'origine 0: su tutti e quattro i quadranti o solo su una parte. Ogni asse va da 0 al suo **massimo** (e, nei quadranti negativi, fino a −massimo). La scala può essere **bloccata** (gli assi restano fermi, i punti oltre escono dal grafico) o **automatica** (gli assi si allargano e si stringono per mostrare tutti i punti). Ogni **stream** (una porta aggiunta) ha il suo stile: solo punti, punti e linea, linea interpolata, colore uniforme o un gradiente. Ogni asse può essere anche **logaritmico** (vedi «Assi logaritmici»).

## Proprietà

| Proprietà | Valori | Predefinito | Descrizione |
|---|---|---|---|
| **Titolo** | testo (traducibile) | vuoto | Scritto sopra il grafico; dà anche il nome ai file PNG e CSV. |
| **Altezza (px)** | da 60 a 2000 | 300 | L'altezza del disegno. |
| **Legenda** | sì/no | sì | Mostra la legenda (da due stream in su). Uno stream con un gradiente ha una barra con i due colori. |
| **Pulsanti vista tabella, PNG e CSV** | sì/no | sì | I tre pulsanti in alto a destra. |
| **Quadranti** | Tutti e quattro, I, I e II, I e IV, Automatici | Tutti e quattro | Quali parti del piano si vedono (vedi sotto). |
| **Scala bloccata** | sì/no | no | Sì: gli assi vanno fino a Massimo x e Massimo y. No: si adattano ai punti. |
| **Massimo x** | numero maggiore di 0 | 10 | Il massimo dell'asse x (uguale nei due versi: da −10 a 10). Attivo solo con la scala bloccata. |
| **Massimo y** | numero maggiore di 0 | 10 | Il massimo dell'asse y. Attivo solo con la scala bloccata. |
| **Segna i punti fuori scala** | sì/no | no | Con la scala bloccata: un piccolo triangolo sul bordo, del colore dello stream, dalla parte dove un punto è uscito. |
| **Stessa scala sui due assi (1:1)** | sì/no | no | Un'unità è lunga uguale su x e su y: un cerchio resta un cerchio. L'asse con meno spazio si allarga. Non vale se un asse è logaritmico. |
| **Scala dell'asse x**, **Scala dell'asse y** | Lineare, Logaritmica | Lineare | Un asse logaritmico: a passi uguali corrispondono rapporti uguali (×10 a ogni decade). Vedi «Assi logaritmici». |
| **Minimo x (asse logaritmico)**, **Minimo y (asse logaritmico)** | numero maggiore di 0 | vuoto | L'inizio di un asse logaritmico con la scala bloccata. Attivi solo con la scala dell'asse su Logaritmica. |
| **Etichette degli assi logaritmici** | Prefissi (1k, 10k), Potenze (10³) | Prefissi | Come sono scritti i numeri degli assi logaritmici. |
| **Nome dell'asse x**, **Nome dell'asse y** | testo (traducibile) | `x`, `y` | Scritti accanto alla punta degli assi. |
| **Unità di x**, **Unità di y** | testo | vuoto | Dopo il nome dell'asse, tra parentesi, e dopo i valori nel riquadro. |
| **Decimali** | da 0 a 10 | vuoto | Cifre dopo la virgola nel riquadro e nella tabella. |
| **Griglia** | sì/no | sì | Le linee leggere della griglia. |
| **Zoom con il mouse** | sì/no | sì | Rotella, trascinamento e doppio clic (vedi sotto). No: la rotella scorre la finestra come sempre. |
| **Punti tenuti per stream** | da 10 a 100000 | 1000 | Oltre, va via il punto arrivato per primo (vale anche il limite dell'amministratore). |

### Le impostazioni di uno stream (⚙ accanto alla sua porta)

| Impostazione | Valori | Predefinito | Descrizione |
|---|---|---|---|
| **Punti** | sì/no | sì | Disegna i punti. |
| **Dimensione dei punti (px)** | da 1 a 12 | 3 | Il raggio di un punto. |
| **Linea** | Nessuna, Dritta, Interpolata | Dritta | Nessuna: solo punti. Dritta: segmenti da un punto all'altro. Interpolata: una curva morbida che passa per tutti i punti (Catmull-Rom centripeta: niente riccioli, va bene anche per traiettorie). |
| **Spessore della linea (px)** | da 0,5 a 12 | 2 | |
| **Ordine della linea** | Come arrivano i punti, Per x | Come arrivano | Come arrivano: una traiettoria. Per x: una funzione (y di x). |
| **Colore** | Uniforme, Gradiente sul valore, Gradiente sulla posizione | Uniforme | Vedi sotto. |
| **Colore (vuoto: quello della tavolozza)** | colore | vuoto | Con Uniforme: il colore di punti e linea. Vuoto: il colore dello stream nella tavolozza dei grafici. |
| **Valore** | Distanza dall'origine, \|x\|, \|y\|, z del punto, Età del punto | Distanza | Con Gradiente sul valore: il numero che decide il colore. |
| **Massimo (vuoto: il più grande)** | numero | vuoto | Con Gradiente sul valore: il valore che prende il colore «al massimo». Vuoto: il più grande tra i punti dello stream. |
| **Forma** | Cerchio dallo 0, Orizzontale dagli assi, Verticale dagli assi, Orizzontale da bordo a bordo, Verticale da bordo a bordo | Cerchio | Con Gradiente sulla posizione: la forma del campo di colore. |
| **Colore a 0**, **Colore al massimo** | colore | blu, rosso | I due colori del gradiente. |
| **Gradiente su** | Punti, Linea, Entrambi | Entrambi | Dove va il gradiente; l'altra parte prende il colore uniforme della tavolozza. |
| **Mostra sullo sfondo** | sì/no | no | Con Gradiente sulla posizione: il campo si vede tenue dietro i punti (se più stream lo accendono, vale quello del primo). |

Le Proprietà mostrano solo le impostazioni che servono: per esempio **Forma** compare solo con Gradiente sulla posizione, e **Massimo x** è grigio quando la scala non è bloccata.

## Porte del suo oggetto nello schema

### Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **dati (tutti gli stream)** (`data`) | qualsiasi | Sostituisce tutti i punti di tutti gli stream (stesse forme di [Dispersione](charts.scatter)). Uno stream chiamato come una porta prende il suo stile. |
| **pulisci** (`clear`) | impulso | Toglie tutti i punti (gli stream restano, vuoti). |
| **scala bloccata** (`locked`) | sì/no | Blocca o sblocca la scala mentre il progetto gira. |
| **massimo x** (`maxX`), **massimo y** (`maxY`) | numero | Cambia il massimo dell'asse (deve essere più di 0). |
| **vista intera** (`whole`) | impulso | Toglie lo zoom. |
| una porta per ogni **stream** | qualsiasi | Vedi «Cosa mandare a uno stream». |
| **abilitato** (`enabled`) | sì/no | `false` lo rende più chiaro e lo spegne. |
| **visibile** (`visible`) | sì/no | `false` lo nasconde. |

### Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **punto scelto** (`picked`) | oggetto | Il punto più vicino al clic (entro 24 pixel), o quello raggiunto con le frecce e **Invio**: `series` (lo stream), `x`, `y`, `z` (se il punto ce l'ha), `index`. |
| **Exception** (`error`) | oggetto | Come ogni blocco; oggi non ci passa niente. |

## Come funziona

**Quadranti.** Tutti e quattro: l'origine al centro, x e y da −massimo a +massimo. **I**: solo x ≥ 0 e y ≥ 0, l'origine in basso a sinistra. **I e II**: y ≥ 0 (una parabola, una gittata). **I e IV**: x ≥ 0 (il tempo, una distanza). **Automatici**: i quadranti più piccoli che contengono tutti i punti; arriva un punto con x negativa e il grafico passa da I a I e II. I punti nei quadranti nascosti non si vedono e non contano per la scala automatica.

**Scala bloccata.** Gli assi vanno da −Massimo (o 0) a +Massimo e non si muovono: un punto oltre esce dal grafico, una linea si taglia sul bordo. Con **Segna i punti fuori scala** un triangolo sul bordo dice da che parte è andato.

**Scala automatica.** Massimo x e Massimo y non contano (le Proprietà li mostrano grigi, e tornano a valere quando la blocchi di nuovo): ogni asse arriva al punto più lontano, arrotondato a 1, 2 o 5 × 10ⁿ (per esempio 7,3 → 10; 0,42 → 0,5), così gli assi non cambiano a ogni punto. Se i punti più lontani vanno via, la scala si stringe. Senza punti gli assi usano Massimo x e Massimo y. I valori infiniti o non numerici non contano e non si vedono: la linea si interrompe lì.

**Assi logaritmici.** Con **Scala dell'asse x** o **Scala dell'asse y** su Logaritmica quell'asse non ha lo 0 e mostra **solo la sua metà positiva**: si disegnano solo i punti con quel valore maggiore di 0, e una nota in alto a destra dice quanti ne sono stati lasciati fuori («2 valori ≤ 0 non mostrati»). L'altro asse tiene i quadranti scelti (per esempio con x logaritmica e **Tutti e quattro**: I e IV, cioè x ≥ 0 e y da −massimo a +massimo); con tutti e due logaritmici c'è solo il quadrante I. L'asse parte dal basso o dalla sinistra, senza lo 0 al centro.

- **Scala bloccata**: l'asse va da **Minimo x** (o **Minimo y**) al **Massimo** (Massimo x o Massimo y). Se il minimo è vuoto, o non è più piccolo del massimo, parte da un millesimo del massimo (tre decadi sotto).
- **Scala automatica**: l'asse copre le **decadi intere** attorno ai punti maggiori di 0 (per esempio da 1 a 1000); senza punti vale come la scala bloccata.
- **Stessa scala (1:1)** e il campo di colore dello **sfondo** (gradiente sulla posizione) non valgono con un asse logaritmico.
- **Zoom**: rotella, trascinamento e **Maiusc + trascina** lavorano sui rapporti, non sulle differenze.
- **Etichette degli assi logaritmici**: Prefissi (1, 10, 100, 1k, 10k, 1M) o Potenze (10⁰, 10³…); con meno di due decadi hanno un'etichetta anche il 2 e il 5.
- Serve lilOS 1.66.0 (SDK 0.50.0); su un lilOS più vecchio gli assi sono lineari.

**Cosa mandare a uno stream.**

| Valore | Cosa succede |
|---|---|
| `{"x": 3, "y": 4}` o `[3, 4]` | aggiunge un punto |
| `{"x": 3, "y": 4, "z": 21.5}` o `[3, 4, 21.5]` | aggiunge un punto con un terzo valore (per il gradiente su z) |
| un numero, `5` | aggiunge un punto con quel y e la x dopo l'ultima |
| una lista di punti, `[[0, 0], [1, 2], [2, 3]]` | **sostituisce** i punti dello stream |
| `[]` o `null` | svuota lo stream |

I numeri scritti come testo valgono (`["2,5", "1"]`).

**Gradiente sul valore.** Ogni punto prende un colore tra **Colore a 0** e **Colore al massimo**, secondo il suo valore: la **distanza dall'origine** (√(x² + y²)), **|x|**, **|y|**, il suo **z**, o la sua **età** (i punti più vecchi hanno il colore a 0, l'ultimo quello al massimo: una scia). Il massimo è quello che scrivi o, vuoto, il più grande tra i punti dello stream.

**Gradiente sulla posizione.** Il colore non viene dal punto ma da **dove sta sul piano**: è come se sotto il grafico ci fosse un campo di colore fisso, legato agli assi (da 0 ai loro massimi, non ai dati), e ogni punto o tratto di linea prende il colore che c'è lì.

| Forma | Colore a 0 | Colore al massimo |
|---|---|---|
| Cerchio dallo 0 | nell'origine | dove finiscono gli assi (un'ellisse che tocca Massimo x e Massimo y; un cerchio con la stessa scala sui due assi) |
| Orizzontale dagli assi | sull'asse y (x = 0) | a ±Massimo x |
| Verticale dagli assi | sull'asse x (y = 0) | a ±Massimo y |
| Orizzontale da bordo a bordo | a −Massimo x (o a 0 se i quadranti partono da 0) | a +Massimo x |
| Verticale da bordo a bordo | a −Massimo y (o a 0) | a +Massimo y |

Sulla linea il colore cambia lungo il tratto. Con la scala automatica il campo segue i massimi del momento; con lo zoom resta attaccato agli assi, quindi un punto tiene il suo colore. I punti fuori scala prendono il colore del bordo.

**Zoom con il mouse.** **Rotella**: ingrandisce o rimpicciolisce attorno al puntatore. **Trascina**: sposta la vista. **Maiusc + trascina**: ingrandisce il rettangolo disegnato. **Doppio clic** o il pulsante **Vista intera** dell'etichetta «Zoom ×…»: torna a tutto il grafico. Su touch: due dita. Da tastiera (con il grafico selezionato): **+** e **−**, **0** per la vista intera. Lo zoom è solo una vista: non cambia le Proprietà. Mentre è attivo la scala automatica è ferma, così la vista non salta quando arrivano punti.

## Esempi

### 1. La traiettoria di un braccio

```
Finestra «Banco prova»
└ Colonna (radice)
  └ Piano cartesiano  cp1  Titolo «Braccio»  Scala bloccata  Massimo x 10  Massimo y 8  Unità mm
    porte: braccio (Linea interpolata, Gradiente sul valore: distanza, massimo 10)
```

```
[Intervallo (setInterval): 100 ms] impulso ──▶ leggi [readFile: ~/braccio.json, JSON] contenuto ──▶ braccio [Piano cartesiano: Braccio]
```

A ogni lettura il file contiene `{"x": …, "y": …}`: la posizione si aggiunge alla traiettoria, blu vicino all'origine e rossa verso i 10 mm. Dopo 1000 punti i più vecchi spariscono.

### 2. Un bersaglio

Stream **colpi** con **Linea** Nessuna, **Gradiente sulla posizione**, **Forma** Cerchio dallo 0, da verde a rosso, **Mostra sullo sfondo**: i colpi vicini al centro sono verdi, quelli lontani rossi, e lo sfondo fa vedere le zone.

### 3. Una funzione

```
[Campiona f: x * sin(x), da −8 a 8] punti {x, y} ──▶ curva [Piano cartesiano: Funzione]
```

[Campiona f](num.sample) manda la lista dei punti; lo stream **curva** ha **Linea** Interpolata, **Ordine** Per x e **Punti** no. Ogni lista arrivata sostituisce la curva di prima; dove la funzione non ha un valore (y `null`) la linea si interrompe.

## Accessibilità e tastiera

**Tab** per raggiungerlo; le frecce passano da un punto all'altro in ordine di x (compare il riquadro), **Inizio** e **Fine** vanno al primo e all'ultimo, **Invio** manda il punto su **punto scelto**, **Esc** toglie la scelta; **+**, **−** e **0** per lo zoom. **Mostra come tabella**: una riga per punto con stream, x, y (e z se c'è). PNG e CSV contengono anche i punti.

## Vedi anche

- [Dispersione](charts.scatter) e [Linee](charts.line) per grafici più semplici
- [Campiona f](num.sample) per disegnare una funzione
- [Grafici cartesiani](logicstudio-cartesian)
