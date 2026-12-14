# Barre di errore

`charts.errorbar` · Grafici · [Grafici](logicstudio-charts) · versione 1

Un pallino per ogni misura, con una **barra verticale** che dice quanto è incerta: dal valore più basso al più alto che la misura può avere. Serve per le misure ripetute, le medie con la loro deviazione, i valori con una tolleranza. Richiede lilOS 1.66.0 o successivo.

## Proprietà

| Proprietà | Valori | Predefinito | Descrizione |
|---|---|---|---|
| **Titolo** | testo (traducibile) | vuoto | Scritto sopra il grafico; dà anche il nome ai file PNG e CSV. |
| **Altezza (px)** | da 20 a 2000 | 200 | L'altezza del disegno, in pixel. |
| **Legenda** | sì/no | sì | Mostra la legenda (solo da due serie in su). |
| **Unità** | testo | vuoto | Scritta sopra l'asse e dopo ogni valore. |
| **Decimali** | da 0 a 10 | vuoto | Le cifre dopo la virgola nel riquadro dei valori e nella tabella. |
| **Minimo (vuoto: automatico)** | numero | vuoto | Il valore in fondo all'asse. Con la scala logaritmica conta solo se è maggiore di 0. |
| **Massimo (vuoto: automatico)** | numero | vuoto | Il valore in cima all'asse. Con la scala logaritmica conta solo se è maggiore di 0. |
| **Colori** | `standard`, `blue` | `standard` | 8 colori diversi, oppure 6 toni di blu. |
| **Pulsanti vista tabella, PNG e CSV** | sì/no | sì | I tre pulsanti in alto a destra. |
| **Scala dei valori** | Lineare, Logaritmica | Lineare | Vedi «Scala logaritmica». |
| **Etichette degli assi logaritmici** | Prefissi (1k, 10k), Potenze (10³) | Prefissi | Come sono scritti i numeri dell'asse con la scala logaritmica. |
| **Unisci i punti** | sì/no | no | Una linea che passa per i pallini, in ordine di x. |
| **Trattini alle estremità** | sì/no | sì | Un piccolo trattino orizzontale in cima e in fondo a ogni barra. |
| **Nome dell'asse x** | testo (traducibile) | vuoto | Scritto sull'asse x e nella tabella. |
| **Collega la x con (un nome comune ai grafici)** | testo | vuoto | I grafici della stessa finestra con lo stesso nome condividono zoom, spostamento e cursore. Vuoto: non collegato. |
| **Cursori A e B (clic sul grafico)** | sì/no | no | Un clic mette il cursore A, il successivo il B. Vedi «Zoom, grafici collegati e cursori». |

## Porte del suo oggetto nello schema

### Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **punti {x, y, err}** (`data`) | qualsiasi | Sostituisce tutti i dati. Forme accettate: vedi sotto. |
| **pulisci** (`clear`) | impulso | Toglie tutti i dati. |
| **abilitato** (`enabled`) | sì/no | `false` lo rende più chiaro e lo spegne. |
| **visibile** (`visible`) | sì/no | `false` lo nasconde. |
| **vista x {min, max} (null: intera)** (`viewX`) | oggetto | Imposta la parte della x mostrata: `{min, max}` con numeri o date ISO; `null`: tutta. Nascosta nel blocco finché non è collegata. |

### Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **punto scelto** (`picked`) | oggetto | Il punto su cui chi guarda fa clic o preme **Invio**: `series`, `x`, `y`, `lo` e `hi`. |
| **Exception** (`error`) | oggetto | Come ogni blocco; oggi non ci passa niente. |
| **vista x {min, max}** (`viewX`) | oggetto | Quando chi guarda ingrandisce o sposta: `{min, max}` (le date come testo ISO); `null`: vista intera. Nascosta nel blocco finché non è collegata. |
| **cursore {cursor, x, values}** (`cursor`) | oggetto | A ogni clic con i cursori attivi: `{cursor: 'A' o 'B', x, values: {serie: valore}}`. Nascosta nel blocco finché non è collegata. |
| **differenza A–B {dx, dy}** (`difference`) | oggetto | Quando i due cursori ci sono: `{a, b, dx, dy: {serie: Δ}}`, con `dx` = B − A (in secondi su un asse del tempo) e `dy` la differenza di ogni serie. Nascosta nel blocco finché non è collegata. |

## Come funziona

**L'incertezza di un punto** si dà in uno di questi modi; per ogni estremo vale il primo che c'è, nell'ordine della tabella:

| Campi | Cosa significa | La barra va da… a… |
|---|---|---|
| `lo` e `hi` (o `yMin` e `yMax`) | gli estremi, come valori | `lo` … `hi` |
| `errLow` e `errHigh` (o `errMinus` e `errPlus`) | quanto sotto e quanto sopra | `y − errLow` … `y + errHigh` |
| `err` (o `error`, `e`) | un valore solo, nei due versi | `y − err` … `y + err` |
| `[x, y, err]` | come `err`, in una lista | come sopra |
| niente | nessuna incertezza | solo il pallino |

**Le forme dei dati**:

| Dati | Risultato |
|---|---|
| `[{"x": "Gen", "y": 12, "err": 1.5}, {"x": "Feb", "y": 15, "err": 2}]` | una serie |
| `[[1, 12, 1.5], [2, 15, 2]]` | una serie, come liste `[x, y, err]` |
| `{"A": [{"x": 1, "y": 12, "err": 1}], "B": [ … ]}` | una serie per chiave |
| `[{"name": "A", "data": [ … ]}]` | una serie per elemento (anche con `color`) |
| un testo JSON di una di queste | come la forma che contiene |

- La **x** può essere un numero o un testo (una **categoria**, nell'ordine in cui arriva). La y si cerca in `y`, `value` o `mean`. I numeri scritti come testo valgono.
- Se un estremo viene prima dell'altro (per esempio `lo` maggiore di `hi`), il grafico li scambia; con `err` negativo conta il valore senza segno.
- Il punto si disegna in ordine di x. Con più serie, le barre stanno **affiancate** attorno alla stessa x.
- Un punto senza una y valida non si disegna. L'asse dei valori comprende sempre le barre intere.
- Nella tabella ogni punto ha serie, x, valore, **Da** (l'estremo basso) e **A** (l'estremo alto).

**Punto scelto** manda `series`, `x`, `y`, `lo` e `hi`. Passando con il mouse, un riquadro mostra la x, il valore, «Da» e «A».

**Scala logaritmica.** Con **Scala dei valori** su Logaritmica l'asse copre le decadi intere attorno ai valori, e **Minimo** e **Massimo** contano solo se maggiori di 0. I punti con y ≤ 0 non si disegnano e in alto a destra una nota dice quanti sono («2 valori ≤ 0 non mostrati»). Una barra che scende a 0 o sotto parte dal **fondo dell'asse**. Serve lilOS 1.66.0.

**Zoom con il mouse.** Rotella, trascinamento, **Maiusc + trascina**, doppio clic per la vista intera, due dita sul touch, **+**, **−** e **0** da tastiera: come nel [Piano cartesiano](cart.plane).

## Zoom, grafici collegati e cursori

**Zoom con il mouse** (proprietà **Zoom con il mouse**, di serie acceso):

- **Rotella** e **trascinamento** cambiano solo la x: la rotella ingrandisce attorno al puntatore, il trascinamento sposta la vista.
- **Doppio clic** o tasto **0**: la vista intera. I tasti **+** e **−** ingrandiscono e rimpiccioliscono.

**Collega la x con.** Scrivi lo stesso nome in più grafici della stessa finestra: condividono lo zoom e lo spostamento della x e il cursore al passaggio del mouse, e i loro riquadri di disegno sono allineati. Si collegano solo i grafici con la x dello stesso tipo (tempo con tempo, numeri con numeri). Lo si può fare tra Linee, Aree, Dispersione, Tempo reale, Gradini, Steli, Barre di errore, Spettrogramma, [Diagramma di Bode](ctlc.bode) e [Risposta nel tempo](ctlc.time).

**Cursori A e B.** Con **Cursori A e B** acceso, un clic sul grafico mette il cursore A, il clic dopo il B; un terzo clic ricomincia da A. **Esc** li toglie. Un riquadro mostra **Δx**, **1/Δx** e il **Δ** di ogni serie. Il cursore al passaggio del mouse mostra il campione più vicino.

**Porte nascoste.** Compaiono nel blocco solo quando le colleghi: l'ingresso **vista x** (cambia la parte di x mostrata) e le uscite **vista x** (quando chi guarda ingrandisce o sposta), **cursore** e **differenza** (vedi le tabelle delle porte).

> Serve **lilOS 1.68.0** (SDK 0.52.0). Un lilOS più vecchio ignora queste impostazioni.

## Esempi

### 1. Misure di un sensore, con la tolleranza

```
Finestra «Prove»
└ Colonna (radice)
  └ Barre di errore  eb1  Titolo «Temperatura»  Unità «°C»  Unisci i punti
```

```
[Costante · Variabile (JSON): [{"x": "Lun", "y": 21, "err": 0.5}, {"x": "Mar", "y": 23, "err": 1}, {"x": "Mer", "y": 22, "err": 0.8}]] valore ──▶ dati [Barre di errore: Temperatura]
```

Tre punti con le loro barre: martedì va da 22 a 24 °C. Un clic sul secondo manda `{"series": "", "x": "Mar", "y": 23, "lo": 22, "hi": 24}`.

### 2. Estremi diversi sopra e sotto

```
[Costante · Variabile (JSON): [{"x": 1, "y": 10, "errLow": 2, "errHigh": 6}, {"x": 2, "y": 14, "lo": 12, "hi": 15}]] valore ──▶ dati [Barre di errore: Stima]
```

Il primo punto va da 8 a 16 (2 sotto, 6 sopra); il secondo da 12 a 15, con gli estremi dati come valori.

### 3. Due strumenti a confronto

```
[Costante · Variabile (JSON): {"Strumento A": [[1, 5, 0.4], [2, 7, 0.5]], "Strumento B": [[1, 5.3, 0.2], [2, 6.8, 0.3]]}] valore ──▶ dati [Barre di errore: Confronto]
```

Due serie con la legenda: per ogni x le due barre stanno affiancate.

## Accessibilità e tastiera

Il grafico si raggiunge con **Tab**; le frecce passano da un punto all'altro, **Inizio** e **Fine** vanno al primo e all'ultimo, **Invio** manda il punto su **punto scelto**, **Esc** toglie la scelta. **Mostra come tabella** dà una riga per punto.

## Vedi anche

- [Linee](charts.line) e [Dispersione](charts.scatter) per punti senza incertezza
- [Box plot](charts.box) per la distribuzione di molti valori
- [Steli](charts.stem) per i segnali discreti
- [Grafici](logicstudio-charts): le forme dei dati, i limiti, la tastiera
