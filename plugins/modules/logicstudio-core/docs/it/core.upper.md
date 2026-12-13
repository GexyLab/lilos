# Maiuscolo (toUpperCase)

`core.upper` · Testo · [Blocchi di base](logicstudio-core) · versione 1

Mette un testo tutto in maiuscolo.

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **testo** (`text`) | testo | Il testo da mettere in maiuscolo. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **risultato** (`result`) | testo | Il testo in maiuscolo. |
| **Exception** (`error`) | oggetto | In pratica questo blocco non manda mai niente qui. |

## Come funziona

A ogni valore che arriva, il blocco lo manda su **risultato** in maiuscolo.

Il valore che arriva viene prima scritto come testo: un numero con il punto (2,5 → `2.5`), sì/no come `true`/`false`, `null` come testo vuoto, oggetti e liste come JSON (la lista `[1,2,3]` diventa il testo `[1,2,3]`).

- Vale anche per le lettere accentate e di altri alfabeti: `Ciao è` → `CIAO È`.
- Alcune lettere cambiano lunghezza: `straße` → `STRASSE`.
- Cifre, spazi e simboli restano come sono.

## Esempi

### 1. Ripulire quello che scrive l'utente

```
[Campo di testo: codice] testo ──▶ testo [Togli spazi ai lati (trim)] risultato ──▶ testo [Maiuscolo (toUpperCase)] risultato ──▶ valore [Print (console.log)]
```

`"  ab123 "` → `"ab123"` → `"AB123"`.

### 2. Un titolo

`ciao mondo` → `CIAO MONDO`.

## Errori

Questo blocco non ha errori suoi.

## Vedi anche

- [Minuscolo (toLowerCase)](core.lower) per il contrario
- [Togli spazi ai lati (trim)](core.trim) per ripulire i bordi
- [Template (formatta)](core.format) e [Concat testo](core.concat) per costruire testi
- [Funzioni stringa](core.text), il vecchio blocco unico (obsoleto)
- [Come funziona un blocco](ide/blocks)
