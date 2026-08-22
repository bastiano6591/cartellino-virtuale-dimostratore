// Validazione del codice fiscale italiano: algoritmo reale del carattere
// di controllo (l'ultima lettera del codice). Serve a dimostrare che la
// validazione può avvenire interamente in locale, senza servizi esterni.
// Non genera codici fiscali reali: nel dimostratore i CF dei personaggi
// sono fittizi ma costruiti in modo che il carattere di controllo torni.

const VALORI_DISPARI = {
  '0': 1, '1': 0, '2': 5, '3': 7, '4': 9, '5': 13, '6': 15, '7': 17, '8': 19, '9': 21,
  A: 1, B: 0, C: 5, D: 7, E: 9, F: 13, G: 15, H: 17, I: 19, J: 21,
  K: 2, L: 4, M: 18, N: 20, O: 11, P: 3, Q: 6, R: 8, S: 12, T: 14,
  U: 16, V: 10, W: 22, X: 25, Y: 24, Z: 23
};

const VALORI_PARI = {
  '0': 0, '1': 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9,
  A: 0, B: 1, C: 2, D: 3, E: 4, F: 5, G: 6, H: 7, I: 8, J: 9,
  K: 10, L: 11, M: 12, N: 13, O: 14, P: 15, Q: 16, R: 17, S: 18, T: 19,
  U: 20, V: 21, W: 22, X: 23, Y: 24, Z: 25
};

const RESTO_A_LETTERA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

// Calcola il carattere di controllo a partire dai primi 15 caratteri.
export function calcolaCarattereControllo(quindiciCaratteri) {
  const cf = quindiciCaratteri.toUpperCase();
  if (cf.length !== 15) throw new Error('Servono esattamente 15 caratteri');
  let somma = 0;
  for (let i = 0; i < 15; i++) {
    const carattere = cf[i];
    // posizione 1-indexed: dispari usa la tabella "dispari", pari la tabella "pari"
    const posizione = i + 1;
    somma += posizione % 2 !== 0 ? VALORI_DISPARI[carattere] : VALORI_PARI[carattere];
  }
  return RESTO_A_LETTERA[somma % 26];
}

const MESI = ['A', 'B', 'C', 'D', 'E', 'H', 'L', 'M', 'P', 'R', 'S', 'T'];

function estraiConsonanti(s) {
  return s.toUpperCase().replace(/[^A-Z]/g, '').replace(/[AEIOU]/g, '');
}
function estraiVocali(s) {
  return (s.toUpperCase().replace(/[^A-Z]/g, '').match(/[AEIOU]/g) || []).join('');
}

function codiceCognome(cognome) {
  const cons = estraiConsonanti(cognome);
  const voc = estraiVocali(cognome);
  return (cons + voc + 'XXX').slice(0, 3);
}

function codiceNome(nome) {
  const cons = estraiConsonanti(nome);
  const voc = estraiVocali(nome);
  const consUsate = cons.length >= 4 ? cons[0] + cons[2] + cons[3] : cons;
  return (consUsate + voc + 'XXX').slice(0, 3);
}

// Genera un codice fiscale "verosimile" a partire dai dati anagrafici,
// coerente con l'algoritmo reale (usato solo per i personaggi fittizi del seed).
export function generaCodiceFiscale({ cognome, nome, dataNascita, sesso, codiceCatastaleComune }) {
  const data = new Date(dataNascita);
  const anno = String(data.getFullYear()).slice(-2);
  const mese = MESI[data.getMonth()];
  let giorno = data.getDate();
  if (sesso === 'F') giorno += 40;
  const giornoStr = String(giorno).padStart(2, '0');
  const primiQuindici = `${codiceCognome(cognome)}${codiceNome(nome)}${anno}${mese}${giornoStr}${codiceCatastaleComune}`.toUpperCase();
  return primiQuindici + calcolaCarattereControllo(primiQuindici);
}

// Valida un codice fiscale a 16 caratteri verificando il carattere di controllo.
export function validaCodiceFiscale(codiceFiscale) {
  if (typeof codiceFiscale !== 'string') return { valido: false, motivo: 'formato non valido' };
  const cf = codiceFiscale.trim().toUpperCase();
  if (!/^[A-Z0-9]{16}$/.test(cf)) return { valido: false, motivo: 'lunghezza o caratteri non validi' };
  const atteso = calcolaCarattereControllo(cf.slice(0, 15));
  const effettivo = cf[15];
  return {
    valido: atteso === effettivo,
    carattereControlloAtteso: atteso,
    carattereControlloTrovato: effettivo
  };
}
