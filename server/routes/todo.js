const express = require('express');
const { CircuitBreaker } = require('../lib/circuitBreaker');
const { fetchWithTimeout } = require('../lib/fetchWithTimeout');
const { CODES, appErr } = require('../lib/errors');
const cache = require('../lib/cache');
const auth = require('../middleware/auth');
const rateLimit = require('../middleware/rateLimit');

const router = express.Router();

const breaker = new CircuitBreaker({
  failureThreshold: 3,
  resetTimeout: 10000,
  halfOpenMaxCalls: 1,
});

router.get('/todos', auth, rateLimit, async (req, res, next) => {
  try {
    const list = await breaker.execute(async () => {
      const r = await fetchWithTimeout(
        'https://jsonplaceholder.typicode.com/todos?_limit=5', {}, 8000,
      );
      if (!r.ok) throw new Error(`Upstream ${r.status}`);
      return r.json();
    });
    const items = list.map(t => ({ id: t.id, text: t.title, done: t.completed }));
    cache.set('todos', items);
    res.json({
      code: 0, message: 'ok', traceId: req.traceId,
      data: { owner: req.user.username, items, stale: false, source: 'upstream' },
    });
  } catch (err) {
    req.log.error({ err }, 'todos upstream failed');
    const cached = cache.get('todos');
    if (cached) {
      return res.json({
        code: 0, message: 'ok', traceId: req.traceId,
        data: { owner: req.user.username, items: cached, stale: true, source: 'cache' },
      });
    }
    next(appErr(CODES.UPSTREAM_DOWN));
  }
});

module.exports = router;
