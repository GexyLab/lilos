# Campo vettoriale

`cart.vector` · Grafici · [Grafici cartesiani](logicstudio-cartesian) · versione 1

Le **frecce** di un campo di vettori (u, v) nel piano: una velocità, una forza, un gradiente. Come `quiver` di MATLAB. Sotto le frecce si può mettere una **griglia di colori** (per esempio l'intensità del campo). Gli assi possono essere logaritmici e si ingrandisce con il mouse come nel [Piano cartesiano](cart.plane).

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
| **Lunghezza delle frecce (× automatica)** (`arrowScale`) | da 0,1 a 10 | 1 | Quanto sono lunghe le frecce rispetto alla misura automatica. |
| **Spazio tra le frecce (px)** (`spacing`) | da 8 a 200 | 28 | La distanza, in pixel, tra una freccia e la successiva. |
| **Colore di frecce e linee** (`colorBy`) | Automatico, Quello della serie, Secondo l'intensità (modulo) | Automatico | Secondo l'intensità: il colore della mappa dà il modulo (da 0 al massimo). Automatico: il colore della serie, ma secondo l'intensità se non ci sono griglie sotto. |
| **Colori delle griglie sotto le frecce** (`background`) | sì/no | sì | Mostra, tenui, i colori delle griglie dietro le frecce. |

## Porte del suo oggetto nello schema

### Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **campi (e griglie sotto)** (`data`) | qualsiasi | Sostituisce tutto: una griglia, un campo, una lista (anche `{ name, data }`) o un oggetto nome → dati; vale anche un testo JSON. |
| una porta per ogni **campo o griglia** (ingressi aggiunti, fino a 8) | qualsiasi | Un campo o una griglia sotto; il nome della porta è il nome nella legenda. Il testo vuoto toglie i dati. |
| **pulisci** (`clear`) | impulso | Toglie tutti i dati. |
| **vista intera** (`whole`) | impulso | Toglie lo zoom. Nascosta di serie. |
| **abilitato** (`enabled`), **visibile** (`visible`) | sì/no | `false` lo spegne o lo nasconde. |

### Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **punto scelto** (`picked`) | oggetto | Il punto sotto il clic: `x`, `y` e, con una griglia, `z`; con un campo anche `u`, `v` e `magnitude` (la freccia più vicina, entro 20 pixel, o il campo nel punto). |

## Cosa mandare al grafico

- **Un campo su una griglia** `{ x, y, u, v }`: `x` e `y` come nella griglia, `u` e `v` sono due matrici di m righe e n colonne (le componenti del vettore in ogni nodo).
- **Un elenco di frecce** `[{ x, y, u, v }]`, o `{ x: [], y: [], u: [], v: [] }` di uguale lunghezza: vettori in punti sparsi. Le righe con un valore non numerico si lasciano fuori.
- **Una griglia** `{ x, y, z }` (o una matrice): i colori sotto le frecce.
- **Più serie**: una porta aggiunta per ognuna (fino a 8), o una lista su **campi (e griglie sotto)**.

Quale blocco va a questo grafico:

| Blocco | Uscita |
|---|---|
| [Campo vettoriale (u, v)](fn.field) (`logicstudio-functions`) | **campo { x, y, u, v }** (`field`); la sua uscita nascosta **intensità \|F\| (griglia)** (`magnitude`) va come griglia di colori sotto le frecce |

## Come funziona

- **Lunghezza delle frecce.** Non è la vera grandezza del vettore ma la sua misura **relativa**: la freccia più lunga misura 0,9 volte lo **Spazio tra le frecce** (per **Lunghezza delle frecce**), le altre in proporzione. La direzione e il confronto fra le frecce sono giusti; il numero lo dà il riquadro.
- **Quante frecce.** Su una griglia, circa una ogni **Spazio tra le frecce** pixel (si saltano nodi se sono più fitti); in un elenco, una per ogni voce. Al massimo 6000.
- **Colori.** Con **Automatico** le frecce sono del colore della serie; senza griglie sotto sono invece colorate secondo l'**intensità** (modulo), con la barra dei colori da 0 al massimo. **Secondo l'intensità** lo fa sempre.
- **Riquadro.** Passando sul grafico: x e y del puntatore, il valore di ogni griglia (con il nome della serie) e, se c'è un campo, `u`, `v` e il modulo della freccia più vicina (entro 20 pixel) o del campo nel punto.
- **Zoom con il mouse.** Rotella, trascina, Maiusc + trascina (un rettangolo), doppio clic, due dita; **+**, **−**, **0** da tastiera. La vista intera si rimette anche con **vista intera**.
- **Griglie grandi.** Una griglia con più di 1000 nodi per lato è disegnata con una riga e una colonna ogni tanto, e una nota sopra il grafico dice «Molti punti: alcune righe e colonne sono lasciate fuori».

## Come si legge

La freccia dice la **direzione** del campo in quel punto, la sua lunghezza (relativa) l'**intensità**. Frecce che escono da un punto sono una sorgente; che entrano, un pozzo; che girano attorno, un vortice. Con la griglia di colori sotto l'intensità si vede anche dove le frecce sono troppo piccole per essere lette.

## Esempi

### 1. Un campo e la sua intensità

Premi **Aggiungi ingresso** due volte («campo» e «intensità»):

```
[Campo vettoriale (u, v)] campo { x, y, u, v } ──▶ campo [Campo vettoriale]
[Campo vettoriale (u, v)] intensità |F| (griglia) ──▶ intensità [Campo vettoriale]
```

### 2. Il gradiente di una superficie

```
[Campo vettoriale (u, v): il gradiente di f(x, y)] campo { x, y, u, v } ──▶ dati [Campo vettoriale]
```

Le frecce vanno nella direzione in cui f cresce più in fretta.

## Accessibilità e tastiera

**Tab** per raggiungerlo; **+**, **−** e **0** per lo zoom. La scelta di un punto si fa con il mouse (il riquadro e il punto scelto non si raggiungono con le frecce). **Mostra come tabella**: con una sola griglia, una matrice (righe y, colonne x); altrimenti una riga per nodo o per freccia con serie, x, y, z, u e v. PNG e CSV hanno gli stessi dati. Su un lilOS più vecchio il grafico dice «Serve lilOS 1.67.0 o successivo».

## Vedi anche

- [Linee di campo](cart.streamlines): le stesse linee seguite dal campo
- [Curve di livello](cart.contour) e [Mappa di colori](cart.colormap)
- [Campo vettoriale (u, v)](fn.field)
- [Grafici cartesiani](logicstudio-cartesian)
