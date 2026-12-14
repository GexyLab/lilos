# Interpolazione su una griglia (interp2)

`num.interpolate2` · Analisi numerica · [Analisi numerica](logicstudio-numeric) · versione 1

Prende una **griglia** di valori `z` data su una rete di punti (x, y) e ne dà il valore **in mezzo**: in un punto solo, in una lista di punti o su una nuova griglia più fitta. È l'`interp2` di MATLAB, con tre metodi: bilineare, nodo più vicino, spline bicubica.

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **griglia { x, y, z }** (`grid`) | qualsiasi | La griglia: un oggetto `{ x, y, z }` con `z[j][i]` il valore in `(x[i], y[j])`, come quello di [Griglia z = f(x, y)](fn.grid) e di [Da punti sparsi a una griglia (griddata)](num.griddata). Va bene anche una sola matrice (le x sono 1, 2, 3… e le y pure), o un testo JSON. Le x e le y devono crescere (se vanno al contrario, la griglia è rigirata). |
| **x (numero o lista)** (`x`) | qualsiasi | Dove calcolare lungo x: un numero, un'espressione, una lista di numeri o un testo di numeri separati da spazi o punti e virgola. Se non è collegato vale l'impostazione **x**. |
| **y (numero o lista)** (`y`) | qualsiasi | Lo stesso per le y. Se non è collegato vale l'impostazione **y**. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **griglia (nuova)** (`grid`) | oggetto | La nuova griglia `{ x, y, z }`, quando x o y sono una lista (o sono vuoti, per infittire). Si collega a [Superficie 3D](p3d.surface), [Curve di livello](cart.contour) o [Mappa di colori](cart.colormap). |
| **valore in (x, y)** (`value`) | numero | Il valore, quando x e y sono due numeri. |
| **Exception** (`error`) | oggetto | L'errore del blocco, con uno dei messaggi della sezione **Errori**. Nascosta di serie: si mostra con l'occhio nelle Proprietà. |

Esce una sola delle due: **valore in (x, y)** con due numeri, **griglia (nuova)** in tutti gli altri casi.

## Impostazioni

| Impostazione | Valori | Predefinito | Cosa fa |
|---|---|---|---|
| **Metodo** (`method`) | Lineare (bilineare) / Nodo più vicino / Cubica (spline bicubica) | Lineare (bilineare) | **Lineare** guarda i 4 nodi intorno al punto. **Nodo più vicino** dà il valore del nodo più vicino (a metà strada, quello con la x e la y più grandi). **Cubica** passa una spline cubica not-a-knot lungo x e poi lungo y: più liscia, e non accetta buchi nella griglia. |
| **x (se l'ingresso non è collegato; vuoto: infittisci)** (`x`) | un testo (numero, espressione o lista) | vuoto | Dove calcolare lungo x quando l'ingresso **x** non è collegato. Vuoto: si usano le x della griglia, infittite. |
| **y (se l'ingresso non è collegato; vuoto: infittisci)** (`y`) | un testo | vuoto | Lo stesso per le y. |
| **Infittisci k volte (senza x e y)** (`refine`) | intero da 2 a 10 | 4 | Quanti punti per ogni intervallo della griglia quando x o y sono vuoti: tra due nodi si mettono k − 1 valori in più. |

## Come funziona

Il blocco aspetta di avere un valore su tutti gli ingressi collegati; con niente collegato calcola una volta all'avvio dello schema con le impostazioni.

- Con x e y **vuoti** (di serie) la griglia è **infittita**: una griglia 3 × 3 con **Infittisci** 4 diventa 9 × 9, con i nodi originali ai loro posti. Se è vuoto solo uno dei due, solo quell'asse è infittito.
- Con un **numero** per x e per y esce il solo **valore**. Con una lista (o un numero e una lista) esce una **griglia** sui punti chiesti: `z[j][i]` è il valore in `(x[i], y[j])`.
- Un punto **fuori dalla griglia** non dà errore: il valore è `null` (un buco, che i grafici saltano). Anche vicino a un buco della griglia (un valore `null` o non numerico) i metodi lineare e più vicino danno `null`.
- Il metodo **Cubica** è esatto per i polinomi fino al terzo grado in x e in y (il paraboloide `x² + y²` torna esatto); lungo un asse con meno di 3 nodi usa la retta. Se la griglia ha un buco dà un errore.
- I valori escono arrotondati a 12 cifre significative.
- Limiti: la griglia di partenza al massimo 1000 × 1000 nodi; quella nuova al massimo 1000 valori per asse e 250000 nodi in tutto.

## Esempi

### 1. Un valore in mezzo

La griglia `z = x² + y²` con x, y = 0, 1, 2 (`z` è `[[0,1,4],[1,2,5],[4,5,8]]`), in (0.5, 0.5):

```
[Griglia z = f(x, y): x^2 + y^2, 0 → 2] griglia ──▶ griglia [Interpolazione su una griglia (interp2): x 0.5, y 0.5]
[Interpolazione su una griglia (interp2)] valore in (x, y) ──▶ valore [Print (console.log)]
```

**Lineare** dà `1`, **Nodo più vicino** `2`, **Cubica** `0.5` (il valore esatto di `0.5² + 0.5²`).

### 2. Una griglia più fitta

```
[Griglia z = f(x, y)] griglia ──▶ griglia [Interpolazione su una griglia (interp2): Cubica, infittisci 4] griglia (nuova) ──▶ dati [Superficie 3D]
```

Con x e y vuoti la griglia 3 × 3 diventa 9 × 9; la superficie è molto più liscia che con i soli 9 nodi.

### 3. Una riga di valori

**x** `0.5 1.5` e **y** `1` (come testi nelle impostazioni) sulla griglia dell'esempio 1: esce la griglia `{ "x": [0.5, 1.5], "y": [1], "z": [[1.5, 3.5]] }`.

## Errori

| Messaggio | Quando |
|---|---|
| Serve una griglia sull'ingresso griglia | L'ingresso **griglia** non è collegato. |
| Serve una griglia { x, y, z } o una matrice | L'ingresso non è una griglia né una matrice. |
| Griglia troppo grande: al massimo 1000 × 1000 | La griglia di partenza ha più di 1000 righe o colonne. |
| La griglia non torna: … valori di x e … di y, ma z è … × … | Le liste x e y non hanno la lunghezza delle colonne e delle righe di `z`. |
| Le x e le y della griglia devono essere numeri | Un valore di x o di y non è un numero. |
| Le x della griglia devono crescere, senza ripetizioni | Le x (o, per le y, «Le y della griglia…») non sono in ordine né tutte diverse. |
| La griglia deve avere almeno 2 righe e 2 colonne | Con **Cubica**, la griglia è troppo piccola. |
| La griglia ha dei buchi: il metodo cubico non li accetta (usa lineare o più vicino) | Con **Cubica**, un valore di `z` non è un numero. |
| Infittisci: da 2 a 10 | **Infittisci k volte** non è un intero tra 2 e 10. |
| x: serve un numero (o un'espressione come pi/2), non «…» | Un valore di x è un testo che non è un numero (per una lista: «x, elemento N: …»). Lo stesso per «y». |
| La lista delle x ha più di 10000 elementi | La lista è troppo lunga. |
| Troppi valori di x: al massimo 1000 | La lista ha più di 1000 valori (lo stesso per y). |
| Griglia troppo grande: … × … nodi, al massimo 250000 | La nuova griglia ha troppi nodi. |

## Vedi anche

- [Da punti sparsi a una griglia (griddata)](num.griddata) per avere la griglia da punti misurati
- [Griglia z = f(x, y)](fn.grid) per una griglia da una formula
- [Superficie 3D](p3d.surface), [Curve di livello](cart.contour) e [Mappa di colori](cart.colormap) per disegnarla
- [Interpolazione](num.interpolate) per i dati in una variabile
- [Analisi numerica](logicstudio-numeric), tutti i blocchi del pacchetto
- [Come funziona un blocco](ide/blocks)
