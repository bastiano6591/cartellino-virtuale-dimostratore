// Cruscotto presenze (BRIEF §4.3): confronto tra orario contrattuale e
// timbrature effettive, scostamenti evidenziati con colori sobri.
import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { api } from '../../api.js';

function fmtMin(min) {
  const segno = min < 0 ? '-' : '';
  const m = Math.abs(min);
  return `${segno}${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`;
}

export default function Cruscotto() {
  const { aziendaId } = useOutletContext();
  const [dati, setDati] = useState(null);

  useEffect(() => { api.get(`/azienda/${aziendaId}/cruscotto`).then(setDati).catch(() => {}); }, [aziendaId]);

  if (!dati) return <p>Caricamento…</p>;

  return (
    <div className="scheda tabella-scroll">
      <h3 style={{ marginTop: 0 }}>Cruscotto presenze — ultimi giorni</h3>
      <table>
        <thead>
          <tr>
            <th>Dipendente</th>
            {dati.giorni.map(g => <th key={g}>{g}</th>)}
          </tr>
        </thead>
        <tbody>
          {dati.dipendenti.map(d => (
            <tr key={d.id}>
              <td>{d.nome} {d.cognome}<br /><small>{d.mansione}</small></td>
              {d.giorni.map(g => (
                <td key={g.data}>
                  {g.haRegistrazioni ? (
                    <>
                      {fmtMin(g.minutiLavorati)} / previsti {fmtMin(g.minutiPianificati)}
                      {g.scostamento !== 0 && (
                        <div>
                          <span className={`badge ${g.scostamento > 0 ? 'ambra' : 'rosso'}`}>
                            {g.scostamento > 0 ? '+' : ''}{fmtMin(g.scostamento)}
                          </span>
                        </div>
                      )}
                    </>
                  ) : '—'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
