# Campo vettoriale (u, v)

`fn.field` · Funzioni · [Funzioni e derivate](logicstudio-functions) · versione 1

Calcola un **campo vettoriale** nel piano, un vettore `(u, v)` in ogni punto di una griglia: dalle sue due componenti `u(x, y)` e `v(x, y)`, oppure come **gradiente** di una funzione `f(x, y)`. Manda il campo `{ x, y, u, v }`, pronto per le frecce o le linee di campo.

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **u(x, y)** (`u`) | testo | La prima componente, come testo. Se non è collegato vale l'impostazione **u(x, y)**. |
| **v(x, y)** (`v`) | testo | La seconda componente, come testo. Se non è collegato vale l'impostazione **v(x, y)**. |
| **f(x, y) (gradiente)** (`f`) | testo | La funzione di cui fare il gradiente, nel modo **Il gradiente**. Se non è collegato vale l'impostazione **Funzione**. Nascosta di serie: si mostra con l'occhio nelle Proprietà. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **campo { x, y, u, v }** (`field`) | oggetto | Il campo: `x` e `y` sono i valori dei nodi e `u[j][i]`, `v[j][i]` le due componenti in `(x[i], y[j])` (`null` dove non c'è un valore finito). Si collega a [Campo vettoriale](cart.vector) o [Linee di campo](cart.streamlines). |
| **intensità \|F\| (griglia)** (`magnitude`) | oggetto | Una griglia `{ x, y, z }` con la lunghezza del vettore `√(u² + v²)` in ogni nodo (`null` dove u o v non c'è): per colorare lo sfondo con una [Mappa di colori](cart.colormap) o con le [Curve di livello](cart.contour). Nascosta di serie: si mostra con l'occhio nelle Proprietà. |
| **Exception** (`error`) | oggetto | L'errore del blocco, con uno dei messaggi della sezione **Errori**. Nascosta di serie: si mostra con l'occhio nelle Proprietà. |

## Impostazioni

| Impostazione | Valori | Predefinito | Cosa fa |
|---|---|---|---|
| **Campo** (`mode`) | Le sue componenti u(x, y) e v(x, y) / Il gradiente di f(x, y) | Le sue componenti | Da dove viene il campo. |
| **u(x, y) (se u non è collegato)** (`exprU`) | un testo | `-y` | La prima componente. Si vede solo nel modo **componenti**. |
| **v(x, y) (se v non è collegato)** (`exprV`) | un testo | `x` | La seconda componente. Si vede solo nel modo **componenti**. |
| **Funzione (se f non è collegato)** (`expr`) | un testo | `x * exp(-x^2 - y^2)` | La funzione di cui fare il gradiente. Si vede solo nel modo **gradiente**. |
| **Variabili** (`variables`) | due nomi | `x, y` | I nomi delle due variabili. |
| **x da**, **x a** (`xFrom`, `xTo`) | numeri o espressioni | `-2`, `2` | Gli estremi di x (**x a** più grande di **x da**). |
| **Nodi lungo x** (`nx`) | intero da 2 a 250 | 21 | Quanti valori di x. |
| **y da**, **y a** (`yFrom`, `yTo`) | numeri o espressioni | `-2`, `2` | Gli estremi di y. |
| **Nodi lungo y** (`ny`) | intero da 2 a 250 | 21 | Quanti valori di y. |

## Come funziona

- Nel modo **Le sue componenti** il campo è `(u(x, y), v(x, y))`: di serie `(−y, x)`, una rotazione intorno all'origine. Se **u** o **v** è collegato ma non è ancora arrivato niente, il blocco aspetta.
- Nel modo **Il gradiente** il campo è `∇f = (∂f/∂x, ∂f/∂y)`: le derivate parziali sono simboliche, e dove la funzione non si deriva in forma chiusa si usano le differenze centrali.
- I nodi sono ugualmente distanziati tra gli estremi, come in [Griglia z = f(x, y)](fn.grid), ma di serie sono **21 × 21** (le frecce troppo fitte non si leggono); ogni lato al massimo 250.
- Dove una componente non ha un valore finito, vale `null`, senza errore.
- Valori e nodi sono arrotondati a 15 cifre significative.
- Se niente è collegato agli ingressi, il blocco gira **una volta all'avvio dello schema** con le impostazioni.

## Esempi

### 1. Una rotazione

**u** = `y`, **v** = `-x`, x e y = −2, 0, 2 (3 nodi): `u` è `[[-2,-2,-2],[0,0,0],[2,2,2]]` e `v` è `[[2,0,-2],[2,0,-2],[2,0,-2]]`.

```
[Campo vettoriale (u, v)] campo ──▶ dati [Campo vettoriale]
```

### 2. Il gradiente di un paraboloide

Modo **Il gradiente**, funzione `x^2 + y^2`, x e y da 0 a 2 con 3 nodi: `u` è `[[0,2,4],[0,2,4],[0,2,4]]` (cioè `2x`) e `v` è `[[0,0,0],[2,2,2],[4,4,4]]` (cioè `2y`). Le frecce puntano verso l'esterno.

### 3. Linee di campo con lo sfondo a colori

```
[Campo vettoriale (u, v)] campo ──▶ dati [Linee di campo]
[Campo vettoriale (u, v)] intensità |F| (griglia) ──▶ griglia o campo [Linee di campo]
```

L'intensità arriva a una porta aggiunta **griglia o campo** del grafico e colora lo sfondo sotto le linee quando **Colori delle griglie sotto le linee** è attivo.

## Errori

| Messaggio | Quando |
|---|---|
| Espressione vuota | Una componente (o la funzione) è vuota. |
| Espressione non valida al carattere N: … | Una funzione è scritta male (vedi la pagina [Funzioni e derivate](logicstudio-functions)). |
| f deve essere un'espressione di testo, come «x^2 + 1» | Su un ingresso arriva qualcosa che non è un testo né un numero. |
| Parametro senza valore: … (dagli un valore con il blocco Funzione f(x); le variabili sono x, y) | Una funzione contiene un nome che non è una delle due variabili. |
| Variabili: servono due nomi, come «x, y» / Variabili: i due nomi devono essere diversi | **Variabili** non va bene. |
| Nome di variabile non valido: «…» / «…» è una costante, non può essere la variabile | Un nome non va bene (deve cominciare con una lettera o `_`; non `pi` né `e`). |
| x da: serve un numero (o un'espressione come pi/2), non «…» | Un estremo non è un numero (per gli altri: «x a», «y da», «y a»; vuoto: «x da: serve un numero»). |
| x: «a» deve essere più grande di «da» | **x a** non è più grande di **x da** (per l'asse y: «y: …»). |
| Nodi lungo x: da 2 a 250 | **Nodi lungo x** non è un intero tra 2 e 250 (per l'asse y: «Nodi lungo y»). |

## Vedi anche

- [Griglia z = f(x, y)](fn.grid) per una superficie `z = f(x, y)`
- [Campo vettoriale](cart.vector) e [Linee di campo](cart.streamlines) per disegnare il campo
- [Gradiente ∇f](num.gradient) per il gradiente in un punto solo
- [Funzioni e derivate](logicstudio-functions), la sintassi delle espressioni e tutti i blocchi
- [Come funziona un blocco](ide/blocks)
