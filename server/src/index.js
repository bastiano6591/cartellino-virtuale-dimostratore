// Cartellino Virtuale — Dimostratore
// Copyright (C) 2026 Italia Civile ETS — Licenza AGPL-3.0
//
// Server dimostrativo: espone via REST le quattro viste della demo
// (lavoratore, preposto, azienda, ispettore) più la regia del presentatore.
// Nessuna autenticazione reale: la selezione del personaggio avviene lato
// client (BRIEF §3, "fuori perimetro").
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { db } from './db.js';
import { router as personaggiRouter } from './routes/personaggi.js';
import { router as lavoratoreRouter } from './routes/lavoratore.js';
import { router as prepostoRouter } from './routes/preposto.js';
import { router as aziendaRouter } from './routes/azienda.js';
import { router as ispettoreRouter } from './routes/ispettore.js';
import { router as regiaRouter } from './routes/regia.js';
import { router as catenaRouter } from './routes/catena.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Su un hosting a disco effimero (es. piano gratuito) il database riparte
// vuoto ad ogni riavvio: va bene per un dimostratore, basta rigenerare i
// dati di seed automaticamente invece di richiedere un comando manuale.
const personaggiEsistenti = db.prepare('SELECT COUNT(*) n FROM personaggi').get().n;
if (personaggiEsistenti === 0) {
  console.log('Database vuoto: eseguo il seed automatico dei quattro scenari...');
  execFileSync(process.execPath, [path.join(__dirname, 'seed.js')], { stdio: 'inherit' });
}

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/personaggi', personaggiRouter);
app.use('/api/lavoratore', lavoratoreRouter);
app.use('/api/preposto', prepostoRouter);
app.use('/api/azienda', aziendaRouter);
app.use('/api/ispettore', ispettoreRouter);
app.use('/api/regia', regiaRouter);
app.use('/api/catena', catenaRouter);

app.get('/api/salute', (req, res) => res.json({ ok: true }));

// In produzione (dopo "npm run build") il frontend è compilato in un unico
// pacchetto statico: lo serviamo dallo stesso processo Express, così la demo
// pubblicata online è un solo servizio con un solo indirizzo, niente CORS
// tra domini separati. In sviluppo questa cartella non esiste: Vite serve
// il frontend a parte (vedi client/vite.config.js), quindi si ignora.
const cartellaFrontend = path.join(__dirname, '..', '..', 'client', 'dist');
app.use(express.static(cartellaFrontend));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(cartellaFrontend, 'index.html'), err => {
    if (err) next();
  });
});

const PORTA = process.env.PORT || 3001;
app.listen(PORTA, () => {
  console.log(`Cartellino Virtuale — server dimostrativo in ascolto su http://localhost:${PORTA}`);
});
