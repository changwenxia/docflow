const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const pinoHttp = require('pino-http');
const logger = require('./lib/logger');
const {PORT, CORS_ORIGIN} = require('./config');
const {notFound, errorHandler} = require('./middleware/error');

const httpLogger = pinoHttp({
    logger,
    genReqId: (req, res) => {
        const id = req.headers['x-request-id'] || crypto.randomUUID();
        res.setHeader('x-request-id', id);
        return id;
    },
    serializers: {
        req: req => ({id: req.id,method: req.method, path: req.url.split('?')[0]}),
        res: res => ({statusCode: res.statusCode}),
    },
    autoLogging: {
        ignore: req => req.url === '/health',
    }
});


const app = express();

app.use(cors({origin: CORS_ORIGIN}));
app.use(require('compression')());
app.use(httpLogger);

app.use(express.json({ limit: '2mb' }));

app.use((req, res, next) => {
    req.traceId = req.id;
    next();
})

app.use('/api', require('./routes/auth'));
app.use('/api', require('./routes/todo'));
app.use('/api', require('./routes/stream'));
app.use('/api', require('./routes/home'));
app.use('/api', require('./routes/interview'));
app.use('/api', require('./routes/leetcode'));
app.use('/internal', require('./routes/internal'));

app.use(notFound);
app.use(errorHandler);


// 启动前建表
// 为什么包成自执行函数：`ensureTable` 是 async，但 `app.listen` 是同步调用。不包的话表还没建好服务就起来了，第一个请求会撞空表。包一层就能先 await 建表、再 listen。
(async () => {
    const PORT = require('./config').PORT;
    try {
        await require('./lib/db').ensureTable();
        console.log('MySQL 表已就绪');
    } catch (e) {
        // 为什么建表失败还继续启动：开发环境里 MySQL 没起来也要能起服务（其他接口不依赖库）。生产环境应该直接退出，
        console.error('MySQL 初始化失败:', e.message);
    }
    app.listen(PORT, () => console.log(`BFF running on http://localhost:${PORT}`));
})();