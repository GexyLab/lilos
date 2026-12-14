# Incrementa (++)

`core.increment` · Matematica · [Blocchi di base](logicstudio-core) · versione 1

Tiene un numero che sale di un passo a ogni impulso su **più**, torna al valore di partenza con **azzera** e può essere portato a un numero qualsiasi con **imposta**.

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **più** (`up`) | impulso | Aggiunge il **Passo** al conteggio. |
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
| **Passo** (`step`) | un numero (anche con decimali o negativo) | 1 | Di quanto sale il conteggio a ogni impulso su **più**. |
| **Parte da** (`from`) | un numero | 0 | Il conteggio all'avvio e dopo **azzera**. |

## Come funziona

All'avvio del programma il conteggio vale **Parte da**, ma il blocco **non lo manda**: il primo valore esce al primo impulso.

A ogni impulso il blocco cambia il conteggio e lo manda su **conteggio**:

| Arriva su | Nuovo conteggio |
|---|---|
| **più** | conteggio + Passo |
| **azzera** | Parte da (e lo manda) |
| **imposta** | il numero arrivato (e lo manda) |

Cose da sapere:

- Su **più** e **azzera** conta solo **che** arrivi qualcosa, non **cosa**: anche `false` o `0` fanno salire il conteggio.
- Con **imposta** conta il valore: se non è un numero (per esempio un testo come `abc`) il blocco manda un errore su **Exception** e il conteggio resta com'era.
- Non c'è un limite: il conteggio può salire quanto vuoi. Per tenerlo tra due valori, metti dopo un blocco [Clamp (limita)](core.clamp) (che però limita solo quello che esce, non il conteggio interno).
- Con un **Passo** con i decimali si accumulano piccoli scarti: partendo da 10 con passo 0,1, dopo quattro **più** il conteggio è 10,399999999999999. Arrotonda con [Arrotonda (Math.round)](core.round) prima di mostrarlo.
- Con un **Passo** negativo, **più** fa scendere il conteggio.
- Se lasci vuoto il **Passo**, vale 0 (il conteggio non cambia). Se lasci vuoto **Parte da**, il conteggio parte da 0: il primo **più** dà il Passo.
- Ogni blocco ha il suo conteggio: [Incrementa (++)](core.increment) e [Decrementa (−−)](core.decrement) non lo condividono. Per portare un conteggio a un valore deciso da un altro blocco (un campo numerico, una [Costante · Variabile](core.value)…), mostra **imposta** e collegala.
- Il conteggio riparte da **Parte da** a ogni avvio del programma: non viene salvato.
- Non togliere «lo avvia» dagli ingressi: un ingresso senza «lo avvia» non fa più niente.

## Esempi

### 1. Contare i clic

```
[Pulsante: +1]     premuto ──▶ più    [Incrementa (++)] conteggio ──▶ valore [Valore: clic]
[Pulsante: Azzera] premuto ──▶ azzera
```

Tre clic su **+1**: la componente [Valore](ui.value) mostra 1, 2, 3. **Azzera**: 0. Fino al primo clic, la componente mostra il suo testo «vuoto» (di serie `—`).

### 2. Un indice che avanza di 5

Passo 5, Parte da 100: **più**, **più** → 105, 110.

### 3. Ripartire da un numero scelto

Mostra **imposta** e collega a essa un campo numerico: se l'utente scrive 40, il conteggio diventa 40 e il blocco manda 40; il prossimo impulso su **più** manda 41 (con Passo 1).

## Errori

| Errore | Quando |
|---|---|
| `Serve un numero` | Su **imposta** arriva un valore che non è un numero. Esce su **Exception**; il conteggio non cambia. |

## Vedi anche

- [Decrementa (−−)](core.decrement) per un conteggio che scende
- [Al cambio (fronte ↑↓)](core.edge) per contare i cambiamenti di un sì/no
- [Memoria (set · get)](core.store) per tenere un valore qualsiasi
- [Somma (+)](core.add) per sommare numeri che arrivano
- [Range](coll.range) per una lista di numeri in fila
- [Contatore (++ −−)](core.counter), il vecchio blocco unico (obsoleto)
- [Come funziona un blocco](ide/blocks)
