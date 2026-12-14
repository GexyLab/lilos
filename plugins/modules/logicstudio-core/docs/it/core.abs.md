# Valore assoluto (Math.abs)

`core.abs` · Matematica · [Blocchi di base](logicstudio-core) · versione 1

Toglie il segno a un numero.

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **valore** (`value`) | numero | Il numero su cui lavorare. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **risultato** (`result`) | numero | Il numero senza segno. |
| **Exception** (`error`) | oggetto | In pratica questo blocco non manda mai niente qui. |

## Come funziona

A ogni valore che arriva, il blocco lo converte in numero, fa l'operazione e manda il risultato su **risultato**.

La conversione segue le regole del blocco [Somma (+)](core.add): `"2,5"` vale 2,5; `true` vale 1 e `false` 0; un testo vuoto e `null` valgono 0. Un valore che non si può convertire (`"ciao"`, un oggetto) **non** dà errore: il risultato è `NaN` («non è un numero»).

- Un numero positivo resta com'è: 3 → 3; −3 → 3.

## Esempi

### 1. Una distanza senza segno

La differenza tra due quote, 120 − 150 = −30 → 30.

### 2. Un confronto che ignora il segno

```
[Sottrazione (−)] risultato ──▶ valore [Valore assoluto (Math.abs)] risultato ──▶ a [Confronto (== ≠ < >): a < b]
```

## Errori

Questo blocco non ha errori suoi.

## Vedi anche

- [Cambia segno (−x)](core.negate) per rovesciare il segno
- [Sottrazione (−)](core.subtract)
- [Clamp (limita)](core.clamp) per tenere un numero tra un minimo e un massimo
- [Funzioni Math](core.math), il vecchio blocco unico (obsoleto)
- [Come funziona un blocco](ide/blocks)
