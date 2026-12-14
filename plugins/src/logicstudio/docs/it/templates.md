# Template, taglia, copia e incolla

Un **template** è un pezzo di lavoro salvato per usarlo di nuovo: una parte di uno schema, uno schema intero, una finestra, una parte di una finestra o un progetto intero. Gli **appunti** spostano blocchi e componenti da un punto all'altro, anche tra progetti diversi.

## Taglia, copia e incolla

### In uno schema

1. Seleziona blocchi e gruppi (rettangolo di selezione, oppure **Maiusc+clic**).
2. **Ctrl+C** copia, **Ctrl+X** taglia (copia ed elimina). Ci sono anche nel menu del tasto destro e nella scheda **Home** → **Appunti**.
3. **Ctrl+V** incolla dove si trova il puntatore (se è sul foglio), altrimenti al centro della vista. Con il tasto destro sul foglio, **Incolla qui** incolla in quel punto.

Cosa succede:

- i blocchi incollati hanno **nomi nuovi** (`add1` diventa il primo `add` libero) e restano **selezionati**, pronti da spostare;
- si portano dietro i **collegamenti tra di loro**; quelli verso blocchi non copiati si perdono, come con **Ctrl+D**;
- un **gruppo** selezionato si copia con tutti i suoi blocchi;
- incollando **dentro la cornice di un gruppo aperto**, i blocchi liberi entrano nel gruppo;
- incollando due volte nello stesso punto, la copia nuova va 30 pixel più in basso a destra per non coprire la prima;
- tutto in **un solo passo**: **Ctrl+Z** lo annulla.

### In una finestra

In **Progetta**, con una componente selezionata:

- **Ctrl+C** copia la componente con tutto quello che contiene; **Ctrl+X** la taglia;
- **Ctrl+V** incolla **dentro il contenitore selezionato**, oppure **dopo la componente selezionata**, oppure in fondo alla finestra. In un'**Area libera** la copia va dove era l'originale, un po' più in basso a destra se il posto è occupato.

Gli **oggetti** della componente negli schemi:

- con **Taglia** restano negli schemi: incollando la componente **nella stessa finestra** ritrova il suo nome e i suoi oggetti, collegamenti compresi;
- con **Copia** la copia prende un nome nuovo e non ha oggetti, e una componente incollata in un'altra finestra non ha oggetti: li aggiungi tu dallo schema (vedi [Componenti](ide/components)).

### Dove stanno gli appunti

Gli appunti sono di Logic Studio: valgono **tra tutte le finestre di Logic Studio** aperte, anche con progetti diversi. **Ctrl+V** incolla solo quello che è stato copiato in Logic Studio.

Ogni copia va anche negli **appunti del sistema**, come testo (formato `lilos-lsclip/1`, vedi [Formati](ide/formats)): si può incollare in un messaggio o in un file. Le **password** dei blocchi (le impostazioni cifrate, come quelle dei database) **non** vanno mai negli appunti del sistema; restano solo negli appunti di Logic Studio, così incollando nello stesso lilOS il blocco le ha ancora.

## Salvare un template

| Cosa | Dove |
|---|---|
| **Parte di schema**: i blocchi e i gruppi selezionati | Tasto destro sulla selezione → **Salva la selezione come template…**, oppure **Home** → **Selezione** → **Salva come template** |
| **Schema** intero | Tasto destro sullo schema nell'elenco **Progetto** → **Salva come template…**, oppure **File** → **Template** → **Salva come template…** con lo schema aperto |
| **Finestra** intera | Tasto destro sul fondo della finestra in Progetta → **Salva la finestra come template…**, oppure come per lo schema |
| **Parte di finestra**: una componente con quello che contiene | Tasto destro sulla componente → **Salva come template…**, oppure la scheda della componente nel Ribbon |
| **Progetto** intero | **File** → **Template** → **Salva il progetto come template…** (o **Salva come template…** con la Mappa aperta) |

La finestra che si apre mostra un'**anteprima**, cosa c'è dentro («Parte di schema · 3 blocchi · 1 gruppo · 2 collegamenti») e gli avvisi, poi chiede:

- **Nome** (obbligatorio);
- **Descrizione** (facoltativa: si vede nel suggerimento della palette e in **I miei template**);
- **Categoria** (facoltativa: suggerisce quelle che hai già). La categoria è una sottocartella; nella palette diventa una sottocategoria di **Template**.

Se nella stessa categoria c'è già un template con lo stesso nome, Logic Studio chiede se **sostituirlo**.

### Cosa non entra in un template

- **Password** dei blocchi: non vengono salvate. Dove usi il template le scrivi di nuovo (l'avviso dice quanti blocchi).
- **Collegamenti verso blocchi fuori dalla selezione**: si perdono, come con Ctrl+D.
- **Oggetti delle componenti UI** in una parte di schema o in uno schema: dove la finestra o la componente non c'è, **Finestra** e **Componente** sono da scegliere di nuovo nelle Proprietà.
- **Immagini** della cartella `risorse/`: entrano nel template quelle che usano le componenti (in un progetto, tutta la cartella), **fino a 10 MB in tutto**; quelle oltre restano fuori e l'avviso le elenca.
- Nel template di un **progetto**, le opzioni dell'app (**Crea app**) tornano vuote; resta il **tipo di progetto** (App con finestre, Servizio, Programma da riga di comando), che **I miei template** e **Nuovo progetto** mostrano accanto al nome. Un template salvato prima che ci fossero i tipi è un'App con finestre.

## Usare un template

| Template | Come si usa |
|---|---|
| Parte di schema, Schema | Dalla palette dei **Blocchi**, categoria **Template**: trascinalo sul foglio o fai clic (va al centro della vista). Oppure **Nuovo schema** → **Parti da**. |
| Parte di finestra, Finestra | Dalla palette delle **Componenti**, categoria **Template**, in Progetta: trascinalo dove va o fai clic (va nel contenitore selezionato, dopo la componente selezionata o in fondo). Oppure **Nuova finestra** → **Parti da** (solo finestre intere). |
| Progetto | **Nuovo progetto** → nell'elenco, sotto i tipi di progetto, **Template di progetto**. |

Ogni template si può usare anche da **I miei template** → **Usa**, con l'editor giusto aperto.

Mettendo un template, Logic Studio lo adatta al progetto e lo dice in una notifica:

- **console** che il progetto non ha: i blocchi scrivono nella **principale**;
- **pacchetti non installati**: i loro blocchi restano, tratteggiati, finché non li installi;
- **pulsanti** che aprono una finestra che il progetto non ha: non fanno niente (azione **Niente**);
- **immagini**: vanno in `risorse/`; se c'è già un file uguale si usa quello, se c'è un file diverso con lo stesso nome prendono un nome nuovo. Uno schema aperto da solo, fuori da un progetto, non ha `risorse/`: le immagini non vengono copiate;
- i **testi tradotti** delle componenti si aggiungono a quelli del progetto.

Valgono i limiti di sempre: se uno schema supererebbe il massimo di blocchi, o una finestra quello delle componenti, il template non si mette.

## I miei template

**File** → **Template** → **I miei template** apre la finestra con tutti i tuoi template:

- a sinistra i filtri: **Tutti**, ogni tipo (Parti di schema, Schemi, Finestre, Parti di finestra, Progetti) e ogni categoria;
- al centro le schede con l'anteprima;
- a destra il template scelto: tipo, pacchetti che usa, data, file, descrizione, e i comandi **Usa**, **Rinomina**, **Descrizione…**, **Categoria…** ed **Elimina** (il file va nel cestino; anche con **Canc**);
- in alto **Importa…** (aggiunge un file `.lstpl` scelto nella home) e **Apri la cartella** (nel File Manager).

Lo stesso menu è sul tasto destro di una scheda e di un template nella palette.

## Dove sono i file

Ogni template è un file **`.lstpl`** in `~/Logic Studio/Template/`; una categoria è una sottocartella. Si copiano, si spostano e si condividono come ogni altro file: aprendo con un doppio clic un `.lstpl` che sta altrove, Logic Studio chiede se **aggiungerlo** ai tuoi (lo copia nella cartella dei template). I template sono **tuoi**: gli altri utenti non li vedono finché non gli dai il file.

## Vedi anche

- [Schemi](ide/schemas)
- [Gruppi](ide/groups)
- [Finestre](ide/windows)
- [Progetti](ide/projects)
- [Formati dei file](ide/formats)
- [Scorciatoie da tastiera](ide/shortcuts)
