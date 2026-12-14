# logicstudio-cartesian

Il **piano cartesiano** di Logic Studio, come Componente UI per le finestre (`.lsui`) dei progetti (`cart.plane`):

- punti (x, y) su **uno, due o quattro quadranti** (I, I e II, I e IV, tutti, oppure scelti dai punti), con l'origine 0 e un **massimo per asse** (da −massimo a +massimo);
- **scala bloccata** (i punti oltre escono dal grafico, con un segno sul bordo se lo vuoi) o **automatica** (gli assi seguono i punti a passi tondi 1, 2, 5 × 10ⁿ); stessa scala sui due assi (1:1) a scelta;
- **assi lineari o logaritmici** (da 1.1.0: Scala dell'asse x e y, Minimo x e y per l'inizio con la scala bloccata, etichette con prefissi 1k, 10k o potenze 10³): un asse logaritmico mostra solo i valori maggiori di 0 e una nota dice quanti sono stati lasciati fuori; richiede **lilOS 1.66.0** (SDK 0.50.0), su un lilOS più vecchio gli assi sono lineari;
- **zoom con il mouse** (rotella, trascinamento, Maiusc + trascina, doppio clic, due dita, + − 0), che si può spegnere;
- fino a **8 stream**, uno per porta aggiunta, ognuno con le sue impostazioni (⚙ accanto alla porta): punti, linea dritta o interpolata, ordine, colore uniforme, **gradiente sul valore** (distanza dall'origine, |x|, |y|, z, età) o **gradiente sulla posizione** (cerchio dallo 0, orizzontale o verticale dagli assi o da bordo a bordo, anche sullo sfondo).

Dalla **versione 1.2.0** (lilOS 1.67.0, SDK 0.51.0) anche i grafici dei campi e quello polare:

- **Curve di livello** (`cart.contour`): le linee a valore costante di una griglia `{ x, y, z }` (come `contour`), a fasce piene (`contourf`), con i valori scritti sulle linee;
- **Mappa di colori** (`cart.colormap`): un colore per cella (come `imagesc`, `pcolor`), a celle o sfumato;
- **Campo vettoriale** (`cart.vector`): le frecce di un campo `{ x, y, u, v }` (come `quiver`), su una griglia o sparse, con una griglia di colori sotto;
- **Linee di campo** (`cart.streamlines`): le linee che seguono un campo (come `streamline`), da semi automatici o scelti, colorabili secondo l'intensità;
- **Grafico polare** (`cart.polar`): valori `{ angle, value }` o `{ angle, db }` secondo la direzione, con 0° a destra o in alto, angoli in senso antiorario o orario, scala lineare o in dB; con i dati di `sig.arrayPattern` diventa da solo il diagramma di un'antenna (dB, 0° in alto, orario), con la larghezza a −3 dB e il lobo laterale più alto.

I grafici dei campi hanno assi lineari o logaritmici e lo zoom con il mouse come il piano cartesiano; i dati vengono da blocchi come `fn.grid` e `fn.field` di `logicstudio-functions`, `num.griddata` e `num.interpolate2` di `logicstudio-numeric`. Su un lilOS più vecchio dicono «Serve lilOS 1.67.0 o successivo».

Come gli altri grafici: legenda, riquadro al passaggio del mouse, vista tabella, PNG e CSV, tema chiaro e scuro, tastiera, uscita «punto scelto».

Il disegno lo fa la libreria dei grafici dell'SDK (`sdk/ui/charts.js`, tipo `cartesian`: assi in SVG, punti e linee su canvas), che arriva con **lilOS 1.65.0** (SDK 0.49.0); su un lilOS più vecchio la componente lo dice. Le impostazioni per stream si scelgono nelle Proprietà di **Logic Studio IDE 1.30.0** o successivo.

Richiede `logicstudio-engine` e `logicstudio-ui`.
