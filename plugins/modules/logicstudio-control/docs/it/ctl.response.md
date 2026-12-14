# Risposta in frequenza (Bode)

`ctl.response` · Controlli automatici · [Controlli automatici](logicstudio-control) · versione 1

Calcola la **risposta in frequenza** di un sistema: per ogni frequenza, di quanto il sistema amplifica una sinusoide (modulo) e di quanto la ritarda (fase). Il risultato è un oggetto pronto per il [Diagramma di Bode](ctlc.bode), il [Diagramma di Nyquist](ctlc.nyquist) e la [Carta di Nichols](ctlc.nichols). Porta con sé anche i **margini di stabilità**.

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **sistema** (`system`) | oggetto | Il sistema, da un blocco [Funzione di trasferimento](ctl.tf), [Zeri, poli e guadagno](ctl.zpk), [Spazio degli stati](ctl.ss), [Regolatore PID](ctl.pid) o da una connessione ([Serie](ctl.series), [Retroazione](ctl.feedback)…). Un numero semplice è preso come un guadagno statico. Se arriva un valore vuoto, il blocco non manda niente. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **risposta** (`response`) | oggetto | `{ kind: 'response', w, f, mag, db, phase, re, im, margins }`. `w` sono le pulsazioni in rad/s (spaziate in modo logaritmico), `f` le stesse in Hz, `mag` il modulo (rapporto), `db` il modulo in dB (20·log10, al minimo −300 dove il modulo è 0), `phase` la fase in **gradi**, `re` e `im` la parte reale e immaginaria di H (`mag·cos(fase)` e `mag·sin(fase)`, per il Nyquist). `margins` è l'oggetto dei margini (vedi sotto). Si collega a [Bode](ctlc.bode), [Nyquist](ctlc.nyquist) e [Nichols](ctlc.nichols). |
| **margini** (`margins`) | oggetto | `{ gm, wcg, pm, wcp }`: lo stesso oggetto di `response.margins`. `gm` è il margine di guadagno in dB, `wcg` la pulsazione di attraversamento della fase (rad/s), `pm` il margine di fase in gradi, `wcp` la pulsazione di attraversamento del guadagno (rad/s). Un valore è `null` dove non c'è l'attraversamento. Nascosta di serie: si mostra con l'occhio nelle Proprietà. |

## Impostazioni

| Impostazione | Valori | Predefinito | Cosa fa |
|---|---|---|---|
| **Punti** (`points`) | da 8 a 20000 | 400 | Quante frequenze calcolare. Un valore fuori dall'intervallo è portato nell'intervallo. |
| **Frequenza più bassa (rad/s)** (`wmin`) | 0 o più | 0 | La pulsazione da cui parte il calcolo. Con 0 è scelta in automatico. |
| **Frequenza più alta (rad/s)** (`wmax`) | 0 o più | 0 | La pulsazione a cui finisce il calcolo. Con 0 è scelta in automatico; se è minore o uguale alla più bassa, si torna all'automatico. |

## Come funziona

- Per un sistema continuo si calcola `H(jω)`; per un sistema discreto `H(e^(jω·Ts))`. Il ritardo puro `e^(−sτ)` è **esatto**: non cambia il modulo e toglie `ω·τ` radianti alla fase.
- **Intervallo automatico.** Si guardano le distanze dall'origine di poli e zeri (quelli nell'origine sono ignorati; il ritardo conta come `1/τ`). La frequenza più bassa è la potenza di 10 sotto la distanza più piccola, ancora una decade più in basso; la più alta è la potenza di 10 sopra la più grande, ancora una decade più in alto. Senza poli e zeri l'intervallo va da 0,1 a 10 rad/s. Con un ritardo la frequenza più alta non supera la potenza di 10 sopra `100/τ`. Per un sistema discreto la frequenza più alta è `π/Ts`, la **metà della frequenza di campionamento**.
- Le frequenze sono `wmin · (wmax/wmin)^(i/(punti−1))`: la spaziatura è logaritmica, come nel diagramma di Bode.
- La **fase è continua**: si sommano gli angoli di zeri e poli, quindi non fa salti di 360°. Se il primo punto cade sotto −180° o sopra 180° per giri interi, tutta la curva è riportata in modo che il primo punto stia tra −180° e 180°. Se il guadagno del sistema (coefficiente direttore) è negativo, alla fase si aggiungono −180°.
- I **margini** sono cercati sulla griglia dei punti e poi affinati sul sistema stesso (60 passi di bisezione). Il margine di guadagno è `−20·log10|H|` dove la fase attraversa −180° (più 360° per giri interi); il margine di fase è la fase più 180° dove il modulo attraversa 0 dB, portata tra −180° e 180°. Se ci sono più attraversamenti, vince quello con margine più piccolo in valore assoluto.

## Un po' di teoria

Se a un sistema lineare stabile si dà `u(t) = sin(ωt)`, a regime l'uscita è `|H(jω)|·sin(ωt + ∠H(jω))`. La funzione `H(jω)` è la **risposta in frequenza** (in MATLAB `bode`). Il modulo si disegna in dB (`20·log10|H|`) e la frequenza su scala logaritmica: così i prodotti diventano somme e un polo o uno zero reale si comporta come due semirette (diagramma asintotico di Bode): un polo a `ω = a` fa scendere il modulo di 20 dB per decade oltre `a` e toglie fino a 90° di fase.

Dalla risposta in frequenza dell'anello aperto `L(s)` si giudica la stabilità dell'anello chiuso con retroazione unitaria: i **margini di guadagno e di fase** (blocco [Margini di stabilità](ctl.margins)) dicono quanto manca all'instabilità.

## Esempi

### 1. Tre poli reali

```
[Funzione di trasferimento] sistema ──▶ sistema [Risposta in frequenza (Bode)] risposta ──▶ risposte (Risposta in frequenza) [Diagramma di Bode]
```

Con numeratore `30` e denominatore `(s+1)(s+2)(s+3)`, 8 punti e intervallo automatico (da 0,1 a 100 rad/s):

| `w` (rad/s) | 0.1 | 0.268 | 0.72 | 1.931 | 5.179 | 13.89 | 37.28 | 100 |
|---|---|---|---|---|---|---|---|---|
| `db` | 13.92 | 13.57 | 11.40 | 2.87 | −15.33 | −39.34 | −64.79 | −90.46 |
| `phase` (°) | −10.5 | −27.8 | −69 | −139.4 | −207.9 | −245.5 | −260.8 | −266.6 |

Il guadagno statico è 5 (13,98 dB); la fase finale è −270° (tre poli). L'uscita `margins` è `{ gm: 6.02, wcg: 3.317, pm: 25.43, wcp: 2.349 }`. Con i 400 punti predefiniti `w` va da `0.1` a `100`.

### 2. Un ritardo

Un [Ritardo](ctl.delay) di 0,5 s dopo `1/(s+1)` lascia il modulo uguale a quello senza ritardo e fa scendere la fase molto in fretta: a 100 rad/s la fase è −2954,2°: −89,4° del polo e −2864,8° del ritardo (`100·0,5 = 50` rad). Il margine di guadagno risulta `11.61` dB a `3.673` rad/s.

```
[Funzione di trasferimento] sistema ──▶ sistema [Ritardo] sistema ──▶ sistema [Risposta in frequenza (Bode)]
```

### 3. Una banda a scelta

Con **Frequenza più bassa** 1, **più alta** 100 e 8 punti, `w` vale `1, 1.931, 3.728, 7.197, 13.89, 26.83, 51.79, 100`.

## Errori

| Messaggio | Quando |
|---|---|
| Il sistema deve essere un sistema (da un blocco Funzione di trasferimento, Zeri e poli o Spazio degli stati) | L'ingresso non è un sistema: né un oggetto con `num` e `den`, né un numero, né un testo JSON che lo contiene. |
| Il sistema ha coefficienti che non sono numeri | `num` o `den` contengono un valore non numerico. |
| Il denominatore è zero | Il denominatore del sistema è il polinomio nullo. |
| Il tempo di campionamento deve essere 0 (continuo) o positivo | `Ts` del sistema è negativo. |
| Il ritardo deve essere positivo o zero | Il ritardo del sistema è negativo. |

## Vedi anche

- [Diagramma di Bode](ctlc.bode), [Diagramma di Nyquist](ctlc.nyquist) e [Carta di Nichols](ctlc.nichols) per disegnare la risposta
- [Margini di stabilità](ctl.margins) per avere solo i margini
- [Poli e zeri](ctl.poles) e [Luogo delle radici](ctl.rlocus) per la stessa analisi nel piano complesso
- [Funzione di trasferimento](ctl.tf), [Retroazione](ctl.feedback) e [Ritardo](ctl.delay) per costruire il sistema
- [Controlli automatici](logicstudio-control), tutti i blocchi del pacchetto
- [Come funziona un blocco](ide/blocks)
