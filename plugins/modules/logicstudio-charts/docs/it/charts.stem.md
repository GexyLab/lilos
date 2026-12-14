# Steli

`charts.stem` · Grafici · [Grafici](logicstudio-charts) · versione 1

Un **gambo** (una linea sottile) per ogni valore, dalla base fino al valore, con un pallino in cima. Serve per i segnali **discreti** (i campioni di un segnale, la risposta a un impulso, i coefficienti di un filtro) e per ogni dato in cui conta il valore di ogni punto, non la linea che li unisce. Richiede lilOS 1.66.0 o successivo.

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
| **Base degli steli** | numero | 0 | Il valore da cui partono i gambi. |
| **Nome dell'asse x** | testo (traducibile) | vuoto | Scritto sull'asse x e nella tabella. |
| **Nome dell'asse dei valori** | testo (traducibile) | vuoto | Scritto sull'asse 1 (quello a sinistra, dentro). |
| **Assi dei valori** | 1, 2, 3, 4 | 1 | Quanti assi dei valori. Vedi «Più assi dei valori»; con più di uno compaiono le proprietà degli assi 2–4. |
| **Allinea le tacche degli assi** | sì/no | sì | Con 2 o più assi: le tacche degli altri assi seguono quelle dell'asse 1. |
| **Asse 2 (destra)**: nome, unità, minimo, massimo, scala, decimali | come l'asse 1 | vuoto, scala lineare | L'asse 2 sta dentro, a destra. Solo con 2 o più assi. |
| **Asse 3 (sinistra, esterno)**: nome, unità, minimo, massimo, scala, decimali | come l'asse 1 | vuoto, scala lineare | L'asse 3 sta fuori, a sinistra. Solo con 3 o più assi. |
| **Asse 4 (destra, esterno)**: nome, unità, minimo, massimo, scala, decimali | come l'asse 1 | vuoto, scala lineare | L'asse 4 sta fuori, a destra. Solo con 4 assi. |
| **Collega la x con (un nome comune ai grafici)** | testo | vuoto | I grafici della stessa finestra con lo stesso nome condividono zoom, spostamento e cursore. Vuoto: non collegato. |
| **Cursori A e B (clic sul grafico)** | sì/no | no | Un clic mette il cursore A, il successivo il B. Vedi «Zoom, grafici collegati e cursori». |

Gli Steli non hanno **Punti tenuti per serie**.

## Porte del suo oggetto nello schema

### Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **valori o punti {x, y}** (`data`) | qualsiasi | Sostituisce tutti i dati. Forme accettate: vedi sotto. |
| **pulisci** (`clear`) | impulso | Toglie tutti i dati. |
| **abilitato** (`enabled`) | sì/no | `false` lo rende più chiaro e lo spegne. |
| **visibile** (`visible`) | sì/no | `false` lo nasconde. |
| **vista x {min, max} (null: intera)** (`viewX`) | oggetto | Imposta la parte della x mostrata: `{min, max}` con numeri o date ISO; `null`: tutta. Nascosta nel blocco finché non è collegata. |

Non c'è **aggiungi punto**: per cambiare un valore manda la lista intera su **dati**.

### Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **punto scelto** (`picked`) | oggetto | Lo stelo su cui chi guarda fa clic o preme **Invio**: `series`, `x` e `y`. |
| **Exception** (`error`) | oggetto | Come ogni blocco; oggi non ci passa niente. |
| **vista x {min, max}** (`viewX`) | oggetto | Quando chi guarda ingrandisce o sposta: `{min, max}` (le date come testo ISO); `null`: vista intera. Nascosta nel blocco finché non è collegata. |
| **cursore {cursor, x, values}** (`cursor`) | oggetto | A ogni clic con i cursori attivi: `{cursor: 'A' o 'B', x, values: {serie: valore}}`. Nascosta nel blocco finché non è collegata. |
| **differenza A–B {dx, dy}** (`difference`) | oggetto | Quando i due cursori ci sono: `{a, b, dx, dy: {serie: Δ}}`, con `dx` = B − A (in secondi su un asse del tempo) e `dy` la differenza di ogni serie. Nascosta nel blocco finché non è collegata. |

## Come funziona

**Le forme dei dati**:

| Dati | Risultato |
|---|---|
| `[1, 0.5, 0.25, 0.12]` | una serie; x = la posizione (0, 1, 2…) |
| `[{"x": 0, "y": 1}, {"x": 1, "y": 0.5}]` | una serie con le sue x |
| `[[0, 1], [1, 0.5]]` | una serie, come coppie `[x, y]` |
| `{"A": [1, 0.5], "B": [0.8, 0.2]}` | una serie per chiave |
| `[{"name": "A", "data": [1, 0.5]}]` | una serie per elemento (anche con `color`) |
| un testo JSON di una di queste | come la forma che contiene |

- La **x** può essere un numero o un testo (una **categoria**, nell'ordine in cui arriva); la y in `y`, `value` o `mean`. I numeri scritti come testo valgono (`"0,5"`).
- Con più serie, gli steli stanno **affiancati** attorno alla stessa x.
- Un valore che non è un numero non si disegna. Un valore `null` o vuoto svuota il grafico.
- L'asse dei valori comprende sempre la **Base**; con valori sia sopra sia sotto la base, gli steli vanno nei due versi.

**Punto scelto** manda `series` (il nome della serie, vuoto se non ne ha), `x` (il numero o la categoria) e `y`. Passando con il mouse, un riquadro mostra la x e il valore.

**Scala logaritmica.** Con **Scala dei valori** su Logaritmica gli steli partono dal **fondo dell'asse** (non c'è una base: lo 0 non esiste su una scala logaritmica), l'asse copre le decadi intere attorno ai valori, e **Base** non conta (**Minimo** e **Massimo** sì, se maggiori di 0). I valori ≤ 0 non si disegnano e in alto a destra una nota dice quanti sono («3 valori ≤ 0 non mostrati»). Con **Etichette** su Prefissi i numeri sono 1, 10, 100, 1k, 10k, 1M…; su Potenze 10⁰, 10¹, 10³… Serve lilOS 1.66.0.

**Zoom con il mouse.** Rotella, trascinamento, **Maiusc + trascina**, doppio clic per la vista intera, due dita sul touch, **+**, **−** e **0** da tastiera: come nel [Piano cartesiano](cart.plane).

## Più assi dei valori

Con **Assi dei valori** da 2 a 4 il grafico ha più assi, per misure con unità o grandezze diverse (gradi e percentuali, tensione e corrente):

- **Asse 1**: dentro, a sinistra. Sono le proprietà di sempre (nome, **Unità**, **Minimo**, **Massimo**, **Scala dei valori**, **Decimali**): un progetto salvato prima resta uguale.
- **Asse 2**: dentro, a destra. **Asse 3**: fuori, a sinistra. **Asse 4**: fuori, a destra. Nome, unità, minimo, massimo, scala e decimali di ognuno stanno nelle proprietà dell'asse.
- **Quale serie va su quale asse**: nei dati, il campo `axis` della serie, per esempio `[{ "name": "pressione", "axis": 2, "data": [...] }]`. Le serie senza indicazione vanno sull'asse 1.
- Un asse con **una sola serie** prende il colore di quella serie.
- La griglia è solo quella dell'asse 1. Le tacche degli altri assi sono allineate a quelle dell'asse 1 (stesso numero di divisioni, estremi tondi), salvo **Allinea le tacche degli assi** spento; un asse con un minimo o un massimo fissato a mano non viene allineato.

## Zoom, grafici collegati e cursori

**Zoom con il mouse** (proprietà **Zoom con il mouse**, di serie acceso):

- **Rotella** e **trascinamento** cambiano solo la x: la rotella ingrandisce attorno al puntatore, il trascinamento sposta la vista.
- **Maiusc + trascina** un rettangolo: ingrandisce la x e tutti gli assi dei valori.
- La **rotella sopra un asse** ingrandisce solo quell'asse.
- **Doppio clic** o tasto **0**: la vista intera. I tasti **+** e **−** ingrandiscono e rimpiccioliscono.

**Collega la x con.** Scrivi lo stesso nome in più grafici della stessa finestra: condividono lo zoom e lo spostamento della x e il cursore al passaggio del mouse, e i loro riquadri di disegno sono allineati. Si collegano solo i grafici con la x dello stesso tipo (tempo con tempo, numeri con numeri). Lo si può fare tra Linee, Aree, Dispersione, Tempo reale, Gradini, Steli, Barre di errore, Spettrogramma, [Diagramma di Bode](ctlc.bode) e [Risposta nel tempo](ctlc.time).

**Cursori A e B.** Con **Cursori A e B** acceso, un clic sul grafico mette il cursore A, il clic dopo il B; un terzo clic ricomincia da A. **Esc** li toglie. Un riquadro mostra **Δx**, **1/Δx** e il **Δ** di ogni serie. Il cursore al passaggio del mouse mostra il campione più vicino.

**Porte nascoste.** Compaiono nel blocco solo quando le colleghi: l'ingresso **vista x** (cambia la parte di x mostrata) e le uscite **vista x** (quando chi guarda ingrandisce o sposta), **cursore** e **differenza** (vedi le tabelle delle porte).

> Serve **lilOS 1.68.0** (SDK 0.52.0). Un lilOS più vecchio ignora queste impostazioni.

## Esempi

### 1. La risposta a un impulso

```
Finestra «Filtro»
└ Colonna (radice)
  └ Steli  st1  Titolo «Risposta all'impulso»  Nome dell'asse x «n»
```

```
[Costante · Variabile (JSON): [1, 0.8, 0.64, 0.51, 0.41, 0.33]] valore ──▶ dati [Steli: Risposta all'impulso]
```

Sei steli, a n = 0…5, ognuno alto quanto il suo valore e con un pallino in cima. Un clic sul terzo manda `{"series": "", "x": 2, "y": 0.64}`.

### 2. Segnali a confronto

```
[Costante · Variabile (JSON): {"Ingresso": [1, 0, 0, 0], "Uscita": [0.5, 0.25, 0.12, 0.06]}] valore ──▶ dati [Steli: Confronto]
```

Due serie, con la legenda: per ogni x i due steli stanno affiancati.

### 3. Valori molto diversi, in scala logaritmica

```
[Costante · Variabile (JSON): [0.001, 0.1, 10, 0]] valore ──▶ dati [Steli: Livelli]
```

Con **Scala dei valori** Logaritmica, 0,001, 0,1 e 10 stanno ognuno a due decadi dal precedente e si leggono tutti. Lo 0 non si disegna e la nota in alto a destra dice «Un valore ≤ 0 non mostrato».

## Accessibilità e tastiera

Il grafico si raggiunge con **Tab**; le frecce passano da uno stelo all'altro e mostrano il riquadro, **Inizio** e **Fine** vanno al primo e all'ultimo, **Invio** manda lo stelo su **punto scelto**, **Esc** toglie la scelta. **Mostra come tabella** dà una riga per punto: serie, x e valore.

## Vedi anche

- [Linee](charts.line) per unire i punti, [Gradini](charts.step) per gli stati
- [Barre di errore](charts.errorbar) per valori con la loro incertezza
- [Grafici](logicstudio-charts): le forme dei dati, i limiti, la tastiera
