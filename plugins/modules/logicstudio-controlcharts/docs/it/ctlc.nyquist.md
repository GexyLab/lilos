# Diagramma di Nyquist

`ctlc.nyquist` · Grafici · [Grafici dei controlli](logicstudio-controlcharts) · versione 1

La risposta in frequenza G(jω) sul **piano complesso**: parte reale in orizzontale, parte immaginaria in verticale, con la frequenza che cresce lungo la curva. Segna il **punto critico −1**, il ramo delle **frequenze negative** (speculare) e, a richiesta, i **cerchi M** del guadagno ad anello chiuso. Come `nyquist` di MATLAB. I due assi hanno la stessa scala.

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
| **Anche le frequenze negative (tratteggiate)** (`mirror`) | sì/no | sì | Disegna il ramo speculare (parte immaginaria con il segno cambiato), che chiude la curva sull'asse reale. |
| **Segna il punto critico −1** (`critical`) | sì/no | sì | Una croce in −1 + 0j. |
| **Cerchi del guadagno ad anello chiuso (M)** (`mGrid`) | sì/no | no | Disegna i cerchi M. |
| **Cerchi M (dB)** (`mLevels`) | numeri separati da spazi, virgole o punto e virgola | `-20 -10 -6 -4 -2 0 2 4 6 10 20` | I livelli, in dB. Attivo solo con i cerchi M. |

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
| **punto scelto** (`picked`) | oggetto | Il punto più vicino al clic, o quello raggiunto con le frecce e **Invio**: `series` (il sistema), `w` (rad/s), `re`, `im`, `db`, `phase` (gradi) e `index`. |

## Cosa mandare al grafico

Le stesse **risposte** del [Diagramma di Bode](ctlc.bode): frequenze `w` (rad/s) o `f` (Hz), modulo `db` o `mag` (oppure `re` e `im`) e fase `phase` in gradi; una risposta, una lista o un oggetto nome → risposta. Dall'uscita **risposta** di [Risposta in frequenza (Bode)](ctl.response) o di [sig.response](sig.response). Senza fase il punto non si può disegnare bene: manda sempre anche `phase`.

## Come funziona

- **Curva.** Un punto per frequenza, uniti da una linea. I punti con un modulo molto grande (più del 97° percentile del modulo, con un minimo di 1,5, ingrandito del 15 %) non contano per la scala: vicino a un polo sull'asse immaginario la curva va all'infinito e il grafico non si schiaccia, la curva esce dal riquadro.
- **Frecce.** Due frecce per ramo, a un terzo e a due terzi della parte visibile, indicano il verso della frequenza crescente (sul ramo speculare, il verso opposto).
- **Ramo speculare.** Le frequenze negative sono il simmetrico rispetto all'asse reale, tratteggiato, unito al primo punto delle frequenze positive.
- **Punto critico.** La croce in −1: per il criterio di Nyquist il numero di giri della curva (ramo speculare compreso) attorno a −1 dice quanti poli instabili ha l'anello chiuso.
- **Cerchi M.** Il luogo dove |G / (1 + G)| vale M, per ogni livello della lista: un cerchio di centro −M²/(M² − 1) e raggio |M/(M² − 1)|. Il livello 0 dB è la retta Re = −½ e scrive «0 dB». Ogni cerchio ha la sua etichetta in dB, se c'è posto. Valgono per una retroazione unitaria negativa.
- **Zoom con il mouse.** Rotella, trascina, Maiusc + trascina, doppio clic, due dita; **+**, **−**, **0** da tastiera.
- **Riquadro.** Passando sulla curva: la frequenza, la parte reale e quella immaginaria, il modulo in dB e la fase.

## Come si legge

Il Nyquist dice se l'anello chiuso è stabile guardando l'anello aperto L(jω): se la curva (con il suo ramo speculare) non circonda il punto −1 nel verso giusto, l'anello chiuso è stabile (con L stabile: nessun giro attorno a −1). Più la curva sta lontana da −1, più la stabilità è robusta: la distanza minima da −1 è un solo numero che riassume i margini. Il punto dove la curva taglia il cerchio unitario dà il margine di fase, dove taglia l'asse reale negativo il margine di guadagno. I cerchi M mostrano il picco di risonanza dell'anello chiuso: la curva che li sfiora al livello M ha quel picco.

## Esempi

### 1. Stabilità di un anello aperto

```
[Funzione di trasferimento: 10 / (s^3 + 3 s^2 + 2 s)] sistema ──▶ sistema [Risposta in frequenza (Bode)] risposta ──▶ dati [Diagramma di Nyquist]
```

### 2. Con i cerchi M

Accendi **Cerchi del guadagno ad anello chiuso (M)** e scrivi in **Cerchi M (dB)** `-3 0 3 6`: sul grafico restano solo quei quattro cerchi.

## Accessibilità e tastiera

**Tab** per raggiungerlo; le frecce passano da un punto all'altro (compare il riquadro), **Invio** manda il punto su **punto scelto**, **Esc** toglie la scelta; **+**, **−** e **0** per lo zoom. **Mostra come tabella**: sistema, frequenza, parte reale, parte immaginaria; PNG e CSV hanno gli stessi dati. Su un lilOS più vecchio il grafico dice «Serve lilOS 1.66.0 o successivo».

## Vedi anche

- [Diagramma di Bode](ctlc.bode) e [Carta di Nichols](ctlc.nichols)
- [Risposta in frequenza (Bode)](ctl.response)
- [Grafici dei controlli](logicstudio-controlcharts)
