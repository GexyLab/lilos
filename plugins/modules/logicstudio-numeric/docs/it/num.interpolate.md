# Interpolazione

`num.interpolate` · Analisi numerica · [Analisi numerica](logicstudio-numeric) · versione 1

Trova una curva che **passa esattamente per** i punti dati, e dà il valore in un punto qualsiasi in mezzo (o una lista di punti), con nove metodi: lineare, polinomio di Lagrange, spline cubiche (naturale e not-a-knot), cubiche che rispettano la forma dei dati (pchip e makima) e tre a gradini (punto più vicino, precedente, successivo).

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **x** (`x`) | lista | La lista delle x (non serve che siano in ordine). |
| **y** (`y`) | lista | La lista delle y, oppure una lista di punti `{x, y}` o `[x, y]`. |
| **in** (`at`) | qualsiasi | Dove calcolare: un numero, un'espressione, o una lista di numeri. Se non è collegato vale l'impostazione **x**. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **y** (`y`) | qualsiasi | Il valore (o i valori, se **in** è una lista) della curva. |
| **f (funzione)** (`f`) | testo | La curva come funzione di testo, da collegare agli altri blocchi (per esempio [Campiona f](num.sample)). Esce solo con i metodi **Lineare**, **Spline cubica naturale** e **Polinomio di Lagrange** (fino a 12 punti); non esce se sarebbe più lunga di 2000 caratteri (tanti punti). |
| **Exception** (`error`) | oggetto | L'errore del blocco, con uno dei messaggi della sezione **Errori**. Nascosta di serie: si mostra con l'occhio nelle Proprietà. |

## Impostazioni

| Impostazione | Valori | Predefinito | Cosa fa |
|---|---|---|---|
| **Metodo** (`method`) | Lineare / Polinomio di Lagrange / Spline cubica naturale / Spline cubica not-a-knot (spline di MATLAB) / Cubica che rispetta la forma (pchip) / Akima modificata (makima) / Punto più vicino / Punto precedente (a gradini) / Punto successivo (a gradini) | Spline cubica naturale | Vedi la tabella **I metodi** qui sotto. |
| **x (se l'ingresso non è collegato)** (`at`) | un testo (numero o espressione) | `0` | Dove calcolare quando l'ingresso **in** non è collegato: un numero o un'espressione come `pi/2`. |
| **Ammetti x fuori dai dati** (`extrapolate`) | sì / no | no | Se attivata, si può chiedere un x fuori dall'intervallo dei dati (si prolunga il primo o l'ultimo pezzo). |
| **Variabile della funzione** (`variable`) | un testo | `x` | Il nome della variabile nella funzione di testo. |

### I metodi

| Metodo | Come è la curva | Quando usarlo |
|---|---|---|
| **Lineare** (`linear`) | Segmenti tra un punto e il successivo. | Il caso più semplice e più prevedibile: mai oltre i dati. |
| **Polinomio di Lagrange** (`lagrange`) | L'unico polinomio che passa per tutti i punti. | Pochi punti e una legge polinomiale; con tanti punti oscilla (al massimo 60). |
| **Spline cubica naturale** (`spline`) | Pezzi di terzo grado, lisci, con la curvatura nulla agli estremi. | Dati lisci; è la scelta di serie. |
| **Spline cubica not-a-knot (spline di MATLAB)** (`notaknot`) | Pezzi di terzo grado lisci come sopra, ma i primi due pezzi e gli ultimi due sono un solo cubo. | Come la `spline` di MATLAB; ricostruisce esattamente qualsiasi cubica (la naturale no). |
| **Cubica che rispetta la forma (pchip)** (`pchip`) | Pezzi di terzo grado che non superano mai i dati vicini. | Niente sbalzi: dati monotoni restano monotoni. |
| **Akima modificata (makima)** (`makima`) | Pezzi di terzo grado con poche ondulazioni. | Dati con tratti piatti: restano piatti, senza i sovra-sbalzi della spline. |
| **Punto più vicino** (`nearest`) | A gradini: vale il dato più vicino (a metà strada, quello a destra). | Una tabella di valori, un codice. |
| **Punto precedente (a gradini)** (`previous`) | A gradini: vale il dato che sta a sinistra. | Un valore che resta fino al cambio successivo (una tariffa, un livello). |
| **Punto successivo (a gradini)** (`next`) | A gradini: vale il dato che sta a destra. | Come sopra, ma il valore vale già prima del dato. |

**f**, la curva come testo, esiste solo per **Lineare**, **Spline cubica naturale** e **Polinomio di Lagrange** (fino a 12 punti): gli altri metodi danno solo **y**.

## Come funziona

Il blocco aspetta di avere un valore su tutti gli ingressi collegati e calcola a ogni nuovo valore; non parte da solo all'avvio.

- I dati sono ordinati per x e i valori che non sono numeri sono tolti. Servono almeno 2 punti, al massimo 5000 (60 per Lagrange).
- Fuori dall'intervallo dei dati si ha un errore, a meno di attivare **Ammetti x fuori dai dati**: allora si prolunga il primo o l'ultimo pezzo (la spline naturale diventa una retta; con **pchip**, **makima** e **not-a-knot** si prolunga il primo o l'ultimo pezzo cubico; con **Punto più vicino**, **precedente** e **successivo** vale il primo o l'ultimo dato).
- La funzione **f** usa `max(0, x − x₀)` per unire i pezzi, così è una formula normale: la spline per (0, 0), (1, 1), (2, 4) è `0.5x + 0.5x^3 - max(0, x - 1)^3`. Con Lagrange è il polinomio. Con più di circa 40 punti la formula supera i 2000 caratteri e **f** non esce. Con **Lagrange** **f** esce solo fino a 12 punti.

## Esempi

### 1. Una retta a pezzi

Dati (0, 0), (1, 1), (2, 4), metodo **Lineare**, in 1.5:

```
[Costante · Variabile (JSON): [0, 1, 2]] ──▶ x [Interpolazione]
[Costante · Variabile (JSON): [0, 1, 4]] ──▶ y
[Costante · Variabile: 1.5]             ──▶ in
```

**y** vale `2.5`, e **f** è `x + 2 * max(0, x - 1)`.

### 2. Una curva liscia

Gli stessi dati con la **Spline cubica naturale**:

```
[Interpolazione: spline] y ──▶ valore [Print (console.log)]
```

In 1.5 vale `2.3125`; passa esattamente per (0, 0), (1, 1), (2, 4).

### 3. Un polinomio

I punti di `x^3` in 0…4 con **Lagrange**, in 2.5:

```
[Interpolazione: Lagrange] y ──▶ valore [Print (console.log)]
```

Scrive `15.625` (2.5 al cubo): il polinomio è proprio `x^3`.

### 4. Un gradino senza sbalzi

I dati 0, 0, 0, 1, 1, 1 su x = 0…5, in 3.5 (un gradino tra 2 e 3):

```
[Costante · Variabile (JSON): [0, 1, 2, 3, 4, 5]] ──▶ x [Interpolazione: metodo]
[Costante · Variabile (JSON): [0, 0, 0, 1, 1, 1]] ──▶ y
[Costante · Variabile: 3.5]                     ──▶ in
```

Con **Polinomio di Lagrange** vale circa `1.203`, con la **Spline cubica naturale** circa `1.102`, con **not-a-knot** `1.125`: tutti superano 1, il valore più alto dei dati. Con **pchip**, **makima** e **Lineare** vale `1`. In 2.9 **pchip** e **makima** danno `0.972` (la curva sale piano e non supera mai 1).

### 5. A gradini

I punti (0, 10), (1, 20), (2, 30), in 1.5: **Punto più vicino** dà `30` (a metà strada vale quello a destra), **Punto precedente** `20`, **Punto successivo** `30`.

## Errori

| Messaggio | Quando |
|---|---|
| Servono dei dati: una lista di numeri o di punti | L'ingresso non è una lista. |
| Le liste x e y hanno lunghezze diverse (… e …) | Le due liste non hanno lo stesso numero di elementi. |
| Serve una lista di numeri per le x | L'ingresso **x** non è una lista. |
| Servono almeno 2 punti | Dopo aver tolto gli elementi che non sono numeri restano meno di 2 punti. |
| Troppi punti per interpolare (al massimo 5000) | I dati hanno più di 5000 punti. |
| Il polinomio di Lagrange è instabile con più di 60 punti: usa la spline | Con **Polinomio di Lagrange** i dati hanno più di 60 punti. |
| Due punti hanno la stessa x (…) | Nei dati c'è due volte la stessa x. |
| x = … è fuori dai dati (da … a …) | Il punto chiesto è fuori dall'intervallo dei dati e **Ammetti x fuori dai dati** è spenta. |
| x: serve un numero | Il valore **x** è vuoto o non è un numero. |
| x: serve un numero (o un'espressione come pi/2), non «…» | Il valore **x** è un testo che non è un numero né un'espressione di numeri (per esempio `abc`). |
| x: l'infinito non è ammesso qui | Il valore **x** è `inf` o `∞`. |
| La lista delle x ha più di 10000 elementi | Il punto è una lista troppo lunga. |
| Nome di variabile non valido: «…» | Un nome di variabile non va bene (deve cominciare con una lettera o `_`, al massimo 16 caratteri; non può essere una funzione né `pi` o `e`). |

## Vedi anche

- [Interpolazione su una griglia (interp2)](num.interpolate2) per i dati in due variabili, e [Da punti sparsi a una griglia (griddata)](num.griddata) per punti sparsi
- [Regressione (fit)](num.fit) per una curva che passa vicino ai punti senza toccarli tutti
- [Campiona f](num.sample) per ottenere dati da una funzione
- [Ricampiona (resample)](sig.resample) per ricampionare un segnale
- [Dispersione](charts.scatter) per disegnare i punti
- [Analisi numerica](logicstudio-numeric), tutti i blocchi del pacchetto
- [Funzioni e derivate](logicstudio-functions), la sintassi delle funzioni
- [Come funziona un blocco](ide/blocks)
