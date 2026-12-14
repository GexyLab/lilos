# Linee

`charts.line` · Grafici · [Grafici](logicstudio-charts) · versione 1

Una o più serie di valori, ognuna disegnata come una linea che unisce i suoi punti. Va bene per un andamento: le vendite mese per mese, una temperatura nel tempo, una misura ripetuta.

## Proprietà

| Proprietà | Valori | Predefinito | Descrizione |
|---|---|---|---|
| **Titolo** | testo (traducibile) | vuoto | Scritto sopra il grafico; dà anche il nome ai file PNG e CSV. |
| **Altezza (px)** | da 20 a 2000 | 200 | L'altezza del disegno, in pixel. La larghezza è quella del contenitore. |
| **Legenda** | sì/no | sì | Mostra la legenda (solo da due serie in su). |
| **Unità** | testo | vuoto | Scritta sopra l'asse e dopo ogni valore, per esempio `°C` o `k€`. |
| **Decimali** | da 0 a 10 | vuoto | Le cifre dopo la virgola nel riquadro dei valori e nella tabella. Vuoto: fino a 3, quante servono. |
| **Minimo (vuoto: automatico)** | numero | vuoto | Il valore in fondo all'asse. |
| **Massimo (vuoto: automatico)** | numero | vuoto | Il valore in cima all'asse. |
| **Punti tenuti per serie** | da 10 a 100000 | 1000 | Oltre, va via il punto più vecchio. Vale anche il limite dell'amministratore (vedi sotto). |
| **Colori** | `standard`, `blue` | `standard` | 8 colori diversi, oppure 6 toni di blu. |
| **Pulsanti vista tabella, PNG e CSV** | sì/no | sì | I tre pulsanti in alto a destra. |
| **Scala dell'asse x (numeri)** | Lineare, Logaritmica | Lineare | Vedi «Scala logaritmica» sotto. Solo con le x numeriche. |
| **Scala dei valori** | Lineare, Logaritmica | Lineare | Vedi «Scala logaritmica» sotto. |
| **Etichette degli assi logaritmici** | Prefissi (1k, 10k), Potenze (10³) | Prefissi | Come sono scritti i numeri degli assi con la scala logaritmica. |
| **Nome dell'asse dei valori** | testo (traducibile) | vuoto | Scritto sull'asse 1 (quello a sinistra, dentro). |
| **Assi dei valori** | 1, 2, 3, 4 | 1 | Quanti assi dei valori. Vedi «Più assi dei valori»; con più di uno compaiono le proprietà degli assi 2–4. |
| **Allinea le tacche degli assi** | sì/no | sì | Con 2 o più assi: le tacche degli altri assi seguono quelle dell'asse 1. |
| **Disposizione degli assi** | Sovrapposti, Pannelli impilati (uno per asse) | Sovrapposti | Con 2 o più assi: tutti nello stesso riquadro, oppure un pannello per asse, tutti con la stessa x. |
| **Asse 2 (destra)**: nome, unità, minimo, massimo, scala, decimali | come l'asse 1 | vuoto, scala lineare | L'asse 2 sta dentro, a destra. Solo con 2 o più assi. |
| **Asse 3 (sinistra, esterno)**: nome, unità, minimo, massimo, scala, decimali | come l'asse 1 | vuoto, scala lineare | L'asse 3 sta fuori, a sinistra. Solo con 3 o più assi. |
| **Asse 4 (destra, esterno)**: nome, unità, minimo, massimo, scala, decimali | come l'asse 1 | vuoto, scala lineare | L'asse 4 sta fuori, a destra. Solo con 4 assi. |
| **Zoom con il mouse** | sì/no | sì | Rotella, trascinamento e doppio clic (vedi «Zoom, grafici collegati e cursori»). |
| **Collega la x con (un nome comune ai grafici)** | testo | vuoto | I grafici della stessa finestra con lo stesso nome condividono zoom, spostamento e cursore. Vuoto: non collegato. |
| **Cursori A e B (clic sul grafico)** | sì/no | no | Un clic mette il cursore A, il successivo il B. Vedi «Zoom, grafici collegati e cursori». |

## Porte del suo oggetto nello schema

### Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **dati (lista o oggetto)** (`data`) | qualsiasi | Sostituisce tutti i dati. Forme accettate: vedi sotto. |
| **aggiungi punto** (`add`) | qualsiasi | Aggiunge un punto in fondo a una serie (o un punto per serie). |
| **pulisci** (`clear`) | impulso | Toglie tutti i punti; le serie restano, vuote. |
| **abilitato** (`enabled`) | sì/no | `false` lo rende più chiaro e lo spegne (niente clic, riquadro, tastiera). |
| **visibile** (`visible`) | sì/no | `false` lo nasconde. |
| *serie aggiunte* | qualsiasi | Una per serie (vedi sotto): ogni numero che arriva è un punto di quella serie, adesso. |
| **vista x {min, max} (null: intera)** (`viewX`) | oggetto | Imposta la parte della x mostrata: `{min, max}` con numeri o date ISO; `null`: tutta. Nascosta nel blocco finché non è collegata. |

### Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **punto scelto** (`picked`) | oggetto | Il punto su cui chi guarda fa clic o preme **Invio**. |
| **Exception** (`error`) | oggetto | Come ogni blocco; per questa componente oggi non ci passa niente. |
| **vista x {min, max}** (`viewX`) | oggetto | Quando chi guarda ingrandisce o sposta: `{min, max}` (le date come testo ISO); `null`: vista intera. Nascosta nel blocco finché non è collegata. |
| **cursore {cursor, x, values}** (`cursor`) | oggetto | A ogni clic con i cursori attivi: `{cursor: 'A' o 'B', x, values: {serie: valore}}`. Nascosta nel blocco finché non è collegata. |
| **differenza A–B {dx, dy}** (`difference`) | oggetto | Quando i due cursori ci sono: `{a, b, dx, dy: {serie: Δ}}`, con `dx` = B − A (in secondi su un asse del tempo) e `dy` la differenza di ogni serie. Nascosta nel blocco finché non è collegata. |

## Porte aggiuntive

Oltre a **dati** e **aggiungi punto**, puoi dare al grafico un ingresso per ogni serie, fino a **8**. Le aggiungi dalle **Proprietà** con **Aggiungi ingresso**: nell'editor della finestra con il grafico selezionato, oppure nello schema con il suo oggetto selezionato. Si chiamano «serie 1», «serie 2»… e **il nome della porta è il nome della serie** (legenda, riquadro, tabella, **punto scelto**). Vedi [L'oggetto di una componente](ide/components).

- Un **numero** (anche scritto come testo, `"21,5"`) è un punto di quella serie all'**istante in cui arriva nella finestra**. Un testo che non è un numero è ignorato.
- `[x, y]` o `{"x": …, "y": …}` mettono il punto a quella x.
- Con almeno una porta aggiunta **l'asse x è sempre il tempo**: anche su **dati** e **aggiungi punto** usa date ISO (o millisecondi). Le serie partono vuote, nell'ordine delle porte.
- A differenza di [Tempo reale](charts.live) il grafico non scorre: tiene i punti (fino a **Punti tenuti per serie**) e l'asse va dal primo all'ultimo.

Ogni porta aggiunta ha un'impostazione **Asse dei valori** (da 1 a 4, di serie 1): sceglie su quale asse sta la serie. Vedi «Più assi dei valori».

## Come funziona

Il grafico parte vuoto («Nessun dato»). Ogni valore su **dati** lo ridisegna da capo con quei dati; ogni valore su **aggiungi punto** aggiunge un punto a quelli che ci sono.

**L'asse x** si sceglie dai dati (vedi [Grafici](logicstudio-charts) per tutte le forme):

- **numeri** (`[3, 5, 4]` usa le posizioni 0, 1, 2; `[[1, 2.5], [4, 3]]` usa 1 e 4): i punti sono messi in ordine di x, anche se arrivano in disordine;
- **date ISO** (`"2026-11-11"`, `"2026-11-11T08:30:00Z"`): l'asse è il tempo, con etichette come «08:30» o «11 nov»;
- **categorie** (testi come `"Gen"`): restano nell'ordine in cui arrivano, a distanza uguale.

**I valori** (la y) sono numeri; `"21,5"` vale 21,5. Un punto senza valore (o con un testo che non è un numero) **interrompe la linea**: la linea riprende al punto dopo.

**Più serie**: ogni serie ha la sua linea e il suo colore. Con un oggetto nome → lista (`{"Nord": [3, 4], "Sud": [5, 6]}`), una lista di serie (`[{"name": "Nord", "data": […]}]`), un oggetto categoria → serie (`{"Gen": {"Nord": 3, "Sud": 5}}`) o righe di tabella (`[{"mese": "Gen", "Nord": 3, "Sud": 5}]`).

**I pallini** sui punti si vedono solo quando c'è spazio: con molti punti resta solo la linea.

**Aggiungi punto**:

- un numero va in fondo alla prima serie. Se la serie ha x numeriche, la nuova x è quella dopo l'ultima (0, 1, 2…); se l'asse è il tempo, è l'ora in cui il punto arriva nella finestra; se ci sono categorie, il punto diventa una categoria nuova, chiamata con un numero;
- `{"x": "Apr", "y": 7}` o `[x, y]` mettono il punto alla x data (sull'asse dei numeri o del tempo, al posto giusto in ordine);
- `{"Nord": 3, "Sud": 5}` aggiunge un punto a ogni serie con quel nome, creando le serie che mancano; `{"x": "Apr", "Nord": 3, "Sud": 5}` le mette tutte alla x «Apr»;
- `{"y": 5, "series": "Sud"}` sceglie la serie per nome.

**Quanti punti**: ogni serie tiene al massimo il più piccolo tra **Punti tenuti per serie** e il limite **Punti tenuti per serie dei grafici** dell'amministratore (1000 di serie). Oltre, va via il punto più vecchio (con x numeriche o di tempo: quello con la x più piccola).

**Punto scelto**: un clic vicino a una x (o **Invio** dopo averla raggiunta con le frecce) manda un oggetto con:

| Campo | Contenuto |
|---|---|
| `x` | la x: il numero, la categoria (testo) o, sull'asse del tempo, i millisecondi |
| `time` | solo sull'asse del tempo: la data ISO, per esempio `"2026-11-11T08:30:00.000Z"` |
| `values` | i valori di ogni serie visibile a quella x: `{"Nord": 3, "Sud": 5}` (una serie senza nome si chiama «Valore») |
| `index` | la posizione di quella x tra quelle con un valore, da 0 |
| `series`, `y` | solo con un clic del mouse e più serie: la serie più vicina al punto del clic e il suo valore |

**Scala logaritmica.** Con **Scala dei valori** su Logaritmica l'asse y è logaritmico: a passi uguali corrispondono rapporti uguali (×10 a ogni decade) e lo 0 non esiste. **Scala dell'asse x (numeri)** fa lo stesso per l'asse x, ma solo quando le x sono **numeri**: con date o categorie non conta. Si disegnano solo i valori maggiori di 0: gli altri non si vedono e una nota in alto a destra dice quanti sono («N valori ≤ 0 non mostrati»). L'asse copre decadi intere (1, 10, 100…); **Minimo** e **Massimo**, se sono maggiori di 0, fissano gli estremi. **Etichette degli assi logaritmici** sceglie come scrivere i numeri: Prefissi (1, 10, 100, 1k, 10k, 1M) o Potenze (10⁰, 10³…). Serve lilOS 1.66.0 (Grafici 1.3.0); su un lilOS più vecchio l'asse resta lineare. Vedi [Grafici](logicstudio-charts).

## Più assi dei valori

Con **Assi dei valori** da 2 a 4 il grafico ha più assi, per misure con unità o grandezze diverse (gradi e percentuali, tensione e corrente):

- **Asse 1**: dentro, a sinistra. Sono le proprietà di sempre (nome, **Unità**, **Minimo**, **Massimo**, **Scala dei valori**, **Decimali**): un progetto salvato prima resta uguale.
- **Asse 2**: dentro, a destra. **Asse 3**: fuori, a sinistra. **Asse 4**: fuori, a destra. Nome, unità, minimo, massimo, scala e decimali di ognuno stanno nelle proprietà dell'asse.
- **Quale serie va su quale asse**: con le porte aggiunte, l'impostazione della porta **Asse dei valori** (il pulsante ⚙ accanto alla porta, nelle **Proprietà**); nei dati, il campo `axis` della serie, per esempio `[{ "name": "pressione", "axis": 2, "data": [...] }]`. Le serie senza indicazione vanno sull'asse 1.
- Un asse con **una sola serie** prende il colore di quella serie.
- La griglia è solo quella dell'asse 1. Le tacche degli altri assi sono allineate a quelle dell'asse 1 (stesso numero di divisioni, estremi tondi), salvo **Allinea le tacche degli assi** spento; un asse con un minimo o un massimo fissato a mano non viene allineato.
- **Disposizione degli assi**: **Sovrapposti** (di serie) disegna tutto nello stesso riquadro; **Pannelli impilati, uno per asse** fa un pannello per asse, tutti della stessa altezza e con la stessa x.

## Zoom, grafici collegati e cursori

**Zoom con il mouse** (proprietà **Zoom con il mouse**, di serie acceso):

- **Rotella** e **trascinamento** cambiano solo la x: la rotella ingrandisce attorno al puntatore, il trascinamento sposta la vista.
- **Maiusc + trascina** un rettangolo: ingrandisce la x e tutti gli assi dei valori.
- La **rotella sopra un asse** ingrandisce solo quell'asse.
- **Doppio clic** o tasto **0**: la vista intera. I tasti **+** e **−** ingrandiscono e rimpiccioliscono.

**Collega la x con.** Scrivi lo stesso nome in più grafici della stessa finestra: condividono lo zoom e lo spostamento della x e il cursore al passaggio del mouse, e i loro riquadri di disegno sono allineati. Si collegano solo i grafici con la x dello stesso tipo (tempo con tempo, numeri con numeri). Lo si può fare tra Linee, Aree, Dispersione, Tempo reale, Gradini, Steli, Barre di errore, Spettrogramma, [Diagramma di Bode](ctlc.bode) e [Risposta nel tempo](ctlc.time).

**Cursori A e B.** Con **Cursori A e B** acceso, un clic sul grafico mette il cursore A, il clic dopo il B; un terzo clic ricomincia da A. **Esc** li toglie. Un riquadro mostra **Δx**, **1/Δx** e il **Δ** di ogni serie. Il cursore al passaggio del mouse mostra il campione più vicino.

**Porte nascoste.** Compaiono nel blocco solo quando le colleghi: l'ingresso **vista x** (cambia la parte di x mostrata) e le uscite **vista x** (quando chi guarda ingrandisce o sposta), **cursore** e **differenza** (vedi le tabelle delle porte).

> Serve **lilOS 1.68.0** (SDK 0.52.0). Un lilOS più vecchio ignora queste impostazioni.

## Esempi

### 1. Pioggia per mese, due città

```
Finestra «Meteo»
└ Colonna (radice)
  └ Linee  line1  Titolo «Pioggia»  Unità «mm»
```

```
[Costante · Variabile (JSON): {"Gen": {"Roma": 80, "Milano": 58}, "Feb": {"Roma": 72, "Milano": 49}, "Mar": {"Roma": 61, "Milano": 70}}] valore ──▶ dati [Linee: Pioggia]
```

Un oggetto i cui valori sono tutti oggetti è letto come **categoria → serie**: l'asse ha Gen, Feb, Mar e ci sono due linee, Roma e Milano, con la legenda. Il riquadro su «Feb» dice «Roma 72 mm», «Milano 49 mm».

> Attenzione all'ordine delle chiavi: con `{"Roma": {"Gen": 80, …}, "Milano": {…}}` le categorie sarebbero Roma e Milano e le serie i mesi. Se i tuoi dati sono fatti così, usa la forma nome → lista: `{"Roma": [80, 72, 61], "Milano": [58, 49, 70]}` (x = 0, 1, 2) oppure `{"Roma": [["Gen", 80], ["Feb", 72], ["Mar", 61]], "Milano": [["Gen", 58], ["Feb", 49], ["Mar", 70]]}`.

### 2. Misure con la data, lette da un file

Il file `~/misure.json` contiene:

```
[{"t": "2026-11-11T08:00:00Z", "v": 18.5}, {"t": "2026-11-11T09:00:00Z", "v": 19.2}, {"t": "2026-11-11T10:00:00Z", "v": 21}]
```

```
[All'avvio (main)] impulso ──▶ leggi [readFile: ~/misure.json, JSON] contenuto ──▶ dati [Linee: Serra]
```

Le x sono date ISO: l'asse è il tempo, con le ore nell'ora locale di chi guarda. Un clic sul secondo punto manda `{"x": 1794387600000, "time": "2026-11-11T09:00:00.000Z", "values": {"Valore": 19.2}, "index": 1}`.

### 3. Un contatore che cresce, un punto alla volta

```
[Intervallo (setInterval): 2 s] impulso ──▶ più [Incrementa (++)] conteggio ──▶ aggiungi punto [Linee: Contatore]
[Pulsante: Ricomincia] premuto ──▶ pulisci [Linee: Contatore]
```

Ogni 2 secondi arriva un numero (1, 2, 3…): il primo punto ha x = 0, il secondo x = 1, e così via. Il [Pulsante](ui.button) svuota il grafico; il punto dopo riparte da x = 0 (il blocco [Incrementa (++)](core.increment) invece continua: collega **premuto** anche al suo **azzera** se vuoi ripartire da capo). Se chiudi e riapri la finestra vedi un solo punto, l'ultimo: per tenere la storia usa [Accumula (push con limite)](coll.accumulate) e **dati** (vedi [Grafici](logicstudio-charts)).

## Accessibilità e tastiera

Il grafico si raggiunge con **Tab**; le frecce passano da una x all'altra e mostrano il riquadro dei valori, **Inizio** e **Fine** vanno alla prima e all'ultima, **Invio** manda il punto su **punto scelto**, **Esc** toglie la scelta. Un lettore di schermo legge il riassunto («Pioggia, Grafico a linee, 2 serie (Roma, Milano), 6 punti, valori da 49 mm a 80 mm») e annuncia ogni x raggiunta. **Mostra come tabella** dà gli stessi dati in una tabella: una riga per x, una colonna per serie.

## Vedi anche

- [Aree](charts.area) per l'area sotto la linea, [Tempo reale](charts.live) per i valori che scorrono, [Mini linea](charts.spark)
- [Accumula (push con limite)](coll.accumulate), [Incrementa (++)](core.increment), [Now (data e ora)](core.now)
- [Grafici](logicstudio-charts): le forme dei dati, i limiti, la tastiera
