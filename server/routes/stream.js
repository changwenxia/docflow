const express = require('express');
const jwt = require('jsonwebtoken');
const { CODES, appErr } = require('../lib/errors');
const { SECRET } = require('../config');

const router = express.Router();

async function* mockStream(prompt) {
  const reply = `你问的是「${prompt}」。这是模拟大模型逐字流式输出的效果。`;
  let i = 0;
  while (i < reply.length) {
    const size = 3 + Math.floor(Math.random() * 3);
    const delta = reply.slice(i, i + size);
    i += size;
    await new Promise(r => setTimeout(r, 150 + Math.random() * 150));
    yield delta;
  }
}

router.get('/stream', async (req, res) => {
    const { token, prompt = '你好' } = req.query;
    if (!token) {
        const e = appErr(CODES.NO_TOKEN);
        return res.status(e.http).json({ code: e.code, message: e.message, traceId: req.traceId, data: null });
    }

    try {
        jwt.verify(token, SECRET);
    } catch (error) {
        const spec = error.name === 'TokenExpiredError' ? CODES.TOKEN_EXPIRED : CODES.BAD_SIGN;
        const e = appErr(spec);
        return res.status(e.http).json({ code: e.code, message: e.message, traceId: req.traceId, data: null }); 
    }

    res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
    })
    res.flushHeaders?.();

    try {
        for await(const delta of mockStream(prompt)) {
            if (req.destroyed) break;
            res.write(`data: ${JSON.stringify({ delta })}\n\n`);
        }
        res.write('event: done\ndata: [DONE]\n\n');
    } catch (error) {
        res.write(`event: error\ndata: ${JSON.stringify({ message: '上游异常' })}\n\n`);
    } finally {
        res.end();
    }
})

module.exports = router;