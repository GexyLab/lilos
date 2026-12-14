# Linea 3D

`p3d.line` · Grafici · [Grafici 3D](logicstudio-plot3d) · versione 1

Una o più **traiettorie nello spazio**, punti `{ x, y, z }` uniti da una linea, in una scatola che si gira con il mouse. Come `plot3` e `scatter3` di MATLAB. Si può mandare l'intera traiettoria in una volta, o **un punto alla volta** (in tempo reale: la traiettoria cresce).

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
| **Colore** (`colorBy`) | Uno per traiettoria, Secondo il tempo (ordine dei punti), Secondo l'altezza (z) | Uno per traiettoria | Uno per traiettoria: un colore per serie. Secondo il tempo: la linea cambia colore dal primo all'ultimo punto. Secondo l'altezza: il colore segue z (c'è la barra dei colori). |
| **Punti** (`markers`) | sì/no | no | Un puntino su ogni punto (al massimo circa 400 per traiettoria). Una traiettoria di un punto solo si vede sempre come puntino. |
| **Ombra sul pavimento** (`shadow`) | sì/no | sì | La proiezione della traiettoria sul fondo della scatola. |
| **Stessa scala su x, y e z** (`equal`) | sì/no | no | Un'unità è lunga uguale sui tre assi: la scatola diventa un cubo e una sfera resta una sfera. |
| **Punti tenuti per traiettoria** (`maxPoints`) | da 10 a 100000 | 5000 | Oltre, va via il punto arrivato per primo (vale anche il limite dell'amministratore). |

## Porte del suo oggetto nello schema

### Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **traiettorie (tutte)** (`data`) | qualsiasi | Sostituisce tutte le traiettorie. |
| una porta per ogni **traiettoria** (ingressi aggiunti, fino a 8) | qualsiasi | Una lista di punti sostituisce la traiettoria; un solo punto `{ x, y, z }` o `[x, y, z]` è aggiunto in fondo; `null` o il testo vuoto la svuota. Il nome della porta è il nome nella legenda. |
| **pulisci** (`clear`) | impulso | Toglie tutti i dati. |
| **vista { az, el, zoom }** (`view`) | oggetto | Gira la vista: `az` e `el` in gradi, `zoom` da 0,5 a 4; quello che manca resta com'è. Nascosta di serie. |
| **prima vista** (`whole`) | impulso | Torna alla prima vista (quella di **Prima vista**, zoom 1). Nascosta di serie. |
| **abilitato** (`enabled`), **visibile** (`visible`) | sì/no | `false` lo spegne o lo nasconde. |

### Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **punto scelto** (`picked`) | oggetto | Il punto più vicino al clic (entro 12 pixel): `x`, `y`, `z` e `series`. |
| **vista dopo una rotazione** (`view`) | oggetto | `{ az, el, zoom }`, quando finisci di girare o di avvicinare la vista (trascinamento, rotella, tastiera). Nascosta di serie. |

## Cosa mandare al grafico

- **Una lista di punti**: `[{ x, y, z }]`, `[[x, y, z]]` o `{ x: [], y: [], z: [] }` (anche come testo JSON). Sostituisce la traiettoria di quella porta.
- **Un punto solo**, come oggetto `{ x, y, z }`: è aggiunto in fondo alla traiettoria. Così si disegna una traiettoria in tempo reale, un punto per volta, e la scatola si allarga con lei. Vale anche la lista di tre numeri `[x, y, z]`; una lista di tre punti `[[x, y, z], …]` resta invece una traiettoria intera.
- **Più traiettorie**: una porta aggiunta per ognuna (fino a 8), oppure una lista sulla porta **traiettorie (tutte)**.

I punti con un valore non numerico si lasciano fuori.

## Come funziona

- **Vista.** Si gira trascinando, si avvicina con la rotella o con due dita, il doppio clic torna alla prima vista. Mentre giri, il riquadro non compare.
- **Scatola.** Gli assi comprendono tutti i punti (z tra Minimo z e Massimo z, se li scrivi). Con **Stessa scala** la scatola è un cubo.
- **Colore secondo il tempo.** La barra dei colori va da 0 a 100 («tempo %»): il primo punto di ogni traiettoria è all'inizio, l'ultimo alla fine.
- **Punti tenuti.** Arrivando i punti uno alla volta, la traiettoria ne tiene al massimo **Punti tenuti per traiettoria**; i più vecchi vanno via.
- **Riquadro.** Passando vicino a un punto (entro 12 pixel): x, y e z, con il nome della traiettoria.
- **Punto scelto.** Un clic su un punto lo manda su **punto scelto**: `x`, `y`, `z` e `series`.

## Come si legge

La linea mostra il **percorso**: dove passa, dove si ferma, dove si avvolge. La sua ombra sul pavimento è la vista dall'alto, utile per distinguere un movimento in x e y da uno in z. Con il colore secondo il tempo si vede il **verso** del percorso; con il colore secondo l'altezza si vedono i tratti alti e bassi anche da lontano.

## Esempi

### 1. Una traiettoria in tempo reale

```
[Posizione del robot { x, y, z }] ──▶ traiettoria [Linea 3D]
```

Ogni nuovo punto allunga la linea.

### 2. Due traiettorie a confronto

Premi **Aggiungi ingresso** due volte («prevista» e «misurata»):

```
[Percorso previsto: lista di punti] ──▶ prevista [Linea 3D]
[Percorso misurato: lista di punti] ──▶ misurata [Linea 3D]
```

## Accessibilità e tastiera

**Tab** per raggiungerlo; le **frecce** girano la vista di 5° (con **Maiusc** di 15°), **+** e **−** avvicinano e allontanano, **0** torna alla prima vista (con **Gira con il mouse** spento la vista resta ferma).  Su un lilOS più vecchio il grafico dice «Serve lilOS 1.67.0 o successivo». **Mostra come tabella**: una riga per punto con traiettoria, x, y e z; PNG e CSV hanno gli stessi dati. La scelta di un punto si fa con il mouse.

## Vedi anche

- [Superficie 3D](p3d.surface), [Barre 3D](p3d.bars) e [Cascata](p3d.waterfall)
- [Grafici 3D](logicstudio-plot3d)
