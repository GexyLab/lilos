# Superficie 3D

`p3d.surface` · Grafici · [Grafici 3D](logicstudio-plot3d) · versione 1

Una grandezza di due variabili, z = f(x, y), su una **griglia**: una superficie con le facce colorate secondo l'altezza, la rete, o tutte e due, in una scatola che si gira con il mouse. Come `surf` e `mesh` di MATLAB (con `surfc`: le **linee di livello** sul pavimento). Sopra la superficie si possono mettere **punti misurati** `{ x, y, z }`.

## Proprietà

| Proprietà | Valori | Predefinito | Descrizione |
|---|---|---|---|
| **Titolo** (`label`) | testo (traducibile) | vuoto | Scritto sopra il grafico; dà anche il nome ai file PNG e CSV. |
| **Altezza (px)** (`height`) | da 60 a 2000 | 360 | L'altezza del disegno. |
| **Legenda** (`legend`) | sì/no | sì | Mostra la legenda. |
| **Pulsanti vista tabella, PNG e CSV** (`tools`) | sì/no | sì | I tre pulsanti in alto a destra. Nell'editor della finestra non si vedono. |
| **Colori** (`colormap`) | Viridis, Turbo, Cividis, Magma, Freddo–caldo, Caldo, Grigio | Viridis | La mappa di colori. |
| **Barra dei colori** (`colorbar`) | sì/no | sì | La barra con la scala dei colori, a destra. |
| **Minimo z (vuoto: automatico)** (`min`), **Massimo z (vuoto: automatico)** (`max`) | numeri | vuoti | Gli estremi dell'asse z e dei colori. I valori fuori sono tagliati sul bordo della scatola. |
| **Nome dell'asse x** (`xLabel`), **Nome dell'asse y** (`yLabel`), **Nome dell'asse z** (`zLabel`) | testo (traducibile) | `x`, `y`, `z` | Scritti accanto agli assi. |
| **Unità di x** (`xUnit`), **Unità di y** (`yUnit`), **Unità di z** (`unit`) | testo | vuoto | Dopo il nome dell'asse e dopo i valori nel riquadro. |
| **Decimali** (`decimals`) | da 0 a 10 | vuoto | Cifre dopo la virgola nel riquadro e nella tabella. |
| **Griglia sulle pareti** (`grid`) | sì/no | sì | Le linee leggere sulle tre pareti dietro. |
| **Altezza della scatola (rispetto al lato)** (`boxHeight`) | da 0,2 a 2 | 0,75 | Quanto è alta la scatola in confronto al suo lato. |
| **Gira con il mouse** (`rotate`) | sì/no | sì | No: la vista resta ferma (anche da tastiera). Nell'editor della finestra è spento. |
| **Prima vista: azimut (gradi)** (`az`) | da −180 a 180 | −37,5 | Di quanto è girata la scatola attorno all'asse verticale all'inizio, e dopo il doppio clic. |
| **Prima vista: elevazione (gradi)** (`el`) | da 0 a 90 | 30 | Da quanto in alto si guarda: 0 di lato, 90 dall'alto. |
| **Disegnata come** (`faces`) | Facce e rete, Solo facce, Solo rete (mesh) | Facce e rete | Facce colorate secondo l'altezza, con o senza la rete; «Solo rete» disegna le linee colorate su fondo vuoto. |
| **Luce (ombre secondo la pendenza)** (`light`) | sì/no | no | Scurisce le facce secondo come sono inclinate. |
| **Linee di livello sul pavimento** (`contour`) | sì/no | no | Le curve a z costante, proiettate sul fondo della scatola, del colore del livello. |
| **Livelli (quanti, o i valori)** (`levels`) | un numero, o valori separati da spazi o punto e virgola | 10 | Un numero: quanti livelli tondi (da 1 a 60). Più numeri: proprio quei valori. Attivo solo con le linee di livello. |

## Porte del suo oggetto nello schema

### Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **superfici e punti** (`data`) | qualsiasi | Sostituisce tutto: una griglia, dei punti, una lista di griglie e punti (anche `{ name, data }`) o un oggetto nome → dati; vale anche un testo JSON. |
| una porta per ogni **superficie o punti** (ingressi aggiunti, fino a 8) | qualsiasi | Una superficie o un insieme di punti; il nome della porta è il nome nella legenda. |
| **pulisci** (`clear`) | impulso | Toglie tutti i dati. |
| **vista { az, el, zoom }** (`view`) | oggetto | Gira la vista: `az` e `el` in gradi, `zoom` da 0,5 a 4; quello che manca resta com'è. Nascosta di serie. |
| **prima vista** (`whole`) | impulso | Torna alla prima vista (quella di **Prima vista**, zoom 1). Nascosta di serie. |
| **abilitato** (`enabled`), **visibile** (`visible`) | sì/no | `false` lo spegne o lo nasconde. |

### Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **punto scelto** (`picked`) | oggetto | Il nodo o il punto più vicino al clic (entro 12 pixel): `x`, `y`, `z` e `series`. |
| **vista dopo una rotazione** (`view`) | oggetto | `{ az, el, zoom }`, quando finisci di girare o di avvicinare la vista (trascinamento, rotella, tastiera). Nascosta di serie. |

## Cosa mandare al grafico

- **Una griglia** `{ x, y, z }`: `x` ha n valori, `y` ne ha m, `z` è una matrice di m righe e n colonne, con `z[j][i]` nel punto (`x[i]`, `y[j]`). Un valore vuoto (`null`) o non numerico è un **buco**: le facce vicine non si disegnano. Anche una **matrice** da sola va bene (gli assi diventano 1…n e 1…m).
- **Punti** `{ x, y, z }`: una lista `[{ x, y, z }]`, `[[x, y, z]]` o `{ x: [], y: [], z: [] }`. Si disegnano come puntini sopra la superficie: le misure da cui è nata.
- **Più serie**: una porta aggiunta per ogni superficie o insieme di punti (fino a 8), oppure una lista sulla porta **superfici e punti**. Le griglie condividono gli assi e i colori.

Quale blocco va a questo grafico:

| Blocco | Uscita |
|---|---|
| [Griglia z = f(x, y)](fn.grid) (`logicstudio-functions`) | **griglia { x, y, z }** (`grid`) |
| [Da punti sparsi a una griglia (griddata)](num.griddata) (`logicstudio-numeric`) | **griglia { x, y, z }** (`grid`) |
| [Interpolazione su una griglia (interp2)](num.interpolate2) (`logicstudio-numeric`) | **griglia (nuova)** (`grid`) |

## Come funziona

- **Vista.** Si gira trascinando, si avvicina con la rotella o con due dita, il doppio clic torna alla prima vista. Mentre giri, il riquadro non compare.
- **Colori.** Ogni faccia prende il colore della sua altezza (la media dei suoi quattro angoli) tra Minimo z e Massimo z. Una griglia può avere anche una matrice `c` della stessa forma: allora il colore viene da lei, non da z.
- **Griglie grandi.** Una griglia oltre **250 × 250** nodi è disegnata con una riga e una colonna ogni tanto, e una nota in alto a sinistra dice «Molti punti: alcune righe e colonne sono lasciate fuori». Mentre la vista gira, una superficie con più di 5000 facce è disegnata ancora più rada, e intera di nuovo quando ti fermi.
- **Riquadro.** Passando vicino a un nodo della superficie (entro 12 pixel) o a un punto misurato: x, y e z, con il nome della serie. Quando due nodi sono vicini sullo schermo vince quello davanti.
- **Punto scelto.** Un clic su un nodo o su un punto lo manda su **punto scelto**: `x`, `y`, `z` e `series` (il nome della serie).

## Come si legge

La superficie mostra come cambia z al variare di x e di y: i picchi e le valli si vedono girandola, e il colore ripete l'altezza. Le **linee di livello** sul pavimento sono la stessa cosa vista dall'alto: dove sono fitte la superficie è ripida, dove sono larghe è piatta. I **punti misurati** sopra la superficie dicono quanto il modello si avvicina ai dati: un punto sopra la superficie è una misura più alta del modello, uno sotto più bassa.

## Esempi

### 1. Una funzione di due variabili

```
[Griglia z = f(x, y): x * exp(-x^2 - y^2)] griglia { x, y, z } ──▶ dati [Superficie 3D]
```

### 2. Misure e superficie insieme

Premi **Aggiungi ingresso** due volte («superficie» e «misure»):

```
[Da punti sparsi a una griglia (griddata)] griglia { x, y, z } ──▶ superficie [Superficie 3D]
[Elenco di punti { x, y, z }: le misure] ──▶ misure [Superficie 3D]
```

La superficie interpola le misure, e i punti sopra di lei mostrano dove sono.

## Accessibilità e tastiera

**Tab** per raggiungerlo; le **frecce** girano la vista di 5° (con **Maiusc** di 15°), **+** e **−** avvicinano e allontanano, **0** torna alla prima vista (con **Gira con il mouse** spento la vista resta ferma).  Su un lilOS più vecchio il grafico dice «Serve lilOS 1.67.0 o successivo». **Mostra come tabella**: con una sola griglia, una matrice (righe y, colonne x); altrimenti una riga per punto con serie, x, y e z; PNG e CSV hanno gli stessi dati. La scelta di un punto si fa con il mouse.

## Vedi anche

- [Griglia z = f(x, y)](fn.grid), [Da punti sparsi a una griglia](num.griddata) e [Interpolazione su una griglia](num.interpolate2)
- [Barre 3D](p3d.bars), [Linea 3D](p3d.line) e [Cascata](p3d.waterfall)
- [Curve di livello](cart.contour) e [Mappa di colori](cart.colormap): la stessa griglia vista dall'alto
- [Grafici 3D](logicstudio-plot3d)
