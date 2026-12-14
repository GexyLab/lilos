# Da punti sparsi a una griglia (griddata)

`num.griddata` · Analisi numerica · [Analisi numerica](logicstudio-numeric) · versione 1

Da punti misurati **sparsi** `(x, y, z)` (una mappa di temperature rilevate in alcuni posti, le quote di un rilievo) fa una **griglia regolare** `{ x, y, z }`, pronta per una superficie o una mappa di colori. È il `griddata` di MATLAB, con tre metodi: lineare sui triangoli di Delaunay, punto più vicino, spline biarmonica (`v4`).

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **x (o i punti { x, y, z })** (`x`) | lista | La lista delle x. Oppure, **senza** collegare **y** e **z**, una lista di punti `[{ x, y, z }, …]` o `[[x, y, z], …]`. |
| **y** (`y`) | lista | La lista delle y. |
| **z** (`z`) | lista | La lista dei valori z. |
| **x della griglia (vuoto: automatiche)** (`xq`) | lista | Le x dei nodi della griglia: numeri che crescono. Nascosta di serie: si mostra con l'occhio nelle Proprietà. |
| **y della griglia (vuoto: automatiche)** (`yq`) | lista | Le y dei nodi della griglia. Nascosta di serie. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **griglia { x, y, z }** (`grid`) | oggetto | La griglia: `z[j][i]` è il valore in `(x[i], y[j])`, `null` dove non c'è un valore. Si collega a [Superficie 3D](p3d.surface), [Curve di livello](cart.contour) o [Mappa di colori](cart.colormap). |
| **triangoli** (`triangles`) | numero | Quanti triangoli di Delaunay fanno la rete dei punti. Nascosta di serie: si mostra con l'occhio nelle Proprietà. |
| **Exception** (`error`) | oggetto | L'errore del blocco, con uno dei messaggi della sezione **Errori**. Nascosta di serie: si mostra con l'occhio nelle Proprietà. |

## Impostazioni

| Impostazione | Valori | Predefinito | Cosa fa |
|---|---|---|---|
| **Metodo** (`method`) | Lineare (triangoli di Delaunay) / Punto più vicino / Morbida (spline biarmonica, al massimo 500 punti) | Lineare (triangoli di Delaunay) | **Lineare**: i punti sono uniti in triangoli (Delaunay) e dentro ognuno il valore sta sul piano per i tre vertici. **Punto più vicino**: il valore del punto più vicino. **Morbida**: una superficie liscia che passa per tutti i punti, adatta a pochi punti. |
| **Fuori dai punti (l'involucro convesso)** (`outside`) | Vuoto (come MATLAB) / Il valore del punto più vicino | Vuoto (come MATLAB) | Che cosa mettere nei nodi fuori dall'**involucro convesso** dei punti (l'elastico teso intorno a tutti): `null` oppure il valore del punto più vicino. |
| **Nodi lungo x (griglia automatica)** (`nx`) | intero da 2 a 1000 | 50 | Quanti nodi in x quando **x della griglia** non è collegato. |
| **Nodi lungo y (griglia automatica)** (`ny`) | intero da 2 a 1000 | 50 | Quanti nodi in y quando **y della griglia** non è collegato. |

## Come funziona

Il blocco aspetta di avere un valore su tutti gli ingressi collegati e calcola a ogni nuovo valore; non parte da solo all'avvio.

- Ogni punto deve avere x, y e z numerici: se uno non li ha, il blocco si ferma con un errore che dice quale. I punti con **le stesse (x, y)** sono uniti in uno solo, con la **media** dei loro z. Servono almeno **3 punti diversi**, al massimo **5000**.
- Se **x della griglia** o **y della griglia** non sono collegati, i nodi sono **equidistanti** tra il minimo e il massimo dei punti (con le impostazioni **Nodi lungo x** e **Nodi lungo y**): i quattro angoli del rettangolo di solito stanno fuori dall'involucro convesso. Collegati, i nodi sono quelli dati (da 1 a 1000 numeri che crescono).
- **Lineare** e **Punto più vicino** danno un valore solo nei nodi **dentro l'involucro convesso** dei punti; fuori vale `null` (o, con **Fuori dai punti: il valore del punto più vicino**, il valore del punto più vicino). Anche **Morbida** dà un valore solo dentro l'involucro: fuori vale `null` o il valore del punto più vicino, come per gli altri due.
- **Morbida** passa per tutti i punti e li usa tutti insieme: al massimo **500 punti**, e con tanti punti è lenta. Con i metodi lineare e più vicino i punti possono essere 5000.
- Il numero dei nodi (`x × y`) può arrivare al massimo a 250000.
- I valori escono arrotondati a 12 cifre significative.

## Esempi

### 1. Cinque punti, una griglia 3 × 3

I punti (0, 0, 0), (1, 0, 1), (0, 1, 1), (1, 1, 2) e (0.5, 0.5, 1), **Nodi lungo x** e **y** 3, metodo **Lineare**:

```
[Costante · Variabile (JSON): [0, 1, 0, 1, 0.5]] ──▶ x [Da punti sparsi a una griglia (griddata)]
[Costante · Variabile (JSON): [0, 0, 1, 1, 0.5]] ──▶ y
[Costante · Variabile (JSON): [0, 1, 1, 2, 1]]   ──▶ z
[Da punti sparsi a una griglia (griddata)] griglia ──▶ dati [Superficie 3D]
```

La griglia ha x e y `[0, 0.5, 1]` e z `[[0, 0.5, 1], [0.5, 1, 1.5], [1, 1.5, 2]]` (il piano `z = x + y`); i **triangoli** sono 4.

### 2. Fuori dai punti

I punti (0, 0, 0), (2, 0, 2), (0, 2, 2), griglia 3 × 3 (un solo triangolo):

- con **Fuori dai punti: Vuoto**: z è `[[0, 1, 2], [1, 2, null], [2, null, null]]`;
- con **Il valore del punto più vicino**: `[[0, 1, 2], [1, 2, 2], [2, 2, 2]]`.

### 3. Punti come lista di oggetti

Basta collegare a **x** una lista di punti `[{ "x": 0, "y": 0, "z": 1 }, { "x": 1, "y": 0, "z": 2 }, …]`, senza **y** e **z**.

### 4. Una mappa di colori

```
[Da punti sparsi a una griglia (griddata)] griglia ──▶ dati [Mappa di colori]
```

Le misure sparse diventano una mappa a colori; con **Morbida** il passaggio da un colore all'altro è liscio.

## Errori

| Messaggio | Quando |
|---|---|
| Servono i punti: le liste x, y e z, oppure una lista di punti { x, y, z } su x | **x** non è una lista. |
| Servono le liste x, y e z | **y** o **z** non è una lista (e **x** non è una lista di punti). |
| Le liste x, y e z devono essere lunghe uguali (…, …, …) | Le tre liste non hanno lo stesso numero di elementi. |
| Troppi punti (al massimo 5000) | Ci sono più di 5000 punti. |
| Servono almeno 3 punti diversi | Dopo aver unito i punti uguali ne restano meno di 3. |
| Il punto N non ha x, y e z numerici | Il punto N (contando da 1) ha una x, una y o una z che non è un numero. |
| xq: serve una lista di numeri (vuota: griglia automatica) | A **x della griglia** è arrivato qualcosa che non è una lista (per **y della griglia**: «yq: …»). |
| I punti sono tutti su una linea: non fanno una superficie | I punti sono tutti allineati. |
| Il metodo biarmonico accetta al massimo 500 punti (ne sono arrivati …): usa il lineare | Con **Morbida**, più di 500 punti. |
| Il sistema non ha una sola soluzione (punti ripetuti?) | Con **Morbida**, i punti non permettono di calcolare la superficie. |
| Nodi lungo x: da 2 a 1000 | **Nodi lungo x** (o **y**: «Nodi lungo y») non è un intero tra 2 e 1000. |
| Troppi valori di xq: al massimo 1000 | La lista **x della griglia** (per **y della griglia**: «yq») ha più di 1000 valori. |
| I valori di xq devono crescere, senza ripetizioni | I nodi dati non sono in ordine crescente (per **y della griglia**: «yq»). |
| xq, elemento N: serve un numero (o un'espressione come pi/2), non «…» | Un nodo dato non è un numero (per **y della griglia**: «yq, elemento N: …»). |
| Griglia troppo grande: … × … nodi, al massimo 250000 | I nodi sono troppi. |

## Vedi anche

- [Interpolazione su una griglia (interp2)](num.interpolate2) per i valori in mezzo a una griglia
- [Interpolazione](num.interpolate) per i dati in una variabile
- [Superficie 3D](p3d.surface), [Curve di livello](cart.contour) e [Mappa di colori](cart.colormap) per disegnare la griglia
- [Analisi numerica](logicstudio-numeric), tutti i blocchi del pacchetto
- [Come funziona un blocco](ide/blocks)
