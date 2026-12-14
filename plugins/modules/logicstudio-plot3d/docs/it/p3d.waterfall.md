# Cascata

`p3d.waterfall` · Grafici · [Grafici 3D](logicstudio-plot3d) · versione 1

**Curve una dietro l'altra**: ogni colonna di una griglia è una curva, e le curve sono messe in fila nella profondità della scatola, ognuna che nasconde un po' quelle dietro. Va bene per gli **spettri nel tempo**: fatta per l'uscita di [Spettrogramma (STFT)](sig.spectrogram), come `waterfall` di MATLAB. Le colonne nuove si possono aggiungere **in fondo** mentre arrivano.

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
| **Colore delle curve** (`lineColor`) | Secondo il valore, Uno per curva (secondo il tempo), Uniforme | Secondo il valore | Secondo il valore: ogni tratto ha il colore della sua altezza. Uno per curva: ogni curva ha un colore, dalla prima all'ultima (la barra dei colori mostra la posizione). Uniforme: tutte del colore della serie (senza barra). |
| **Curve tenute quando arrivano colonne** (`slices`) | da 2 a 1000 | 60 | Quante curve restano quando si aggiungono colonne con **nuove colonne**; le più vecchie vanno via. |

I nomi degli assi seguono i dati della griglia: **Nome dell'asse y** (e **Unità di y**) è l'asse lungo ogni curva (la frequenza, in uno spettro), **Nome dell'asse x** (e **Unità di x**) è l'asse in profondità, da una curva all'altra (il tempo).

## Porte del suo oggetto nello schema

### Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **griglia (una curva per colonna: Spettrogramma)** (`data`) | qualsiasi | Sostituisce tutte le curve. |
| **nuove colonne (aggiunte in fondo)** (`slice`) | qualsiasi | Aggiunge una o più colonne in fondo, mantenendo **Curve tenute**. |
| **pulisci** (`clear`) | impulso | Toglie tutti i dati. |
| **vista { az, el, zoom }** (`view`) | oggetto | Gira la vista: `az` e `el` in gradi, `zoom` da 0,5 a 4; quello che manca resta com'è. Nascosta di serie. |
| **prima vista** (`whole`) | impulso | Torna alla prima vista (quella di **Prima vista**, zoom 1). Nascosta di serie. |
| **abilitato** (`enabled`), **visibile** (`visible`) | sì/no | `false` lo spegne o lo nasconde. |

### Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **punto scelto** (`picked`) | oggetto | Il punto più vicino al clic (entro 12 pixel): `x` (la curva), `y` e `z`. |
| **vista dopo una rotazione** (`view`) | oggetto | `{ az, el, zoom }`, quando finisci di girare o di avvicinare la vista (trascinamento, rotella, tastiera). Nascosta di serie. |

## Cosa mandare al grafico

Una **griglia** `{ x, y, z }` in cui ogni **colonna** (un valore di `x`, per esempio un istante) è una curva lungo `y` (per esempio la frequenza), con `z[j][i]` nel punto (`x[i]`, `y[j]`). L'uscita **spettrogramma** (`spectrogram`) di [Spettrogramma (STFT)](sig.spectrogram) (pacchetto [Segnali](logicstudio-signals)) entra direttamente. Un valore vuoto o non numerico interrompe la curva. Se arrivano più griglie si disegna solo la prima.

Per aggiungere curve mentre arrivano, manda a **nuove colonne** una griglia con le colonne nuove (anche una sola): le sue `x` devono essere **maggiori** dell'ultima già presente (le altre sono saltate) e deve avere gli stessi punti `y`; se i punti `y` sono di numero diverso, la griglia nuova **sostituisce** tutto.

## Come funziona

- **Vista.** Si gira trascinando, si avvicina con la rotella o con due dita, il doppio clic torna alla prima vista. Mentre giri, il riquadro non compare.
- **Ordine.** Le curve più lontane si disegnano per prime; ognuna ha sotto di sé una fascia piena del colore dello sfondo, che nasconde quelle dietro.
- **Limiti.** Si disegnano al massimo **200 curve** (una ogni k colonne, tenendo l'ultima) e **1000 punti** per curva; se qualcosa è lasciato fuori una nota dice «Molti punti: alcune righe e colonne sono lasciate fuori».
- **Colonne in arrivo.** Con **nuove colonne** il grafico tiene le ultime **Curve tenute** colonne; il resto va via.
- **Riquadro.** Passando vicino a un punto di una curva (entro 12 pixel): come titolo il valore di x della curva, poi y e z.
- **Punto scelto.** Un clic su un punto lo manda su **punto scelto**: `x` (la curva), `y` e `z`.

## Come si legge

Ogni curva è la fotografia di un istante: lungo la curva vedi come cambia z con y (per esempio come l'energia si distribuisce nella frequenza), e da una curva all'altra vedi come questo cambia nel tempo. Una cresta che si sposta di curva in curva è un suono che sale o scende; una cresta ferma è un tono costante. Girando la scatola dall'alto (elevazione 90) si ha lo spettrogramma a colori.

## Esempi

### 1. Lo spettrogramma di un segnale

```
[Un segnale: lista di campioni] ──▶ segnale [Spettrogramma (STFT)] spettrogramma ──▶ dati [Cascata]
```

### 2. Uno spettro che arriva a pezzi

```
[Spettro di una finestra di campioni: griglia con una colonna] ──▶ nuove colonne [Cascata]
```

Ogni colonna in arrivo diventa l'ultima curva; dopo 60 curve (o quante ne scegli) le più vecchie vanno via.

## Accessibilità e tastiera

**Tab** per raggiungerlo; le **frecce** girano la vista di 5° (con **Maiusc** di 15°), **+** e **−** avvicinano e allontanano, **0** torna alla prima vista (con **Gira con il mouse** spento la vista resta ferma).  Su un lilOS più vecchio il grafico dice «Serve lilOS 1.67.0 o successivo». **Mostra come tabella**: una riga per curva (il valore di x) e una colonna per ogni valore di y; PNG e CSV hanno gli stessi dati. La scelta di un punto si fa con il mouse.

## Vedi anche

- [Spettrogramma (STFT)](sig.spectrogram) del pacchetto [Segnali](logicstudio-signals)
- [Superficie 3D](p3d.surface), [Barre 3D](p3d.bars) e [Linea 3D](p3d.line)
- [Grafici 3D](logicstudio-plot3d)
