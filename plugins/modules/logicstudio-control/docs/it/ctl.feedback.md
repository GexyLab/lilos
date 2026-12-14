# Retroazione

`ctl.feedback` · Controlli automatici · [Controlli automatici](logicstudio-control) · versione 1

**Chiude l'anello**: collega l'uscita di un sistema `G` al suo ingresso attraverso un ramo di ritorno `H`, come il comando `feedback` di MATLAB. Con retroazione negativa il sistema ad anello chiuso è `G / (1 + G·H)`. Se il ritorno non è collegato vale `H = 1` (retroazione unitaria).

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **andata G** (`forward`) | oggetto | Il sistema sul ramo diretto. Un numero vale come guadagno statico. |
| **ritorno H (non collegato: 1)** (`back`) | oggetto | Il sistema sul ramo di ritorno. Se la porta non è collegata, H = 1. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **sistema** (`system`) | oggetto | Il sistema ad anello chiuso. |
| **come testo** (`text`) | testo | Il sistema in chiaro. Nascosta di serie. |
| **Exception** (`error`) | oggetto | Un ingresso non è un sistema, o i tempi di campionamento sono diversi. |

## Impostazioni

| Impostazione | Valori | Predefinito | Cosa fa |
|---|---|---|---|
| **Retroazione** (`sign`) | Negativa (G / (1 + GH)), Positiva (G / (1 − GH)) | Negativa | Il segno dell'anello. |
| **Ordine di Padé (per i ritardi in un anello)** (`pade`) | da 1 a 10 | 3 | L'ordine con cui un ritardo in `G` o in `H` è approssimato (un anello chiuso non può tenere un ritardo esatto). |

## Come funziona

- Il blocco calcola quando **andata G** ha un valore. Se **ritorno** è collegato ma non ha ancora un valore, aspetta.
- Con `G = nG/dG` e `H = nH/dH` il risultato è `num = nG·dH`, `den = dG·dH ∓ nG·nH` (il segno è `+` per la retroazione negativa, `−` per la positiva). Non si semplificano poli e zeri uguali.
- I **ritardi** in `G` e `H` diventano approssimazioni di Padé (ordine nelle Impostazioni): il risultato non ha ritardo.
- Se **ritorno** non è collegato si usa `H = 1` con lo stesso **Ts** di `G`. I due sistemi devono avere lo stesso **Ts**.
- Il risultato non conserva le matrici dello spazio degli stati.

## Un po' di teoria

Nell'anello chiuso l'ingresso è `r`, l'uscita `y` e l'errore `e = r − H·y`. Da `y = G·e` si ricava `y/r = G / (1 + G·H)`. Il prodotto `L = G·H` è la **funzione dell'anello aperto**: i **poli** dell'anello chiuso sono le radici di `1 + L(s) = 0`, e si spostano con il guadagno (vedi il [Luogo delle radici](ctl.rlocus)). La retroazione **negativa** riduce la sensibilità ai disturbi e alle variazioni dell'impianto; quella **positiva** (`1 − G·H`) di solito destabilizza. Il **guadagno statico** ad anello chiuso con `H = 1` è `G(0)/(1 + G(0))`: l'errore a regime a un gradino è `1/(1 + G(0))`, e sparisce solo se `G` ha un integratore.

## Esempi

### 1. Retroazione unitaria

`G = 30 / ((s+1)(s+2)(s+3))`, ritorno non collegato: l'anello chiuso è `30 / (s^3 + 6 s^2 + 11 s + 36)`, con **guadagno statico 0,8333** (= 30/36).

```
[Funzione di trasferimento: G] sistema ──▶ andata G [Retroazione] sistema ──▶ sistema [Risposta al gradino]
```

### 2. Con un ritorno

Lo stesso `G` e `H = 1 / (s+5)` sul ritorno: `(30 s + 150) / (s^4 + 11 s^3 + 41 s^2 + 61 s + 60)`.

### 3. Retroazione positiva

Lo stesso `G` con **Retroazione: Positiva**: `30 / (s^3 + 6 s^2 + 11 s − 24)`. Il denominatore ha un coefficiente negativo, quindi c'è un polo instabile.

### 4. Un anello con un ritardo

`G = 1 / (s + 1)` con un [Ritardo](ctl.delay) di 0,5 s, **Ordine di Padé** 1: l'anello chiuso è `(−s + 4) / (s^2 + 4 s + 8)`.

## Errori

| Messaggio | Quando |
|---|---|
| Il sistema di andata deve essere un sistema (da un blocco Funzione di trasferimento, Zeri e poli o Spazio degli stati) | **andata G** non è un sistema né un numero. |
| Il sistema di ritorno deve essere un sistema (da un blocco …) | Lo stesso per **ritorno H**. |
| I due sistemi hanno tempi di campionamento diversi (uno continuo e uno discreto, o due Ts diversi) | I due **Ts** non coincidono. |

## Vedi anche

- [Serie](ctl.series) per ottenere la funzione dell'anello aperto
- [Margini di stabilità](ctl.margins) e [Luogo delle radici](ctl.rlocus) per studiare l'anello
- [Risposta al gradino](ctl.step) per vedere cosa fa l'anello chiuso
- [Ritardo](ctl.delay), per l'approssimazione di Padé
- [Controlli automatici](logicstudio-control), tutti i blocchi del pacchetto
- [Come funziona un blocco](ide/blocks)
