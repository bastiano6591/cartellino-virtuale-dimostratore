// Appello digitale del preposto (BRIEF §4.2): tre stati (attesi, timbrati,
// confermati), anomalie tracciate e blocco per abilitazione mancante.
import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { api } from '../../api.js';

const TURNI_PER_SCENARIO = { cantiere: ['unico'], ristorante: ['pranzo', 'cena'], smart: ['unico'], trasferta: ['unico'] };

export default function Appello() {
  const { personaggio } = useOutletContext();
  const sedeId = personaggio.sede_abituale_id;
  const turniDisponibili = TURNI_PER_SCENARIO[personaggio.scenario] || ['unico'];
  const [turno, setTurno] = useState(turniDisponibili[0]);
  const [appello, setAppello] = useState(null);
  const [catalogo, setCatalogo] = useState([]);
  const [assegnazioneApertaPer, setAssegnazioneApertaPer] = useState(null);
  const [abilitazioneScelta, setAbilitazioneScelta] = useState('');
  const [esitoAssegnazione, setEsitoAssegnazione] = useState(null);

  const ricarica = useCallback(() => {
    api.get(`/preposto/${sedeId}/appello?turno=${turno}`).then(setAppello).catch(() => {});
  }, [sedeId, turno]);

  useEffect(() => { ricarica(); }, [ricarica]);
  useEffect(() => { api.get('/preposto/abilitazioni-catalogo').then(setCatalogo).catch(() => {}); }, []);

  async function conferma(personaggio_id, esito) {
    await api.post(`/preposto/${sedeId}/conferma`, {
      preposto_id: personaggio.id, personaggio_id, data: appello.data, turno, esito
    });
    ricarica();
  }

  async function verificaAbilitazione(personaggio_id) {
    const risultato = await api.post('/preposto/assegnazione', {
      personaggio_id, abilitazione_nome: abilitazioneScelta, sede_id: sedeId
    });
    setEsitoAssegnazione({ personaggio_id, ...risultato });
    if (!risultato.consentito) ricarica();
  }

  if (!appello) return <p>Caricamento…</p>;

  return (
    <div>
      <div className="scheda">
        <div className="form-riga" style={{ maxWidth: 220 }}>
          <label>Turno</label>
          <select value={turno} onChange={e => { setTurno(e.target.value); setEsitoAssegnazione(null); }}>
            {turniDisponibili.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <p style={{ color: 'var(--colore-testo-secondario)' }}>
          Data: {appello.data} — Anomalie aperte in sede: <strong>{appello.anomalieAperte}</strong>
        </p>
      </div>

      <div className="scheda tabella-scroll">
        <table>
          <thead>
            <tr><th>Atteso</th><th>Azienda</th><th>Timbrato</th><th>Conferma presenza</th><th>Assegnazione a lavorazione</th></tr>
          </thead>
          <tbody>
            {appello.righe.map(r => (
              <tr key={r.personaggio_id}>
                <td>{r.nome} {r.cognome}<br /><small>{r.mansione}</small></td>
                <td>{r.azienda}</td>
                <td><span className={`badge ${r.timbrato ? 'verde' : 'rosso'}`}>{r.timbrato ? 'timbrato' : 'non timbrato'}</span></td>
                <td>
                  <button
                    className={r.confermato === 'presente' ? '' : 'secondario'}
                    style={{ marginRight: '0.3rem' }}
                    onClick={() => conferma(r.personaggio_id, 'presente')}
                  >Presente</button>
                  <button
                    className={r.confermato === 'assente' ? 'pericolo' : 'secondario'}
                    onClick={() => conferma(r.personaggio_id, 'assente')}
                  >Assente</button>
                </td>
                <td>
                  {assegnazioneApertaPer === r.personaggio_id ? (
                    <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
                      <select value={abilitazioneScelta} onChange={e => setAbilitazioneScelta(e.target.value)}>
                        <option value="">Abilitazione richiesta…</option>
                        {catalogo.map(a => <option key={a.id} value={a.nome}>{a.nome}</option>)}
                      </select>
                      <button disabled={!abilitazioneScelta} onClick={() => verificaAbilitazione(r.personaggio_id)}>Verifica</button>
                    </div>
                  ) : (
                    <button className="secondario" onClick={() => { setAssegnazioneApertaPer(r.personaggio_id); setEsitoAssegnazione(null); }}>
                      Assegna…
                    </button>
                  )}
                  {esitoAssegnazione?.personaggio_id === r.personaggio_id && (
                    esitoAssegnazione.consentito ? (
                      <p className="badge verde" style={{ marginTop: '0.4rem' }}>Assegnazione consentita</p>
                    ) : (
                      <p className="scheda" style={{ borderColor: 'var(--colore-rosso)', color: 'var(--colore-rosso)', marginTop: '0.4rem', padding: '0.5rem' }}>
                        <strong>Bloccato.</strong> {esitoAssegnazione.motivazione}
                      </p>
                    )
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
