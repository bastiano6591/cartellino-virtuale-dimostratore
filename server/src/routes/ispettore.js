// Vista Ispettore INL/SPISAL (BRIEF §4.4): accesso per codice, fotografia
// in tempo reale del luogo di lavoro, work pass, e verifica BIM da remoto.
import { Router } from 'express';
import { db } from '../db.js';
import { oraSimulata, dataLocale } from '../lib/tempoSimulato.js';

export const router = Router();

router.post('/accesso', (req, res) => {
  const { codice } = req.body;
  const sede = db.prepare('SELECT * FROM sedi WHERE codice_ispezione = ?').get((codice || '').trim().toUpperCase());
  if (!sede) return res.status(404).json({ errore: 'Codice non riconosciuto' });
  res.json(sede);
});

function personaleDellaSede(sedeId, oggiIso) {
  // Chiunque abbia la sede come sede abituale o un turno pianificato oggi qui:
  // dipendenti, subappaltatori, artigiani autonomi, professionisti (BRIEF §4.4).
  return db
    .prepare(`
      SELECT DISTINCT p.*
      FROM personaggi p
      LEFT JOIN turni_pianificati tp ON tp.personaggio_id = p.id AND tp.sede_id = ? AND tp.data = ?
      WHERE p.sede_abituale_id = ? OR tp.id IS NOT NULL
    `)
    .all(sedeId, oggiIso, sedeId);
}

router.get('/:sedeId/fotografia', (req, res) => {
  const sedeId = Number(req.params.sedeId);
  const sede = db.prepare('SELECT * FROM sedi WHERE id = ?').get(sedeId);
  if (!sede) return res.status(404).json({ errore: 'Sede non trovata' });
  const oggiIso = dataLocale(oraSimulata());

  const persone = personaleDellaSede(sedeId, oggiIso).map(p => {
    const ultimaOggi = db
      .prepare(`SELECT * FROM timbrature WHERE personaggio_id = ? AND sede_id = ? AND date(timestamp) = ? ORDER BY ordine DESC LIMIT 1`)
      .get(p.id, sedeId, oggiIso);
    const presenteOra = !!ultimaOggi && ['inizio_turno', 'rientro'].includes(ultimaOggi.tipo);
    const abilitazioni = db
      .prepare(`SELECT ac.nome, pa.scadenza FROM personaggio_abilitazioni pa JOIN abilitazioni_catalogo ac ON ac.id = pa.abilitazione_id WHERE pa.personaggio_id = ?`)
      .all(p.id)
      .map(a => ({ ...a, valida: a.scadenza >= oggiIso }));
    const azienda = p.azienda_id ? db.prepare('SELECT ragione_sociale, ruolo FROM aziende WHERE id = ?').get(p.azienda_id) : null;
    const convalida = db
      .prepare(`SELECT esito, turno, timestamp FROM convalide_preposto WHERE personaggio_id = ? AND sede_id = ? AND data = ? ORDER BY id DESC LIMIT 1`)
      .get(p.id, sedeId, oggiIso);
    return {
      id: p.id, nome: p.nome, cognome: p.cognome, mansione: p.mansione, apicale: !!p.apicale,
      azienda,
      posizioneAssicurativaFittizia: `INAIL-${String(p.azienda_id ?? 0).padStart(3, '0')}-${String(p.id).padStart(4, '0')}`,
      presenteOra,
      ultimaTimbraturaOggi: ultimaOggi ?? null,
      abilitazioni,
      convalidaPreposto: convalida ?? null,
      workPassRegistrato: p.apicale ? null : !!ultimaOggi
    };
  });

  const timbratureOggi = db
    .prepare(`
      SELECT t.*, p.nome, p.cognome FROM timbrature t JOIN personaggi p ON p.id = t.personaggio_id
      WHERE t.sede_id = ? AND date(t.timestamp) = ? ORDER BY t.ordine ASC
    `)
    .all(sedeId, oggiIso);

  const anomalieAperte = db
    .prepare(`SELECT an.*, p.nome, p.cognome FROM anomalie an JOIN personaggi p ON p.id = an.personaggio_id WHERE an.sede_id = ? AND an.stato = 'aperta' ORDER BY an.creata_il DESC`)
    .all(sedeId);

  res.json({
    sede,
    generatoIl: oraSimulata().toISOString(),
    persone,
    timbratureOggi,
    anomalieAperte
  });
});

router.get('/:sedeId/bim', (req, res) => {
  const sedeId = Number(req.params.sedeId);
  const oggiIso = dataLocale(oraSimulata());
  const lavorazioni = db
    .prepare(`SELECT * FROM lavorazioni_bim WHERE sede_id = ? AND data >= ? ORDER BY data ASC`)
    .all(sedeId, oggiIso);

  const personale = personaleDellaSede(sedeId, oggiIso);

  const risultato = lavorazioni.map(lav => {
    const richieste = JSON.parse(lav.richiede_json);
    const dettaglio = richieste.map(r => {
      const disponibili = personale.filter(p =>
        db.prepare(`
          SELECT 1 FROM personaggio_abilitazioni pa JOIN abilitazioni_catalogo ac ON ac.id = pa.abilitazione_id
          WHERE pa.personaggio_id = ? AND ac.nome = ? AND pa.scadenza >= ?
        `).get(p.id, r.abilitazione, oggiIso)
      );
      return {
        abilitazione: r.abilitazione,
        richiesti: r.quantita,
        disponibili: disponibili.length,
        nominativi: disponibili.map(p => `${p.nome} ${p.cognome}`),
        soddisfatto: disponibili.length >= r.quantita
      };
    });
    return {
      id: lav.id,
      data: lav.data,
      descrizione: lav.descrizione,
      dettaglio,
      esito: dettaglio.every(d => d.soddisfatto) ? 'verde' : 'rosso'
    };
  });

  res.json(risultato);
});
