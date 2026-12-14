# Linee di campo

`cart.streamlines` · Grafici · [Grafici cartesiani](logicstudio-cartesian) · versione 1

Le **linee che seguono un campo** di vettori (u, v): dove andrebbe una particella lasciata cadere in un punto, come le linee di corrente di un fluido o le linee di forza di un campo elettrico. Come `streamline` di MATLAB. Le linee partono da punti scelti da te (**semi**) o da punti automatici. Sotto si può mettere una griglia di colori. Gli assi possono essere logaritmici e si ingrandisce con il mouse come nel [Piano cartesiano](cart.plane).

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
| **Lunghezza delle frecce (× automatica)** (`arrowScale`) | da 0,1 a 10 | 1 | Vale solo per un campo ad elenco di frecce. |
| **Spazio tra le frecce (px)** (`spacing`) | da 8 a 200 | 28 | Vale solo per un campo ad elenco di frecce. |
| **Colore di frecce e linee** (`colorBy`) | Automatico, Quello della serie, Secondo l'intensità (modulo) | Automatico | Secondo l'intensità: il colore della mappa dà il modulo (da 0 al massimo). Automatico: il colore della serie. |
| **Densità delle linee (da 1 a 10)** (`density`) | da 1 a 10 | 5 | Quanto sono fitte le linee: più alto, più linee e più vicine. |
| **Semi (x y; x y; …, vuoto: automatici)** (`seeds`) | coppie x y separate da punto e virgola | vuoto | I punti da cui partono le linee; ognuna prosegue da tutte e due le parti. Vuoto: i punti sono scelti dal grafico. |
| **Colori delle griglie sotto le linee** (`background`) | sì/no | no | Mostra, tenui, i colori delle griglie dietro le linee. |

**Lunghezza delle frecce** e **Spazio tra le frecce** contano solo se mandi il campo come elenco di frecce sparse (vedi sotto): un campo su una griglia è disegnato con linee, che hanno la loro densità.

## Porte del suo oggetto nello schema

### Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **campi (e griglie sotto)** (`data`) | qualsiasi | Sostituisce tutto: una griglia, un campo, una lista (anche `{ name, data }`) o un oggetto nome → dati; vale anche un testo JSON. |
| una porta per ogni **campo o griglia** (ingressi aggiunti, fino a 8) | qualsiasi | Un campo o una griglia sotto; il nome della porta è il nome nella legenda. Il testo vuoto toglie i dati. |
| **semi [{ x, y }] (dove partono le linee)** (`seeds`) | qualsiasi | I punti di partenza, come lista `[{ x, y }]` o `[[x, y]]` (anche come testo JSON o come testo «x y; x y»). Sostituisce i **Semi** delle Proprietà. Una lista vuota (o senza punti validi) torna ai punti automatici. |
| **pulisci** (`clear`) | impulso | Toglie tutti i dati. |
| **vista intera** (`whole`) | impulso | Toglie lo zoom. Nascosta di serie. |
| **abilitato** (`enabled`), **visibile** (`visible`) | sì/no | `false` lo spegne o lo nasconde. |

### Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **punto scelto** (`picked`) | oggetto | Il punto sotto il clic: `x`, `y`, `u`, `v` e `magnitude` (il campo nel punto), con una griglia anche `z`. |

## Cosa mandare al grafico

- **Un campo su una griglia** `{ x, y, u, v }`: `x` e `y` come nella griglia, `u` e `v` sono due matrici di m righe e n colonne (le componenti del vettore in ogni nodo). Le linee si calcolano interpolando tra i nodi.
- **Una griglia** `{ x, y, z }` (o una matrice): i colori sotto le linee.
- **Più serie**: una porta aggiunta per ognuna (fino a 8), o una lista su **campi (e griglie sotto)**.
- Un campo come **elenco di frecce** `[{ x, y, u, v }]` non ha linee da seguire: è disegnato a frecce, come nel [Campo vettoriale](cart.vector).

Quale blocco va a questo grafico:

| Blocco | Uscita |
|---|---|
| [Campo vettoriale (u, v)](fn.field) (`logicstudio-functions`) | **campo { x, y, u, v }** (`field`); la sua uscita nascosta **intensità \|F\| (griglia)** (`magnitude`) va come griglia di colori sotto le frecce |

## Come funziona

- **Le linee.** Ogni linea parte da un seme (o da un punto automatico) e va avanti e indietro lungo il campo. Si ferma al bordo del grafico, dove il campo è zero o ha un buco, quando si avvicina troppo a un'altra linea, o quando si chiude su se stessa. A metà c'è una freccia che dà il verso. Le linee più corte di circa 15 pixel si scartano.
- **Densità.** Le linee non si avvicinano più di circa 120 pixel diviso (densità + 1): con 5, circa 20 pixel.
- **Colori.** Con **Automatico** (e **Quello della serie**) le linee sono del colore della serie; **Secondo l'intensità** le colora con la mappa, da 0 al massimo del modulo, e la barra dei colori lo dice.
- **Riquadro.** Passando sul grafico: x e y del puntatore, il valore di ogni griglia (con il nome della serie) e, se c'è un campo, `u`, `v` e il modulo della freccia più vicina del campo nel punto (o della freccia più vicina, per un elenco di frecce).
- **Zoom con il mouse.** Rotella, trascina, Maiusc + trascina (un rettangolo), doppio clic, due dita; **+**, **−**, **0** da tastiera. La vista intera si rimette anche con **vista intera**.
- **Griglie grandi.** Una griglia con più di 1000 nodi per lato è disegnata con una riga e una colonna ogni tanto, e una nota sopra il grafico dice «Molti punti: alcune righe e colonne sono lasciate fuori».

## Come si legge

Le linee mostrano **dove va il flusso**: una linea è il percorso di una particella portata dal campo. Linee fitte e parallele sono un flusso regolare; linee che si aprono partono da una sorgente, che si chiudono vanno in un pozzo; linee chiuse su se stesse sono vortici. Le linee non si incrociano mai (salvo nei punti dove il campo è zero), e dove sono più vicine il campo è più forte.

## Esempi

### 1. Le linee di un campo

```
[Campo vettoriale (u, v)] campo { x, y, u, v } ──▶ dati [Linee di campo]
```

### 2. Linee che partono dove le scegli

```
[Campo vettoriale (u, v)] campo { x, y, u, v } ──▶ dati [Linee di campo]
[Lista di punti [{ x, y }]] ──▶ semi [Linee di campo]
```

Ogni punto della lista è un seme: la linea passa da lì, in tutti e due i versi.

## Accessibilità e tastiera

**Tab** per raggiungerlo; **+**, **−** e **0** per lo zoom. La scelta di un punto si fa con il mouse (il riquadro e il punto scelto non si raggiungono con le frecce). **Mostra come tabella**: con una sola griglia, una matrice (righe y, colonne x); altrimenti una riga per nodo o per freccia con serie, x, y, z, u e v. PNG e CSV hanno gli stessi dati. Su un lilOS più vecchio il grafico dice «Serve lilOS 1.67.0 o successivo».

## Vedi anche

- [Campo vettoriale](cart.vector): le frecce dello stesso campo
- [Curve di livello](cart.contour) e [Mappa di colori](cart.colormap)
- [Campo vettoriale (u, v)](fn.field)
- [Grafici cartesiani](logicstudio-cartesian)
