# Contatore (++ −−)

`core.counter` · Matematica · [Blocchi di base](logicstudio-core) · versione 1

**Blocco obsoleto** dalla versione 1.9.0 di Blocchi di base. Negli schemi già salvati funziona ancora come prima, ma non compare più nell'elenco dei blocchi. È stato sostituito da due blocchi, uno per ogni direzione:

| Prima | Blocco che lo sostituisce |
|---|---|
| ingresso **più** | [Incrementa (++)](core.increment) |
| ingresso **meno** | [Decrementa (−−)](core.decrement) |

Ogni nuovo blocco ha anche **azzera** e una porta **imposta** (nascosta di serie) per portare il conteggio a un numero deciso. Per le regole, gli esempi e gli errori vedi le pagine dei nuovi blocchi. Per un conteggio che sale e scende, i due blocchi non condividono il conteggio: ognuno ha il suo.

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **più** (`up`) | impulso | Aggiunge il **Passo** al conteggio. |
| **meno** (`down`) | impulso | Toglie il **Passo** dal conteggio. |
| **azzera** (`reset`) | impulso | Riporta il conteggio a **Parte da**. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **conteggio** (`count`) | numero | Il conteggio, dopo ogni impulso. |
| **Exception** (`error`) | oggetto | In pratica questo blocco non manda mai niente qui. |

## Impostazioni

| Impostazione | Valori | Predefinito | Cosa fa |
|---|---|---|---|
| **Passo** (`step`) | un numero | 1 | Di quanto sale o scende il conteggio a ogni impulso. |
| **Parte da** (`from`) | un numero | 0 | Il conteggio all'avvio e dopo **azzera**. |

## Vedi anche

- [Come funziona un blocco](ide/blocks)
