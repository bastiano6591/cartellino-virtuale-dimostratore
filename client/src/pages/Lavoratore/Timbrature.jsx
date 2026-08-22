// Vista principale del Lavoratore (BRIEF §4.1): pulsanti grandi, stato
// corrente sempre visibile. L'orario che compare è quello apposto dal
// server (tempo simulato), mai quello del dispositivo.
import { useCallback, useEffect, useState } from 'react';
import { useOutletContext, useParams } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import { api } from '../../api.js';

const ETICHETTE = {
  partenza: 'Partenza (da casa o dall\'albergo)',
  inizio_turno: 'Inizio turno',
  pausa: 'Pausa',
  rientro: 'Rientro (apre il secondo turno)',
  fine_turno: 'Fine turno',
  arrivo: 'Arrivo (chiude il tragitto)',
  inizio_prestazione: 'Inizio prestazione',
  fine_prestazione: 'Fine prestazione'
};

function SelettorePosizione({ posizione, onCambia }) {
  useMapEvents({ click(e) { onCambia([e.latlng.lat, e.latlng.lng]); } });
  return <Marker position={posizione} />;
}

export default function Timbrature() {
  const { personaggio } = useOutletContext();
  const { id } = useParams();
  const [stato, setStato] = useState(null);
  const [sedi, setSedi] = useState(null);
  const [azioneInCorso, setAzioneInCorso] = useState(null);
  const [sedeScelta, setSedeScelta] = useState(null);
  const [posizioneLibera, setPosizioneLibera] = useState(null);
  const [errore, setErrore] = useState(null);

  const ricarica = useCallback(() => {
    api.get(`/lavoratore/${id}/stato`).then(setStato).catch(() => {});
  }, [id]);

  useEffect(() => { ricarica(); }, [ricarica]);
  useEffect(() => {
    api.get(`/lavoratore/${id}/sedi-abituali`).then(res => {
      setSedi(res);
      if (res.predefinita) setSedeScelta(res.predefinita.id);
    }).catch(() => {});
  }, [id]);

  async function esegui(tipo, extra = {}) {
    setErrore(null);
    try {
      await api.post(`/lavoratore/${id}/timbra`, { tipo, ...extra });
      setAzioneInCorso(null);
      ricarica();
    } catch (e) {
      setErrore(e.message);
    }
  }

  function avviaAzione(tipo) {
    if (personaggio.smart_working || tipo === 'partenza' || tipo === 'arrivo') {
      esegui(tipo);
    } else {
      // inizio_turno / pausa / rientro / fine_turno richiedono una sede
      setAzioneInCorso(tipo);
    }
  }

  if (!stato) return <p>Caricamento…</p>;

  const ultima = stato.ultimaTimbratura;
  const sedeMarcata = sedi?.alternative?.find(s => s.id === sedeScelta) || sedi?.predefinita;
  const posizioneMappa = posizioneLibera || (sedeMarcata ? [sedeMarcata.lat, sedeMarcata.lon] : [45.4064, 11.8768]);

  return (
    <div>
      <div className="stato-corrente">
        <div>
          <strong>Stato attuale:</strong>{' '}
          {ultima ? `${ETICHETTE[ultima.tipo] || ultima.tipo} alle ${new Date(ultima.timestamp).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}` : 'Nessuna timbratura oggi'}
        </div>
      </div>

      {errore && <div className="scheda" style={{ borderColor: 'var(--colore-rosso)', color: 'var(--colore-rosso)' }}>{errore}</div>}

      {stato.azioniDisponibili.length === 0 && (
        <div className="scheda">Giornata conclusa. Nessuna ulteriore timbratura disponibile per oggi.</div>
      )}

      {stato.azioniDisponibili.map(tipo => (
        <div key={tipo}>
          <button className="pulsante-grande" onClick={() => avviaAzione(tipo)}>
            {ETICHETTE[tipo] || tipo}
          </button>
          {azioneInCorso === tipo && (
            <div className="scheda">
              <p style={{ marginTop: 0 }}>Sede della timbratura (proposta di default la sede abituale):</p>
              <div className="form-riga">
                <select
                  value={sedeScelta ?? ''}
                  onChange={e => { setSedeScelta(Number(e.target.value)); setPosizioneLibera(null); }}
                >
                  {sedi?.predefinita && <option value={sedi.predefinita.id}>{sedi.predefinita.nome} (abituale)</option>}
                  {sedi?.alternative?.map(s => <option key={s.id} value={s.id}>{s.nome}</option>)}
                </select>
              </div>
              <div className="mappa-contenitore">
                <MapContainer center={posizioneMappa} zoom={14} style={{ height: '100%', width: '100%' }}>
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap" />
                  <SelettorePosizione posizione={posizioneMappa} onCambia={setPosizioneLibera} />
                </MapContainer>
              </div>
              <p style={{ fontSize: '0.8rem', color: 'var(--colore-testo-secondario)' }}>
                Geolocalizzazione simulata: si può confermare la sede proposta oppure toccare la mappa per un'altra posizione.
              </p>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button onClick={() => esegui(tipo, posizioneLibera
                  ? { lat: posizioneLibera[0], lon: posizioneLibera[1] }
                  : { sede_id: sedeScelta })}
                >
                  Conferma {ETICHETTE[tipo]?.toLowerCase()}
                </button>
                <button className="secondario" onClick={() => { setAzioneInCorso(null); setPosizioneLibera(null); }}>Annulla</button>
              </div>
            </div>
          )}
        </div>
      ))}

      {stato.timbratureOggi?.length > 0 && (
        <div className="scheda">
          <h3 style={{ marginTop: 0 }}>Timbrature di oggi</h3>
          <ul style={{ paddingLeft: '1.1rem', margin: 0 }}>
            {stato.timbratureOggi.map(t => (
              <li key={t.id}>
                {ETICHETTE[t.tipo] || t.tipo} — {new Date(t.timestamp).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
