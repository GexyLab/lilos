# logicstudio-controlcharts

I grafici dei **controlli automatici** di Logic Studio, come Componenti UI per le finestre (`.lsui`) dei progetti (categoria `charts`):

- **Diagramma di Bode** (`ctlc.bode`): modulo (dB o valore assoluto) e fase su un asse delle frequenze logaritmico (rad/s o Hz), margini di guadagno e di fase, solo modulo a scelta;
- **Diagramma di Nyquist** (`ctlc.nyquist`): piano complesso con ramo speculare, frecce, punto critico −1 e cerchi M;
- **Carta di Nichols** (`ctlc.nichols`): guadagno contro fase con la griglia M e N dell'anello chiuso;
- **Mappa di poli e zeri** (`ctlc.pzmap`): × e ○ sul piano s o z, con la griglia di smorzamento e frequenza naturale;
- **Luogo delle radici** (`ctlc.rlocus`): i rami dei poli ad anello chiuso, un clic sceglie il guadagno k e un ingresso k segna i poli;
- **Risposta nel tempo** (`ctlc.time`): gradino, impulso o ingresso qualsiasi, con salita, picco, sovraelongazione e assestamento; a gradini se il sistema è discreto.

Bode, Nyquist, Nichols, poli e zeri e risposta nel tempo mostrano **più sistemi** insieme (un ingresso aggiunto ciascuno, fino a 8). Come gli altri grafici: legenda, riquadro al passaggio del mouse, vista tabella, PNG e CSV, zoom con il mouse, tema chiaro e scuro, tastiera, uscita «punto scelto».

Il disegno lo fa la libreria dei grafici dell'SDK (`sdk/ui/charts/control.js`, tipi `bode`, `nyquist`, `nichols`, `pzmap`, `rlocus`, `timeresp`), che arriva con **lilOS 1.66.0** (SDK 0.50.0); su un lilOS più vecchio la componente lo dice. I dati vengono dai blocchi di [`logicstudio-control`](../logicstudio-control) e, per Bode, Nyquist e Nichols, anche da `sig.response` di `logicstudio-signals`.

**Collegamento e cursori** (Grafici dei controlli 1.1.0, **lilOS 1.68.0**, SDK 0.52.0): Bode e Risposta nel tempo si collegano per la x con gli altri grafici nel tempo (zoom e cursore condivisi), hanno i cursori A e B e le porte nascoste «vista x», «cursore» e «differenza». Su un lilOS più vecchio queste impostazioni sono ignorate.

Richiede `logicstudio-engine` e `logicstudio-ui`.
