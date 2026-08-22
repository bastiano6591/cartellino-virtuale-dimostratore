# Cartellino Virtuale — Dimostratore

Dimostratore di una piattaforma di registrazione delle presenze pensata per mostrare a decisori
politici, governativi, amministrativi e ispettivi che una piattaforma strutturata di rilevazione
presenze è **semplice, fattibile** e utile a contrastare lavoro nero, sottopagato e infortuni sul lavoro.

> **Non è un prodotto di produzione.** Nessuna scalabilità, nessuna autenticazione reale, nessun
> dato personale reale. Tutti i personaggi, le aziende e i dati sono fittizi ma verosimili.
> Ogni schermata riporta la dicitura "Dimostratore — dati fittizi".

Italia Civile ETS — Convenzionata con ANAC ai sensi dell'art. 18 del D.Lgs. 24/2023.
Licenza: **AGPL-3.0**.

## Demo online

**https://cartellino-virtuale-dimostratore.onrender.com**

Pubblicata su Render (piano gratuito): se non viene usata per 15 minuti si "addormenta" e il primo
accesso successivo impiega 10-15 secondi a risvegliarsi. Prima di una presentazione conviene aprire
il link un minuto in anticipo. Il database si rigenera automaticamente ad ogni riavvio del servizio
(vedi "Note tecniche" più sotto).

## Prerequisiti

- [Node.js](https://nodejs.org) 22.5 o successivo, meglio 24 LTS (comprende `npm`). Il backend usa
  il modulo `node:sqlite` integrato in Node: nessuna compilazione nativa, nessuna dipendenza da
  Visual Studio Build Tools o simili.

Non serve nessun altro servizio: il database è un file SQLite locale e le mappe usano
OpenStreetMap, senza chiavi API a pagamento.

## Avvio

Dalla cartella principale del repository:

```bash
npm install
npm run demo
```

Il comando `npm run demo`:

1. rigenera i dati di seed (i quattro scenari precaricati, dati fittizi);
2. avvia il backend (Express + SQLite) su `http://localhost:3001`;
3. avvia il frontend (React + Vite) su `http://localhost:5173`.

Aprire `http://localhost:5173` nel browser (funziona anche su smartphone, sulla stessa rete,
sostituendo `localhost` con l'indirizzo IP del computer che esegue la demo).

Per rigenerare i dati di seed in un secondo momento (es. tra una prova e l'altra), senza riavviare
i server:

```bash
npm run seed
```

oppure dal pannello **Regia demo** nell'applicazione ("Ricarica scenari da zero").

## Struttura del repository

```
server/   backend Node + Express + SQLite (API REST, catena crittografica, seed)
client/   frontend React + Vite (le quattro viste + regia)
```

## Ruoli e viste

All'ingresso si sceglie un ruolo e un personaggio fittizio (nessuna autenticazione reale):

- **Lavoratore** — vista mobile: timbrature (partenza, inizio turno, pausa/rientro, fine turno,
  arrivo), registro personale con estratto PDF, schermata "I tuoi dati" (separazione privacy tra
  ciò che resta al lavoratore e ciò che vede il datore), profilo con CF validato e abilitazioni.
- **Preposto** — appello digitale del turno (attesi / timbrati / confermati), anomalie tracciate
  e non eliminabili, blocco per assegnazione a lavorazione senza l'abilitazione richiesta.
- **Azienda** — cruscotto presenze, straordinari (autorizzati vs non richiesti, con il caso dello
  smart working e il richiamo al diritto alla disconnessione), vista "LUL (simulazione)", QR del
  cantiere per l'ispettore.
- **Ispettore (INL/SPISAL)** — accesso per codice del luogo di lavoro, fotografia in tempo reale
  (presenti, posizione assicurativa fittizia, abilitazioni, work pass), cronoprogramma BIM con
  incrocio automatico lavorazione ↔ personale abilitato, verificabile da remoto.

Trasversale a tutte le viste: **Verifica integrità** (la catena crittografica delle timbrature, con
possibilità di simulare una manomissione) e **Regia demo** (strumento del presentatore: non è un
ruolo del sistema).

## Scenari precaricati

1. **Cantiere edile** — "Cantiere Palazzina Est": impresa principale, un subappaltatore, due
   artigiani autonomi, un direttore lavori (posizione apicale). Gru e carrello elevatore in uso.
2. **Ristorante** — "Trattoria del Porto": turni spezzati pranzo/cena, pausa fuori sede.
3. **Smart working** — impiegata amministrativa: nessuna geolocalizzazione, sforamenti serali
   ricorrenti.
4. **Trasferta** — tecnico manutentore: partenza dall'albergo, tragitto in itinere, intervento
   presso il cliente.

## Percorso di presentazione (10 minuti)

Guida per chi presenta la demo. Prima di iniziare, dal pannello **Regia demo** conviene ricaricare
gli scenari da zero, così da partire sempre dallo stesso punto.

1. **Lavoratore — Marco Rossi** (`Lavoratore`, cantiere): mattina in cantiere — *Partenza*,
   *Arrivo*, *Inizio turno* con la sede proposta di default. *(1 min)*
2. **Preposto — Roberto Sartori** (`Preposto`, cantiere): appello del turno — tutti confermati
   tranne Aleksandar Petrovic, "presente senza timbratura" tracciato dal vivo. Tentativo di
   assegnarlo al carrello elevatore: **bloccato** per abilitazione mancante. *(2 min)*
3. **Azienda — Silvia Martini** (`Azienda`): cruscotto della settimana, straordinari (Luca
   Bianchi autorizzato, Marco Rossi non richiesto), il caso smart working (Francesca Bruno), e la
   vista "LUL (simulazione)". *(2 min)*
4. **Ispettore — Fabio Longo** (`Ispettore INL/SPISAL`): codice `CANT-PD-EST-7734` → fotografia in
   tempo reale, work pass di tutti i presenti, vista BIM — la gettata di calcestruzzo di domani ha
   i numeri e le abilitazioni che servono? Esito a semaforo, verificato da remoto. *(3 min)*
5. **Verifica integrità**: dal menu in alto, "Simula una manomissione" — la catena si spezza da
   quel punto in poi, la verifica lo mostra chiaramente. *(1 min)*
6. **Lavoratore — Marco Rossi**, scheda "I tuoi dati": cosa resta suo, cosa vede il datore.
   Esportazione dell'estratto presenze in PDF dal registro personale. *(1 min)*

Il pannello **Regia demo** permette di far avanzare il tempo simulato (salta a metà giornata / a
fine turno / al giorno dopo) e di innescare o ripristinare gli eventi chiave in caso di imprevisti
durante la presentazione.

## Note tecniche

- Il tempo delle timbrature è **apposto dal server** (orologio simulato), mai dal dispositivo di
  chi timbra: è un punto dimostrativo esplicito, non solo un dettaglio implementativo.
- Ogni timbratura contiene l'hash SHA-256 dell'evento precedente: la vista "Verifica integrità"
  ricalcola la catena e mostra dove si rompe in caso di manomissione.
- Il codice fiscale dei personaggi è generato e validato con l'algoritmo di controllo reale
  (vedi `server/src/lib/codiceFiscale.js`).
- Il numero di CIE dichiarato non è mai conservato in chiaro: solo il suo hash SHA-256.

## Deploy su hosting remoto

Il progetto è pubblicabile come **un solo servizio**: `npm run build` compila il frontend in
`client/dist`, e il backend (`npm start`) lo serve direttamente dallo stesso indirizzo, API comprese
— niente domini separati, niente CORS da configurare. Il database SQLite si rigenera da solo al
primo avvio se manca (utile su un disco effimero, come nei piani gratuiti).

Per Render.com è già pronto `render.yaml` alla radice del repository:

1. Su [render.com](https://render.com) → **New +** → **Web Service** (oppure **Blueprint**, se si
   preferisce partire da `render.yaml` — ma evitare di usare entrambe le strade sullo stesso
   repository: creano due servizi separati e duplicati).
2. Collegare il repository GitHub.
3. Build command: `npm install && npm run build` — Start command: `npm start`.
4. Ad ogni push su `master`, Render fa auto-deploy da solo.

## Fuori perimetro

Autenticazione reale, SPID/CIE federati, invio di email/notifiche reali, persistenza multiutente
in rete, dati personali reali, app native, integrazioni reali con sistemi paghe o BIM: si veda il
brief tecnico del progetto per l'elenco completo.
