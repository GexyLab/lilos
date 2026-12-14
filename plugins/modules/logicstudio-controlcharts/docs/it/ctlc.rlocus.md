# Luogo delle radici

`ctlc.rlocus` · Grafici · [Grafici dei controlli](logicstudio-controlcharts) · versione 1

Il **luogo delle radici**: dove vanno i **poli ad anello chiuso** quando il guadagno k cresce da 0. Ogni ramo parte da un polo dell'anello aperto (×) e arriva a uno zero (○) o all'infinito. Con un **clic** si sceglie un guadagno k e lo si manda fuori; con l'ingresso **k** si segnano i poli per un k dato. Come `rlocus` di MATLAB, con `sgrid` o `zgrid`. I due assi hanno la stessa scala. Disegna **un solo** luogo: non ha porte da aggiungere.

## Proprietà

| Proprietà | Valori | Predefinito | Descrizione |
|---|---|---|---|
| **Titolo** (`label`) | testo (traducibile) | vuoto | Scritto sopra il grafico; dà anche il nome ai file PNG e CSV. |
| **Altezza (px)** (`height`) | da 60 a 2000 | 300 | L'altezza del disegno. |
| **Legenda** (`legend`) | sì/no | sì | Mostra la legenda. |
| **Pulsanti vista tabella, PNG e CSV** (`tools`) | sì/no | sì | I tre pulsanti in alto a destra. Nell'editor della finestra non si vedono. |
| **Griglia** (`grid`) | sì/no | sì | Le linee leggere della griglia semplice. |
| **Zoom con il mouse** (`zoom`) | sì/no | sì | Rotella, trascinamento e doppio clic. Nell'editor della finestra è spento. |
| **Griglia di smorzamento e frequenza** (`pzGrid`) | Automatica (s o z), Piano s (sgrid), Piano z (zgrid), Nessuna | Automatica | Automatica: z se il luogo è discreto, altrimenti s. |
| **Linee di smorzamento (ζ)** (`zetas`) | numeri separati da spazi, virgole o punto e virgola | `0.1 0.2 0.3 0.4 0.5 0.6 0.7 0.8 0.9` | I valori di ζ da tracciare (tra 0 e 1). |

## Porte del suo oggetto nello schema

### Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **luogo (Luogo delle radici)** (`data`) | qualsiasi | Il luogo da disegnare (vedi sotto). |
| **guadagno k (i suoi poli sono segnati)** (`k`) | numero | Segna con un quadrato, su ogni ramo, il polo per quel k (k da 0 in su; tra due punti calcolati interpola). Non è un numero valido o è negativo: i quadrati spariscono. |
| **pulisci** (`clear`) | impulso | Toglie il luogo. |
| **vista intera** (`whole`) | impulso | Toglie lo zoom. Nascosta di serie. |
| **abilitato** (`enabled`), **visibile** (`visible`) | sì/no | `false` lo spegne o lo nasconde. |

### Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **punto scelto** (`picked`) | oggetto | Il punto del luogo più vicino al clic (entro 14 pixel), o quello raggiunto con le frecce e **Invio**: `k`, `re`, `im`, `zeta`, `wn` (rad/s), `poles` (i poli di tutti i rami per quel k) e `index`. |
| **guadagno k scelto** (`gain`) | numero | Il k del punto scelto, a ogni scelta. |

## Cosa mandare al grafico

Un oggetto luogo: `branches` (una lista di rami, ognuno una lista di radici `{ re, im }`, una per guadagno), `gains` (i guadagni, uno per punto dei rami), `poles` e `zeros` dell'anello aperto e, se discreto, `Ts` in secondi. È l'uscita **luogo** (`locus`) di [Luogo delle radici](ctl.rlocus). Se ne arrivano più, conta il primo; vale anche un testo JSON.

## Come funziona

- **Rami.** Ogni ramo ha un colore, in ordine. Il grafico si centra sui poli, sugli zeri e sui tratti dei rami vicini a loro: un ramo che va all'infinito lungo un asintoto esce dal riquadro (zoom e trascinamento servono a seguirlo).
- **Poli e zeri.** × e ○ nel colore del testo.
- **Poli a un k.** Con l'ingresso **k**, un quadrato pieno del colore del ramo, per ogni ramo, dove stanno i poli ad anello chiuso a quel k.
- **Griglia.** Come nella [Mappa di poli e zeri](ctlc.pzmap): cerchi di ωn e semirette di ζ sul piano s; cerchio unitario e curve sul piano z.
- **Clic e riquadro.** Passando sul luogo il riquadro mostra «k = …» e, per il punto più vicino, il polo (parte reale e immaginaria), lo smorzamento e la frequenza naturale; gli altri rami si segnano con un punto allo stesso k. Il clic (o **Invio**) manda **punto scelto** e **guadagno k scelto**.
- **Zoom con il mouse.** Rotella, trascina, Maiusc + trascina, doppio clic, due dita; **+**, **−**, **0** da tastiera.

## Come si legge

Il luogo dà la **stabilità al variare del guadagno**: ogni punto di un ramo è un polo dell'anello chiuso per un certo k. Dove un ramo passa nel semipiano destro (sul piano s) o fuori dal cerchio unitario (sul piano z) l'anello chiuso diventa instabile: il k del suo attraversamento dell'asse è il guadagno critico. Spostando k si vede la risposta cambiare: poli più a sinistra, più veloce; poli che si staccano dall'asse reale, comincia l'oscillazione, con lo smorzamento letto sulle semirette di ζ. Si sceglie il k che porta i poli dominanti dove si vuole (per esempio ζ = 0,7). Per progettare, il luogo mostra anche l'effetto di aggiungere un polo o uno zero al regolatore.

## Esempi

### 1. Scegliere il guadagno con un clic

```
[Funzione di trasferimento: 1 / (s (s + 2) (s + 4))] sistema ──▶ sistema [Luogo delle radici] luogo ──▶ dati [Luogo delle radici (grafico)]
[Luogo delle radici (grafico)] guadagno k scelto ──▶ valore [Print (console.log)]
```

Un clic su un ramo scrive il k di quel punto.

### 2. I poli di un k dato

```
[Costante · Variabile: 12] valore ──▶ k [Luogo delle radici (grafico)]
```

I quadrati dicono dove stanno i poli ad anello chiuso con k = 12.

## Accessibilità e tastiera

**Tab** per raggiungerlo; le frecce passano da un punto all'altro (compare il riquadro), **Invio** manda il punto su **punto scelto** e **guadagno k scelto**, **Esc** toglie la scelta; **+**, **−** e **0** per lo zoom. **Mostra come tabella**: una riga per guadagno, con parte reale e immaginaria di ogni ramo; PNG e CSV hanno gli stessi dati. Su un lilOS più vecchio il grafico dice «Serve lilOS 1.66.0 o successivo».

## Vedi anche

- [Luogo delle radici](ctl.rlocus) (il blocco che lo calcola)
- [Mappa di poli e zeri](ctlc.pzmap) e [Risposta nel tempo](ctlc.time)
- [Grafici dei controlli](logicstudio-controlcharts)
