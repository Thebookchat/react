import express from 'express';
import cors from 'cors';
import eventsRouter from './server/src/routes/events.js';

const app = express();
const port = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json());
app.use('/api/events', eventsRouter);

app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});
