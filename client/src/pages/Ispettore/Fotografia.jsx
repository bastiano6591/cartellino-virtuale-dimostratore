// Fotografia in tempo reale del luogo di lavoro (BRIEF §4.4): presenti ora,
// posizione assicurativa fittizia, abilitazioni, work pass, anomalie aperte.
import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { api } from '../../api.js';

export default function Fotografia() {
  const { sedeId } = useOutletContext();
  const [dati, setDati] = useState(null);

  useEffect(() => {
    const carica = () => api.get(`/ispettore/${sedeId}/fotografia`).then(setDati).catch(() => {});
    carica();
    const t = setInterval(carica, 5000);
    return () => clearInterval(t);
  }, [sedeId]);

  if (!dati) return <p>Caricamento…</p>;

  return (
    <div>
      <div className="scheda">
        <h2 style={{ marginTop: 0 }}>{dati.sede.nome}</h2>
        <p style={{ color: 'var(--colore-testo-secondario)' }}>
          Fotografia generata il {new Date(dati.generatoIl).toLocaleString('it-IT')} — verifica effettuata da remoto.
        </p>
      </div>

      {dati.anomalieAperte.length > 0 && (
        <div className="scheda" style={{ borderLeft: '4px solid var(--colore-rosso)' }}>
          <h3 style={{ marginTop: 0 }}>Anomalie aperte</h3>
          {dati.anomalieAperte.map(a => (
            <p key={a.id}><span className="badge rosso">{a.tipo}</span> {a.nome} {a.cognome} — {a.descrizione}</p>
          ))}
        </div>
      )}

      <div className="scheda tabella-scroll">
        <h3 style={{ marginTop: 0 }}>Work pass — presenti registrati</h3>
        <p style={{ fontSize: '0.85rem', color: 'var(--colore-testo-secondario)' }}>
          Tutti i presenti risultano registrati in ingresso/uscita, con la sola eccezione delle posizioni apicali.
        </p>
        <table>
          <thead>
            <tr><th>Persona</th><th>Azienda</th><th>Posizione assicurativa</th><th>Presente ora</th><th>Abilitazioni</th><th>Convalida preposto</th></tr>
          </thead>
          <tbody>
            {dati.persone.map(p => (
              <tr key={p.id}>
                <td>{p.nome} {p.cognome}<br /><small>{p.mansione}</small></td>
                <td>{p.azienda?.ragione_sociale}{p.azienda ? ` (${p.azienda.ruolo})` : ''}</td>
                <td className="evento-hash">{p.posizioneAssicurativaFittizia}</td>
                <td>
                  {p.apicale
                    ? <span className="badge neutro">posizione apicale — esente work pass</span>
                    : <span className={`badge ${p.presenteOra ? 'verde' : 'rosso'}`}>{p.presenteOra ? 'presente' : 'non presente'}</span>}
                </td>
                <td>
                  {p.abilitazioni.length === 0 ? '—' : p.abilitazioni.map((a, i) => (
                    <div key={i}><span className={`badge ${a.valida ? 'verde' : 'rosso'}`}>{a.nome}</span></div>
                  ))}
                </td>
                <td>{p.convalidaPreposto ? <span className="badge verde">{p.convalidaPreposto.esito}</span> : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
