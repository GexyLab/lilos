# Documentazione per sviluppatori

Come è fatto lilOS e come si estende.

- **Questa pagina**: avvio, struttura dei file, architettura.
- [Riferimento API](api.md): cosa esporta ogni modulo, eventi, dati salvati.
- [Ricette](ricette.md): passo per passo per i casi più comuni (nuova app, nuovo oggetto sulla scrivania, nuova voce di menu…).
- [Convenzioni](convenzioni.md): stile del codice, CSS, sicurezza, accessibilità, lingua.

## Avvio

Serve Node.js (versione supportata da Vite 8; il kernel richiede la 22 o più recente).

```bash
npm install
npm run dev       # server di sviluppo su http://localhost:5173
npm run build     # build di produzione in dist/
npm run preview   # serve dist/ su http://localhost:4173
```

`npm run dev` e `npm run build` eseguono prima `scripts/host-shims.mjs` (`predev`, `prebuild`), che genera `public/host/sdk.js` e `public/host/system.js`: i moduli che le app di sistema importano al posto di `@lilos/sdk` e `@lilos/system` (vedi [App di sistema](#le-app-di-sistema-e-il-repository-ufficiale)). Se cambi gli export di `sdk/index.js` o di `src/systemApi.js` basta riavviare.

### Il kernel (il backend)

lilOS ha bisogno del suo backend: il sistema non parte senza. Serve Node.js 22 o più recente, il comando `git` e, per il database di sviluppo, Docker.

```bash
npm install
npm run kernel:setup                                    # una volta: le dipendenze dei moduli del kernel (pg, isolated-vm, ssh2, basic-ftp)
npm run db:up                                           # PostgreSQL in Docker su 127.0.0.1:5433 (npm run db:down lo spegne)
npm run kernel:cli -- users-basic add eugenio --admin   # una volta: crea un utente amministratore (chiede la password)
npm run dev:start                                       # aggiorna da development e avvia kernel e pagina: lilOS su http://localhost:5173
```

`npm run dev:start` (`scripts/dev-start.mjs`) fa tutto in un comando: `npm run dev:update` (vedi sotto), le dipendenze dei moduli se mancano (`kernel:setup`), il database (`db:up`), poi il kernel (`npm run kernel`) e la pagina (`npm run dev`) insieme, con le righe segnate `[kernel]` e `[vite]`; Ctrl+C li ferma tutti e due. Si rifiuta di partire se la porta del kernel o la 5173 sono già occupate. `--no-update` salta l'aggiornamento, `--no-pull` solo il `git pull`. I due comandi restano usabili anche separati.

**Il lilOS di sviluppo e il ramo `development`.** La copia del repository è il lilOS di sviluppo: si prova qui una modifica prima di pubblicarla. `npm run dev:update` (`scripts/dev-update.mjs`) la porta all'ultimo `development`:

1. `git pull --ff-only` se la copia è sul ramo `development` (pagina, SDK e kernel girano dai sorgenti: questo è il loro aggiornamento; le modifiche al kernel valgono dopo averlo riavviato);
2. costruisce le app e i moduli di `plugins/` che hanno una versione diversa da quella del **repository di sviluppo** e ve li mette (`publish:repo -- <cartella> --no-lilos`), con un commit.

Il repository di sviluppo è un repository git su questo computer, `system/kernel/dev-repo` (ignorato da git; si crea da solo), indicato da `apps.devRepository` in `config.json`. Il kernel di una copia di sviluppo lo legge **al posto del repository ufficiale** (`useDevRepository` in `sources.js`): l'indirizzo resta quello ufficiale ovunque (app installate, cataloghi, AppStore), cambia solo da dove si legge. Così le app di sistema si installano da lì al primo avvio, e l'AppStore del lilOS di sviluppo offre come aggiornamenti le versioni nuove di `development`, da installare a mano come su un lilOS installato. lilOS stesso non c'è (niente `system/lilos`): una copia di sviluppo si aggiorna con git. In un lilOS installato `devRepository` è ignorato, e la release non lo porta (`scripts/release.mjs`). Il kernel tiene per due minuti la copia di un repository già letto: dopo un `dev:update` a kernel acceso, le versioni nuove compaiono entro quel tempo (subito con `dev:start`, che lo riavvia).

Il kernel di sviluppo ascolta sulla **8791** (`port` di `config.json`), così può stare acceso accanto a un lilOS installato, che usa la 8790; la release scrive 8790 nella configurazione delle installazioni.

- Il nome utente ha 2-32 caratteri tra lettere minuscole, cifre, punto, trattino e trattino basso; la password da 8 a 256 caratteri. Senza terminale la password si dà con la variabile `LILOS_PASSWORD`. Altri comandi: `passwd <nome>` (chiede la vecchia password; con `--reset` l'approvazione di un amministratore; 3 password sbagliate bloccano l'utente per 5 minuti), `remove <nome>`, `list`.
- `npm run dev` inoltra `/api` al kernel, sulla porta di `system/kernel/config.json` o di `LILOS_KERNEL_PORT` (Vite, `server.proxy`; lo stesso fa `npm run preview`): il browser vede una sola origine, quindi il cookie di sessione funziona.
- **Senza `apps.devRepository`, al primo avvio il kernel ha bisogno di `git` e dell'accesso al repository ufficiale** ([GexyLab/lilos-plugins-official](https://github.com/GexyLab/lilos-plugins-official), privato): File Manager, Editor, Pannello di controllo, AppStore e Pianificazione non sono pacchetti di questo repository (i sorgenti sono in `plugins/`, ma il pacchetto installabile sta nel repository ufficiale) e il kernel le installa da lì, se mancano, prima di mettersi in ascolto. L'accesso è quello che `git` ha già sul computer (credential helper, token, chiave SSH): prova con `git ls-remote https://github.com/GexyLab/lilos-plugins-official`. Senza accesso il kernel parte lo stesso e scrive nel log «App di sistema non installate (…)», ma lilOS non ha File Manager, Pannello di controllo né AppStore. Una volta installate, le app restano nel database e non servono più né rete né `git` (finché non si aggiornano o se ne installano altre).
- `npm run kernel` esegue `system/kernel/run.js`: avvia il kernel e lo riavvia quando esce con il codice 75, cioè quando un amministratore installa, aggiorna o toglie un modulo dall'AppStore. Con `node system/kernel/src/main.js` il kernel parte ma non si riavvia da solo (e `POST /api/kernel/restart` risponde che non è possibile).
- La configurazione è `system/kernel/config.json` (o il file in `LILOS_KERNEL_CONFIG`): `host`, `port`, `origins` (siti ammessi per le richieste che modificano), `loopbackOrigins`, `secureCookies`, `ui` (predefinito `true`), `modules` e `apps` (`allowLocalSources`, `trustedPublishers`, `officialKey`, `bootstrap`, `devRepository`). `LILOS_KERNEL_HOST` e `LILOS_KERNEL_PORT` cambiano indirizzo e porta; `LILOS_PG_URL` l'indirizzo del database (vince su `url` del modulo `fs-postgres`). I repository aggiunti da un amministratore sono in `system/kernel/repos.json` (ignorato da git).
- **Installato o in sviluppo.** Da una copia del repository (questa guida) il kernel serve solo `/api`, la pagina la serve Vite, e `config.json`, `repos.json` e `modules/` stanno in `system/kernel`. Un lilOS **installato** da una release (`system/kernel/tools/install.js`, vedi [Installare lilOS da una release](ricette.md#installare-lilos-da-una-release)) ha le versioni in `releases/<versione>`, i dati accanto a `run.js`, e il kernel serve anche la pagina. Un amministratore lo aggiorna dall'AppStore; una copia di sviluppo no (si aggiorna con git). `info()` di `systemReleases` dice in quale modalità sei. Contratti: [API → lilOS come pacchetto](api.md#lilos-come-pacchetto-systempackagejs). Per fare una release: `npm run release -- <cartella del repository ufficiale>` ([ricetta](ricette.md#pubblicare-una-versione-di-lilos)).
- **Senza pagina (`"ui": false`).** Con `ui: false` in `config.json` il kernel non serve la pagina: fuori da `/api/` ogni richiesta ha un `404` vuoto, le app di sistema non si installano e la licenza si accetta nella console. Si usa dal comando `lilos` (modulo `terminal-cli`). Riferimento: [lilOS senza UI](api.md#lilos-senza-ui-ui-false), [`terminal-cli`](api.md#terminal-cli); decisione [D86](../interna/decisioni.md#d86-lilos-senza-ui-e-il-comando-lilos). Per provarlo da una copia del repository: `npm run lilos -- --help` (con il kernel acceso).
- Se nella configurazione non c'è un modulo di accesso lilOS ha un solo utente e il kernel accetta solo `host` 127.0.0.1.
- All'avvio, se il browser ha dati di prima del kernel (`lilos:*` in `localStorage`), lilOS propone di portarli nel tuo account (solo se la tua cartella è vuota).

Dopo aver modificato `vite.config.js` (o se lo crei) riavvia `npm run dev`: un server già avviato non vede un file di configurazione creato dopo il suo avvio, e la pagina dà errore 500 su `src/main.js`. Vite non osserva `system/` (kernel, pacchetti installati, dati dei moduli): su Windows il suo watcher tiene aperta ogni cartella e un modulo che rinomina una cartella appena estratta (clangd di `arduino`) fallirebbe con `EPERM`.

Non ci sono dipendenze a runtime: solo Vite come strumento di sviluppo (le dipendenze dell'Editor e delle altre app ufficiali sono in `plugins/package.json`). Il codice è JavaScript moderno (moduli ES, campi privati `#`) senza framework e senza TypeScript.

In sviluppo `window.lilos` espone `{ bus, canvas, desktop, taskbar, wm, workareas, workspaces, settings, shortcuts, fs, history, kernel }` per provare le API dalla console del browser:

```js
lilos.canvas.animateTo(0, 0, 2)
lilos.bus.on('app:launch', console.log)
lilos.desktop.arrange()
lilos.settings.set('accent', '#30a46c')
lilos.shortcuts.list()
lilos.fs.children(lilos.fs.resolve('/Scrivania').id)
```

Per ripartire dalla scrivania iniziale: Pannello di controllo → Archiviazione → «Scrivania e file iniziali», oppure accedi con un utente nuovo. I dati dell'utente stanno nel database del kernel: `localStorage.clear()` non basta.

### Il programma lilOS (`lilos-desktop/`)

`lilos-desktop/` contiene il **programma lilOS**: un guscio Electron che apre lilOS in una finestra, su Windows, macOS e Linux, e fa girare sul computer anche il kernel e PostgreSQL. È un progetto a parte, con il suo `package.json` e le sue dipendenze (non usa quelle di questa cartella). Due cartelle:

- **`lilos-desktop/development/`**: dove si lavora. Ha il suo [README](../../lilos-desktop/development/README.md) con struttura, runtime incluso, pubblicazione e limiti.
- **`lilos-desktop/production/`**: la copia che costruisce la pubblicazione. La rifà `npm run release:desktop` da `development/` (solo il committato, minificato); con il tag `release-vX.Y.Z` (X.Y.Z = versione di lilOS) il workflow `.github/workflows/lilos-desktop.yml` ne ricava gli installer. Vedi [Processo](../interna/processo.md#rilascio).

Per provarlo in sviluppo:

```bash
cd lilos-desktop/development
npm install
npm run runtime    # una volta: scarica Node 22, git, PostgreSQL e la release di lilOS in runtime/ (qualche centinaio di MB)
npm start          # apre il programma
```

- Il primo avvio mostra la scelta «Su questo computer», «Collegati a un server» o «Usa il lilOS già installato». Per la prima servono internet (il kernel scarica le app di sistema dal repository ufficiale) e `npm run runtime`.
- `LILOS_DESKTOP_DATA=<cartella>` sposta la cartella dei dati del programma (impostazioni, lilOS installato, database, log): serve per provare da zero senza toccare la propria copia.
- **Dentro VS Code** la variabile `ELECTRON_RUN_AS_NODE=1` può essere impostata dal terminale integrato e fa partire Electron come semplice Node: il programma non si apre. Toglila (`unset ELECTRON_RUN_AS_NODE` in bash, `Remove-Item Env:ELECTRON_RUN_AS_NODE` in PowerShell) o usa un terminale esterno.
- `npm run check` controlla che ogni file si legga, che ogni testo sia in inglese e in italiano e che `versions.json` sia completo.
- La pagina che il programma apre viene dal kernel che ha scelto, non da `npm run dev`. Per provare modifiche a lilOS dentro il programma, aggiungi `http://localhost:5173` (con `npm run dev` acceso) come server nel Pannello di controllo → Computer → Server: `http://` è ammesso solo per `localhost`, `127.0.0.1` e `[::1]`. Questo percorso non è stato provato.

## Struttura

Il codice è diviso in due parti:

- **`sdk/`**: l'SDK, cioè le basi riutilizzabili (utilità, eventi, salvataggio, componenti dell'interfaccia e i loro stili). Si importa come `@lilos/sdk`. Non dipende da nient'altro nel repository.
- **`src/`**: il sistema (scrivania, desktop, barra, menu di avvio), costruito sull'SDK.

```
index.html              shell: font, favicon, #app, script principale
vite.config.js          collega il nome @lilos/sdk alla cartella sdk/; inoltra /api al kernel; non osserva system/
jsconfig.json           lo stesso collegamento per l'editor
public/favicon.svg      logo
design/
  mockup.html           mockup statico di riferimento per finestre e app
  settings-window.html  render approvato della finestra base delle impostazioni
sdk/                    @lilos/sdk (vedi sdk/README.md)
  index.js              unico punto d'ingresso: tutti gli export pubblici
  package.json          nome, versione, export ("@lilos/sdk", "@lilos/sdk/kernel", stili)
  core/                 utilità senza interfaccia
    dom.js              h(), svg(), isEditing(), trackDrag()
    events.js           Emitter e bus di sistema
    storage.js          persistenza JSON: in memoria e sincronizzata col kernel (o su localStorage senza kernel), uid()
    session.js          utente (quello collegato al kernel) e lingua correnti
    locale.js           lingua del sistema (impostazione `language`) e traduzioni delle app (`locale`, `LANGUAGES`)
    i18n.js             il motore delle traduzioni, senza import: gira nella pagina, nelle sandbox, nei worker e nel kernel; anche `parseLanguagePack`, `matchLanguage` e `textDirection` dei pacchetti di lingua
    strings.js          `defineLater`: i testi dei file che `locale.js` importa (kernel.js…) e di quelli che girano anche nel kernel
    kernel.js           client del kernel: richieste, accesso, sincronizzazione per differenze
    apps.js             app installate (elenco, installa, aggiorna, rimuovi)
    notifications.js    notifiche per l'utente: elenco, invio, lette, cancellate, quante conservarne (le tiene il kernel, o la pagina)
    kernelSettings.js   le impostazioni del kernel e i limiti dei file che valgono per l'utente (`kernelSettings`, `DEFAULT_FILE_LIMITS`)
    settings.js         preferenze con valori predefiniti e tipi controllati
    shortcuts.js        scorciatoie da tastiera: comandi e combinazioni modificabili
    fs.js               file system virtuale: albero di cartelle, file e collegamenti
    net.js              rete: connessioni a server remoti e trasferimenti
    serial.js           porte seriali del computer dell'utente (Web Serial), canale per porta
    term.js             terminali remoti: host salvati, sessioni, canale dello schermo (WebSocket dietro una MessagePort)
    calls.js            richieste di rete fatte dal kernel (NetTest): invio, esecuzioni di collezioni, accessi OAuth, sessioni vive (WebSocket dietro una MessagePort)
    pipes.js            pipe sugli eventi: iscriversi a ciò che succede, cambiarlo o fermarlo (before / after, fasce, ordine dell'utente)
    pipeCatalog.js      gli eventi del sistema (file.open, file.read, file.write, app.launch…); da qui l'SDK esporta pipes e PipeStopped
    tags.js             tag colorati da mettere su file e cartelle; i tag invisibili nascondono i loro elementi
    history.js          UndoStack e history: annulla e ripeti, per chi ha il focus
    automation.js       automazioni: catalogo delle azioni, registrazione dei passi e gestori per rifarli
    schedule.js         pianificazione: operazioni a una data e ora o ripetute, fatte dal kernel (client delle rotte /api/schedule…); `schedule.rules` e `describe`
    scheduleRules.js    le regole della pianificazione: controllo, volte, fusi e ora legale, cron, parole, RRULE; importa solo `strings.js` per i suoi testi (gira anche nel kernel)
    db.js               contenuto dei file: dal kernel, con una copia in IndexedDB (interno)
    fileTypes.js        nome ed estensione; tipo, colore ed etichetta dall'estensione
  ui/                   componenti riutilizzabili
    icons.js            simboli SVG e logo
    charts.js           grafici in SVG senza dipendenze (`chart`); le parti in `charts/` (dati, scale, tipi, esportazione)
    ContextMenu.js      menu a comparsa
    toast.js            vecchio nome di una notifica da lilOS (`notifications.send`)
    avatar.js           iniziali dell'utente
    appIcon.js          icona di un'app: quadrato colorato col simbolo ritagliato
    controls.js         controlli dei moduli (interruttore, casella, menu, segmenti, opzioni, colori…)
    resizeHandle.js     barra che ridimensiona un pannello (mouse, doppio clic, tastiera)
    shortcutField.js    editor delle combinazioni di un comando
    selectionGesture.js selezione trascinando: rettangolo o percorso libero
    Window.js           cornice di una finestra
    SettingsView.js     impaginazione a tab delle impostazioni
    SettingsWindow.js   base di ogni finestra di impostazioni
    messageBox.js       messaggi, scelte e valori da compilare sopra una finestra
  styles/
    index.css           importa i file seguenti: è @lilos/sdk/styles.css
    tokens.css          colori, raggi, ombre, font, altezza della barra
    base.css            reset e classi di base (.ico, .logo)
    components.css      app-icon, avatar, menu
    controls.css        controlli dei moduli
    window.css          cornice delle finestre
    settings.css        impaginazione delle impostazioni
system/
  kernel/               il backend (vedi Architettura → Kernel)
    config.json         moduli attivi, porta, origini, app
    repos.json          i repository aggiunti da un amministratore (ignorato da git; l'ufficiale non c'è: è sempre presente)
    run.js              avvia il kernel e lo riavvia quando esce con il codice 75 (npm run kernel); in un lilOS installato avvia la versione di current.json e prova quelle nuove
    cli.js, setup.js    comandi dei moduli (kernel:cli) e installazione delle loro dipendenze (kernel:setup)
    lilos.mjs           il comando lilos (modulo terminal-cli): trova il cli.js della versione in uso e lo lancia (npm run lilos); tools/install.js lo copia accanto a run.js con lilos.cmd / lilos
    src/                kernel.js, modules.js, services.js, config.js (sviluppo o installato), jsonFile.js (file JSON scritti interi e sicuri, ctx.jsonStore), settings.js (il catalogo delle impostazioni del kernel e i loro livelli), files.js (i limiti dei file, le quote e i caricamenti a pezzi), http.js, ws.js (WebSocket senza librerie, anche client), strings.js (i testi del kernel: `Text`, `defineStrings`, `localize`), errors.js, main.js, web.js (la pagina, in un lilOS installato)
      net/              la rete: drivers.js (contratto dei protocolli), network.js (connessioni e sessioni), transfers.js (trasferimenti), secrets.js (password cifrate), signin.js (l'accesso al proprio account sul sito del fornitore), oauth.js (le app Microsoft e Google e i token), knownHosts.js (i server confermati, anche per i terminali e per NetTest), guard.js (dove ci si può collegare e le eccezioni dell'amministratore), connect.js (una connessione TCP o TLS per una richiesta dell'utente), http.js (il client HTTP del kernel); dati in net/ accanto a config.json (ignorata da git)
      schedule/         la Pianificazione nel kernel: index.js (controlli, esecuzione, corse nel browser, avvisi), what.js (le azioni), notify.js, copy.js, web.js, command.js, collection.js
      calls/            le richieste di NetTest nel kernel: index.js (Calls), request.js (HTTP), auth.js, oauth.js, vars.js, runner.js (richieste e collezioni), scripts.js e sandbox.js (gli script), sessions.js (sessioni vive), drivers.js (contratto dei protocolli e ws, sse, tcp, tls, udp), home.js
      term/             i terminali remoti: drivers.js (contratto dei protocolli), terminals.js (host salvati e sessioni, comandi su un host), screen.js (schermo da ridare e codifiche); dati in term/ accanto a config.json (ignorata da git)
      api/              session.js (accesso), home.js (file, impostazioni, avvio), settings.js (impostazioni del kernel e spazio degli utenti), net.js (rete: connessioni e trasferimenti), term.js (terminali remoti: host, sessioni, WebSocket), calls.js (richieste di NetTest: invio, esecuzioni, accessi OAuth, sessioni, WebSocket), apps.js (app installate), store.js (repository, moduli, riavvio), packages.js (installare e togliere pacchetti con le loro dipendenze), system.js (versioni di lilOS), services.js (servizi delle app, flusso di eventi, anche quelli dei moduli), notifications.js (notifiche), schedule.js (pianificazione), languages.js (pacchetti di lingua: elenco, strings, installazione, rimozione)
      apps/             manifest.js, permissions.js, sources.js (git), repos.js (repository e cataloghi), languagePackage.js (pacchetti di lingua: `language.json`, installazione, rimozione), installer.js (app), modulePackage.js (moduli), dependencies.js (dipendenze tra pacchetti: piano, installazione in ordine, rimozione), systemPackage.js (lilOS stesso: versioni affiancate, aggiornamento, prova), appServices.js (servizi delle app: chi parte, quando, ripartenze, registro), serviceApi.js (l'oggetto lilos dentro un servizio)
    modules/
      users-basic_1.1.0/    utenti e accesso (users.json, ignorato da git)
      fs-postgres_1.2.0/    file system in PostgreSQL (schema.sql, docker-compose.yml)
      netfs-ftp_1.1.0/      protocolli FTP e FTPS (basic-ftp)
      netfs-webdav_1.1.0/   protocollo WebDAV (solo Node)
      netfs-smb_1.1.0/      protocollo SMB 2 e 3 (lib/smb3-client: copia della libreria, vedi VENDORED.md)
      ssh_1.0.0/            SSH e SFTP (ssh2): prende il posto di term-ssh e netfs-sftp
      term-telnet_1.1.0/    terminali remoti: Telnet, anche su TLS
      term-rlogin_1.1.0/    terminali remoti: rlogin
      term-supdup_1.1.0/    terminali remoti: SUPDUP (tradotto per xterm)
      services-isolate_1.2.0/  esegue i servizi delle app: un processo per servizio, il codice in un isolato V8 (index.js, runner.js; isolated-vm); lilos.home dalla 1.1.0, tempo e stop di una richiesta dalla 1.2.0; ci girano anche gli script di NetTest
      netfs-local_1.0.0/    cartelle del computer del kernel in Rete (copia di sviluppo di plugins/modules/netfs-local)
      scheduler_1.1.0/      la Pianificazione (obbligatorio): operazioni, orologio, storico (scheduler.json e history.json, ignorati da git)
      notifications-basic_1.1.0/  notifiche degli utenti (notifications.json, ignorato da git)
    tools/pack.js      calcola gli hash e firma un pacchetto di app
    tools/install.js   prima installazione di lilOS da una release (cartella con run.js, current.json, releases/); --settings <file> per lilos-install.json
    tools/image.js     fa l'immagine di un lilOS installato e fermo (src/image.js)
    tools/lilos-install.json  le impostazioni di installazione predefinite, portate dalla release (src/installSettings.js; src/firstStart.js le applica al primo avvio)
examples/apps/note/     app di esempio (lilos.json, index.js)
lilos-desktop/          il programma lilOS (Electron): development/ (si lavora qui) e production/ (la copia da cui si pubblica; la crea «pubblica»)
  development/          src/ (main.js, windows.js, bridge.js, preload.cjs, web.js (le pagine web di NetWave), devices.js, files.js, drives.js, tray.js, updates.js, autostart.js, store.js, local/, pages/), scripts/ (fetch-runtime.mjs, check.mjs), build/linux/ (la sessione «lilOS»), electron-builder.yml, versions.json (vedi il suo README)
.github/workflows/      lilos-desktop.yml: al tag release-vX.Y.Z costruisce gli installer da lilos-desktop/production/ e crea la release GitHub
plugins/                sorgenti delle app e dei moduli ufficiali: src/<app>/, src/shared/, modules/<nome>/, scripts/ (build.mjs, publish.mjs, languages.mjs, credits.mjs, check-locales.mjs, vendor-tree-sitter.mjs), languages/<lingua>/ (i pacchetti di lingua), catalog.json, package.json; build/ (ignorato da git) è il risultato del build
scripts/
  host-shims.mjs        genera public/host/sdk.js e system.js (predev e prebuild)
  release.mjs           npm run release: la build di lilOS per il repository ufficiale (system/lilos)
  lilos-strings.mjs     legge dal codice tutte le tabelle dei testi di lilOS (`lilos:<parte>`): `node scripts/lilos-strings.mjs [--json]`
public/host/            sdk.js e system.js generati: ciò che le app di sistema importano come @lilos/sdk e @lilos/system
src/
  main.js               avvio: collega il kernel (boot) e poi importa system.js
  system.js             il sistema: importa gli stili, monta canvas, HUD, desktop, taskbar, finestre; mette l'SDK e @lilos/system in globalThis.__lilosHost
  systemApi.js          @lilos/system: l'API di sistema per le app di sistema
  boot/
    boot.js             sessione, accesso, trasferimento dei dati di prima, connessione; watchSession()
    screens.js          schermate di accesso, messaggi e attesa (DOM puro)
    migrate.js          dati che il browser aveva prima del kernel, portati nell'account una sola volta
    strings.js          `bootStrings` e `loadBootLanguage`: i testi di queste schermate e il pacchetto di lingua prima dell'SDK
  systemLanguage.js     `lang` e `dir` di `<html>`, pacchetti riletti quando cambiano, offerta di ricaricare (`connectLanguage`)
  systemSettings.js     impostazioni del sistema: valori predefiniti, applicazione, modo di selezione
  systemTrash.js        pulizia automatica del cestino (`setupTrash`)
  systemHistory.js      scorciatoie Ctrl Z / Ctrl Y, messaggi e voci di menu dell'annulla e ripeti
  systemFs.js           cartelle di sistema, riempimento al primo avvio, migrazione della vecchia scrivania
  items/
    targets.js          comandi sugli elementi (Apri, Rinomina, Elimina…) comuni a desktop e File Manager
    deskLinks.js        collegamenti sulla scrivania a file, cartelle e pagine web: crearli, aprirli, segnare quelli rotti (`addDeskLinks`, `openLink`, `locateLink`)
    confirmRemove.js    eliminare    confirmRemove.js    eliminare come dicono le impostazioni: cestino o definitivo, con o senza conferma
    fsHistory.js        azioni sul file system che finiscono in una cronologia (elimina, ripristina, crea, rinomina, sposta)
    itemDrag.js         trascinamento di file e cartelle, uguale in ogni vista (`markItem`, `dropZone`, `dragItems`)
    links.js            ordine della barra laterale del File Manager: voci fisse e collegamenti (`links`, `linkEntry`)
    properties.js       finestra "Proprietà…" di un file o una cartella (un collegamento a un'app apre quelle dell'app)
  tags/
    tagUi.js            pallini dei tag, mettere e togliere un tag, sottomenu Tag dei menu
  canvas/               la scrivania infinita
    Canvas.js           camera (spostamento e zoom), oggetti in coordinate mondo
    Minimap.js          mappa in miniatura cliccabile
    Hud.js              pannello con minimappa e controlli dello zoom
  desktop/              elementi sulla scrivania
    Desktop.js          selezione, trascinamento, rinomina, elimina, menu, salvataggio
    DeskWidget.js       un file disegnato dal widget della sua app (Note adesive)
    widgets.js          quale widget mostra un file (widgetFor) e come si carica
    reveal.js           mostrare o portare un elemento da un'altra scrivania (revealOnDesk, bringToDesk)
    DesktopItem.js      un singolo elemento (cartella, file, app)
    itemIcons.js        icone grandi di cartelle, file e workarea, con i segni (badge) delle app
    fixedItems.js       elementi fissi: Home, Documenti, Immagini, File Manager, Download, Cestino
    seed.js             elementi della Scrivania al primo avvio
  apps/
    registry.js         elenco delle app installate (nessuna è integrata), quali sono visibili nel workspace attuale, launch()
    launcher.js         da app:launch a finestre: carica l'app e la apre (una finestra per app e punto d'ingresso)
    entrypoints.js      punti d'ingresso delle app: callEntrypoint, connectEntrypoint, entrypointsOf
    controlPanels.js    le schede che le app di sistema aggiungono al Pannello di controllo (contributes.controlPanel): controlPanels, loadControlPanel
    startup.js          app che si aprono da sole all'ingresso (eventi system:ready e user:login)
    services.js         client dei servizi delle app nel kernel (services) e connectServices(): avvisi dei servizi
    appProperties.js    finestra "Proprietà…" di un'app: schede Generale, Permessi, Sicurezza
    pipes.js            le app installate nelle pipe (iscrizioni del manifesto e del codice, permessi) e la guardia dei file di un'app che manca
    appActions.js       voci che le app aggiungono al menu di file e cartelle (contributes.actions)
    systemEvents.js     gli eventi del catalogo che non passano da fs (finestre, workspace, impostazioni, app, sessione) e files:locked
    filePicker.js       finestra per scegliere un file o una cartella di lilOS
    open.js             quale app apre quale tipo di file
    openWith.js         finestra "Apri con"
    commands.js         scorciatoie delle app dichiarate nel registro
    packages/
      packages.js       app installate nel registro (le app di sistema si importano da qui: loadSystemApp) e operazioni per utente (install, update, uninstall)
      host.js           finestra di un'app non di sistema: in un iframe sandbox (isolata) o nella pagina, in uno Shadow DOM (non isolata)
      background.js     punti d'ingresso in background: iframe sandbox nascosto o Web Worker, arresto dopo 5 minuti, keepAlive
      isolation.js      come gira un'app (executionMode): isolata, non isolata, di sistema, remota
      methods.js        le richieste che l'app può fare (lilos.*), controllate con i permessi; uguali per finestre e background
      code.js           il codice dell'app e le librerie, controllati con gli hash; punti d'ingresso del manifesto
      bridge.js         l'oggetto lilos (lilosApi) e il codice che lo porta nella sandbox e nel Worker
      permissions.js    controllo dei percorsi dei permessi fs.read / fs.write; descrizione dei permessi in italiano
  workareas/            aree della scrivania che tengono insieme icone e finestre
    Workareas.js        gestore: appartenenza, workarea attuale, ridurre a icona, riaprire, spostare
    WorkareaFrame.js    il DOM di un'area: barra del titolo e bordi
    store.js            salvataggio in lilos:ws:<id>:workareas, validazione, limiti
    properties.js       finestra delle proprietà (titolo, descrizione, metadati)
  workspaces/           scrivanie separate
    Workspaces.js       gestore: elenco, cambio, creazione, eliminazione, app visibili, finestre ricordate
    WorkspaceSwitcher.js pulsante nella barra (colore e nome) e suo menu
    setup.js            avvio: carica l'elenco, migra i dati di prima dei workspace, ripara
    store.js            salvataggio in lilos:workspaces, validazione, limiti, chiavi lilos:ws:<id>:…
    info.js             cosa le app possono sapere dei workspace (nome e colore di un proprietario)
  input/
    sendKey.js          sendKey(): manda un tasto all'elemento col focus (tastiere a schermo)
  windows/
    WindowManager.js    finestre sulla scrivania: posizione, focus, trascinamento, barra, workspace di ogni finestra
  user/
    UserPage.js         pagina utente a tutto schermo; `signOut()`
    items.js            voci della pagina (`USER_PAGE_ITEMS`) e quali sono accese
    photo.js            foto profilo: scelta, ritaglio, validazione
  net/
    connect.js          collega la rete: connessioni come cartelle in Rete, eventi del kernel, apertura della finestra dei trasferimenti
    TransfersWindow.js  finestra Trasferimento dati (code, conflitti, annulla)
    TransfersButton.js  pulsante dei trasferimenti nell'area di notifica
  notifications/
    connect.js          collega campanella, finestra e scorciatoia; legge le notifiche all'avvio
    NotificationBell.js campanella con il numero da leggere e barra delle notifiche
    NotificationsWindow.js finestra Notifiche: elenco per giorno, segna lette, cancella
    card.js             una notifica (mittente, ora, livello, testo) e il clic che apre l'app
    notify.js           notify(): una notifica da lilOS stesso
  automation/           le automazioni nel sistema
    index.js            connectAutomation(): collega azioni, registratore ed elenco; pulsante REC; `automations` (@lilos/system)
    actions.js          le azioni di lilOS (lilos.create, lilos.move, lilos.setting…) e come si rifanno
    recorder.js         dagli eventi delle pipe e dalle finestre che si chiudono ai passi registrati
    document.js         il file .automata: controllo, riferimenti ai nodi, automazione da una registrazione
    runner.js           esecuzione: una passata per elemento, modelli, domande, conferme, errori
    library.js          l'elenco dei file .automata: voce Automazioni nel menu dei file, scorciatoie, avvio
    apps.js             le azioni dichiarate dalle app (contributes.automation) nel catalogo
  schedule/
    runner.js           connectSchedule(): le corse della Pianificazione che girano nel browser (aprire app e file, automazioni) e la finestra Operazioni in attesa
  host/                 desktop.js: lilOS dentro il programma lilOS (numero sull'icona, notifiche del sistema, scelta dei dispositivi, link lilos://, chiavette USB in Rete); non fa niente in un browser
  taskbar/
    Taskbar.js          barra delle applicazioni: pulsante logo, area finestre, area di notifica, utente (pulsante) e orologio (il pulsante workspace lo aggiunge Workspaces)
    StartMenu.js        menu di avvio a pagina intera: ricerca, preferite, schede (recenti, workarea, categorie), file recenti, pulsanti dei workspace
    usage.js            preferite e storia d'uso del menu per workspace (lilos:ws:<id>:launcher)
    BackgroundApps.js   icona con le app in background che sono rimaste attive (keepAlive) e "Ferma" (nell'area di notifica)
    PendingUpdates.js   pulsante delle app aggiornate da riavviare (nell'area di notifica)
    Clock.js            data e ora
  styles/               stili del sistema, uno per area
    canvas.css          scrivania, HUD, minimappa
    desktop.css         elementi del desktop
    workareas.css       aree, barra del titolo, finestra delle proprietà
    workspaces.css      pulsante nella barra, finestre nascoste, pallino del proprietario
    boot.css            schermate di accesso e di avvio
    packages.css        finestre delle app installate
    tags.css            pallini dei tag sulle icone e nell'elenco del File Manager
    taskbar.css         barra delle applicazioni
    notifications.css   area di notifica, campanella, barra delle notifiche e finestra Notifiche
    schedule.css        finestra Operazioni in attesa
    start-menu.css      menu di avvio
    user-page.css       pagina utente e foto sugli avatar
```

## Architettura

### Avvio

`src/main.js` fa solo due cose: importa gli stili dell'avvio, esegue `boot()` (accesso e collegamento al kernel, vedi [Il frontend e il kernel](#il-frontend-e-il-kernel)) e poi importa `src/system.js`. Se il kernel non è raggiungibile il sistema non parte. `system.js` importa i CSS e crea i componenti in quest'ordine:

```
globalThis.__lilosHost  l'SDK e @lilos/system, per le app di sistema (/host/sdk.js, /host/system.js)
registerPackages()    le app installate nel registro (i workspace mostrano ogni app che trovano)
setupFileSystem()     cartelle di sistema condivise (Documenti, Immagini, Download, Sistema)
setupWorkspaces(…)    carica i workspace, migra e ripara, imposta quello attuale in fs
Canvas(root, { key }) la scrivania, a tutto schermo sopra la barra; camera del workspace attuale
createHud(canvas)     pannello in basso a destra
Desktop(canvas, desk, layoutKey)  gli elementi della scrivania del workspace attuale
Taskbar(root)         barra delle applicazioni, che crea a sua volta lo StartMenu e la campanella delle notifiche
WindowManager(…)      finestre sulla scrivania e pulsanti nella barra
connectLauncher(wm)   apre le app quando arriva app:launch (e riapre quelle salvate: restore)
Workareas(…, { key }) aree della scrivania: usa canvas, desktop, wm e launcher
Workspaces(…)         cambio di workspace, pulsante nella barra; riapre le finestre salvate fuori dalle workarea
connectPackages(…)    operazioni di installazione per l'utente (la prima volta che incontra un'app)
```

Il file system si prepara prima di tutto il resto: `setupWorkspaces` deve girare quando nessun workspace è ancora impostato in `fs` (tutto è visibile), perché assegna proprietari e crea le scrivanie.

Prima di tutto `system.js` importa `systemSettings.js`, che dichiara le impostazioni e applica quelle globali (colore principale, animazioni). Poi collega le altre: `snap` al desktop, `minimap` all'HUD, e il focus delle finestre alle scorciatoie del desktop.

Ogni componente crea il proprio DOM, lo aggiunge alla pagina e registra i propri listener. Non c'è uno store globale: lo stato vive nei componenti, e quello che deve sopravvivere al ricaricamento passa da `storage`.

### Livelli

```
document.body
├─ #app
│  ├─ .canvas            position: fixed, sopra la barra
│  │  └─ .world          trasformato dalla camera: translate(x, y) scale(s)
│  │     ├─ .ditem.obj   elementi del desktop (z-index 1, 1000 mentre si trascinano)
│  │     └─ .window.obj  finestre (z-index da 100, in ordine di sovrapposizione)
│  ├─ .hud               z-index 8000
│  └─ .taskbar           z-index 9000
├─ .user-page            z-index 8800: sopra scrivania, finestre e HUD, ma non sulla barra (finisce dove inizia)
├─ .start-menu           z-index 9500
└─ .menu                 z-index 9600 (al massimo uno)
```

`.world` ha una `transform`, quindi crea un proprio contesto di sovrapposizione: gli `z-index` degli oggetti sulla scrivania valgono solo tra loro e non interferiscono con HUD, barra e menu.

### Coordinate

Ci sono due sistemi di coordinate:

- **Schermo**: pixel del viewport (`clientX`, `clientY` degli eventi).
- **Mondo**: posizione degli oggetti sulla scrivania, in pixel a zoom 100%.

La camera `{ x, y, s }` lega i due: `schermo = mondo × s + (x, y)`, misurato dall'angolo in alto a sinistra del canvas. Per convertire un punto dello schermo usa `canvas.toWorld(clientX, clientY)`. Per sapere quale parte del mondo è visibile usa `canvas.viewRect()`.

Gli oggetti si posizionano con `left` e `top` in coordinate mondo. Il canvas li misura con `offsetLeft`, `offsetTop`, `offsetWidth` e `offsetHeight`, che non risentono della trasformazione. Per questo un oggetto **non deve** posizionarsi con `transform`, altrimenti minimappa, "Mostra tutto" e `rectOf()` lo vedrebbero nel punto sbagliato.

Durante un trascinamento lo spostamento dello schermo va diviso per lo zoom: `mondo += delta / canvas.cam.s`.

### Input

Il canvas ascolta `pointerdown` **in fase di cattura**. Avvia uno spostamento della vista, e blocca l'evento, quando:

- si preme il tasto centrale ovunque, tranne sugli elementi con `data-pan="native"` (o loro discendenti), che tengono il tasto centrale per sé (lilOS 1.38.2: la tela `LogicCanvas` e la finestra di Logic Studio, che dalla 1.69.0 sono dell'app);
- è premuto Spazio;
- su uno schermo touch, un dito si appoggia su un punto vuoto.

Il tasto sinistro su un punto vuoto (nessun antenato `.obj`) **non** sposta la vista: il canvas emette `background:press` e, se il puntatore non si muove, `background:click`. Il desktop usa `background:press` per il rettangolo di selezione e la selezione a mano libera (`selectionGesture` dell'SDK; il modo dipende dai modificatori, vedi `selectionMode` in `systemSettings.js`).

In tutti gli altri casi l'evento arriva all'oggetto sotto il puntatore, che lo gestisce come vuole (gli elementi del desktop avviano la selezione e il trascinamento).

Il menu contestuale del browser è disattivato su tutta la scrivania; il canvas emette `background:contextmenu` solo se nessun oggetto ha già gestito l'evento (`defaultPrevented`).

La rotella fa zoom ovunque, tranne sugli elementi con `data-wheel="native"` (o loro discendenti), dove scorre normalmente. Ctrl + rotella fa sempre zoom.

Tastiera: le scorciatoie passano tutte dal registro `shortcuts` dell'SDK. Ogni componente registra i propri comandi (con `when` per dire quando sono attivi) e un solo listener su `window` li esegue; l'utente cambia le combinazioni dall'app Pannello di controllo. Restano fuori dal registro solo i tasti di navigazione (frecce, Invio ed Esc nei menu e nei tab, Spazio + trascina). Il menu contestuale, il menu di avvio e la rinomina, quando sono attivi, fermano la propagazione dei tasti e così "possiedono" la tastiera.

### Comunicazione

I componenti si parlano in due modi:

- **Eventi del componente**: `Canvas` estende `Emitter` ed emette `camera`, `change`, `background:press`, `background:click` e `background:contextmenu`. La minimappa ascolta `change`, il desktop gli eventi `background:*`.
- **Bus di sistema** (`bus` dell'SDK): per le richieste che attraversano il sistema. Oggi `app:launch` (avviare un'app) e `item:open` (aprire una cartella o un file). Chi li emette non sa chi li gestirà: `app:launch` lo gestisce `connectLauncher`; `item:open` di una cartella la apre nel File Manager, di un file per ora viene solo scritto in console.
- **Impostazioni** (`settings` dell'SDK): chi dipende da una preferenza la segue con `settings.watch(key, fn)`.

### File system

Cartelle, file e collegamenti alle app sono nodi del file system virtuale `fs` dell'SDK, un albero con radice `root` tenuto in memoria e salvato nella cartella dell'utente del kernel (senza kernel, in `lilos:fs`). Il contenuto dei file passa dal kernel (`fs.read` / `fs.write`, asincroni; IndexedDB ne tiene una copia).

- Le cartelle di sistema condivise (Documenti, Immagini, Download, Sistema) sono create da `setupFileSystem()` (`src/systemFs.js`); la cartella Scrivania è creata per ogni workspace da `setupWorkspaces()`. Nessuna di queste si può rinominare né eliminare. Sistema è nascosta: `setupFileSystem()` la passa a `fs.setHiddenNodes`, quindi `fs.children()` non la mostra.
- La **scrivania è la vista della cartella `/Scrivania` del workspace attuale**: il `Desktop` crea, rinomina ed elimina tramite `fs` e si aggiorna sugli eventi `change`. Le posizioni sono salvate a parte, in `lilos:ws:<id>:desktop-layout`.
- L'app **File** è un'altra vista dello stesso albero: quello che cambia da una parte si vede subito nell'altra.
- I comandi Apri, Rinomina, Elimina, Seleziona tutto e Togli la selezione sono comuni: `src/items/targets.js` li registra una volta e li esegue sulla vista attiva (il desktop se nessuna finestra ha il focus, altrimenti la finestra del File Manager attiva).

### Trascinare file e cartelle tra le viste

Scrivania, File Manager e pannello dell'Editor trascinano file e cartelle con lo stesso modulo, `src/items/itemDrag.js`, senza conoscersi: una vista marca i suoi elementi (`markItem`, attributo `data-node`), registra le aree che accettano rilasci (`dropZone`) e avvia il trascinamento su `pointerdown` (`dragItems`). Il bersaglio si cerca nel DOM sotto il puntatore, e lo spostamento (`moveNodes`) è un solo passo nella cronologia della vista da cui si parte. L'ordine della barra laterale del File Manager, con i collegamenti, è in `src/items/links.js`. Perché è fatto così: [D30](../interna/decisioni.md#d30-un-solo-modulo-di-trascinamento-per-tutte-le-viste-di-file-e-cartelle). Per usarlo in una vista nuova: [ricette](ricette.md#rendere-trascinabili-file-e-cartelle-in-unapp), contratti in [api.md](api.md#itemdragjs).

### Annulla e ripeti

Ogni posto che ha azioni da annullare tiene una `UndoStack` e la collega a un suo elemento con `history.attach` (SDK): la scrivania è la cronologia **radice** (`desktop.history`), ogni finestra del File Manager ha la sua, il pannello della cartella dell'Editor la sua, il testo dell'Editor usa quella del browser. Ctrl Z e Ctrl Y (registrati da `src/systemHistory.js`) non sanno chi li riceve: `history.resolve()` parte dall'elemento con il focus e sale tra i genitori fino al primo con un gestore. Senza focus vale la finestra attiva; una finestra senza cronologia (Pannello di controllo) non fa nulla, e non tocca la scrivania dietro; senza finestra attiva vale la scrivania. Nei campi di testo Ctrl Z resta al browser, salvo gestori con `text: true`. Eliminare è annullabile perché di norma sposta nel cestino (`fs.trash`, annullare è `fs.untrash`, vedi [D28](../interna/decisioni.md#d28-il-cestino-è-una-seconda-radice-nascosta-del-file-system)); con l'eliminazione definitiva `fs.snapshot` copia i nodi e i contenuti prima di `fs.remove`. Le cronologie stanno solo in memoria. Dettagli in [api.md](api.md#sdkcorehistoryjs) e [ricette](ricette.md#aggiungere-annulla-e-ripeti-a-unapp).

### Aprire i file

Un file si apre con l'app associata alla sua estensione (se è visibile nel workspace attuale; altrimenti compare "Apri con", che propone solo le app visibili): le app dichiarano nel manifesto le estensioni che aprono (`contributes.fileTypes`, nel registro `opens`), l'utente cambia le associazioni nel Pannello di controllo → Usabilità → Tipi di file. Senza app associata compare la finestra "Apri con" (`src/apps/openWith.js`). Tutto passa da `openFile(node)` in `src/apps/open.js`, usato da `system.js` (per `item:open`) e dal File Manager. L'app riceve `args.file`.

Le scorciatoie di un'app sono dichiarate nel registro (`commands`) e registrate all'avvio, così compaiono nel Pannello di controllo anche prima di aprire l'app; la finestra dell'app fornisce il gestore con `handleCommand`.

### Pipe, dati delle app sui file e voci di menu

Ogni operazione che le app possono guardare o cambiare (aprire, leggere e salvare un file, avviare un'app, e molte altre) è un *evento* di un catalogo (`sdk/core/pipeCatalog.js`), e il motore (`sdk/core/pipes.js`) lo fa passare da una catena di gestori, prima (`before`) e dopo (`after`, in ordine inverso) l'operazione. `fs.read`, `fs.write`, `openFile` e il launcher chiamano `pipes.around`; le operazioni immediate di `fs` chiamano `pipes.runSync` e `pipes.notify`; `src/apps/systemEvents.js` manda gli altri. Un'app installata entra nella catena dal manifesto (`contributes.pipes`: lilOS avvia il suo background quando serve) o dal codice (`lilos.pipes.subscribe`), con i permessi `pipe:<evento>` o `pipe.own:<evento>` (`src/apps/pipes.js`). Un'app aggiunge eventi suoi (`<id app>.<una parola>`) con `contributes.events` nel manifesto, o con `lilos.pipes.define`, e li fa partire con `lilos.pipes.run`. Un gestore che sbaglia o non risponde in 15 secondi fa fallire l'operazione. Riferimento: [pipes](api.md#sdkcorepipesjs-e-sdkcorepipecatalogjs) e [decisione D47](../interna/decisioni.md#d47-pipe-sugli-eventi-dati-delle-app-sui-file-e-filecrypt); ricetta: [Intervenire su un evento con una pipe](ricette.md#intervenire-su-un-evento-con-una-pipe).

I nodi del file system possono portare `apps`: un piccolo oggetto per app (1 KB, al massimo 8 app e 2 KB in tutto) che solo quell'app scrive (`fs.setAppMeta`, `lilos.files.setMeta`, `fs.write(…, { mark })`). Con `content: true` il contenuto è dell'app: senza di lei lilOS non lo apre. Il campo viaggia verso il kernel con il nodo (`/api/fs/sync`).

Con `ui.menus` un'app aggiunge voci al menu di file e cartelle (`contributes.actions`, `src/apps/appActions.js`) e un segno sull'icona di ciò su cui ha dati (`contributes.badge`, `itemBadges` in `src/desktop/itemIcons.js`). FileCrypt, nel repository ufficiale, è la prima app che usa tutto questo.

### Automazioni

Con l'app Automata ([D64](../interna/decisioni.md#d64-le-automazioni-operazioni-con-un-senso-dichiarate-dalle-app)) l'utente registra quello che fa e lo rifà. Un passo è un'*azione* con parametri, non un clic. Il catalogo e la registrazione stanno nell'SDK (`sdk/core/automation.js`); le azioni di lilOS sono in `src/automation/actions.js` e il registratore le ricava dagli eventi delle pipe e dalle finestre che si chiudono; le azioni di un'app le dichiara il manifesto (`contributes.automation`) e l'app dice cosa ha fatto l'utente con `automation.record` (app di sistema) o `lilos.automation.record` (app installate). Rifare un passo vuol dire chiamare una finestra dell'app che mostra il file (`automation.handle`, app di sistema) o un suo punto d'ingresso (`entry`). Mentre lilOS rifà un passo non registra (`automation.quiet`). L'automazione è un file `.automata` (`src/automation/document.js`), di serie in `~/Automazioni`; `src/automation/library.js` li elenca e dà la voce «Automazioni» al menu di file e cartelle. Ricetta: [Rendere registrabile un'azione della tua app](ricette.md#rendere-registrabile-unazione-della-tua-app).

### Pianificazione

Le operazioni a una data e ora o ripetute ([D68](../interna/decisioni.md#d68-la-pianificazione-un-modulo-obbligatorio-del-kernel-con-le-azioni-nel-kernel)) le **fa il kernel**, anche a lilOS chiuso. Tre pezzi:

- **Il modulo `scheduler`** (`system/kernel/modules/scheduler_1.1.0/`, servizio `scheduler`) tiene le operazioni, l'orologio e lo storico. È **obbligatorio** (`REQUIRED_MODULES` in `modules.js`): viene con lilOS, il kernel lo rimette se manca e non si rimuove. Non sa cosa fa un'operazione.
- **`system/kernel/src/schedule/`** controlla l'azione prima di salvarla (`what.js`) e la esegue quando il modulo lo chiede: promemoria, servizio di un'app, copia di una cartella, richiesta web, comando del Terminale, collezione di NetTest (`collection.js`: lo stesso motore dei pulsanti di NetTest). Apre le app e le automazioni **nel browser** mandando `schedule.due` alle pagine dell'utente (`src/schedule/runner.js`); la prima che la prende la fa.
- **Le regole** (`sdk/core/scheduleRules.js`, che importa solo `strings.js` per i suoi testi) sono lo stesso codice nella pagina (editor, anteprima delle volte), nel kernel (l'orologio) e nelle app (calendari). Niente libreria esterna: il modulo deve stare dentro lilOS senza dipendenze.

L'app **Pianificazione** (`plugins/src/scheduler`) è la finestra; l'SDK ha `schedule`; le app installate hanno `lilos.schedule` con i permessi `schedule`, `schedule.read` e `schedule.move`. Le automazioni di Automata partono da sole all'accesso e all'arrivo di file (`launch.triggers` `login` e `folder`, `src/automation/triggers.js`, nella pagina, solo con lilOS aperto); a un'ora o ogni tot minuti sono operazioni della Pianificazione (`what.type: 'automation'`), che la pagina esegue come quelle che partono da sole (`runByItself`: in silenzio, o nella finestra di Automata se chiedono qualcosa). Automata 1.2.0 sposta in Pianificazione i vecchi motivi `time` ed `every` (punto d'ingresso `triggers`, avviato da lilOS all'accesso finché ne restano). Un calendario separato si appoggia a `schedule.tasks()` (con la regola come RRULE di iCalendar), `occurrences`, `move` e ai punti d'ingresso `edit`, `create` e `history` della Pianificazione. Contratti: [API → Pianificazione](api.md#pianificazione-schedule-apischedulejs), [SDK](api.md#sdkcoreschedulejs-e-sdkcoreschedulerulesjs) e [`scheduler_1.1.0`](api.md#scheduler_110). Ricetta: [Pianificare operazioni da un'app](ricette.md#pianificare-operazioni-da-unapp).

### Logic Studio

Programmi fatti di blocchi collegati tra loro, che girano nel kernel anche a lilOS chiuso ([D88](../interna/decisioni.md#d88-logic-studio-motore-pacchetti-ide-finestre-dei-progetti), lilOS 1.37.0). **Dalla 1.69.0 lilOS è staccato da Logic Studio** ([D110](../interna/decisioni.md#d110-lilos-staccato-da-logic-studio-moduli-e-marketplace-di-logic-studio)): lilOS non ne conosce né il codice né i formati, e l'SDK non esporta più niente di Logic Studio (restano i grafici, `ui/charts.js`). Logic Studio andrà in un repository privato, GexyLab/LogicStudio4Lilos; la sua build sta nel repository ufficiale.

- **Il motore** è il modulo del kernel `logicstudio-engine` (`plugins/modules/logicstudio-engine/`, servizio `logicstudio`, 2.0.0): `index.js` (API HTTP e WebSocket, Marketplace), `worker.js` (un `worker_thread` per utente), `cli.js` (il comando `lilos logic`, registrato nel servizio `terminal-cli`) e `lib/` (`runtime.js` il flusso dei dati, `supervisor.js` programmi, worker e quote, `project.js` il controllo dei documenti, `registry.js` i blocchi e le componenti registrati, `modules.js` i moduli installati, `sources.js` le fonti, `lsmodule.js` il manifesto dei moduli, `consoles.js`, `limits.js`, `logs.js`, `secrets.js`, `settings.js`). Il thread principale è il *broker*: esegue come l'utente tutto ciò che un blocco chiede al kernel.
- **I moduli** di blocchi e componenti non sono più moduli del kernel: sono cartelle `plugins/logicstudio-modules/<nome>/` (`lsmodule.json`, `blocks.js`, `components.js`, `docs/`, `server.js`, `credits.json`), con il nome corto (`core`, `charts`, `db`…). Li costruisce `scripts/build.mjs` (`buildLsModule`) in `build/logicstudio-modules/` e li pubblica `publish:repo` nella cartella `logicstudio-modules/` del repository ufficiale, che **solo il motore legge** (non è nel catalogo dell'AppStore); il motore li installa da sé, dal Marketplace, «per me» o «per tutti». Ricetta: [Scrivere un modulo di Logic Studio](ricette.md#scrivere-un-modulo-di-logic-studio); contratti: [API → Logic Studio](api.md#logic-studio-il-motore-e-i-moduli).
- **L'app** è `logicstudio` (`plugins/src/logicstudio/`): `LogicStudioApp.js` (finestra, schede, barra), `workspace.js` (il progetto aperto), `schemaEditor.js`, `windowEditor.js`, `projectMap.js`, `inspector.js` (le proprietà: le porte si aggiungono solo lì), `fields.js` (i campi delle impostazioni, anche `textarea` e `color`), `bottom.js` (console e problemi), `run.js` (Prova e Attiva), `options.js` (le opzioni del progetto), `settings.js` (la finestra **Impostazioni di Logic Studio**: il mio uso, moduli, blocchi e componenti, pannelli), `market.js` (il Marketplace), `panel.js` (la scheda di Logic Studio nel Pannello di controllo: limiti, quote, programmi in esecuzione, hardware, moduli, riconoscimenti; solo amministratori), `createApp.js`, `home.js`. Il suo codice «da libreria» sta in `lib/`: `engine.js` (il client del motore, `logic`), `model.js` (gli schemi, le finestre, i progetti), `host.js` (`programWindows`: le finestre e le console dei programmi in esecuzione, e `runApp` per le app fatte da un progetto) e `ui/` (`LogicCanvas`, `LogicConsole`, `LogicUI`, `format`, `shapes`, `logic.css`). Non è API: era nell'SDK fino alla 0.52.x.
- **Nel sistema** restano solo le estensioni generiche che servono a Logic Studio e a chiunque altro: la scheda nel Pannello di controllo (`contributes.controlPanel`, punto d'ingresso `panel`), le opzioni `group` e `maximized` di `openWindow` e il servizio `terminal-cli`, vedi [API](api.md).
- **Formati**: `lilos-lsproj/1`, `lilos-lsch/1`, `lilos-lsui/1`, `lilos-lsapp/1` (JSON).

### Le app di sistema e il repository ufficiale

I sorgenti di File Manager, Editor, Pannello di controllo, AppStore, Pianificazione e delle altre app ufficiali stanno in questo repository, in `plugins/src/<app>/` (dal 3 novembre 2026, [D71](../interna/decisioni.md#d71-i-sorgenti-delle-app-ufficiali-e-dei-moduli-stanno-nel-repository-di-lilos-sotto-plugins); prima erano nel repository ufficiale), insieme ai moduli del kernel (`plugins/modules/<nome>/`). Sono però **pacchetti**: li installa il kernel dal repository ufficiale [GexyLab/lilos-plugins-official](https://github.com/GexyLab/lilos-plugins-official) (privato), che contiene solo il risultato del build (`apps/<id>/`, `modules/<nome>/`, `system/lilos/`). Decisioni: [D38](../interna/decisioni.md#d38-le-app-di-sistema-vengono-dal-repository-ufficiale-e-girano-dentro-lilos), [D41](../interna/decisioni.md#d41-le-app-di-sistema-mancanti-si-installano-allavvio-del-kernel). Contratti: [API → App di sistema](api.md#app-di-sistema) e [`@lilos/system`](api.md#systemapijs-lilossystem).

**Come girano.** Un'app con `system: true` nel manifesto (accettata dal kernel solo se viene dal repository ufficiale) è codice di lilOS: il sistema la importa con `import()` da `/api/apps/<id>/v/<versione>/<entry>` (`loadSystemApp` in `src/apps/packages/packages.js`), carica i fogli di stile elencati in `styles` e la esegue **nella pagina, senza sandbox**. Il suo export predefinito è `({ args, openWindow }) → Window`, come per ogni app. Con `required: true` l'app è necessaria: non si rimuove né si nasconde (nel registro è `system`).

**Come importano SDK e sistema.** Le app sono compilate a parte e non includono `@lilos/sdk` né `@lilos/system`: nel build sono "esterni" e diventano `/host/sdk.js` e `/host/system.js`. Quei file (`public/host/`, generati da `scripts/host-shims.mjs`) leggono `globalThis.__lilosHost`, che `src/system.js` imposta all'avvio con l'SDK e con `src/systemApi.js`. Così c'è una sola copia dell'SDK (un solo `fs`, una sola connessione al kernel). `@lilos/system` è l'API di sistema offerta alle app di sistema ([elenco](api.md#systemapijs-lilossystem)): è un contratto, togliere un export rompe le app installate.

**Come si lavora su un'app di sistema.** In questo repository, nella cartella `plugins/`:

1. Modifica `plugins/src/<app>/`. Ogni app ha un `app.json` (il modello del manifesto), un `locales.json` (le traduzioni) e un `README.md` (il testo che l'AppStore mostra nei dettagli del pacchetto). Il codice condiviso è in `plugins/src/shared/`: `FindBar`, `TabBar`, `fieldsForm`, `paramsForm`, `kvTable` (tabella di righe nome e valore che l'utente modifica, con le stringhe `shared.kv.*`; la usa NetTest), `highlight.js` e `highlight.css` (l'evidenziatore di sintassi, già dell'Editor, ora anche di NetTest), `inlineRename`, `trustPrompt`, `preview` e altri.
2. `npm install` (una volta, in `plugins/`), poi `npm run build` (o `npm run build -- editor` per una sola app; `app/scheduler` o `module/scheduler` quando un nome è sia di un'app sia di un modulo). Il build scrive in `plugins/build/` (ignorato da git): `build/apps/<id>/` con `lilos.json` (gli hash di ogni file), `dist/`, `locales.json` e `README.md`. Le app sono già minificate, in un solo `dist/index.js` tranne ciò che si carica a richiesta (worker, wasm, grammatiche dell'Editor). `--no-minify` lascia il codice leggibile.
3. **I moduli del kernel** (`plugins/modules/<nome>/`) si costruiscono con lo stesso comando in `build/modules/<nome>/`: il codice (`index.js` e ciò che importa, per esempio `lib/`) è unito e minificato in `index.js`; un `.js` in cima non raggiunto (il `runner.js` di `services-isolate`, avviato come processo a sé) è unito a parte; gli altri file (`module.json`, `README.md`, `package.json`, `package-lock.json`, `schema.sql`, `LICENSE`…) sono copiati così come sono. I pacchetti npm e quelli `node:` restano `import`: il kernel fa `npm ci`. `--no-merge` lascia il modulo com'è.
   **I moduli di Logic Studio** (`plugins/logicstudio-modules/<nome>/`, con `lsmodule.json` invece di `module.json`) si costruiscono con `npm run build -- lsmodule/<nome>` in `build/logicstudio-modules/<nome>/` (`buildLsModule`): ogni `.js` in cima (`blocks.js`, `components.js`, `server.js`, un worker) è unito e minificato a parte con ciò che importa, il resto (`docs/`, `README.md`, `package.json`…) è copiato, e il manifesto riceve `types`, `blockCount`, `componentCount` e `credits` (dal `credits.json` del modulo, `npm run credits`). Non sono moduli del kernel: vanno solo nel repository ufficiale, nella cartella `logicstudio-modules/`, e li legge solo il motore di Logic Studio ([Logic Studio](#logic-studio)).
4. Per rilasciare: alza `version` in `plugins/src/<app>/app.json` (o in `plugins/modules/<nome>/module.json`), fai commit su `development` e metti il tag annotato `app/<id>/vX.Y.Z` (o `module/<nome>/vX.Y.Z`).
5. Per **pubblicare**, in `plugins/`: `npm run publish:repo -- <copia del repository ufficiale>`. Senza nomi pubblica ciò che ha una versione diversa da quella del repository (o che manca); con i nomi solo quelli. Copia `build/apps` e `build/modules`, aggiorna `catalog.json` e stampa «vecchia → nuova» versione, da mettere nelle note di rilascio. Commit, push e tag del repository di destinazione si fanno a mano. Passaggi completi: [processo](../interna/processo.md#rilascio).

**Provare una modifica prima di pubblicarla.** Non c'è un server di sviluppo per le app: si provano dentro il lilOS di sviluppo. Alza `version`, fai commit su `development`, poi `npm run dev:update` (o `npm run dev:start`): la versione nuova va nel repository di sviluppo e l'AppStore del lilOS di sviluppo la offre come aggiornamento (vedi [Il kernel](#il-kernel-il-backend)). Un clone locale aggiunto come repository non conta come ufficiale (conta solo l'indirizzo `https://github.com/GexyLab/lilos-plugins-official`), quindi un'app di sistema non si installa da una cartella qualsiasi: solo dal repository di sviluppo, che il kernel legge al posto dell'ufficiale.

`reinstall` non serve a questo: riscrive lo stesso commit. E ogni versione ha un suo percorso in cache per sempre (`immutable`): se cambi codice senza alzare `version`, il browser tiene il vecchio.

**Se manca il repository.** Senza `git` o senza credenziali il kernel non installa le app di sistema (log: «App di sistema non installate»); lilOS parte, ma senza File Manager, Pannello di controllo, AppStore e Pianificazione. Si ripara correggendo l'accesso e riavviando il kernel.

### Workarea

Una workarea (`src/workareas/`) è un rettangolo della scrivania con un titolo. Non possiede nulla: **l'appartenenza è geometrica**. Un elemento del desktop o una finestra appartiene alla workarea aperta che contiene il suo centro, quindi spostarlo dentro o fuori, o ridimensionare l'area, cambia il contenuto senza altro lavoro. Le workarea aperte non si sovrappongono.

L'area è un oggetto del canvas (`.wa-area.obj`, messo sotto tutto il resto) che lascia passare il puntatore: solo barra del titolo e bordi lo prendono, dentro i clic arrivano alla scrivania, quindi selezione, menu e finestre funzionano come ovunque. Trascinare la barra sposta l'area con elementi e finestre.

`Workareas` tiene anche la **workarea attuale** (l'ultima in cui l'utente ha fatto clic o la cui finestra ha il focus) e restringe ad essa le richieste: `Desktop.scopeItems()` per Seleziona tutto, il riordino e il rettangolo di selezione, `canvas.fitScope` per Mostra tutto, `setLaunchScope()` del launcher per le app (una finestra per app per ambito, aperta dentro l'area).

Ridotta a icona, una workarea chiede a ogni finestra `canClose`, salva lo stato delle finestre delle app (`Window.getState`, posizione, dimensione, ridotta o no), le chiude, nasconde gli elementi e mette sulla scrivania un `DesktopItem` con `workarea` impostato, che non è un nodo del file system. Riaprendola, `launcher.restore()` ricrea le finestre. Lo stato delle finestre delle workarea aperte viene salvato anche mentre si lavora, per sopravvivere al ricaricamento. Vedi [Workarea](api.md#workareas) e la decisione D25.

### Workspace

Un workspace (`src/workspaces/`) è una scrivania separata: ha la sua cartella Scrivania, la sua vista, le posizioni degli elementi, le workarea, le finestre aperte e le app che mostra (quelle installate meno le nascoste). Documenti, Immagini e Download sono condivise. Vedi la decisione D27.

- **L'isolamento sta in `fs`.** La Scrivania di un workspace è una cartella `private` con `workspace` = id del proprietario. Con `fs.setWorkspace(id)` impostato, `fs` fa finta che le cartelle private degli altri workspace (e tutto ciò che contengono) non esistano: File Manager, selettori e pannello dell'Editor rispettano l'isolamento senza saperlo. Ogni nodo creato porta `workspace` (chi l'ha fatto), che non cambia se lo si sposta o rinomina; le cartelle di sistema condivise non hanno proprietario. Le viste che mostrano il proprietario (la colonna Workspace di File Manager) usano `describeWorkspace` di `src/workspaces/info.js`.
- **Cambiare workspace** (`Workspaces.switchTo`) salva il workspace lasciato (finestre, workarea, posizioni, vista), poi cambia in quest'ordine `fs.setWorkspace`, `wm.setWorkspace`, `canvas.useCamera`, `desktop.load`, `workareas.load`. Le finestre del workspace lasciato **restano aperte e nascoste** (classe `ws-away`), con il testo non salvato; ogni finestra appartiene al workspace che era attuale quando è stata aperta. I cambi sono messi in coda e uno alla volta.
- **App visibili per workspace.** Le app si installano in lilOS (per tutti) e ogni workspace può solo nasconderle. Il registro sa quali app sono `system` (le necessarie: File Manager, Pannello di controllo, AppStore; sempre visibili) e chiede a un filtro (`setInstalledFilter`, impostato da `Workspaces`) quali sono visibili nel workspace attuale. Menu di avvio, `launch` e "Apri con" lo rispettano. Quando un'app viene installata o rimossa, `Workspaces` la aggiunge o toglie a ogni workspace. Le associazioni dei tipi di file restano globali; preferenze, tema, scorciatoie e menu sono globali.
- **Finestre ricordate.** Le finestre delle app fuori da ogni workarea sono salvate per workspace in `lilos:ws:<id>:windows` (400 ms dopo ogni cambiamento e alla chiusura della pagina) e riaperte la prima volta che il workspace viene mostrato nella sessione.
- **Eliminare** non cancella mai file: la Scrivania diventa `/Documenti/Scrivania di <nome>` (rimossa se vuota), le finestre delle app passano nel workspace attuale (`wm.adopt`), quelle secondarie (selettori, proprietà delle workarea…) si chiudono, e nell'elenco salvato resta una voce "rimossa" perché i file creati da quel workspace dicano ancora di chi erano.
- **Avvio e migrazione**: `setupWorkspaces` fa nascere "Principale" dai dati di prima dei workspace e ripara elenco e scrivanie. Dettagli in [Dati salvati](api.md#lilosworkspaces).

### Tag

I tag (`tags` dell'SDK, `sdk/core/tags.js`) sono etichette colorate con un nome, uguali in tutti i workspace. Vedi la decisione D29.

- **Le definizioni stanno nell'SDK, l'assegnazione sui nodi.** Un nodo ha `tags` (id dei tag); si cambia con `fs.setTags`. `fs.tagged(id)` dà tutti gli elementi con un tag, ovunque il workspace attuale veda.
- **Invisibile significa nascosto.** `tags` comunica a `fs` i tag invisibili (`fs.setHiddenTags`, all'avvio e a ogni cambio). `fs.children()` esclude i nodi che ne hanno uno: è l'unico punto, quindi scrivania, File Manager, selettore, pannello dell'Editor e conteggi lo rispettano senza saperlo. `get`, `exists`, `resolve` e `tagged` li trovano ancora, così le finestre aperte e la vista del tag continuano a funzionare.
- **Chi mostra elenchi** deve ascoltare `fs` `scope` (cambia ciò che è visibile: un altro workspace o i tag nascosti) oltre a `change`, e `tags` `change` per nomi e colori. Il sistema nasconde allo stesso modo i nodi che tiene per sé (`fs.setHiddenNodes`: la cartella Sistema). La scrivania si riallinea da sola (`#reconcile`).
- **L'interfaccia** sta in `src/tags/tagUi.js` (pallini, `setTag`, sottomenu Tag); la gestione nel Pannello di controllo → Tag, la ricerca nella vista del tag del File Manager (`launch('files', { tag })`).

### Menu configurabili

Il menu del tasto destro sulla scrivania non è scritto nel codice del desktop: il desktop dichiara azioni e disposizione predefinita nel registro `menus` dell'SDK, e l'utente la cambia nel Pannello di controllo. Per un nuovo menu configurabile: `menus.defineAction`, `menus.register`, `openMenu(x, y, menus.build(id, ctx))`.

### Temi

`<html data-theme="dark" | "light">` (impostazione `theme`) cambia i token di `sdk/styles/tokens.css`. Gli stili devono usare solo token, mai colori fissi: un colore scritto a mano resta uguale in entrambi i temi.

### Finestre

La cornice (`Window`) sta nell'SDK e non sa nulla della scrivania: mostra titolo, controlli e maniglie di ridimensionamento e segnala le richieste (`minimize`, `maximize`, `close`). Ogni controllo e ogni bordo si accende e si spegne da solo (`controls`, `resizable`, `setControl`, `setResizable`). Il `WindowManager` del sistema le ospita sulla scrivania e decide: posizione, focus, trascinamento, ridimensionamento dai bordi attivi, pulsante nella barra, e rispetta i controlli spenti anche nella barra, nel doppio clic sul titolo e nelle scorciatoie.

Un'app è un modulo caricato al primo avvio (`load` nel registro). Il suo export predefinito riceve `{ args }` e restituisce una `Window`. Ogni app ha al massimo una finestra: avviarla di nuovo riporta in primo piano quella aperta ed emette su di essa l'evento `launch` con i nuovi argomenti (così il doppio clic su un'altra cartella la mostra nella finestra del File Manager già aperta).

Quando una finestra ha il focus, le scorciatoie del desktop (Canc, Invio, F2, Ctrl A, Esc) sono disattivate. Un clic su un punto della scrivania fuori dalle finestre restituisce il focus al desktop.

### Kernel

Il backend sta in `system/kernel/` ed è un processo Node (`npm run kernel`, che passa da `run.js` per poterlo riavviare) che carica **moduli**, installa le app di sistema che mancano e serve l'API sotto `/api`. Decisioni e motivi: [D31](../interna/decisioni.md#d31-un-kernel-modulare-con-il-controllo-degli-accessi-dentro-il-modulo-del-file-system), [D32](../interna/decisioni.md#d32-utenti-in-un-file-il-modulo-users-basic), [D33](../interna/decisioni.md#d33-il-file-system-del-kernel-sta-in-postgresql). Contratti: [API → Il kernel](api.md#il-kernel).

- **Moduli obbligatori.** Di alcuni moduli (`REQUIRED_MODULES`: oggi `scheduler`) lilOS non può fare a meno: `"required": true` nel `module.json`, copia in `system/kernel/modules/` del repository e di ogni release (`scripts/release.mjs` le porta tutte dal commit), e il kernel le rimette in `modules/` se mancano o sono più vecchie. Contratto: [api.md → Moduli obbligatori](api.md#moduli-obbligatori).
- **Moduli.** Ogni modulo è una cartella `modules/<nome>_<versione>/` con `module.json` (`provides`, `requires`) e `index.js` (`init(ctx)`, `stop()`, `commands`). Si attivano in `config.json`. Un amministratore li installa, aggiorna e toglie dall'AppStore da un repository ([D40](../interna/decisioni.md#d40-i-moduli-del-kernel-si-installano-come-pacchetti-e-valgono-dopo-il-riavvio)): ogni modifica vale dopo il riavvio del kernel (`run.js`), tranne le impostazioni che il modulo dichiara in `module.json` (`settings`): un amministratore le cambia dal Pannello di controllo e il modulo le applica subito se ascolta `ctx.onConfig`. Si possono ancora copiare a mano. Un modulo può prendere il posto di altri (`replaces` nel `module.json`, quando due moduli si fondono): ne prende configurazione e dati e loro spariscono. I servizi che il kernel usa sono `auth`, `users`, `fs` e (facoltativo) `runtime`. Ricette: [Aggiungere un modulo al kernel](ricette.md#aggiungere-un-modulo-al-kernel), [Dare impostazioni a un modulo](ricette.md#dare-impostazioni-a-un-modulo-del-kernel), [Pubblicare un modulo del kernel](ricette.md#pubblicare-un-modulo-del-kernel-come-pacchetto).
- **lilOS stesso.** Anche la pagina, il kernel e ciò che usano dell'SDK sono un pacchetto del repository ufficiale ([D57](../interna/decisioni.md#d57-lilos-si-aggiorna-dal-repository-ufficiale-come-un-pacchetto)): `apps/systemPackage.js` affianca la versione nuova (`releases/<versione>`), `run.js` la prova per 5 minuti e torna alla precedente se non parte. Le app possono dire con quali versioni di lilOS funzionano (`lilos` nel manifesto).
- **Repository.** Il kernel prende app e moduli da repository git, letti con il comando `git` del suo computer ([D39](../interna/decisioni.md#d39-i-pacchetti-si-prendono-con-git)). L'ufficiale c'è sempre; gli altri li aggiunge un amministratore (`system/kernel/repos.json`). Ogni repository ha un `catalog.json`: [Fare un repository non ufficiale](ricette.md#fare-un-repository-non-ufficiale).
- **`users-basic_1.1.0`**: utenti e accesso, tutto in `users.json` nella cartella del modulo (ignorato da git). Password con scrypt; cookie di sessione `HttpOnly`, `SameSite=Strict`, `Path=/api`, di cui il file tiene solo l'hash; limiti ai tentativi (5 per nome utente, 20 per indirizzo, poi attese crescenti).
- **`fs-postgres_1.2.0`**: il file system in PostgreSQL (tabelle `lilos_nodes` e `lilos_chunks`, `schema.sql`), con il **controllo degli accessi dentro il modulo**. Dalla 1.1.0 i contenuti grandi si scrivono e si leggono a pezzi (`readStream`, `writeFrom`); dalla 1.2.0 le soglie (`files.inlineMax`, `files.dbChunk`, `files.maxReadWhole`) vengono dalle impostazioni del kernel e `usage()` dice lo spazio di un utente. Aree: `/system/app` e `/system/commons` leggibili da tutti e scrivibili solo dal kernel; `/system/tmp` e `/home` del kernel; `/home/<utente>` solo del suo utente. Il database di sviluppo parte con `npm run db:up`.
- **Rete.** Le connessioni a server remoti (cartella **Rete**) e le copie da e verso di essi stanno nel kernel ([D59](../interna/decisioni.md#d59-la-rete-i-protocolli-sono-moduli-del-kernel-e-i-trasferimenti-li-fa-il-kernel)). `src/net/drivers.js` definisce il contratto di un protocollo (un servizio `netfs.<protocollo>` di un modulo), `network.js` tiene le connessioni di ogni utente (in `net/` accanto a `config.json`, con password e chiavi cifrate da `secrets.js`) e le loro sessioni, `transfers.js` le code di copia (una per destinazione: sopravvivono alla chiusura della pagina e al riavvio del kernel). Gli endpoint sono in `src/api/net.js`; senza moduli `netfs-*` attivi la rete non c'è. Nel `config.json` di sviluppo sono attivi; altrove si aggiungono a `modules`. Con più utenti `net/guard.js` impedisce di collegarsi a questo computer o a indirizzi link-local (opzioni `net` in `config.json`); i driver si collegano con il suo `lookup` (`ctx.lookup`). L'accesso agli account Microsoft e Google lo fa il kernel (`net/oauth.js`) con un'app per fornitore, impostata una volta (`oauth` in `config.json`); le chiavi dei server confermate stanno in `net/knownHosts.js`, una per utente per Rete e Terminale insieme. Contratto completo: [Rete](api.md#rete-connessioni-e-trasferimenti-net-apinetjs).
- **Terminali remoti.** Terminali SSH, Telnet, rlogin e SUPDUP per l'app Terminale ([D61](../interna/decisioni.md#d61-i-terminali-remoti-le-sessioni-vivono-nel-kernel-un-websocket-nostro)). I protocolli sono moduli `term-*` che forniscono `term.<protocollo>` (`src/term/drivers.js`); `terminals.js` tiene gli host di ogni utente (in `term/` accanto a `config.json`, segreti cifrati da `net/secrets.js`) e le sessioni, che vivono nel kernel e si chiudono dopo 10 minuti senza una pagina. La pagina si collega con un WebSocket (`ws.js`, a mano, senza librerie; rotta in `src/api/term.js`, controllo dell'`Origin` in `http.js`) e lo passa alle app isolate come `MessagePort` (`lilos.term.attach`, permesso `term`). Il client ufficiale è l'app di sistema Terminale (`terminal`, dalla 1.2.0), nel repository ufficiale e non qui; l'app «Terminale remoto» (`remote-terminal`) è stata tolta dal catalogo. Nel `config.json` di sviluppo i moduli sono attivi. Contratto completo: [Terminali remoti](api.md#terminali-remoti-term-apitermjs).
- **NetTest.** Le richieste dell'app NetTest (HTTP, GraphQL, collezioni, OAuth 2.0, sessioni WebSocket, SSE, TCP, TLS, UDP) le fa il kernel ([D77](../interna/decisioni.md#d77-nettest-le-richieste-le-fa-il-kernel-con-i-segreti-sigillati-i-protocolli-in-più-sono-moduli)): niente CORS, e con i segreti sigillati che la pagina non vede mai. `src/calls/` ha il motore (`index.js`, `runner.js`, `request.js`…), `src/net/connect.js` e `src/net/http.js` il client (anche per la Pianificazione), `ws.js` il client WebSocket. I protocolli in più (gRPC, MQTT) sono moduli `call-*` che forniscono `call.<protocollo>` (`calls/drivers.js`). Le rotte sono in `src/api/calls.js`; l'SDK ha `calls`, le app isolate `lilos.calls` (permesso `calls`). Il kernel va dove la guardia di rete lo lascia (`net/guard.js`): con più utenti non a questo computer né alla rete locale, a meno che un amministratore le apra dal Pannello di controllo → Rete (`GET` e `PUT /api/net/rules`). Contratto: [Richieste di NetTest](api.md#richieste-di-nettest-calls-apicallsjs).
- **`call-grpc` e `call-mqtt`** (sorgenti in `plugins/modules/`, pacchetti nel repository ufficiale, non in `system/kernel/modules/`): i protocolli gRPC (`protobufjs`) e MQTT 3.1.1 e 5 di NetTest. Dettagli: [api.md](api.md#protocolli-di-nettest-call-grpc-e-call-mqtt).
- **`ssh_1.0.0`, `term-telnet_1.1.0`, `term-rlogin_1.1.0`, `term-supdup_1.1.0`**: i protocolli dei terminali remoti (`ssh` fa anche SFTP e prende il posto di `term-ssh` e `netfs-sftp`, [D70](../interna/decisioni.md#d70-accesso-ai-fornitori-server-confermati-e-file-json-nel-kernel-i-moduli-si-possono-fondere)). Dettagli e campi: [api.md](api.md#protocolli-di-terminale-ssh_100-term-telnet_110-term-rlogin_110-term-supdup_110).
- **`netfs-ftp_1.1.0`, `netfs-webdav_1.1.0`, `netfs-smb_1.1.0`** (SFTP sta in `ssh_1.0.0`): i protocolli FTP e FTPS (basic-ftp), WebDAV e SMB 2/3. Dettagli e campi: [api.md](api.md#protocolli-di-rete-netfs-ftp_110-netfs-webdav_110-netfs-smb_110-e-sftp-nel-modulo-ssh_100). `netfs-smb` porta con sé `lib/smb3-client/`, una copia della libreria smb3-client con le correzioni di lilOS (`VENDORED.md`).
- **`netfs-onedrive_1.0.0`** (sorgente in `plugins/modules/netfs-onedrive/`, pacchetto nel repository ufficiale): OneDrive in Rete, con l'accesso nella finestra di Microsoft e le impostazioni dell'app Azure ([api.md](api.md#protocollo-onedrive-netfs-onedrive_100), [D60](../interna/decisioni.md#d60-onedrive-nella-rete-laccesso-con-la-finestra-del-fornitore-e-le-impostazioni-dei-moduli)). Un protocollo con un account del fornitore ha un campo `signin` e `signIn.start`/`finish`: [Accesso con un fornitore](api.md#accesso-con-un-fornitore-netsigninjs).
- **`netfs-google` (Google Drive e Google Foto: prende il posto di `netfs-gdrive` e `netfs-gphotos`), `netfs-s3`, `netfs-azblob`, `netfs-nfs`** (nel repository ufficiale, solo nel catalogo: un amministratore li installa dall'AppStore): Google Drive, Google Foto, Amazon S3 e compatibili, Azure Blob Storage, NFSv3 (con una libreria propria in `lib/`). Dettagli: [api.md](api.md#protocolli-cloud-e-nfs-netfs-google-netfs-s3-netfs-azblob-netfs-nfs), [D63](../interna/decisioni.md#d63-google-drive-google-foto-s3-azure-e-nfs-moduli-da-installare-accesso-incollando-lindirizzo-e-un-client-nfs-nostro).
- **`notifications-basic_1.1.0`**: fornisce `notifications`, le notifiche degli utenti (quelle che lilOS e le app mandano con `lilos.ui.notify`). Tutto in `notifications.json` nella cartella del modulo; ogni utente ne tiene al massimo `keep` (20 finché non sceglie, da 1 a 200), ogni app può mandarne `perMinute` al minuto (10) e il testo è lungo al massimo 300 caratteri. Avvisa le pagine dell'utente con `ctx.emit` (`notification.new`, `notification.change`). È opzionale: senza, le notifiche restano nella pagina ([D49](../interna/decisioni.md#d49-le-notifiche-un-modulo-opzionale-con-il-mittente-messo-da-lilos)).
- **`scheduler_1.1.0`**: fornisce `scheduler`, la Pianificazione ([sopra](#pianificazione)). **Obbligatorio**: sta in `system/kernel/modules/` e nella release, `ensureRequiredModules()` (`apps/modulePackage.js`) lo mette in `modules/` e nella configurazione prima di avviare i moduli, e `ModuleAdmin` rifiuta di toglierlo. Tiene `scheduler.json` (operazioni) e `history.json` (corse) nella sua cartella. Limiti nella sua configurazione (`maxTasksPerUser` 100, `minIntervalMinutes` 1, `maxParallel` 4, `historyPerTask` 50, `catchUpHours` 12, `outputKb` 16). Dettagli: [api.md](api.md#scheduler_110).
- **`services-isolate_1.2.0`**: fornisce `runtime`, che fa girare i **servizi delle app** (punti d'ingresso `kind: 'service'`, permesso `background`) nel kernel anche a lilOS chiuso. Ogni servizio è un processo Node con il modello di permessi di Node (legge solo la cartella del modulo), e il codice dell'app gira in un isolato V8 (`isolated-vm`, 128 MB, 10 secondi per esecuzione) con solo l'oggetto `lilos`, le cui richieste il kernel controlla con i permessi. Chi li avvia e quando (`system:ready`, `user:login`, a mano), le ripartenze e il registro stanno in `apps/appServices.js`. Dalla 1.1.0 il servizio ha anche `lilos.home` (la home come la vede la pagina: la usa la shell del Terminale nel kernel). Dalla 1.2.0 una richiesta può avere un tempo suo e uno stop (`timeoutMs`, `signal`), che il servizio sente con il terzo argomento di `lilos.handle` (`onCancel`): li usa la Pianificazione. Richiede Node da 22 a 25 (`isolated-vm` 6.2). Contratti: [API → Servizi delle app](api.md#servizi-delle-app-appsappservicesjs), decisione [D44](../interna/decisioni.md#d44-avvio-automatico-due-eventi-app-solo-nella-prima-scheda-servizi-nel-kernel).
- **Sicurezza HTTP.** Ogni risposta ha `Cache-Control: no-store`, `nosniff` e una CSP che vieta tutto. Le richieste che modificano (non GET né HEAD) devono avere `X-Lilos: 1` e, se il browser manda `Origin`, un'origine in `origins` (o, con `loopbackOrigins`, di localhost).
- **Home dell'utente.** `system/kernel/src/api/home.js` traduce gli id di lilOS in id del file system, separati per utente (`<home>/<id>`). Sotto la home ci sono `.trash` (radice del Cestino) e `.config` (un file JSON per ogni chiave di `storage`).
- **Limiti dei file e impostazioni del kernel** (da lilOS 1.33.0, [D85](../interna/decisioni.md#d85-i-limiti-dei-file-sono-impostazioni-del-kernel-a-livelli-con-flusso-e-quote-contate-dal-kernel)). Dimensione massima di un file (1 GB di serie), quota per utente e soglie dei pezzi sono impostazioni del catalogo `src/settings.js`, che un amministratore cambia dal Pannello di controllo (Archiviazione). `src/files.js` avvolge il servizio `fs`: ogni scrittura di un utente passa da lì e viene rifiutata con `too_large` o `quota`. `PUT /api/fs/content/:id` e i caricamenti a pezzi (`/api/fs/uploads`) scrivono a flusso, senza tenere il file in memoria. Contratto e API: [api.md](api.md#limiti-dei-file-quote-e-impostazioni-del-kernel).
- **Senza modulo di accesso**: un solo utente (`local`, amministratore) e il kernel parte solo su 127.0.0.1.

### Il frontend e il kernel

`src/main.js` non monta il sistema: chiama `boot()` (`src/boot/boot.js`) e solo dopo importa `src/system.js`. Il motivo è che l'SDK legge i dati dell'utente appena viene caricato, quindi il collegamento deve esistere prima. `boot()` ripete finché non riesce:

1. `kernel.session()`: chi è collegato e se lilOS ha più utenti (`mode` `multi`) o uno (`single`).
2. In modalità `multi` senza utente: schermata di accesso (`src/boot/screens.js`, DOM puro, perché l'SDK non si può ancora importare).
3. Se il browser ha dati di prima del kernel e la home è vuota: offerta di trasferirli (`src/boot/migrate.js`, una sola volta; dopo il trasferimento si cancellano da `localStorage` e da IndexedDB `lilos`).
4. `kernel.connect()`: `GET /api/boot` restituisce utente, nodi, impostazioni e app installate.

In caso d'errore compare una schermata con **Riprova** («Il kernel di lilOS non risponde» se è spento). Poi `system.js` chiama `watchSession()` (se la sessione scade, accesso sopra lilOS, e le modifiche in attesa partono dopo) e `watchSaving()` (avvisi «Modifiche non salvate…» e «Modifiche salvate», avviso del browser se si chiude con modifiche in attesa).

Dentro l'SDK `kernel` (`sdk/core/kernel.js`) fa le richieste e tiene i **tracker**: `storage` e `fs` li usano per mandare solo le differenze, 300 ms dopo l'ultimo cambiamento (decisione [D34](../interna/decisioni.md#d34-il-frontend-tiene-i-dati-in-memoria-e-li-sincronizza-per-differenze)). Il contenuto dei file (`contents`, `sdk/core/db.js`) passa dal kernel, con una copia in IndexedDB `lilos:<id utente>` che si cancella all'uscita. Più schede continuano a sovrascriversi: vince l'ultima scrittura sul singolo nodo.

### App installate (pacchetti)

Un'app installata è un pacchetto: `lilos.json` con i suoi file. Decisioni: [D38](../interna/decisioni.md#d38-le-app-di-sistema-vengono-dal-repository-ufficiale-e-girano-dentro-lilos), [D35](../interna/decisioni.md#d35-le-app-locali-girano-in-un-iframe-sandbox-senza-allow-same-origin), [D36](../interna/decisioni.md#d36-le-app-installate-sono-di-tutti-le-operazioni-di-installazione-sono-per-utente), [D37](../interna/decisioni.md#d37-fiducia-nei-pacchetti-origine-firma-e-permessi). Contratti: [API → apps/packages](api.md#appspackages) e [Il kernel](api.md#il-kernel).

- **Nel kernel** (`system/kernel/src/apps/`): `manifest.js` valida il manifesto, `permissions.js` elenca i permessi, `sources.js` scarica il pacchetto con `git` (o da una cartella locale), `repos.js` legge i repository e i loro cataloghi, `installer.js` installa, aggiorna e rimuove le app, `modulePackage.js` fa lo stesso per i moduli del kernel, `dependencies.js` pianifica e fa le installazioni con ciò che serve ai pacchetti (campo `dependencies` del manifesto e di `module.json`, [D69](../interna/decisioni.md#d69-le-dipendenze-tra-pacchetti-le-installa-lappstore-con-il-consenso-dellamministratore)) e impedisce di togliere un pacchetto che serve ad altri. Il pacchetto sta in `/system/app/<id>/<versione>`, le librerie con `cache: true` in `/system/commons/<libreria>/<versione>` e `/system/tmp/<id>` è riservata ai file temporanei dell'app (si toglie con l'app; oggi nessuna funzione del ponte la usa). Si tengono la versione in uso e la precedente. Installare, aggiornare e rimuovere è riservato agli amministratori.
- **Nel frontend** (`src/apps/packages/`): `packages.js` mette le app installate nel registro (`registerApp` / `unregisterApp`) e le tiene allineate quando cambiano; `isolation.js` dice come gira ogni app; `host.js` crea la finestra (iframe sandbox o Shadow DOM nella pagina); `background.js` fa girare i punti d'ingresso senza finestra; `methods.js` esegue le richieste dell'app dopo averle controllate con i permessi; `bridge.js` costruisce l'oggetto `lilos` (lo stesso in tutti i modi di girare); `permissions.js` controlla i percorsi.
- **Registro.** `src/apps/registry.js` è dinamico: `apps` si modifica con `registerApp` e `unregisterApp`, ed emette `change` su `registry`. **Nessuna app è integrata**: anche File Manager, Editor, Pannello di controllo e AppStore sono pacchetti. Nel registro `system` vuol dire app necessaria (`required`: sempre visibile) e `trusted` app di sistema (`system`: gira in lilOS).
- **Operazioni per utente.** `packages.js` (`setupUser`) esegue `install` e `update` del manifesto per l'utente che ha aperto lilOS, la prima volta che incontra l'app, e le registra in `app-setup` (versione, ciò che ha creato, passi di `uninstall`). Non sovrascrive. Se l'app non c'è più, toglie ciò che aveva creato; ciò che l'utente ha modificato va nel Cestino, i dati propri dell'app (`app:<id>:*`) si cancellano.
- **Workspace.** Un'app installata vale per tutti: `Workspaces` la aggiunge a `apps` e `known` di ogni workspace quando compare nel registro, e la toglie (chiudendone le finestre) quando sparisce. Ogni workspace può nasconderla con `setInstalled` (non le necessarie).
- **Esecuzione.** Un'app di sistema `local` gira dentro lilOS (vedi [Le app di sistema](#le-app-di-sistema-e-il-repository-ufficiale)). Un'altra app `local` gira **isolata** (il predefinito) in `<iframe sandbox="allow-scripts">` (origine opaca): lilOS scarica il codice dal kernel, ne controlla l'hash con il manifesto, costruisce il documento con una CSP (`net:` apre `connect-src`) e lo mette in `srcdoc`. Se un amministratore lo sceglie (per tutte le app o per una), un'app con `sdk` `"2"` gira invece **non isolata**: la finestra nella pagina di lilOS, in uno Shadow DOM, e i punti d'ingresso in background in un Web Worker; l'app può allora fare tutto ciò che fa l'utente. Un'app `remote` è il suo sito in un iframe (`https`, o `http://localhost`), sempre isolata, come le app con `sdk` `"1"`. Dettagli: [API → Modalità di esecuzione](api.md#modalità-di-esecuzione-isolationjs), decisione [D42](../interna/decisioni.md#d42-punti-dingresso-e-due-modalità-di-esecuzione-per-le-app).
- **Punti d'ingresso.** Un'app con `sdk` `"2"` esporta una funzione per ogni punto d'ingresso: `main` (la finestra che apre l'utente) e quelli di `entrypoints` nel manifesto, finestre, in background (nel browser) o servizi (nel kernel). Le avvia il sistema (`callEntrypoint` di `@lilos/system`) o un'app (`lilos.app.call`, `lilos.apps.call` con il permesso `apps.call:<id>`). Un punto d'ingresso in background si ferma dopo 5 minuti senza chiamate, a meno che chieda `lilos.app.keepAlive()`; un servizio gira nel kernel e non si ferma da solo (vedi [API → Servizi delle app](api.md#servizi-delle-app-appsappservicesjs)). Vedi [API → Punti d'ingresso](api.md#punti-dingresso-entrypointsjs).
- **Testi di lilOS e pacchetti di lingua.** I testi di lilOS stesso e del kernel stanno in inglese nel codice, in tabelle `locale.define('lilos:<parte>', { en: { strings } })` (kernel: `defineStrings`) scritte per esteso. Le altre lingue sono pacchetti installati dal repository ufficiale (`plugins/languages/<lingua>/`), caricati da `locale.js` e dal kernel; da destra a sinistra per l'arabo e l'urdu. Regole, formato e API: [Testi di lilOS e pacchetti di lingua](api.md#testi-di-lilos-e-pacchetti-di-lingua); come aggiungere una lingua: [ricetta](ricette.md#scrivere-un-testo-di-lilos-e-aggiungere-o-aggiornare-una-lingua-di-lilos); decisione [D84](../interna/decisioni.md#d84-i-pacchetti-di-lingua-traducono-lilos-non-le-app).
- **Traduzioni.** Ogni app ha un `locales.json` (`locales` nel manifesto) con inglese obbligatorio. `sdk/core/locale.js` tiene la lingua del sistema (impostazione `language`) e le tabelle; `sdk/core/i18n.js` è il motore, senza import perché gira anche nelle sandbox, nei worker e nel kernel. `packages.js` legge i file prima di registrare le app; l'app ha `lilos.locale` (`i18n.t`) già pronto. Riferimento: [Traduzioni delle app](api.md#traduzioni-delle-app-sdkcorelocalejs-e-sdkcorei18njs); decisione [D45](../interna/decisioni.md#d45-un-file-di-traduzioni-per-app-inglese-predefinito-un-solo-motore).
- **Proprietà.** "Proprietà…" (menu di una cartella o un file sulla scrivania, `showProperties`; menu di avvio e collegamenti sulla scrivania per le app, `showAppProperties`) apre una finestra per elemento; quella di un'app ha le schede Generale, Permessi e Sicurezza.

### Persistenza

`storage` dell'SDK salva JSON. Collegato al kernel (sempre, nel sistema) i valori stanno in memoria e partono verso la cartella `.config` dell'utente poco dopo ogni modifica; senza kernel (l'SDK da solo) sono in `localStorage` con prefisso `lilos:`. Non lancia mai eccezioni. Nelle tabelle e nel resto della documentazione le chiavi si scrivono con il prefisso `lilos:`, che è quello di `localStorage`: nel kernel la chiave è senza prefisso.

| Chiave | Contenuto | Scritta da |
| --- | --- | --- |
| `lilos:workspaces` | `{ current, list }`: i workspace (nome, colore, cartella Scrivania, app visibili) | `Workspaces`, a ogni modifica |
| `lilos:ws:<id>:camera` | `{ x, y, s }` della vista del workspace | `Canvas`, 300 ms dopo l'ultimo movimento |
| `lilos:fs` | tutti i nodi del file system (solo senza kernel: con il kernel i nodi sono nella cartella dell'utente) | `fs`, a ogni modifica |
| `lilos:tags` | i tag: `{ id, name, color, visible }` (i tag messi sui nodi sono nel campo `tags` di `lilos:fs`) | `tags`, a ogni modifica |
| `lilos:ws:<id>:desktop-layout` | posizioni sulla scrivania, `{ id: [x, y] }` | `Desktop`, dopo spostamenti e creazioni |
| `lilos:ws:<id>:windows` | finestre delle app fuori dalle workarea, da riaprire | `Workspaces`, 400 ms dopo ogni cambiamento |
| `lilos:ws:<id>:launcher` | app preferite, app avviate e file aperti (conteggi per giorno, 30 giorni) del menu di avvio | `usage` (`taskbar/usage.js`), a ogni modifica |
| `lilos:ws:<id>:workareas` | workarea: area, titolo, descrizione, metadati, elementi nascosti e finestre da riaprire | `Workareas`, a ogni modifica; le finestre 400 ms dopo ogni cambiamento |
| `lilos:files-view` | vista del File Manager (`"list"` o `"grid"`) | File Manager |
| `lilos:files-panels` | pannelli Informazioni e Anteprima del File Manager: `{ info: { open, width }, preview: { open, width } }` | File Manager |
| `lilos:file-apps` | app scelte per i tipi di file | `setAppFor` (Pannello di controllo, Apri con) |
| `lilos:files-sidebar` | ordine della sezione Collegamenti della barra laterale del File Manager: id di nodi (voci fisse e collegamenti) e la chiave `desk`; al massimo 80, uguali in ogni workspace | `links` |
| `lilos:editor-tree` | cartella aperta nell'Editor, cartelle espanse, larghezza del pannello | `FileTree` (Editor) |
| IndexedDB `lilos` → `contents` | contenuto dei file (solo senza kernel; con il kernel: copia in IndexedDB `lilos:<id utente>`, cancellata all'uscita) | `fs.write` |
| `lilos:app-setup` | per utente: che cosa hanno fatto le app installate, per annullarlo quando l'app viene rimossa | `packages.js` |
| `lilos:app:<id>:<chiave>` | i dati propri di un'app installata (`lilos.storage`) | il ponte, per l'app |
| `lilos:settings` | oggetto con le impostazioni | `settings`, a ogni cambiamento |
| `lilos:shortcuts` | combinazioni personalizzate | `shortcuts`, a ogni modifica |
| `lilos:notifications-keep` | quante notifiche conservare (1-200), **solo** quando il kernel non le tiene (senza il modulo `notifications-basic`) | `notifications.setKeep` |

Dettagli in [Riferimento API → Dati salvati](api.md#dati-salvati).
