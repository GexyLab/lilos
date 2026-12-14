# Spettrogramma

`charts.spectrogram` · Grafici · [Grafici](logicstudio-charts) · versione 1

Mostra **come cambia nel tempo l'energia di un segnale alle varie frequenze**: il tempo va da sinistra a destra, la frequenza dal basso verso l'alto, e il colore dice quanto è forte ogni frequenza in ogni istante, in dB. Sopra, se vuoi, c'è la **forma d'onda** del segnale. Serve per una voce, un fischio che sale, un motore che cambia giri, un tasto del telefono. Richiede lilOS 1.66.0 o successivo.

Il grafico **non calcola** lo spettro: lo riceve già calcolato, per esempio dal blocco [Spettrogramma (STFT)](sig.spectrogram), che ha un'uscita fatta apposta per lui.

## Come si legge

- **In orizzontale il tempo** (in secondi), **in verticale la frequenza** (in Hz), **nel colore la potenza** in dB: più il colore è chiaro e caldo, più quella frequenza è forte in quell'istante. La barra dei colori a destra dice quali dB sono quei colori.
- Un tono stabile è una **riga orizzontale**; un fischio che sale (chirp) è una **diagonale**; un colpo secco è una **riga verticale** che copre molte frequenze; una vocale è un gruppo di righe orizzontali (le armoniche) con zone più forti (i formanti).
- **L'intervallo in dB** decide quanto fondo si vede: il colore più chiaro è il **Massimo** (vuoto: il valore più alto dei dati) e il più scuro è il Massimo meno l'**Intervallo mostrato** (80 dB di serie). I valori più bassi prendono il colore più scuro. Un intervallo piccolo fa risaltare solo le parti forti; uno grande fa vedere anche i rumori deboli.
- **La scala delle frequenze**: **Lineare** divide l'asse in parti uguali di Hz; **Logaritmica** dà lo stesso spazio a ogni ottava (utile per la musica e per i segnali che vanno da poche decine di Hz a molti kHz); **Mel** segue come l'orecchio sente le altezze (`2595·log10(1 + f/700)`): sta bene per la voce, perché dà più spazio alle basse frequenze, dove l'orecchio distingue meglio.
- **I colori**: **Magma** (di serie), **Viridis** e **Cividis** si leggono bene anche con le forme comuni di daltonismo; **Turbo** ha più sfumature ma è meno sicuro con il daltonismo, come **Caldo** (dal nero al bianco passando per rosso e giallo); **Freddo–caldo** va dal blu al rosso passando per il grigio (divergente: utile quando conta il centro della scala); **Grigio** va dal nero al bianco.
- **La forma d'onda** sopra mostra il segnale vero e proprio (ampiezza nel tempo), sullo stesso asse del tempo: così vedi a che istante corrisponde ogni macchia di colore.

## Proprietà

| Proprietà | Valori | Predefinito | Descrizione |
|---|---|---|---|
| **Titolo** | testo (traducibile) | vuoto | Scritto sopra il grafico; dà anche il nome ai file PNG e CSV. |
| **Altezza (px)** | da 20 a 2000 | 320 | L'altezza del disegno. Con la forma d'onda, questa prende circa il 28% dell'altezza. |
| **Pulsanti vista tabella, PNG e CSV** | sì/no | sì | I tre pulsanti in alto a destra. |
| **Scala delle frequenze** | Lineare, Logaritmica, Mel (come sentiamo) | Lineare | Come sono distribuite le frequenze sull'asse verticale. |
| **Intervallo mostrato (dB sotto il massimo)** | da 10 a 300 | 80 | Quanti dB sotto il massimo hanno un colore; sotto, il colore più scuro. |
| **Massimo (dB, vuoto: automatico)** | numero | vuoto | Il valore dei dB che prende il colore più chiaro. Vuoto: il valore più alto dei dati. |
| **Colori** | Magma, Viridis, Cividis, Turbo, Freddo–caldo, Caldo, Grigio | Magma | La mappa dei colori. |
| **Barra dei colori** | sì/no | sì | La barra a destra con i dB. |
| **Forma d'onda sopra (quando il segnale è collegato)** | sì/no | sì | Disegna il segnale sopra lo spettrogramma, se è arrivato. |
| **Frequenza più bassa (Hz, vuoto: tutte)** | numero da 0 | vuoto | Taglia le frequenze sotto questo valore. |
| **Frequenza più alta (Hz, vuoto: tutte)** | numero | vuoto | Taglia le frequenze sopra questo valore. |
| **Tempo reale: le colonne nuove a destra, a scorrimento** | sì/no | no | Vedi «Tempo reale». |
| **Tempo mostrato in tempo reale (s)** | da 0,1 a 3600 | 10 | Quanti secondi si vedono. Attivo solo con il tempo reale. |
| **Zoom con il mouse** | sì/no | sì | Rotella, trascinamento e doppio clic (vedi sotto). |
| **Collega la x con (un nome comune ai grafici)** | testo | vuoto | I grafici della stessa finestra con lo stesso nome condividono zoom, spostamento e cursore. Vuoto: non collegato. |
| **Cursori A e B (clic sul grafico)** | sì/no | no | Un clic mette il cursore A, il successivo il B. Vedi «Zoom, grafici collegati e cursori». |

Lo Spettrogramma non ha **Legenda**, **Unità**, **Decimali** né **Punti tenuti**.

## Porte del suo oggetto nello schema

### Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **spettrogramma (Spettrogramma STFT)** (`spectrogram`) | oggetto | Lo spettrogramma: tempi, frequenze e dB. Forme accettate: vedi sotto. |
| **segnale (la forma d'onda sopra)** (`signal`) | qualsiasi | Il segnale da disegnare sopra: `{ fs, t0, samples }` o una lista di numeri. |
| **pulisci** (`clear`) | impulso | Toglie lo spettrogramma e il segnale. |
| **vista intera** (`whole`) | impulso | Toglie lo zoom. Nascosta di serie: si mostra con l'occhio nelle Proprietà. |
| **abilitato** (`enabled`) | sì/no | `false` lo rende più chiaro e lo spegne. |
| **visibile** (`visible`) | sì/no | `false` lo nasconde. |
| **vista x {min, max} (null: intera)** (`viewX`) | oggetto | Imposta la parte della x mostrata: `{min, max}` con numeri o date ISO; `null`: tutta. Nascosta nel blocco finché non è collegata. |

### Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **punto scelto (tempo, frequenza, dB)** (`picked`) | oggetto | La casella su cui chi guarda fa clic: `t` (secondi), `f` (Hz) e `db`. |
| **Exception** (`error`) | oggetto | Come ogni blocco; oggi non ci passa niente. |
| **vista x {min, max}** (`viewX`) | oggetto | Quando chi guarda ingrandisce o sposta: `{min, max}` (le date come testo ISO); `null`: vista intera. Nascosta nel blocco finché non è collegata. |
| **cursore {cursor, x, values}** (`cursor`) | oggetto | A ogni clic con i cursori attivi: `{cursor: 'A' o 'B', x, values: {serie: valore}}`. Nascosta nel blocco finché non è collegata. |
| **differenza A–B {dx, dy}** (`difference`) | oggetto | Quando i due cursori ci sono: `{a, b, dx, dy: {serie: Δ}}`, con `dx` = B − A (in secondi su un asse del tempo) e `dy` la differenza di ogni serie. Nascosta nel blocco finché non è collegata. |

## Come funziona

**Lo spettrogramma** su **spettrogramma** ha questa forma:

```
{"x": [tempi in secondi], "y": [frequenze in Hz], "z": [una riga per frequenza, ognuna con un valore in dB per tempo]}
```

Si accettano anche i nomi `times`, `frequencies` e `values` al posto di `x`, `y` e `z`, e un testo JSON di un oggetto così. Regole:

- `z` deve avere **una riga per ogni frequenza**; altrimenti il grafico lo ignora.
- Se le frequenze arrivano **dalla più alta alla più bassa**, il grafico le gira da solo (e gira anche le righe): le basse stanno sempre in basso.
- Un valore che non è un numero lascia la casella vuota.
- L'oggetto può portare anche un campo `signal` (come sotto): è la forma d'onda.

Un valore vuoto (`null`) sull'ingresso è ignorato; per svuotare il grafico usa **pulisci**.

**Il segnale** su **segnale** è `{ fs, t0, samples }` (frequenza di campionamento in Hz, tempo del primo campione in secondi, campioni). Una **lista semplice di numeri** vale come un segnale a **1000 Hz** che parte da 0. La forma d'onda ha l'ampiezza da −massimo a +massimo dei campioni, e per ogni colonna di pixel mostra il minimo e il massimo dei campioni che ci cadono: anche con milioni di campioni il disegno resta leggero. Il segnale e lo spettrogramma possono arrivare **in qualsiasi ordine**: ognuno ridisegna il grafico con l'altro.

**Se arriva solo il segnale** (niente spettrogramma), il grafico mostra solo la forma d'onda, a tutta altezza: il grafico non calcola nessuno spettro. Per averlo, passa il segnale da [Spettrogramma (STFT)](sig.spectrogram).

**Il tempo**: l'asse va dall'inizio della prima colonna (mezzo passo prima del suo tempo) alla fine dell'ultima; se c'è anche il segnale, copre anche lui.

**Le frequenze**: l'asse va da mezzo passo sotto la prima frequenza a mezzo passo sopra l'ultima, e **Frequenza più bassa** e **Frequenza più alta** lo restringono. Con la scala **Logaritmica** lo 0 non ha un posto: l'asse parte dalla metà della prima frequenza maggiore di 0 (o da **Frequenza più bassa**, se è più alta). Con la scala **Mel** le etichette sono frequenze tonde (0, 50, 100, 200, 300, 500, 700, 1000, 1500, 2000… Hz), scelte in modo che stiano distanti.

**Il colore** di ogni punto dipende dai dB: dal Massimo meno l'Intervallo (il più scuro) al Massimo (il più chiaro). Ogni pixel prende la colonna di tempo e la riga di frequenza più vicine, senza sfumare: si vedono le caselle vere.

**Tempo reale.** Con **Tempo reale** acceso il grafico non si sostituisce ma **si allunga a destra** e scorre:

- ogni valore su **spettrogramma** aggiunge le sue colonne in fondo (le colonne con un tempo già mostrato sono saltate; se le frequenze cambiano, si ricomincia da capo);
- ogni valore su **segnale** (un blocco `{ fs, t0, samples }`) allunga la forma d'onda, **se comincia dove finiva il precedente** (nello stesso fs); se no, la forma d'onda ricomincia da quel blocco. Una lista semplice, ogni volta, vale un segnale che parte da 0: non si attacca al precedente, quindi in tempo reale usa blocchi `{ fs, t0, samples }`;
- si tengono solo gli ultimi **Tempo mostrato** secondi, e l'asse del tempo finisce sull'ultima colonna.

Nell'editor della finestra il tempo reale è spento e il grafico mostra dati inventati (una voce finta, con la forma d'onda).

**Zoom con il mouse.** **Rotella**: ingrandisce attorno al puntatore. **Trascina**: sposta la vista. **Maiusc + trascina**: ingrandisce il rettangolo disegnato. **Doppio clic**, **vista intera** o il pulsante dell'etichetta «Zoom ×…»: torna a tutto. Su touch: due dita. Da tastiera, con il grafico selezionato: **+**, **−** e **0**. Lo zoom è solo una vista: non cambia le Proprietà.

**Punto scelto** manda un oggetto con `t`, `f` e `db`: il tempo, la frequenza e il valore della casella su cui fai clic. Passando con il mouse, un riquadro mostra gli stessi tre valori (tempo in s, frequenza in Hz, valore in dB) e una linea segna il tempo.

**Vecchi lilOS.** Un lilOS più vecchio di 1.66.0 non conosce questo grafico: al suo posto compare «Serve lilOS 1.66.0 o successivo».

## Zoom, grafici collegati e cursori

**Collega la x con.** Scrivi lo stesso nome in più grafici della stessa finestra: condividono lo zoom e lo spostamento della x e il cursore al passaggio del mouse, e i loro riquadri di disegno sono allineati. Si collegano solo i grafici con la x dello stesso tipo (tempo con tempo, numeri con numeri). Lo si può fare tra Linee, Aree, Dispersione, Tempo reale, Gradini, Steli, Barre di errore, Spettrogramma, [Diagramma di Bode](ctlc.bode) e [Risposta nel tempo](ctlc.time).

**Cursori A e B.** Con **Cursori A e B** acceso, un clic sul grafico mette il cursore A, il clic dopo il B; un terzo clic ricomincia da A. **Esc** li toglie. Un riquadro mostra **Δx**, **1/Δx** e il **Δ** di ogni serie. Il cursore al passaggio del mouse mostra il campione più vicino.

**Porte nascoste.** Compaiono nel blocco solo quando le colleghi: l'ingresso **vista x** (cambia la parte di x mostrata) e le uscite **vista x** (quando chi guarda ingrandisce o sposta), **cursore** e **differenza** (vedi le tabelle delle porte).

> Serve **lilOS 1.68.0** (SDK 0.52.0). Un lilOS più vecchio ignora queste impostazioni.

## Esempi

### 1. Un tono nel tempo

```
Finestra «Analisi»
└ Colonna (radice)
  └ Spettrogramma  sp1  Titolo «Tono»  Frequenza più alta 200
```

```
[Generatore (oscillatore)] segnale ──▶ segnale [Spettrogramma (STFT)] spettrogramma (per il grafico Spettrogramma) ──▶ spettrogramma [Spettrogramma: Tono]
[Generatore (oscillatore)] segnale ──▶ segnale [Spettrogramma: Tono]
```

Il generatore (seno a 100 Hz, fs 1000 Hz) manda il segnale sia al blocco STFT sia al grafico. Il blocco calcola lo spettro e lo manda su **spettrogramma**; il segnale arriva su **segnale** e diventa la forma d'onda sopra. Nel grafico si vede una riga orizzontale accesa a 100 Hz, con la forma d'onda in alto. Un clic sulla riga manda `t`, `f` (vicina a 100 Hz) e `db`.

### 2. Un fischio che sale, con la scala Mel

```
[Chirp (scipy.signal.chirp)] segnale ──▶ segnale [Spettrogramma (STFT)] spettrogramma (per il grafico Spettrogramma) ──▶ spettrogramma [Spettrogramma: Fischio]
```

Con **Scala delle frequenze** su Mel e **Colori** su Viridis, un chirp che va da 50 a 400 Hz disegna una diagonale che sale, con le basse frequenze più larghe. Metti **Intervallo mostrato** a 40 per far risaltare solo la parte forte.

### 3. Solo il segnale

```
[Generatore (oscillatore)] segnale ──▶ segnale [Spettrogramma: Prova]
```

Senza spettrogramma il grafico mostra solo la forma d'onda: serve a controllare che il segnale arrivi giusto prima di calcolare lo spettro.

### 4. In tempo reale

```
[Generatore (oscillatore)] segnale ──▶ segnale [Spettrogramma (STFT)] spettrogramma (per il grafico Spettrogramma) ──▶ spettrogramma [Spettrogramma: Live]
[Generatore (oscillatore)] segnale ──▶ segnale [Spettrogramma: Live]
```

Con **Tempo reale** acceso e **Tempo mostrato** 10, ogni finestra del generatore (con **Il tempo continua** acceso) allunga a destra sia le colonne sia la forma d'onda; il grafico tiene gli ultimi 10 secondi.

## Accessibilità e tastiera

Il grafico si raggiunge con **Tab**; **+**, **−** e **0** fanno lo zoom. Le frecce non passano da una casella all'altra: per leggere i valori usa il mouse (riquadro e **punto scelto**) o **Mostra come tabella**, che dà una riga per ogni tempo e una colonna per ogni frequenza.

## Vedi anche

- [Spettrogramma (STFT)](sig.spectrogram) per calcolare lo spettrogramma
- [Mappa di calore](charts.heatmap) per una griglia di valori senza assi in Hz e in secondi
- [Linee](charts.line) con scala logaritmica per uno spettro in dB
- [Grafici](logicstudio-charts): le forme dei dati, i limiti, la tastiera
