import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import eventsRouter from './server/src/routes/events.js';
import { corsOptions } from './server/src/security/cors.js';

const app = express();
const port = Number(process.env.PORT || 3001);

app.disable('x-powered-by');
app.use(cors(corsOptions()));
app.use(express.json({ limit: '100kb' }));
app.use('/api/events', eventsRouter);

app.use((error: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(error);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});
