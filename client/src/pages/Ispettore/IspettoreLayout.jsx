import { NavLink, Outlet, useParams } from 'react-router-dom';

export default function IspettoreLayout() {
  const { id, sedeId } = useParams();
  return (
    <div>
      <nav className="sottonav">
        <NavLink end to={`/ispettore/${id}/sede/${sedeId}`} className={({ isActive }) => (isActive ? 'attiva' : '')}>
          Fotografia in tempo reale
        </NavLink>
        <NavLink to={`/ispettore/${id}/sede/${sedeId}/bim`} className={({ isActive }) => (isActive ? 'attiva' : '')}>
          Cronoprogramma BIM
        </NavLink>
      </nav>
      <Outlet context={{ sedeId }} />
    </div>
  );
}
