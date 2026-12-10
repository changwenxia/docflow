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
app.use(httpLogger);

app.use(express.json());

app.use((req, res, next) => {
    req.traceId = req.id;
    next();
})

app.use('/api', require('./routes/auth'));
app.use('/api', require('./routes/todo'));
app.use('/api', require('./routes/stream'));
app.use('/api', require('./routes/home'));
app.use('/internal', require('./routes/internal'));

app.use(notFound);
app.use(errorHandler);


app.listen(PORT, () => console.log(`BFF running on http://localhost:${PORT}`));