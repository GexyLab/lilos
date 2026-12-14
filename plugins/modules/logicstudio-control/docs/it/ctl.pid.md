# Regolatore PID

`ctl.pid` · Controlli automatici · [Controlli automatici](logicstudio-control) · versione 1

Produce la funzione di trasferimento di un **regolatore PID** (Proporzionale, Integrale, Derivativo), come il comando `pid` di MATLAB: `C(s) = Kp + Ki/s + Kd·s / (Tf·s + 1)`. Con **Ts** maggiore di 0 il regolatore viene discretizzato con il metodo di Tustin. Il risultato si mette in [Serie](ctl.series) con l'impianto e si chiude l'anello con la [Retroazione](ctl.feedback).

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **invia** (`send`) | impulso | Un impulso fa mandare di nuovo il regolatore. Nascosta di serie. |
| **Kp** (`Kp`) | numero | Il guadagno proporzionale al posto di quello delle Proprietà. Nascosta di serie. |
| **Ki** (`Ki`) | numero | Il guadagno integrale. Nascosta di serie. |
| **Kd** (`Kd`) | numero | Il guadagno derivativo. Nascosta di serie. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **sistema** (`system`) | oggetto | Il regolatore come sistema `{ kind: 'lti', num, den, Ts, delay }`. |
| **come testo** (`text`) | testo | Il regolatore in chiaro. Nascosta di serie. |
| **Exception** (`error`) | oggetto | Un guadagno non è un numero; un PID discreto con derivata senza filtro. |

## Impostazioni

| Impostazione | Valori | Predefinito | Cosa fa |
|---|---|---|---|
| **Guadagno proporzionale Kp** (`Kp`) | numero | 1 | Il termine proporzionale. |
| **Guadagno integrale Ki** (`Ki`) | numero | 0 | Il termine integrale. Con 0 non c'è l'integratore. |
| **Guadagno derivativo Kd** (`Kd`) | numero | 0 | Il termine derivativo. Con 0 non c'è la derivata. |
| **Filtro della derivata Tf (s, 0: nessuno)** (`Tf`) | 0 o più | 0 | La costante di tempo del filtro passa-basso sulla derivata. Con 0 la derivata è pura (e il regolatore non è proprio). |
| **Tempo di campionamento Ts (s, 0: continuo; altrimenti Tustin)** (`Ts`) | 0 o più | 0 | 0 per un regolatore continuo. Maggiore di 0: il regolatore continuo è discretizzato con Tustin. |

## Come funziona

- Il regolatore parte **una volta all'avvio** se nessuna delle porte **invia**, **Kp**, **Ki**, **Kd** è collegata; poi a ogni impulso o valore in ingresso.
- I termini con guadagno 0 non compaiono: con `Kp = 2` e il resto a 0 il sistema è la costante `2`; con `Kp = 2`, `Ki = 1` è `(2 s + 1) / s`.
- Con **Kd** diverso da 0 e **Tf** = 0 la derivata è pura e il sistema non è proprio (il numeratore ha grado più alto del denominatore): va bene in continuo, ma non si può simulare nel tempo né discretizzare con ZOH.
- Con **Ts** maggiore di 0, se la derivata è senza filtro, esce l'errore «Un PID discreto vuole il filtro della derivata (Tf > 0)».
- Il filtro **Tf** non ha effetto se **Kd** è 0.

## Un po' di teoria

Il PID calcola l'azione di controllo da tre termini sull'errore `e`: `u = Kp·e + Ki·∫e + Kd·de/dt`. Il **proporzionale** reagisce all'errore di adesso, l'**integrale** accumula l'errore passato e porta a zero l'errore a regime, il **derivativo** anticipa l'errore futuro e smorza le oscillazioni, ma amplifica il rumore: per questo si aggiunge un filtro passa-basso `1/(Tf·s + 1)`. In digitale si usa la **trasformazione bilineare** (Tustin) `s → (2/Ts)(z−1)/(z+1)`, che mantiene la stabilità del regolatore continuo.

## Esempi

### 1. Un PID con filtro

`Kp = 2`, `Ki = 1`, `Kd = 0,5`, `Tf = 0,1`: il regolatore è `(7 s^2 + 21 s + 10) / (s^2 + 10 s)`.

```
[Regolatore PID] sistema ──▶ a [Serie] sistema ──▶ sistema [Retroazione]
[Funzione di trasferimento: impianto] sistema ──▶ b [Serie]
```

### 2. Lo stesso, discreto

Con `Ts = 0,01` il regolatore diventa `(6,7669 z^2 − 13,3329 z + 6,5669) / (z^2 − 1,9048 z + 0,9048)` (coefficienti arrotondati).

### 3. Un PI

`Kp = 2`, `Ki = 1`: `(2 s + 1) / s`.

## Errori

| Messaggio | Quando |
|---|---|
| Kp non è un numero | Il valore arrivato sulla porta Kp non è un numero. Lo stesso per Ki e Kd. |
| Un PID discreto vuole il filtro della derivata (Tf > 0) | **Ts** è maggiore di 0, **Kd** è diverso da 0 e **Tf** è 0. |
| Il tempo di campionamento deve essere 0 (continuo) o positivo | **Ts** è negativo. |

## Vedi anche

- [Serie](ctl.series) per mettere il regolatore davanti all'impianto
- [Retroazione](ctl.feedback) per chiudere l'anello
- [Discretizza (c2d)](ctl.c2d), per altri metodi di discretizzazione
- [Risposta al gradino](ctl.step) per vedere l'effetto del regolatore
- [Controlli automatici](logicstudio-control), tutti i blocchi del pacchetto
- [Come funziona un blocco](ide/blocks)
