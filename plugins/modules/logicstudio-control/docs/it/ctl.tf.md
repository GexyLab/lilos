# Funzione di trasferimento

`ctl.tf` · Controlli automatici · [Controlli automatici](logicstudio-control) · versione 1

Definisce un **sistema lineare** dal suo numeratore e dal suo denominatore, come il comando `tf` di MATLAB. Si scrivono come espressioni in `s` (`s^2 + 2*s + 5`) o come liste di coefficienti. Il sistema può essere continuo (Ts = 0) o discreto (Ts > 0) e avere un ritardo puro. È il punto di partenza di quasi ogni progetto: il suo risultato va ai blocchi di connessione, di analisi e di risposta nel tempo.

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **invia** (`send`) | impulso | Un impulso fa mandare di nuovo il sistema. Nascosta di serie. |
| **numeratore** (`num`) | qualsiasi | Il numeratore al posto di quello delle Proprietà: un testo, un numero o una lista di coefficienti. Nascosta di serie. |
| **denominatore** (`den`) | qualsiasi | Il denominatore al posto di quello delle Proprietà. Nascosta di serie. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **sistema** (`system`) | oggetto | Il sistema `{ kind: 'lti', num, den, Ts, delay }`. Vedi [Controlli automatici](logicstudio-control). |
| **come testo** (`text`) | testo | Il sistema scritto in chiaro, per esempio `30 / (s^3 + 6 s^2 + 11 s + 6)`. Nascosta di serie. |
| **Exception** (`error`) | oggetto | Numeratore o denominatore non validi, denominatore zero, Ts o ritardo non validi. |

## Impostazioni

| Impostazione | Valori | Predefinito | Cosa fa |
|---|---|---|---|
| **Numeratore (in s, o coefficienti)** (`num`) | testo | 1 | Il numeratore: un'espressione (`s + 2`, `(s+1)*(s+3)`) o coefficienti in potenze decrescenti (`1 2`, `1; 2`, `[1, 2]`). |
| **Denominatore (in s, o coefficienti)** (`den`) | testo | s + 1 | Il denominatore, nello stesso modo. |
| **Tempo di campionamento Ts (s, 0: continuo)** (`Ts`) | 0 o più | 0 | 0 per un sistema continuo; un valore maggiore di 0 per un sistema discreto (la variabile diventa `z`). |
| **Ritardo (s)** (`delay`) | 0 o più | 0 | Un ritardo puro `e^(−sτ)`. |

## Come funziona

- Il sistema viene mandato **una volta all'avvio** se nessuna delle porte **invia**, **numeratore** e **denominatore** è collegata. Con **invia** collegata, ogni impulso lo manda di nuovo; un valore su **numeratore** o **denominatore** lo manda con quel valore.
- Le espressioni accettano la virgola decimale (`0,5*s + 1`) e `s (s+2)` è letto come un **prodotto**. Si può usare `z` al posto di `s`. Un'espressione che non è un polinomio (`1/s`, `sin(s)`) dà errore.
- Una lista di coefficienti si scrive con spazi, con `;` o tra parentesi quadre: `1 3 2`, `1; 3; 2`, `[1, 3, 2]`. Una virgola tra due cifre è decimale: `1,5 2` sono due numeri.
- Il sistema è **normalizzato**: il denominatore diventa monico (il primo coefficiente è 1) e gli zeri iniziali spariscono.
- In un sistema **discreto** il ritardo diventa campioni interi: `round(ritardo / Ts)` campioni, scritti come `z^−n` nel denominatore. Con un ritardo più corto di mezzo campione non resta nessun ritardo.

## Un po' di teoria

Un sistema lineare e tempo-invariante a un ingresso e un'uscita è descritto dalla **funzione di trasferimento** `G(s) = Y(s)/U(s) = (bₘ sᵐ + … + b₀) / (sⁿ + aₙ₋₁ sⁿ⁻¹ + … + a₀)`, il rapporto tra le trasformate di Laplace di uscita e ingresso con condizioni iniziali nulle. Le radici del denominatore sono i **poli**, quelle del numeratore gli **zeri**. Il sistema è **proprio** se il grado del numeratore non supera quello del denominatore. Nel tempo discreto la variabile è `z` (trasformata Z) e `Ts` è il passo di campionamento. Un ritardo puro è `e^(−sτ)`, che non è razionale: gli altri blocchi lo tengono esatto dove possono (risposte in frequenza e nel tempo) o lo approssimano con Padé.

## Esempi

### 1. Un impianto del terzo ordine

Numeratore `30`, denominatore `(s+1)*(s+2)*(s+3)`: il sistema è `30 / (s^3 + 6 s^2 + 11 s + 6)`, con `den = [1, 6, 11, 6]`.

```
[Funzione di trasferimento] sistema ──▶ sistema [Retroazione]
```

### 2. Un sistema discreto

Numeratore `0,5`, denominatore `z - 0,9`, Ts `0,1`: il sistema è `0.5 / (z − 0.9)` con `Ts = 0.1`. Con **Ritardo** 0,25 e denominatore `z - 0,5` il sistema ha 3 campioni di ritardo: `1 / (z^4 − 0.5 z^3)`.

### 3. Un ritardo puro

Numeratore `1`, denominatore `s + 1`, ritardo `0,5`: `1 / (s + 1) · e^(−0.5 s)`, con `delay = 0.5`.

## Errori

| Messaggio | Quando |
|---|---|
| Il numeratore manca / Il denominatore manca | Il valore arrivato sulla porta è un testo fatto di soli spazi. |
| Il numeratore: «…» non è un numero | Una lista di coefficienti ha un elemento che non è un numero. |
| Il numeratore: «…» non è un polinomio in s | L'espressione contiene altro che somme, prodotti, potenze intere e numeri (per esempio `1/s`, `sin(s)`). Per il denominatore: «Il denominatore: …». |
| Il numeratore: Espressione non valida al carattere N: … | L'espressione ha un errore di scrittura (per esempio un operatore mancante). Vale anche per il denominatore. |
| Il denominatore è zero | Tutti i coefficienti del denominatore sono 0. |
| Il sistema ha coefficienti che non sono numeri | Un coefficiente non è finito. |
| Il tempo di campionamento deve essere 0 (continuo) o positivo | **Ts** è negativo. |
| Il ritardo deve essere positivo o zero | **Ritardo** è negativo. |

## Vedi anche

- [Zeri, poli e guadagno](ctl.zpk) e [Spazio degli stati](ctl.ss), gli altri modi di definire un sistema
- [Serie](ctl.series), [Parallelo](ctl.parallel), [Retroazione](ctl.feedback) per combinare i sistemi
- [Discretizza (c2d)](ctl.c2d) per passare da continuo a discreto
- [Risposta in frequenza (Bode)](ctl.response) e [Risposta al gradino](ctl.step) per studiarlo
- [Controlli automatici](logicstudio-control), tutti i blocchi del pacchetto
- [Come funziona un blocco](ide/blocks)
