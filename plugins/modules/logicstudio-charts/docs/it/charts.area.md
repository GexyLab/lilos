# Aree

`charts.area` · Grafici · [Grafici](logicstudio-charts) · versione 1

Come [Linee](charts.line), con lo spazio tra la linea e lo zero colorato. Le aree si possono anche **impilare** (ogni serie sopra la precedente, per vedere il totale) o mostrare **al 100%** (ogni serie come parte del totale di quel punto).

## Proprietà

| Proprietà | Valori | Predefinito | Descrizione |
|---|---|---|---|
| **Titolo** | testo (traducibile) | vuoto | Scritto sopra il grafico; dà anche il nome ai file PNG e CSV. |
| **Altezza (px)** | da 20 a 2000 | 200 | L'altezza del disegno. |
| **Legenda** | sì/no | sì | Mostra la legenda (da due serie in su). |
| **Unità** | testo | vuoto | Sopra l'asse e dopo ogni valore. |
| **Decimali** | da 0 a 10 | vuoto | Cifre dopo la virgola nel riquadro e nella tabella. |
| **Minimo (vuoto: automatico)** | numero | vuoto | Il valore in fondo all'asse. |
| **Massimo (vuoto: automatico)** | numero | vuoto | Il valore in cima all'asse. |
| **Punti tenuti per serie** | da 10 a 100000 | 1000 | Oltre, va via il punto più vecchio (vale anche il limite dell'amministratore). |
| **Colori** | `standard`, `blue` | `standard` | 8 colori diversi, oppure 6 toni di blu. |
| **Pulsanti vista tabella, PNG e CSV** | sì/no | sì | I tre pulsanti in alto a destra. |
| **Scala dei valori** | Lineare, Logaritmica | Lineare | Vedi «Scala logaritmica» sotto. |
| **Etichette degli assi logaritmici** | Prefissi (1k, 10k), Potenze (10³) | Prefissi | Come sono scritti i numeri degli assi con la scala logaritmica. |
| **Impilate** | `none`, `stacked`, `percent` | `none` | `none`: aree una davanti all'altra; `stacked`: impilate; `percent`: impilate e portate al 100%. |
| **Nome dell'asse dei valori** | testo (traducibile) | vuoto | Scritto sull'asse 1 (quello a sinistra, dentro). |
| **Assi dei valori** | 1, 2, 3, 4 | 1 | Quanti assi dei valori (solo con le aree non impilate). Vedi «Più assi dei valori»; con più di uno compaiono le proprietà degli assi 2–4. |
| **Allinea le tacche degli assi** | sì/no | sì | Con 2 o più assi: le tacche degli altri assi seguono quelle dell'asse 1. |
| **Asse 2 (destra)**: nome, unità, minimo, massimo, scala, decimali | come l'asse 1 | vuoto, scala lineare | L'asse 2 sta dentro, a destra. Solo con 2 o più assi. |
| **Asse 3 (sinistra, esterno)**: nome, unità, minimo, massimo, scala, decimali | come l'asse 1 | vuoto, scala lineare | L'asse 3 sta fuori, a sinistra. Solo con 3 o più assi. |
| **Asse 4 (destra, esterno)**: nome, unità, minimo, massimo, scala, decimali | come l'asse 1 | vuoto, scala lineare | L'asse 4 sta fuori, a destra. Solo con 4 assi. |
| **Zoom con il mouse** | sì/no | sì | Rotella, trascinamento e doppio clic (vedi «Zoom, grafici collegati e cursori»). |
| **Collega la x con (un nome comune ai grafici)** | testo | vuoto | I grafici della stessa finestra con lo stesso nome condividono zoom, spostamento e cursore. Vuoto: non collegato. |
| **Cursori A e B (clic sul grafico)** | sì/no | no | Un clic mette il cursore A, il successivo il B. Vedi «Zoom, grafici collegati e cursori». |

## Porte del suo oggetto nello schema

### Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **dati (lista o oggetto)** (`data`) | qualsiasi | Sostituisce tutti i dati. Le forme sono quelle di [Linee](charts.line). |
| **aggiungi punto** (`add`) | qualsiasi | Aggiunge un punto (o un punto per serie). |
| **pulisci** (`clear`) | impulso | Toglie tutti i punti. |
| **abilitato** (`enabled`) | sì/no | `false` lo rende più chiaro e lo spegne. |
| **visibile** (`visible`) | sì/no | `false` lo nasconde. |
| **vista x {min, max} (null: intera)** (`viewX`) | oggetto | Imposta la parte della x mostrata: `{min, max}` con numeri o date ISO; `null`: tutta. Nascosta nel blocco finché non è collegata. |

### Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **punto scelto** (`picked`) | oggetto | La x scelta con un clic o **Invio**: `{ x, time?, values, index }`, come in [Linee](charts.line). |
| **Exception** (`error`) | oggetto | Come ogni blocco; oggi non ci passa niente. |
| **vista x {min, max}** (`viewX`) | oggetto | Quando chi guarda ingrandisce o sposta: `{min, max}` (le date come testo ISO); `null`: vista intera. Nascosta nel blocco finché non è collegata. |
| **cursore {cursor, x, values}** (`cursor`) | oggetto | A ogni clic con i cursori attivi: `{cursor: 'A' o 'B', x, values: {serie: valore}}`. Nascosta nel blocco finché non è collegata. |
| **differenza A–B {dx, dy}** (`difference`) | oggetto | Quando i due cursori ci sono: `{a, b, dx, dy: {serie: Δ}}`, con `dx` = B − A (in secondi su un asse del tempo) e `dy` la differenza di ogni serie. Nascosta nel blocco finché non è collegata. |

## Come funziona

I dati, l'asse x (numeri, date ISO o categorie), **aggiungi punto**, il numero di punti tenuti e **punto scelto** funzionano come in [Linee](charts.line). Le differenze:

- **L'asse dei valori comprende sempre lo zero**: le aree partono da lì. Con valori tra 50 e 60 l'asse va da 0 a 60 (a meno di un **Minimo** che scegli tu).
- **Senza impilare** (`none`) ogni serie è un'area trasparente sopra lo zero, con la sua linea. Un punto senza valore interrompe l'area.
- **Impilate** (`stacked`): ogni serie sta sopra la precedente, nell'ordine delle serie; la cima dell'ultima è il totale. Per ogni x si sommano solo i valori **positivi**: un valore negativo conta come 0. Una serie che non ha un valore a una x conta 0 a quella x.
- **Al 100%** (`percent`): come impilate, ma a ogni x i valori diventano la loro parte del totale; l'asse va da 0 a 100. Se a una x il totale è 0, tutte le serie valgono 0 lì.
- Con le aree impilate il riquadro dei valori e **punto scelto** danno i **valori veri** di ogni serie (non quelli sommati, né le percentuali).
- Le serie spente con la legenda escono anche dalla pila: le altre si riabbassano.

**Scala logaritmica.** Con **Scala dei valori** su Logaritmica l'asse dei valori è logaritmico (non c'è lo 0): l'area scende fino al fondo dell'asse. Si disegnano solo i valori maggiori di 0: gli altri non si vedono e una nota in alto a destra dice quanti sono («N valori ≤ 0 non mostrati»). L'asse copre decadi intere (1, 10, 100…); **Minimo** e **Massimo**, se sono maggiori di 0, fissano gli estremi. **Etichette degli assi logaritmici** sceglie come scrivere i numeri: Prefissi (1, 10, 100, 1k, 10k, 1M) o Potenze (10⁰, 10³…). Serve lilOS 1.66.0 (Grafici 1.3.0); su un lilOS più vecchio l'asse resta lineare. Vedi [Grafici](logicstudio-charts).

## Più assi dei valori

Con **Assi dei valori** da 2 a 4 il grafico ha più assi, per misure con unità o grandezze diverse (gradi e percentuali, tensione e corrente):

- **Asse 1**: dentro, a sinistra. Sono le proprietà di sempre (nome, **Unità**, **Minimo**, **Massimo**, **Scala dei valori**, **Decimali**): un progetto salvato prima resta uguale.
- **Asse 2**: dentro, a destra. **Asse 3**: fuori, a sinistra. **Asse 4**: fuori, a destra. Nome, unità, minimo, massimo, scala e decimali di ognuno stanno nelle proprietà dell'asse.
- **Quale serie va su quale asse**: nei dati, il campo `axis` della serie, per esempio `[{ "name": "pressione", "axis": 2, "data": [...] }]`. Le serie senza indicazione vanno sull'asse 1.
- Un asse con **una sola serie** prende il colore di quella serie.
- La griglia è solo quella dell'asse 1. Le tacche degli altri assi sono allineate a quelle dell'asse 1 (stesso numero di divisioni, estremi tondi), salvo **Allinea le tacche degli assi** spento; un asse con un minimo o un massimo fissato a mano non viene allineato.
- Con le aree **impilate** (o al 100%) c'è un solo asse: **Assi dei valori** non conta.

## Zoom, grafici collegati e cursori

**Zoom con il mouse** (proprietà **Zoom con il mouse**, di serie acceso):

- **Rotella** e **trascinamento** cambiano solo la x: la rotella ingrandisce attorno al puntatore, il trascinamento sposta la vista.
- **Maiusc + trascina** un rettangolo: ingrandisce la x e tutti gli assi dei valori.
- La **rotella sopra un asse** ingrandisce solo quell'asse.
- **Doppio clic** o tasto **0**: la vista intera. I tasti **+** e **−** ingrandiscono e rimpiccioliscono.

**Collega la x con.** Scrivi lo stesso nome in più grafici della stessa finestra: condividono lo zoom e lo spostamento della x e il cursore al passaggio del mouse, e i loro riquadri di disegno sono allineati. Si collegano solo i grafici con la x dello stesso tipo (tempo con tempo, numeri con numeri). Lo si può fare tra Linee, Aree, Dispersione, Tempo reale, Gradini, Steli, Barre di errore, Spettrogramma, [Diagramma di Bode](ctlc.bode) e [Risposta nel tempo](ctlc.time).

**Cursori A e B.** Con **Cursori A e B** acceso, un clic sul grafico mette il cursore A, il clic dopo il B; un terzo clic ricomincia da A. **Esc** li toglie. Un riquadro mostra **Δx**, **1/Δx** e il **Δ** di ogni serie. Il cursore al passaggio del mouse mostra il campione più vicino.

**Porte nascoste.** Compaiono nel blocco solo quando le colleghi: l'ingresso **vista x** (cambia la parte di x mostrata) e le uscite **vista x** (quando chi guarda ingrandisce o sposta), **cursore** e **differenza** (vedi le tabelle delle porte).

> Serve **lilOS 1.68.0** (SDK 0.52.0). Un lilOS più vecchio ignora queste impostazioni.

## Esempi

### 1. Consumi della serra, impilati

```
Finestra «Consumi»
└ Colonna (radice)
  └ Aree  area1  Titolo «Consumi»  Unità «€»  Impilate stacked
```

```
[Costante · Variabile (JSON): {"Gen": {"Acqua": 30, "Concime": 10, "Energia": 25}, "Feb": {"Acqua": 28, "Concime": 12, "Energia": 22}, "Mar": {"Acqua": 35, "Concime": 15, "Energia": 18}}] valore ──▶ dati [Aree: Consumi]
```

Tre fasce una sopra l'altra; la cima a gennaio è 65 €, a febbraio 62 €, a marzo 68 €. Il riquadro su «Feb» dice «Acqua 28 €», «Concime 12 €», «Energia 22 €».

### 2. La stessa cosa in percentuale

Cambia **Impilate** in `percent`: ogni mese arriva a 100. A gennaio l'acqua occupa il 46% circa (30 su 65), il concime il 15%, l'energia il 38%. Il riquadro mostra sempre i valori in euro.

### 3. Due misure che crescono, un punto per volta

```
[Intervallo (setInterval): 60 s] impulso ──▶ leggi [readFile: ~/contatori.json, JSON] contenuto ──▶ aggiungi punto [Aree: Litri]
```

Il file contiene ogni volta un oggetto come `{"Pozzo": 120, "Acquedotto": 45}`: a ogni lettura le due serie ricevono un punto ciascuna, alla x successiva (0, 1, 2…). Per avere l'ora sull'asse, scrivi nel file anche la data: `{"x": "2026-11-11T10:00:00Z", "Pozzo": 120, "Acquedotto": 45}`.

## Accessibilità e tastiera

Come in [Linee](charts.line): **Tab** per raggiungerlo, frecce per passare da una x all'altra, **Invio** per mandare il punto, **Esc** per togliere la scelta. **Mostra come tabella** ha una riga per x e una colonna per serie, con i valori veri.

## Vedi anche

- [Linee](charts.line), [Colonne](charts.column) (anche loro impilabili)
- [Torta · Ciambella](charts.pie) per le parti di un totale in un solo momento
- [Grafici](logicstudio-charts): le forme dei dati, i limiti, la tastiera
