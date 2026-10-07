import { Router } from 'express';
import { isDatabaseConnected } from '../db.js';

const router = Router();

// GET /api/health: a quick "is the server alive and can it reach the database?" check
router.get('/', (req, res) => {
  res.json({
    status: 'ok',
    database: isDatabaseConnected() ? 'connected' : 'disconnected',
  });
});

export default router;
