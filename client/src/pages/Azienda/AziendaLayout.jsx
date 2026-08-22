import { useEffect, useState } from 'react';
import { NavLink, Outlet, useParams } from 'react-router-dom';
import { api } from '../../api.js';

export default function AziendaLayout() {
  const { id } = useParams();
  const [personaggio, setPersonaggio] = useState(null);
  const [aziende, setAziende] = useState([]);
  const [aziendaId, setAziendaId] = useState(null);

  useEffect(() => {
    api.get(`/personaggi/${id}`).then(p => { setPersonaggio(p); setAziendaId(p.azienda_id); }).catch(() => {});
    api.get('/azienda/aziende').then(setAziende).catch(() => {});
  }, [id]);

  if (!personaggio || !aziendaId) return <p>Caricamento…</p>;

  return (
    <div>
      <h2 style={{ marginBottom: '0.2rem' }}>{personaggio.nome} {personaggio.cognome} — {personaggio.mansione}</h2>
      <div className="scheda">
        <div className="form-riga" style={{ maxWidth: 360 }}>
          <label>Azienda visualizzata</label>
          <select value={aziendaId} onChange={e => setAziendaId(Number(e.target.value))}>
            {aziende.map(a => <option key={a.id} value={a.id}>{a.ragione_sociale}</option>)}
          </select>
        </div>
      </div>
      <nav className="sottonav">
        <NavLink end to={`/azienda/${id}`} className={({ isActive }) => (isActive ? 'attiva' : '')}>Cruscotto presenze</NavLink>
        <NavLink to={`/azienda/${id}/straordinari`} className={({ isActive }) => (isActive ? 'attiva' : '')}>Straordinari</NavLink>
        <NavLink to={`/azienda/${id}/lul`} className={({ isActive }) => (isActive ? 'attiva' : '')}>LUL (simulazione)</NavLink>
        <NavLink to={`/azienda/${id}/qr-cantiere`} className={({ isActive }) => (isActive ? 'attiva' : '')}>QR cantiere</NavLink>
      </nav>
      <Outlet context={{ aziendaId }} />
    </div>
  );
}
