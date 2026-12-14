# Risposta al gradino

`ctl.step` · Controlli automatici · [Controlli automatici](logicstudio-control) · versione 1

Calcola come **risponde nel tempo** un sistema quando l'ingresso passa di colpo da 0 a 1 (il **gradino unitario**), partendo da fermo. Il risultato è una lista di tempi e valori, pronta per il grafico [Risposta nel tempo](ctlc.time) e per il blocco [Caratteristiche della risposta al gradino](ctl.stepinfo).

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **sistema** (`system`) | oggetto | Il sistema (un blocco modello o una connessione). Un numero semplice è un guadagno statico. Se arriva un valore vuoto, il blocco non manda niente. Il sistema deve essere **proprio** (numeratore di grado non maggiore del denominatore). |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **risposta** (`response`) | oggetto | `{ kind: 'time', t, y, Ts? }`: `t` sono i tempi in secondi (da 0) e `y` i valori dell'uscita, della stessa lunghezza. `Ts` c'è solo per un sistema **discreto**: il grafico disegna allora la risposta a gradini. Si collega a [Risposta nel tempo](ctlc.time) e a [Caratteristiche della risposta al gradino](ctl.stepinfo). |

## Impostazioni

| Impostazione | Valori | Predefinito | Cosa fa |
|---|---|---|---|
| **Tempo finale (s, 0: automatico)** (`tfinal`) | 0 o più | 0 | Fin dove calcolare. Con 0 è scelto in automatico. |
| **Punti (sistemi continui)** (`points`) | da 10 a 100000 | 500 | Quanti campioni, da 0 a `tfinal` (compresi). Un sistema discreto lo ignora: ha un campione per ogni `Ts`. |

## Come funziona

- Il sistema è portato nello **spazio degli stati** (se viene dal blocco [Spazio degli stati](ctl.ss) si usano le sue matrici, altrimenti la forma canonica di controllo) e simulato **in modo esatto** per un ingresso costante a tratti: nel continuo i campioni sono equidistanti, con passo `tfinal/(punti − 1)`.
- **Tempo finale automatico.** Per ogni polo con parte reale negativa si prende `4/(ζ·ωn)` (circa 4 costanti di tempo) e vince il più lento; un polo senza smorzamento o instabile (ma non nell'origine) conta 10 periodi della sua oscillazione. Il risultato è moltiplicato per 1,5 e si somma il ritardo. Senza poli utili sono 10 s (50 `Ts` nel discreto). Per un sistema discreto il tempo finale è almeno `10·Ts`.
- Un sistema **discreto** ha un campione ogni `Ts`: `N = ⌊tfinal/Ts⌋ + 1` campioni, e l'oggetto porta `Ts`.
- Un **ritardo** nel sistema continuo sposta tutta la risposta: l'uscita vale 0 fino al ritardo. L'oggetto ha un punto in più (`t = 0, y = 0`) e gli altri tempi sono spostati del ritardo, quindi l'ultimo tempo è `tfinal` più il ritardo. In un sistema discreto il ritardo è già un numero intero di campioni.
- I valori sono arrotondati a 12 cifre significative.

## Un po' di teoria

La **risposta al gradino** (in MATLAB `step`) è l'uscita `y(t) = L⁻¹{ G(s)/s }`. Mostra in un colpo solo la rapidità e lo smorzamento del sistema: il **valore finale** è il guadagno statico `G(0)`; la **sovraelongazione**, il **tempo di salita** e il **tempo di assestamento** si leggono sulla curva (vedi [Caratteristiche della risposta al gradino](ctl.stepinfo)).

Per un sistema del secondo ordine `ωn²/(s² + 2ζωn·s + ωn²)` con `0 < ζ < 1` la risposta è `1 − e^(−ζωn·t)/√(1−ζ²) · sin(ωd·t + φ)`, con `ωd = ωn·√(1−ζ²)`: oscilla attorno a 1 con la pulsazione `ωd` e un inviluppo che si spegne come `e^(−ζωn·t)`.

## Esempi

### 1. Secondo ordine

```
[Funzione di trasferimento] sistema ──▶ sistema [Risposta al gradino] risposta ──▶ risposte (Risposta al gradino…) [Risposta nel tempo]
```

Con `4/(s^2 + 1.2 s + 4)` (ζ = 0,3, ωn = 2), `tfinal` 1 e 11 punti: `t = 0, 0.1, … 1` e `y = 0, 0.019, 0.073, 0.156, 0.261, 0.381, 0.512, 0.646, 0.778, 0.904, 1.019`. Con `tfinal` automatico (10 s) e 500 punti, l'ultimo valore è `0.9974`.

### 2. Un sistema discreto

Un [Discretizza (c2d)](ctl.c2d) di `1/(s+1)` con `Ts = 0.5` (ZOH) e `tfinal` 2 dà `t = 0, 0.5, 1, 1.5, 2`, `y = 0, 0.3935, 0.6321, 0.7769, 0.8647` e `Ts: 0.5`. Sono proprio i valori di `1 − e^(−t)` agli istanti di campionamento.

### 3. Con un ritardo

`1/(s+1)` dopo un [Ritardo](ctl.delay) di 0,5 s, `tfinal` 2 e 5 punti: `t = 0, 0.5, 1, 1.5, 2, 2.5`, `y = 0, 0, 0.3935, 0.6321, 0.7769, 0.8647`. L'uscita parte a 0,5 s.

## Errori

| Messaggio | Quando |
|---|---|
| Il sistema non è proprio (il numeratore ha grado più alto del denominatore): non si può simulare nel tempo | Il numeratore ha grado maggiore del denominatore (per esempio `s^2/(s+1)`). |
| Troppi punti: N, al massimo 100000 | Un sistema discreto con `tfinal/Ts` troppo grande. |
| Il sistema deve essere un sistema (da un blocco Funzione di trasferimento, Zeri e poli o Spazio degli stati) | L'ingresso non è un sistema. |
| Il sistema ha coefficienti che non sono numeri | `num` o `den` contengono un valore non numerico. |
| Il denominatore è zero | Il denominatore del sistema è il polinomio nullo. |

## Vedi anche

- [Risposta nel tempo](ctlc.time) per disegnare la risposta
- [Caratteristiche della risposta al gradino](ctl.stepinfo) per leggere salita, picco e assestamento
- [Risposta all'impulso](ctl.impulse), [Risposta alle condizioni iniziali](ctl.initial) e [Risposta a un ingresso (lsim)](ctl.simulate) per altri ingressi
- [Retroazione](ctl.feedback) per la risposta di un anello chiuso
- [Poli e zeri](ctl.poles) per i poli che decidono la forma della risposta
- [Controlli automatici](logicstudio-control), tutti i blocchi del pacchetto
- [Come funziona un blocco](ide/blocks)
