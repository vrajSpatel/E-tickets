import { Router } from 'express';
import { isDatabaseConnected } from '../db.js';
import { register } from '../metrics.js';
import { isShuttingDown } from '../shutdown.js';

const router = Router();

// GET /api/health: a quick "is the server alive and can it reach the database?" check
router.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    database: isDatabaseConnected() ? 'connected' : 'disconnected',
  });
});

// Liveness: is the process able to answer? It doesn't look at the database, because
// restarting the API can't fix a database that is down.
router.get('/healthz', (req, res) => {
  res.json({ status: 'ok' });
});

// Readiness: should this pod get traffic right now?
router.get('/readyz', (req, res) => {
  const ready = isDatabaseConnected() && !isShuttingDown();
  res.status(ready ? 200 : 503).json({ ready });
});

router.get('/metrics', async (req, res) => {
  res.type(register.contentType).send(await register.metrics());
});

export default router;
