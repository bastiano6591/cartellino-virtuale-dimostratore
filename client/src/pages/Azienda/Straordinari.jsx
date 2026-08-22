// Straordinari (BRIEF §4.3): distinzione netta tra autorizzato e non
// richiesto; per lo smart working, sforamenti serali ricorrenti evidenziati
// con richiamo al diritto alla disconnessione.
import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { api } from '../../api.js';

function fmtMin(min) {
  const segno = min < 0 ? '-' : '';
  const m = Math.abs(min);
  return `${segno}${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`;
}

export default function Straordinari() {
  const { aziendaId } = useOutletContext();
  const [dati, setDati] = useState(null);

  useEffect(() => { api.get(`/azienda/${aziendaId}/straordinari`).then(setDati).catch(() => {}); }, [aziendaId]);

  if (!dati) return <p>Caricamento…</p>;

  return (
    <div>
      {dati.dipendenti.map(d => (
        <div key={d.id} className="scheda">
          <h3 style={{ marginTop: 0 }}>
            {d.nome} {d.cognome} <small style={{ color: 'var(--colore-testo-secondario)' }}>— {d.mansione}</small>
          </h3>
          {d.allertaDisconnessione && (
            <p className="badge rosso">
              Sforamenti serali per 3 o più giorni consecutivi — richiamo al diritto alla disconnessione
            </p>
          )}
          {d.righe.length === 0 && <p>Nessuna registrazione nel periodo.</p>}
          <table>
            <thead><tr><th>Data</th><th>Scostamento</th><th>Autorizzato</th><th>Non richiesto</th><th>Riferimento</th></tr></thead>
            <tbody>
              {d.righe.map(r => (
                <tr key={r.data}>
                  <td>{r.data}</td>
                  <td>{r.scostamento > 0 ? `+${fmtMin(r.scostamento)}` : fmtMin(r.scostamento)}</td>
                  <td>{r.straordinarioAutorizzato > 0 ? <span className="badge verde">{fmtMin(r.straordinarioAutorizzato)}</span> : '—'}</td>
                  <td>{r.straordinarioNonRichiesto > 0 ? <span className="badge rosso">{fmtMin(r.straordinarioNonRichiesto)}</span> : '—'}</td>
                  <td>{r.riferimentoAutorizzazione || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}
