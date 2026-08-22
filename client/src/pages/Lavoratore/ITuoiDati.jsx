// Schermata "I tuoi dati" (BRIEF §2): mostra a colpo d'occhio la
// separazione privacy tra ciò che resta al lavoratore e ciò che arriva
// al datore di lavoro. Il tragitto casa-lavoro non è mai visibile al datore.
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../../api.js';

function Colonna({ titolo, sottotitolo, eventi }) {
  return (
    <div className="colonna-confronto">
      <h3>{titolo}</h3>
      <p style={{ color: 'var(--colore-testo-secondario)', marginTop: 0 }}>{sottotitolo}</p>
      <ul style={{ paddingLeft: '1.1rem' }}>
        {eventi.map(e => (
          <li key={e.id}>
            {new Date(e.timestamp).toLocaleString('it-IT')} — {e.tipo}
            {e.sede_nome ? ` — ${e.sede_nome}` : ''}
          </li>
        ))}
      </ul>
      {eventi.length === 0 && <p>Nessun evento.</p>}
    </div>
  );
}

export default function ITuoiDati() {
  const { id } = useParams();
  const [dati, setDati] = useState(null);

  useEffect(() => { api.get(`/lavoratore/${id}/i-tuoi-dati`).then(setDati).catch(() => {}); }, [id]);

  if (!dati) return <p>Caricamento…</p>;

  return (
    <div className="scheda">
      <h3 style={{ marginTop: 0 }}>Cosa resta tuo, cosa vede il datore</h3>
      <p>
        Il tragitto casa–lavoro appartiene al lavoratore: il datore di lavoro vede solo le timbrature effettuate in
        sede (o l'orario di prestazione, per lo smart working).
      </p>
      <div className="riga-confronto">
        <Colonna
          titolo="Cosa vedi tu (lavoratore)"
          sottotitolo="Tutti gli eventi, incluso il tragitto in itinere"
          eventi={dati.datiLavoratore}
        />
        <Colonna
          titolo="Cosa vede il datore di lavoro"
          sottotitolo="Solo le timbrature in sede / di prestazione lavorativa"
          eventi={dati.datiDatore}
        />
      </div>
    </div>
  );
}
