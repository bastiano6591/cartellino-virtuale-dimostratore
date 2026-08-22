// Pannello di regia (BRIEF §4.5): strumento del presentatore, non un
// ruolo del sistema. Avanzamento del tempo simulato, innesco degli eventi
// chiave, reset degli scenari, modalità presentazione per il proiettore.
import { useState } from 'react';
import { api } from '../api.js';
import { useDemo } from '../DemoContext.jsx';

export default function Regia() {
  const { tempoSimulato, modalitaPresentazione, aggiorna } = useDemo();
  const [messaggio, setMessaggio] = useState(null);
  const [caricando, setCaricando] = useState(false);

  async function avanza(preset) {
    await api.post('/regia/tempo/avanza', { preset });
    aggiorna();
  }

  async function innesca(evento, testo) {
    const r = await api.post('/regia/innesca', { evento });
    setMessaggio(testo + (r.messaggio ? ` — ${r.messaggio}` : ''));
  }

  async function attivaPresentazione() {
    await api.post('/regia/presentazione', { attiva: !modalitaPresentazione });
    aggiorna();
  }

  async function reset() {
    if (!window.confirm('Ricaricare tutti gli scenari da zero? Le azioni fatte durante la demo andranno perse.')) return;
    setCaricando(true);
    await api.post('/regia/reset-scenari', {});
    setCaricando(false);
    aggiorna();
    setMessaggio('Scenari ricaricati da zero.');
  }

  return (
    <div>
      <div className="scheda">
        <h2 style={{ marginTop: 0 }}>Regia demo</h2>
        <p>Orologio del server (simulato): <strong>{tempoSimulato && new Date(tempoSimulato).toLocaleString('it-IT')}</strong></p>
        {messaggio && <p className="badge ambra">{messaggio}</p>}
      </div>

      <div className="scheda">
        <h3 style={{ marginTop: 0 }}>Avanzamento del tempo simulato</h3>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button onClick={() => avanza('meta_giornata')}>Salta a metà giornata</button>
          <button onClick={() => avanza('fine_turno')}>Salta a fine turno</button>
          <button onClick={() => avanza('giorno_dopo')}>Salta al giorno dopo</button>
        </div>
      </div>

      <div className="scheda">
        <h3 style={{ marginTop: 0 }}>Innesco degli eventi chiave</h3>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button onClick={() => innesca('anomalia_cantiere', 'Anomalia in cantiere pronta (Aleksandar Petrovic non timbrato).')}>
            Anomalia in cantiere
          </button>
          <button onClick={() => innesca('sforamento_smart', 'Sforamento serale registrato per Francesca Bruno.')}>
            Sforamento smart working
          </button>
          <button onClick={() => innesca('manomissione', 'Tentativo di manomissione della catena eseguito.')}>
            Manomissione della catena
          </button>
        </div>
      </div>

      <div className="scheda">
        <h3 style={{ marginTop: 0 }}>Presentazione</h3>
        <button onClick={attivaPresentazione}>
          {modalitaPresentazione ? 'Disattiva' : 'Attiva'} modalità presentazione (caratteri ingranditi)
        </button>
      </div>

      <div className="scheda" style={{ borderLeft: '4px solid var(--colore-rosso)' }}>
        <h3 style={{ marginTop: 0 }}>Reset scenari</h3>
        <p>Ricarica tutti i dati di seed da zero (BRIEF §9): utile prima di ogni prova o presentazione.</p>
        <button className="pericolo" disabled={caricando} onClick={reset}>
          {caricando ? 'Ricaricamento…' : 'Ricarica scenari da zero'}
        </button>
      </div>
    </div>
  );
}
