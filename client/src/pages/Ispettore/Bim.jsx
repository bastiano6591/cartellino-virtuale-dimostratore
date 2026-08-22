// Vista BIM — il pezzo "visionario" (BRIEF §4.4): cronoprogramma
// semplificato, incrocio automatico lavorazione prevista ↔ presenti e
// abilitati, esito verde/rosso, verificabile da remoto.
import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { api } from '../../api.js';

export default function Bim() {
  const { sedeId } = useOutletContext();
  const [lavorazioni, setLavorazioni] = useState([]);

  useEffect(() => { api.get(`/ispettore/${sedeId}/bim`).then(setLavorazioni).catch(() => {}); }, [sedeId]);

  return (
    <div>
      <div className="scheda">
        <h3 style={{ marginTop: 0 }}>Cronoprogramma lavorazioni (mock 4D BIM)</h3>
        <p style={{ color: 'var(--colore-testo-secondario)' }}>
          Per ogni lavorazione pianificata, il sistema incrocia automaticamente il fabbisogno con le persone
          disponibili e le rispettive abilitazioni in corso di validità — dalla scrivania, senza sopralluogo.
        </p>
      </div>
      {lavorazioni.length === 0 && <div className="scheda">Nessuna lavorazione pianificata per questa sede.</div>}
      {lavorazioni.map(l => (
        <div key={l.id} className="scheda" style={{ borderLeft: `5px solid ${l.esito === 'verde' ? 'var(--colore-verde)' : 'var(--colore-rosso)'}` }}>
          <h3 style={{ marginTop: 0 }}>
            {l.data} — {l.descrizione}{' '}
            <span className={`badge ${l.esito === 'verde' ? 'verde' : 'rosso'}`}>{l.esito === 'verde' ? 'idoneo' : 'non idoneo'}</span>
          </h3>
          <table>
            <thead><tr><th>Abilitazione richiesta</th><th>Richiesti</th><th>Disponibili e abilitati</th><th>Nominativi</th></tr></thead>
            <tbody>
              {l.dettaglio.map((d, i) => (
                <tr key={i}>
                  <td>{d.abilitazione}</td>
                  <td>{d.richiesti}</td>
                  <td><span className={`badge ${d.soddisfatto ? 'verde' : 'rosso'}`}>{d.disponibili}</span></td>
                  <td>{d.nominativi.join(', ') || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}
