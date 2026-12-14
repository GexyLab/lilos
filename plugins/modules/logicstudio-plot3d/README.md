# logicstudio-plot3d

I **grafici 3D** di Logic Studio, come Componenti UI per le finestre (`.lsui`) dei progetti (categoria `charts`):

- **Superficie 3D** (`p3d.surface`): una grandezza di due variabili z = f(x, y) su una griglia, con le facce colorate secondo l'altezza, la rete, o tutte e due (come `surf` e `mesh` di MATLAB); linee di livello sul pavimento, luce a scelta, punti misurati sopra la superficie;
- **Barre 3D** (`p3d.bars`): una tabella di numeri come barre in fila (come `bar3`), colorate secondo l'altezza, sfumate o una tinta per riga;
- **Linea 3D** (`p3d.line`): traiettorie nello spazio (come `plot3`), un punto alla volta o tutte insieme, colorate per traiettoria, per tempo o per altezza, con l'ombra sul pavimento;
- **Cascata** (`p3d.waterfall`): curve una dietro l'altra (spettri nel tempo), con le colonne nuove aggiunte in fondo.

La vista **si gira con il mouse** (trascina), si avvicina con la rotella o due dita, torna alla prima vista con un doppio clic; da tastiera frecce, **+**, **−** e **0**. Uscite «punto scelto» e «vista». Colori della mappa: viridis (predefinita), turbo, cividis, magma, freddo–caldo, caldo, grigio. Una griglia oltre 250 × 250 nodi è disegnata con una riga e una colonna ogni tanto (una nota lo dice); mentre la vista gira, una superficie grande è disegnata più rada.

Il disegno lo fa la libreria dei grafici dell'SDK (`sdk/ui/charts/plot3d.js`, tipi `surface3d`, `bar3d`, `line3d`, `waterfall`), su canvas 2D con la sua proiezione (nessuna libreria esterna), che arriva con **lilOS 1.67.0** (SDK 0.51.0); su un lilOS più vecchio la componente lo dice. I dati vengono da blocchi come `fn.grid` di `logicstudio-functions`, `num.griddata` e `num.interpolate2` di `logicstudio-numeric`, `sig.spectrogram` di `logicstudio-signals`.

Richiede `logicstudio-engine` e `logicstudio-ui`.
