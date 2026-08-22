// Vista Lavoratore (BRIEF §4.1): timbrature, registro personale, estratto
// PDF, e la schermata "I tuoi dati" che mostra la separazione privacy.
import { Router } from 'express';
import PDFDocument from 'pdfkit';
import { db } from '../db.js';
import { oraSimulata, dataLocale } from '../lib/tempoSimulato.js';
import { registraTimbratura } from '../lib/registraTimbratura.js';
import { validaCodiceFiscale } from '../lib/codiceFiscale.js';

export const router = Router();

// "Arrivo" chiude il tragitto in itinere (BRIEF §4.1): può avvenire sia
// al mattino, dopo "Partenza" e prima di "Inizio turno", sia alla sera per
// chiudere il tragitto di ritorno dopo "Fine turno". Per questo lo stato
// non dipende solo dall'ultimo evento ma da tutta la sequenza odierna.
function azioniDisponibiliNormale(eventiOggi) {
  const ultima = eventiOggi.at(-1)?.tipo;
  const haInizioTurno = eventiOggi.some(e => e.tipo === 'inizio_turno');

  if (!ultima) return ['partenza', 'inizio_turno'];
  if (ultima === 'partenza') return haInizioTurno ? [] : ['arrivo', 'inizio_turno'];
  if (ultima === 'arrivo') return haInizioTurno ? [] : ['inizio_turno'];
  if (ultima === 'inizio_turno') return ['pausa', 'fine_turno'];
  if (ultima === 'pausa') return ['rientro'];
  if (ultima === 'rientro') return ['pausa', 'fine_turno'];
  if (ultima === 'fine_turno') return ['arrivo'];
  return [];
}

function azioniDisponibiliSmart(eventiOggi) {
  const ultima = eventiOggi.at(-1)?.tipo;
  if (!ultima) return ['inizio_prestazione'];
  if (ultima === 'inizio_prestazione') return ['fine_prestazione'];
  return [];
}

function personaggioOr404(req, res) {
  const p = db.prepare('SELECT * FROM personaggi WHERE id = ?').get(req.params.id);
  if (!p) {
    res.status(404).json({ errore: 'Personaggio non trovato' });
    return null;
  }
  return p;
}

function timbratureOggi(personaggioId) {
  const oggi = dataLocale(oraSimulata());
  return db
    .prepare(`SELECT * FROM timbrature WHERE personaggio_id = ? AND date(timestamp) = ? ORDER BY ordine ASC`)
    .all(personaggioId, oggi);
}

router.get('/:id/stato', (req, res) => {
  const p = personaggioOr404(req, res);
  if (!p) return;
  const oggi = timbratureOggi(p.id);
  const ultima = oggi.at(-1);
  const azioniDisponibili = p.smart_working ? azioniDisponibiliSmart(oggi) : azioniDisponibiliNormale(oggi);
  res.json({
    smartWorking: !!p.smart_working,
    ultimaTimbratura: ultima ?? null,
    azioniDisponibili,
    timbratureOggi: oggi
  });
});

router.get('/:id/sedi-abituali', (req, res) => {
  const p = personaggioOr404(req, res);
  if (!p) return;
  const predefinita = p.sede_abituale_id
    ? db.prepare('SELECT * FROM sedi WHERE id = ?').get(p.sede_abituale_id)
    : null;
  const alternative = db
    .prepare("SELECT * FROM sedi WHERE tipo IN ('cantiere','ristorante','ufficio') AND id != ?")
    .all(p.sede_abituale_id ?? -1);
  res.json({ predefinita, alternative });
});

router.post('/:id/timbra', (req, res) => {
  const p = personaggioOr404(req, res);
  if (!p) return;
  const { tipo, sede_id, lat, lon } = req.body;

  const oggi = timbratureOggi(p.id);
  const consentite = p.smart_working ? azioniDisponibiliSmart(oggi) : azioniDisponibiliNormale(oggi);
  if (!consentite.includes(tipo)) {
    return res.status(409).json({ errore: `Azione "${tipo}" non disponibile nello stato attuale`, consentite });
  }

  let contesto = 'sede';
  let sedeFinale = null;
  let latFinale = null;
  let lonFinale = null;

  if (p.smart_working) {
    contesto = 'smart'; // niente geolocalizzazione per lo smart working, per scelta (BRIEF §4.1)
  } else if (tipo === 'partenza' || tipo === 'arrivo') {
    contesto = 'tragitto';
  } else {
    contesto = 'sede';
    if (sede_id) {
      const sede = db.prepare('SELECT * FROM sedi WHERE id = ?').get(sede_id);
      if (!sede) return res.status(400).json({ errore: 'Sede non valida' });
      sedeFinale = sede.id;
      latFinale = sede.lat;
      lonFinale = sede.lon;
    } else if (typeof lat === 'number' && typeof lon === 'number') {
      latFinale = lat;
      lonFinale = lon;
    } else {
      return res.status(400).json({ errore: 'Serve una sede o una posizione per questa timbratura' });
    }
  }

  const timestamp = oraSimulata().toISOString();
  const evento = registraTimbratura({
    personaggio_id: p.id,
    tipo,
    timestamp,
    lat: latFinale,
    lon: lonFinale,
    sede_id: sedeFinale,
    contesto
  });

  // Il tempo simulato avanza leggermente ad ogni timbratura: è il server,
  // non il telefono di chi timbra, a scandire l'orario ufficiale.
  const nuovoTempo = oraSimulata();
  nuovoTempo.setMinutes(nuovoTempo.getMinutes() + 1);
  db.prepare("INSERT INTO stato_demo (chiave, valore) VALUES ('tempo_simulato', ?) ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore")
    .run(nuovoTempo.toISOString());

  res.status(201).json(evento);
});

router.get('/:id/registro', (req, res) => {
  const p = personaggioOr404(req, res);
  if (!p) return;
  const eventi = db
    .prepare(`
      SELECT t.*, s.nome AS sede_nome
      FROM timbrature t LEFT JOIN sedi s ON s.id = t.sede_id
      WHERE t.personaggio_id = ? ORDER BY t.ordine DESC
    `)
    .all(p.id);
  res.json(eventi);
});

router.get('/:id/profilo', (req, res) => {
  const p = personaggioOr404(req, res);
  if (!p) return;
  const abilitazioni = db
    .prepare(`
      SELECT ac.nome, pa.scadenza
      FROM personaggio_abilitazioni pa JOIN abilitazioni_catalogo ac ON ac.id = pa.abilitazione_id
      WHERE pa.personaggio_id = ?
    `)
    .all(p.id);
  const oggiIso = dataLocale(oraSimulata());
  res.json({
    ...p,
    codiceFiscaleValidazione: validaCodiceFiscale(p.codice_fiscale),
    abilitazioni: abilitazioni.map(a => ({ ...a, valida: a.scadenza >= oggiIso }))
  });
});

router.get('/:id/i-tuoi-dati', (req, res) => {
  const p = personaggioOr404(req, res);
  if (!p) return;
  const tutte = db
    .prepare(`SELECT t.*, s.nome AS sede_nome FROM timbrature t LEFT JOIN sedi s ON s.id = t.sede_id WHERE t.personaggio_id = ? ORDER BY t.ordine ASC`)
    .all(p.id);
  res.json({
    datiLavoratore: tutte,
    datiDatore: tutte.filter(t => t.contesto !== 'tragitto')
  });
});

router.get('/:id/estratto-pdf', (req, res) => {
  const p = personaggioOr404(req, res);
  if (!p) return;
  const eventi = db
    .prepare(`SELECT t.*, s.nome AS sede_nome FROM timbrature t LEFT JOIN sedi s ON s.id = t.sede_id WHERE t.personaggio_id = ? ORDER BY t.ordine ASC`)
    .all(p.id);
  const ultima = eventi.at(-1);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="estratto-presenze-${p.cognome}.pdf"`);

  const doc = new PDFDocument({ margin: 50 });
  doc.pipe(res);

  doc.fontSize(16).text('Cartellino Virtuale — Dimostratore', { align: 'center' });
  doc.fontSize(10).fillColor('#555').text('Dimostratore — dati fittizi', { align: 'center' });
  doc.moveDown();
  doc.fillColor('#000').fontSize(13).text('Estratto presenze');
  doc.fontSize(10)
    .text(`Lavoratore: ${p.nome} ${p.cognome}`)
    .text(`Codice fiscale: ${p.codice_fiscale}`)
    .text(`Mansione: ${p.mansione ?? '-'}`)
    .text(`Periodo: dal primo evento registrato ad oggi (${eventi.length} eventi)`)
    .moveDown();

  doc.fontSize(11).text('Eventi:', { underline: true });
  doc.moveDown(0.5);
  eventi.forEach(evento => {
    doc.fontSize(9).text(
      `${evento.timestamp}  —  ${evento.tipo}` +
      (evento.sede_nome ? `  —  ${evento.sede_nome}` : '') +
      `  —  hash ${evento.hash.slice(0, 12)}…`
    );
  });

  doc.moveDown();
  doc.fontSize(10).text(
    `Impronta di verifica (ultimo evento in catena): ${ultima ? ultima.hash : 'nessun evento'}`,
    { align: 'left' }
  );
  doc.moveDown();
  doc.fontSize(8).fillColor('#777').text(
    'Italia Civile ETS — Convenzionata con ANAC ai sensi dell\'art. 18 del D.Lgs. 24/2023 — Dimostratore, dati fittizi.',
    { align: 'center' }
  );

  doc.end();
});
