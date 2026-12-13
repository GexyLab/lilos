# Lunghezza testo (length)

`core.textLength` · Testo · [Blocchi di base](logicstudio-core) · versione 1

Conta quanto è lungo un testo.

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **testo** (`text`) | testo | Il testo da misurare. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **risultato** (`result`) | numero | La lunghezza del testo. |
| **Exception** (`error`) | oggetto | In pratica questo blocco non manda mai niente qui. |

## Come funziona

A ogni valore che arriva, il blocco manda su **risultato** la lunghezza del testo: `ciao` → 4; testo vuoto → 0.

Il valore che arriva viene prima scritto come testo: un numero con il punto (2,5 → `2.5`), sì/no come `true`/`false`, `null` come testo vuoto, oggetti e liste come JSON (la lista `[1,2,3]` diventa il testo `[1,2,3]`). Quindi il numero 2,5 (testo `2.5`) è lungo 3, e la lista `[1,2,3]` (testo `[1,2,3]`) è lunga **7**, non 3: per il numero di elementi di una lista usa [Length](coll.length).

- Conta le unità del testo come le conta il computer: le lettere normali, accentate comprese, valgono 1, ma molte emoji valgono **2** (`😀` → 2).
- Gli spazi contano: per non contare quelli ai lati metti prima [Togli spazi ai lati (trim)](core.trim).

## Esempi

### 1. Lunghezza minima di una password

```
[Campo di testo: password] testo ──▶ testo [Lunghezza testo (length)] risultato ──▶ a [Confronto (== ≠ < >): a ≥ b, b = 8]
```

`segreto` (7) → **no**; `segreto1` (8) → **sì**.

### 2. Contare i caratteri

`""` → 0; `ciao mondo` → 10.

## Errori

Questo blocco non ha errori suoi.

## Vedi anche

- [Togli spazi ai lati (trim)](core.trim) per non contare gli spazi ai lati
- [Length](coll.length) per il numero di elementi di una lista
- [Template (formatta)](core.format) e [Concat testo](core.concat) per costruire testi
- [Funzioni stringa](core.text), il vecchio blocco unico (obsoleto)
- [Come funziona un blocco](ide/blocks)
