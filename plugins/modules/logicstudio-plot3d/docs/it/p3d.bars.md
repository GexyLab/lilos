# Barre 3D

`p3d.bars` · Grafici · [Grafici 3D](logicstudio-plot3d) · versione 1

Una **tabella di numeri** come barre in fila, una per cella (righe × colonne), in una scatola che si gira con il mouse. Come `bar3` di MATLAB. Le barre partono da 0 e salgono (o scendono, se il valore è negativo).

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
| **Colore delle barre** (`barColor`) | Secondo l'altezza, Sfumato lungo la barra, Un colore per riga | Secondo l'altezza | Secondo l'altezza: ogni barra ha il colore del suo valore. Sfumato: i colori della mappa da 0 al valore, lungo la barra. Un colore per riga: la tinta della riga (la barra dei colori non c'è). |
| **Larghezza delle barre (da 0,1 a 1)** (`barWidth`) | da 0,1 a 1 | 0,8 | La larghezza di una barra rispetto al suo posto: 1 le fa toccare. |
| **Scrivi i valori sulle barre** (`barValues`) | sì/no | no | Il valore sopra ogni barra. |

## Porte del suo oggetto nello schema

### Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **tabella di numeri (matrice o griglia)** (`data`) | qualsiasi | Sostituisce la tabella. |
| **pulisci** (`clear`) | impulso | Toglie tutti i dati. |
| **vista { az, el, zoom }** (`view`) | oggetto | Gira la vista: `az` e `el` in gradi, `zoom` da 0,5 a 4; quello che manca resta com'è. Nascosta di serie. |
| **prima vista** (`whole`) | impulso | Torna alla prima vista (quella di **Prima vista**, zoom 1). Nascosta di serie. |
| **abilitato** (`enabled`), **visibile** (`visible`) | sì/no | `false` lo spegne o lo nasconde. |

### Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **punto scelto** (`picked`) | oggetto | La barra scelta con un clic: `row` e `col` (da 0), `rowName`, `colName` e `value`. |
| **vista dopo una rotazione** (`view`) | oggetto | `{ az, el, zoom }`, quando finisci di girare o di avvicinare la vista (trascinamento, rotella, tastiera). Nascosta di serie. |

## Cosa mandare al grafico

Una **matrice** (lista di righe di numeri), una **griglia** `{ x, y, z }` oppure `{ rows, cols, z }` con i **nomi** delle righe e delle colonne. Una cella vuota (`null`) o non numerica non ha barra. Con una matrice le righe e le colonne sono numerate da 1; con una griglia i numeri sugli assi sono i valori di `x` e `y`. Se arrivano più tabelle si disegna solo la prima.

Per esempio:

```
{ "rows": ["A", "B"], "cols": ["gen", "feb", "mar"], "z": [[3, 5, 7], [4, 6, 9]] }
```

## Come funziona

- **Vista.** Si gira trascinando, si avvicina con la rotella o con due dita, il doppio clic torna alla prima vista. Mentre giri, il riquadro non compare.
- **Asse z.** Comprende sempre lo 0, anche se tutti i valori sono positivi; **Minimo z** e **Massimo z** lo cambiano.
- **Tabelle grandi.** Oltre **60** righe o colonne se ne disegna una ogni tanto, e una nota in alto a sinistra dice «Molti punti: alcune righe e colonne sono lasciate fuori».
- **Riquadro.** Passando su una barra: titolo «riga · colonna» (i nomi, o i valori degli assi) e il valore.
- **Punto scelto.** Un clic su una barra manda su **punto scelto**: `row` e `col` (da 0), `rowName`, `colName` e `value`.

## Come si legge

Il confronto è nell'altezza: le barre vicine si confrontano per riga o per colonna girando la scatola. Con **Un colore per riga** si seguono le righe come serie; con **Secondo l'altezza** il colore ripete l'altezza e si vede il massimo anche da lontano. Una barra nascosta dietro una più alta si trova girando la vista.

## Esempi

### 1. Vendite per mese e per reparto

```
[Tabella: { rows, cols, z }] ──▶ dati [Barre 3D]
```

### 2. Una griglia calcolata

```
[Griglia z = f(x, y)] griglia { x, y, z } ──▶ dati [Barre 3D]
```

Con pochi nodi (per esempio 10 × 10) ogni cella diventa una barra.

## Accessibilità e tastiera

**Tab** per raggiungerlo; le **frecce** girano la vista di 5° (con **Maiusc** di 15°), **+** e **−** avvicinano e allontanano, **0** torna alla prima vista (con **Gira con il mouse** spento la vista resta ferma).  Su un lilOS più vecchio il grafico dice «Serve lilOS 1.67.0 o successivo». **Mostra come tabella**: una matrice (righe e colonne, con i loro nomi); PNG e CSV hanno gli stessi dati. La scelta di una barra si fa con il mouse.

## Vedi anche

- [Superficie 3D](p3d.surface), [Linea 3D](p3d.line) e [Cascata](p3d.waterfall)
- [Grafici 3D](logicstudio-plot3d)
