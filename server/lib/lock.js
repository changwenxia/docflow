const crypto = require('crypto');
const redis = require('./redis');

async function acquire(key, ttlMs = 5000) {
    const token = crypto.randomUUID();
    const ok = await redis.set(key, token, 'PX', ttlMs, 'NX');
    return ok === 'OK' ? token : null;
}

async function release(key, token) {
    const script = `
        if redis.call('GET', KEYS[1]) == ARGV[1] then
           return redis.call('DEL', KEYS[1])
        else 
            return 0
        end`;
    await redis.eval(script, 1, key, token);
}

module.exports = {acquire, release};