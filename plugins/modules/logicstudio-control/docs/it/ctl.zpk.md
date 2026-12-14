# Zeri, poli e guadagno

`ctl.zpk` · Controlli automatici · [Controlli automatici](logicstudio-control) · versione 1

Definisce un sistema dai suoi **zeri**, dai suoi **poli** e dal **guadagno** `k`, come il comando `zpk` di MATLAB: `G(s) = k · (s − z₁)(s − z₂)… / ((s − p₁)(s − p₂)…)`. È comodo quando si ragiona su dove mettere i poli. Il risultato è lo stesso oggetto «sistema» della [Funzione di trasferimento](ctl.tf).

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **invia** (`send`) | impulso | Un impulso fa mandare di nuovo il sistema. Nascosta di serie. |
| **zeri** (`zeros`) | qualsiasi | Gli zeri al posto di quelli delle Proprietà: un testo, un numero o una lista (anche di `{ re, im }` o `[re, im]`). Nascosta di serie. |
| **poli** (`poles`) | qualsiasi | I poli al posto di quelli delle Proprietà. Nascosta di serie. |
| **guadagno** (`gain`) | numero | Il guadagno `k` al posto di quello delle Proprietà. Nascosta di serie. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **sistema** (`system`) | oggetto | Il sistema `{ kind: 'lti', num, den, Ts, delay }`. |
| **come testo** (`text`) | testo | Il sistema scritto in chiaro. Nascosta di serie. |
| **Exception** (`error`) | oggetto | Radici non valide o senza coniugato, guadagno non valido, Ts o ritardo non validi. |

## Impostazioni

| Impostazione | Valori | Predefinito | Cosa fa |
|---|---|---|---|
| **Zeri (-1; -2+3j; -2-3j)** (`zeros`) | testo | (vuoto) | Gli zeri, separati da `;` o da spazi. Vuoto: nessuno zero. |
| **Poli** (`poles`) | testo | -1; -2 | I poli, nello stesso modo. |
| **Guadagno k** (`gain`) | numero | 1 | Il coefficiente `k` davanti al rapporto. |
| **Tempo di campionamento Ts (s, 0: continuo)** (`Ts`) | 0 o più | 0 | 0 per un sistema continuo; maggiore di 0 per uno discreto. |
| **Ritardo (s)** (`delay`) | 0 o più | 0 | Un ritardo puro `e^(−sτ)`. |

## Come funziona

- Come negli altri blocchi modello, il sistema parte **una volta all'avvio** se nessuna porta tra **invia**, **zeri**, **poli** e **guadagno** è collegata; poi a ogni impulso su **invia** o a ogni valore su un ingresso.
- Come si scrivono le radici: `-1; -2+3j; -2-3j`, oppure con spazi (`-1 -2+3j -2-3j`). Va bene `j` o `i`. La forma **`-1±2j`** vale **due** radici, `-1+2j` e `-1-2j`. La virgola decimale è accettata (`-0,5+2j`).
- Le radici complesse devono avere **il loro coniugato** nello stesso elenco (poli e zeri si controllano separatamente), perché il sistema è reale.
- Il polinomio al numeratore è `k · Π(s − zᵢ)`, quello al denominatore `Π(s − pᵢ)`. Con nessuno zero il numeratore è la costante `k`.

## Un po' di teoria

La forma zeri-poli-guadagno mostra subito la dinamica: i **poli** dicono come evolve il sistema (la parte reale come cresce o decade, la parte immaginaria come oscilla), gli **zeri** dove il segnale viene bloccato. Il guadagno `k` qui è quello **ad alta frequenza** (il coefficiente di testa), diverso dal guadagno statico `G(0)`. Per un sistema reale le radici complesse vengono in coppie coniugate `σ ± jω`, che corrispondono a un fattore `s² − 2σs + σ² + ω²`.

## Esempi

### 1. Una coppia di poli complessi

Zeri vuoti, poli `-1; -2+3j; -2-3j`, `k = 10`: il sistema è `10 / (s^3 + 5 s^2 + 17 s + 13)`.

```
[Zeri, poli e guadagno] sistema ──▶ sistema [Luogo delle radici]
```

### 2. Con uno zero

Zero `-1`, poli `-1±2j`, `k = 2`: il sistema è `(2 s + 2) / (s^2 + 2 s + 5)`.

### 3. Discreto

Zero `0,5`, polo `0,8`, `Ts = 0,1`, `k = 1`: `(z − 0.5) / (z − 0.8)`.

## Errori

| Messaggio | Quando |
|---|---|
| I poli: -2+3j non ha il suo coniugato (un sistema reale ha le radici complesse in coppie) | Una radice complessa non ha la compagna `-2-3j`. Per gli zeri: «Gli zeri: …». |
| I poli: «…» non è un numero (complesso: -2+3j) | Un elemento della lista non si legge come numero. Per gli zeri: «Gli zeri: …». |
| I poli: c'è un valore che non è un numero | Una lista ha un elemento non numerico. |
| Il guadagno non è un numero | **Guadagno** non è un numero. |
| Il sistema ha coefficienti che non sono numeri | Un coefficiente risultante non è finito. |
| Il tempo di campionamento deve essere 0 (continuo) o positivo | **Ts** è negativo. |
| Il ritardo deve essere positivo o zero | **Ritardo** è negativo. |

## Vedi anche

- [Funzione di trasferimento](ctl.tf) e [Spazio degli stati](ctl.ss), gli altri modi di definire un sistema
- [Poli e zeri](ctl.poles) per leggere poli e zeri di un sistema qualsiasi
- [Luogo delle radici](ctl.rlocus) per vedere come si muovono i poli
- [Controlli automatici](logicstudio-control), tutti i blocchi del pacchetto
- [Come funziona un blocco](ide/blocks)
