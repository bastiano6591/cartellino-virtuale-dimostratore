// Catena crittografica delle timbrature: ogni evento contiene lo hash
// SHA-256 dell'evento precedente, in modo che una manomissione successiva
// alla registrazione sia rilevabile in fase di verifica.
import { createHash } from 'node:crypto';

export const HASH_GENESI = '0'.repeat(64);

// Calcola l'hash di un record a partire dai suoi campi "immutabili" e
// dall'hash del record precedente. Va usato sia in fase di scrittura
// (seed, nuova timbratura) sia in fase di verifica (ricalcolo).
export function calcolaHashTimbratura(record) {
  const base = [
    record.hash_precedente,
    record.tipo,
    record.timestamp,
    record.personaggio_id,
    record.lat ?? '',
    record.lon ?? '',
    record.sede_id ?? ''
  ].join('|');
  return createHash('sha256').update(base).digest('hex');
}
