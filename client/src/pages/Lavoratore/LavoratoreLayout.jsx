import { useEffect, useState } from 'react';
import { NavLink, Outlet, useParams } from 'react-router-dom';
import { api } from '../../api.js';

export default function LavoratoreLayout() {
  const { id } = useParams();
  const [personaggio, setPersonaggio] = useState(null);

  useEffect(() => {
    api.get(`/personaggi/${id}`).then(setPersonaggio).catch(() => {});
  }, [id]);

  return (
    <div className="cornice-smartphone">
      <div className="schermo">
        <div className="contenuto">
          {personaggio && (
            <>
              <h2 style={{ marginTop: 0, marginBottom: '0.2rem' }}>{personaggio.nome} {personaggio.cognome}</h2>
              <p style={{ marginTop: 0, color: 'var(--colore-testo-secondario)' }}>
                {personaggio.mansione} {personaggio.azienda ? `— ${personaggio.azienda}` : ''}
                {!!personaggio.smart_working && <span className="badge neutro" style={{ marginLeft: '0.4rem' }}>Smart working</span>}
              </p>
              <nav className="sottonav">
                <NavLink end to={`/lavoratore/${id}`} className={({ isActive }) => (isActive ? 'attiva' : '')}>Timbrature</NavLink>
                <NavLink to={`/lavoratore/${id}/registro`} className={({ isActive }) => (isActive ? 'attiva' : '')}>Registro</NavLink>
                <NavLink to={`/lavoratore/${id}/i-tuoi-dati`} className={({ isActive }) => (isActive ? 'attiva' : '')}>I tuoi dati</NavLink>
                <NavLink to={`/lavoratore/${id}/profilo`} className={({ isActive }) => (isActive ? 'attiva' : '')}>Profilo</NavLink>
              </nav>
              <Outlet context={{ personaggio }} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
