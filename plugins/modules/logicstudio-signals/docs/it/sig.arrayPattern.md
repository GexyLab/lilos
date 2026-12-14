# Diagramma di un array (beamforming)

`sig.arrayPattern` · Segnali · [Segnali](logicstudio-signals) · versione 1

Calcola il **diagramma di radiazione** di una schiera lineare di antenne o microfoni (un *array* di N elementi in fila, a distanza uguale): quanta potenza arriva da ogni direzione, con il fascio puntato dove vuoi. Dà la curva per il [Grafico polare](cart.polar), la **larghezza del fascio a −3 dB** e il **lobo laterale più alto**.

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **angolo di puntamento (°)** (`steer`) | numero | Dove puntare il fascio, da −90° a 90° (0° è di fronte all'array). Se non è collegato vale l'impostazione **Angolo di puntamento**. Il blocco aspetta se è collegato ma non è ancora arrivato niente. |
| **pesi (vuoto: la rastremazione)** (`weights`) | lista | I pesi (le ampiezze) dei singoli elementi, da 2 a 256 numeri. Se c'è, **sostituisce** la **Rastremazione** e anche il numero **Elementi** (gli elementi sono tanti quanti i pesi). Nascosta di serie: si mostra con l'occhio nelle Proprietà. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **diagramma (per il Grafico polare)** (`pattern`) | oggetto | Il diagramma: `{ kind: 'pattern', angle, db, zero: 'top', direction: 'cw', elements, spacing, steer }`. `angle` sono gli angoli in gradi, da −180° a 180° (un passo come **Passo dell'angolo**), e `db` il livello in dB di ogni angolo rispetto al massimo (0 dB al centro del fascio). `zero: 'top'` e `direction: 'cw'` dicono al grafico che 0° sta in alto e gli angoli crescono in senso orario (l'uso delle antenne). Si collega a [Grafico polare](cart.polar), che legge da solo `zero`, `direction` e che i valori sono in dB. |
| **larghezza a −3 dB (°)** (`beamwidth`) | numero | L'apertura del fascio principale a metà potenza (−3 dB), in gradi, calcolata nella metà davanti (da −90° a 90°). `null` se il fascio arriva al bordo (±90°). |
| **lobo laterale più alto (dB)** (`sidelobe`) | numero | Il più alto dei lobi laterali davanti all'array, in dB rispetto al lobo principale (un numero negativo: −13 dB è un lobo 13 dB più basso). Vicino a 0 se ci sono lobi di reticolo (la distanza è maggiore di mezza lunghezza d'onda, vedi sotto); `null` se non ce ne sono (per esempio con 2 elementi). |
| **pesi** (`weights`) | lista | I pesi usati, uno per elemento (arrotondati a 12 cifre significative). Nascosta di serie: si mostra con l'occhio nelle Proprietà. |
| **Exception** (`error`) | oggetto | L'errore del blocco, con uno dei messaggi della sezione **Errori**. Nascosta di serie: si mostra con l'occhio nelle Proprietà. |

## Impostazioni

| Impostazione | Valori | Predefinito | Cosa fa |
|---|---|---|---|
| **Elementi (N)** (`elements`) | intero da 2 a 256 | 8 | Quanti elementi ha l'array. Non conta se l'ingresso **pesi** è collegato. |
| **Distanza (lunghezze d'onda, d/λ)** (`spacing`) | numero da 0.05 a 10 | 0.5 | La distanza tra due elementi vicini, in lunghezze d'onda. Mezza lunghezza d'onda (0.5) è il valore classico. |
| **Angolo di puntamento (°, se steer non è collegato)** (`steer`) | numero da −90 a 90 | 0 | Dove puntare il fascio (da 0°, di fronte, a ±90°, lungo l'array). |
| **Rastremazione (pesi degli elementi)** (`taper`) | Uniforme (nessuna) / Hann / Hamming / Blackman / Kaiser / Dolph–Chebyshev (lobi laterali tutti a un livello) | Uniforme (nessuna) | Come pesare gli elementi: una rastremazione (finestra) abbassa i lobi laterali e allarga il fascio. |
| **β di Kaiser** (`beta`) | da 0 a 50 | 8.6 | Si vede solo con **Kaiser**. |
| **Lobi laterali (dB sotto il principale)** (`sll`) | da 10 a 120 | 30 | Si vede solo con **Dolph–Chebyshev**: a quanti dB sotto il lobo principale stanno tutti i lobi laterali. |
| **Elemento** (`element`) | Isotropo (uguale in tutte le direzioni) / Coseno (solo davanti) | Isotropo | Il diagramma del singolo elemento, che si moltiplica a quello dell'array. **Coseno** vale `cos θ` davanti e 0 dietro. |
| **Passo dell'angolo** (`step`) | da 0.05 a 5 (gradi) | 0.5 | Ogni quanti gradi un punto della curva (0.5 dà 721 punti). |
| **dB più basso** (`floor`) | da −300 a −10 | −100 | I livelli sotto questo valore sono portati a questo valore (per non avere −∞ nei nulli). |

## Come funziona

Il blocco aspetta di avere un valore su tutti gli ingressi collegati; con niente collegato calcola una volta all'avvio dello schema con le impostazioni.

- Gli angoli sono misurati **dalla direzione di fronte** all'array (0° = davanti, ±90° = lungo la fila). Il puntamento va da −90° a 90°.
- Il diagramma è `|Σ wₙ · e^(j·2π·d/λ·(n − centro)·(sin θ − sin θ₀))|`, normalizzato al suo massimo e in dB (20·log₁₀), dove `wₙ` sono i pesi, `d/λ` la distanza e `θ₀` l'angolo di puntamento.
- Un array isotropo non distingue il davanti dal dietro: la curva è simmetrica (lo specchio). Per questo **larghezza** e **lobo laterale** si misurano solo nella metà davanti, da −90° a 90°. Con l'elemento **Coseno** dietro non arriva niente.
- La **rastremazione** pesa gli elementi: le finestre sono simmetriche, e quelle che finiscono a zero ai bordi (Hann, Blackman) lasciano di fatto fuori i due elementi estremi. **Dolph–Chebyshev** mette tutti i lobi laterali allo stesso livello **Lobi laterali** (30 dB dà proprio −30 dB) con il fascio più stretto possibile per quel livello.
- **Larghezza a −3 dB**: l'angolo tra i due punti a −3 dB del lobo principale, interpolati tra i punti della curva.
- **Lobo laterale più alto**: il massimo locale più alto fuori dal lobo principale (tra i suoi due primi nulli), davanti all'array, in dB.
- Se la **distanza è maggiore di mezza lunghezza d'onda** compaiono **lobi di reticolo** (*grating lobes*): altri lobi alti quanto il principale, che puntano in direzioni sbagliate. In questo caso il lobo laterale è circa 0 dB. Con una distanza di una lunghezza d'onda (o con il puntamento a ±90°) il fascio arriva al bordo e la larghezza è `null`.
- Il fascio si allarga puntando di lato: con 8 elementi a mezza lunghezza d'onda la larghezza è 12.8° a 0° e 28.8° a 60°.

## Esempi

### 1. Otto elementi a mezza lunghezza d'onda

Le impostazioni di serie (8 elementi, 0.5, puntamento 0°, uniforme):

```
[Diagramma di un array (beamforming)] diagramma ──▶ dati [Grafico polare]
```

**larghezza a −3 dB** è `12.77` gradi e **lobo laterale più alto** `−12.8` dB. Nel [Grafico polare](cart.polar) il fascio punta in alto; per vedere solo la metà davanti scegli **Angoli mostrati: Metà davanti**.

### 2. Un fascio puntato di lato

**Angolo di puntamento** 30°: il fascio è a 30° e la larghezza è `14.8` gradi; i lobi laterali restano a −12.8 dB.

```
[Costante · Variabile: 30] ──▶ angolo di puntamento [Diagramma di un array (beamforming)] diagramma ──▶ dati [Grafico polare]
```

### 3. Abbassare i lobi laterali

Con 8 elementi e mezza lunghezza d'onda:

| Rastremazione | Larghezza a −3 dB | Lobo laterale più alto |
|---|---|---|
| Uniforme | 12.8° | −12.8 dB |
| Hamming | 20.4° | −33.6 dB |
| Dolph–Chebyshev 30 dB | 16.4° | −30.0 dB |
| Dolph–Chebyshev 40 dB | 18.1° | −40.0 dB |

I lobi laterali più bassi costano un fascio più largo; Dolph–Chebyshev è il compromesso migliore per un livello dato.

### 4. Pesi scelti a mano

Collega all'ingresso **pesi** la lista `[1, 1, 1, 1]`: l'array ha 4 elementi (a prescindere da **Elementi**), la larghezza è `26.3` gradi e il lobo laterale `−11.3` dB.

### 5. Lobi di reticolo

**Distanza** 1.5: il lobo laterale più alto è circa `0` dB, cioè ci sono lobi alti quanto il principale (a ±42° circa).

## Errori

| Messaggio | Quando |
|---|---|
| Elementi: da 2 a 256 | **Elementi** non è un intero tra 2 e 256. |
| Distanza: più di 0 e al massimo 10 lunghezze d'onda | **Distanza** non sta tra 0 (escluso) e 10. |
| Angolo di puntamento: da −90° a 90° | Il puntamento (ingresso o impostazione) non sta tra −90 e 90. |
| I pesi: il valore N non è un numero | Il peso N (da 1) non è un numero. |
| Pesi: al massimo 256 elementi | Più di 256 pesi. |
| Pesi: servono almeno 2 elementi | Meno di 2 pesi. |
| Passo dell'angolo: da 0,05° a 5° | **Passo dell'angolo** fuori da 0.05 … 5. |

## Vedi anche

- [Grafico polare](cart.polar) per disegnare il diagramma
- [Finestra (scipy.signal.get_window)](sig.window) per le finestre Hann, Hamming, Blackman e Kaiser
- [FFT (np.fft.fft)](sig.fft) per lo spettro: le stesse finestre abbassano i lobi laterali anche lì
- [Segnali](logicstudio-signals), tutti i blocchi del pacchetto
- [Come funziona un blocco](ide/blocks)
