# Mappa di colori

`cart.colormap` · Grafici · [Grafici cartesiani](logicstudio-cartesian) · versione 1

Un **colore per ogni cella** di una griglia, visto dall'alto: dove il valore è alto il colore è caldo, dove è basso è freddo (o come sceglie la mappa). Come `imagesc` e `pcolor` di MATLAB. Va bene per il calore su una piastra, una mappa d'ordine, un campo di intensità. Gli assi possono essere logaritmici e si ingrandisce con il mouse come nel [Piano cartesiano](cart.plane).

## Proprietà

| Proprietà | Valori | Predefinito | Descrizione |
|---|---|---|---|
| **Titolo** (`label`) | testo (traducibile) | vuoto | Scritto sopra il grafico; dà anche il nome ai file PNG e CSV. |
| **Altezza (px)** (`height`) | da 60 a 2000 | 320 | L'altezza del disegno. |
| **Legenda** (`legend`) | sì/no | sì | Mostra la legenda. |
| **Pulsanti vista tabella, PNG e CSV** (`tools`) | sì/no | sì | I tre pulsanti in alto a destra. Nell'editor della finestra non si vedono. |
| **Colori** (`colormap`) | Viridis, Turbo, Cividis, Magma, Freddo–caldo, Caldo, Grigio | Viridis | La mappa di colori. |
| **Barra dei colori** (`colorbar`) | sì/no | sì | La barra con la scala dei colori, a destra. |
| **Valore del primo colore (vuoto: il più piccolo)** (`min`), **Valore dell'ultimo colore (vuoto: il più grande)** (`max`) | numeri | vuoti | Gli estremi della scala dei colori. |
| **Nome dell'asse x** (`xLabel`), **Nome dell'asse y** (`yLabel`) | testo (traducibile) | `x`, `y` | Scritti accanto agli assi. |
| **Unità di x** (`xUnit`), **Unità di y** (`yUnit`), **Unità dei valori** (`unit`) | testo | vuoto | Dopo il nome dell'asse e dopo i valori nel riquadro; l'ultima accompagna anche la barra dei colori. |
| **Decimali** (`decimals`) | da 0 a 10 | vuoto | Cifre dopo la virgola nel riquadro e nella tabella. |
| **Scala dell'asse x** (`xScale`), **Scala dell'asse y** (`yScale`) | Lineare, Logaritmica | Lineare | Un asse logaritmico: i nodi con quel valore ≤ 0 non contano per l'intervallo. |
| **Etichette degli assi logaritmici** (`logLabels`) | Prefissi (1k, 10k), Potenze (10³) | Prefissi | Come sono scritti i numeri degli assi logaritmici. |
| **Stessa scala sui due assi (1:1)** (`square`) | sì/no | no | Un'unità è lunga uguale su x e su y. |
| **Griglia** (`grid`) | sì/no | no | Le linee leggere della griglia. |
| **Zoom con il mouse** (`zoom`) | sì/no | sì | Rotella, trascinamento e doppio clic. Nell'editor della finestra è spento. |
| **Colori** (`shading`) | Uno per cella, Sfumati (interpolati) | Uno per cella | Uno per cella: ogni cella è un rettangolo di un solo colore. Sfumati: i colori passano dolcemente da un nodo all'altro. |

Il nome della proprietà è lo stesso della mappa di colori, **Colori**: la prima (`colormap`) sceglie la mappa, la seconda (`shading`) come si riempiono le celle.

## Porte del suo oggetto nello schema

### Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **griglie (e campi)** (`data`) | qualsiasi | Sostituisce tutto: una griglia, un campo, una lista (anche `{ name, data }`) o un oggetto nome → dati; vale anche un testo JSON. |
| una porta per ogni **griglia o campo** (ingressi aggiunti, fino a 8) | qualsiasi | Una griglia o un campo; il nome della porta è il nome nella legenda. Il testo vuoto toglie i dati. |
| **pulisci** (`clear`) | impulso | Toglie tutti i dati. |
| **vista intera** (`whole`) | impulso | Toglie lo zoom. Nascosta di serie. |
| **abilitato** (`enabled`), **visibile** (`visible`) | sì/no | `false` lo spegne o lo nasconde. |

### Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **punto scelto** (`picked`) | oggetto | Il punto sotto il clic: `x`, `y` e `z` (il valore della griglia); con un campo anche `u`, `v` e `magnitude` (la freccia più vicina, entro 20 pixel, o il campo nel punto). |

## Cosa mandare al grafico

- **Una griglia** `{ x, y, z }`: `x` ha n valori crescenti, `y` ne ha m, `z` è una matrice di m righe e n colonne, con `z[j][i]` nel punto (`x[i]`, `y[j]`). Un valore vuoto (`null`) o non numerico è un **buco**. Anche una **matrice** da sola va bene (gli assi diventano 1…n e 1…m).
- **Un campo** `{ x, y, u, v }` (vedi [Campo vettoriale](cart.vector)), insieme a una griglia: si disegna sopra, a frecce scure.
- **Più serie**: una porta aggiunta per ognuna (fino a 8), o una lista su **griglie (e campi)**. La scala dei colori è la stessa per tutte.

Quale blocco va a questo grafico:

| Blocco | Uscita |
|---|---|
| [Griglia z = f(x, y)](fn.grid) (`logicstudio-functions`) | **griglia { x, y, z }** (`grid`) |
| [Da punti sparsi a una griglia (griddata)](num.griddata) (`logicstudio-numeric`) | **griglia { x, y, z }** (`grid`) |
| [Interpolazione su una griglia (interp2)](num.interpolate2) (`logicstudio-numeric`) | **griglia (nuova)** (`grid`) |
| [Campo vettoriale (u, v)](fn.field) (`logicstudio-functions`), come griglia di colori | **intensità \|F\| (griglia)** (`magnitude`, nascosta) |

## Come funziona

- **Celle.** Con **Uno per cella** ogni nodo della griglia è il centro di una cella, che arriva a metà strada dai nodi vicini; il grafico copre mezza cella oltre il primo e l'ultimo nodo (con **Sfumati** solo tra il primo e l'ultimo nodo). Una cella con un buco (`null`) resta vuota.
- **Scala dei colori.** Dal valore più piccolo al più grande della griglia, o tra **Valore del primo colore** e **Valore dell'ultimo colore**; i valori fuori sono dello stesso colore degli estremi. La barra a destra la mostra.
- **Riquadro.** Passando sul grafico: x e y del puntatore, il valore di ogni griglia (con il nome della serie) e, se c'è un campo, `u`, `v` e il modulo della freccia più vicina (entro 20 pixel) o del campo nel punto.
- **Zoom con il mouse.** Rotella, trascina, Maiusc + trascina (un rettangolo), doppio clic, due dita; **+**, **−**, **0** da tastiera. La vista intera si rimette anche con **vista intera**.
- **Griglie grandi.** Una griglia con più di 1000 nodi per lato è disegnata con una riga e una colonna ogni tanto, e una nota sopra il grafico dice «Molti punti: alcune righe e colonne sono lasciate fuori».

## Come si legge

Il colore dice il valore, la forma delle macchie dice dove sta: una zona di un solo colore è uniforme, un passaggio brusco di colore è un salto. Per confrontare due mappe usa gli stessi estremi in **Valore del primo colore** e **Valore dell'ultimo colore**. Una mappa con celle ben visibili (Uno per cella) dice dove sono i dati veri; Sfumati è più bella ma inventa i valori tra i nodi.

## Esempi

### 1. La mappa di una funzione

```
[Griglia z = f(x, y)] griglia { x, y, z } ──▶ dati [Mappa di colori]
```

### 2. Dati misurati in punti sparsi

```
[Da punti sparsi a una griglia (griddata)] griglia { x, y, z } ──▶ dati [Mappa di colori]
```

Fuori dai punti misurati la griglia ha buchi, e la mappa li lascia vuoti.

## Accessibilità e tastiera

**Tab** per raggiungerlo; **+**, **−** e **0** per lo zoom. La scelta di un punto si fa con il mouse (il riquadro e il punto scelto non si raggiungono con le frecce). **Mostra come tabella**: con una sola griglia, una matrice (righe y, colonne x); altrimenti una riga per nodo o per freccia con serie, x, y, z, u e v. PNG e CSV hanno gli stessi dati. Su un lilOS più vecchio il grafico dice «Serve lilOS 1.67.0 o successivo».

## Vedi anche

- [Curve di livello](cart.contour), [Campo vettoriale](cart.vector) e [Linee di campo](cart.streamlines)
- [Superficie 3D](p3d.surface): la stessa griglia in tre dimensioni
- [Griglia z = f(x, y)](fn.grid)
- [Grafici cartesiani](logicstudio-cartesian)
