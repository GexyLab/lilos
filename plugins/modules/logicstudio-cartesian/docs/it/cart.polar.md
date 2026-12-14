# Grafico polare

`cart.polar` · Grafici · [Grafici cartesiani](logicstudio-cartesian) · versione 1

Dei **valori secondo la direzione**: ogni valore è la distanza dal centro, lungo un angolo. Va bene per i **diagrammi di radiazione** di antenne, schiere di microfoni, altoparlanti e sonar (in dB), il vento secondo la direzione, le vibrazioni secondo l'angolo di un albero. Può segnare la **larghezza a −3 dB** del lobo principale e il **lobo laterale** più alto.

## Proprietà

| Proprietà | Valori | Predefinito | Descrizione |
|---|---|---|---|
| **Titolo** (`label`) | testo (traducibile) | vuoto | Scritto sopra il grafico; dà anche il nome ai file PNG e CSV. |
| **Altezza (px)** (`height`) | da 60 a 2000 | 320 | L'altezza del disegno. |
| **Legenda** (`legend`) | sì/no | sì | Mostra la legenda. |
| **Pulsanti vista tabella, PNG e CSV** (`tools`) | sì/no | sì | I tre pulsanti in alto a destra. Nell'editor della finestra non si vedono. |
| **Angoli dei dati in** (`angleUnit`) | Gradi, Radianti | Gradi | L'unità degli angoli nei dati (sul grafico sono sempre gradi). |
| **Dove sta 0°** (`zero`) | Dai dati (altrimenti a destra), A destra (matematica), In alto (antenne, bussola) | Dai dati | **Dai dati**: se i dati lo dicono (come il diagramma di un array: in alto) si fa come dicono, altrimenti 0° è a destra. |
| **Gli angoli crescono** (`direction`) | Dai dati (altrimenti antiorario), In senso antiorario, In senso orario | Dai dati | Come sopra: i dati possono dire «orario»; altrimenti antiorario. |
| **Angoli mostrati** (`span`) | Tutto il giro (360°), Metà davanti (da −90° a 90°) | Tutto il giro | Metà davanti: solo da −90° a 90° attorno allo 0 (il davanti di un'antenna); gli altri punti non si disegnano. |
| **Distanza dal centro** (`rScale`) | Dai dati (dB se i dati sono { angle, db }), Lineare (il valore), Decibel | Dai dati | **Dai dati**: dB se i dati sono `{ angle, db }`, altrimenti lineare. Lineare: la distanza è il valore. Decibel: i valori sono dB e il centro è il minimo scelto sotto. |
| **I valori sono** (`dbFrom`) | Già in dB, Ampiezze (20 log₁₀), Potenze (10 log₁₀) | Già in dB | Se la scala è in dB: come trasformare i valori in dB. Attivo solo con la scala Decibel o Dai dati. |
| **dB al centro** (`floor`) | numero minore o uguale a 0 | −40 | Il valore in dB del centro del grafico. Attivo solo con la scala Decibel o Dai dati. |
| **Valore al centro (vuoto: 0)** (`rMin`) | numero | vuoto | Con la scala lineare: il valore del centro. Attivo solo con la scala Lineare o Dai dati. |
| **Valore al bordo (vuoto: il più grande)** (`rMax`) | numero | vuoto | Il valore del cerchio esterno (in dB: il massimo arrotondato per eccesso ai 10 dB, se vuoto). |
| **Il valore più grande diventa 0 dB (o 1)** (`normalize`) | sì/no | no | Divide ogni serie per il suo massimo: 0 dB in cima (o 1 in lineare). |
| **Pieno** (`fill`) | sì/no | no | Riempie, tenue, la figura di ogni serie. |
| **Punti** (`markers`) | Quando sono pochi, Sempre, Mai | Quando sono pochi | Un puntino su ogni valore; «quando sono pochi»: fino a 40 per serie. |
| **Mostra la larghezza a −3 dB del lobo principale** (`beamwidth`) | sì/no | no | Due raggi tratteggiati e il numero in gradi a destra (per la prima serie). |
| **Mostra il lobo laterale più alto** (`sidelobe`) | sì/no | no | Un punto sul lobo laterale più alto, con il suo livello rispetto al principale e il suo angolo (per la prima serie). |
| **Unità dei valori** (`unit`) | testo | vuoto | Dopo i valori nel riquadro (in dB c'è «dB»). |
| **Decimali** (`decimals`) | da 0 a 10 | vuoto | Cifre dopo la virgola nel riquadro. |

## Porte del suo oggetto nello schema

### Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **serie { angle, value } (tutte)** (`data`) | qualsiasi | Sostituisce tutte le serie: una serie, una lista (anche `{ name, data }`) o un oggetto nome → serie; vale anche un testo JSON. |
| una porta per ogni **serie** (ingressi aggiunti, fino a 8) | qualsiasi | Una serie; il nome della porta è il nome nella legenda. Il testo vuoto la toglie. |
| **pulisci** (`clear`) | impulso | Toglie tutti i dati. |
| **vista intera** (`whole`) | impulso | Nascosta di serie. |
| **abilitato** (`enabled`), **visibile** (`visible`) | sì/no | `false` lo spegne o lo nasconde. |

### Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **punto scelto** (`picked`) | oggetto | Il punto più vicino al clic (entro 16 pixel): `angle` (in gradi, tra −180 e 180), `value` (il valore come l'hai mandato, non in dB) e `series`. |

## Cosa mandare al grafico

Una serie è una lista di angoli e di valori, in una di queste forme:

- `{ "angle": [...], "value": [...] }` (anche `theta` e `r`, `angles` e `values`);
- `{ "angle": [...], "db": [...] }`: valori già in dB; dice anche al grafico di usare i dB;
- `[{ "angle": 0, "value": 1 }, …]`;
- `[[angolo, valore], …]`.

I dati possono dire anche **come si disegnano**, con `zero` (`"top"` o `"right"`) e `direction` (`"cw"` o `"ccw"`). Con le proprietà **Dove sta 0°**, **Gli angoli crescono** e **Distanza dal centro** su **Dai dati** (il predefinito) il grafico fa quello che dicono i dati della **prima serie**: [Diagramma di un array (beamforming)](sig.arrayPattern) del pacchetto [Segnali](logicstudio-signals) manda `{ angle, db, zero: "top", direction: "cw" }`, e il grafico diventa da solo quello di un'antenna, in dB, con lo 0° in alto e gli angoli in senso orario. Se i dati non dicono niente: 0° a destra, in senso antiorario, scala lineare. Scegliendo un valore nelle Proprietà, vince quello.

Quale blocco va a questo grafico:

| Blocco | Uscita |
|---|---|
| [Diagramma di un array (beamforming)](sig.arrayPattern) (`logicstudio-signals`) | **diagramma (per il Grafico polare)** (`pattern`) |

## Come funziona

- **Angoli.** Sono portati tra −180° e 180° (con 0° dove hai detto); i punti sono uniti in ordine di angolo, e la figura si chiude da sola se i punti fanno tutto il giro.
- **Distanza.** In dB: dal valore **dB al centro** al massimo arrotondato per eccesso ai 10 dB (o a **Valore al bordo**); un valore −∞ sta al centro. In lineare: da **Valore al centro** (0, o il minimo se è negativo) a **Valore al bordo** (o il massimo, arrotondato).
- **Larghezza a −3 dB.** Intorno al valore più grande della prima serie: l'ampiezza dell'angolo in cui il valore resta entro 3 dB dal massimo (in lineare: entro 1/√2 del massimo). Due raggi tratteggiati rossi la marcano.
- **Lobo laterale.** Il punto più alto fuori dal lobo principale (che finisce al primo minimo da ogni lato) e più basso di lui, relativo al massimo: in dB la differenza, in lineare il rapporto; con il suo angolo. Un lobo alto quanto il principale (un lobo di griglia) conta come principale.
- **Riquadro.** Passando vicino a un punto (entro 16 pixel): l'angolo in gradi e il valore (in dB, o con l'unità).

## Come si legge

La distanza dal centro dice **quanto** in quella direzione. Un diagramma d'antenna ha un lobo principale (dove punta) e lobi laterali (perdite verso altre direzioni): più il lobo principale è stretto, più l'antenna è direttiva, e più i lobi laterali sono bassi (in dB sotto il principale), meglio si evitano le interferenze. Per un vento o una vibrazione, una figura allungata dice da dove arriva di più.

## Esempi

### 1. Il diagramma di una schiera di antenne

```
[Diagramma di un array (beamforming)] diagramma (per il Grafico polare) ──▶ dati [Grafico polare]
```

Con **Mostra la larghezza a −3 dB** e **Mostra il lobo laterale più alto** acceso il grafico scrive anche la larghezza del fascio e il livello del primo lobo laterale.

### 2. Due diagrammi a confronto

Premi **Aggiungi ingresso** due volte («8 elementi» e «16 elementi»):

```
[Diagramma di un array: 8 elementi] diagramma ──▶ 8 elementi [Grafico polare]
[Diagramma di un array: 16 elementi] diagramma ──▶ 16 elementi [Grafico polare]
```

Marcatura e larghezza si riferiscono alla prima.

## Accessibilità e tastiera

**Tab** per raggiungerlo. Il riquadro e il punto scelto si usano con il mouse. **Mostra come tabella**: serie, angolo (in gradi o radianti, come i dati) e valore; PNG e CSV hanno gli stessi dati. Su un lilOS più vecchio il grafico dice «Serve lilOS 1.67.0 o successivo».

## Vedi anche

- [Diagramma di un array (beamforming)](sig.arrayPattern) del pacchetto [Segnali](logicstudio-signals)
- [Piano cartesiano](cart.plane) e [Curve di livello](cart.contour)
- [Grafici cartesiani](logicstudio-cartesian)
