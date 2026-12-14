# Caratteristiche della risposta al gradino

`ctl.stepinfo` · Controlli automatici · [Controlli automatici](logicstudio-control) · versione 1

Legge su una risposta al gradino i numeri che si usano per descriverla: **tempo di salita**, **sovraelongazione**, **tempo di assestamento**, picco, istante del picco e valore finale. Prende l'oggetto `{ t, y }` della [Risposta al gradino](ctl.step) (o di qualunque risposta nel tempo che parta da un valore e vada verso un altro).

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **risposta {t, y}** (`response`) | oggetto | Una risposta nel tempo `{ t, y }` (liste di tempi e valori della stessa lunghezza), per esempio dalla [Risposta al gradino](ctl.step). Anche un testo JSON. Se arriva un valore vuoto, il blocco non manda niente. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **tempo di salita (10–90 %)** (`riseTime`) | numero | Il tempo che la risposta impiega per passare dal 10 % al 90 % della variazione totale. `null` se non calcolabile. |
| **sovraelongazione (%)** (`overshoot`) | numero | Di quanto il picco supera il valore finale, in percentuale della variazione totale. 0 se non c'è. `null` se non calcolabile. |
| **tempo di assestamento** (`settlingTime`) | numero | Da quando in poi la risposta resta dentro la fascia attorno al valore finale. `null` se non calcolabile. |
| **picco** (`peak`) | numero | Il valore massimo (o minimo, per una risposta che scende) della risposta. Nascosta di serie: si mostra con l'occhio nelle Proprietà. |
| **istante del picco** (`peakTime`) | numero | Il tempo del picco. Nascosta di serie. |
| **valore finale** (`final`) | numero | L'**ultimo valore** della risposta. Nascosta di serie. |
| **tutto (oggetto)** (`info`) | oggetto | `{ riseTime, peak, peakTime, overshoot, undershoot, settlingTime, final }`: tutti i numeri sopra più `undershoot` (quanto la risposta va, in % di `Δ`, dalla parte opposta al gradino rispetto al valore iniziale; 0 se non succede). Nascosta di serie. |

## Impostazioni

| Impostazione | Valori | Predefinito | Cosa fa |
|---|---|---|---|
| **Fascia di assestamento (% del valore finale)** (`settle`) | da 0,1 a 50 | 2 | L'ampiezza della fascia attorno al valore finale per il tempo di assestamento, in percentuale. |

## Come funziona

Siano `y0` il primo valore, `yf` l'**ultimo** valore (il «valore finale») e `Δ = yf − y0` la variazione totale. Le misure sono relative a `Δ`, quindi valgono anche per una risposta che scende.

- **Valore finale** `final`: l'ultimo campione della risposta, **non** il valore a regime teorico. Per misure giuste la risposta deve essere abbastanza lunga da essere assestata (guarda il tempo finale della [Risposta al gradino](ctl.step)).
- **Picco** `peak` e `peakTime`: il campione più lontano da `y0` nella direzione del gradino (il primo, se ce ne sono di uguali).
- **Sovraelongazione** `overshoot`: `max(0, (picco − yf)/Δ · 100)` %.
- **Tempo di salita** `riseTime`: la differenza tra il primo istante in cui `(y − y0)/Δ` raggiunge 0,9 e il primo in cui raggiunge 0,1, con **interpolazione lineare** tra due campioni. `null` se non raggiunge 0,9.
- **Tempo di assestamento** `settlingTime`: l'istante (contato dall'inizio della risposta) del primo campione **dopo l'ultimo** che sta fuori dalla fascia `|y − yf| ≤ |Δ|·settle/100`. Se la risposta non esce mai dalla fascia, vale 0. Se anche l'ultimo campione è fuori dalla fascia, vale l'ultimo tempo.
- **`undershoot`** (nell'oggetto `info`): `−min((y − y0)/Δ) · 100`, almeno 0.
- Con meno di 2 campioni tutto è `null`. Se `Δ` è praticamente 0 (una risposta piatta) restano solo `final`, `peak` e `peakTime`; il resto è `null`.

La fascia è una percentuale di `Δ` (variazione totale): per un gradino che parte da 0 coincide con la percentuale del valore finale.

## Un po' di teoria

Le specifiche di un sistema di controllo si dicono quasi sempre sulla risposta al gradino (in MATLAB `stepinfo`):

- **tempo di salita** `tr`: quanto è veloce la risposta (10 %–90 %);
- **sovraelongazione** `Mp`: quanto supera il valore finale; è legata allo smorzamento. Per un sistema del secondo ordine `Mp = 100·exp(−πζ/√(1−ζ²)) %`: 37,2 % con ζ = 0,3; 4,6 % con ζ = 0,7;
- **tempo di assestamento** `ts`: da quando in poi l'errore resta sotto il 2 % (o il 5 %); per un secondo ordine è circa `4/(ζωn)` (al 2 %);
- **picco** `tp`: per un secondo ordine `π/ωd`, con `ωd = ωn√(1−ζ²)`.

## Esempi

### 1. Secondo ordine

```
[Funzione di trasferimento] sistema ──▶ sistema [Risposta al gradino] risposta ──▶ risposta {t, y} [Caratteristiche della risposta al gradino]
```

Con `4/(s^2 + 1.2 s + 4)` (ζ = 0,3, ωn = 2), impostazioni predefinite (tempo finale automatico 10 s, 500 punti): `riseTime = 0.6592`, `peak = 1.3723`, `peakTime = 1.6433`, `overshoot = 37.59`, `settlingTime = 5.671`, `final = 0.9974`, `undershoot = 0`. Il valore finale è `0.9974` e non `1` perché a 10 s la risposta non è ancora del tutto assestata: per questo la sovraelongazione viene 37,59 invece di 37,23. Con `tfinal` 30 s e 3001 punti: `final = 1`, `overshoot = 37.23`, `peakTime = 1.65`, `riseTime = 0.6607`, `settlingTime = 5.62`. Con **Fascia** 5 e le impostazioni predefinite, `settlingTime = 5.170`.

### 2. Anello chiuso con poco margine

Con retroazione unitaria su `30/((s+1)(s+2)(s+3))` (vedi [Retroazione](ctl.feedback)), che ha margine di fase 25° ([Margini di stabilità](ctl.margins)): `overshoot = 55.0` %, `riseTime = 0.5043`, `peak = 1.2910` a `peakTime = 1.4082`, `settlingTime = 9.031`, `final = 0.8329` (il valore teorico è `30/36 = 0,8333`).

### 3. Una risposta a mano

Con `t = [0, 1, 2, 3]` e `y = [0, 1, 1, 1]`: `riseTime = 0.8` (il livello 10 % è a 0,1 s e il 90 % a 0,9 s, per interpolazione), `peak = 1`, `peakTime = 1`, `overshoot = 0`, `settlingTime = 1`, `final = 1`.

## Errori

| Messaggio | Quando |
|---|---|
| La risposta deve essere un oggetto { t, y } (da Risposta al gradino) | L'ingresso non ha le liste `t` e `y`. |

Un testo che non è JSON valido dà un errore di lettura del JSON.

## Vedi anche

- [Risposta al gradino](ctl.step) per avere la risposta
- [Risposta nel tempo](ctlc.time), che segna da sé salita, picco e assestamento sul grafico
- [Poli e zeri](ctl.poles) per i poli che decidono sovraelongazione e velocità
- [Margini di stabilità](ctl.margins) per il legame tra margine di fase e sovraelongazione
- [Controlli automatici](logicstudio-control), tutti i blocchi del pacchetto
- [Come funziona un blocco](ide/blocks)
