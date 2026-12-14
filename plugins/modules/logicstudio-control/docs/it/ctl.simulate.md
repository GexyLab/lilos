# Risposta a un ingresso (lsim)

`ctl.simulate` · Controlli automatici · [Controlli automatici](logicstudio-control) · versione 1

Calcola come **risponde nel tempo** un sistema a un **ingresso qualsiasi** `u(t)` che gli si dà come lista di valori (un'onda quadra, una rampa, un segnale misurato…), partendo da fermo. Il risultato si disegna con il grafico [Risposta nel tempo](ctlc.time).

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **sistema** (`system`) | oggetto | Il sistema (un blocco modello o una connessione). Un numero semplice è un guadagno statico. Il sistema deve essere **proprio**. Se arriva un valore vuoto, il blocco non manda niente. |
| **ingresso u** (`input`) | qualsiasi | L'ingresso, in uno di questi modi: una **lista semplice** di numeri (il passo del tempo è l'impostazione **Passo**); un **segnale** `{ fs, samples }` (passo `1/fs`); un oggetto `{ t, u }` (o `{ t, y }`) con i tempi `t` a **passo costante** e i valori. Anche un testo JSON di questi. Se arriva un valore vuoto, il blocco non manda niente. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **risposta** (`response`) | oggetto | `{ kind: 'time', t, y, Ts? }`: `t` sono i tempi in secondi e `y` l'uscita. `Ts` c'è solo per un sistema **discreto**. Si collega a [Risposta nel tempo](ctlc.time). |

## Impostazioni

| Impostazione | Valori | Predefinito | Cosa fa |
|---|---|---|---|
| **Passo del tempo di una lista semplice (s)** (`dt`) | numero maggiore di 0 | 0,01 | Il tempo tra un valore e il successivo, quando l'ingresso è una lista semplice (e, in un oggetto `{ t, u }`, quando `t` ha un solo valore). |

## Come funziona

- I tempi sono `0, h, 2h, …`: un campione per ogni valore dell'ingresso, **sempre da 0**. Con `{ t, u }` il passo `h` è `(ultimo t − primo t)/(N − 1)`; i tempi devono essere equidistanti (tolleranza 0,1 % del passo).
- L'ingresso è **mantenuto costante** tra un campione e il successivo (mantenitore di ordine zero); il sistema continuo è simulato in modo esatto per questo ingresso.
- Per un sistema **discreto** serve un valore per ogni campione: il passo è sempre `Ts` (se il passo dell'ingresso è diverso, si usa `Ts`) e l'oggetto porta `Ts`.
- Un **ritardo** nel sistema continuo sposta la risposta, come nella [Risposta al gradino](ctl.step): l'oggetto ha un punto in più (`t = 0, y = 0`).
- Al massimo 100000 valori.

## Un po' di teoria

Per un sistema lineare e tempo-invariante l'uscita a un ingresso `u` è la convoluzione `y = h ∗ u` con la risposta all'impulso `h`. Il blocco la calcola passando dallo spazio degli stati: `x[k+1] = Ad·x[k] + Bd·u[k]`, `y[k] = C·x[k] + D·u[k]`, dove `Ad = e^(A·h)` e `Bd` sono esatti se `u` è costante tra due campioni. In MATLAB è `lsim`. Serve per ingressi che il gradino e l'impulso non coprono: un'onda quadra, una rampa, un disturbo registrato, un segnale prodotto dal pacchetto [Segnali](logicstudio-signals).

## Esempi

### 1. Una lista di uno

```
[Funzione di trasferimento] sistema ──▶ sistema [Risposta a un ingresso (lsim)] risposta ──▶ risposte (Risposta al gradino…) [Risposta nel tempo]
```

Con `1/(s+1)`, **Passo** 0,5 e `u = [1, 1, 1, 1, 1, 1]`: `t = 0, 0.5, … 2.5` e `y = 0, 0.3935, 0.6321, 0.7769, 0.8647, 0.9179`: la risposta al gradino campionata.

### 2. Tempi e valori

Con lo stesso sistema e l'oggetto `{ t: [0, 0.5, 1, 1.5], u: [0, 1, 0, 1] }`: `y = 0, 0, 0.3935, 0.2387`. L'ingresso vale 1 tra 0,5 e 1 s: l'uscita sale a 0,3935 e poi scende, perché dopo 1 s l'ingresso è tornato a 0.

### 3. Un segnale

Un segnale `{ fs: 2, samples: [1, 1, 1] }` ha passo `1/2 = 0,5`: `t = 0, 0.5, 1`, `y = 0, 0.3935, 0.6321`.

## Errori

| Messaggio | Quando |
|---|---|
| L'ingresso deve essere una lista di numeri, un segnale { fs, samples } o { t, u } | L'ingresso non è in nessuno dei formati sopra (per esempio un testo che non è JSON, o un numero singolo). |
| I tempi dell'ingresso devono avere passo costante | I tempi di `{ t, u }` non sono equidistanti. |
| L'ingresso ha valori che non sono numeri | Un valore dell'ingresso non è un numero. |
| Il passo del tempo non è valido | Il passo `h` è 0 o negativo (per esempio **Passo** 0 con una lista semplice). |
| Troppi punti: N, al massimo 100000 | L'ingresso ha più di 100000 valori. |
| Il sistema non è proprio (il numeratore ha grado più alto del denominatore): non si può simulare nel tempo | Il numeratore ha grado maggiore del denominatore. |
| Il sistema deve essere un sistema (da un blocco Funzione di trasferimento, Zeri e poli o Spazio degli stati) | L'ingresso `sistema` non è un sistema. |

## Vedi anche

- [Risposta nel tempo](ctlc.time) per disegnare la risposta
- [Risposta al gradino](ctl.step), [Risposta all'impulso](ctl.impulse) e [Risposta alle condizioni iniziali](ctl.initial) per gli ingressi più comuni
- [Segnali](logicstudio-signals) per produrre l'ingresso
- [Controlli automatici](logicstudio-control), tutti i blocchi del pacchetto
- [Come funziona un blocco](ide/blocks)
