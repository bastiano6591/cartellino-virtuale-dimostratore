// Vista "LUL (simulazione)" (BRIEF §4.3): i totali mensili derivano senza
// passaggi manuali dalle timbrature convalidate. Nessuna "aggiustatura"
// possibile tra timbratura e stipendio.
import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { api } from '../../api.js';

function fmtMin(min) {
  return `${Math.floor(min / 60)}h${String(min % 60).padStart(2, '0')}`;
}

export default function Lul() {
  const { aziendaId } = useOutletContext();
  const [dati, setDati] = useState(null);

  useEffect(() => { api.get(`/azienda/${aziendaId}/lul`).then(setDati).catch(() => {}); }, [aziendaId]);

  if (!dati) return <p>Caricamento…</p>;

  return (
    <div className="scheda tabella-scroll">
      <h3 style={{ marginTop: 0 }}>Libro Unico del Lavoro — simulazione</h3>
      <p style={{ color: 'var(--colore-testo-secondario)' }}>
        Periodo: {dati.periodo.da} → {dati.periodo.a}. Totali generati automaticamente dalle timbrature convalidate,
        senza alcun inserimento manuale.
      </p>
      <table>
        <thead><tr><th>Dipendente</th><th>Ore ordinarie</th><th>Straordinario autorizzato</th><th>Straordinario da regolarizzare</th></tr></thead>
        <tbody>
          {dati.dipendenti.map(d => (
            <tr key={d.id}>
              <td>{d.nome} {d.cognome}<br /><small>{d.mansione}</small></td>
              <td>{fmtMin(d.totali.minutiOrdinari)}</td>
              <td>{fmtMin(d.totali.minutiStraordinarioAutorizzato)}</td>
              <td>{d.totali.minutiStraordinarioNonRichiesto > 0
                ? <span className="badge rosso">{fmtMin(d.totali.minutiStraordinarioNonRichiesto)}</span>
                : fmtMin(0)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
