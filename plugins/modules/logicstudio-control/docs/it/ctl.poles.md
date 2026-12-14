# Poli e zeri

`ctl.poles` · Controlli automatici · [Controlli automatici](logicstudio-control) · versione 1

Trova i **poli** e gli **zeri** di un sistema, il **guadagno statico** e dice se il sistema è **stabile**. Per ogni polo dà anche lo smorzamento `ζ` e la pulsazione naturale `ωn`. L'uscita `roots` va dritta alla [Mappa di poli e zeri](ctlc.pzmap).

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **sistema** (`system`) | oggetto | Il sistema (un blocco modello o una connessione). Un numero semplice è un guadagno statico. Se arriva un valore vuoto, il blocco non manda niente. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **poli e zeri (mappa)** (`roots`) | oggetto | `{ kind: 'roots', poles, zeros, Ts }`: `poles` e `zeros` sono liste di `{ re, im }`, `Ts` è il tempo di campionamento (0 per un sistema continuo). Si collega alla [Mappa di poli e zeri](ctlc.pzmap). |
| **poli** (`poles`) | lista | I poli come lista di `{ re, im }`, arrotondati a 12 cifre significative. Nascosta di serie: si mostra con l'occhio nelle Proprietà. |
| **zeri** (`zeros`) | lista | Gli zeri, nello stesso formato. Nascosta di serie. |
| **smorzamento dei poli** (`damping`) | lista | Per ogni polo `{ re, im, zeta, wn }`: lo smorzamento `ζ` e la pulsazione naturale `ωn` (rad/s). Nascosta di serie. |
| **guadagno statico** (`dcGain`) | numero | Il valore di `H` a frequenza 0 (`s = 0`, o `z = 1` per un sistema discreto). Nascosta di serie. |
| **stabile** (`stable`) | sì/no | `true` se tutti i poli sono stabili. |

## Impostazioni

Il blocco non ha impostazioni.

## Come funziona

- I poli sono le radici del denominatore, gli zeri quelle del numeratore (calcolate numericamente; una coppia complessa è sempre data con i suoi due coniugati). Il ritardo puro non ha poli né zeri: non compare.
- **Smorzamento.** Per un polo `p` continuo, `ωn = |p|` e `ζ = −Re(p)/|p|`. Per un polo discreto `z` si passa prima al piano `s` equivalente: `s = ln(z)/Ts`, poi si calcola come sopra. Un polo con `ζ > 0` è smorzato; con `ζ < 0` cresce. Un polo nell'origine ha `ωn = 0` e `ζ = −1` (un valore convenzionale).
- **Stabile** vuol dire parte reale minore di −10⁻¹⁰ nel continuo, modulo minore di `1 − 10⁻¹⁰` nel discreto. Un polo nell'origine (un integratore) o sull'asse immaginario **non** è stabile.
- **Guadagno statico** `numeratore(0)/denominatore(0)`; se il denominatore vale 0 (un integratore) il risultato è `Infinity` (con il segno del numeratore), o un non-numero se anche il numeratore vale 0.

## Un po' di teoria

I **poli** sono le pulsazioni naturali del sistema: ogni polo `p` dà un modo di risposta `e^(pt)`. La **parte reale** dice la velocità: negativa, il modo si spegne (tempo di assestamento circa `4/|Re p|`); positiva, cresce. La **parte immaginaria** dice l'oscillazione. Un sistema è stabile (BIBO) se **tutti** i poli stanno nel semipiano sinistro (`Re < 0`), o dentro il cerchio unitario per un sistema discreto.

Gli **zeri** sono le pulsazioni che il sistema blocca: non cambiano la stabilità, ma cambiano la forma della risposta. Per una coppia complessa di poli, `ζ = cos φ` dove `φ` è l'angolo dall'asse reale negativo, e la sovraelongazione al gradino di un sistema del secondo ordine vale `100·exp(−πζ/√(1−ζ²)) %`. In MATLAB: `pole`, `zero`, `pzmap`, `damp`, `dcgain`, `isstable`.

## Esempi

### 1. Un sistema del secondo ordine

```
[Funzione di trasferimento] sistema ──▶ sistema [Poli e zeri] poli e zeri (mappa) ──▶ poli e zeri (Poli e zeri) [Mappa di poli e zeri]
```

Con `4/(s^2 + 1.2 s + 4)`: i poli sono `−0.6 ± 1.908j`; `zeta = 0.3` e `wn = 2` per tutti e due; `dcGain = 1`; `stable = true`.

### 2. Un integratore con uno zero

Con `(s+1)/(s(s+2))`: poli `−2` e `0`, zero `−1`. Il polo `0` ha `zeta = −1` e `wn = 0`; `dcGain = Infinity`; `stable = false`.

### 3. Un sistema discreto

Un [Discretizza (c2d)](ctl.c2d) di `1/(s+1)` con `Ts = 0.5` e metodo ZOH dà `0.3935/(z − 0.6065)`: polo `0.6065` (dentro il cerchio unitario), `wn = 1`, `zeta = 1`, `stable = true`, `Ts = 0.5` nell'oggetto `roots`.

## Errori

| Messaggio | Quando |
|---|---|
| Il sistema deve essere un sistema (da un blocco Funzione di trasferimento, Zeri e poli o Spazio degli stati) | L'ingresso non è un sistema. |
| Il sistema ha coefficienti che non sono numeri | `num` o `den` contengono un valore non numerico. |
| Il denominatore è zero | Il denominatore del sistema è il polinomio nullo. |

## Vedi anche

- [Mappa di poli e zeri](ctlc.pzmap) per disegnare poli e zeri
- [Luogo delle radici](ctl.rlocus) per vedere come si muovono i poli al variare del guadagno
- [Risposta al gradino](ctl.step) e [Caratteristiche della risposta al gradino](ctl.stepinfo) per l'effetto dei poli nel tempo
- [Funzione di trasferimento](ctl.tf), [Zeri, poli e guadagno](ctl.zpk) per costruire il sistema
- [Controlli automatici](logicstudio-control), tutti i blocchi del pacchetto
- [Come funziona un blocco](ide/blocks)
