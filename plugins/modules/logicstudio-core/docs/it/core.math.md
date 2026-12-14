# Funzioni Math

`core.math` · Matematica · [Blocchi di base](logicstudio-core) · versione 1

**Blocco obsoleto** dalla versione 1.10.0 di Blocchi di base. Negli schemi già salvati funziona ancora come prima, ma non compare più nell'elenco dei blocchi. È stato sostituito da un blocco per ogni operazione, uno per ogni valore dell'impostazione **Operazione**:

| Valore di **Operazione** | Blocco che lo sostituisce |
|---|---|
| arrotonda | [Arrotonda (Math.round)](core.round) |
| arrotonda per difetto | [Arrotonda per difetto (Math.floor)](core.floor) |
| arrotonda per eccesso | [Arrotonda per eccesso (Math.ceil)](core.ceil) |
| valore assoluto | [Valore assoluto (Math.abs)](core.abs) |
| radice quadrata | [Radice quadrata (Math.sqrt)](core.sqrt) |
| cambia segno | [Cambia segno (−x)](core.negate) |
| seno | [Seno (Math.sin)](core.sin) |
| coseno | [Coseno (Math.cos)](core.cos) |
| logaritmo naturale | [Logaritmo naturale (Math.log)](core.ln) |
| esponenziale | [Esponenziale (Math.exp)](core.exp) |

Per le regole di conversione, gli esempi e i casi particolari (come il `NaN`) vedi le pagine dei nuovi blocchi.

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **valore** (`value`) | numero | Il numero su cui lavorare. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **risultato** (`result`) | numero | Il risultato dell'operazione. |
| **Exception** (`error`) | oggetto | In pratica questo blocco non manda mai niente qui. |

## Impostazioni

| Impostazione | Valori | Predefinito | Cosa fa |
|---|---|---|---|
| **Operazione** (`op`) | arrotonda, arrotonda per difetto, arrotonda per eccesso, valore assoluto, radice quadrata, cambia segno, seno, coseno, logaritmo naturale, esponenziale | arrotonda | L'operazione da fare. |
| **Decimali (arrotonda)** (`decimals`) | da 0 a 10 | 0 | Quanti decimali tenere. Si vede solo con **arrotonda**. Vuoto vale 0. |

## Vedi anche

- [Come funziona un blocco](ide/blocks)
