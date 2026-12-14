# Radice quadrata (Math.sqrt)

`core.sqrt` · Matematica · [Blocchi di base](logicstudio-core) · versione 1

Calcola la radice quadrata di un numero.

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **valore** (`value`) | numero | Il numero su cui lavorare. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **risultato** (`result`) | numero | La radice quadrata. |
| **Exception** (`error`) | oggetto | In pratica questo blocco non manda mai niente qui. |

## Come funziona

A ogni valore che arriva, il blocco lo converte in numero, fa l'operazione e manda il risultato su **risultato**.

La conversione segue le regole del blocco [Somma (+)](core.add): `"2,5"` vale 2,5; `true` vale 1 e `false` 0; un testo vuoto e `null` valgono 0. Un valore che non si può convertire (`"ciao"`, un oggetto) **non** dà errore: il risultato è `NaN` («non è un numero»).

- 16 → 4; 2 → 1,4142135623730951.
- La radice di un numero negativo non esiste: −1 → `NaN` («non è un numero»), senza errore.

## Esempi

### 1. Il lato di un quadrato

Un quadrato di area 49 ha il lato 7: 49 → 7.

### 2. Un numero negativo

−1 → NaN.

## Errori

Questo blocco non ha errori suoi.

## Vedi anche

- [Potenze e radici (Math.pow, Math.sqrt)](fn.power) per altre potenze e radici (pacchetto [Funzioni e derivate](logicstudio-functions))
- [Moltiplicazione (×)](core.multiply)
- [Funzioni Math](core.math), il vecchio blocco unico (obsoleto)
- [Come funziona un blocco](ide/blocks)
