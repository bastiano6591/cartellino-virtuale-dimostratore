// Profilo (BRIEF §4.1 e §3): anagrafica, CF validato con l'algoritmo di
// controllo reale, abilitazioni con scadenze, e l'hash del CIE ("certifichiamo
// senza detenere": il numero non viene mai conservato in chiaro).
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../../api.js';

export default function Profilo() {
  const { id } = useParams();
  const [profilo, setProfilo] = useState(null);

  useEffect(() => { api.get(`/lavoratore/${id}/profilo`).then(setProfilo).catch(() => {}); }, [id]);

  if (!profilo) return <p>Caricamento…</p>;
  const cf = profilo.codiceFiscaleValidazione;

  return (
    <div>
      <div className="scheda">
        <h3 style={{ marginTop: 0 }}>Anagrafica</h3>
        <p>
          <strong>{profilo.nome} {profilo.cognome}</strong><br />
          {profilo.mansione} {profilo.azienda ? `— ${profilo.azienda}` : ''}
        </p>
        <p>
          Codice fiscale: <code>{profilo.codice_fiscale}</code>{' '}
          <span className={`badge ${cf.valido ? 'verde' : 'rosso'}`}>
            {cf.valido ? 'carattere di controllo valido' : 'non valido'}
          </span>
        </p>
      </div>

      <div className="scheda">
        <h3 style={{ marginTop: 0 }}>Abilitazioni possedute</h3>
        {profilo.abilitazioni.length === 0 && <p>Nessuna abilitazione registrata.</p>}
        <table>
          <thead><tr><th>Abilitazione</th><th>Scadenza</th><th>Stato</th></tr></thead>
          <tbody>
            {profilo.abilitazioni.map((a, i) => (
              <tr key={i}>
                <td>{a.nome}</td>
                <td>{a.scadenza}</td>
                <td><span className={`badge ${a.valida ? 'verde' : 'rosso'}`}>{a.valida ? 'valida' : 'scaduta'}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="scheda">
        <h3 style={{ marginTop: 0 }}>Documento d'identità (CIE)</h3>
        <p>
          Il numero della CIE dichiarato in fase di registrazione non viene mai conservato in chiaro: se ne
          conserva solo l'impronta crittografica. <em>Certifichiamo senza detenere.</em>
        </p>
        <p className="evento-hash">hash CIE: {profilo.cie_hash}</p>
      </div>
    </div>
  );
}
