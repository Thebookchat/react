import express from 'express';
import cors from 'cors';
import eventsRouter from './server/src/routes/events.js';
import { errorHandler, notFoundHandler } from './server/src/middleware/errorHandler.js';
import { describeError } from './server/src/errors.js';

const app = express();
const port = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json());
app.use('/api/events', eventsRouter);
app.use(notFoundHandler);
app.use(errorHandler);

const server = app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});

server.on('error', (error) => {
  console.error(`Failed to start API server on port ${port}:`, describeError(error));
  process.exitCode = 1;
});

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', describeError(reason));
});

process.on('uncaughtException', (error) => {
  console.error('Uncaught exception, shutting down:', describeError(error));
  server.close(() => process.exit(1));
});
