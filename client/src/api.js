// Piccolo wrapper fetch verso il backend dimostrativo. Nessuna autenticazione
// reale: le richieste passano solo gli id necessari (BRIEF §3).
const BASE = '/api';

async function richiesta(percorso, opzioni = {}) {
  const risposta = await fetch(`${BASE}${percorso}`, {
    headers: { 'Content-Type': 'application/json' },
    ...opzioni
  });
  if (!risposta.ok) {
    const corpo = await risposta.json().catch(() => ({}));
    throw new Error(corpo.errore || `Errore ${risposta.status}`);
  }
  const tipo = risposta.headers.get('content-type') || '';
  return tipo.includes('application/json') ? risposta.json() : risposta;
}

export const api = {
  get: percorso => richiesta(percorso),
  post: (percorso, corpo) => richiesta(percorso, { method: 'POST', body: JSON.stringify(corpo ?? {}) })
};
