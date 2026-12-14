# Tempo reale

`charts.live` · Grafici · [Grafici](logicstudio-charts) · versione 1

Linee che **scorrono**: mostrano gli ultimi secondi (o minuti) dei valori che arrivano, con il presente sul bordo destro. Ogni serie ha la sua porta: colleghi a ognuna la misura da seguire (temperatura, umidità, carico…). Va bene per sorvegliare qualcosa mentre succede.

## Proprietà

| Proprietà | Valori | Predefinito | Descrizione |
|---|---|---|---|
| **Titolo** | testo (traducibile) | vuoto | Scritto sopra il grafico; dà anche il nome ai file PNG e CSV. |
| **Altezza (px)** | da 20 a 2000 | 200 | L'altezza del disegno. |
| **Legenda** | sì/no | sì | Mostra la legenda (da due serie in su). |
| **Unità** | testo | vuoto | Sopra l'asse e dopo ogni valore. |
| **Decimali** | da 0 a 10 | vuoto | Cifre dopo la virgola nel riquadro e nella tabella. |
| **Minimo (vuoto: automatico)** | numero | vuoto | Il valore in fondo all'asse. Utile per non far «ballare» l'asse. |
| **Massimo (vuoto: automatico)** | numero | vuoto | Il valore in cima all'asse. |
| **Punti tenuti per serie** | da 10 a 100000 | 1000 | Al massimo quanti punti per serie (vale anche il limite dell'amministratore). |
| **Colori** | `standard`, `blue` | `standard` | 8 colori diversi, oppure 6 toni di blu. |
| **Pulsanti vista tabella, PNG e CSV** | sì/no | sì | I tre pulsanti in alto a destra. |
| **Tempo mostrato (secondi)** | da 1 a 86400 | 60 | Quanto tempo indietro mostra il grafico: 60 = l'ultimo minuto, 3600 = l'ultima ora. |
| **Nome dell'asse dei valori** | testo (traducibile) | vuoto | Scritto sull'asse 1 (quello a sinistra, dentro). |
| **Assi dei valori** | 1, 2, 3, 4 | 1 | Quanti assi dei valori. Vedi «Più assi dei valori»; con più di uno compaiono le proprietà degli assi 2–4. |
| **Allinea le tacche degli assi** | sì/no | sì | Con 2 o più assi: le tacche degli altri assi seguono quelle dell'asse 1. |
| **Disposizione degli assi** | Sovrapposti, Pannelli impilati (uno per asse) | Sovrapposti | Con 2 o più assi: tutti nello stesso riquadro, oppure un pannello per asse, tutti con la stessa x. |
| **Asse 2 (destra)**: nome, unità, minimo, massimo, scala, decimali | come l'asse 1 | vuoto, scala lineare | L'asse 2 sta dentro, a destra. Solo con 2 o più assi. |
| **Asse 3 (sinistra, esterno)**: nome, unità, minimo, massimo, scala, decimali | come l'asse 1 | vuoto, scala lineare | L'asse 3 sta fuori, a sinistra. Solo con 3 o più assi. |
| **Asse 4 (destra, esterno)**: nome, unità, minimo, massimo, scala, decimali | come l'asse 1 | vuoto, scala lineare | L'asse 4 sta fuori, a destra. Solo con 4 assi. |
| **Scala dei valori** | Lineare, Logaritmica | Lineare | Vedi «Scala logaritmica» in [Grafici](logicstudio-charts). |
| **Etichette degli assi logaritmici** | Prefissi (1k, 10k), Potenze (10³) | Prefissi | Come sono scritti i numeri degli assi con la scala logaritmica. |
| **Zoom con il mouse** | sì/no | sì | Rotella, trascinamento e doppio clic (vedi «Zoom, grafici collegati e cursori»). |
| **Collega la x con (un nome comune ai grafici)** | testo | vuoto | I grafici della stessa finestra con lo stesso nome condividono zoom, spostamento e cursore. Vuoto: non collegato. |
| **Cursori A e B (clic sul grafico)** | sì/no | no | Un clic mette il cursore A, il successivo il B. Vedi «Zoom, grafici collegati e cursori». |

## Porte del suo oggetto nello schema

### Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **pulisci** (`clear`) | impulso | Toglie tutti i punti di tutte le serie. |
| **abilitato** (`enabled`) | sì/no | `false` lo rende più chiaro e lo spegne. |
| **visibile** (`visible`) | sì/no | `false` lo nasconde. |
| *serie aggiunte* | numero | Una per serie: ogni numero che arriva è un punto di quella serie, adesso. |
| **vista x {min, max} (null: intera)** (`viewX`) | oggetto | Imposta la parte della x mostrata: `{min, max}` con numeri o date ISO; `null`: tutta. Nascosta nel blocco finché non è collegata. |

### Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **punto scelto** (`picked`) | oggetto | L'istante su cui chi guarda fa clic o preme **Invio**. |
| **Exception** (`error`) | oggetto | Come ogni blocco; oggi non ci passa niente. |
| **vista x {min, max}** (`viewX`) | oggetto | Quando chi guarda ingrandisce o sposta: `{min, max}` (le date come testo ISO); `null`: vista intera. Nascosta nel blocco finché non è collegata. |
| **cursore {cursor, x, values}** (`cursor`) | oggetto | A ogni clic con i cursori attivi: `{cursor: 'A' o 'B', x, values: {serie: valore}}`. Nascosta nel blocco finché non è collegata. |
| **differenza A–B {dx, dy}** (`difference`) | oggetto | Quando i due cursori ci sono: `{a, b, dx, dy: {serie: Δ}}`, con `dx` = B − A (in secondi su un asse del tempo) e `dy` la differenza di ogni serie. Nascosta nel blocco finché non è collegata. |

## Porte aggiuntive

Il grafico **non ha un ingresso dati**: ha un ingresso per ogni serie, fino a **8**, di tipo numero. Si chiamano «serie 1», «serie 2»… e **il nome della porta è il nome della serie** (nella legenda, nel riquadro, nella tabella, in **punto scelto**). Si vedono in corsivo sull'oggetto nello schema.

Le aggiungi dalle **Proprietà** con **Aggiungi ingresso**: nell'editor della finestra con il grafico selezionato, oppure nello schema con il suo oggetto selezionato. Accanto a ogni porta aggiunta c'è il campo del nome e **Togli**. Vedi [L'oggetto di una componente](ide/components).

> Senza porte aggiunte il grafico non ha serie e resta vuoto («Nessun dato»).

Ogni porta aggiunta ha un'impostazione **Asse dei valori** (da 1 a 4, di serie 1): sceglie su quale asse sta la serie. Vedi «Più assi dei valori».

## Come funziona

- **Un numero su una porta = un punto adesso**: il punto prende come tempo **l'istante in cui arriva nella finestra** (l'orologio del computer di chi guarda), non quello in cui il programma l'ha calcolato. I numeri scritti come testo valgono (`"21,5"`); tutto il resto (testi, `true`, oggetti, liste) è **ignorato**.
- **Lo scorrimento**: il grafico si ridisegna da solo, da una volta ogni decimo di secondo a una al secondo secondo la larghezza e il **Tempo mostrato**; il bordo destro è sempre «adesso», quello sinistro è «adesso meno il tempo mostrato». Quando la scheda del browser è nascosta o è aperta la vista tabella, il grafico non si ridisegna (riprende quando torni).
- **Quanti punti**: i punti usciti dal bordo sinistro vanno via (ne resta uno, perché la linea entri dal bordo). In più ogni serie tiene al massimo **Punti tenuti per serie** punti: con un valore ogni 100 ms e **Tempo mostrato** 300 servirebbero 3000 punti, ma con il limite di 1000 vedi solo gli ultimi 100 secondi.
- **L'asse dei valori** si adatta ai soli punti visibili: quando un valore alto esce a sinistra, l'asse si riabbassa. Fissa **Minimo** e **Massimo** per tenerlo fermo.
- **Le etichette del tempo** sono ore locali («10:42:30»), con un passo tondo (5 s, 10 s, 1 min…).
- **pulisci** svuota tutte le serie; i punti dopo ricominciano da adesso.
- **Una finestra chiusa non registra niente**: i valori arrivati mentre era chiusa non ci sono. Quando la apri, il programma le manda l'ultimo valore di ogni porta (se l'opzione del progetto **Una finestra riaperta mostra subito gli ultimi valori** è accesa): vedi un punto per serie, «adesso», e da lì il grafico riparte. Per una storia che resti, usa [Linee](charts.line) con date ISO e [Accumula (push con limite)](coll.accumulate).
- Nell'editor della finestra il grafico mostra un minuto di dati inventati, fermi.

**Punto scelto** manda:

| Campo | Contenuto |
|---|---|
| `x` | l'istante, in millisecondi |
| `time` | lo stesso istante come data ISO, per esempio `"2026-11-11T09:42:30.120Z"` |
| `values` | il valore di ogni serie in quell'istante, se ce n'è uno vicino: `{"temperatura": 21.4, "umidità": 63}` |
| `index` | la posizione dell'istante tra quelli con un valore visibili, da 0 |
| `series`, `y` | solo con un clic del mouse e più serie: la serie più vicina al clic e il suo valore |

## Più assi dei valori

Con **Assi dei valori** da 2 a 4 il grafico ha più assi, per misure con unità o grandezze diverse (gradi e percentuali, tensione e corrente):

- **Asse 1**: dentro, a sinistra. Sono le proprietà di sempre (nome, **Unità**, **Minimo**, **Massimo**, **Scala dei valori**, **Decimali**): un progetto salvato prima resta uguale.
- **Asse 2**: dentro, a destra. **Asse 3**: fuori, a sinistra. **Asse 4**: fuori, a destra. Nome, unità, minimo, massimo, scala e decimali di ognuno stanno nelle proprietà dell'asse.
- **Quale serie va su quale asse**: con le porte aggiunte, l'impostazione della porta **Asse dei valori** (il pulsante ⚙ accanto alla porta, nelle **Proprietà**); nei dati, il campo `axis` della serie, per esempio `[{ "name": "pressione", "axis": 2, "data": [...] }]`. Le serie senza indicazione vanno sull'asse 1.
- Un asse con **una sola serie** prende il colore di quella serie.
- La griglia è solo quella dell'asse 1. Le tacche degli altri assi sono allineate a quelle dell'asse 1 (stesso numero di divisioni, estremi tondi), salvo **Allinea le tacche degli assi** spento; un asse con un minimo o un massimo fissato a mano non viene allineato.
- **Disposizione degli assi**: **Sovrapposti** (di serie) disegna tutto nello stesso riquadro; **Pannelli impilati, uno per asse** fa un pannello per asse, tutti della stessa altezza e con la stessa x.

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

### 1. Temperatura e umidità della serra

Aggiungi due porte e chiamale **temperatura** e **umidità**.

```
Finestra «Serra»
└ Colonna (radice)
  └ Tempo reale  live1  Titolo «Serra adesso»  Tempo mostrato 300
```

```
[Intervallo (setInterval): 2 s] impulso ──▶ leggi [readFile: ~/serra.json, JSON] contenuto ──▶ oggetto [Destruttura oggetto] temp ──▶ temperatura [Tempo reale: Serra adesso]
                                                                                              umid ──▶ umidità
```

Ogni 2 secondi arrivano due numeri e le due linee avanzano; si vedono gli ultimi 5 minuti. Con temperature attorno a 20 e umidità attorno a 60 le due linee stanno sullo stesso asse: se ti serve più dettaglio, fai due grafici.

### 2. Il carico di un servizio, con l'asse fermo

```
[Intervallo (setInterval): 1 s] impulso ──▶ invia [HTTP (fetch): https://esempio.it/stato] risposta ──▶ oggetto [Get proprietà (obj.campo): cpu] valore ──▶ cpu [Tempo reale: Carico]
```

Con **Minimo** 0, **Massimo** 100 e **Unità** `%` l'asse resta da 0 a 100 anche quando il carico è basso. [HTTP (fetch)](net.request) è del pacchetto [Blocchi di rete](logicstudio-net): ricorda che conta nelle richieste di rete al minuto (120 di serie), quindi una richiesta al secondo le supera.

### 3. Pulire quando si riparte

```
[Pulsante: Azzera] premuto ──▶ pulisci [Tempo reale: Carico]
```

Le linee spariscono e ripartono dal prossimo valore.

### 4. Un Arduino sulla porta seriale

Sull'Arduino: `Serial.println(analogRead(A0));`. Aggiungi una porta al grafico e chiamala **A0**.

```
[SerialPort (porta seriale COM): COM3, 9600, uno per riga, Apri all'avvio] rx ──▶ A0 [Tempo reale: Sensore]
```

Ogni riga che arriva (`"512"`) è un numero scritto come testo, e va bene così. Se il dispositivo manda anche altro (`"A0=512"`), togli il resto prima, per esempio con [Sostituisci (replaceAll)](core.replace).

## Accessibilità e tastiera

**Tab** per raggiungerlo; le frecce passano da un istante all'altro tra quelli visibili, **Invio** manda l'istante su **punto scelto**, **Esc** toglie la scelta. Il riquadro mostra l'ora con i secondi. **Mostra come tabella**: una riga per istante (Tempo) e una colonna per serie; mentre la tabella è aperta il grafico non scorre.

## Vedi anche

- [Linee](charts.line) per dati con le loro date, che restano
- [Gradini](charts.step) per stati (acceso/spento) invece che numeri
- [Mini linea](charts.spark) per un andamento piccolo in una riga
- [Intervallo (setInterval)](core.every), [Destruttura oggetto](core.decompose)
- [Grafici](logicstudio-charts): le forme dei dati, i limiti, la tastiera
