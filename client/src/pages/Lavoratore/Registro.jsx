// Registro personale (BRIEF §4.1): elenco cronologico con orario del
// server, posizione e hash; esportazione dell'estratto presenze in PDF.
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../../api.js';

export default function Registro() {
  const { id } = useParams();
  const [eventi, setEventi] = useState([]);

  useEffect(() => { api.get(`/lavoratore/${id}/registro`).then(setEventi).catch(() => {}); }, [id]);

  return (
    <div>
      <div className="scheda">
        <h3 style={{ marginTop: 0 }}>Registro personale</h3>
        <a className="bottone" href={`/api/lavoratore/${id}/estratto-pdf`} target="_blank" rel="noreferrer">
          Esporta estratto presenze (PDF)
        </a>
      </div>
      <div className="scheda tabella-scroll">
        <table>
          <thead>
            <tr><th>Data e ora (server)</th><th>Evento</th><th>Posizione</th><th>Hash</th></tr>
          </thead>
          <tbody>
            {eventi.map(e => (
              <tr key={e.id}>
                <td>{new Date(e.timestamp).toLocaleString('it-IT')}</td>
                <td>{e.tipo}</td>
                <td>{e.sede_nome || (e.lat ? `${e.lat.toFixed(4)}, ${e.lon.toFixed(4)}` : '—')}</td>
                <td className="evento-hash">{e.hash.slice(0, 16)}…</td>
              </tr>
            ))}
          </tbody>
        </table>
        {eventi.length === 0 && <p>Nessun evento registrato.</p>}
      </div>
    </div>
  );
}
