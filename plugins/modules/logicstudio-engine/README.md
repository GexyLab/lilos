# logicstudio-engine

Modulo del kernel **Logic Studio Engine** (2.0.0): fa girare gli schemi e i progetti di Logic Studio (blocchi logici collegati tra loro, come in OpenBack) per ogni utente.

- Ogni utente con programmi in esecuzione ha un suo thread (worker), con la sua memoria: un programma che sbaglia non tocca quelli degli altri.
- Un programma è una **prova**, lanciata dall'IDE e fermata da sola dopo qualche minuto, oppure un **programma attivo**, che gira finché non lo si ferma, anche con lilOS chiuso, e riparte con il kernel. Da un terminale: `lilos logic run` (il comando lo registra il motore stesso, con il servizio di `terminal-cli` 1.2.0).
- Le **console** dei progetti stanno qui: le righe scritte dai blocchi e le domande dei blocchi «Leggi da console», a cui si risponde dall'IDE o dalle finestre che apre lilOS.
- **Quote per utente** (programmi attivi, prove, CPU, memoria, richieste di rete al minuto, registro) e **limiti globali** (blocchi e collegamenti per schema, schemi e finestre per progetto, esecuzioni al secondo…): li sceglie un amministratore nel Pannello di controllo → Logic Studio. Un amministratore può dare a un utente quote diverse.
- I blocchi e le Componenti UI arrivano dai **moduli di Logic Studio** (cartelle con `lsmodule.json`, in `plugins/logicstudio-modules/`: `core`, `db`, `ui`…). Il motore li installa da sé dalle **fonti** (repository git con un `catalog.json`; quella di GexyLab sta nel repository ufficiale), per tutti o per un solo utente, dal Marketplace dell'IDE: niente AppStore, niente riavvio del kernel. Il modulo `core` lo porta con sé. Un modulo può avere un `server.js` (azioni, rotte HTTP) che gira nel kernel. I vecchi moduli del kernel `logicstudio-*` continuano a funzionare come «vecchi» finché un amministratore non li sostituisce (Pannello di controllo → Logic Studio → Moduli).

Fornisce il servizio `logicstudio`. I dati (programmi attivi salvati, quote degli utenti, registri, moduli installati e le loro impostazioni) stanno nella cartella dati del modulo e restano dopo un aggiornamento. Documentazione: `docs/it` e `docs/en` (come scrivere un modulo: `packages.md`).
