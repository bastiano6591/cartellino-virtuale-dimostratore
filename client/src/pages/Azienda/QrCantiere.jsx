// QR / codice del luogo di lavoro (BRIEF §4.4): l'ispettore inquadra il
// codice mostrato qui, oppure lo digita, per ottenere la fotografia in
// tempo reale del cantiere o della sede.
import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { api } from '../../api.js';

export default function QrCantiere() {
  const { aziendaId } = useOutletContext();
  const [sedi, setSedi] = useState([]);
  const [qr, setQr] = useState({});

  useEffect(() => {
    api.get(`/azienda/${aziendaId}/sedi`).then(async lista => {
      setSedi(lista);
      for (const s of lista.filter(s => s.codice_ispezione)) {
        const risultato = await api.get(`/azienda/sede/${s.id}/qr`);
        setQr(prev => ({ ...prev, [s.id]: risultato }));
      }
    }).catch(() => {});
  }, [aziendaId]);

  const sediIspezionabili = sedi.filter(s => s.codice_ispezione);

  return (
    <div className="scheda">
      <h3 style={{ marginTop: 0 }}>Codice per il controllo ispettivo</h3>
      {sediIspezionabili.length === 0 && <p>Questa azienda non ha sedi ispezionabili nel dimostratore.</p>}
      {sediIspezionabili.map(s => (
        <div key={s.id} style={{ marginBottom: '1rem' }}>
          <p><strong>{s.nome}</strong> — codice: <code>{s.codice_ispezione}</code></p>
          {qr[s.id] && <img src={qr[s.id].immagine} alt={`QR ${s.nome}`} width={160} height={160} />}
        </div>
      ))}
    </div>
  );
}
