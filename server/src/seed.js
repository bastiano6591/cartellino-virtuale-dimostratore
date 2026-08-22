// Script di rigenerazione dei dati dimostrativi (BRIEF §9: "dati di seed
// rigenerabili con uno script"). Cancella e ricrea tutte le tabelle con i
// quattro scenari precaricati (BRIEF §5), personaggi e coordinate fittizi
// ma verosimili, nell'area di Padova.
import { createHash } from 'node:crypto';
import { db, scriviStato } from './db.js';
import { generaCodiceFiscale } from './lib/codiceFiscale.js';
import { registraTimbratura } from './lib/registraTimbratura.js';
import { impostaOraSimulata } from './lib/tempoSimulato.js';

const CODICE_CATASTALE_PADOVA = 'G224';

function sha256(testo) {
  return createHash('sha256').update(testo).digest('hex');
}

// Data di calendario in fuso orario LOCALE (non UTC): toISOString() sfaserebbe
// di un giorno in Italia nelle ore vicine alla mezzanotte.
function isoData(data) {
  const anno = data.getFullYear();
  const mese = String(data.getMonth() + 1).padStart(2, '0');
  const giorno = String(data.getDate()).padStart(2, '0');
  return `${anno}-${mese}-${giorno}`;
}

function dataOraOggi(giorniOffset, ore, minuti) {
  const d = new Date(OGGI);
  d.setDate(d.getDate() + giorniOffset);
  d.setHours(ore, minuti, 0, 0);
  return d;
}

// --- 0. Reset completo -------------------------------------------------
console.log('Reset del database dimostrativo...');
db.exec(`
  DELETE FROM anomalie;
  DELETE FROM convalide_preposto;
  DELETE FROM timbrature;
  DELETE FROM autorizzazioni_straordinario;
  DELETE FROM lavorazioni_bim;
  DELETE FROM turni_pianificati;
  DELETE FROM personaggio_abilitazioni;
  DELETE FROM abilitazioni_catalogo;
  DELETE FROM personaggi;
  DELETE FROM sedi;
  DELETE FROM aziende;
  DELETE FROM stato_demo;
  DELETE FROM sqlite_sequence;
`);

// Il giorno "oggi" del dimostratore è il giorno in cui viene lanciato il seed,
// così la vista BIM (che parla di "domani") è sempre coerente con la demo.
const OGGI = new Date();
OGGI.setHours(0, 0, 0, 0);

// --- 1. Aziende ----------------------------------------------------------
const insAzienda = db.prepare(
  'INSERT INTO aziende (ragione_sociale, piva, ruolo) VALUES (?, ?, ?)'
);
const idEdilcostruzioni = insAzienda.run('Edilcostruzioni Patavina S.r.l.', 'IT03301280281', 'principale').lastInsertRowid;
const idFerrariCarpenterie = insAzienda.run('Ferrari Carpenterie S.r.l.', 'IT03987650287', 'subappaltatore').lastInsertRowid;
const idIdraulicaVerdi = insAzienda.run('Idraulica Verdi di Mario Verdi', 'IT03112240281', 'autonomo').lastInsertRowid;
const idImpiantiColombo = insAzienda.run('Impianti Elettrici Colombo di Sara Colombo', 'IT03445560284', 'autonomo').lastInsertRowid;
const idStudioNeri = insAzienda.run('Studio Tecnico Associato Neri', 'IT03667780289', 'professionista').lastInsertRowid;
const idTrattoria = insAzienda.run('Trattoria del Porto S.r.l.', 'IT03889990282', 'azienda').lastInsertRowid;
const idConsulPratica = insAzienda.run('ConsulPratica S.r.l.', 'IT03223340285', 'azienda').lastInsertRowid;
const idTecnoAssistenza = insAzienda.run('TecnoAssistenza Veneta S.r.l.', 'IT03556670288', 'azienda').lastInsertRowid;

// --- 2. Sedi ---------------------------------------------------------------
const insSede = db.prepare(
  'INSERT INTO sedi (nome, indirizzo, lat, lon, tipo, codice_ispezione, azienda_id) VALUES (?, ?, ?, ?, ?, ?, ?)'
);
const idCantiere = insSede.run(
  'Cantiere Palazzina Est', 'Via Facciolati 45, Padova', 45.4108, 11.8935, 'cantiere', 'CANT-PD-EST-7734', idEdilcostruzioni
).lastInsertRowid;
const idTrattoriaSede = insSede.run(
  'Trattoria del Porto', 'Riviera Paleocapa 12, Padova', 45.4034, 11.8823, 'ristorante', 'RIST-PD-PORTO-4410', idTrattoria
).lastInsertRowid;
const idUfficioConsulPratica = insSede.run(
  'ConsulPratica S.r.l. — sede', 'Via Tommaseo 8, Padova', 45.4189, 11.8709, 'ufficio', null, idConsulPratica
).lastInsertRowid;
const idClienteTrasferta = insSede.run(
  'Nord Est Impianti S.r.l. — cliente', 'Via dell\'Industria 3, Vigonza (PD)', 45.4450, 11.9200, 'altro', null, null
).lastInsertRowid;

// --- 3. Catalogo abilitazioni ----------------------------------------------
const insAbilitazione = db.prepare('INSERT INTO abilitazioni_catalogo (nome) VALUES (?)');
const abCarrello = insAbilitazione.run('Conduzione carrello elevatore').lastInsertRowid;
const abGru = insAbilitazione.run('Conduzione gru a torre').lastInsertRowid;
const abPonteggi = insAbilitazione.run('Montaggio/smontaggio ponteggi').lastInsertRowid;
const abOperaio = insAbilitazione.run('Operaio edile qualificato').lastInsertRowid;
const abCarpentiere = insAbilitazione.run('Carpentiere qualificato').lastInsertRowid;

// --- 4. Personaggi -----------------------------------------------------
const insPersonaggio = db.prepare(`
  INSERT INTO personaggi
    (nome, cognome, codice_fiscale, ruolo_sistema, mansione, azienda_id, sede_abituale_id,
     smart_working, apicale, cie_hash, scenario, orario_contrattuale_inizio, orario_contrattuale_fine)
  VALUES (@nome, @cognome, @codice_fiscale, @ruolo_sistema, @mansione, @azienda_id, @sede_abituale_id,
     @smart_working, @apicale, @cie_hash, @scenario, @orario_contrattuale_inizio, @orario_contrattuale_fine)
`);

function creaPersonaggio({
  nome, cognome, dataNascita, sesso, ruolo_sistema, mansione,
  azienda_id = null, sede_abituale_id = null, smart_working = 0, apicale = 0,
  scenario, orario_contrattuale_inizio = null, orario_contrattuale_fine = null
}) {
  const codice_fiscale = generaCodiceFiscale({
    cognome, nome, dataNascita, sesso, codiceCatastaleComune: CODICE_CATASTALE_PADOVA
  });
  // Il numero CIE è fittizio e non viene mai salvato in chiaro: solo il suo hash.
  const cieFittizioInChiaro = `CIE-${cognome}-${nome}-${dataNascita}`;
  const cie_hash = sha256(cieFittizioInChiaro);
  const info = insPersonaggio.run({
    nome, cognome, codice_fiscale, ruolo_sistema, mansione,
    azienda_id, sede_abituale_id, smart_working: smart_working ? 1 : 0, apicale: apicale ? 1 : 0,
    cie_hash, scenario, orario_contrattuale_inizio, orario_contrattuale_fine
  });
  return info.lastInsertRowid;
}

// Cantiere
const idRoberto = creaPersonaggio({
  nome: 'Roberto', cognome: 'Sartori', dataNascita: '1975-03-14', sesso: 'M',
  ruolo_sistema: 'preposto', mansione: 'Capocantiere / preposto', azienda_id: idEdilcostruzioni,
  sede_abituale_id: idCantiere, scenario: 'cantiere', orario_contrattuale_inizio: '07:00', orario_contrattuale_fine: '16:00'
});
const idMarco = creaPersonaggio({
  nome: 'Marco', cognome: 'Rossi', dataNascita: '1988-06-21', sesso: 'M',
  ruolo_sistema: 'lavoratore', mansione: 'Operaio edile', azienda_id: idEdilcostruzioni,
  sede_abituale_id: idCantiere, scenario: 'cantiere', orario_contrattuale_inizio: '07:00', orario_contrattuale_fine: '16:00'
});
const idAleksandar = creaPersonaggio({
  nome: 'Aleksandar', cognome: 'Petrovic', dataNascita: '1992-11-02', sesso: 'M',
  ruolo_sistema: 'lavoratore', mansione: 'Operaio edile', azienda_id: idEdilcostruzioni,
  sede_abituale_id: idCantiere, scenario: 'cantiere', orario_contrattuale_inizio: '07:00', orario_contrattuale_fine: '16:00'
});
const idGiulia = creaPersonaggio({
  nome: 'Giulia', cognome: 'Ferraro', dataNascita: '1990-01-30', sesso: 'F',
  ruolo_sistema: 'lavoratore', mansione: 'Carpentiere', azienda_id: idFerrariCarpenterie,
  sede_abituale_id: idCantiere, scenario: 'cantiere', orario_contrattuale_inizio: '07:00', orario_contrattuale_fine: '16:00'
});
const idLuca = creaPersonaggio({
  nome: 'Luca', cognome: 'Bianchi', dataNascita: '1985-09-09', sesso: 'M',
  ruolo_sistema: 'lavoratore', mansione: 'Gruista', azienda_id: idEdilcostruzioni,
  sede_abituale_id: idCantiere, scenario: 'cantiere', orario_contrattuale_inizio: '07:00', orario_contrattuale_fine: '16:00'
});
const idMarioVerdi = creaPersonaggio({
  nome: 'Mario', cognome: 'Verdi', dataNascita: '1980-04-18', sesso: 'M',
  ruolo_sistema: 'lavoratore', mansione: 'Idraulico (artigiano autonomo)', azienda_id: idIdraulicaVerdi,
  sede_abituale_id: idCantiere, scenario: 'cantiere', orario_contrattuale_inizio: '08:00', orario_contrattuale_fine: '13:00'
});
const idSaraColombo = creaPersonaggio({
  nome: 'Sara', cognome: 'Colombo', dataNascita: '1983-07-25', sesso: 'F',
  ruolo_sistema: 'lavoratore', mansione: 'Elettricista (artigiana autonoma)', azienda_id: idImpiantiColombo,
  sede_abituale_id: idCantiere, scenario: 'cantiere', orario_contrattuale_inizio: '08:00', orario_contrattuale_fine: '13:00'
});
const idPaoloNeri = creaPersonaggio({
  nome: 'Paolo', cognome: 'Neri', dataNascita: '1970-02-11', sesso: 'M',
  ruolo_sistema: 'lavoratore', mansione: 'Direttore lavori', azienda_id: idStudioNeri,
  sede_abituale_id: idCantiere, apicale: 1, scenario: 'cantiere', orario_contrattuale_inizio: '09:00', orario_contrattuale_fine: '13:00'
});

// Trattoria
const idChiara = creaPersonaggio({
  nome: 'Chiara', cognome: 'Galli', dataNascita: '1982-05-05', sesso: 'F',
  ruolo_sistema: 'preposto', mansione: 'Responsabile di sala', azienda_id: idTrattoria,
  sede_abituale_id: idTrattoriaSede, scenario: 'ristorante', orario_contrattuale_inizio: '11:30', orario_contrattuale_fine: '23:00'
});
const idElena = creaPersonaggio({
  nome: 'Elena', cognome: 'Moretti', dataNascita: '1995-08-19', sesso: 'F',
  ruolo_sistema: 'lavoratore', mansione: 'Cameriera', azienda_id: idTrattoria,
  sede_abituale_id: idTrattoriaSede, scenario: 'ristorante', orario_contrattuale_inizio: '11:30', orario_contrattuale_fine: '23:00'
});
const idDavide = creaPersonaggio({
  nome: 'Davide', cognome: 'Conti', dataNascita: '1991-12-03', sesso: 'M',
  ruolo_sistema: 'lavoratore', mansione: 'Cuoco', azienda_id: idTrattoria,
  sede_abituale_id: idTrattoriaSede, scenario: 'ristorante', orario_contrattuale_inizio: '10:30', orario_contrattuale_fine: '23:00'
});

// Smart working
const idFrancesca = creaPersonaggio({
  nome: 'Francesca', cognome: 'Bruno', dataNascita: '1987-10-27', sesso: 'F',
  ruolo_sistema: 'lavoratore', mansione: 'Impiegata amministrativa', azienda_id: idConsulPratica,
  sede_abituale_id: idUfficioConsulPratica, smart_working: 1, scenario: 'smart',
  orario_contrattuale_inizio: '09:00', orario_contrattuale_fine: '18:00'
});

// Trasferta
const idAndrea = creaPersonaggio({
  nome: 'Andrea', cognome: 'Ferrari', dataNascita: '1984-03-08', sesso: 'M',
  ruolo_sistema: 'lavoratore', mansione: 'Tecnico manutentore', azienda_id: idTecnoAssistenza,
  sede_abituale_id: idClienteTrasferta, scenario: 'trasferta', orario_contrattuale_inizio: '08:00', orario_contrattuale_fine: '17:00'
});

// Azienda (HR) e Ispettore
const idSilvia = creaPersonaggio({
  nome: 'Silvia', cognome: 'Martini', dataNascita: '1979-06-15', sesso: 'F',
  ruolo_sistema: 'azienda', mansione: 'Responsabile del personale', azienda_id: idEdilcostruzioni,
  scenario: 'cantiere'
});
const idFabio = creaPersonaggio({
  nome: 'Fabio', cognome: 'Longo', dataNascita: '1976-01-20', sesso: 'M',
  ruolo_sistema: 'ispettore', mansione: 'Ispettore INL', scenario: 'ispezione'
});

// --- 5. Abilitazioni dei personaggi -----------------------------------
const insAbilitazionePersonaggio = db.prepare(
  'INSERT INTO personaggio_abilitazioni (personaggio_id, abilitazione_id, scadenza) VALUES (?, ?, ?)'
);
const scadenzaFutura = isoData(dataOraOggi(220, 0, 0));
insAbilitazionePersonaggio.run(idMarco, abCarrello, scadenzaFutura);
insAbilitazionePersonaggio.run(idLuca, abGru, scadenzaFutura);
insAbilitazionePersonaggio.run(idMarco, abOperaio, scadenzaFutura);
insAbilitazionePersonaggio.run(idAleksandar, abOperaio, scadenzaFutura);
insAbilitazionePersonaggio.run(idGiulia, abOperaio, scadenzaFutura);
insAbilitazionePersonaggio.run(idRoberto, abOperaio, scadenzaFutura);
insAbilitazionePersonaggio.run(idGiulia, abCarpentiere, scadenzaFutura);
insAbilitazionePersonaggio.run(idRoberto, abPonteggi, scadenzaFutura);
// Aleksandar NON ha l'abilitazione al carrello elevatore: usata per il blocco in demo.

// --- 6. Turni pianificati ------------------------------------------------
const insTurno = db.prepare(
  'INSERT INTO turni_pianificati (personaggio_id, sede_id, data, inizio_previsto, fine_previsto, turno) VALUES (?, ?, ?, ?, ?, ?)'
);
const oggiIso = isoData(OGGI);
const ieriIso = isoData(dataOraOggi(-1, 0, 0));

for (const [pid, inizio, fine] of [
  [idRoberto, '07:00', '16:00'], [idMarco, '07:00', '16:00'], [idAleksandar, '07:00', '16:00'],
  [idGiulia, '07:00', '16:00'], [idLuca, '07:00', '16:00'],
  [idMarioVerdi, '08:00', '13:00'], [idSaraColombo, '08:00', '13:00'], [idPaoloNeri, '09:00', '13:00']
]) {
  insTurno.run(pid, idCantiere, oggiIso, inizio, fine, 'unico');
  insTurno.run(pid, idCantiere, ieriIso, inizio, fine, 'unico');
}
for (const pid of [idChiara, idElena, idDavide]) {
  const oraInizioPranzo = pid === idDavide ? '10:30' : '11:30';
  insTurno.run(pid, idTrattoriaSede, oggiIso, oraInizioPranzo, '15:00', 'pranzo');
  insTurno.run(pid, idTrattoriaSede, oggiIso, '18:30', '23:00', 'cena');
  insTurno.run(pid, idTrattoriaSede, ieriIso, oraInizioPranzo, '15:00', 'pranzo');
  insTurno.run(pid, idTrattoriaSede, ieriIso, '18:30', '23:00', 'cena');
}
insTurno.run(idFrancesca, idUfficioConsulPratica, oggiIso, '09:00', '18:00', 'unico');
insTurno.run(idAndrea, idClienteTrasferta, oggiIso, '08:00', '17:00', 'unico');

// --- 7. Lavorazioni BIM (cronoprogramma cantiere) -------------------------
const insLavorazione = db.prepare(
  'INSERT INTO lavorazioni_bim (sede_id, data, descrizione, richiede_json) VALUES (?, ?, ?, ?)'
);
insLavorazione.run(
  idCantiere, isoData(dataOraOggi(1, 0, 0)), 'Gettata di calcestruzzo — fondazioni',
  JSON.stringify([
    { abilitazione: 'Conduzione gru a torre', quantita: 1 },
    { abilitazione: 'Operaio edile qualificato', quantita: 4 }
  ])
);
insLavorazione.run(
  idCantiere, isoData(dataOraOggi(2, 0, 0)), 'Posa solai prefabbricati',
  JSON.stringify([
    { abilitazione: 'Carpentiere qualificato', quantita: 2 },
    { abilitazione: 'Conduzione gru a torre', quantita: 1 }
  ])
);

// --- 8. Autorizzazioni straordinario --------------------------------------
db.prepare(
  'INSERT INTO autorizzazioni_straordinario (personaggio_id, data, minuti_autorizzati, riferimento) VALUES (?, ?, ?, ?)'
).run(idLuca, ieriIso, 70, 'Disposizione preposto n. 12/2026 — completamento getto');

// --- 9. Timbrature storiche (ieri, catena crittografica) -------------------
// L'ordine di inserimento determina l'ordine nella catena: rispettarlo.
function timbra(personaggio_id, tipo, data, ora, minuti, opzioni = {}) {
  const d = new Date(`${data}T00:00:00`);
  d.setHours(ora, minuti, 0, 0);
  return registraTimbratura({
    personaggio_id,
    tipo,
    timestamp: d.toISOString(),
    lat: opzioni.lat ?? null,
    lon: opzioni.lon ?? null,
    sede_id: opzioni.sede_id ?? null,
    contesto: opzioni.contesto ?? 'sede'
  });
}

const CANTIERE_LATLON = { lat: 45.4108, lon: 11.8935, sede_id: idCantiere };
const TRATTORIA_LATLON = { lat: 45.4034, lon: 11.8823, sede_id: idTrattoriaSede };

// Ieri — cantiere: giornata regolare per quasi tutti, sforamento non richiesto
// per Marco, sforamento AUTORIZZATO per Luca (vedi autorizzazioni_straordinario).
timbra(idRoberto, 'partenza', ieriIso, 6, 40, { contesto: 'tragitto' });
timbra(idRoberto, 'inizio_turno', ieriIso, 7, 0, { contesto: 'sede', ...CANTIERE_LATLON });
timbra(idMarco, 'partenza', ieriIso, 6, 35, { contesto: 'tragitto' });
timbra(idMarco, 'inizio_turno', ieriIso, 7, 3, { contesto: 'sede', ...CANTIERE_LATLON });
timbra(idAleksandar, 'partenza', ieriIso, 6, 45, { contesto: 'tragitto' });
timbra(idAleksandar, 'inizio_turno', ieriIso, 7, 10, { contesto: 'sede', ...CANTIERE_LATLON });
timbra(idGiulia, 'inizio_turno', ieriIso, 7, 0, { contesto: 'sede', ...CANTIERE_LATLON });
timbra(idLuca, 'inizio_turno', ieriIso, 7, 1, { contesto: 'sede', ...CANTIERE_LATLON });
timbra(idMarioVerdi, 'inizio_turno', ieriIso, 8, 0, { contesto: 'sede', ...CANTIERE_LATLON });
timbra(idSaraColombo, 'inizio_turno', ieriIso, 8, 3, { contesto: 'sede', ...CANTIERE_LATLON });

timbra(idGiulia, 'fine_turno', ieriIso, 16, 5, { contesto: 'sede', ...CANTIERE_LATLON });
timbra(idMarioVerdi, 'fine_turno', ieriIso, 13, 2, { contesto: 'sede', ...CANTIERE_LATLON });
timbra(idSaraColombo, 'fine_turno', ieriIso, 13, 4, { contesto: 'sede', ...CANTIERE_LATLON });
timbra(idAleksandar, 'fine_turno', ieriIso, 16, 0, { contesto: 'sede', ...CANTIERE_LATLON });
timbra(idAleksandar, 'arrivo', ieriIso, 16, 25, { contesto: 'tragitto' });
timbra(idRoberto, 'fine_turno', ieriIso, 16, 10, { contesto: 'sede', ...CANTIERE_LATLON });
timbra(idRoberto, 'arrivo', ieriIso, 16, 35, { contesto: 'tragitto' });
timbra(idMarco, 'fine_turno', ieriIso, 16, 47, { contesto: 'sede', ...CANTIERE_LATLON }); // +47' non richiesto
timbra(idMarco, 'arrivo', ieriIso, 17, 5, { contesto: 'tragitto' });
timbra(idLuca, 'fine_turno', ieriIso, 17, 10, { contesto: 'sede', ...CANTIERE_LATLON }); // +70' autorizzato
timbra(idLuca, 'arrivo', ieriIso, 17, 30, { contesto: 'tragitto' });

// Ieri — trattoria: turni spezzati pranzo/cena regolari.
timbra(idChiara, 'inizio_turno', ieriIso, 11, 25, { contesto: 'sede', ...TRATTORIA_LATLON });
timbra(idElena, 'inizio_turno', ieriIso, 11, 28, { contesto: 'sede', ...TRATTORIA_LATLON });
timbra(idDavide, 'inizio_turno', ieriIso, 10, 30, { contesto: 'sede', ...TRATTORIA_LATLON });
timbra(idDavide, 'pausa', ieriIso, 15, 5, { contesto: 'sede', ...TRATTORIA_LATLON });
timbra(idElena, 'pausa', ieriIso, 15, 0, { contesto: 'sede', ...TRATTORIA_LATLON });
timbra(idChiara, 'pausa', ieriIso, 15, 10, { contesto: 'sede', ...TRATTORIA_LATLON });
timbra(idDavide, 'rientro', ieriIso, 18, 0, { contesto: 'sede', ...TRATTORIA_LATLON });
timbra(idElena, 'rientro', ieriIso, 18, 25, { contesto: 'sede', ...TRATTORIA_LATLON }); // timbra ma poi risulterà assente per anomalia storica
timbra(idChiara, 'rientro', ieriIso, 18, 20, { contesto: 'sede', ...TRATTORIA_LATLON });
timbra(idDavide, 'fine_turno', ieriIso, 23, 2, { contesto: 'sede', ...TRATTORIA_LATLON });
timbra(idChiara, 'fine_turno', ieriIso, 23, 5, { contesto: 'sede', ...TRATTORIA_LATLON });

// Ieri e i due giorni precedenti — smart working: sforamenti serali ricorrenti.
for (const [offset, oraFine, minutiFine] of [[-3, 20, 12], [-2, 21, 5], [-1, 19, 47]]) {
  const data = isoData(dataOraOggi(offset, 0, 0));
  timbra(idFrancesca, 'inizio_prestazione', data, 9, 0, { contesto: 'smart' });
  timbra(idFrancesca, 'fine_prestazione', data, oraFine, minutiFine, { contesto: 'smart' });
}

// Ieri — trasferta: ciclo completo dall'albergo al cliente e ritorno.
timbra(idAndrea, 'partenza', ieriIso, 7, 10, { contesto: 'tragitto', lat: 45.3950, lon: 11.8850 });
timbra(idAndrea, 'inizio_turno', ieriIso, 8, 5, { contesto: 'sede', lat: 45.4450, lon: 11.9200, sede_id: idClienteTrasferta });
timbra(idAndrea, 'fine_turno', ieriIso, 16, 55, { contesto: 'sede', lat: 45.4450, lon: 11.9200, sede_id: idClienteTrasferta });
timbra(idAndrea, 'arrivo', ieriIso, 18, 30, { contesto: 'tragitto', lat: 45.3950, lon: 11.8850 });

// --- 10. Anomalia storica già gestita (per mostrare lo storico) -----------
const oraGestioneStorica = new Date(`${ieriIso}T19:00:00`).toISOString();
db.prepare(`
  INSERT INTO anomalie (tipo, personaggio_id, sede_id, data, descrizione, stato, nota_gestione, creata_il, gestita_il)
  VALUES (?, ?, ?, ?, ?, 'gestita', ?, ?, ?)
`).run(
  'timbrato_ma_assente', idElena, idTrattoriaSede, ieriIso,
  'Rientro timbrato alle 18:25 ma cameriera non presente in sala al controllo del preposto.',
  'Errore di doppia timbratura sul totem; verificato con il responsabile di sala e confermata la presenza effettiva.',
  new Date(`${ieriIso}T18:40:00`).toISOString(), oraGestioneStorica
);

// --- 11. Timbrature di oggi già avvenute prima dell'inizio della demo -----
// Marco Rossi resta volutamente senza timbrature odierne: sarà il personaggio
// mostrato dal vivo nel primo passo della presentazione (BRIEF §6.1).
// Aleksandar resta senza "inizio_turno" odierno: è l'anomalia da innescare
// dal vivo nell'appello del preposto (BRIEF §6.2).
timbra(idRoberto, 'partenza', oggiIso, 6, 42, { contesto: 'tragitto' });
timbra(idRoberto, 'inizio_turno', oggiIso, 6, 58, { contesto: 'sede', ...CANTIERE_LATLON });
timbra(idGiulia, 'inizio_turno', oggiIso, 7, 2, { contesto: 'sede', ...CANTIERE_LATLON });
timbra(idLuca, 'inizio_turno', oggiIso, 7, 5, { contesto: 'sede', ...CANTIERE_LATLON });
timbra(idMarioVerdi, 'inizio_turno', oggiIso, 8, 1, { contesto: 'sede', ...CANTIERE_LATLON });
timbra(idSaraColombo, 'inizio_turno', oggiIso, 8, 4, { contesto: 'sede', ...CANTIERE_LATLON });
timbra(idFrancesca, 'inizio_prestazione', oggiIso, 9, 6, { contesto: 'smart' });
timbra(idAndrea, 'partenza', oggiIso, 7, 12, { contesto: 'tragitto', lat: 45.3950, lon: 11.8850 });

// --- 12. Orologio simulato --------------------------------------------------
// Il tempo simulato parte poco dopo l'ultimo evento odierno: la demo comincia
// "a metà mattinata in cantiere", pronta per la timbratura live di Marco.
impostaOraSimulata(dataOraOggi(0, 7, 20));
scriviStato('modalita_presentazione', '0');

console.log('Seed completato:');
console.log(`  - ${db.prepare('SELECT COUNT(*) n FROM personaggi').get().n} personaggi`);
console.log(`  - ${db.prepare('SELECT COUNT(*) n FROM timbrature').get().n} timbrature nella catena`);
console.log(`  - Codice ispezione cantiere: CANT-PD-EST-7734`);
console.log(`  - Codice ispezione trattoria: RIST-PD-PORTO-4410`);
