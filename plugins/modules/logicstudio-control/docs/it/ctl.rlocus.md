# Luogo delle radici

`ctl.rlocus` · Controlli automatici · [Controlli automatici](logicstudio-control) · versione 1

Mostra **come si muovono i poli dell'anello chiuso** quando il guadagno `k` cresce da 0 verso l'infinito. Dato il sistema d'anello aperto `G(s)`, segue le radici di `1 + k·G(s) = 0`: partono dai poli di `G` (per `k = 0`) e finiscono sugli zeri (o vanno all'infinito). Il risultato si disegna con il grafico [Luogo delle radici](ctlc.rlocus). Se si dà un guadagno `k`, il blocco dà anche i poli dell'anello chiuso a quel guadagno.

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **sistema** (`system`) | oggetto | Il sistema d'anello aperto `G(s)` (un blocco modello o una connessione). Un numero semplice è un guadagno statico. Se arriva un valore vuoto, il blocco non manda niente. |
| **guadagno k** (`k`) | numero | Un guadagno `k` (da 0 in su) di cui si vogliono i poli. Nascosta di serie: si mostra con l'occhio nelle Proprietà. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **luogo** (`locus`) | oggetto | `{ kind: 'locus', branches, gains, poles, zeros, Ts }`. `branches` è una lista di **rami**, uno per ogni polo di `G`; ogni ramo è la lista dei punti `{ re, im }` di quella radice, uno per ogni valore di `gains`. `gains` sono i valori di `k` (il primo è sempre 0, poi crescono). `poles` e `zeros` sono i poli e gli zeri di `G`; `Ts` il tempo di campionamento. Si collega al grafico [Luogo delle radici](ctlc.rlocus). |
| **poli ad anello chiuso a k** (`poles`) | lista | Solo se `k` ha un valore: i poli dell'anello chiuso a quel guadagno, come lista di `{ re, im }` (12 cifre significative). Nascosta di serie. |
| **stabile a k** (`stable`) | sì/no | Solo se `k` ha un valore: `true` se tutti quei poli sono stabili (parte reale minore di 0 nel continuo, modulo minore di 1 nel discreto, senza tolleranza). Nascosta di serie. |

## Impostazioni

| Impostazione | Valori | Predefinito | Cosa fa |
|---|---|---|---|
| **Guadagno più grande** (`kmax`) | 0 o più | 0 | Il valore più alto di `k` nel luogo. Con 0 è scelto in automatico. |
| **Punti** (`points`) | da 20 a 2000 | 300 | Quanti valori di `k` calcolare. Un valore fuori dall'intervallo è portato nell'intervallo. |

## Come funziona

- Per ogni `k` si calcolano le radici di `den + k·num` e si assegnano ai rami **in continuità** con i punti precedenti (le coppie più vicine per prime). Un ramo che sparisce (la radice va all'infinito) può avere `NaN` nei punti restanti.
- Le `gains` sono `0` e poi `points` valori **logaritmici** da `kmax·10⁻⁶` a `kmax`. Dove una radice salta di più del 3 % della «taglia» della mappa tra un punto e l'altro, si aggiungono punti intermedi (fino a 12 bisezioni per passo, al massimo 6000 punti in più): per questo `gains` ha di solito **più** valori di `points` (con 300 punti, 485 per l'esempio qui sotto). La taglia è la distanza più grande di un polo o uno zero dall'origine, ma almeno 1.
- **`kmax` automatico.** Si prende un punto lontano `s₀ = R·(−0,7 + 0,7j)`, con `R = 5 × taglia`, e `kmax = 10·|den(s₀)| / |num(s₀)|`: il guadagno al quale, lontano dall'origine, `|k·G| = 1`, moltiplicato per 10. Se il risultato non è un numero positivo, `kmax = 1000`.
- Un **ritardo** nel sistema è sostituito da un'approssimazione di Padé di ordine **3** (fisso).
- **La porta `k`.** Il luogo è ricalcolato ogni volta che cambia il sistema (o un'impostazione). Quando il blocco è attivato **solo dalla porta `k`** il luogo **non è ricalcolato**: escono solo `poles` e `stable`. Così un cursore collegato a `k` è veloce e il grafico non ridisegna il luogo. Con `k` collegato e un nuovo sistema, escono tutte e tre le uscite.

## Un po' di teoria

Con retroazione negativa e guadagno `k` sul ramo diretto, i poli dell'anello chiuso sono le radici di `1 + k·G(s) = 0`, cioè `den(s) + k·num(s) = 0`. Il **luogo delle radici** (in MATLAB `rlocus`) è l'insieme di queste radici per `k ≥ 0`. Regole utili:

- ci sono tanti rami quanti i poli (`n`); `m` di essi finiscono sugli zeri, gli altri `n − m` vanno all'infinito lungo **asintoti** con angoli `(2q+1)·180°/(n − m)`, che partono dal punto `σ = (Σpoli − Σzeri)/(n − m)` sull'asse reale;
- sull'asse reale il luogo occupa i tratti con un numero **dispari** di poli e zeri alla destra;
- i rami si staccano dall'asse reale nei punti di **distacco**, dove `dk/ds = 0`;
- si passa all'instabilità dove il luogo attraversa l'asse immaginario: lì si legge il guadagno critico.

Il luogo mostra a colpo d'occhio come cambiano smorzamento e velocità della risposta con il guadagno.

## Esempi

### 1. Tre poli: `1/(s(s+2)(s+4))`

```
[Funzione di trasferimento] sistema ──▶ sistema [Luogo delle radici] luogo ──▶ luogo (Luogo delle radici) [Luogo delle radici (grafico)]
```

Il luogo ha 3 rami che partono da `0`, `−2` e `−4` (`poles` del luogo). Con `kmax` automatico (circa `62810`) e 300 punti, `gains` ha 485 valori. Gli asintoti partono da `σ = −2` con angoli ±60° e 180°. I due rami che partono da `0` e `−2` si staccano dall'asse reale a `s ≈ −0,845` (con `k ≈ 3,08`) e vanno verso destra; passano l'asse immaginario a `k = 48`. Il passaggio si vede dalla porta `k`:

| `k` | poli dell'anello chiuso | `stable` |
|---|---|---|
| 10 | `−4.761`, `−0.6196 ± 1.3102j` | `true` |
| 48 | `−6`, `0 ± 2.828j` | `false` (due poli sull'asse immaginario) |
| 100 | `−6.929`, `0.4643 ± 3.7706j` | `false` |

Per `k = 48` il denominatore dell'anello chiuso è `s³ + 6s² + 8s + 48`, con radici `−6` e `±j√8 = ±2,83j`: il guadagno critico `k = 6 × 8` (criterio di Routh).

### 2. Scegliere `k` sul grafico

Il grafico [Luogo delle radici](ctlc.rlocus) ha un'uscita **guadagno k scelto**: si clicca un punto del luogo e quella porta manda il suo `k`. Collegata alla porta `k` del blocco, dà i poli di quell'anello chiuso senza ricalcolare il luogo.

```
[Luogo delle radici (grafico)] guadagno k scelto ──▶ guadagno k [Luogo delle radici] poli ad anello chiuso a k ──▶ valore [Valore]
```

### 3. Un cursore per `k`

Un cursore (vedi [Cursore](ui.slider)) collegato sia alla porta `k` del blocco sia alla porta **guadagno k (i suoi poli sono segnati)** del grafico: il grafico segna con un quadrato i poli a quel guadagno e il blocco manda `poles` e `stable`.

## Errori

| Messaggio | Quando |
|---|---|
| Il luogo delle radici vuole un sistema proprio | Il numeratore ha grado più alto del denominatore (si controlla solo quando il luogo è ricalcolato). |
| k non è un numero | Il valore di `k` non è un numero. |
| Il sistema deve essere un sistema (da un blocco Funzione di trasferimento, Zeri e poli o Spazio degli stati) | L'ingresso non è un sistema. |
| Il sistema ha coefficienti che non sono numeri | `num` o `den` contengono un valore non numerico. |
| Il denominatore è zero | Il denominatore del sistema è il polinomio nullo. |

## Vedi anche

- [Luogo delle radici](ctlc.rlocus), il grafico che disegna il luogo
- [Poli e zeri](ctl.poles) per i poli e gli zeri di un sistema
- [Retroazione](ctl.feedback) per chiudere davvero l'anello con un guadagno
- [Margini di stabilità](ctl.margins) per la stessa domanda nel dominio della frequenza
- [Funzione di trasferimento](ctl.tf), [Zeri, poli e guadagno](ctl.zpk) per costruire il sistema
- [Controlli automatici](logicstudio-control), tutti i blocchi del pacchetto
- [Come funziona un blocco](ide/blocks)
