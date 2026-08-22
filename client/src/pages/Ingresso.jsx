// Schermata di ingresso (BRIEF §4): cinque accessi, nessuna autenticazione
// reale. Si sceglie un ruolo e poi un personaggio fittizio.
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';

const SCENARIO_ETICHETTA = {
  cantiere: 'Cantiere Palazzina Est',
  ristorante: 'Trattoria del Porto',
  smart: 'Smart working',
  trasferta: 'Trasferta',
  ispezione: 'Ispezione'
};

const RUOLI = [
  { chiave: 'lavoratore', titolo: 'Lavoratore', descrizione: 'Timbrature, registro personale, i tuoi dati.' },
  { chiave: 'preposto', titolo: 'Preposto', descrizione: 'Appello digitale, anomalie, blocchi per abilitazione.' },
  { chiave: 'azienda', titolo: 'Azienda', descrizione: 'Cruscotto presenze, straordinari, LUL simulato.' },
  { chiave: 'ispettore', titolo: 'Ispettore INL/SPISAL', descrizione: 'Accesso per codice, fotografia in tempo reale, BIM.' }
];

export default function Ingresso() {
  const [personaggi, setPersonaggi] = useState([]);
  const [ruoloAperto, setRuoloAperto] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/personaggi').then(setPersonaggi).catch(() => {});
  }, []);

  function vai(ruolo, id) {
    navigate(`/${ruolo}/${id}`);
  }

  return (
    <div>
      <div className="scheda">
        <h1 style={{ marginTop: 0 }}>Benvenuti nel dimostratore</h1>
        <p>
          Scegliete un ruolo e un personaggio fittizio per entrare. Non è richiesta alcuna autenticazione reale:
          è una scelta deliberata del dimostratore (BRIEF §3). <span className="avviso-fittizio">Dimostratore — dati fittizi</span>
        </p>
      </div>

      <div className="selettore-ruoli">
        {RUOLI.map(r => (
          <div key={r.chiave} className="carta-ruolo" onClick={() => setRuoloAperto(ruoloAperto === r.chiave ? null : r.chiave)}>
            <h3>{r.titolo}</h3>
            <p>{r.descrizione}</p>
            {ruoloAperto === r.chiave && (
              <div onClick={e => e.stopPropagation()} style={{ marginTop: '0.8rem' }}>
                {personaggi.filter(p => p.ruolo_sistema === r.chiave).map(p => (
                  <button
                    key={p.id}
                    className="secondario"
                    style={{ display: 'block', width: '100%', textAlign: 'left', marginBottom: '0.4rem' }}
                    onClick={() => vai(r.chiave, p.id)}
                  >
                    {p.nome} {p.cognome} — {p.mansione || p.azienda || SCENARIO_ETICHETTA[p.scenario]}
                    <br />
                    <small style={{ color: 'var(--colore-testo-secondario)' }}>{SCENARIO_ETICHETTA[p.scenario]}</small>
                  </button>
                ))}
                {personaggi.filter(p => p.ruolo_sistema === r.chiave).length === 0 && <p>Caricamento…</p>}
              </div>
            )}
          </div>
        ))}

        <div className="carta-ruolo" onClick={() => navigate('/regia')}>
          <h3>Regia demo</h3>
          <p>Strumento per chi presenta: avanzamento del tempo, innesco degli eventi chiave, reset degli scenari.</p>
        </div>
      </div>
    </div>
  );
}
