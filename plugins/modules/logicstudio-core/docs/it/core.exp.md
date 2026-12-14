# Esponenziale (Math.exp)

`core.exp` · Matematica · [Blocchi di base](logicstudio-core) · versione 1

Calcola *e* elevato al numero.

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **valore** (`value`) | numero | Il numero su cui lavorare. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **risultato** (`result`) | numero | *e* elevato al numero. |
| **Exception** (`error`) | oggetto | In pratica questo blocco non manda mai niente qui. |

## Come funziona

A ogni valore che arriva, il blocco lo converte in numero, fa l'operazione e manda il risultato su **risultato**.

La conversione segue le regole del blocco [Somma (+)](core.add): `"2,5"` vale 2,5; `true` vale 1 e `false` 0; un testo vuoto e `null` valgono 0. Un valore che non si può convertire (`"ciao"`, un oggetto) **non** dà errore: il risultato è `NaN` («non è un numero»).

- 0 → 1; 1 → 2,718281828459045.

## Esempi

### 1. Una crescita

*e* elevato a 1 è 2,718281828459045; elevato a 0 è 1.

## Errori

Questo blocco non ha errori suoi.

## Vedi anche

- [Logaritmo naturale (Math.log)](core.ln), il contrario
- [Esponenziali (Math.exp)](fn.exp) per altre basi (pacchetto [Funzioni e derivate](logicstudio-functions))
- [Funzioni Math](core.math), il vecchio blocco unico (obsoleto)
- [Come funziona un blocco](ide/blocks)
