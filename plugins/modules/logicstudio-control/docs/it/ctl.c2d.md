# Discretizza (c2d)

`ctl.c2d` · Controlli automatici · [Controlli automatici](logicstudio-control) · versione 1

Trasforma un sistema **continuo** in uno **discreto** con un tempo di campionamento `Ts`, come il comando `c2d` di MATLAB. Si sceglie il metodo: mantenitore di ordine zero (ZOH), Tustin (bilineare) o poli e zeri corrispondenti. Serve per progettare un regolatore digitale a partire da un modello continuo, o per simulare l'impianto campionato.

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **sistema** (`system`) | oggetto | Il sistema continuo da discretizzare. Un numero vale come guadagno statico. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **sistema** (`system`) | oggetto | Il sistema discreto, con `Ts` uguale al tempo di campionamento scelto. |
| **come testo** (`text`) | testo | Il sistema in chiaro, in `z`. Nascosta di serie. |
| **Exception** (`error`) | oggetto | Il sistema è già discreto, Ts non valido, sistema non proprio (con ZOH). |

## Impostazioni

| Impostazione | Valori | Predefinito | Cosa fa |
|---|---|---|---|
| **Tempo di campionamento Ts (s)** (`Ts`) | maggiore di 0 | 0,1 | Il passo di campionamento. |
| **Metodo** (`method`) | Mantenitore di ordine zero (ZOH), Tustin (bilineare), Poli e zeri corrispondenti | ZOH | Come si passa da `s` a `z`. |

## Come funziona

- Il blocco calcola quando arriva un sistema. Un sistema **già discreto** dà errore.
- **ZOH**: si suppone che l'ingresso resti costante tra un campione e l'altro. Si calcola in modo **esatto** con l'esponenziale di matrice: `Ad = e^(A·Ts)`, `Bd = ∫e^(Aτ)B dτ`. Il sistema deve essere **proprio**.
- **Tustin**: si sostituisce `s = (2/Ts)(z−1)/(z+1)`. Funziona anche con sistemi non propri.
- **Poli e zeri corrispondenti**: ogni polo e zero `p` diventa `e^(p·Ts)`; il guadagno è scelto in modo che la risposta coincida con quella continua in continua (alla frequenza 0), o a una frequenza bassa (`10⁻³/Ts` rad/s) se c'è un polo o uno zero in 0.
- Un **ritardo** diventa `round(ritardo / Ts)` campioni interi, scritti come `z^−n` nel denominatore. Un ritardo più corto di mezzo campione sparisce.
- Il risultato non conserva le matrici dello spazio degli stati.

## Un po' di teoria

Campionare un sistema continuo vuol dire guardare le sue grandezze a istanti `k·Ts`. Con il **ZOH**, il convertitore digitale-analogico tiene il valore fino al prossimo campione: è il modello fedele di un controllo digitale, e il sistema discreto ha **esattamente** la stessa uscita campionata di quello continuo per qualsiasi ingresso a gradini. I poli si trasformano come `z = e^(s·Ts)`: il semipiano sinistro di `s` diventa l'**interno del cerchio unitario** in `z`. **Tustin** mappa tutto il semipiano sinistro nel cerchio, quindi conserva la stabilità, ma **deforma l'asse delle frequenze**: `ω_d = (2/Ts)·atan(ω·Ts/2)`. Un `Ts` troppo grande rispetto alla dinamica (meno di circa 10 campioni per periodo) perde informazione o fa nascere instabilità.

## Esempi

### 1. Un polo semplice

`1 / (s + 1)` con `Ts = 0,1`:

| Metodo | Risultato |
|---|---|
| ZOH | `0.0951626 / (z − 0.904837)` |
| Tustin | `(0.047619 z + 0.047619) / (z − 0.904762)` |
| Poli e zeri corrispondenti | `0.0951626 / (z − 0.904837)` |

```
[Funzione di trasferimento] sistema ──▶ sistema [Discretizza (c2d)] sistema ──▶ sistema [Risposta al gradino]
```

Il polo discreto è `e^(−0,1) = 0,904837`. In tutti i casi il guadagno statico resta 1.

### 2. Un integratore con un polo

`1 / (s^2 + s)` con `Ts = 0,1`: ZOH dà `(0.00483742 z + 0.00467884) / (z^2 − 1.904837 z + 0.904837)`; con poli e zeri corrispondenti `0.00951626 / (z^2 − 1.904837 z + 0.904837)` (lo zero in `z = −0,967` è assente).

### 3. Un ritardo

`1 / (s + 1)` con ritardo 0,25 s e `Ts = 0,1`: il ritardo diventa 3 campioni (2,5 si arrotonda a 3) e il sistema è `0.0951626 / (z^4 − 0.904837 z^3)`.

## Errori

| Messaggio | Quando |
|---|---|
| Il sistema è già discreto | L'ingresso ha già `Ts` maggiore di 0. |
| Il tempo di campionamento deve essere positivo | **Ts** è 0 o negativo. |
| Il sistema non è proprio (il numeratore ha grado più alto del denominatore): non si può simulare nel tempo | Con **ZOH**, il numeratore ha grado più alto del denominatore (per esempio un PID senza filtro). Prova con **Tustin**. |
| Il sistema deve essere un sistema (da un blocco Funzione di trasferimento, Zeri e poli o Spazio degli stati) | L'ingresso non è un sistema né un numero. |

## Vedi anche

- [Funzione di trasferimento](ctl.tf), per scrivere un sistema discreto direttamente (**Ts** maggiore di 0)
- [Regolatore PID](ctl.pid), che si discretizza da solo con Tustin
- [Risposta al gradino](ctl.step) per confrontare il continuo e il discreto
- [Risposta in frequenza (Bode)](ctl.response), fino a `π/Ts` per i sistemi discreti
- [Controlli automatici](logicstudio-control), tutti i blocchi del pacchetto
- [Come funziona un blocco](ide/blocks)
