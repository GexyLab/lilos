# Togli spazi ai lati (trim)

`core.trim` · Testo · [Blocchi di base](logicstudio-core) · versione 1

Toglie gli spazi all'inizio e alla fine di un testo.

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **testo** (`text`) | testo | Il testo da ripulire. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **risultato** (`result`) | testo | Il testo senza spazi ai lati. |
| **Exception** (`error`) | oggetto | In pratica questo blocco non manda mai niente qui. |

## Come funziona

A ogni valore che arriva, il blocco lo manda su **risultato** senza gli spazi all'inizio e alla fine.

Il valore che arriva viene prima scritto come testo: un numero con il punto (2,5 → `2.5`), sì/no come `true`/`false`, `null` come testo vuoto, oggetti e liste come JSON (la lista `[1,2,3]` diventa il testo `[1,2,3]`).

- Toglie spazi, tabulazioni, «a capo» e spazi speciali (come lo spazio non separabile), solo ai lati.
- Gli spazi in mezzo restano: `"  ciao mondo  "` → `"ciao mondo"`.
- Un testo fatto solo di spazi diventa vuoto.

## Esempi

### 1. Ripulire un campo di testo

```
[Campo di testo: nome] testo ──▶ testo [Togli spazi ai lati (trim)] risultato ──▶ testo [Lunghezza testo (length)]
```

`"  ab123 "` → `"ab123"` (5 lettere, non 8).

### 2. Una riga letta da un file

`"riga uno\n"` → `"riga uno"`.

## Errori

Questo blocco non ha errori suoi.

## Vedi anche

- [Maiuscolo (toUpperCase)](core.upper) e [Minuscolo (toLowerCase)](core.lower)
- [Lunghezza testo (length)](core.textLength) per contare le lettere
- [Template (formatta)](core.format) e [Concat testo](core.concat) per costruire testi
- [Funzioni stringa](core.text), il vecchio blocco unico (obsoleto)
- [Come funziona un blocco](ide/blocks)
