# Impostazioni collegabili

Le **impostazioni** di un blocco si scrivono nelle **Proprietà** e di solito restano fisse: la **Velocità (baud)** di una porta seriale, il **Campo** di Get proprietà, il **Ritardo** di setTimeout. Con **Collega** un'impostazione diventa un **ingresso** del blocco, e il suo valore può arrivare da un collegamento mentre il programma gira: da una Selezione della finestra, da un calcolo, da un file.

## Collegare un'impostazione

1. Seleziona il blocco.
2. Nelle **Proprietà**, premi il pulsante **Collega** (l'icona del collegamento) accanto all'impostazione.

Sul blocco compare un nuovo ingresso, in fondo agli altri ingressi, dopo una riga tratteggiata. Ha il **rombo** al posto del cerchio e il nome dell'impostazione senza la parte tra parentesi: «Velocità (baud)» diventa **Velocità**. Collegalo come ogni altro ingresso.

Il campo nelle Proprietà resta e si può ancora cambiare: è il **valore di partenza**, quello che il blocco usa finché non arriva niente sull'ingresso.

Per tornare a un'impostazione fissa premi di nuovo **Collega**, oppure **Scollega** accanto all'ingresso nella tabella delle porte. Se l'ingresso ha dei collegamenti, l'IDE chiede prima di toglierli.

### Impostazioni che hanno già un ingresso

Alcuni blocchi hanno già un ingresso che fa la stessa cosa dell'impostazione: per esempio **percorso** di [SerialPort (porta seriale COM)](logicstudio-hardware/hw.serial), che prende il posto di **Porta**. Per queste impostazioni **Collega** non aggiunge un ingresso nuovo: mostra quello che c'è già (se era nascosto) e, premuto di nuovo, lo nasconde. Sotto l'impostazione una riga dice quale ingresso la imposta. Quello che fa quell'ingresso lo dice la pagina del blocco.

### Impostazioni che non si collegano

Il pulsante **Collega** è spento (il suo suggerimento dice perché) per:

- le **password** (resterebbero fuori dal loro sigillo);
- il **codice** (una query SQL, un filtro di MongoDB…): il programma lo sceglierebbe dai dati;
- la scelta della **console**;
- **Apri all'avvio**, **Connetti all'avvio** e le altre impostazioni lette solo quando il blocco parte;
- le impostazioni che il blocco non permette di collegare: la sua pagina lo dice.

Gli oggetti delle componenti, gli Ingressi e le Uscite di schema, i disegni e gli altri blocchi speciali non hanno impostazioni collegabili.

## Quando arriva un valore

| Cosa arriva | Cosa succede |
|---|---|
| Un valore valido | Diventa l'impostazione del blocco. Viene controllato e convertito come se fosse scritto nelle Proprietà: il testo `"115200"` diventa il numero 115200. |
| Un valore che non va bene | L'impostazione resta com'era. Su **Exception** esce il messaggio, per esempio «Velocità (baud) non valido: 12 (da 50 a 4000000)». |
| `null` | L'impostazione torna al valore di partenza. |

Come si controlla il valore:

| Tipo di impostazione | Cosa va bene |
|---|---|
| Numero | Un numero o un testo con un numero, tra il minimo e il massimo dell'impostazione; intero se l'impostazione va a passi interi. |
| Sì/no | `true`/`false`, `1`/`0`, `"sì"`/`"no"`, `"yes"`, `"on"`/`"off"`. |
| Scelta | Il valore di una scelta (`rtscts`) o la sua etichetta in qualsiasi lingua (`Hardware (RTS/CTS)`). |
| JSON | Qualsiasi valore; un testo che è JSON viene letto come JSON. |
| Testo, colore, testo lungo | Un testo (un numero o un oggetto diventano il loro testo); al massimo 64 KB. |

### Il valore vale dal prossimo uso

Il blocco usa il valore nuovo **la prossima volta che gli serve**. Per esempio, la velocità di una porta seriale già aperta non cambia finché non arriva un altro impulso su **apri**, che chiude e riapre la porta con la velocità nuova. Se un blocco usa il valore subito, la sua pagina lo dice.

### «lo avvia» è spento

L'ingresso di un'impostazione **non avvia il blocco**: cambia solo l'impostazione. Se vuoi che il blocco giri di nuovo a ogni valore (per esempio Get proprietà, che rimanda l'ultimo oggetto con il campo nuovo), accendi **lo avvia** per quell'ingresso nelle Proprietà. Anche il **valore iniziale** funziona come per gli altri ingressi. Vedi [Come funziona un blocco](ide/blocks).

### Fino a quando

- Il valore arrivato resta finché il programma gira, anche quando il suo [gruppo](ide/groups) riparte da **Run**.
- Quando il programma si ferma, tutto torna come nelle Proprietà.
- Il progetto salvato non cambia mai.

## Esempio: porta e velocità scelte dalla finestra

```
[All'avvio (main)]    impulso  ──▶ elenca  [SerialPort.list (porte seriali)] percorsi ──▶ opzioni [Selezione: sceltaPorta]
[Selezione: sceltaPorta]    valore ──▶ percorso
[Selezione: sceltaVelocità] valore ──▶ Velocità  [SerialPort (porta seriale COM)]
[Pulsante: Connetti]        premuto ──▶ apri
```

Su SerialPort, **Collega** accanto a **Porta** mostra l'ingresso **percorso**, e **Collega** accanto a **Velocità (baud)** aggiunge l'ingresso **Velocità**. La Selezione delle velocità ha le opzioni `9600`, `57600`, `115200`. **Connetti** apre la porta con i valori scelti; per cambiarli dopo, scegli di nuovo e premi ancora **Connetti**.

## Vedi anche

- [Come funziona un blocco](ide/blocks)
- [Collegamenti e tipi delle porte](ide/links)
- [Schemi](ide/schemas)
- [Formati dei file](ide/formats)
