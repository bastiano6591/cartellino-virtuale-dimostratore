// Connessione SQLite e definizione dello schema. Il database è un unico
// file locale: coerente con la natura di dimostratore (nessuna infrastruttura
// di produzione, nessuna scalabilità richiesta — vedi BRIEF §1).
// Si usa il modulo "node:sqlite" incluso in Node.js: nessuna compilazione
// nativa richiesta, adatto a un dimostratore che deve installarsi ovunque
// con un solo comando.
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { mkdirSync } from 'node:fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CARTELLA_DATI = path.join(__dirname, '..', 'data');
const DB_PATH = path.join(CARTELLA_DATI, 'cartellino.db');

// Su un hosting remoto la cartella "data" non esiste finché non la si crea:
// è ignorata da git (contiene solo il database rigenerabile) e quindi non
// arriva col resto del codice al primo deploy.
mkdirSync(CARTELLA_DATI, { recursive: true });

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS aziende (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ragione_sociale TEXT NOT NULL,
  piva TEXT,
  ruolo TEXT NOT NULL DEFAULT 'azienda' -- 'principale' | 'subappaltatore' | 'autonomo' | 'professionista' | 'azienda'
);

CREATE TABLE IF NOT EXISTS sedi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  indirizzo TEXT,
  lat REAL NOT NULL,
  lon REAL NOT NULL,
  tipo TEXT NOT NULL, -- 'cantiere' | 'ristorante' | 'ufficio' | 'altro'
  codice_ispezione TEXT UNIQUE,
  azienda_id INTEGER REFERENCES aziende(id)
);

CREATE TABLE IF NOT EXISTS abilitazioni_catalogo (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS personaggi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  cognome TEXT NOT NULL,
  codice_fiscale TEXT NOT NULL,
  ruolo_sistema TEXT NOT NULL, -- 'lavoratore' | 'preposto' | 'azienda' | 'ispettore'
  mansione TEXT,
  azienda_id INTEGER REFERENCES aziende(id),
  sede_abituale_id INTEGER REFERENCES sedi(id),
  smart_working INTEGER NOT NULL DEFAULT 0,
  apicale INTEGER NOT NULL DEFAULT 0,
  cie_hash TEXT,
  scenario TEXT NOT NULL, -- 'cantiere' | 'ristorante' | 'smart' | 'trasferta' | 'ispezione'
  orario_contrattuale_inizio TEXT, -- 'HH:MM'
  orario_contrattuale_fine TEXT
);

CREATE TABLE IF NOT EXISTS personaggio_abilitazioni (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  personaggio_id INTEGER NOT NULL REFERENCES personaggi(id),
  abilitazione_id INTEGER NOT NULL REFERENCES abilitazioni_catalogo(id),
  scadenza TEXT NOT NULL -- data ISO; se passata rispetto a "oggi simulato", non valida
);

CREATE TABLE IF NOT EXISTS turni_pianificati (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  personaggio_id INTEGER NOT NULL REFERENCES personaggi(id),
  sede_id INTEGER NOT NULL REFERENCES sedi(id),
  data TEXT NOT NULL, -- data ISO 'YYYY-MM-DD'
  inizio_previsto TEXT NOT NULL, -- 'HH:MM'
  fine_previsto TEXT NOT NULL,
  turno TEXT NOT NULL -- 'unico' | 'pranzo' | 'cena'
);

CREATE TABLE IF NOT EXISTS timbrature (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  personaggio_id INTEGER NOT NULL REFERENCES personaggi(id),
  tipo TEXT NOT NULL, -- partenza | inizio_turno | pausa | rientro | fine_turno | arrivo | inizio_prestazione | fine_prestazione
  timestamp TEXT NOT NULL, -- ISO, tempo APPOSTO DAL SERVER (tempo simulato)
  lat REAL,
  lon REAL,
  sede_id INTEGER REFERENCES sedi(id),
  contesto TEXT NOT NULL, -- 'tragitto' | 'sede' | 'smart'
  hash_precedente TEXT NOT NULL,
  hash TEXT NOT NULL,
  ordine INTEGER NOT NULL -- posizione progressiva nella catena globale
);

CREATE TABLE IF NOT EXISTS convalide_preposto (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  preposto_id INTEGER NOT NULL REFERENCES personaggi(id),
  personaggio_id INTEGER NOT NULL REFERENCES personaggi(id),
  sede_id INTEGER NOT NULL REFERENCES sedi(id),
  data TEXT NOT NULL,
  turno TEXT NOT NULL,
  esito TEXT NOT NULL, -- 'presente' | 'assente'
  timestamp TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS anomalie (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo TEXT NOT NULL, -- 'presente_senza_timbratura' | 'timbrato_ma_assente' | 'non_abilitato'
  personaggio_id INTEGER NOT NULL REFERENCES personaggi(id),
  sede_id INTEGER REFERENCES sedi(id),
  data TEXT NOT NULL,
  descrizione TEXT NOT NULL,
  stato TEXT NOT NULL DEFAULT 'aperta', -- 'aperta' | 'gestita'
  nota_gestione TEXT,
  creata_il TEXT NOT NULL,
  gestita_il TEXT
);

CREATE TABLE IF NOT EXISTS lavorazioni_bim (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sede_id INTEGER NOT NULL REFERENCES sedi(id),
  data TEXT NOT NULL,
  descrizione TEXT NOT NULL,
  richiede_json TEXT NOT NULL -- [{ "abilitazione": "...", "quantita": n }]
);

CREATE TABLE IF NOT EXISTS autorizzazioni_straordinario (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  personaggio_id INTEGER NOT NULL REFERENCES personaggi(id),
  data TEXT NOT NULL,
  minuti_autorizzati INTEGER NOT NULL,
  riferimento TEXT NOT NULL -- es. 'Disposizione preposto n. 12/2026'
);

CREATE TABLE IF NOT EXISTS stato_demo (
  chiave TEXT PRIMARY KEY,
  valore TEXT NOT NULL
);
`);

export function leggiStato(chiave, predefinito = null) {
  const riga = db.prepare('SELECT valore FROM stato_demo WHERE chiave = ?').get(chiave);
  return riga ? riga.valore : predefinito;
}

export function scriviStato(chiave, valore) {
  db.prepare(
    'INSERT INTO stato_demo (chiave, valore) VALUES (?, ?) ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore'
  ).run(chiave, String(valore));
}
