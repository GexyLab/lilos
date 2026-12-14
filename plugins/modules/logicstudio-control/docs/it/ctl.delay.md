# Ritardo

`ctl.delay` · Controlli automatici · [Controlli automatici](logicstudio-control) · versione 1

Aggiunge a un sistema un **ritardo puro** (tempo morto) `e^(−sτ)`. Il ritardo può restare **esatto** (lo capiscono le risposte in frequenza e nel tempo) oppure essere sostituito da un'**approssimazione di Padé**, una funzione razionale che permette di usarlo ovunque.

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **sistema** (`system`) | oggetto | Il sistema a cui aggiungere il ritardo. Un numero vale come guadagno statico. |
| **ritardo (s)** (`time`) | numero | Il ritardo al posto di quello delle Proprietà. Nascosta di serie. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **sistema** (`system`) | oggetto | Il sistema con il ritardo. |
| **come testo** (`text`) | testo | Il sistema in chiaro, per esempio `1 / (s + 1) · e^(−0.5 s)`. Nascosta di serie. |
| **Exception** (`error`) | oggetto | Sistema non valido o ritardo negativo. |

## Impostazioni

| Impostazione | Valori | Predefinito | Cosa fa |
|---|---|---|---|
| **Ritardo (s)** (`time`) | 0 o più | 0,1 | Il ritardo da aggiungere, in secondi. |
| **Tipo** (`mode`) | Esatto (e^−sτ), Approssimazione di Padé | Esatto | Se tenere il ritardo come tale o sostituirlo con una funzione razionale. |
| **Ordine di Padé** (`pade`) | da 1 a 10 | 3 | L'ordine dell'approssimazione. Si vede solo con il tipo **Approssimazione di Padé**. |

## Come funziona

- Il blocco calcola quando arriva un sistema. Il ritardo si **somma** a quello che il sistema ha già.
- **Esatto**: il sistema ha `delay` uguale al ritardo. [Risposta in frequenza](ctl.response) e le risposte nel tempo lo trattano senza approssimazioni. [Serie](ctl.series) somma i ritardi; [Parallelo](ctl.parallel) e [Retroazione](ctl.feedback) lo approssimano con Padé.
- **Approssimazione di Padé**: il ritardo scompare e al suo posto c'è una funzione razionale con tanti poli e zeri quanto l'ordine, con modulo 1 e fase quasi uguale a quella del ritardo alle basse frequenze. Il risultato non ha ritardo e si può usare ovunque, anche nel [Luogo delle radici](ctl.rlocus).
- In un sistema **discreto** il ritardo è sempre a **campioni interi**: `round(ritardo / Ts)` campioni, scritti come `z^−n` nel denominatore. Un ritardo più corto di mezzo campione non lascia nessun ritardo. Il tipo non conta.
- Il risultato non conserva le matrici dello spazio degli stati.

## Un po' di teoria

Un tempo morto `τ` (un trasporto di fluido su un tubo, un nastro, una rete) ha funzione di trasferimento `e^(−sτ)`: modulo 1 a ogni frequenza e fase `−ωτ`, che scende linearmente e può fare perdere il **margine di fase**. Non è razionale, quindi non ha un numero finito di poli e zeri. L'**approssimante di Padé** di ordine `N` ha la forma `(Σ (−1)ᵏ cₖ (τs)ᵏ) / (Σ cₖ (τs)ᵏ)`, con `cₖ = (2N−k)! N! / ((2N)! k! (N−k)!)`: ha modulo esattamente 1 sull'asse immaginario e fase molto vicina a `−ωτ` per `ωτ` piccolo. Gli zeri nel semipiano destro, che rendono il sistema a **fase non minima**, sono il prezzo dell'approssimazione.

## Esempi

### 1. Un ritardo esatto

`1 / (s + 1)` con ritardo 0,5: il sistema mostrato come testo è `1 / (s + 1) · e^(−0.5 s)`.

```
[Funzione di trasferimento] sistema ──▶ sistema [Ritardo] sistema ──▶ sistema [Risposta in frequenza (Bode)]
```

### 2. Padé di ordine 2

Lo stesso con **Tipo: Approssimazione di Padé** e ordine 2: `(s^2 − 12 s + 48) / (s^3 + 13 s^2 + 60 s + 48)`, cioè `1/(s+1)` per `(s² − 12s + 48)/(s² + 12s + 48)`. Con ordine 1: `(−s + 4) / (s^2 + 5 s + 4)`.

### 3. In un sistema discreto

Un sistema discreto con Ts 0,1 e un ritardo di 0,25 s (3 campioni, perché 2,5 si arrotonda a 3): `0.0952 / (z^4 − 0.9048 z^3)` se il sistema era `0,0952 / (z − 0,9048)`.

## Errori

| Messaggio | Quando |
|---|---|
| Il ritardo deve essere positivo o zero | Il ritardo (porta o Proprietà) è negativo o non è un numero. |
| Il sistema deve essere un sistema (da un blocco Funzione di trasferimento, Zeri e poli o Spazio degli stati) | L'ingresso **sistema** non è un sistema né un numero. |

## Vedi anche

- [Funzione di trasferimento](ctl.tf), che ha anche un campo **Ritardo**
- [Retroazione](ctl.feedback) e [Parallelo](ctl.parallel), che approssimano i ritardi con Padé
- [Risposta in frequenza (Bode)](ctl.response) per vedere la fase che scende
- [Controlli automatici](logicstudio-control), tutti i blocchi del pacchetto
- [Come funziona un blocco](ide/blocks)
