# Curve di livello

`cart.contour` · Grafici · [Grafici cartesiani](logicstudio-cartesian) · versione 1

Le **linee a valore costante** di una grandezza di due variabili, viste dall'alto: i livelli di una superficie, come le curve di livello di una carta. Come `contour` e `contourf` di MATLAB: **linee**, **fasce piene** tra un livello e l'altro e i **valori scritti** sulle linee. Gli assi possono essere logaritmici e si ingrandisce con il mouse come nel [Piano cartesiano](cart.plane).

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
| **Livelli (quanti, o i valori)** (`levels`) | un numero, o valori separati da spazi o punto e virgola | 10 | Un numero: quanti livelli tondi (da 1 a 60). Più numeri: proprio quei valori. |
| **Linee** (`lines`) | sì/no | sì | Disegna le linee di livello, del colore del loro livello (scure sopra le fasce piene). |
| **Fasce piene (contourf)** (`filled`) | sì/no | no | Riempie lo spazio tra due livelli con il colore della fascia. |
| **Valori sulle linee** (`labels`) | sì/no | no | Scrive il valore del livello su ogni linea (fino a tre volte per livello, mai troppo vicino). |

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
- **Un campo** `{ x, y, u, v }` (vedi [Campo vettoriale](cart.vector)), insieme a una griglia: si disegna sopra, a frecce scure. Così «livelli e frecce» è un solo grafico con due serie.
- **Più serie**: una porta aggiunta per ognuna (fino a 8), o una lista su **griglie (e campi)**. I livelli e i colori sono gli stessi per tutte, tra **Valore del primo colore** e **Valore dell'ultimo colore**.

Quale blocco va a questo grafico:

| Blocco | Uscita |
|---|---|
| [Griglia z = f(x, y)](fn.grid) (`logicstudio-functions`) | **griglia { x, y, z }** (`grid`) |
| [Da punti sparsi a una griglia (griddata)](num.griddata) (`logicstudio-numeric`) | **griglia { x, y, z }** (`grid`) |
| [Interpolazione su una griglia (interp2)](num.interpolate2) (`logicstudio-numeric`) | **griglia (nuova)** (`grid`) |
| [Campo vettoriale (u, v)](fn.field) (`logicstudio-functions`), come griglia di colori | **intensità \|F\| (griglia)** (`magnitude`, nascosta) |

## Come funziona

- **Livelli.** Sono i valori tondi tra il più piccolo e il più grande della griglia (o tra i due valori di colore, se li scrivi). Una cella con un buco non disegna niente.
- **Colori.** Una linea ha il colore del suo livello nella mappa; con le fasce piene, ogni fascia ha il colore del suo valore di mezzo e le linee diventano scure.
- **Riquadro.** Passando sul grafico: x e y del puntatore, il valore di ogni griglia (con il nome della serie) e, se c'è un campo, `u`, `v` e il modulo della freccia più vicina (entro 20 pixel) o del campo nel punto.
- **Zoom con il mouse.** Rotella, trascina, Maiusc + trascina (un rettangolo), doppio clic, due dita; **+**, **−**, **0** da tastiera. La vista intera si rimette anche con **vista intera**.
- **Griglie grandi.** Una griglia con più di 1000 nodi per lato è disegnata con una riga e una colonna ogni tanto, e una nota sopra il grafico dice «Molti punti: alcune righe e colonne sono lasciate fuori».

## Come si legge

Dove le linee sono **fitte** il valore cambia in fretta (un pendio ripido), dove sono **larghe** è quasi piatto. Linee chiuse attorno a un punto indicano un picco o una valle (il colore dice quale); due linee dello stesso livello che si avvicinano indicano una sella. Le fasce piene mostrano a colpo d'occhio le zone alte e basse.

## Esempi

### 1. I livelli di una funzione

```
[Griglia z = f(x, y): x * exp(-x^2 - y^2)] griglia { x, y, z } ──▶ dati [Curve di livello]
```

Con **Fasce piene** acceso e **Valori sulle linee** acceso si legge il valore di ogni zona.

### 2. Livelli e flusso insieme

Premi **Aggiungi ingresso** due volte («potenziale» e «campo»):

```
[Griglia z = f(x, y)] griglia { x, y, z } ──▶ potenziale [Curve di livello]
[Campo vettoriale (u, v)] campo { x, y, u, v } ──▶ campo [Curve di livello]
```

## Accessibilità e tastiera

**Tab** per raggiungerlo; **+**, **−** e **0** per lo zoom. La scelta di un punto si fa con il mouse (il riquadro e il punto scelto non si raggiungono con le frecce). **Mostra come tabella**: con una sola griglia, una matrice (righe y, colonne x); altrimenti una riga per nodo o per freccia con serie, x, y, z, u e v. PNG e CSV hanno gli stessi dati. Su un lilOS più vecchio il grafico dice «Serve lilOS 1.67.0 o successivo».

## Vedi anche

- [Mappa di colori](cart.colormap), [Campo vettoriale](cart.vector) e [Linee di campo](cart.streamlines)
- [Superficie 3D](p3d.surface): la stessa griglia in tre dimensioni
- [Griglia z = f(x, y)](fn.grid) e [Campo vettoriale (u, v)](fn.field)
- [Grafici cartesiani](logicstudio-cartesian)
