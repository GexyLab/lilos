# Grafici 3D

`logicstudio-plot3d` · richiede il motore (`logicstudio-engine`) e le [Componenti UI standard](logicstudio-ui) (`logicstudio-ui`) · lilOS 1.67.0 o successivo

I grafici **in tre dimensioni** da mettere nelle finestre (`.lsui`) dei tuoi progetti: una superficie, delle barre, una linea nello spazio e una cascata di curve, in una scatola che si **gira con il mouse**. Sono **Componenti UI**: stanno in una finestra, e uno schema parla con loro attraverso il loro **oggetto** (vedi [Componente UI](core.component)).

| Componente | Tipo | A cosa serve |
|---|---|---|
| [Superficie 3D](p3d.surface) | `p3d.surface` | z = f(x, y) su una griglia: facce colorate secondo l'altezza, rete, linee di livello sul pavimento, luce, punti misurati sopra. Fino a 8 superfici o insiemi di punti. |
| [Barre 3D](p3d.bars) | `p3d.bars` | Una tabella di numeri come barre in fila (righe × colonne), con i nomi di righe e colonne. |
| [Linea 3D](p3d.line) | `p3d.line` | Traiettorie nello spazio, intere o un punto alla volta (tempo reale), colorate per traiettoria, per tempo o per altezza. Fino a 8. |
| [Cascata](p3d.waterfall) | `p3d.waterfall` | Curve una dietro l'altra (spettri nel tempo), con le colonne nuove aggiunte in fondo. |

I dati arrivano dai blocchi degli altri pacchetti. Quale blocco va a quale grafico:

| Grafico | Blocco | Uscita |
|---|---|---|
| Superficie 3D | [Griglia z = f(x, y)](fn.grid) (`logicstudio-functions`) | **griglia { x, y, z }** (`grid`) |
| Superficie 3D | [Da punti sparsi a una griglia (griddata)](num.griddata) (`logicstudio-numeric`) | **griglia { x, y, z }** (`grid`) |
| Superficie 3D | [Interpolazione su una griglia (interp2)](num.interpolate2) (`logicstudio-numeric`) | **griglia (nuova)** (`grid`) |
| Barre 3D | gli stessi blocchi, o una tabella scritta da te | una matrice, una griglia o `{ rows, cols, z }` |
| Linea 3D | un elenco di punti `{ x, y, z }` | una lista, oppure un punto alla volta |
| Cascata | [Spettrogramma (STFT)](sig.spectrogram) (`logicstudio-signals`) | **spettrogramma** (`spectrogram`) |

## La vista

La scatola si gira **trascinando** con il mouse, si avvicina con la **rotella** o con due dita, e il **doppio clic** torna alla prima vista. Da tastiera: le **frecce** girano di 5° (con **Maiusc** di 15°), **+** e **−** avvicinano e allontanano, **0** torna alla prima vista. La proprietà **Gira con il mouse** spenta lascia la vista ferma. La prima vista si sceglie con **Prima vista: azimut** e **elevazione**.

Lo schema può guidare la vista: l'uscita nascosta **vista dopo una rotazione** manda `{ az, el, zoom }` quando finisci di girare; l'ingresso nascosto **vista** la gira (per tenere due grafici girati insieme, per esempio) e **prima vista** la riporta all'inizio.

Colori della mappa: Viridis (predefinita), Turbo, Cividis, Magma, Freddo–caldo, Caldo, Grigio. Una griglia oltre 250 × 250 nodi è disegnata con una riga e una colonna ogni tanto (una nota lo dice); mentre la vista gira, una superficie grande è disegnata più rada.

Il disegno lo fa la libreria dei grafici di lilOS (lilOS 1.67.0 o successivo, SDK 0.51.0): su canvas 2D con la sua proiezione, senza librerie esterne. Segue il tema chiaro o scuro e la lingua di chi guarda, ha il riquadro al passaggio del mouse, la vista tabella, i pulsanti PNG e CSV. Su un lilOS più vecchio il grafico dice «Serve lilOS 1.67.0 o successivo».

## Come si installa

Il pacchetto **non** arriva con Logic Studio IDE: un amministratore lo installa dall'**AppStore → Kernel** («Grafici 3D»). L'AppStore installa con lui anche il motore e le Componenti UI standard. Per avere i dati da disegnare servono i pacchetti dei blocchi che li producono ([Funzioni e derivate](logicstudio-functions), [Analisi numerica](logicstudio-numeric), [Segnali](logicstudio-signals)). Dopo l'installazione i quattro grafici compaiono nella scheda **Componenti** dell'editor delle finestre, nel gruppo **Grafici**.

## Come si usa

1. Apri una finestra del progetto in **Progetta**, scegli un grafico nella scheda **Componenti** e mettilo in un contenitore (per esempio una [Colonna](ui.column)).
2. Nelle **Proprietà** scegli i colori, i nomi e le unità degli assi, la prima vista.
3. Per mostrare **più superfici** (o più traiettorie) sullo stesso grafico premi, nella sezione **Porte**, **Aggiungi ingresso** una volta per ognuna (fino a 8): il nome della porta è il nome nella legenda. Le barre e la cascata ne disegnano una sola.
4. Sezione **Oggetti negli schemi** → **Crea il suo oggetto**, e collega alle porte i dati da mostrare.

Un esempio completo, dalla formula alla superficie:

```
[Griglia z = f(x, y): x * exp(-x^2 - y^2)] griglia { x, y, z } ──▶ dati [Superficie 3D]
```

Nell'editor della finestra il grafico mostra **dati inventati** (una superficie, una tabella di barre, una spirale, un picco che scivola); in **Anteprima**, in una **Prova** e nella finestra vera parte vuoto e mostra solo quello che gli arriva. Nell'editor la vista non gira.

## Vedi anche

- [Funzioni e derivate](logicstudio-functions), [Analisi numerica](logicstudio-numeric) e [Segnali](logicstudio-signals): i blocchi che calcolano i dati
- [Grafici cartesiani](logicstudio-cartesian): la stessa griglia vista dall'alto (curve di livello, mappa di colori, campi)
- [Grafici](logicstudio-charts) e [Grafici dei controlli](logicstudio-controlcharts)
- [Componenti UI standard](logicstudio-ui)
