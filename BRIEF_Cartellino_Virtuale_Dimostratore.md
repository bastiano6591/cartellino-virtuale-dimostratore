# Cartellino Virtuale — Dimostratore
## Brief tecnico per Claude Code — Italia Civile ETS, agosto 2026

---

## 1. Obiettivo e natura del progetto

Costruire un **dimostratore** (demo), non un prodotto di produzione. Lo scopo è far vedere a decisori politici, governativi, amministrativi e ispettivi che una piattaforma strutturata di registrazione delle presenze è **semplice e fattibile**, e che con essa si può contrastare il lavoro nero e sottopagato e ridurre gli infortuni sul lavoro.

Conseguenze pratiche di questa scelta, da rispettare in ogni decisione tecnica:

- **Nessuna scalabilità richiesta.** Niente gestione di migliaia di utenti, niente autenticazione reale, niente infrastruttura di produzione. Tutto gira in locale su un laptop (con possibilità di deploy su un piccolo hosting per demo da remoto).
- **Completezza funzionale prima di tutto.** La demo deve mostrare l'intera catena: timbratura del lavoratore → convalida del preposto → registrazione aziendale → controllo ispettivo. Meglio quattro viste complete e credibili che una sola vista rifinita.
- **Dati interamente fittizi.** Nomi, codici fiscali, aziende, coordinate: tutto inventato ma verosimile. Ogni schermata riporta in modo discreto ma visibile la dicitura: *"Dimostratore — dati fittizi"*.
- **Presentabilità.** La demo verrà mostrata su proiettore e su smartphone. Leggibilità e pulizia visiva contano quanto le funzioni.

## 2. Che cosa la demo deve dimostrare (i quattro anelli)

1. **La timbratura come fatto generatore**: eventi datati dal server, geolocalizzati, concatenati crittograficamente, immodificabili.
2. **L'appello digitale del preposto**: convalida firmata delle presenze, anomalie tracciate e non sanabili in silenzio.
3. **La registrazione aziendale**: confronto timbrature/orario contrattuale, sforamenti evidenziati, distinzione tra straordinario autorizzato e non, flusso verso la busta paga (Libro Unico del Lavoro simulato).
4. **Il controllo ispettivo, anche da remoto**: fotografia in tempo reale di un luogo di lavoro tramite codice, verifica delle abilitazioni, incrocio con il cronoprogramma BIM di un cantiere.

Più un principio trasversale da rendere **visibile**: la separazione privacy. Il tragitto casa–lavoro appartiene al lavoratore; il datore vede solo le timbrature in sede. La demo deve avere una schermata che mostra fianco a fianco "cosa vede il lavoratore" e "cosa vede il datore", perché questo punto va capito a colpo d'occhio.

## 3. Architettura tecnica

- **Monorepo** con frontend e backend, avviabile con un solo comando (`npm run demo` o simile).
- **Frontend**: React + Vite, responsive (deve funzionare bene sia su schermo grande sia su smartphone). Mappe con Leaflet + OpenStreetMap (niente chiavi API a pagamento).
- **Backend**: Node + Express + SQLite. Il backend esiste per un motivo dimostrativo preciso: l'**orario è apposto dal server**, non dal dispositivo. Questo va mostrato, non solo fatto.
- **Catena crittografica**: ogni evento di timbratura contiene l'hash SHA-256 dell'evento precedente. Prevedere una vista "Verifica integrità" che (a) mostra la catena, (b) permette di simulare una manomissione su un record e (c) fa vedere che la verifica fallisce da quel punto in poi. È uno dei momenti forti della presentazione.
- **Nessuna autenticazione reale**: si entra scegliendo un ruolo e un personaggio (vedi §4). Il codice fiscale dei personaggi fittizi è validato con l'algoritmo di controllo reale (carattere di controllo + coerenza con dati anagrafici), per mostrare che la validazione è fattibile in locale. Il numero CIE dichiarato in fase di registrazione è conservato solo come hash: prevedere una piccola vista che lo mostri ("certifichiamo senza detenere").
- **Lingua**: tutta l'interfaccia in italiano.
- **Licenza**: repository pubblico, licenza AGPL-3.0, intestazione Italia Civile ETS.

## 4. Ruoli e viste

All'avvio, una schermata di ingresso con cinque accessi:

### 4.1 Lavoratore
Vista principale in formato mobile (anche quando proiettata: incorniciarla in una sagoma di smartphone rende l'idea).

- **Timbrature**, con pulsanti grandi e stato corrente sempre visibile:
  - *Partenza* (da casa o da albergo in trasferta) — apre il tragitto tutelato in itinere;
  - *Inizio turno* — con geolocalizzazione simulata o scelta della sede sulla mappa; le sedi abituali sono memorizzate e proposte di default;
  - *Pausa / Rientro* — il rientro apre il secondo turno (caso pausa pranzo fuori sede);
  - *Fine turno*;
  - *Arrivo* — chiude il tragitto; se il lavoratore fa altre tappe, chiude espressamente la sessione.
- **Smart working**: il personaggio in smart working salta la partenza e timbra direttamente inizio/fine prestazione; nessuna geolocalizzazione del domicilio (mostrare che il sistema non la chiede: è una scelta, non una mancanza).
- **Registro personale**: elenco cronologico degli eventi con orario del server, posizione, hash; esportazione di un **estratto presenze in PDF** con intestazione, periodo, eventi e impronta di verifica.
- **Schermata "I tuoi dati"**: il confronto fianco a fianco descritto in §2 (cosa resta al lavoratore / cosa arriva al datore).
- **Profilo**: anagrafica, CF, abilitazioni possedute con scadenze (es. carrellista, gruista, montaggio ponteggi).

### 4.2 Preposto
- **Appello digitale** del turno: tre colonne o tre stati — *attesi* (da pianificazione turni), *timbrati*, *confermati presenti*. Il preposto conferma la corrispondenza; la conferma è un evento firmato che entra nella catena.
- **Anomalie** evidenziate e non eliminabili: presente senza timbratura; timbrato ma assente; lavoratore assegnato a una lavorazione per cui **non possiede l'abilitazione** (blocco visivo forte, con motivazione).
- Le anomalie restano nello storico anche dopo la risoluzione: si vede *che c'erano* e *come sono state gestite*.

### 4.3 Azienda
- **Cruscotto presenze**: per ciascun dipendente, confronto tra orario contrattuale/turni pianificati e timbrature effettive; scostamenti in più e in meno evidenziati con colori sobri.
- **Straordinari**: distinzione netta tra autorizzato (con riferimento alla disposizione) e sforamento non richiesto; il caso smart working deve far emergere lavoro oltre l'orario per più giorni consecutivi (aggancio al diritto alla disconnessione).
- **Flusso verso la busta paga**: esportazione simulata verso il Libro Unico del Lavoro — basta una vista "LUL (simulazione)" che mostra come i totali mensili derivino *senza passaggi manuali* dalle timbrature convalidate. Il messaggio: nessuna "aggiustatura" possibile tra timbratura e stipendio.

### 4.4 Ispettore (INL / SPISAL)
- **Accesso per codice**: l'ispettore inserisce il codice del luogo di lavoro (o inquadra un QR mostrato nella vista Azienda) e ottiene la **fotografia in tempo reale**: presenti ora, posizione assicurativa (fittizia), abilitazioni, timbrature della giornata, convalide del preposto, anomalie aperte.
- **Principio del work pass**: nel cantiere risultano registrati in ingresso e uscita *tutti* i presenti — dipendenti delle varie imprese, artigiani autonomi, professionisti — con la sola eccezione delle posizioni apicali.
- **Vista BIM (il pezzo "visionario")**: per il cantiere, un cronoprogramma semplificato delle lavorazioni (mock di un 4D BIM: es. lunedì gettata di calcestruzzo — richiesti 1 gruista, 4 operai abilitati; mercoledì posa solai — richiesti 2 carpentieri, 1 gruista). Il sistema incrocia automaticamente lavorazione prevista ↔ presenti e abilitati, con esito verde/rosso. Deve essere evidente che l'ispettore compie questa verifica **da remoto, dalla scrivania**.

### 4.5 Regia demo
Pannello di controllo per chi presenta (non è un ruolo del sistema, è lo strumento del presentatore):

- caricamento/reset degli scenari (§5);
- **avanzamento del tempo simulato** (salta a metà giornata, a fine turno, al giorno dopo) così da mostrare una giornata intera in pochi minuti;
- innesco degli eventi chiave a comando: l'anomalia in cantiere, lo sforamento in smart working, il tentativo di manomissione della catena;
- un interruttore "modalità presentazione" che ingrandisce i caratteri per il proiettore.

## 5. Scenari precaricati

Quattro scenari con personaggi ricorrenti e dati fittizi verosimili (nomi, CF validi ma inventati, coordinate nell'area di Padova):

1. **Cantiere edile** ("Cantiere Palazzina Est" — impresa principale + un subappaltatore + due artigiani autonomi + un direttore lavori): una dozzina di lavoratori, gru e carrello elevatore in uso. Anomalie pronte da innescare: un lavoratore al lavoro senza timbratura; un lavoratore assegnato al carrello senza abilitazione in corso di validità.
2. **Ristorante** ("Trattoria del Porto"): turni spezzati pranzo/cena, pausa fuori sede, appello del preposto (il responsabile di sala) a inizio di ciascun turno.
3. **Smart working** (impiegata amministrativa): timbrature senza geolocalizzazione, sforamenti serali ricorrenti che il cruscotto aziendale fa emergere.
4. **Trasferta** (tecnico manutentore): partenza dall'albergo, tragitto in itinere, intervento presso cliente, chiusura sessione per tappe personali al ritorno.

## 6. Percorso di presentazione (10 minuti)

La demo deve supportare questa sequenza, che è il criterio di accettazione principale — provala per intero prima di consegnare:

1. **[Lavoratore]** Mattina in cantiere: partenza da casa, arrivo, inizio turno con sede proposta di default. (1 min)
2. **[Preposto]** Appello: tutti confermati tranne uno — anomalia "presente senza timbratura" tracciata. Tentativo di assegnare al carrello un non abilitato: blocco. (2 min)
3. **[Azienda]** Cruscotto: sforamenti della settimana, straordinario autorizzato vs non richiesto; il caso smart working; vista LUL simulata. (2 min)
4. **[Ispettore]** Codice cantiere → fotografia in tempo reale; work pass di tutti i presenti; vista BIM: la gettata di domani ha i numeri e le abilitazioni che servono? Esito a semaforo, da remoto. (3 min)
5. **[Verifica integrità]** Manomissione simulata di un record → la catena si spezza, la verifica fallisce. (1 min)
6. **[Lavoratore]** "I tuoi dati": cosa resta tuo, cosa vede il datore. Esportazione dell'estratto PDF. (1 min)

## 7. Stile visivo

Sobrio e istituzionale, non giocoso: chi guarda deve pensare a una piattaforma pubblica, non a una startup. Tipografia leggibile su proiettore, palette contenuta (un colore primario, verde/rosso solo per esiti e anomalie), niente animazioni decorative. Ogni vista porta l'intestazione "Cartellino Virtuale — Dimostratore" e, a piè di pagina: **"Italia Civile ETS — Convenzionata con ANAC ai sensi dell'art. 18 del D.Lgs. 24/2023"** accanto alla dicitura "Dimostratore — dati fittizi".

## 8. Fuori perimetro (esplicitamente)

- Autenticazione reale, SPID/CIE federati, invio di email o notifiche reali.
- Persistenza multiutente in rete, account, backup.
- Qualsiasi trattamento di dati personali reali.
- App native iOS/Android: basta il web responsive.
- Integrazione con sistemi paghe o BIM reali: sono simulazioni dichiarate.

## 9. Consegna

- Repository con README in italiano: prerequisiti, avvio con un comando, descrizione dei ruoli e degli scenari, e il percorso di presentazione del §6 riportato come guida per il presentatore.
- Dati di seed rigenerabili con uno script.
- Il codice deve essere leggibile e commentato in italiano dove le scelte non sono ovvie: il repository stesso è parte della dimostrazione ("guardate quanto è semplice").
