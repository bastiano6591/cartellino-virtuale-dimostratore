// Punto unico di scrittura sulla catena delle timbrature: usato sia dal
// seed (per costruire la storia iniziale) sia dalle timbrature "live"
// durante la demo, così la catena resta sempre coerente.
import { db } from '../db.js';
import { calcolaHashTimbratura, HASH_GENESI } from './hashChain.js';

export function registraTimbratura({ personaggio_id, tipo, timestamp, lat = null, lon = null, sede_id = null, contesto }) {
  const ultima = db.prepare('SELECT hash, ordine FROM timbrature ORDER BY ordine DESC LIMIT 1').get();
  const hash_precedente = ultima ? ultima.hash : HASH_GENESI;
  const ordine = ultima ? ultima.ordine + 1 : 1;

  const record = { personaggio_id, tipo, timestamp, lat, lon, sede_id, hash_precedente };
  const hash = calcolaHashTimbratura(record);

  const info = db
    .prepare(
      `INSERT INTO timbrature (personaggio_id, tipo, timestamp, lat, lon, sede_id, contesto, hash_precedente, hash, ordine)
       VALUES (@personaggio_id, @tipo, @timestamp, @lat, @lon, @sede_id, @contesto, @hash_precedente, @hash, @ordine)`
    )
    .run({ ...record, contesto, hash, ordine });

  return { id: info.lastInsertRowid, ...record, contesto, hash, ordine };
}
