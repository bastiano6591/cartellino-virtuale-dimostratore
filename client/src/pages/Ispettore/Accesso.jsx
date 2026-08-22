// Accesso per codice (BRIEF §4.4): l'ispettore inserisce il codice del
// luogo di lavoro (o inquadra il QR mostrato nella vista Azienda).
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api.js';

export default function Accesso() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [personaggio, setPersonaggio] = useState(null);
  const [codice, setCodice] = useState('');
  const [errore, setErrore] = useState(null);

  useEffect(() => { api.get(`/personaggi/${id}`).then(setPersonaggio).catch(() => {}); }, [id]);

  async function accedi(e) {
    e.preventDefault();
    setErrore(null);
    try {
      const sede = await api.post('/ispettore/accesso', { codice });
      navigate(`/ispettore/${id}/sede/${sede.id}`);
    } catch (err) {
      setErrore(err.message);
    }
  }

  return (
    <div className="scheda" style={{ maxWidth: 480, margin: '0 auto' }}>
      <h2 style={{ marginTop: 0 }}>Accesso ispettivo</h2>
      {personaggio && <p style={{ color: 'var(--colore-testo-secondario)' }}>{personaggio.nome} {personaggio.cognome} — {personaggio.mansione}</p>}
      <form onSubmit={accedi}>
        <div className="form-riga">
          <label>Codice del luogo di lavoro</label>
          <input value={codice} onChange={e => setCodice(e.target.value)} placeholder="Es. CANT-PD-EST-7734" />
        </div>
        <button type="submit">Accedi</button>
      </form>
      {errore && <p style={{ color: 'var(--colore-rosso)' }}>{errore}</p>}
      <p style={{ fontSize: '0.8rem', color: 'var(--colore-testo-secondario)', marginTop: '1rem' }}>
        Il codice è normalmente inquadrato tramite QR mostrato nella vista Azienda del cantiere o della sede.
      </p>
    </div>
  );
}
