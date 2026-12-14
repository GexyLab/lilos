# Risposta alle condizioni iniziali

`ctl.initial` · Controlli automatici · [Controlli automatici](logicstudio-control) · versione 1

Calcola come **evolve da solo** un sistema nello spazio degli stati quando parte da uno **stato iniziale** `x0` diverso da zero e l'ingresso è nullo. Mostra come si spegne (o cresce) un disturbo iniziale. Il risultato si disegna con il grafico [Risposta nel tempo](ctlc.time).

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **sistema** (`system`) | oggetto | Un sistema nello spazio degli stati, **direttamente dal blocco [Spazio degli stati](ctl.ss)**. Se arriva un valore vuoto, il blocco non manda niente. |
| **stato iniziale x0** (`x0`) | lista | Lo stato di partenza: una lista di numeri, o un testo come `1 0`, `1; 0` o `[1, 0]`. Deve avere tanti valori quanti gli stati. Se arriva un valore vuoto, il blocco non manda niente. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **risposta** (`response`) | oggetto | `{ kind: 'time', t, y, Ts? }`: `t` sono i tempi in secondi (da 0) e `y` l'uscita `C·x`. `Ts` c'è solo per un sistema discreto. Si collega a [Risposta nel tempo](ctlc.time). |

## Impostazioni

| Impostazione | Valori | Predefinito | Cosa fa |
|---|---|---|---|
| **Tempo finale (s, 0: automatico)** (`tfinal`) | 0 o più | 0 | Fin dove calcolare. Con 0 è scelto in automatico, come nella [Risposta al gradino](ctl.step). |
| **Punti (sistemi continui)** (`points`) | da 10 a 100000 | 500 | Quanti campioni, da 0 a `tfinal` (compresi). Un sistema discreto lo ignora. |

## Come funziona

- Lo stato parte da `x0` e va avanti con `x' = A·x` (a passi esatti `e^(A·h)` nel continuo, `x[k+1] = A·x[k]` nel discreto); l'ingresso è sempre 0. L'uscita è `y = C·x`.
- Servono le matrici `A`, `B`, `C`, `D` del blocco [Spazio degli stati](ctl.ss). Una funzione di trasferimento, o un sistema passato per [Serie](ctl.series), [Retroazione](ctl.feedback), [Ritardo](ctl.delay) o [Discretizza](ctl.c2d), **ha perso** le matrici: dà errore.
- Tempi, tempo finale automatico e punti sono quelli della [Risposta al gradino](ctl.step).

## Un po' di teoria

Un sistema `x' = A·x + B·u`, `y = C·x + D·u` con `u = 0` ha la **risposta libera** `x(t) = e^(A·t)·x0`, `y(t) = C·e^(A·t)·x0`. Dipende solo dagli autovalori di `A` (i poli): se hanno tutti parte reale negativa lo stato torna a 0 qualunque sia `x0`. La risposta alle condizioni iniziali (in MATLAB `initial`) è il modo di vedere l'effetto di uno stato non nullo: una molla tirata e lasciata, una carica iniziale in un circuito.

## Esempi

### 1. Un oscillatore smorzato

```
[Spazio degli stati] sistema ──▶ sistema [Risposta alle condizioni iniziali] risposta ──▶ risposte (Risposta al gradino…) [Risposta nel tempo]
```

Con `A = 0 1; -2 -3`, `B = 0; 1`, `C = 1 0`, `D = 0`, `x0 = [1, 0]`, `tfinal` 2 e 11 punti: `y = 1, 0.9671, 0.8913, 0.7964, 0.6968, 0.6004, 0.5117, 0.4324, 0.3630, 0.3033, 0.2524`. È `2·e^(−t) − e^(−2t)` (i poli sono −1 e −2). Anche `x0` come testo `1 0` dà lo stesso risultato.

## Errori

| Messaggio | Quando |
|---|---|
| Le condizioni iniziali vogliono un sistema nello spazio degli stati (blocco Spazio degli stati) | Il sistema non porta le matrici (non viene direttamente da un blocco Spazio degli stati). |
| Lo stato iniziale deve avere N valori | `x0` ha un numero di valori diverso dal numero di stati `N`. |
| Lo stato iniziale: «…» non è un numero | Un valore di `x0` non è un numero. |
| Il sistema deve essere un sistema (da un blocco Funzione di trasferimento, Zeri e poli o Spazio degli stati) | L'ingresso non è un sistema. |
| Troppi punti: N, al massimo 100000 | Un sistema discreto con `tfinal/Ts` troppo grande. |

## Vedi anche

- [Spazio degli stati](ctl.ss) per costruire il sistema
- [Risposta nel tempo](ctlc.time) per disegnare la risposta
- [Risposta al gradino](ctl.step), [Risposta all'impulso](ctl.impulse) e [Risposta a un ingresso (lsim)](ctl.simulate) per altri ingressi
- [Controlli automatici](logicstudio-control), tutti i blocchi del pacchetto
- [Come funziona un blocco](ide/blocks)
