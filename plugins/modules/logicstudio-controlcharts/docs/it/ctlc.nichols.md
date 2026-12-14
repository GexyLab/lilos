# Carta di Nichols

`ctlc.nichols` · Grafici · [Grafici dei controlli](logicstudio-controlcharts) · versione 1

Il **guadagno** (dB) contro la **fase** (gradi) dell'anello aperto, con la frequenza che cresce lungo la curva, sopra la **griglia dell'anello chiuso**: le curve M (modulo) e N (fase) di G / (1 + G). Segna i punti critici (−180°, 0 dB). Come `nichols` seguito da `ngrid` di MATLAB.

## Proprietà

| Proprietà | Valori | Predefinito | Descrizione |
|---|---|---|---|
| **Titolo** (`label`) | testo (traducibile) | vuoto | Scritto sopra il grafico; dà anche il nome ai file PNG e CSV. |
| **Altezza (px)** (`height`) | da 60 a 2000 | 300 | L'altezza del disegno. |
| **Legenda** (`legend`) | sì/no | sì | Mostra la legenda. |
| **Pulsanti vista tabella, PNG e CSV** (`tools`) | sì/no | sì | I tre pulsanti in alto a destra. Nell'editor della finestra non si vedono. |
| **Griglia** (`grid`) | sì/no | sì | Le linee leggere della griglia. |
| **Zoom con il mouse** (`zoom`) | sì/no | sì | Rotella, trascinamento e doppio clic. Nell'editor della finestra è spento. |
| **Frequenza in** (`freqUnit`) | rad/s, Hz | rad/s | L'unità delle frequenze nel riquadro e nelle tabelle. |
| **Griglia ad anello chiuso (M e N)** (`ngrid`) | sì/no | sì | Disegna le curve M e N. |
| **Curve M (dB)** (`mLevels`) | numeri separati da spazi, virgole o punto e virgola | `6 3 1 0.5 0.25 0 -1 -3 -6 -12 -20 -40` | I livelli del modulo ad anello chiuso. Attivo solo con la griglia. |
| **Curve N (gradi)** (`nLevels`) | numeri separati da spazi, virgole o punto e virgola | `-1 -5 -10 -20 -30 -45 -60 -90 -120 -150 -180 -210 -240 -270 -300 -315 -330 -345 -350 -355 -359` | I livelli della fase ad anello chiuso. Attivo solo con la griglia. |

## Porte del suo oggetto nello schema

### Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **risposte (Risposta in frequenza)** (`data`) | qualsiasi | Sostituisce tutti i sistemi. |
| una porta per ogni **sistema** (ingressi aggiunti, fino a 8) | oggetto | La risposta di un sistema; il nome della porta è il nome nella legenda. |
| **pulisci** (`clear`) | impulso | Toglie tutti i dati. |
| **vista intera** (`whole`) | impulso | Toglie lo zoom. Nascosta di serie. |
| **abilitato** (`enabled`), **visibile** (`visible`) | sì/no | `false` lo spegne o lo nasconde. |

### Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **punto scelto** (`picked`) | oggetto | Il punto più vicino al clic, o quello raggiunto con le frecce e **Invio**: `series`, `w` (rad/s), `db`, `phase` (gradi), `closedLoopDb` (il modulo ad anello chiuso in quel punto) e `index`. |

## Cosa mandare al grafico

Le stesse **risposte** del [Diagramma di Bode](ctlc.bode), ma **con la fase**: un sistema senza fase non si disegna. Dall'uscita **risposta** di [Risposta in frequenza (Bode)](ctl.response) o di [sig.response](sig.response).

## Come funziona

- **Assi.** In orizzontale la fase in gradi, con le tacche ogni 90° e almeno 360° di larghezza; in verticale il guadagno in dB (fino a ±120 dB; con la griglia l'asse arriva almeno da −40 a 40 dB).
- **Curve M.** Per ogni livello in dB, la curva del punto dove l'anello chiuso G / (1 + G) ha quel modulo. Quelle sopra 0 dB sono chiuse attorno a (−180°, 0 dB) e hanno l'etichetta in alto; le altre sono aperte e hanno l'etichetta vicino al bordo destro di un periodo.
- **Curve N.** Per ogni livello in gradi, la curva dove l'anello chiuso ha quella fase.
- **Periodo.** Le curve della griglia si ripetono ogni 360° di fase, e coprono tutta la larghezza.
- **Punti critici.** Una croce in (−180° + 360°·k, 0 dB).
- **Riquadro.** Passando sulla curva: la frequenza, il guadagno, la fase e il **modulo ad anello chiuso** in quel punto (dB).
- **Zoom con il mouse.** Rotella, trascina, Maiusc + trascina, doppio clic, due dita; **+**, **−**, **0** da tastiera.

## Come si legge

La carta di Nichols mette insieme il Bode in un solo disegno e fa leggere **direttamente l'anello chiuso**: il punto dove la curva dell'anello aperto passa sulle curve M dà il modulo dell'anello chiuso a quella frequenza, e il picco più alto toccato è il **picco di risonanza** (più è basso, meno oscilla). La croce in (−180°, 0 dB) è il punto critico: la curva deve passarvi **a destra** e lontana; la distanza orizzontale dalla croce, al livello 0 dB, è il margine di fase, quella verticale, a −180°, il margine di guadagno. Per questo si usa per mettere a punto un regolatore: alzare il guadagno sposta la curva in alto, senza cambiarne la forma.

## Esempi

### 1. Il picco di risonanza

```
[Funzione di trasferimento: 10 / (s^3 + 3 s^2 + 2 s)] sistema ──▶ sistema [Risposta in frequenza (Bode)] risposta ──▶ dati [Carta di Nichols]
```

### 2. Solo qualche curva

In **Curve M (dB)** scrivi `3 0 -3` e in **Curve N (gradi)** `-45 -90 -135`: la griglia resta leggera.

## Accessibilità e tastiera

**Tab** per raggiungerlo; le frecce passano da un punto all'altro (compare il riquadro), **Invio** manda il punto su **punto scelto**, **Esc** toglie la scelta; **+**, **−** e **0** per lo zoom. **Mostra come tabella**: sistema, frequenza, fase (°), guadagno (dB); PNG e CSV hanno gli stessi dati. Su un lilOS più vecchio il grafico dice «Serve lilOS 1.66.0 o successivo».

## Vedi anche

- [Diagramma di Bode](ctlc.bode) e [Diagramma di Nyquist](ctlc.nyquist)
- [Risposta in frequenza (Bode)](ctl.response)
- [Grafici dei controlli](logicstudio-controlcharts)
