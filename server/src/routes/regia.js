// Pannello di regia per chi presenta la demo (BRIEF §4.5): non è un ruolo
// del sistema, è lo strumento del presentatore per avanzare il tempo,
// innescare eventi chiave e resettare gli scenari.
import { Router } from 'express';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, leggiStato, scriviStato } from '../db.js';
import { oraSimulata, impostaOraSimulata, avanzaMinuti, dataLocale } from '../lib/tempoSimulato.js';
import { registraTimbratura } from '../lib/registraTimbratura.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const router = Router();

router.get('/stato', (req, res) => {
  res.json({
    tempoSimulato: oraSimulata().toISOString(),
    modalitaPresentazione: leggiStato('modalita_presentazione', '0') === '1'
  });
});

router.post('/tempo/avanza', (req, res) => {
  const { preset, minuti } = req.body;
  const adesso = oraSimulata();
  let risultato;
  if (preset === 'meta_giornata') {
    adesso.setHours(13, 0, 0, 0);
    risultato = impostaOraSimulata(adesso);
  } else if (preset === 'fine_turno') {
    adesso.setHours(17, 30, 0, 0);
    risultato = impostaOraSimulata(adesso);
  } else if (preset === 'giorno_dopo') {
    adesso.setDate(adesso.getDate() + 1);
    adesso.setHours(6, 45, 0, 0);
    risultato = impostaOraSimulata(adesso);
  } else if (typeof minuti === 'number') {
    risultato = avanzaMinuti(minuti);
  } else {
    return res.status(400).json({ errore: 'Specificare "preset" oppure "minuti"' });
  }
  res.json({ tempoSimulato: risultato.toISOString() });
});

router.post('/presentazione', (req, res) => {
  const attuale = leggiStato('modalita_presentazione', '0') === '1';
  const nuovo = req.body.attiva ?? !attuale;
  scriviStato('modalita_presentazione', nuovo ? '1' : '0');
  res.json({ modalitaPresentazione: !!nuovo });
});

router.post('/reset-scenari', (req, res) => {
  try {
    execFileSync(process.execPath, [path.join(__dirname, '..', 'seed.js')], { stdio: 'pipe' });
    res.json({ esito: 'ok' });
  } catch (err) {
    res.status(500).json({ errore: 'Reset non riuscito', dettaglio: String(err.message || err) });
  }
});

// Innesco/ripristino degli eventi chiave della presentazione (BRIEF §4.5 e §6).
router.post('/innesca', (req, res) => {
  const { evento } = req.body;
  const oggi = dataLocale(oraSimulata());

  if (evento === 'anomalia_cantiere') {
    // Garantisce che Aleksandar risulti "atteso" ma non timbrato oggi,
    // pronto per l'anomalia dal vivo nell'appello del preposto.
    const cantiere = db.prepare("SELECT id FROM sedi WHERE tipo = 'cantiere' LIMIT 1").get();
    const aleksandar = db.prepare("SELECT id FROM personaggi WHERE cognome = 'Petrovic'").get();
    db.prepare(`DELETE FROM timbrature WHERE personaggio_id = ? AND tipo = 'inizio_turno' AND date(timestamp) = ?`)
      .run(aleksandar.id, oggi);
    return res.json({ esito: 'ok', messaggio: 'Aleksandar Petrovic risulta atteso ma non timbrato oggi.' });
  }

  if (evento === 'sforamento_smart') {
    const francesca = db.prepare("SELECT id FROM personaggi WHERE cognome = 'Bruno'").get();
    const haFineOggi = db
      .prepare(`SELECT id FROM timbrature WHERE personaggio_id = ? AND tipo = 'fine_prestazione' AND date(timestamp) = ?`)
      .get(francesca.id, oggi);
    if (!haFineOggi) {
      const oraTarda = oraSimulata();
      oraTarda.setHours(21, 18, 0, 0);
      registraTimbratura({
        personaggio_id: francesca.id, tipo: 'fine_prestazione',
        timestamp: oraTarda.toISOString(), contesto: 'smart'
      });
    }
    return res.json({ esito: 'ok', messaggio: 'Sforamento serale odierno registrato per Francesca Bruno.' });
  }

  if (evento === 'manomissione') {
    const record = db.prepare('SELECT * FROM timbrature ORDER BY ordine ASC LIMIT 1 OFFSET 2').get()
      || db.prepare('SELECT * FROM timbrature ORDER BY ordine ASC LIMIT 1').get();
    if (!record) return res.status(400).json({ errore: 'Nessuna timbratura da manomettere' });
    // Altera un campo del record DOPO la scrittura, senza ricalcolare l'hash:
    // è esattamente ciò che la verifica di integrità deve rilevare.
    const nuovoOrario = new Date(record.timestamp);
    nuovoOrario.setMinutes(nuovoOrario.getMinutes() + 47);
    db.prepare('UPDATE timbrature SET timestamp = ? WHERE id = ?').run(nuovoOrario.toISOString(), record.id);
    return res.json({ esito: 'ok', recordManomesso: record.id });
  }

  res.status(400).json({ errore: 'Evento non riconosciuto' });
});
