# Griglia z = f(x, y)

`fn.grid` · Funzioni · [Funzioni e derivate](logicstudio-functions) · versione 1

Calcola una funzione di **due variabili** `z = f(x, y)` su una griglia di punti ugualmente distanziati e manda la griglia `{ x, y, z }`: pronta per una superficie 3D, per le curve di livello o per una mappa di colori.

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **f (funzione)** (`f`) | testo | La funzione, come testo (per esempio `x*exp(-x^2 - y^2)`). Se non è collegato vale l'impostazione **Funzione**. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **griglia { x, y, z }** (`grid`) | oggetto | La griglia: `x` sono i valori di x dei nodi, `y` quelli di y, e `z[j][i]` il valore della funzione in `(x[i], y[j])`; `null` dove la funzione non ha un valore finito. Si collega a [Superficie 3D](p3d.surface), [Curve di livello](cart.contour) o [Mappa di colori](cart.colormap). |
| **Exception** (`error`) | oggetto | L'errore del blocco, con uno dei messaggi della sezione **Errori**. Nascosta di serie: si mostra con l'occhio nelle Proprietà. |

## Impostazioni

| Impostazione | Valori | Predefinito | Cosa fa |
|---|---|---|---|
| **Funzione (se f non è collegato)** (`expr`) | un testo (fino a 2000 caratteri) | `x * exp(-x^2 - y^2)` | La funzione, quando **f** non è collegato. |
| **Variabili** (`variables`) | due nomi separati da virgola o spazio | `x, y` | I nomi delle due variabili: il primo è l'asse x, il secondo l'asse y. |
| **x da** (`xFrom`) | un numero o un'espressione | `-2` | Il primo valore di x. |
| **x a** (`xTo`) | un numero o un'espressione | `2` | L'ultimo valore di x (più grande di **x da**). |
| **Nodi lungo x** (`nx`) | intero da 2 a 250 | 41 | Quanti valori di x, estremi compresi. |
| **y da** (`yFrom`) | un numero o un'espressione | `-2` | Il primo valore di y. |
| **y a** (`yTo`) | un numero o un'espressione | `2` | L'ultimo valore di y (più grande di **y da**). |
| **Nodi lungo y** (`ny`) | intero da 2 a 250 | 41 | Quanti valori di y, estremi compresi. |

## Come funziona

La funzione arriva dall'ingresso **f** oppure, se **f** non è collegato, dall'impostazione **Funzione**. Se **f** è collegato ma non è ancora arrivato niente, il blocco aspetta. Come si scrive una funzione è spiegato nella pagina [Funzioni e derivate](logicstudio-functions), sezione «Le espressioni».

- Le due variabili sono quelle dell'impostazione **Variabili** (di serie `x` e `y`): ogni altro nome nella funzione è un parametro senza valore e dà un errore.
- I nodi sono ugualmente distanziati: la x del nodo `i` (da 0 a n−1) è `da + (a − da) · i / (n − 1)`, quindi il primo è proprio **da** e l'ultimo proprio **a**. Gli estremi possono essere espressioni come `pi/2`.
- Dove la funzione non ha un valore finito (`1/x` in 0, `sqrt(x)` sotto zero) il valore è `null` e il blocco **non** dà errore: i grafici lasciano un buco.
- Ogni lato ha al massimo **250 nodi** (62500 in tutto): per una superficie liscia bastano 40-100.
- Valori e nodi sono arrotondati a 15 cifre significative.
- Se niente è collegato a **f**, il blocco gira **una volta all'avvio dello schema** con le impostazioni.

## Esempi

### 1. Una piccola griglia

Funzione `x*y`, x e y da −2 a 2 con 3 nodi: la griglia ha x e y `[-2, 0, 2]` e z `[[4, 0, -4], [0, 0, 0], [-4, 0, 4]]` (la riga è la y, la colonna la x).

### 2. Dove la funzione non esiste

Funzione `1/x`, x da −1 a 1 con 3 nodi: ogni riga di z è `[-1, null, 1]`.

### 3. Una superficie

```
[Griglia z = f(x, y)] griglia ──▶ dati [Superficie 3D]
```

Con la funzione di serie, un picco e una buca: x e y da −2 a 2, 41 × 41 nodi. Per vederla come mappa di colori o con le curve di livello collega la stessa griglia a [Mappa di colori](cart.colormap) o [Curve di livello](cart.contour).

### 4. Più fitta con l'interpolazione

```
[Griglia z = f(x, y): 11 × 11 nodi] griglia ──▶ griglia [Interpolazione su una griglia (interp2)] griglia (nuova) ──▶ dati [Superficie 3D]
```

## Errori

| Messaggio | Quando |
|---|---|
| Espressione vuota | La funzione è vuota. |
| Espressione non valida al carattere N: … | La funzione è scritta male (vedi la pagina [Funzioni e derivate](logicstudio-functions)). |
| Espressione troppo lunga (al massimo 2000 caratteri) | La funzione ha più di 2000 caratteri. |
| f deve essere un'espressione di testo, come «x^2 + 1» | Su **f** arriva qualcosa che non è un testo né un numero. |
| Parametro senza valore: … (dagli un valore con il blocco Funzione f(x); le variabili sono x, y) | La funzione contiene un nome che non è una delle due variabili. |
| Variabili: servono due nomi, come «x, y» | **Variabili** non ha due nomi. |
| Variabili: i due nomi devono essere diversi | I due nomi sono uguali. |
| Nome di variabile non valido: «…» | Un nome non va bene (deve cominciare con una lettera o `_`). |
| «…» è una costante, non può essere la variabile | Un nome è `pi` o `e`. |
| x da: serve un numero (o un'espressione come pi/2), non «…» | Un estremo non è un numero (per gli altri: «x a», «y da», «y a»). |
| x da: serve un numero | Un estremo è vuoto. |
| x: «a» deve essere più grande di «da» | **x a** non è più grande di **x da** (per l'asse y: «y: …»). |
| Nodi lungo x: da 2 a 250 | **Nodi lungo x** non è un intero tra 2 e 250 (per l'asse y: «Nodi lungo y»). |

## Vedi anche

- [Campo vettoriale (u, v)](fn.field) per le frecce di un campo di due variabili
- [Tabella valori](fn.table) per una funzione di una variabile
- [Superficie 3D](p3d.surface), [Curve di livello](cart.contour) e [Mappa di colori](cart.colormap) per disegnare la griglia
- [Interpolazione su una griglia (interp2)](num.interpolate2) per una griglia più fitta
- [Funzioni e derivate](logicstudio-functions), la sintassi delle espressioni e tutti i blocchi
- [Come funziona un blocco](ide/blocks)
