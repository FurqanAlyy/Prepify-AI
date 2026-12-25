const express = require('express');
const mongoose = require('mongoose');

const router = express.Router();

const DB_STATES = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };

/** GET /api/health — server + DB liveness check */
router.get('/', (req, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({
    success: ready,
    status: ready ? 'ok' : 'unavailable',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    database: DB_STATES[mongoose.connection.readyState] ?? 'unknown',
    uptime: `${Math.floor(process.uptime())}s`,
  });
});

module.exports = router;
