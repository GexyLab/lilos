# Dispersione

`charts.scatter` · Grafici · [Grafici](logicstudio-charts) · versione 1

Un punto per ogni coppia di valori (x, y), senza linee: per vedere se due misure vanno insieme (più sole, più crescita; più ore, più errori). Ogni serie ha il suo colore.

## Proprietà

| Proprietà | Valori | Predefinito | Descrizione |
|---|---|---|---|
| **Titolo** | testo (traducibile) | vuoto | Scritto sopra il grafico; dà anche il nome ai file PNG e CSV. |
| **Altezza (px)** | da 20 a 2000 | 200 | L'altezza del disegno. |
| **Legenda** | sì/no | sì | Mostra la legenda (da due serie in su). |
| **Unità** | testo | vuoto | L'unità della **y**: sopra l'asse verticale e dopo i valori y. |
| **Decimali** | da 0 a 10 | vuoto | Cifre dopo la virgola della y nel riquadro e nella tabella. |
| **Minimo (vuoto: automatico)** | numero | vuoto | Il valore in fondo all'asse verticale (y). |
| **Massimo (vuoto: automatico)** | numero | vuoto | Il valore in cima all'asse verticale (y). |
| **Punti tenuti per serie** | da 10 a 100000 | 1000 | Oltre, va via il punto arrivato per primo (vale anche il limite dell'amministratore). |
| **Colori** | `standard`, `blue` | `standard` | 8 colori diversi, oppure 6 toni di blu. |
| **Pulsanti vista tabella, PNG e CSV** | sì/no | sì | I tre pulsanti in alto a destra. |
| **Scala dell'asse x (numeri)** | Lineare, Logaritmica | Lineare | Vedi «Scala logaritmica» sotto. Solo con le x numeriche. |
| **Scala dei valori** | Lineare, Logaritmica | Lineare | Vedi «Scala logaritmica» sotto. |
| **Etichette degli assi logaritmici** | Prefissi (1k, 10k), Potenze (10³) | Prefissi | Come sono scritti i numeri degli assi con la scala logaritmica. |
| **Nome dell'asse dei valori** | testo (traducibile) | vuoto | Scritto sull'asse 1 (quello a sinistra, dentro). |
| **Assi dei valori** | 1, 2, 3, 4 | 1 | Quanti assi dei valori. Vedi «Più assi dei valori»; con più di uno compaiono le proprietà degli assi 2–4. |
| **Allinea le tacche degli assi** | sì/no | sì | Con 2 o più assi: le tacche degli altri assi seguono quelle dell'asse 1. |
| **Asse 2 (destra)**: nome, unità, minimo, massimo, scala, decimali | come l'asse 1 | vuoto, scala lineare | L'asse 2 sta dentro, a destra. Solo con 2 o più assi. |
| **Asse 3 (sinistra, esterno)**: nome, unità, minimo, massimo, scala, decimali | come l'asse 1 | vuoto, scala lineare | L'asse 3 sta fuori, a sinistra. Solo con 3 o più assi. |
| **Asse 4 (destra, esterno)**: nome, unità, minimo, massimo, scala, decimali | come l'asse 1 | vuoto, scala lineare | L'asse 4 sta fuori, a destra. Solo con 4 assi. |
| **Zoom con il mouse** | sì/no | sì | Rotella, trascinamento e doppio clic (vedi «Zoom, grafici collegati e cursori»). |
| **Collega la x con (un nome comune ai grafici)** | testo | vuoto | I grafici della stessa finestra con lo stesso nome condividono zoom, spostamento e cursore. Vuoto: non collegato. |
| **Cursori A e B (clic sul grafico)** | sì/no | no | Un clic mette il cursore A, il successivo il B. Vedi «Zoom, grafici collegati e cursori». |

**Minimo** e **Massimo** valgono solo per la y: l'asse x si adatta sempre ai punti.

## Porte del suo oggetto nello schema

### Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **punti {x, y}** (`data`) | qualsiasi | Tutti i punti. Sostituisce quelli che c'erano. |
| **aggiungi punto** (`add`) | qualsiasi | Aggiunge un punto. |
| **pulisci** (`clear`) | impulso | Toglie tutti i punti. |
| **abilitato** (`enabled`) | sì/no | `false` lo rende più chiaro e lo spegne. |
| **visibile** (`visible`) | sì/no | `false` lo nasconde. |
| **vista x {min, max} (null: intera)** (`viewX`) | oggetto | Imposta la parte della x mostrata: `{min, max}` con numeri o date ISO; `null`: tutta. Nascosta nel blocco finché non è collegata. |

### Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **punto scelto** (`picked`) | oggetto | Il punto più vicino al clic (entro 24 pixel), o quello raggiunto con le frecce e **Invio**. |
| **Exception** (`error`) | oggetto | Come ogni blocco; oggi non ci passa niente. |
| **vista x {min, max}** (`viewX`) | oggetto | Quando chi guarda ingrandisce o sposta: `{min, max}` (le date come testo ISO); `null`: vista intera. Nascosta nel blocco finché non è collegata. |
| **cursore {cursor, x, values}** (`cursor`) | oggetto | A ogni clic con i cursori attivi: `{cursor: 'A' o 'B', x, values: {serie: valore}}`. Nascosta nel blocco finché non è collegata. |
| **differenza A–B {dx, dy}** (`difference`) | oggetto | Quando i due cursori ci sono: `{a, b, dx, dy: {serie: Δ}}`, con `dx` = B − A (in secondi su un asse del tempo) e `dy` la differenza di ogni serie. Nascosta nel blocco finché non è collegata. |

## Come funziona

**Le forme di dati**:

| Dati | Risultato |
|---|---|
| `[{"x": 10, "y": 21}, {"x": 12, "y": 24.5}]` | una serie di punti |
| `[[10, 21], [12, 24.5]]` | uguale, come coppie |
| `{"Serra 1": [[10, 21], [12, 24.5]], "Serra 2": [[11, 18], [14, 20]]}` | una serie per serra |
| `[{"name": "Serra 1", "data": [[10, 21]]}, {"name": "Serra 2", "data": [[11, 18]]}]` | uguale, come lista di serie |
| `[21, 24.5, 19]` | x = posizione (0, 1, 2) |

Regole:

- **La x deve essere un numero o una data** (una data ISO come `"2026-11-11T08:00:00Z"`, e allora l'asse x è il tempo). Le x a parole (`"Nord"`) non hanno un posto sull'asse: quei punti non si vedono e, se sono tutti così, il grafico dice «Nessun dato».
- Un punto senza x o senza y valida non si vede (ma resta nella tabella se ha la y).
- I numeri scritti come testo valgono: `["10", "21,5"]` è il punto (10; 21,5).
- Gli assi lasciano un po' di spazio attorno ai punti, così nessun punto sta su un bordo. L'asse y non comprende per forza lo zero.
- I punti non sono uniti e non sono ordinati: l'ordine conta solo per **Punti tenuti per serie** (va via il punto arrivato per primo).

**Aggiungi punto**: `{"x": 15, "y": 30}` o `[15, 30]` aggiunge alla prima serie; `{"x": 15, "y": 30, "series": "Serra 2"}` alla serie «Serra 2» (creata se non c'è). Un numero da solo usa come x quella dopo l'ultimo punto della serie.

**Punto scelto** manda:

| Campo | Contenuto |
|---|---|
| `series` | il nome della serie (vuoto se la serie non ha nome) |
| `x`, `y` | i valori del punto (sull'asse del tempo, x in millisecondi) |
| `index` | la posizione del punto tra tutti quelli visibili, ordinati per x, da 0 |

Il riquadro mostra il nome della serie (o «Punto»), la x e la y con unità e decimali.

**Scala logaritmica.** Con **Scala dei valori** su Logaritmica l'asse y è logaritmico: a passi uguali corrispondono rapporti uguali (×10 a ogni decade) e lo 0 non esiste. **Scala dell'asse x (numeri)** fa lo stesso per l'asse x, ma solo quando le x sono **numeri** (non date). Un punto con x o y ≤ 0 su un asse logaritmico non si disegna. Si disegnano solo i valori maggiori di 0: gli altri non si vedono e una nota in alto a destra dice quanti sono («N valori ≤ 0 non mostrati»). L'asse copre decadi intere (1, 10, 100…); **Minimo** e **Massimo**, se sono maggiori di 0, fissano gli estremi. **Etichette degli assi logaritmici** sceglie come scrivere i numeri: Prefissi (1, 10, 100, 1k, 10k, 1M) o Potenze (10⁰, 10³…). Serve lilOS 1.66.0 (Grafici 1.3.0); su un lilOS più vecchio l'asse resta lineare. Vedi [Grafici](logicstudio-charts).

## Più assi dei valori

Con **Assi dei valori** da 2 a 4 il grafico ha più assi, per misure con unità o grandezze diverse (gradi e percentuali, tensione e corrente):

- **Asse 1**: dentro, a sinistra. Sono le proprietà di sempre (nome, **Unità**, **Minimo**, **Massimo**, **Scala dei valori**, **Decimali**): un progetto salvato prima resta uguale.
- **Asse 2**: dentro, a destra. **Asse 3**: fuori, a sinistra. **Asse 4**: fuori, a destra. Nome, unità, minimo, massimo, scala e decimali di ognuno stanno nelle proprietà dell'asse.
- **Quale serie va su quale asse**: nei dati, il campo `axis` della serie, per esempio `[{ "name": "pressione", "axis": 2, "data": [...] }]`. Le serie senza indicazione vanno sull'asse 1.
- Un asse con **una sola serie** prende il colore di quella serie.
- La griglia è solo quella dell'asse 1. Le tacche degli altri assi sono allineate a quelle dell'asse 1 (stesso numero di divisioni, estremi tondi), salvo **Allinea le tacche degli assi** spento; un asse con un minimo o un massimo fissato a mano non viene allineato.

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

### 1. Ore di sole e crescita

```
Finestra «Crescita»
└ Colonna (radice)
  └ Dispersione  sc1  Titolo «Sole e crescita»  Unità «cm»
```

```
[Costante · Variabile (JSON): [[4, 1.2], [6, 1.9], [7, 2.4], [9, 3.1], [5, 1.5]]] valore ──▶ punti {x, y} [Dispersione: Sole e crescita]
```

Cinque punti che salgono da sinistra a destra: più ore di sole (x), più centimetri (y). Il riquadro sul punto più a destra dice «x 9», «y 3,1 cm».

### 2. Un punto a ogni misura

```
[Intervallo (setInterval): 60 s] impulso ──▶ leggi [readFile: ~/umidita.json, JSON] contenuto ──▶ aggiungi punto [Dispersione: Umidità e temperatura]
```

Il file contiene ogni volta un oggetto come `{"x": 22.5, "y": 61}` (temperatura e umidità di adesso). A ogni lettura si aggiunge un punto; dopo **Punti tenuti per serie** letture, i più vecchi spariscono.

### 3. Il punto scelto in una tabella

```
[Dispersione: Sole e crescita] punto scelto ──▶ aggiungi [Accumula (push con limite): max 10] lista ──▶ righe [Tabella: Punti scelti]
```

Ogni clic su un punto aggiunge una riga alla [Tabella](ui.table) con `series`, `x`, `y` e `index` di quel punto.

## Accessibilità e tastiera

**Tab** per raggiungerlo; le frecce passano da un punto all'altro in ordine di x (il punto si ingrandisce e compare il riquadro), **Inizio** e **Fine** vanno al primo e all'ultimo, **Invio** manda il punto su **punto scelto**, **Esc** toglie la scelta. **Mostra come tabella**: una riga per punto con Serie, x e y.

## Vedi anche

- [Linee](charts.line) per punti uniti in ordine di x
- [Istogramma](charts.histogram) per una misura sola
- [Accumula (push con limite)](coll.accumulate), [Tabella](ui.table)
- [Grafici](logicstudio-charts): le forme dei dati, i limiti, la tastiera
