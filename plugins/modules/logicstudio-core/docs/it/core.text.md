# Funzioni stringa

`core.text` · Testo · [Blocchi di base](logicstudio-core) · versione 1

**Blocco obsoleto** dalla versione 1.9.0 di Blocchi di base. Negli schemi già salvati funziona ancora come prima, ma non compare più nell'elenco dei blocchi. È stato sostituito da un blocco per ogni operazione, uno per ogni valore dell'impostazione **Operazione**:

| Valore di **Operazione** | Blocco che lo sostituisce |
|---|---|
| MAIUSCOLO | [Maiuscolo (toUpperCase)](core.upper) |
| minuscolo | [Minuscolo (toLowerCase)](core.lower) |
| togli gli spazi ai lati | [Togli spazi ai lati (trim)](core.trim) |
| lunghezza | [Lunghezza testo (length)](core.textLength) |
| contiene | [Contiene (includes)](core.contains) |
| sostituisci | [Sostituisci (replaceAll)](core.replace) |

Per le regole, gli esempi e gli errori vedi le pagine dei nuovi blocchi.

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **testo** (`text`) | testo | Il testo su cui lavorare. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **risultato** (`result`) | qualsiasi | Un testo, un numero (per **lunghezza**) o un sì/no (per **contiene**). |
| **Exception** (`error`) | oggetto | In pratica questo blocco non manda mai niente qui. |

## Impostazioni

| Impostazione | Valori | Predefinito | Cosa fa |
|---|---|---|---|
| **Operazione** (`op`) | MAIUSCOLO, minuscolo, togli gli spazi ai lati, lunghezza, contiene, sostituisci | MAIUSCOLO | L'operazione da fare. |
| **Cerca** (`find`) | un testo | vuoto | Il testo da cercare. Si vede solo con **contiene** e **sostituisci**. |
| **Sostituisci con** (`with`) | un testo | vuoto | Il testo da mettere al suo posto. Si vede solo con **sostituisci**. |

## Vedi anche

- [Come funziona un blocco](ide/blocks)
