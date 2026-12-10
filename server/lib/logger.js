const path = require('path');
const fs = require('fs');
const pino = require('pino');

const LOG_DIR = path.join(__dirname, '..', 'logs');
if (!fs.existsSync(LOG_DIR)) fs.mkdirSync(LOG_DIR, { recursive: true });

const isProd = process.env.NODE_ENV === 'production';

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  base: { app: 'todo-bff' },
  timestamp: pino.stdTimeFunctions.isoTime, // isoTime时间格式
  redact: { // 脱敏
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'req.query.token',
      '*.token',
      '*.password',
    ],
    censor: '***',
  },
}, isProd
  ? pino.destination(1)
  : pino.destination({ // 输出目标
      dest: path.join(LOG_DIR, 'app.log'),
      sync: false,
      mkdir: true,
    }));

module.exports = logger;
