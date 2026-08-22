// Vista Azienda (BRIEF §4.3): cruscotto presenze, straordinari autorizzati
// vs non richiesti, e flusso simulato verso il Libro Unico del Lavoro.
import { Router } from 'express';
import QRCode from 'qrcode';
import { db } from '../db.js';
import { oraSimulata, dataLocale } from '../lib/tempoSimulato.js';

export const router = Router();

function minutiTra(isoA, isoB) {
  return Math.round((new Date(isoB) - new Date(isoA)) / 60000);
}

// Calcola i minuti effettivamente lavorati in una data da una lista di
// timbrature già ordinate cronologicamente: inizio_turno/rientro aprono un
// segmento, pausa/fine_turno lo chiudono (idem inizio_prestazione/fine_prestazione).
function minutiLavoratiDaEventi(eventi) {
  let totale = 0;
  let inizioSegmento = null;
  for (const e of eventi) {
    if (['inizio_turno', 'rientro', 'inizio_prestazione'].includes(e.tipo)) {
      inizioSegmento = e.timestamp;
    } else if (['fine_turno', 'pausa', 'fine_prestazione'].includes(e.tipo) && inizioSegmento) {
      totale += minutiTra(inizioSegmento, e.timestamp);
      inizioSegmento = null;
    }
  }
  // Turno ancora aperto (es. oggi, in corso): conta il lavorato fin qui,
  // invece di ignorarlo — altrimenti una giornata in corso sembrerebbe
  // un intero scostamento negativo.
  if (inizioSegmento) {
    totale += minutiTra(inizioSegmento, oraSimulata().toISOString());
  }
  return totale;
}

function minutiPianificati(personaggioId, data) {
  const turni = db.prepare('SELECT inizio_previsto, fine_previsto FROM turni_pianificati WHERE personaggio_id = ? AND data = ?').all(personaggioId, data);
  return turni.reduce((tot, t) => {
    const [hi, mi] = t.inizio_previsto.split(':').map(Number);
    const [hf, mf] = t.fine_previsto.split(':').map(Number);
    return tot + (hf * 60 + mf) - (hi * 60 + mi);
  }, 0);
}

function ultimiGiorni(n) {
  const oggi = oraSimulata();
  const giorni = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(oggi);
    d.setDate(d.getDate() - i);
    giorni.push(dataLocale(d));
  }
  return giorni;
}

function dipendentiAzienda(aziendaId) {
  return db
    .prepare(`SELECT * FROM personaggi WHERE azienda_id = ? AND ruolo_sistema = 'lavoratore' ORDER BY cognome`)
    .all(aziendaId);
}

// Riepilogo giornaliero ore/straordinari per un dipendente in una data.
function riepilogoGiorno(personaggio, data) {
  const eventi = db
    .prepare('SELECT tipo, timestamp FROM timbrature WHERE personaggio_id = ? AND date(timestamp) = ? ORDER BY ordine ASC')
    .all(personaggio.id, data);
  const lavorati = minutiLavoratiDaEventi(eventi);
  const pianificati = minutiPianificati(personaggio.id, data);
  const scostamento = lavorati - pianificati;

  const autorizzazione = db
    .prepare('SELECT minuti_autorizzati, riferimento FROM autorizzazioni_straordinario WHERE personaggio_id = ? AND data = ?')
    .get(personaggio.id, data);

  const straordinario = Math.max(scostamento, 0);
  const straordinarioAutorizzato = Math.min(straordinario, autorizzazione?.minuti_autorizzati ?? 0);
  const straordinarioNonRichiesto = straordinario - straordinarioAutorizzato;

  return {
    data,
    minutiLavorati: lavorati,
    minutiPianificati: pianificati,
    scostamento,
    straordinarioAutorizzato,
    straordinarioNonRichiesto,
    riferimentoAutorizzazione: autorizzazione?.riferimento ?? null,
    haRegistrazioni: eventi.length > 0
  };
}

router.get('/aziende', (req, res) => {
  res.json(db.prepare('SELECT id, ragione_sociale, ruolo FROM aziende ORDER BY ragione_sociale').all());
});

router.get('/:aziendaId/cruscotto', (req, res) => {
  const aziendaId = Number(req.params.aziendaId);
  const giorni = ultimiGiorni(Number(req.query.giorni) || 3);
  const dipendenti = dipendentiAzienda(aziendaId).map(d => ({
    id: d.id,
    nome: d.nome,
    cognome: d.cognome,
    mansione: d.mansione,
    smartWorking: !!d.smart_working,
    giorni: giorni.map(data => riepilogoGiorno(d, data))
  }));
  res.json({ giorni, dipendenti });
});

router.get('/:aziendaId/straordinari', (req, res) => {
  const aziendaId = Number(req.params.aziendaId);
  const giorni = ultimiGiorni(Number(req.query.giorni) || 4);
  const dipendenti = dipendentiAzienda(aziendaId).map(d => {
    const righe = giorni.map(data => riepilogoGiorno(d, data)).filter(r => r.haRegistrazioni);
    const giorniConSforamentoConsecutivi = righe.reduce((max, r, i, arr) => {
      if (r.scostamento <= 0) return max;
      let consecutivi = 1;
      let j = i - 1;
      while (j >= 0 && arr[j].scostamento > 0) { consecutivi++; j--; }
      return Math.max(max, consecutivi);
    }, 0);
    return {
      id: d.id, nome: d.nome, cognome: d.cognome, mansione: d.mansione, smartWorking: !!d.smart_working,
      righe,
      allertaDisconnessione: !!d.smart_working && giorniConSforamentoConsecutivi >= 3
    };
  });
  res.json({ dipendenti });
});

router.get('/:aziendaId/lul', (req, res) => {
  const aziendaId = Number(req.params.aziendaId);
  const giorni = ultimiGiorni(Number(req.query.giorni) || 30);
  const dipendenti = dipendentiAzienda(aziendaId).map(d => {
    const righe = giorni.map(data => riepilogoGiorno(d, data));
    const totali = righe.reduce((tot, r) => ({
      minutiOrdinari: tot.minutiOrdinari + Math.min(r.minutiLavorati, r.minutiPianificati),
      minutiStraordinarioAutorizzato: tot.minutiStraordinarioAutorizzato + r.straordinarioAutorizzato,
      minutiStraordinarioNonRichiesto: tot.minutiStraordinarioNonRichiesto + r.straordinarioNonRichiesto
    }), { minutiOrdinari: 0, minutiStraordinarioAutorizzato: 0, minutiStraordinarioNonRichiesto: 0 });
    return { id: d.id, nome: d.nome, cognome: d.cognome, mansione: d.mansione, totali };
  });
  res.json({ periodo: { da: giorni[0], a: giorni.at(-1) }, dipendenti });
});

router.get('/:aziendaId/sedi', (req, res) => {
  res.json(db.prepare('SELECT * FROM sedi WHERE azienda_id = ?').all(req.params.aziendaId));
});

router.get('/sede/:sedeId/qr', async (req, res) => {
  const sede = db.prepare('SELECT * FROM sedi WHERE id = ?').get(req.params.sedeId);
  if (!sede || !sede.codice_ispezione) return res.status(404).json({ errore: 'Sede non ispezionabile' });
  const immagine = await QRCode.toDataURL(sede.codice_ispezione, { margin: 1, width: 240 });
  res.json({ codice: sede.codice_ispezione, immagine, sede: sede.nome });
});
