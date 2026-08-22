// Elenco dei personaggi selezionabili nella schermata di ingresso: non c'è
// autenticazione reale (BRIEF §3), si sceglie un ruolo e un personaggio.
import { Router } from 'express';
import { db } from '../db.js';

export const router = Router();

router.get('/', (req, res) => {
  const personaggi = db
    .prepare(`
      SELECT p.id, p.nome, p.cognome, p.ruolo_sistema, p.mansione, p.scenario, p.smart_working, p.apicale,
             a.ragione_sociale AS azienda
      FROM personaggi p
      LEFT JOIN aziende a ON a.id = p.azienda_id
      ORDER BY p.ruolo_sistema, p.scenario, p.cognome
    `)
    .all();
  res.json(personaggi);
});

router.get('/:id', (req, res) => {
  const personaggio = db
    .prepare(`
      SELECT p.*, a.ragione_sociale AS azienda, s.nome AS sede_abituale_nome
      FROM personaggi p
      LEFT JOIN aziende a ON a.id = p.azienda_id
      LEFT JOIN sedi s ON s.id = p.sede_abituale_id
      WHERE p.id = ?
    `)
    .get(req.params.id);
  if (!personaggio) return res.status(404).json({ errore: 'Personaggio non trovato' });
  res.json(personaggio);
});
