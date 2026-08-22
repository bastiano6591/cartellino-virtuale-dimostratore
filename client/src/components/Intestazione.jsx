import { Link } from 'react-router-dom';
import { useDemo } from '../DemoContext.jsx';

function formattaTempo(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleString('it-IT', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

export default function Intestazione() {
  const { tempoSimulato } = useDemo();
  return (
    <header className="intestazione">
      <Link className="titolo" to="/">
        Cartellino Virtuale — Dimostratore
        <small>Orologio del server (simulato): {formattaTempo(tempoSimulato)}</small>
      </Link>
      <nav>
        <Link to="/verifica-integrita">Verifica integrità</Link>
        <Link to="/regia">Regia demo</Link>
        <Link to="/">Cambia personaggio</Link>
      </nav>
    </header>
  );
}
