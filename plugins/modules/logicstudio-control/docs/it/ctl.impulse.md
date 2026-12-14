# Risposta all'impulso

`ctl.impulse` · Controlli automatici · [Controlli automatici](logicstudio-control) · versione 1

Calcola come **risponde nel tempo** un sistema a un **impulso unitario** (un colpo brevissimo e di area 1 all'istante 0), partendo da fermo. È la risposta «naturale» del sistema: dice quali modi si eccitano e come si spengono. Il risultato si disegna con il grafico [Risposta nel tempo](ctlc.time).

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **sistema** (`system`) | oggetto | Il sistema (un blocco modello o una connessione). Un numero semplice è un guadagno statico. Se arriva un valore vuoto, il blocco non manda niente. Il sistema deve essere **proprio**. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **risposta** (`response`) | oggetto | `{ kind: 'time', t, y, Ts? }`: `t` sono i tempi in secondi (da 0) e `y` i valori dell'uscita. `Ts` c'è solo per un sistema **discreto** (il grafico lo disegna a gradini). Si collega a [Risposta nel tempo](ctlc.time). |

## Impostazioni

| Impostazione | Valori | Predefinito | Cosa fa |
|---|---|---|---|
| **Tempo finale (s, 0: automatico)** (`tfinal`) | 0 o più | 0 | Fin dove calcolare. Con 0 è scelto in automatico. |
| **Punti (sistemi continui)** (`points`) | da 10 a 100000 | 500 | Quanti campioni, da 0 a `tfinal` (compresi). Un sistema discreto lo ignora: ha un campione per ogni `Ts`. |

## Come funziona

- Il calcolo è quello della [Risposta al gradino](ctl.step) (stessi tempi, stesso tempo finale automatico, stesso trattamento di ritardo e di sistema discreto), ma l'ingresso è un impulso.
- **Sistema continuo.** L'impulso porta lo stato iniziale a `x(0) = B`; poi il sistema evolve da solo: `y(t) = C·e^(At)·B`. Se il sistema ha un termine diretto `D ≠ 0`, nell'istante 0 c'è anche `D·δ(t)`, che non è un numero: il primo valore di `y` è allora `NaN` (non un numero).
- **Sistema discreto.** L'impulso è un **1 solo al campione 0**; `y[k]` è la risposta impulsiva `h[k]` e `y[0] = D`.
- I valori sono arrotondati a 12 cifre significative.

## Un po' di teoria

La **risposta all'impulso** (in MATLAB `impulse`) è `h(t) = L⁻¹{ G(s) }`: l'antitrasformata della funzione di trasferimento. Conoscerla basta a conoscere tutto il sistema, perché l'uscita per ogni ingresso `u` è la convoluzione `y = h ∗ u`. È la derivata della risposta al gradino. Un sistema è stabile se `h(t)` tende a 0; l'area sotto `h` è il guadagno statico `G(0)`.

Un impulso ideale non esiste: è il limite di un impulso sempre più stretto con area 1. Nel calcolo lo si sostituisce con la condizione iniziale equivalente.

## Esempi

### 1. Due poli reali

```
[Funzione di trasferimento] sistema ──▶ sistema [Risposta all'impulso] risposta ──▶ risposte (Risposta al gradino…) [Risposta nel tempo]
```

Con `1/((s+1)(s+2))`, `tfinal` 2 e 5 punti: `t = 0, 0.5, 1, 1.5, 2`, `y = 0, 0.2387, 0.2325, 0.1733, 0.1170`. Sono i valori di `e^(−t) − e^(−2t)`. Con `tfinal` automatico il tempo finale è 6 s (poli lenti a −1: `4 × 1,5`).

### 2. Un sistema discreto

Un [Discretizza (c2d)](ctl.c2d) di `1/(s+1)` con `Ts = 0.5` (ZOH), `tfinal` 2: `y = 0, 0.3935, 0.2387, 0.1447, 0.0878`, con `Ts: 0.5`. Il primo valore è 0 perché `D = 0`.

## Errori

| Messaggio | Quando |
|---|---|
| Il sistema non è proprio (il numeratore ha grado più alto del denominatore): non si può simulare nel tempo | Il numeratore ha grado maggiore del denominatore. |
| Troppi punti: N, al massimo 100000 | Un sistema discreto con `tfinal/Ts` troppo grande. |
| Il sistema deve essere un sistema (da un blocco Funzione di trasferimento, Zeri e poli o Spazio degli stati) | L'ingresso non è un sistema. |
| Il sistema ha coefficienti che non sono numeri | `num` o `den` contengono un valore non numerico. |
| Il denominatore è zero | Il denominatore del sistema è il polinomio nullo. |

## Vedi anche

- [Risposta nel tempo](ctlc.time) per disegnare la risposta
- [Risposta al gradino](ctl.step), [Risposta alle condizioni iniziali](ctl.initial) e [Risposta a un ingresso (lsim)](ctl.simulate) per altri ingressi
- [Poli e zeri](ctl.poles) per i poli che decidono come si spegne la risposta
- [Controlli automatici](logicstudio-control), tutti i blocchi del pacchetto
- [Come funziona un blocco](ide/blocks)
