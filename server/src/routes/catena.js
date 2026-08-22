// Vista "Verifica integrità" (BRIEF §3): ricalcola l'hash di ogni
// timbratura e lo confronta con quello memorizzato. Dal primo record non
// coerente in poi, l'intera catena successiva è considerata non attendibile,
// anche se i singoli hash locali dovessero tornare.
import { Router } from 'express';
import { db } from '../db.js';
import { calcolaHashTimbratura, HASH_GENESI } from '../lib/hashChain.js';

export const router = Router();

router.get('/', (req, res) => {
  const righe = db
    .prepare(`
      SELECT t.*, p.nome, p.cognome, s.nome AS sede_nome
      FROM timbrature t
      JOIN personaggi p ON p.id = t.personaggio_id
      LEFT JOIN sedi s ON s.id = t.sede_id
      ORDER BY t.ordine ASC
    `)
    .all();

  let attendibile = true;
  let primaAnomalia = null;
  const catena = righe.map((riga, indice) => {
    const hashCalcolato = calcolaHashTimbratura(riga);
    const hashCoerente = hashCalcolato === riga.hash;
    const collegamentoCoerente =
      indice === 0 ? riga.hash_precedente === HASH_GENESI : riga.hash_precedente === righe[indice - 1].hash;
    const valida = hashCoerente && collegamentoCoerente;
    if (!valida && attendibile) {
      attendibile = false;
      primaAnomalia = riga.ordine;
    }
    return {
      id: riga.id,
      ordine: riga.ordine,
      personaggio: `${riga.nome} ${riga.cognome}`,
      tipo: riga.tipo,
      timestamp: riga.timestamp,
      sede: riga.sede_nome,
      hash: riga.hash,
      hashPrecedente: riga.hash_precedente,
      hashCalcolato,
      valida,
      attendibile
    };
  });

  res.json({ catena, integra: primaAnomalia === null, primaAnomaliaOrdine: primaAnomalia });
});
