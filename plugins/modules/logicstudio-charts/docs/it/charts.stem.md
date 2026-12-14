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

Gli Steli non hanno **Punti tenuti per serie**.

## Porte del suo oggetto nello schema

### Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **valori o punti {x, y}** (`data`) | qualsiasi | Sostituisce tutti i dati. Forme accettate: vedi sotto. |
| **pulisci** (`clear`) | impulso | Toglie tutti i dati. |
| **abilitato** (`enabled`) | sì/no | `false` lo rende più chiaro e lo spegne. |
| **visibile** (`visible`) | sì/no | `false` lo nasconde. |

Non c'è **aggiungi punto**: per cambiare un valore manda la lista intera su **dati**.

### Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **punto scelto** (`picked`) | oggetto | Lo stelo su cui chi guarda fa clic o preme **Invio**: `series`, `x` e `y`. |
| **Exception** (`error`) | oggetto | Come ogni blocco; oggi non ci passa niente. |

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
