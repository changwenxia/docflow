const Redis = require('ioredis');

const redis = new Redis({
    host: '127.0.0.1',
    port: 6379,
    maxRetriesPerRequest: 2,
    retryStrategy: times => Math.min(times * 100, 2000)
});

redis.on('error', e => console.error('[redis]', e.message));
module.exports = redis;