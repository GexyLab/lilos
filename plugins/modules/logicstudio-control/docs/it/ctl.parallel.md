# Parallelo

`ctl.parallel` · Controlli automatici · [Controlli automatici](logicstudio-control) · versione 1

Mette **due sistemi sullo stesso ingresso** e ne somma (o sottrae) le uscite, come il comando `parallel` di MATLAB: `G = G₁ + G₂` oppure `G₁ − G₂`. Serve per esempio per un regolatore a rami separati (proporzionale più integrale) o per una via di compensazione.

## Ingressi

| Porta | Tipo | Descrizione |
|---|---|---|
| **primo** (`a`) | oggetto | Il primo sistema. Un numero vale come guadagno statico. |
| **secondo** (`b`) | oggetto | Il secondo sistema. |

## Uscite

| Porta | Tipo | Descrizione |
|---|---|---|
| **sistema** (`system`) | oggetto | Il sistema somma o differenza. |
| **come testo** (`text`) | testo | Il sistema in chiaro. Nascosta di serie. |
| **Exception** (`error`) | oggetto | Un ingresso non è un sistema, o i tempi di campionamento sono diversi. |

## Impostazioni

| Impostazione | Valori | Predefinito | Cosa fa |
|---|---|---|---|
| **Segno** (`sign`) | Somma (a + b), Differenza (a − b) | Somma | Se le uscite si sommano o la seconda si sottrae dalla prima. |
| **Ordine di Padé (per i ritardi in un anello)** (`pade`) | da 1 a 10 | 3 | L'ordine dell'approssimazione dei ritardi, usata solo se i due sistemi hanno **ritardi diversi**. |

## Come funziona

- Il blocco calcola solo quando **tutti e due** gli ingressi hanno un valore.
- Con denominatori `d₁` e `d₂`: `num = num₁·d₂ ± num₂·d₁`, `den = d₁·d₂`. Non si semplificano poli e zeri uguali.
- Con lo **stesso ritardo** nei due sistemi, il ritardo è tenuto esatto e passa al risultato. Con ritardi **diversi** (anche uno solo) tutti e due sono approssimati con Padé di quell'ordine e il risultato non ha ritardo.
- Tutti e due i sistemi devono avere lo stesso **Ts**.
- Il risultato non conserva le matrici dello spazio degli stati.

## Un po' di teoria

Due blocchi alimentati dallo stesso ingresso, con le uscite sommate, hanno `G(s) = G₁(s) ± G₂(s)`. Sommare le funzioni di trasferimento richiede il denominatore comune, quindi **l'ordine del risultato è la somma degli ordini**, a meno di poli in comune. Un PI come proporzionale in parallelo con un integratore ne è l'esempio più semplice. Un ritardo non razionale non si può sommare a una funzione razionale: ecco perché si usa Padé quando i ritardi non coincidono.

## Esempi

### 1. Somma

`G₁ = 30 / ((s+1)(s+2)(s+3))` e `G₂ = 1 / (s+5)`: la somma è `(s^3 + 6 s^2 + 41 s + 156) / (s^4 + 11 s^3 + 41 s^2 + 61 s + 30)`.

```
[Funzione di trasferimento: G₁] sistema ──▶ a [Parallelo] sistema ──▶ sistema [Risposta in frequenza (Bode)]
[Funzione di trasferimento: G₂] sistema ──▶ b [Parallelo]
```

### 2. Differenza

Con **Segno: Differenza (a − b)** gli stessi due sistemi danno `(−s^3 − 6 s^2 + 19 s + 144) / (s^4 + 11 s^3 + 41 s^2 + 61 s + 30)`.

## Errori

| Messaggio | Quando |
|---|---|
| Il primo sistema deve essere un sistema (da un blocco Funzione di trasferimento, Zeri e poli o Spazio degli stati) | L'ingresso **primo** non è un sistema né un numero. |
| Il secondo sistema deve essere un sistema (da un blocco …) | Lo stesso per l'ingresso **secondo**. |
| I due sistemi hanno tempi di campionamento diversi (uno continuo e uno discreto, o due Ts diversi) | I due **Ts** non coincidono. |

## Vedi anche

- [Serie](ctl.series) e [Retroazione](ctl.feedback), le altre connessioni
- [Ritardo](ctl.delay), per l'approssimazione di Padé
- [Controlli automatici](logicstudio-control), tutti i blocchi del pacchetto
- [Come funziona un blocco](ide/blocks)
