import { Routes, Route } from 'react-router-dom';
import Intestazione from './components/Intestazione.jsx';
import Piede from './components/Piede.jsx';
import { useDemo } from './DemoContext.jsx';

import Ingresso from './pages/Ingresso.jsx';
import LavoratoreLayout from './pages/Lavoratore/LavoratoreLayout.jsx';
import Timbrature from './pages/Lavoratore/Timbrature.jsx';
import Registro from './pages/Lavoratore/Registro.jsx';
import ITuoiDati from './pages/Lavoratore/ITuoiDati.jsx';
import Profilo from './pages/Lavoratore/Profilo.jsx';
import PrepostoLayout from './pages/Preposto/PrepostoLayout.jsx';
import Appello from './pages/Preposto/Appello.jsx';
import AnomaliePreposto from './pages/Preposto/Anomalie.jsx';
import AziendaLayout from './pages/Azienda/AziendaLayout.jsx';
import Cruscotto from './pages/Azienda/Cruscotto.jsx';
import Straordinari from './pages/Azienda/Straordinari.jsx';
import Lul from './pages/Azienda/Lul.jsx';
import QrCantiere from './pages/Azienda/QrCantiere.jsx';
import Accesso from './pages/Ispettore/Accesso.jsx';
import IspettoreLayout from './pages/Ispettore/IspettoreLayout.jsx';
import Fotografia from './pages/Ispettore/Fotografia.jsx';
import Bim from './pages/Ispettore/Bim.jsx';
import VerificaIntegrita from './pages/VerificaIntegrita.jsx';
import Regia from './pages/Regia.jsx';

export default function App() {
  const { modalitaPresentazione } = useDemo();
  return (
    <div className={`app${modalitaPresentazione ? ' modalita-presentazione' : ''}`}>
      <Intestazione />
      <main className="contenuto">
        <Routes>
          <Route path="/" element={<Ingresso />} />

          <Route path="/lavoratore/:id" element={<LavoratoreLayout />}>
            <Route index element={<Timbrature />} />
            <Route path="registro" element={<Registro />} />
            <Route path="i-tuoi-dati" element={<ITuoiDati />} />
            <Route path="profilo" element={<Profilo />} />
          </Route>

          <Route path="/preposto/:id" element={<PrepostoLayout />}>
            <Route index element={<Appello />} />
            <Route path="anomalie" element={<AnomaliePreposto />} />
          </Route>

          <Route path="/azienda/:id" element={<AziendaLayout />}>
            <Route index element={<Cruscotto />} />
            <Route path="straordinari" element={<Straordinari />} />
            <Route path="lul" element={<Lul />} />
            <Route path="qr-cantiere" element={<QrCantiere />} />
          </Route>

          <Route path="/ispettore/:id" element={<Accesso />} />
          <Route path="/ispettore/:id/sede/:sedeId" element={<IspettoreLayout />}>
            <Route index element={<Fotografia />} />
            <Route path="bim" element={<Bim />} />
          </Route>

          <Route path="/verifica-integrita" element={<VerificaIntegrita />} />
          <Route path="/regia" element={<Regia />} />
        </Routes>
      </main>
      <Piede />
    </div>
  );
}
