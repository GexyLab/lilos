# logicstudio-control

I blocchi dei **controlli automatici** di Logic Studio (categoria `control`, 18 blocchi), per sistemi **SISO** lineari e invarianti nel tempo, **continui** (s) e **discreti** (z):

- **Modelli**: funzione di trasferimento (`ctl.tf`), zeri, poli e guadagno (`ctl.zpk`), spazio degli stati (`ctl.ss`), regolatore PID (`ctl.pid`, con filtro della derivata e, con Ts, discretizzazione di Tustin);
- **Collegamenti**: serie (`ctl.series`), parallelo (`ctl.parallel`), retroazione (`ctl.feedback`), ritardo (`ctl.delay`), discretizzazione (`ctl.c2d`: ZOH, Tustin, poli e zeri corrispondenti);
- **Analisi**: risposta in frequenza (`ctl.response`), margini di stabilità (`ctl.margins`), poli e zeri (`ctl.poles`), luogo delle radici (`ctl.rlocus`);
- **Risposte nel tempo**: gradino (`ctl.step`), impulso (`ctl.impulse`), condizioni iniziali (`ctl.initial`), risposta a un ingresso (`ctl.simulate`), caratteristiche della risposta al gradino (`ctl.stepinfo`).

Un sistema viaggia tra i blocchi come un oggetto (`kind: 'lti'`) con numeratore, denominatore, tempo di campionamento e ritardo. I **ritardi** si tengono esatti nelle risposte in frequenza e nel tempo e diventano un'approssimazione di **Padé** (ordine a scelta) dove un anello li richiede. Tutta la matematica è in `lib/lti.js`, in JavaScript semplice, senza dipendenze (usa solo il risolutore di polinomi condiviso, `lib/shared`).

I blocchi non chiedono niente al kernel (nessuna azione). I risultati si disegnano con i grafici del pacchetto [`logicstudio-controlcharts`](../logicstudio-controlcharts) (Bode, Nyquist, Nichols, poli e zeri, luogo delle radici, risposta nel tempo).

Richiede `logicstudio-engine`.
