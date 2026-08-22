// Stato condiviso del dimostratore: tempo simulato e modalità presentazione,
// tenuti sincronizzati con la regia (BRIEF §4.5) su tutte le schermate aperte.
import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from './api.js';

const DemoContext = createContext(null);

export function DemoProvider({ children }) {
  const [tempoSimulato, setTempoSimulato] = useState(null);
  const [modalitaPresentazione, setModalitaPresentazione] = useState(false);

  const aggiorna = useCallback(async () => {
    try {
      const stato = await api.get('/regia/stato');
      setTempoSimulato(stato.tempoSimulato);
      setModalitaPresentazione(stato.modalitaPresentazione);
    } catch {
      // in demo, se il server non risponde ancora, ritentiamo al giro successivo
    }
  }, []);

  useEffect(() => {
    aggiorna();
    const id = setInterval(aggiorna, 4000);
    return () => clearInterval(id);
  }, [aggiorna]);

  return (
    <DemoContext.Provider value={{ tempoSimulato, modalitaPresentazione, aggiorna }}>
      {children}
    </DemoContext.Provider>
  );
}

export function useDemo() {
  return useContext(DemoContext);
}
