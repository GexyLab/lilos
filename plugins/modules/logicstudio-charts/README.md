# logicstudio-charts

I **grafici** di Logic Studio, come Componenti UI per le finestre (`.lsui`) dei progetti:

- **nel tempo**: linee, aree (anche impilate o al 100%), tempo reale (gli ultimi secondi o minuti, una serie per ogni porta aggiunta), gradini (stati sì/no o testo nel tempo, una porta per stato), mini linea (sta in una riga di testo);
- **confronti**: colonne (affiancate o impilate), barre orizzontali (ordinabili), torta e ciambella (al massimo 6 fette), radar (da 3 a 12 assi);
- **distribuzioni**: dispersione (punti x, y), istogramma (classi automatiche o fisse), mappa di calore (una griglia), box plot (quartili, mediana, baffi a 1,5 IQR, valori anomali; gruppi di valori o scatole già calcolate);
- **segnali e misure** (da Grafici 1.3.0): spettrogramma (tempo × frequenza in dB, con la forma d'onda sopra; scala delle frequenze lineare, logaritmica o Mel; mappe di colore magma, viridis, cividis, turbo, caldo, grigio; anche in tempo reale a scorrimento), steli (un gambo per valore, per i segnali discreti), barre di errore (punti con la loro incertezza).

Linee, aree, colonne, barre, dispersione, istogramma, steli, barre di errore e box plot possono avere la **scala logaritmica** (solo i valori maggiori di 0, con una nota su quanti sono stati lasciati fuori; etichette con prefissi 1k, 10k o potenze 10³).

Quasi tutti hanno un solo asse dei valori (Linee, Tempo reale, Dispersione, Aree e Steli fino a 4), la legenda da due serie in su (un clic accende e spegne una serie), i colori delle serie sempre nello stesso ordine, il tema chiaro e scuro di lilOS, un riquadro con i valori al passaggio del mouse, la vista tabella con gli stessi dati, l'esportazione in PNG e CSV e l'uso da tastiera (frecce e Invio). Un clic su un punto, una barra, una fetta o una cella lo manda all'uscita «punto scelto».

Ogni componente ha il suo oggetto in uno schema: gli altri blocchi si collegano a quello. Tutte hanno anche gli ingressi «abilitato» e «visibile». Il disegno lo fa la libreria dei grafici dell'SDK (`sdk/ui/charts.js`), che possono usare anche le altre app.

Spettrogramma, steli, barre di errore, box plot e scala logaritmica (Grafici 1.3.0) richiedono **lilOS 1.66.0** o successivo (SDK 0.50.0); su un lilOS più vecchio i quattro grafici nuovi lo dicono e gli assi logaritmici restano lineari.

**Più assi, grafici collegati e cursori** (Grafici 1.4.0, **lilOS 1.68.0**, SDK 0.52.0): Linee, Tempo reale, Dispersione, Aree (non impilate) e Steli hanno fino a 4 assi dei valori; Linee, Aree, Dispersione, Tempo reale, Gradini, Steli, Barre di errore e Spettrogramma si collegano per la x (zoom e cursore condivisi) e hanno i cursori A e B e le porte nascoste «vista x», «cursore» e «differenza». Su un lilOS più vecchio queste impostazioni sono ignorate.

Richiede `logicstudio-engine` e `logicstudio-ui`.
