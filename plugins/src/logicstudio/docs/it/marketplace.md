# Marketplace e moduli

I blocchi e le componenti arrivano dai **moduli di Logic Studio**. Li installa il motore ([Logic Studio Engine](logicstudio-engine)) da solo, dal **Marketplace**, una finestra dell'IDE: non servono l'AppStore né un riavvio di lilOS. Il modulo **Blocchi di base** ([core](core)) c'è sempre: il motore lo porta con sé.

Dalla Logic Studio IDE 2.0.0 e dal motore 2.0.0. Prima i blocchi arrivavano da moduli del kernel (`logicstudio-core`, `logicstudio-ui`…) installati dall'AppStore: quelli già installati continuano a funzionare finché un amministratore non li sostituisce (vedi **Dopo l'aggiornamento**, più sotto).

## Aprire il Marketplace

- Nel Ribbon, **File → Marketplace** (nel pannello **Logic Studio IDE**, accanto a **Impostazioni**).
- In fondo alla palette dei blocchi o delle componenti, **+ Altri moduli**.
- In **Impostazioni di Logic Studio → Moduli**, il pulsante **Marketplace**.

Il Marketplace è uno per ogni finestra dell'IDE e si chiude con lei. Ogni volta che si apre legge di nuovo le fonti.

## Com'è fatto

In alto:

- **Cerca moduli**: per nome, descrizione e prefisso dei tipi (scrivi `sig` per trovare i Segnali).
- **Categoria**: Base, Matematica, Segnali, Componenti UI, Grafici, Dati, Rete, lilOS, Hardware, Altro.
- **Mostra**: **Tutti i moduli**, **Installati**, **Con aggiornamenti**.
- **Controlla di nuovo**: rilegge le fonti subito.
- **Aggiorna tutto**: aggiorna ogni modulo che ha una versione più nuova.
- **Fonti** (solo amministratori): vedi **Le fonti**, più sotto.

Sotto, una scheda per ogni modulo: icona, nome, ultima versione, descrizione, quanti blocchi e componenti ha, chi lo pubblica, da quale fonte arriva e, se ce l'ha, cosa può fare (per esempio «Può: rete, file»). Le etichette dicono se è installato **per te** o **per tutti**, e con quale versione.

## Installare

- **Installa per me**: lo può fare ogni utente. Il modulo è solo tuo: gli altri utenti non lo vedono.
- **Installa per tutti**: solo un amministratore. Il modulo vale per ogni utente di questo lilOS.
- **Chiedi per tutti**: chi non è amministratore manda una notifica agli amministratori, che lo installano per tutti dal loro Marketplace.

Prima di installare, una finestra mostra cosa arriva con il modulo: le **dipendenze** (altri moduli che gli servono, ognuno con il motivo) e cosa il modulo **può fare**. **Installa** conferma, **Annulla** lascia tutto com'è. Il modulo si può usare subito: la palette si aggiorna da sola.

Se un modulo non parte, il motore lo toglie e lascia tutto come prima; la scheda mostra l'errore. Se un aggiornamento non parte, torna la versione di prima.

## Aggiornare

L'IDE controlla se ci sono versioni nuove **a ogni avvio** e **ogni volta che apri il Marketplace**. Ogni versione nuova arriva una volta sola come notifica. Gli aggiornamenti non si fanno da soli: **Aggiorna** sulla scheda di un modulo, oppure **Aggiorna tutto**. Un amministratore aggiorna anche i moduli installati per tutti.

Le prove e i programmi aperti dall'IDE usano la versione nuova dalla prossima volta che partono. Un **programma attivo** continua con la versione con cui è partito: nella Home dell'IDE, **Riavvia ora** («Lo fa ripartire con i moduli come sono ora») lo riavvia subito.

## Togliere

**Rimuovi** toglie un modulo installato per te. **Rimuovi per tutti** (solo amministratori) lo toglie a tutti; i **Blocchi di base** non si tolgono. I blocchi di un modulo tolto restano negli schemi, tratteggiati, e i programmi che li usano non partono finché non lo installi di nuovo.

## Moduli mancanti

Quando apri un progetto (o un'app fatta con **Crea app…**) che usa blocchi o componenti che nessun tuo modulo ha, si apre **Moduli mancanti per questo progetto**: l'elenco dei moduli del Marketplace che li hanno, con **Installa per me** e, se sei amministratore, **Installa per tutti**. **Annulla** apre il progetto lo stesso: i blocchi che mancano sono tratteggiati. Se nessuna fonte ha quei blocchi, la finestra elenca i tipi che mancano.

## Le fonti

Una fonte è un repository git con una cartella di moduli e il suo `catalog.json`. Di serie c'è la fonte di GexyLab (il repository ufficiale di lilOS, cartella `logicstudio-modules`): si spegne e si toglie come le altre.

Solo gli amministratori gestiscono le fonti (**Fonti** nel Marketplace): **Aggiungi la fonte** (nome, indirizzo `https://…` del repository, cartella dei moduli), **Spegni** / **Accendi**, **Rimuovi**. Gli utenti installano solo dalle fonti accese. Il motore scarica con git del computer dove gira lilOS, dall'ultima versione con un tag `vX.Y.Z` della fonte.

## Il Pannello di controllo

Gli amministratori trovano **Pannello di controllo → Logic Studio** (nel gruppo delle app): limiti e quote del motore, programmi in esecuzione, hardware, e la sezione **Moduli** con i moduli installati per tutti e per ogni utente e le impostazioni di ogni modulo. **Riconoscimenti** elenca le librerie esterne dei moduli.

## Dopo l'aggiornamento

I vecchi moduli del kernel (`logicstudio-db`, `logicstudio-charts`…) restano e funzionano come prima. Un amministratore li sostituisce da **Pannello di controllo → Logic Studio → Moduli → Vecchi pacchetti da sostituire**: **Sostituisci** installa per tutti il modulo di Logic Studio che lo sostituisce, con le stesse impostazioni; poi **Togli il vecchio pacchetto** toglie il modulo del kernel (lilOS lo toglie al prossimo riavvio).

## Vedi anche

- [Prova e programmi attivi](ide/run)
- [Fare un'app](ide/create-app)
- [Logic Studio Engine](logicstudio-engine)
