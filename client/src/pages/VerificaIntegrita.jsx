// Vista "Verifica integrità" (BRIEF §3): mostra la catena, permette di
// simulare una manomissione e fa vedere che la verifica fallisce da quel
// punto in poi. Uno dei momenti forti della presentazione.
import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';

export default function VerificaIntegrita() {
  const [dati, setDati] = useState(null);
  const [messaggio, setMessaggio] = useState(null);

  const ricarica = useCallback(() => { api.get('/catena').then(setDati).catch(() => {}); }, []);
  useEffect(() => { ricarica(); }, [ricarica]);

  async function simulaManomissione() {
    const risultato = await api.post('/regia/innesca', { evento: 'manomissione' });
    setMessaggio(`Record #${risultato.recordManomesso} alterato dopo la scrittura.`);
    ricarica();
  }

  if (!dati) return <p>Caricamento…</p>;

  return (
    <div>
      <div className="scheda" style={{ borderLeft: `5px solid ${dati.integra ? 'var(--colore-verde)' : 'var(--colore-rosso)'}` }}>
        <h2 style={{ marginTop: 0 }}>
          Catena crittografica {dati.integra
            ? <span className="badge verde">integra</span>
            : <span className="badge rosso">compromessa dal record #{dati.primaAnomaliaOrdine}</span>}
        </h2>
        <p>
          Ogni timbratura contiene l'hash SHA-256 dell'evento precedente. Se un record viene alterato dopo la
          scrittura, il ricalcolo dell'hash non coincide più: la verifica lo rileva, e tutto ciò che segue nella
          catena non è più considerato attendibile — a prescindere da chi ha tentato la manomissione.
        </p>
        <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
          <button className="pericolo" onClick={simulaManomissione}>Simula una manomissione</button>
          {messaggio && <span>{messaggio}</span>}
        </div>
      </div>

      <div className="scheda tabella-scroll">
        <table>
          <thead>
            <tr><th>#</th><th>Personaggio</th><th>Evento</th><th>Data e ora</th><th>Hash precedente</th><th>Hash registrato</th><th>Hash ricalcolato</th><th>Esito</th></tr>
          </thead>
          <tbody>
            {dati.catena.map(r => (
              <tr key={r.id} style={{ background: r.attendibile ? 'transparent' : 'var(--colore-rosso-sfondo)' }}>
                <td>{r.ordine}</td>
                <td>{r.personaggio}</td>
                <td>{r.tipo}</td>
                <td>{new Date(r.timestamp).toLocaleString('it-IT')}</td>
                <td className="evento-hash">{r.hashPrecedente.slice(0, 10)}…</td>
                <td className="evento-hash">{r.hash.slice(0, 10)}…</td>
                <td className="evento-hash">{r.hashCalcolato.slice(0, 10)}…</td>
                <td>
                  {r.valida
                    ? <span className="badge verde">coerente</span>
                    : <span className="badge rosso">non coerente</span>}
                  {r.valida && !r.attendibile && <div><span className="badge ambra">catena compromessa a monte</span></div>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
