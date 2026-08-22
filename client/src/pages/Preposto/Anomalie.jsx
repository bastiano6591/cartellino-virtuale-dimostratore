// Storico anomalie (BRIEF §4.2): restano visibili anche dopo la gestione,
// per mostrare che c'erano e come sono state gestite.
import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { api } from '../../api.js';

const ETICHETTE_TIPO = {
  presente_senza_timbratura: 'Presente senza timbratura',
  timbrato_ma_assente: 'Timbrato ma assente',
  non_abilitato: 'Assegnazione senza abilitazione'
};

export default function Anomalie() {
  const { personaggio } = useOutletContext();
  const sedeId = personaggio.sede_abituale_id;
  const [anomalie, setAnomalie] = useState([]);
  const [nota, setNota] = useState({});

  const ricarica = useCallback(() => {
    api.get(`/preposto/${sedeId}/anomalie`).then(setAnomalie).catch(() => {});
  }, [sedeId]);

  useEffect(() => { ricarica(); }, [ricarica]);

  async function gestisci(id) {
    await api.post(`/preposto/anomalie/${id}/gestisci`, { nota: nota[id] || '' });
    ricarica();
  }

  return (
    <div className="scheda">
      <h3 style={{ marginTop: 0 }}>Storico anomalie</h3>
      {anomalie.length === 0 && <p>Nessuna anomalia registrata.</p>}
      {anomalie.map(a => (
        <div key={a.id} className="scheda" style={{ borderLeft: `4px solid ${a.stato === 'aperta' ? 'var(--colore-rosso)' : 'var(--colore-verde)'}` }}>
          <p style={{ margin: 0 }}>
            <span className={`badge ${a.stato === 'aperta' ? 'rosso' : 'verde'}`}>{a.stato}</span>{' '}
            <strong>{ETICHETTE_TIPO[a.tipo] || a.tipo}</strong> — {a.nome} {a.cognome} — {a.data}
          </p>
          <p style={{ color: 'var(--colore-testo-secondario)' }}>{a.descrizione}</p>
          {a.stato === 'gestita' ? (
            <p><em>Nota di gestione:</em> {a.nota_gestione}</p>
          ) : (
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              <input
                placeholder="Nota di gestione"
                value={nota[a.id] || ''}
                onChange={e => setNota({ ...nota, [a.id]: e.target.value })}
                style={{ flex: 1, padding: '0.4rem' }}
              />
              <button onClick={() => gestisci(a.id)}>Segna come gestita</button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
