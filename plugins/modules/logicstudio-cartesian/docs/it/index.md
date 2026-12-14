# Grafici cartesiani

`logicstudio-cartesian` · richiede il motore (`logicstudio-engine`) e le [Componenti UI standard](logicstudio-ui) (`logicstudio-ui`) · lilOS 1.65.0 o successivo

Il **piano cartesiano** da mettere nelle finestre (`.lsui`) dei tuoi progetti: punti (x, y) su uno, due o quattro quadranti, con l'origine 0 e un massimo per ogni asse. Va bene per traiettorie, posizioni, curve, nuvole di punti, una misura contro un'altra. È una **Componente UI**: sta in una finestra, e uno schema parla con lei attraverso il suo **oggetto** (vedi [Componente UI](core.component)).

| Componente | Tipo | A cosa serve |
|---|---|---|
| [Piano cartesiano](cart.plane) | `cart.plane` | Punti e linee su assi con lo 0 al centro (o in basso a sinistra), scala bloccata o automatica, assi lineari o logaritmici, zoom con il mouse, fino a 8 stream ognuno con il suo stile. |
| [Curve di livello](cart.contour) | `cart.contour` | Le linee a valore costante di una griglia, anche a fasce piene e con i valori scritti. |
| [Mappa di colori](cart.colormap) | `cart.colormap` | Un colore per ogni cella di una griglia, a celle o sfumato. |
| [Campo vettoriale](cart.vector) | `cart.vector` | Le frecce di un campo (u, v), con una griglia di colori sotto. |
| [Linee di campo](cart.streamlines) | `cart.streamlines` | Le linee che seguono un campo, da punti automatici o scelti da te. |
| [Grafico polare](cart.polar) | `cart.polar` | Valori secondo la direzione: diagrammi di antenne in dB, larghezza a −3 dB e lobo laterale. |

Il disegno lo fa la libreria dei grafici di lilOS (lilOS 1.65.0 o successivo): segue il tema chiaro o scuro e la lingua di chi guarda, e si usa anche da tastiera. Su un lilOS più vecchio il grafico dice «Serve lilOS 1.65.0 o successivo». Gli **assi logaritmici** (Piano cartesiano 1.1.0) richiedono lilOS 1.66.0: su un lilOS più vecchio gli assi sono disegnati lineari. I grafici dei **campi** e il **grafico polare** (Grafici cartesiani 1.2.0) richiedono lilOS 1.67.0 (SDK 0.51.0): su un lilOS più vecchio dicono «Serve lilOS 1.67.0 o successivo».

Quale blocco va a quale grafico:

| Grafico | Blocco | Uscita |
|---|---|---|
| Curve di livello, Mappa di colori | [Griglia z = f(x, y)](fn.grid) (`logicstudio-functions`), [Da punti sparsi a una griglia](num.griddata) e [Interpolazione su una griglia](num.interpolate2) (`logicstudio-numeric`) | **griglia** (`grid`) |
| Campo vettoriale, Linee di campo | [Campo vettoriale (u, v)](fn.field) (`logicstudio-functions`) | **campo { x, y, u, v }** (`field`); la griglia **intensità \|F\|** (`magnitude`, nascosta) per i colori sotto |
| Grafico polare | [Diagramma di un array (beamforming)](sig.arrayPattern) (`logicstudio-signals`) | **diagramma** (`pattern`) |

## Come si installa

Il pacchetto **non** arriva con Logic Studio IDE: un amministratore lo installa dall'**AppStore → Kernel** («Grafici cartesiani»). L'AppStore installa con lui anche il motore e le Componenti UI standard. Dopo l'installazione il Piano cartesiano e gli altri grafici compaiono nella scheda **Componenti** dell'editor delle finestre, nel gruppo **Grafici**.

## Come si usa

1. Apri una finestra del progetto in **Progetta**, scegli **Piano cartesiano** (o uno degli altri grafici) nella scheda **Componenti** e mettilo in un contenitore (per esempio una [Colonna](ui.column)).
2. Nelle **Proprietà** scegli i quadranti, la scala (bloccata o automatica), i nomi e le unità degli assi.
3. Sempre nelle Proprietà, sezione **Porte**, premi **Aggiungi ingresso** una volta per ogni **stream** (una serie di punti): ogni stream è una porta, con il nome che le dai. Il pulsante ⚙ accanto alla porta apre le **impostazioni dello stream**: punti, linea, colore. Nei grafici dei campi e nel grafico polare la porta aggiunta è una **serie** (una griglia, un campo, un diagramma), fino a 8, senza impostazioni proprie.
4. Sezione **Oggetti negli schemi** → **Crea il suo oggetto**, e collega a ogni porta i dati da mostrare.

Nell'editor della finestra il grafico mostra **dati inventati**, uno stream per porta, con gli stili scelti (i grafici dei campi mostrano un picco, un vortice, il diagramma di una schiera di antenne); in **Anteprima**, in una **Prova** e nella finestra vera parte vuoto e mostra solo quello che gli arriva.

## Vedi anche

- [Grafici](logicstudio-charts): linee, dispersione, tempo reale e gli altri grafici
- [Grafici 3D](logicstudio-plot3d): superficie, barre, linea e cascata, da girare con il mouse
- [Componenti UI standard](logicstudio-ui)
