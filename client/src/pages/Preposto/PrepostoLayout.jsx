import { useEffect, useState } from 'react';
import { NavLink, Outlet, useParams } from 'react-router-dom';
import { api } from '../../api.js';

export default function PrepostoLayout() {
  const { id } = useParams();
  const [personaggio, setPersonaggio] = useState(null);

  useEffect(() => { api.get(`/personaggi/${id}`).then(setPersonaggio).catch(() => {}); }, [id]);

  if (!personaggio) return <p>Caricamento…</p>;

  return (
    <div>
      <h2 style={{ marginBottom: '0.2rem' }}>{personaggio.nome} {personaggio.cognome} — {personaggio.mansione}</h2>
      <p style={{ marginTop: 0, color: 'var(--colore-testo-secondario)' }}>{personaggio.sede_abituale_nome}</p>
      <nav className="sottonav">
        <NavLink end to={`/preposto/${id}`} className={({ isActive }) => (isActive ? 'attiva' : '')}>Appello digitale</NavLink>
        <NavLink to={`/preposto/${id}/anomalie`} className={({ isActive }) => (isActive ? 'attiva' : '')}>Anomalie</NavLink>
      </nav>
      <Outlet context={{ personaggio }} />
    </div>
  );
}
