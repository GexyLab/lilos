# Diagramma di Bode

`ctlc.bode` · Grafici · [Grafici dei controlli](logicstudio-controlcharts) · versione 1

Il **modulo** e la **fase** di uno o più sistemi in funzione della frequenza, in due pannelli (modulo sopra, fase sotto) con lo stesso asse delle frequenze, logaritmico. Segna i **margini di stabilità**. Come `bode` di MATLAB.

## Proprietà

| Proprietà | Valori | Predefinito | Descrizione |
|---|---|---|---|
| **Titolo** (`label`) | testo (traducibile) | vuoto | Scritto sopra il grafico; dà anche il nome ai file PNG e CSV. |
| **Altezza (px)** (`height`) | da 60 a 2000 | 300 | L'altezza del disegno (i due pannelli insieme). |
| **Legenda** (`legend`) | sì/no | sì | Mostra la legenda. |
| **Pulsanti vista tabella, PNG e CSV** (`tools`) | sì/no | sì | I tre pulsanti in alto a destra. Nell'editor della finestra non si vedono. |
| **Griglia** (`grid`) | sì/no | sì | Le linee leggere della griglia. |
| **Zoom con il mouse** (`zoom`) | sì/no | sì | Rotella, trascinamento e doppio clic. No: la rotella scorre la finestra come sempre. Nell'editor della finestra è spento. |
| **Frequenza in** (`freqUnit`) | rad/s, Hz | rad/s | L'unità dell'asse delle frequenze, del riquadro e delle tabelle. |
| **Modulo in** (`magnitude`) | dB, Valore assoluto (asse logaritmico) | dB | dB: asse lineare in decibel. Valore assoluto: il rapporto \|G\| su un asse logaritmico. |
| **Pannelli** (`panels`) | Modulo e fase, Solo modulo | Modulo e fase | Solo modulo: il pannello della fase sparisce e il modulo prende tutta l'altezza. |
| **Mostra i margini di stabilità** (`margins`) | sì/no | sì | Segna margine di guadagno e di fase (vedi sotto). |
| **Fase tra −180° e 180°** (`wrap`) | sì/no | no | No: la fase è continua, senza salti di 360° (può scendere sotto −360°). Sì: la fase è riportata tra −180° e 180° e la linea si interrompe a ogni salto. |
| **Etichette delle frequenze** (`logLabels`) | Prefissi (1k, 10k), Potenze (10³) | Prefissi | Come si scrivono i valori sull'asse delle frequenze. |
| **Collega la x con (un nome comune ai grafici)** (`link`) | testo | vuoto | I grafici della stessa finestra con lo stesso nome condividono zoom, spostamento e cursore. Vuoto: non collegato. |
| **Cursori A e B (clic sul grafico)** (`cursors`) | sì/no | no | Un clic mette il cursore A, il successivo il B. Vedi «Zoom, grafici collegati e cursori». |

## Porte del suo oggetto nello schema

### Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **risposte (Risposta in frequenza)** (`data`) | qualsiasi | Sostituisce tutti i sistemi (vedi «Cosa mandare al grafico»). |
| una porta per ogni **sistema** (ingressi aggiunti, fino a 8) | oggetto | La risposta di un sistema; il nome della porta è il nome del sistema nella legenda. |
| **pulisci** (`clear`) | impulso | Toglie tutti i dati. |
| **vista intera** (`whole`) | impulso | Toglie lo zoom. Nascosta di serie. |
| **abilitato** (`enabled`) | sì/no | `false` lo rende più chiaro e lo spegne. |
| **visibile** (`visible`) | sì/no | `false` lo nasconde. |
| **vista x {min, max} (null: intera)** (`viewX`) | oggetto | Imposta la parte della x mostrata: `{min, max}` con numeri o date ISO; `null`: tutta. Nascosta nel blocco finché non è collegata. |

Le porte aggiunte non hanno impostazioni proprie (niente ⚙): il colore di ogni sistema è quello della tavolozza dei grafici, in ordine di porta.

### Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **punto scelto** (`picked`) | oggetto | La frequenza scelta con un clic, o con le frecce e **Invio**: `w` (rad/s), `f` (Hz) e `index` (la posizione nel primo sistema). |
| **vista x {min, max}** (`viewX`) | oggetto | Quando chi guarda ingrandisce o sposta: `{min, max}` (le date come testo ISO); `null`: vista intera. Nascosta nel blocco finché non è collegata. |
| **cursore {cursor, x, values}** (`cursor`) | oggetto | A ogni clic con i cursori attivi: `{cursor: 'A' o 'B', x, values: {serie: valore}}`. Nascosta nel blocco finché non è collegata. |
| **differenza A–B {dx, dy}** (`difference`) | oggetto | Quando i due cursori ci sono: `{a, b, dx, dy: {serie: Δ}}`, con `dx` = B − A (in secondi su un asse del tempo) e `dy` la differenza di ogni serie. Nascosta nel blocco finché non è collegata. |

## Cosa mandare al grafico

Una **risposta** è un oggetto con:

- le frequenze: `w` in rad/s oppure `f` in Hz;
- il modulo: `db` (decibel) oppure `mag` (rapporto); in alternativa la parte reale `re` e quella immaginaria `im`, da cui il grafico ricava modulo e fase;
- la fase `phase` in **gradi** (senza fase c'è solo il pannello del modulo);
- facoltativi: `margins` (`{ gm, pm, wcg, wcp }`) e `name`.

Va bene l'uscita **risposta** di [Risposta in frequenza (Bode)](ctl.response) e quella di [Risposta in frequenza (freqz, Bode)](sig.response) dei filtri digitali (frequenze `f` in Hz, `db`, `phase`). Sull'ingresso **dati** si può mandare una risposta, una lista di risposte (anche `{ name, data }`) o un oggetto nome → risposta; vale anche un testo JSON. Si disegnano solo le frequenze maggiori di 0, in ordine. Se la risposta non porta i margini, il grafico li calcola dai suoi punti.

## Come funziona

**Margini.** Con **Mostra i margini** il grafico segna, per ogni sistema:

- il **margine di guadagno** (Gm): sul pannello del modulo un segmento dalla curva allo 0 dB (o a 1), alla frequenza dove la fase vale −180° (più i giri di 360°), e una guida tratteggiata che attraversa il pannello della fase;
- il **margine di fase** (Pm): sul pannello della fase un segmento da −180° (o dal multiplo di 360° più vicino) alla fase, alla frequenza dove il modulo vale 0 dB, e una guida tratteggiata sul modulo.

Con un solo sistema i segni sono rossi; con più sistemi hanno il colore del sistema. In alto a destra una riga scrive i valori del **primo** sistema, nella forma «Margine di guadagno … dB (… rad/s) · Margine di fase …° (… rad/s)». Il margine di fase si segna solo con il pannello della fase. Se non c'è nessun attraversamento (per esempio la fase non arriva a −180°) quel margine non si segna.

**Linee di riferimento.** Una linea a 0 dB (non con il valore assoluto) e una a −180° più i multipli di 360° nel pannello della fase.

**Zoom con il mouse.** Solo sulle frequenze (i due pannelli insieme): **rotella**, **trascina**, **Maiusc + trascina** su un rettangolo, **doppio clic** per la vista intera. Su touch: due dita. Da tastiera: **+**, **−**, **0**. Lo zoom è solo una vista.

**Riquadro.** Passando sul grafico compare, per la frequenza più vicina, il valore di ogni sistema: modulo (in dB o assoluto) e fase.

## Come si legge

Il Bode mostra come un sistema tratta una sinusoide a ogni frequenza: il **modulo** dice di quanto la amplifica (20 dB = 10 volte, 0 dB = uguale, −20 dB = un decimo), la **fase** dice di quanto la ritarda. Dove il modulo scende di 20 dB per decade c'è un polo (o uno zero, se sale); la fase cala di 90° per ogni polo. La frequenza dove il modulo attraversa 0 dB è la **banda passante** dell'anello: più è alta, più il sistema è veloce.

Per un anello aperto L(s) = C(s) G(s) i margini dicono quanto manca all'instabilità dell'anello chiuso: il **margine di fase** è quanta fase manca a −180° quando il modulo è 0 dB (di solito si cerca 45°–60°); il **margine di guadagno** è di quanti dB si può alzare il guadagno prima che la fase tocchi −180° (di solito più di 6 dB). Margini piccoli vogliono dire oscillazioni, margini negativi un anello chiuso instabile. Un ritardo non cambia il modulo ma fa calare la fase sempre più con la frequenza.

## Zoom, grafici collegati e cursori

**Collega la x con.** Scrivi lo stesso nome in più grafici della stessa finestra: condividono lo zoom e lo spostamento della x e il cursore al passaggio del mouse, e i loro riquadri di disegno sono allineati. Si collegano solo i grafici con la x dello stesso tipo (tempo con tempo, numeri con numeri). Lo si può fare tra Linee, Aree, Dispersione, Tempo reale, Gradini, Steli, Barre di errore, Spettrogramma, [Diagramma di Bode](ctlc.bode) e [Risposta nel tempo](ctlc.time).

**Cursori A e B.** Con **Cursori A e B** acceso, un clic sul grafico mette il cursore A, il clic dopo il B; un terzo clic ricomincia da A. **Esc** li toglie. Un riquadro mostra **Δx**, **1/Δx** e il **Δ** di ogni serie. Il cursore al passaggio del mouse mostra il campione più vicino.

**Porte nascoste.** Compaiono nel blocco solo quando le colleghi: l'ingresso **vista x** (cambia la parte di x mostrata) e le uscite **vista x** (quando chi guarda ingrandisce o sposta), **cursore** e **differenza** (vedi le tabelle delle porte).

> Serve **lilOS 1.68.0** (SDK 0.52.0). Un lilOS più vecchio ignora queste impostazioni.

## Esempi

### 1. L'anello aperto di un sistema con regolatore

```
[Funzione di trasferimento: 10 / (s^3 + 3 s^2 + 2 s)] sistema ──▶ sistema [Risposta in frequenza (Bode)] risposta ──▶ dati [Diagramma di Bode]
```

Nel diagramma si leggono i due margini sotto forma di segmenti e nella riga in alto.

### 2. Due sistemi a confronto

Premi **Aggiungi ingresso** due volte e chiama le porte «senza regolatore» e «con PID». Poi:

```
[Risposta in frequenza (Bode): G] risposta ──▶ senza regolatore [Diagramma di Bode]
[Risposta in frequenza (Bode): G·PID] risposta ──▶ con PID [Diagramma di Bode]
```

Le due curve hanno colori diversi nella legenda, e la riga dei margini è quella del primo sistema.

### 3. Un filtro digitale

```
[Filtro IIR (butter, cheby1, cheby2)] coefficienti ──▶ coefficienti [Risposta in frequenza (freqz, Bode)] risposta ──▶ dati [Diagramma di Bode]
```

Metti **Frequenza in** Hz e, con **Frequenze** logaritmica nel blocco, la curva copre bene l'asse logaritmico.

## Accessibilità e tastiera

**Tab** per raggiungerlo; le frecce passano da una frequenza all'altra (compare il riquadro), **Invio** manda la frequenza su **punto scelto**, **Esc** toglie la scelta; **+**, **−** e **0** per lo zoom. **Mostra come tabella**: una riga per frequenza con sistema, frequenza, modulo (dB) e fase (°). PNG e CSV contengono gli stessi dati. Se il grafico è vuoto mostra il messaggio di grafico vuoto; su un lilOS più vecchio dice «Serve lilOS 1.66.0 o successivo».

## Vedi anche

- [Risposta in frequenza (Bode)](ctl.response) e [Margini di stabilità](ctl.margins)
- [Risposta in frequenza (freqz, Bode)](sig.response)
- [Diagramma di Nyquist](ctlc.nyquist) e [Carta di Nichols](ctlc.nichols): la stessa risposta su altri piani
- [Grafici dei controlli](logicstudio-controlcharts)
