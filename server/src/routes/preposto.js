// Vista Preposto (BRIEF §4.2): appello digitale a tre stati, anomalie
// tracciate e non eliminabili, blocco per abilitazione mancante.
import { Router } from 'express';
import { db } from '../db.js';
import { oraSimulata, dataLocale } from '../lib/tempoSimulato.js';

export const router = Router();

function tipoTimbraturaPerTurno(turno) {
  return turno === 'cena' ? 'rientro' : 'inizio_turno';
}

router.get('/abilitazioni-catalogo', (req, res) => {
  res.json(db.prepare('SELECT id, nome FROM abilitazioni_catalogo ORDER BY nome').all());
});

router.get('/:sedeId/appello', (req, res) => {
  const sedeId = Number(req.params.sedeId);
  const data = req.query.data || dataLocale(oraSimulata());
  const turno = req.query.turno || 'unico';
  const tipoAtteso = tipoTimbraturaPerTurno(turno);

  const attesi = db
    .prepare(`
      SELECT tp.personaggio_id, p.nome, p.cognome, p.mansione, a.ragione_sociale AS azienda
      FROM turni_pianificati tp
      JOIN personaggi p ON p.id = tp.personaggio_id
      LEFT JOIN aziende a ON a.id = p.azienda_id
      WHERE tp.sede_id = ? AND tp.data = ? AND tp.turno = ?
      ORDER BY p.cognome
    `)
    .all(sedeId, data, turno);

  const righe = attesi.map(persona => {
    const timbrato = !!db
      .prepare(`SELECT 1 FROM timbrature WHERE personaggio_id = ? AND sede_id = ? AND tipo = ? AND date(timestamp) = ?`)
      .get(persona.personaggio_id, sedeId, tipoAtteso, data);
    const convalida = db
      .prepare(`SELECT * FROM convalide_preposto WHERE personaggio_id = ? AND sede_id = ? AND data = ? AND turno = ? ORDER BY id DESC LIMIT 1`)
      .get(persona.personaggio_id, sedeId, data, turno);
    return { ...persona, timbrato, confermato: convalida?.esito ?? null };
  });

  const anomalieAperte = db
    .prepare(`SELECT COUNT(*) n FROM anomalie WHERE sede_id = ? AND stato = 'aperta'`)
    .get(sedeId).n;

  res.json({ data, turno, righe, anomalieAperte });
});

router.post('/:sedeId/conferma', (req, res) => {
  const sedeId = Number(req.params.sedeId);
  const { preposto_id, personaggio_id, data, turno, esito } = req.body;
  if (!['presente', 'assente'].includes(esito)) {
    return res.status(400).json({ errore: 'Esito non valido' });
  }
  const tipoAtteso = tipoTimbraturaPerTurno(turno);
  const timbrato = !!db
    .prepare(`SELECT 1 FROM timbrature WHERE personaggio_id = ? AND sede_id = ? AND tipo = ? AND date(timestamp) = ?`)
    .get(personaggio_id, sedeId, tipoAtteso, data);

  db.prepare(`DELETE FROM convalide_preposto WHERE personaggio_id = ? AND sede_id = ? AND data = ? AND turno = ?`)
    .run(personaggio_id, sedeId, data, turno);
  const timestamp = oraSimulata().toISOString();
  db.prepare(`
    INSERT INTO convalide_preposto (preposto_id, personaggio_id, sede_id, data, turno, esito, timestamp)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(preposto_id, personaggio_id, sedeId, data, turno, esito, timestamp);

  let anomaliaCreata = null;
  const tipoAnomalia =
    esito === 'presente' && !timbrato ? 'presente_senza_timbratura' :
    esito === 'assente' && timbrato ? 'timbrato_ma_assente' : null;

  if (tipoAnomalia) {
    const esistente = db
      .prepare(`SELECT id FROM anomalie WHERE tipo = ? AND personaggio_id = ? AND data = ? AND stato = 'aperta'`)
      .get(tipoAnomalia, personaggio_id, data);
    if (!esistente) {
      const descrizione =
        tipoAnomalia === 'presente_senza_timbratura'
          ? 'Il preposto conferma la presenza ma non risulta alcuna timbratura di inizio turno/rientro.'
          : 'Risulta una timbratura ma il preposto non conferma la presenza fisica.';
      const info = db.prepare(`
        INSERT INTO anomalie (tipo, personaggio_id, sede_id, data, descrizione, stato, creata_il)
        VALUES (?, ?, ?, ?, ?, 'aperta', ?)
      `).run(tipoAnomalia, personaggio_id, sedeId, data, descrizione, timestamp);
      anomaliaCreata = { id: info.lastInsertRowid, tipo: tipoAnomalia, descrizione };
    }
  }

  res.status(201).json({ esito, timbrato, anomaliaCreata });
});

router.post('/assegnazione', (req, res) => {
  const { personaggio_id, abilitazione_nome, sede_id } = req.body;
  const oggiIso = dataLocale(oraSimulata());
  const abilitazione = db
    .prepare(`
      SELECT pa.scadenza FROM personaggio_abilitazioni pa
      JOIN abilitazioni_catalogo ac ON ac.id = pa.abilitazione_id
      WHERE pa.personaggio_id = ? AND ac.nome = ?
    `)
    .get(personaggio_id, abilitazione_nome);

  const consentito = !!abilitazione && abilitazione.scadenza >= oggiIso;
  if (consentito) return res.json({ consentito: true });

  const motivazione = abilitazione
    ? `Abilitazione "${abilitazione_nome}" scaduta il ${abilitazione.scadenza}.`
    : `Il lavoratore non possiede l'abilitazione "${abilitazione_nome}".`;

  const esistente = db
    .prepare(`SELECT id FROM anomalie WHERE tipo = 'non_abilitato' AND personaggio_id = ? AND data = ? AND stato = 'aperta'`)
    .get(personaggio_id, oggiIso);
  if (!esistente) {
    db.prepare(`
      INSERT INTO anomalie (tipo, personaggio_id, sede_id, data, descrizione, stato, creata_il)
      VALUES ('non_abilitato', ?, ?, ?, ?, 'aperta', ?)
    `).run(personaggio_id, sede_id ?? null, oggiIso, motivazione, oraSimulata().toISOString());
  }

  res.json({ consentito: false, motivazione });
});

router.get('/:sedeId/anomalie', (req, res) => {
  const sedeId = Number(req.params.sedeId);
  const righe = db
    .prepare(`
      SELECT an.*, p.nome, p.cognome
      FROM anomalie an JOIN personaggi p ON p.id = an.personaggio_id
      WHERE an.sede_id = ? ORDER BY an.creata_il DESC
    `)
    .all(sedeId);
  res.json(righe);
});

router.post('/anomalie/:id/gestisci', (req, res) => {
  const { nota } = req.body;
  const timestamp = oraSimulata().toISOString();
  const info = db
    .prepare(`UPDATE anomalie SET stato = 'gestita', nota_gestione = ?, gestita_il = ? WHERE id = ? AND stato = 'aperta'`)
    .run(nota ?? '', timestamp, req.params.id);
  if (info.changes === 0) return res.status(404).json({ errore: 'Anomalia non trovata o già gestita' });
  res.json({ esito: 'ok' });
});
