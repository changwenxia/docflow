const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const { CircuitBreaker } = require('./lib/circuitBreaker');
const { fetchWithTimeout } = require('./lib/fetchWithTimeout');
const { CODES, appErr } = require('./lib/errors');

const app = express();
const PORT = 3000;
const SECRET = 'dev-secret-change-in-prod';

app.use(cors({origin: 'http://localhost:5173'}));
app.use(express.json());
app.use((req, res, next) => {
    req.traceId = crypto.randomUUID();
    res.setHeader('x-trace-id', req.traceId);
    const start = Date.now();
    res.on('finish', () => console.log(JSON.stringify({
        traceId: req.traceId,
        method: req.method,
        url: req.originalUrl,
        status: res.statusCode,
        ms: Date.now() - start,
    })));
    next();
});


/* =========================================================
 * 1. 登录：签发 JWT
 * =======================================================*/
const users = [{ id: 1, username: 'admin', password:'123456'}];
app.post('/api/login', (req, res) => {
    const { username, password } = req.body || {};
    const user = users.find(
        u => u.username === username && u.password === password,
    );
    if (!user) return res.status(401).json({message: '用户名或密码错误'})

    const token = jwt.sign(
        {id: user.id, username: user.username},
        SECRET,
        { expiresIn: '2h'}
    )
    res.json({token, username: user.username});
}) ;
/* =========================================================
 * 2. JWT 中间件：校验 Authorization: Bearer <token>
 * =======================================================*/
function auth(req, res, next) {
    const parts = (req.headers.authorization || '').split(' ');
    const token = parts[0]?.toLowerCase() === 'bearer' ? parts[1] : null;
    if (!token) {
        // return res.status(401).json({message: '未登录'});
        return next(appErr(CODES.NO_TOKEN));
    }
    try {
        req.user = jwt.verify(token, SECRET)
        next();
    } catch(e) {
        // res.status(401).json({message: 'token无效或过期'});
        const spec = e.name === 'TokenExpiredError' ? CODES.TOKEN_EXPIRED : CODES.BAD_SIGN;
        return next(appErr(spec));
    }
}
/* =========================================================
 * 3. BFF 接口聚合：超时 + 熔断 + 降级 
 * =======================================================*/
/* ============ 熔断器 + 缓存 ============ */
const todosBreaker = new CircuitBreaker({
    failureThreshold: 3,     // 连续失败 3 次触发熔断
    resetTimeout: 10000,     // 熔断 10s 后进入半开试探
    halfOpenMaxCalls: 1,     // 半开状态只放 1 个请求试探
})
// 极简 LRU：Map 保持插入顺序，超限删最老的
const cache = new Map();
const CACHE_MAX = 50;
function cacheSet(key, value) {
    if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
    cache.set(key, value);
}
function cacheGet(key) {
    return cache.get(key);
}
app.get('/api/todos', auth, async (req, res) => {
    try {
        const list = await todosBreaker.execute(async () => {
            const r = await fetchWithTimeout(
                'https://jsonplaceholder.typicode.com/todos?_limit=5', 
                {}, 
                2000 // 上游超时 2s
            );
            if (!r.ok) throw new Error(`Upstream ${r.status}`);
            return r.json();
        });
        const items = list.map(t => ({id: t.id, text: t.title, done: t.completed}));
        cacheSet('todos', items);// 成功才写缓存
        // BFF 的价值就在这里：前端只拿它需要的字段
        res.json({
            owner: req.user.username,
            items,
            stale: false,
            source: 'upstream',
        })
    } catch(err) {
        console.error('[BFF /todos]', err.message);
        // 降级 1：有缓存 → 返回 stale 数据，前端局部提示
        const cached = cacheGet('todos');
        if (cached) {
            return res.json({
                owner: req.user.username,
                items: cached,
                stale: true,
                source: 'cache',
                message: '上游暂不可用，展示缓存数据'
            })
        }
        // 降级 2：无缓存 → 503，前端显示"服务暂不可用"
        // res.status(503).json({message: '服务暂不可用，请稍后重试'});
        const e = appErr(CODES.UPSTREAM_DOWN);
        res.status(e.http).json({ code: e.code, message: e.message, traceId: req.traceId, data: null });
    }
})
/* ============ 4. 模拟上游大模型接口（真实场景这里是 fetch OpenAI） ============ */
async function* mockUpstreamStream(prompt) {
    const reply = 
        `你问的是「${prompt}」。这是模拟大模型逐字流式输出的效果。` +
        `真实项目里我会把这段替换成调用大模型 stream API，` +
        `由 BFF 做 token 鉴权、限流和敏感词过滤，再把 delta 透传给前端。`;

    let i = 0;
    while (i < reply.length) {
        // 模拟上游按 3-5 字一个 chunk 返回（真实大模型按 token/chunk，不是逐字）
        const size = 3+Math.floor(Math.random()*3);
        const delta = reply.slice(i, i+size);
        i+=size;
        // 模拟上游网络延迟
        await new Promise(r => setTimeout(r, 150+Math.random()*150));
        yield delta;
    }
}

/* =========================================================
 * 5. SSE 流式输出，BFF 只做透传
 *    注意：EventSource 不能自定义 header，token 走 query
 * =======================================================*/
app.get('/api/stream', async (req, res) => {
    const { token, prompt = '你好'} = req.query;
    if (!token) {
        const e0 = appErr(CODES.NO_TOKEN);
        return res.status(e0.http).json({
            code: e0.code,
            message: e0.message,
            traceId: req.traceId,
            data: null,
        })
    }
    try {
        jwt.verify(token, SECRET);
    } catch (e) {
        const spec = e.name === 'TokenExpiredError' ? CODES.TOKEN_EXPIRED : CODES.BAD_SIGN;
        const eb = appErr(spec);
        return res.status(eb.http).json({
            code: eb.code,
            message: eb.message,
            traceId: req.traceId,
            data: null,
        })
    }

    // SSE 三件套响应头
    res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no', // nginx 反代时必须，否则会被缓冲
    });
    res.flushHeaders?.();

    try {
        // // 真实场景：这里换成 OpenAI / 通义 / 文心的 stream 接口
        // const upstream = await fetch('https://api.llm.com/v1/chat/completions', {
        //   method: 'POST',
        //   headers: { Authorization: `Bearer ${LLM_KEY}` },
        //   body: JSON.stringify({ model: 'xxx', messages: [...], stream: true }),
        // });
        // const reader = upstream.body.getReader();
        for await (const delta of mockUpstreamStream(prompt)) {
            if (req.destroyed) break; // 客户端断开，停止推
            // BFF 可以在这里做敏感词过滤、限流计数
            res.write(`data: ${JSON.stringify({delta})}\n\n`);
        }
        res.write('event: done\ndata: [DONE]\n\n');
    } catch(err) {
        res.write(`event: error\ndata: ${JSON.stringify({ message: '上游异常' })}\n\n`);
    } finally {
        res.end();
    }
})

app.use((req, res, next) => next(appErr(CODES.NOT_FOUND)));
app.use((err, req, res, next) => {
    const e = err && err.code !== undefined ? err : CODES.INTERNAL;
    res.status(e.http).json({
        code: e.code,
        message: err.message || e.message,
        traceId: req.traceId,
        data: null,
    });
});


app.listen(PORT, () => {
    console.log(`BFF running at http://localhost:${PORT}`);
})

