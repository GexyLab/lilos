# Box plot

`charts.box` · Grafici · [Grafici](logicstudio-charts) · versione 1

Una **scatola** per ogni gruppo di valori, che riassume come sono distribuiti: dove sta la metà centrale dei valori, dove sta il valore di mezzo, quanto si allarga il resto e quali valori sono fuori dalla norma. Serve per confrontare più gruppi di misure (le zone di una serra, i turni di una linea, i lotti di un fornitore). Richiede lilOS 1.66.0 o successivo.

## Come si legge

- La **scatola** va dal **primo quartile (Q1)** al **terzo quartile (Q3)**: dentro c'è la metà centrale dei valori. La sua altezza è lo **scarto interquartile (IQR = Q3 − Q1)**.
- La **riga dentro la scatola** è la **mediana**: metà dei valori sta sotto, metà sopra.
- I **baffi** (le linee sopra e sotto, con un trattino in fondo) arrivano al valore più basso e al più alto che **non sono anomali**.
- I **pallini fuori dai baffi** sono i **valori anomali** (outlier): un valore è anomalo se sta oltre **1,5 volte l'IQR** sotto Q1 o sopra Q3.
- Un **rombo** nella scatola, se acceso **Segna la media**, è la media aritmetica.

## Proprietà

| Proprietà | Valori | Predefinito | Descrizione |
|---|---|---|---|
| **Titolo** | testo (traducibile) | vuoto | Scritto sopra il grafico; dà anche il nome ai file PNG e CSV. |
| **Altezza (px)** | da 20 a 2000 | 240 | L'altezza del disegno, in pixel. |
| **Legenda** | sì/no | sì | Mostra la legenda (solo da due gruppi in su). |
| **Unità** | testo | vuoto | Scritta sopra l'asse e dopo ogni valore. |
| **Decimali** | da 0 a 10 | vuoto | Le cifre dopo la virgola nel riquadro dei valori e nella tabella. |
| **Minimo (vuoto: automatico)** | numero | vuoto | Il valore in fondo all'asse. Con la scala logaritmica conta solo se è maggiore di 0. |
| **Massimo (vuoto: automatico)** | numero | vuoto | Il valore in cima all'asse. Con la scala logaritmica conta solo se è maggiore di 0. |
| **Colori** | `standard`, `blue` | `standard` | 8 colori diversi, oppure 6 toni di blu. |
| **Pulsanti vista tabella, PNG e CSV** | sì/no | sì | I tre pulsanti in alto a destra. |
| **Scala dei valori** | Lineare, Logaritmica | Lineare | Vedi «Scala logaritmica». |
| **Etichette degli assi logaritmici** | Prefissi (1k, 10k), Potenze (10³) | Prefissi | Come sono scritti i numeri dell'asse con la scala logaritmica. |
| **Baffi (IQR, 0: minimo e massimo)** | da 0 a 10 | 1,5 | Quante volte l'IQR possono allungarsi i baffi oltre la scatola. 0: i baffi arrivano al minimo e al massimo, e non ci sono valori anomali. |
| **Segna la media** | sì/no | no | Un rombo alla media di ogni gruppo. |
| **Mostra ogni valore** | sì/no | no | Un puntino per ogni valore, accanto alla scatola. |

## Porte del suo oggetto nello schema

### Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **gruppi di valori (nome → lista)** (`data`) | qualsiasi | Sostituisce tutti i dati. Forme accettate: vedi sotto. |
| **pulisci** (`clear`) | impulso | Toglie tutti i dati. |
| **abilitato** (`enabled`) | sì/no | `false` lo rende più chiaro e lo spegne. |
| **visibile** (`visible`) | sì/no | `false` lo nasconde. |

### Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **scatola scelta** (`picked`) | oggetto | La scatola su cui chi guarda fa clic o preme **Invio**: `series`, `min`, `q1`, `median`, `q3`, `max`, `mean`, `outliers` (la lista) e `n`. |
| **Exception** (`error`) | oggetto | Come ogni blocco; oggi non ci passa niente. |

## Come funziona

**Le forme dei dati**:

| Dati | Risultato |
|---|---|
| `{"Nord": [12, 15, 14], "Sud": [9, 11, 30]}` | una scatola per chiave |
| `[{"name": "Nord", "data": [12, 15, 14]}, {"name": "Sud", "data": [9, 11, 30]}]` | una scatola per elemento (anche con `color`) |
| `[12, 15, 14, 9]` | una sola scatola |
| `[{"name": "Nord", "min": 9, "q1": 11, "median": 12, "q3": 14, "max": 16}]` | scatole **già calcolate**: ogni elemento deve avere `median`; si possono dare anche `outliers` (lista), `mean`, `n` e `color` |
| un testo JSON di una di queste | come la forma che contiene |

Con le scatole già calcolate il grafico non fa nessun calcolo e la proprietà **Baffi** non conta. I gruppi senza nome si chiamano 1, 2, 3… I valori che non sono numeri sono ignorati (i numeri scritti come testo valgono).

**Come si calcolano i quartili.** I valori di un gruppo si mettono in ordine crescente. Il quantile `q` (0,25 per Q1, 0,5 per la mediana, 0,75 per Q3) sta alla posizione `(n − 1)·q`, contando da 0; se la posizione cade tra due valori, si **interpola linearmente** tra i due più vicini: è il metodo di numpy e di Excel (`QUARTILE.INC`). Per esempio, con i dieci valori 1, 2, 3, 4, 5, 6, 7, 8, 9, 40:

| Misura | Posizione | Valore |
|---|---|---|
| Q1 | 9·0,25 = 2,25 | 3 + 0,25·(4 − 3) = **3,25** |
| Mediana | 9·0,5 = 4,5 | 5 + 0,5·(6 − 5) = **5,5** |
| Q3 | 9·0,75 = 6,75 | 7 + 0,75·(8 − 7) = **7,75** |

**I baffi e i valori anomali.** IQR = Q3 − Q1 = 4,5. Con **Baffi** 1,5 i limiti sono `Q1 − 1,5·IQR = −3,5` e `Q3 + 1,5·IQR = 14,5`. I baffi arrivano al **valore vero** più basso e più alto che sta dentro i limiti (qui 1 e 9, non −3,5 e 14,5); il 40, fuori dai limiti, è un **valore anomalo** e si disegna come un pallino. Con **Baffi** 0 non ci sono limiti: i baffi arrivano a 1 e a 40 e non ci sono pallini.

**La media** è la somma divisa per il numero dei valori (qui 8,5), e si vede solo con **Segna la media** (un rombo).

**Scala logaritmica.** Con **Scala dei valori** su Logaritmica l'asse copre le decadi intere attorno ai valori, e **Minimo** e **Massimo** contano solo se maggiori di 0. I quartili si calcolano sui valori veri, come sempre. Una scatola che ha un valore ≤ 0 tra minimo, quartili e massimo si disegna tagliata sul fondo dell'asse e in alto a destra una nota la conta («Un valore ≤ 0 non mostrato», «2 valori ≤ 0 non mostrati»…): la nota conta le **scatole**, non i singoli valori. I valori anomali ≤ 0 non si disegnano. Serve lilOS 1.66.0.

**Zoom con il mouse.** Rotella, trascinamento, **Maiusc + trascina**, doppio clic per la vista intera, due dita sul touch, **+**, **−** e **0** da tastiera: come nel [Piano cartesiano](cart.plane).

**Scatola scelta** manda `series` (il nome del gruppo), `min`, `q1`, `median`, `q3`, `max` (gli estremi dei baffi), `mean`, `outliers` (la lista dei valori anomali) e `n` (quanti valori). Passando con il mouse, un riquadro mostra massimo, terzo quartile, mediana, primo quartile, minimo, media e conteggio (se ci sono) e quanti valori anomali.

## Esempi

### 1. Temperature di tre zone

```
Finestra «Serra»
└ Colonna (radice)
  └ Box plot  bx1  Titolo «Temperature»  Unità «°C»  Segna la media
```

```
[Costante · Variabile (JSON): {"Nord": [20.1, 21.5, 22, 20.8, 21.2, 35], "Centro": [22.4, 23, 22.8, 23.5, 22.9, 23.1], "Sud": [24, 25.2, 24.8, 25, 24.5, 24.9]}] valore ──▶ dati [Box plot: Temperature]
```

Tre scatole con la legenda. Il 35 della zona Nord sta oltre il limite `Q3 + 1,5·IQR` e compare come pallino fuori dal baffo; con **Mostra ogni valore** vedresti anche tutti gli altri puntini.

### 2. Scatole già calcolate

```
[Costante · Variabile (JSON): [{"name": "Lotto 1", "min": 9, "q1": 11, "median": 12, "q3": 14, "max": 16, "n": 120}]] valore ──▶ dati [Box plot: Lotti]
```

Se i quartili arrivano da un database, il grafico disegna la scatola così com'è: la mediana è 12, la scatola va da 11 a 14, i baffi da 9 a 16. Il riquadro scrive anche «Conteggio 120».

### 3. Una sola scatola da una lista

```
[readFile: ~/tempi.json, JSON] contenuto ──▶ dati [Box plot: Tempi]
```

Se il file contiene una lista di numeri, il grafico disegna una sola scatola (senza nome). Per confrontare più gruppi usa un oggetto nome → lista.

## Accessibilità e tastiera

Il grafico si raggiunge con **Tab**; le frecce passano da una scatola all'altra, **Inizio** e **Fine** vanno alla prima e all'ultima, **Invio** manda la scatola su **scatola scelta**, **Esc** toglie la scelta. **Mostra come tabella** dà una riga per scatola: nome, minimo, primo quartile, mediana, terzo quartile, massimo, media, conteggio e numero di valori anomali.

## Vedi anche

- [Istogramma](charts.histogram) per vedere la distribuzione di una sola misura classe per classe
- [Barre di errore](charts.errorbar) per le medie con la loro incertezza
- [Grafici](logicstudio-charts): le forme dei dati, i limiti, la tastiera
