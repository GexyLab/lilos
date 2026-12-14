# Controlli automatici

`logicstudio-control` · richiede il motore di Logic Studio ([logicstudio-engine](logicstudio-engine))

I blocchi per i **controlli automatici**: descrivere un sistema lineare (funzione di trasferimento, zeri e poli, spazio degli stati, regolatore PID), collegarlo ad altri (serie, parallelo, retroazione, ritardo), discretizzarlo, studiarlo (risposta in frequenza, margini di stabilità, poli, luogo delle radici) e simularlo nel tempo (gradino, impulso, condizioni iniziali, ingresso qualsiasi). I sistemi sono **SISO** (un ingresso, un'uscita), **lineari e tempo-invarianti** (LTI), continui o discreti.

## Come si installa

Il pacchetto non arriva con l'IDE. Un amministratore lo installa dall'**AppStore**, scheda **Kernel**: si chiama `logicstudio-control` («Controlli automatici»). Se manca il motore, l'AppStore lo installa insieme. Dopo l'installazione i blocchi compaiono nella scheda **Blocchi** dell'IDE, nella categoria **Controlli automatici**, divisi in quattro sottocategorie: Modelli, Connessioni, Analisi, Risposte nel tempo.

I blocchi girano nel motore e non servono azioni del kernel. Per **disegnare** i risultati serve invece il pacchetto «Grafici dei controlli» (`logicstudio-controlcharts`), che vuole **lilOS 1.66.0 o successivo** e porta sei componenti: [Diagramma di Bode](ctlc.bode), [Diagramma di Nyquist](ctlc.nyquist), [Carta di Nichols](ctlc.nichols), [Mappa di poli e zeri](ctlc.pzmap), [Luogo delle radici](ctlc.rlocus) e [Risposta nel tempo](ctlc.time).

Un progetto che usa questi blocchi su un lilOS dove il pacchetto non c'è mostra i blocchi con **Manca il pacchetto**, e un programma attivo resta in attesa finché il pacchetto torna.

## Come si usa

Il filo conduttore è sempre lo stesso: **un blocco Modello produce un sistema, gli altri blocchi lo trasformano o lo studiano.**

1. Metti un blocco della sottocategoria **Modelli** ([Funzione di trasferimento](ctl.tf), [Zeri, poli e guadagno](ctl.zpk), [Spazio degli stati](ctl.ss) o [Regolatore PID](ctl.pid)) e scrivi il sistema nelle Proprietà.
2. Se serve, combinalo: [Serie](ctl.series) (regolatore · impianto), [Parallelo](ctl.parallel), [Retroazione](ctl.feedback) per chiudere l'anello, [Ritardo](ctl.delay), [Discretizza](ctl.c2d).
3. Collega l'uscita **sistema** a un blocco di analisi o di risposta nel tempo, e il risultato a un componente di [Grafici dei controlli](ctlc.bode).

**Quando mandano il sistema.** Un blocco Modello manda il suo sistema **una volta all'avvio del programma**, se nessuno dei suoi ingressi è collegato. Poi lo rimanda a ogni impulso sulla porta **invia** (nascosta di serie), o a ogni valore che arriva su un ingresso (numeratore, denominatore, zeri, poli, guadagno, matrici, guadagni del PID). Gli altri blocchi calcolano quando arriva il sistema sul loro ingresso.

**Le porte nascoste.** Molte porte (**invia**, i coefficienti dei modelli, **come testo**…) sono nascoste di serie: si mostrano con l'occhio nelle Proprietà del blocco. Di serie i parametri si scrivono nelle Proprietà.

### Come si scrivono i dati

**Polinomi** (numeratore e denominatore). Si scrivono in due modi:

- come **espressione** in `s` (o in `z` per un sistema discreto): `s^2 + 2*s + 5`, `(s+1)*(s+3)`. La virgola decimale è accettata (`0,5*s + 1`). Un `s (s+2)` è letto come **prodotto**, non come una funzione. Va bene anche `z` al posto di `s`, e viceversa;
- come **coefficienti in potenze decrescenti**: `1 2 5`, `1; 2; 5` o `[1, 2, 5]` valgono tutti `s² + 2s + 5`. Con la virgola decimale e gli spazi: `1,5 2` sono due numeri (1,5 e 2).

Un'espressione deve essere un polinomio: `1/s` o `sin(s)` danno errore.

**Numeri complessi** (zeri e poli). Si separano con `;` o con spazi: `-1; -2+3j; -2-3j`. Sono accettati `j` o `i`, e la forma `-1±2j` che vale **due** radici, `-1+2j` e `-1-2j`. Le radici complesse devono venire **in coppie coniugate**: un sistema reale non ne ha altre.

**Matrici** (spazio degli stati). Righe separate da `;`, numeri separati da spazi: `0 1; -2 -3`. Oppure JSON: `[[0, 1], [-2, -3]]`.

### Che cos'è un oggetto «sistema»

Tra i blocchi viaggia un oggetto così:

```
{ kind: 'lti', num: [30], den: [1, 6, 11, 6], Ts: 0, delay: 0 }
```

- `num` e `den` sono i coefficienti in **potenze decrescenti** di `s` (o di `z`); il denominatore è **monico** (il primo coefficiente è 1) e non ci sono zeri iniziali.
- `Ts` è il **tempo di campionamento** in secondi: 0 vuol dire sistema **continuo**, un numero maggiore di 0 un sistema **discreto**.
- `delay` è il **ritardo puro** in secondi (solo nei sistemi continui; in un sistema discreto diventa `z^−n`, con `n` campioni interi, e `delay` resta 0).
- `ss` (solo se il sistema viene dal blocco [Spazio degli stati](ctl.ss)): le matrici `{ A, B, C, D }`, che servono alla [Risposta alle condizioni iniziali](ctl.initial).

Il sistema esce dalla porta **sistema** insieme a **come testo** (nascosta), per esempio `30 / (s^3 + 6 s^2 + 11 s + 6)`. Dove un blocco vuole un sistema, un **numero** semplice vale come un guadagno statico.

Gli altri oggetti che viaggiano nel pacchetto: la **risposta in frequenza** `{ kind: 'response', w, f, mag, db, phase, re, im, margins }`, la **mappa di poli e zeri** `{ kind: 'roots', poles, zeros, Ts }`, il **luogo delle radici** `{ kind: 'locus', branches, gains, poles, zeros, Ts }` e la **risposta nel tempo** `{ kind: 'time', t, y }`. Si collegano ai componenti dei grafici.

## I blocchi

### Modelli

| Blocco | Cosa fa |
|---|---|
| [Funzione di trasferimento](ctl.tf) | Numeratore e denominatore, in `s` o come coefficienti; Ts e ritardo |
| [Zeri, poli e guadagno](ctl.zpk) | La forma `k·(s−z)/(s−p)`, con radici complesse in coppie |
| [Spazio degli stati](ctl.ss) | Le matrici A, B, C, D di un sistema a un ingresso e un'uscita |
| [Regolatore PID](ctl.pid) | `Kp + Ki/s + Kd·s/(Tf·s+1)`, anche discreto (Tustin) |

### Connessioni

| Blocco | Cosa fa |
|---|---|
| [Serie](ctl.series) | Due sistemi uno dopo l'altro: il prodotto delle funzioni di trasferimento |
| [Parallelo](ctl.parallel) | Due sistemi sullo stesso ingresso: somma o differenza |
| [Retroazione](ctl.feedback) | Chiude l'anello: `G / (1 + G·H)` (o `1 − G·H`) |
| [Ritardo](ctl.delay) | Aggiunge un ritardo puro `e^(−sτ)`, esatto o approssimato con Padé |
| [Discretizza (c2d)](ctl.c2d) | Da continuo a discreto: ZOH, Tustin o poli e zeri corrispondenti |

### Analisi

| Blocco | Cosa fa |
|---|---|
| [Risposta in frequenza (Bode)](ctl.response) | Modulo, fase, parte reale e immaginaria, margini |
| [Margini di stabilità](ctl.margins) | Margine di guadagno e di fase, attraversamenti, stabilità dell'anello chiuso |
| [Poli e zeri](ctl.poles) | Poli, zeri, smorzamento, guadagno statico, stabilità |
| [Luogo delle radici](ctl.rlocus) | Come si muovono i poli dell'anello chiuso al crescere di k |

### Risposte nel tempo

| Blocco | Cosa fa |
|---|---|
| [Risposta al gradino](ctl.step) | L'uscita a un ingresso a gradino unitario |
| [Risposta all'impulso](ctl.impulse) | L'uscita a un impulso unitario |
| [Risposta alle condizioni iniziali](ctl.initial) | L'evoluzione libera da uno stato iniziale (serve lo spazio degli stati) |
| [Risposta a un ingresso (lsim)](ctl.simulate) | L'uscita a un ingresso qualsiasi: lista, segnale o `{ t, u }` |
| [Caratteristiche della risposta al gradino](ctl.stepinfo) | Tempo di salita, sovraelongazione, tempo di assestamento, picco |

## Un primo esempio

Un impianto `30 / ((s+1)(s+2)(s+3))` con retroazione unitaria: il guadagno statico dell'anello chiuso è 0,8333.

```
[Funzione di trasferimento] sistema ──▶ sistema [Retroazione] sistema ──▶ sistema [Risposta al gradino] risposta ──▶ dati [Risposta nel tempo]
```

Nelle Proprietà della [Funzione di trasferimento](ctl.tf): numeratore `30`, denominatore `(s+1)*(s+2)*(s+3)`. Il blocco [Retroazione](ctl.feedback) con **ritorno non collegato** chiude l'anello con H = 1: il risultato è `30 / (s^3 + 6 s^2 + 11 s + 36)`.

## Errori

Gli errori (sistema non valido, tempi di campionamento diversi, matrici di forma sbagliata, radici senza coniugato…) escono dalla porta **Exception** del blocco, o vanno nella console principale se non è collegata. I messaggi sono nella pagina di ogni blocco, in italiano.

## Vedi anche

- [Grafici dei controlli](ctlc.bode): [Bode](ctlc.bode), [Nyquist](ctlc.nyquist), [Nichols](ctlc.nichols), [poli e zeri](ctlc.pzmap), [luogo delle radici](ctlc.rlocus), [risposta nel tempo](ctlc.time)
- [Segnali](logicstudio-signals), per i segnali e i filtri a tempo discreto
- [Grafici](logicstudio-charts), per i grafici di uso generale
- [Liste e matrici](logicstudio-collections), per preparare gli ingressi
- [Come funziona un blocco](ide/blocks)
