# Arrotonda per eccesso (Math.ceil)

`core.ceil` · Matematica · [Blocchi di base](logicstudio-core) · versione 1

Arrotonda un numero all'intero più grande o uguale.

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **valore** (`value`) | numero | Il numero su cui lavorare. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **risultato** (`result`) | numero | L'intero più grande o uguale. |
| **Exception** (`error`) | oggetto | In pratica questo blocco non manda mai niente qui. |

## Come funziona

A ogni valore che arriva, il blocco lo converte in numero, fa l'operazione e manda il risultato su **risultato**.

La conversione segue le regole del blocco [Somma (+)](core.add): `"2,5"` vale 2,5; `true` vale 1 e `false` 0; un testo vuoto e `null` valgono 0. Un valore che non si può convertire (`"ciao"`, un oggetto) **non** dà errore: il risultato è `NaN` («non è un numero»).

- Per i numeri negativi «per eccesso» vuol dire più in alto: −2,9 → −2.

## Esempi

### 1. Quante scatole servono

23 oggetti ÷ 10 per scatola = 2,3 → 3 scatole.

### 2. Esempi

2,1 → 3; −2,9 → −2.

## Errori

Questo blocco non ha errori suoi.

## Vedi anche

- [Arrotonda (Math.round)](core.round) per l'intero più vicino o per tenere dei decimali
- [Arrotonda per difetto (Math.floor)](core.floor) per l'intero più piccolo
- [Divisione (÷ %)](core.divide)
- [Funzioni Math](core.math), il vecchio blocco unico (obsoleto)
- [Come funziona un blocco](ide/blocks)
