// Il tempo del dimostratore è "apposto dal server": ogni timbratura usa
// questo orologio simulato, non l'orologio del dispositivo che chiama.
// La regia può farlo avanzare per mostrare una giornata intera in pochi minuti.
import { leggiStato, scriviStato } from '../db.js';

const CHIAVE = 'tempo_simulato';

export function oraSimulata() {
  const valore = leggiStato(CHIAVE);
  return valore ? new Date(valore) : new Date();
}

// Data di calendario (YYYY-MM-DD) nel fuso orario LOCALE della macchina che
// esegue la demo. Va sempre usata al posto di toISOString().slice(0, 10),
// che restituisce la data in UTC e sfasa di un giorno in Italia (UTC+1/+2)
// nelle ore vicine alla mezzanotte.
export function dataLocale(date = new Date()) {
  const anno = date.getFullYear();
  const mese = String(date.getMonth() + 1).padStart(2, '0');
  const giorno = String(date.getDate()).padStart(2, '0');
  return `${anno}-${mese}-${giorno}`;
}

export function impostaOraSimulata(data) {
  scriviStato(CHIAVE, data.toISOString());
  return oraSimulata();
}

export function avanzaMinuti(minuti) {
  const attuale = oraSimulata();
  attuale.setMinutes(attuale.getMinutes() + minuti);
  return impostaOraSimulata(attuale);
}

// Piccolo avanzamento automatico ad ogni timbratura, per rendere visibile
// che è il server a scandire il tempo, anche senza intervento della regia.
export function tickAutomatico() {
  return avanzaMinuti(1 + Math.floor(Math.random() * 2));
}
