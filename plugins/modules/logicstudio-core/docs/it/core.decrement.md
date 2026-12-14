# Decrementa (−−)

`core.decrement` · Matematica · [Blocchi di base](logicstudio-core) · versione 1

Tiene un numero che scende di un passo a ogni impulso su **meno**, torna al valore di partenza con **azzera** e può essere portato a un numero qualsiasi con **imposta**.

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **meno** (`down`) | impulso | Toglie il **Passo** dal conteggio. |
| **azzera** (`reset`) | impulso | Riporta il conteggio a **Parte da**. |
| **imposta** (`set`) | numero | Porta il conteggio al numero che arriva. Nascosta di serie: si mostra con l'occhio in Proprietà. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **conteggio** (`count`) | numero | Il conteggio, dopo ogni impulso, azzeramento o impostazione. |
| **Exception** (`error`) | oggetto | Quando su **imposta** arriva qualcosa che non è un numero («Serve un numero»). |

## Impostazioni

| Impostazione | Valori | Predefinito | Cosa fa |
|---|---|---|---|
| **Passo** (`step`) | un numero (anche con decimali o negativo) | 1 | Di quanto scende il conteggio a ogni impulso su **meno**. |
| **Parte da** (`from`) | un numero | 0 | Il conteggio all'avvio e dopo **azzera**. |

## Come funziona

All'avvio del programma il conteggio vale **Parte da**, ma il blocco **non lo manda**: il primo valore esce al primo impulso.

A ogni impulso il blocco cambia il conteggio e lo manda su **conteggio**:

| Arriva su | Nuovo conteggio |
|---|---|
| **meno** | conteggio − Passo |
| **azzera** | Parte da (e lo manda) |
| **imposta** | il numero arrivato (e lo manda) |

Cose da sapere:

- Su **meno** e **azzera** conta solo **che** arrivi qualcosa, non **cosa**: anche `false` o `0` fanno scendere il conteggio.
- Con **imposta** conta il valore: se non è un numero (per esempio un testo come `abc`) il blocco manda un errore su **Exception** e il conteggio resta com'era.
- Non c'è un limite: il conteggio può scendere sotto zero quanto vuoi. Per fermarlo a un minimo, metti dopo un blocco [Clamp (limita)](core.clamp) (che però limita solo quello che esce, non il conteggio interno).
- Con un **Passo** con i decimali si accumulano piccoli scarti. Arrotonda con [Arrotonda (Math.round)](core.round) prima di mostrarlo.
- Con un **Passo** negativo, **meno** fa salire il conteggio.
- Se lasci vuoto il **Passo**, vale 0 (il conteggio non cambia). Se lasci vuoto **Parte da**, il conteggio parte da 0: il primo **meno** dà il Passo con il segno meno.
- Ogni blocco ha il suo conteggio: [Incrementa (++)](core.increment) e [Decrementa (−−)](core.decrement) non lo condividono. Per portare un conteggio a un valore deciso da un altro blocco (un campo numerico, una [Costante · Variabile](core.value)…), mostra **imposta** e collegala.
- Il conteggio riparte da **Parte da** a ogni avvio del programma: non viene salvato.
- Non togliere «lo avvia» dagli ingressi: un ingresso senza «lo avvia» non fa più niente.

## Esempi

### 1. Un conto alla rovescia

Passo 1, Parte da 10. Collega [Intervallo (setInterval)](core.every) (1 secondo) a **meno**: il blocco manda 9, 8, 7… un numero al secondo, e continua sotto lo zero (−1, −2…). Per fermarlo a 0, usa un blocco [Confronto (== ≠ < >)](core.compare) `a ≤ b` con **b** = 0 e manda il risultato, rovesciato con [NOT](core.not), all'ingresso **acceso** di Ogni….

### 2. Posti liberi

Parte da 20, un pulsante «Entra» collegato a **meno** e un altro «Azzera» collegato a **azzera**: ogni clic su «Entra» manda 19, 18, 17… su **conteggio**; «Azzera» rimanda 20.

### 3. Un indice che arretra di 5

Passo 5, Parte da 100: **meno**, **meno** → 95, 90.

## Errori

| Errore | Quando |
|---|---|
| `Serve un numero` | Su **imposta** arriva un valore che non è un numero. Esce su **Exception**; il conteggio non cambia. |

## Vedi anche

- [Incrementa (++)](core.increment) per un conteggio che sale
- [Al cambio (fronte ↑↓)](core.edge) per contare i cambiamenti di un sì/no
- [Memoria (set · get)](core.store) per tenere un valore qualsiasi
- [Sottrazione (−)](core.subtract) per togliere numeri che arrivano
- [Contatore (++ −−)](core.counter), il vecchio blocco unico (obsoleto)
- [Come funziona un blocco](ide/blocks)
