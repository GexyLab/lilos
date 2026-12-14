# Mappa di poli e zeri

`ctlc.pzmap` · Grafici · [Grafici dei controlli](logicstudio-controlcharts) · versione 1

I **poli** (×) e gli **zeri** (○) di uno o più sistemi sul piano complesso, con la griglia di **smorzamento** e **frequenza naturale**: sul piano s per un sistema continuo, sul piano z (con il cerchio unitario) per uno discreto. Come `pzmap` di MATLAB, con `sgrid` o `zgrid`. I due assi hanno la stessa scala.

## Proprietà

| Proprietà | Valori | Predefinito | Descrizione |
|---|---|---|---|
| **Titolo** (`label`) | testo (traducibile) | vuoto | Scritto sopra il grafico; dà anche il nome ai file PNG e CSV. |
| **Altezza (px)** (`height`) | da 60 a 2000 | 300 | L'altezza del disegno. |
| **Legenda** (`legend`) | sì/no | sì | Mostra la legenda. |
| **Pulsanti vista tabella, PNG e CSV** (`tools`) | sì/no | sì | I tre pulsanti in alto a destra. Nell'editor della finestra non si vedono. |
| **Griglia** (`grid`) | sì/no | sì | Le linee leggere della griglia semplice. |
| **Zoom con il mouse** (`zoom`) | sì/no | sì | Rotella, trascinamento e doppio clic. Nell'editor della finestra è spento. |
| **Griglia di smorzamento e frequenza** (`pzGrid`) | Automatica (s o z), Piano s (sgrid), Piano z (zgrid), Nessuna | Automatica | Automatica: z se almeno un sistema è discreto, altrimenti s. |
| **Linee di smorzamento (ζ)** (`zetas`) | numeri separati da spazi, virgole o punto e virgola | `0.1 0.2 0.3 0.4 0.5 0.6 0.7 0.8 0.9` | I valori di ζ da tracciare (tra 0 e 1). |
| **Frequenze naturali (rad/s, vuoto: automatiche)** (`wns`) | numeri | vuoto | I cerchi di ωn sul piano s. Vuoto: valori tondi scelti dal grafico. Non conta sul piano z, dove le curve sono k·π/(10·T). |

## Porte del suo oggetto nello schema

### Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **poli e zeri (Poli e zeri)** (`data`) | qualsiasi | Sostituisce tutti i sistemi. |
| una porta per ogni **sistema** (ingressi aggiunti, fino a 8) | oggetto | I poli e gli zeri di un sistema; il nome della porta è il nome nella legenda. |
| **pulisci** (`clear`) | impulso | Toglie tutti i dati. |
| **vista intera** (`whole`) | impulso | Toglie lo zoom. Nascosta di serie. |
| **abilitato** (`enabled`), **visibile** (`visible`) | sì/no | `false` lo spegne o lo nasconde. |

### Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **punto scelto** (`picked`) | oggetto | Il polo o lo zero più vicino al clic (entro 16 pixel), o quello raggiunto con le frecce e **Invio**: `series`, `type` (`pole` o `zero`), `re`, `im`, `zeta` (smorzamento), `wn` (rad/s) e `index`. |

## Cosa mandare al grafico

Un oggetto `{ poles, zeros, Ts }`: le liste di radici, ognuna scritta come `{ re, im }`, come `[re, im]` o come numero (reale); `Ts` è il tempo di campionamento in secondi (maggiore di 0: sistema discreto; assente o 0: continuo). È l'uscita **poli e zeri (mappa)** (`roots`) di [Poli e zeri](ctl.poles). Una mappa, una lista di mappe (anche `{ name, data }`) o un oggetto nome → mappa; vale anche un testo JSON.

## Come funziona

- **Simboli.** × per i poli, ○ per gli zeri, del colore del sistema.
- **Piano s.** Cerchi di frequenza naturale ωn centrati nell'origine (nel semipiano sinistro, con l'etichetta sull'asse reale) e semirette di smorzamento ζ, con l'etichetta vicino al bordo.
- **Piano z.** Il **cerchio unitario** e le curve di frequenza naturale (k·π/10 divisi per T, k da 1 a 10; l'ultima è π/T) e di smorzamento ζ (da 0 compreso a 1 escluso). Il confine di stabilità è il cerchio: i poli dentro sono stabili.
- **Smorzamento e ωn** di un polo discreto: da s = ln(z) / Ts.
- **Zoom con il mouse.** Rotella, trascina, Maiusc + trascina, doppio clic, due dita; **+**, **−**, **0** da tastiera.
- **Riquadro.** Passando su un simbolo: parte reale, parte immaginaria, smorzamento e frequenza naturale.

## Come si legge

I **poli** dicono *come* risponde il sistema: ognuno è un modo che si spegne (a sinistra nel piano s, dentro il cerchio nel piano z) o cresce (a destra, fuori). Più un polo è lontano dall'asse immaginario a sinistra, più il modo è veloce; la parte immaginaria dà l'oscillazione. Una coppia complessa vicina all'asse immaginario (ζ piccolo) oscilla a lungo; lungo una semiretta di ζ costante la sovraelongazione è sempre uguale. I **poli dominanti** (i più vicini all'asse) decidono la risposta; gli **zeri** cambiano i coefficienti dei modi, non la loro velocità. Un sistema è stabile se **tutti** i poli stanno a sinistra (o dentro il cerchio unitario).

## Esempi

### 1. Poli e zeri di un anello chiuso

```
[Funzione di trasferimento: 4 / (s^2 + 2 s + 4)] sistema ──▶ sistema [Poli e zeri] poli e zeri (mappa) ──▶ dati [Mappa di poli e zeri]
```

Il polo è una coppia complessa con ζ = 0,5 e ωn = 2 rad/s: il riquadro lo dice.

### 2. Prima e dopo la discretizzazione

Premi **Aggiungi ingresso** due volte («continuo» e «discreto»):

```
[Funzione di trasferimento] sistema ──▶ sistema [Poli e zeri] poli e zeri (mappa) ──▶ continuo [Mappa di poli e zeri]
[Funzione di trasferimento] sistema ──▶ sistema [Discretizza (c2d)] sistema ──▶ sistema [Poli e zeri] poli e zeri (mappa) ──▶ discreto [Mappa di poli e zeri]
```

Poiché un sistema è discreto, la griglia automatica è quella di z.

## Accessibilità e tastiera

**Tab** per raggiungerlo; le frecce passano da un simbolo all'altro, in ordine di parte reale (compare il riquadro), **Invio** manda la radice su **punto scelto**, **Esc** toglie la scelta; **+**, **−** e **0** per lo zoom. **Mostra come tabella**: sistema, tipo (polo o zero), parte reale, parte immaginaria, smorzamento e frequenza naturale; PNG e CSV hanno gli stessi dati. Su un lilOS più vecchio il grafico dice «Serve lilOS 1.66.0 o successivo».

## Vedi anche

- [Poli e zeri](ctl.poles)
- [Luogo delle radici](ctlc.rlocus) e [Risposta nel tempo](ctlc.time)
- [Grafici dei controlli](logicstudio-controlcharts)
