# Grafici dei controlli

`logicstudio-controlcharts` · richiede il motore (`logicstudio-engine`) e le [Componenti UI standard](logicstudio-ui) (`logicstudio-ui`) · lilOS 1.66.0 o successivo

I grafici dei **controlli automatici** da mettere nelle finestre (`.lsui`) dei tuoi progetti: il diagramma di Bode, quello di Nyquist, la carta di Nichols, la mappa di poli e zeri, il luogo delle radici e la risposta nel tempo. Sono **Componenti UI**: stanno in una finestra, e uno schema parla con loro attraverso il loro **oggetto** (vedi [Componente UI](core.component)).

| Componente | Tipo | A cosa serve |
|---|---|---|
| [Diagramma di Bode](ctlc.bode) | `ctlc.bode` | Modulo e fase di uno o più sistemi, con la stessa scala di frequenza e i margini di stabilità. |
| [Diagramma di Nyquist](ctlc.nyquist) | `ctlc.nyquist` | La risposta in frequenza sul piano complesso, con il ramo speculare, le frecce, il punto critico −1 e i cerchi M. |
| [Carta di Nichols](ctlc.nichols) | `ctlc.nichols` | Guadagno contro fase, con la griglia M e N dell'anello chiuso. |
| [Mappa di poli e zeri](ctlc.pzmap) | `ctlc.pzmap` | Poli (×) e zeri (○) sul piano s o z, con la griglia di smorzamento e frequenza naturale. |
| [Luogo delle radici](ctlc.rlocus) | `ctlc.rlocus` | I poli ad anello chiuso al variare del guadagno k; un clic sceglie k. |
| [Risposta nel tempo](ctlc.time) | `ctlc.time` | Risposta al gradino, all'impulso o a un ingresso, con tempo di salita, picco e assestamento. |

I dati arrivano dai blocchi del pacchetto [Controlli automatici](logicstudio-control) (`logicstudio-control`): [Funzione di trasferimento](ctl.tf), [Zeri, poli e guadagno](ctl.zpk), [Spazio degli stati](ctl.ss), [Regolatore PID](ctl.pid), [Serie](ctl.series), [Parallelo](ctl.parallel), [Retroazione](ctl.feedback), [Ritardo](ctl.delay), [Discretizza](ctl.c2d), [Risposta in frequenza](ctl.response), [Margini di stabilità](ctl.margins), [Poli e zeri](ctl.poles), [Luogo delle radici](ctl.rlocus), [Risposta al gradino](ctl.step), [all'impulso](ctl.impulse), [alle condizioni iniziali](ctl.initial), [a un ingresso](ctl.simulate) e [Caratteristiche della risposta al gradino](ctl.stepinfo). Il diagramma di Bode, di Nyquist e la carta di Nichols accettano anche l'uscita **risposta** di [Risposta in frequenza (freqz, Bode)](sig.response) del pacchetto [Segnali](logicstudio-signals).

Quale blocco va a quale grafico:

| Grafico | Blocco | Uscita |
|---|---|---|
| Bode, Nyquist, Nichols | [Risposta in frequenza (Bode)](ctl.response) (o `sig.response`) | **risposta** (`response`) |
| Mappa di poli e zeri | [Poli e zeri](ctl.poles) | **poli e zeri (mappa)** (`roots`) |
| Luogo delle radici | [Luogo delle radici](ctl.rlocus) | **luogo** (`locus`) |
| Risposta nel tempo | [Risposta al gradino](ctl.step), [all'impulso](ctl.impulse), [alle condizioni iniziali](ctl.initial), [a un ingresso](ctl.simulate) | **risposta** (`response`) |

Il disegno lo fa la libreria dei grafici di lilOS (lilOS 1.66.0 o successivo, SDK 0.50.0): segue il tema chiaro o scuro e la lingua di chi guarda, ha il riquadro al passaggio del mouse, la vista tabella, i pulsanti PNG e CSV, lo zoom con il mouse e si usa anche da tastiera. Su un lilOS più vecchio il grafico dice «Serve lilOS 1.66.0 o successivo».

**Collegare e misurare** (da Grafici dei controlli 1.1.0, lilOS 1.68.0): Bode e Risposta nel tempo hanno **Collega la x con** (grafici con lo stesso nome nella finestra condividono zoom e cursore, anche con Linee e gli altri grafici nel tempo), **Cursori A e B** (clic sul grafico: Δx, 1/Δx e Δ di ogni sistema) e le porte nascoste **vista x**, **cursore** e **differenza**.

## Come si installa

Il pacchetto **non** arriva con Logic Studio IDE: un amministratore lo installa dall'**AppStore → Kernel** («Grafici dei controlli»). L'AppStore installa con lui anche il motore e le Componenti UI standard. Per avere i dati da disegnare serve anche il pacchetto [Controlli automatici](logicstudio-control) («Controlli automatici», sempre nell'AppStore → Kernel). Dopo l'installazione i sei grafici compaiono nella scheda **Componenti** dell'editor delle finestre, nel gruppo **Grafici**.

## Come si usa

1. Apri una finestra del progetto in **Progetta**, scegli un grafico nella scheda **Componenti** e mettilo in un contenitore (per esempio una [Colonna](ui.column)).
2. Nelle **Proprietà** scegli le opzioni del grafico (unità, griglia, margini…).
3. Per mostrare **più sistemi** sullo stesso grafico (Bode, Nyquist, Nichols, mappa di poli e zeri, risposta nel tempo) premi, nella sezione **Porte**, **Aggiungi ingresso** una volta per sistema (fino a 8): il nome della porta è il nome del sistema nella legenda. Il luogo delle radici disegna un solo luogo e non ha porte da aggiungere.
4. Sezione **Oggetti negli schemi** → **Crea il suo oggetto**, e collega alle porte i dati da mostrare.

Un esempio completo, dal modello al diagramma:

```
[Funzione di trasferimento: 10 / (s^3 + 3 s^2 + 2 s)] sistema ──▶ sistema [Risposta in frequenza (Bode)]
[Risposta in frequenza (Bode)] risposta ──▶ dati [Diagramma di Bode]
```

Nell'editor della finestra il grafico mostra **dati inventati** (sistemi di esempio; per il luogo delle radici quello di k / (s (s + 2) (s + 4)); per il tempo due risposte del secondo ordine); in **Anteprima**, in una **Prova** e nella finestra vera parte vuoto e mostra solo quello che gli arriva.

## Vedi anche

- [Controlli automatici](logicstudio-control): i blocchi che calcolano i dati
- [Segnali](logicstudio-signals): `sig.response` per i filtri digitali
- [Grafici](logicstudio-charts) e [Grafici cartesiani](logicstudio-cartesian)
- [Componenti UI standard](logicstudio-ui)
