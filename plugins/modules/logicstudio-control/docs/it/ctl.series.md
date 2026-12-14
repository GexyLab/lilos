# Serie

`ctl.series` · Controlli automatici · [Controlli automatici](logicstudio-control) · versione 1

Mette **due sistemi uno dopo l'altro**: l'uscita del primo è l'ingresso del secondo. La funzione di trasferimento totale è il **prodotto** delle due, come il comando `series` di MATLAB. Serve per mettere il regolatore davanti all'impianto e ottenere la funzione dell'anello aperto.

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **primo** (`a`) | oggetto | Il sistema che sta per primo. Un numero vale come guadagno statico. |
| **secondo** (`b`) | oggetto | Il sistema che sta per secondo. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **sistema** (`system`) | oggetto | Il sistema `G₁·G₂`. |
| **come testo** (`text`) | testo | Il sistema in chiaro. Nascosta di serie. |
| **Exception** (`error`) | oggetto | Un ingresso non è un sistema, o i tempi di campionamento sono diversi. |

## Impostazioni

Nessuna.

## Come funziona

- Il blocco calcola solo quando **tutti e due** gli ingressi hanno un valore; finché ne manca uno non manda niente.
- I numeratori e i denominatori si moltiplicano: `num = num₁·num₂`, `den = den₁·den₂`. Non si semplificano poli e zeri uguali.
- I **ritardi** si sommano.
- Tutti e due i sistemi devono avere lo stesso **Ts** (tutti e due continui, o tutti e due discreti con lo stesso passo).
- Il risultato non conserva le matrici dello spazio degli stati.

## Un po' di teoria

Due blocchi in cascata hanno funzione di trasferimento `G(s) = G₁(s)·G₂(s)`: le risposte in frequenza si moltiplicano (i moduli in dB e le fasi si **sommano**). Per questo il diagramma di Bode del regolatore e quello dell'impianto si sommano punto per punto. Il prodotto vale se il secondo blocco non carica il primo; in una funzione di trasferimento questo è sempre vero.

## Esempi

### 1. Regolatore e impianto

Impianto `30 / ((s+1)(s+2)(s+3))` e regolatore `1 / (s+5)`: la serie è `30 / (s^4 + 11 s^3 + 41 s^2 + 61 s + 30)`.

```
[Funzione di trasferimento: impianto] sistema ──▶ a [Serie] sistema ──▶ sistema [Retroazione]
[Funzione di trasferimento: regolatore] sistema ──▶ b [Serie]
```

### 2. Un guadagno

Un sistema `1 / (s + 1)` con un **numero** 2 sul secondo ingresso: `2 / (s + 1)`.

## Errori

| Messaggio | Quando |
|---|---|
| Il primo sistema deve essere un sistema (da un blocco Funzione di trasferimento, Zeri e poli o Spazio degli stati) | L'ingresso **primo** non è un sistema né un numero (o è un testo non JSON). |
| Il secondo sistema deve essere un sistema (da un blocco Funzione di trasferimento, Zeri e poli o Spazio degli stati) | Lo stesso per l'ingresso **secondo**. |
| I due sistemi hanno tempi di campionamento diversi (uno continuo e uno discreto, o due Ts diversi) | I due **Ts** non coincidono. |

## Vedi anche

- [Parallelo](ctl.parallel) e [Retroazione](ctl.feedback), le altre connessioni
- [Regolatore PID](ctl.pid) e [Funzione di trasferimento](ctl.tf), per i due sistemi
- [Risposta in frequenza (Bode)](ctl.response) per studiare l'anello aperto
- [Controlli automatici](logicstudio-control), tutti i blocchi del pacchetto
- [Come funziona un blocco](ide/blocks)
