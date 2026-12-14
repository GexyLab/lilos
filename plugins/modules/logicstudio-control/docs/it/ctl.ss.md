# Spazio degli stati

`ctl.ss` · Controlli automatici · [Controlli automatici](logicstudio-control) · versione 1

Definisce un sistema dalle quattro matrici **A, B, C, D**, come il comando `ss` di MATLAB: `ẋ = A·x + B·u`, `y = C·x + D·u`. Il sistema ha **un ingresso e un'uscita**. Oltre alla funzione di trasferimento equivalente il blocco conserva le matrici, che servono alla [Risposta alle condizioni iniziali](ctl.initial).

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **invia** (`send`) | impulso | Un impulso fa mandare di nuovo il sistema. Nascosta di serie. |
| **A** (`A`) | matrice | La matrice di stato, quadrata `n × n`. Nascosta di serie. |
| **B** (`B`) | matrice | Una colonna di `n` valori. Nascosta di serie. |
| **C** (`C`) | matrice | Una riga di `n` valori. Nascosta di serie. |
| **D** (`D`) | matrice | Un solo valore. Nascosta di serie. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **sistema** (`system`) | oggetto | Il sistema `{ kind: 'lti', num, den, Ts, delay, ss }`: `ss` porta `{ A, B, C, D }`. |
| **come testo** (`text`) | testo | La funzione di trasferimento in chiaro. Nascosta di serie. |
| **Exception** (`error`) | oggetto | Matrici di forma sbagliata o con valori che non sono numeri. |

## Impostazioni

| Impostazione | Valori | Predefinito | Cosa fa |
|---|---|---|---|
| **A (righe separate da ;)** (`A`) | testo | 0 1; -2 -3 | La matrice A: righe separate da `;`, numeri separati da spazi, oppure JSON `[[0, 1], [-2, -3]]`. |
| **B (una colonna)** (`B`) | testo | 0; 1 | La matrice B: una colonna (`0; 1`). Una riga di `n` valori è accettata e letta come colonna. |
| **C (una riga)** (`C`) | testo | 1 0 | La matrice C: una riga. |
| **D** (`D`) | testo | 0 | Un solo valore. Vuoto vale 0. |
| **Tempo di campionamento Ts (s, 0: continuo)** (`Ts`) | 0 o più | 0 | 0 per un sistema continuo. Con Ts maggiore di 0 le matrici sono lette come un sistema **discreto** `x[k+1] = A·x[k] + B·u[k]`. |

## Come funziona

- Come negli altri blocchi modello, il sistema parte **una volta all'avvio** se nessuna delle porte è collegata; poi a ogni impulso o valore in ingresso.
- La funzione di trasferimento si calcola con `G(s) = C·(sI − A)⁻¹·B + D` (metodo di Faddeev–LeVerrier): il denominatore è il polinomio caratteristico di A.
- Le matrici si tengono nel campo `ss` solo **appena uscite da questo blocco**. [Serie](ctl.series), [Parallelo](ctl.parallel), [Retroazione](ctl.feedback), [Ritardo](ctl.delay) e [Discretizza](ctl.c2d) producono un sistema senza `ss`: la [Risposta alle condizioni iniziali](ctl.initial) vuole il sistema direttamente da qui.
- Le simulazioni nel tempo usano le matrici di questo blocco così come sono (la loro base di stato).
- Non c'è un ritardo: per averlo, passa il sistema dal blocco [Ritardo](ctl.delay).

## Un po' di teoria

Lo spazio degli stati descrive il sistema con `n` variabili interne, lo **stato** `x`. Le matrici dicono come lo stato evolve (`A`), come l'ingresso lo muove (`B`), come lo si osserva (`C`) e quanto l'ingresso passa direttamente all'uscita (`D`). I **poli** sono gli autovalori di `A`. La stessa funzione di trasferimento ha infinite realizzazioni in spazio di stati (basta cambiare base): la forma qui usata è quella data da te. Il vantaggio rispetto alla funzione di trasferimento è che si può partire da uno **stato iniziale** diverso da zero.

## Esempi

### 1. Un sistema del secondo ordine

`A = 0 1; -2 -3`, `B = 0; 1`, `C = 1 0`, `D = 0`: la funzione di trasferimento è `1 / (s^2 + 3 s + 2)`, con poli −1 e −2.

```
[Spazio degli stati] sistema ──▶ sistema [Risposta alle condizioni iniziali]
```

### 2. Con un passaggio diretto

`A = -1`, `B = 1`, `C = 1`, `D = 0,5`: `(0.5 s + 1.5) / (s + 1)`.

### 3. Un sistema del terzo ordine

`A = 0 1 0; 0 0 1; -6 -11 -6`, `B = 0; 0; 1`, `C = 30 0 0`, `D = 0`: è `30 / (s^3 + 6 s^2 + 11 s + 6)`, lo stesso della [Funzione di trasferimento](ctl.tf).

## Errori

| Messaggio | Quando |
|---|---|
| A deve essere quadrata | Le righe di A non hanno tutte lo stesso numero di valori delle righe. |
| B deve essere una colonna di N valori (un solo ingresso) | B non ha N righe di un valore. |
| C deve essere una riga di N valori (una sola uscita) | C non è una riga di N valori. |
| D deve essere un solo valore | D ha più di un valore. |
| A: «…» non è un numero | Un elemento di un testo non è un numero (lo stesso per B, C, D). |
| A: non è una matrice | Un testo JSON non valido o un valore che non è una matrice. |
| A: c'è un valore che non è un numero | Una matrice data da una porta ha un elemento non numerico. |
| Il tempo di campionamento deve essere 0 (continuo) o positivo | **Ts** è negativo. |

## Vedi anche

- [Funzione di trasferimento](ctl.tf) e [Zeri, poli e guadagno](ctl.zpk), gli altri modi di definire un sistema
- [Risposta alle condizioni iniziali](ctl.initial), che usa lo stato iniziale
- [Poli e zeri](ctl.poles) per gli autovalori di A
- [Controlli automatici](logicstudio-control), tutti i blocchi del pacchetto
- [Come funziona un blocco](ide/blocks)
