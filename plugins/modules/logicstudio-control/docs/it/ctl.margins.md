# Margini di stabilità

`ctl.margins` · Controlli automatici · [Controlli automatici](logicstudio-control) · versione 1

Dice **quanto un anello è lontano dall'instabilità**. Dato il sistema d'anello aperto `L(s)`, calcola il **margine di guadagno** e il **margine di fase** e dice se l'anello chiuso con retroazione unitaria negativa è stabile. È la parte «solo numeri» del blocco [Risposta in frequenza (Bode)](ctl.response).

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **sistema** (`system`) | oggetto | Il sistema d'anello aperto (un blocco modello o una connessione, come per la [Risposta in frequenza](ctl.response)). Un numero semplice è un guadagno statico. Se arriva un valore vuoto, il blocco non manda niente. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **margine di guadagno (dB)** (`gm`) | numero | Di quanti dB si può aumentare il guadagno prima dell'instabilità. Vale `Infinity` (infinito) se la fase non attraversa mai −180°. |
| **margine di fase (°)** (`pm`) | numero | Di quanti gradi si può aggiungere ritardo di fase prima dell'instabilità. Vale `Infinity` se il modulo non attraversa mai 0 dB. |
| **attraversamento di fase (rad/s)** (`wcg`) | numero | La pulsazione dove la fase vale −180°. `null` se non c'è. Nascosta di serie: si mostra con l'occhio nelle Proprietà. |
| **attraversamento di guadagno (rad/s)** (`wcp`) | numero | La pulsazione dove il modulo vale 0 dB. `null` se non c'è. Nascosta di serie. |
| **anello chiuso stabile** (`stable`) | sì/no | `true` se tutti i poli dell'anello chiuso con retroazione unitaria negativa sono stabili. |

## Impostazioni

Il blocco non ha impostazioni.

## Come funziona

- I margini sono calcolati come nel blocco [Risposta in frequenza](ctl.response), su **2000 punti** con l'intervallo automatico, poi affinati sul sistema stesso. Il margine di guadagno è `−20·log10|L(jω)|` dove la fase attraversa −180° (più giri interi di 360°); il margine di fase è la fase più 180° dove il modulo attraversa 0 dB, portata tra −180° e 180°. Se ci sono più attraversamenti, vince quello con il margine più piccolo in valore assoluto.
- **`stable`** non guarda i margini: si forma l'anello chiuso `L/(1+L)` (con un ritardo, approssimato con Padé di ordine 6) e si controllano i poli. Nel continuo devono avere parte reale minore di −10⁻¹⁰, nel discreto modulo minore di `1 − 10⁻¹⁰`. Un polo nell'origine (o sul cerchio unitario) non è stabile.
- Un sistema discreto è analizzato fino a `π/Ts`; le pulsazioni sono comunque in rad/s.
- Margini positivi e anello chiuso stabile di solito vanno insieme, ma per un anello aperto instabile il segno dei margini non basta a dire se l'anello chiuso è stabile: per saperlo, guarda `stable`.

## Un po' di teoria

Con retroazione negativa unitaria l'anello chiuso diventa instabile quando `L(jω) = −1`, cioè modulo 1 (0 dB) e fase −180°. I margini misurano la distanza da quel punto critico:

- **margine di guadagno** `GM` (in MATLAB `margin`): il fattore per cui si può moltiplicare il guadagno prima di arrivare a −1, in dB. Se `GM = 6 dB`, il guadagno può raddoppiare.
- **margine di fase** `PM`: quanti gradi di fase in più si possono perdere (per esempio con un ritardo) alla pulsazione in cui il modulo è 1. Regola pratica: un margine di fase di 45°–60° dà una risposta ben smorzata; con 25° il sistema oscilla molto.

Un ritardo puro `τ` toglie `ω·τ` di fase, quindi toglie margine di fase: il ritardo massimo ammesso è circa `PM/ωcp` (con PM in radianti).

## Esempi

### 1. Tre poli reali

```
[Funzione di trasferimento] sistema ──▶ sistema [Margini di stabilità] margine di fase (°) ──▶ valore [Valore]
```

Con `30/((s+1)(s+2)(s+3))`: `gm = 6.02` dB, `wcg = 3.317` rad/s, `pm = 25.43` °, `wcp = 2.349` rad/s, `stable = true`. Il guadagno può raddoppiare (da 30 a 60) prima dell'instabilità. La risposta al gradino dell'anello chiuso ha una sovraelongazione del 55 % (vedi [Caratteristiche della risposta al gradino](ctl.stepinfo)).

### 2. Un integratore

Con `10/(s(s+1)(s+5))`: `gm = 9.54` dB a `2.236` rad/s, `pm = 25.39` ° a `1.227` rad/s. Con `1/(s(s+1))`: nessun attraversamento di −180°, quindi `gm = Infinity` e `wcg = null`; `pm = 51.83` ° a `0.786` rad/s.

### 3. Un sistema sempre sotto 0 dB

Con `1/(s+1)` il modulo non supera mai 1: `gm = Infinity`, `pm = Infinity`, `wcg` e `wcp` sono `null`, `stable = true`.

## Errori

| Messaggio | Quando |
|---|---|
| Il sistema deve essere un sistema (da un blocco Funzione di trasferimento, Zeri e poli o Spazio degli stati) | L'ingresso non è un sistema. |
| Il sistema ha coefficienti che non sono numeri | `num` o `den` contengono un valore non numerico. |
| Il denominatore è zero | Il denominatore del sistema è il polinomio nullo. |

## Vedi anche

- [Risposta in frequenza (Bode)](ctl.response) per la curva completa e le due uscite dei margini in un solo oggetto
- [Diagramma di Bode](ctlc.bode), che segna i margini sul grafico
- [Poli e zeri](ctl.poles) per i poli dell'anello chiuso (dopo una [Retroazione](ctl.feedback))
- [Controlli automatici](logicstudio-control), tutti i blocchi del pacchetto
- [Come funziona un blocco](ide/blocks)
