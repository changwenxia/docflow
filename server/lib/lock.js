const crypto = require('crypto');
const redis = require('./redis');

// 分布式锁，五秒超时，用 SET key token NX PX 一条命令做的，设成功的同时带上过期，拿到一个随机 token。
async function acquire(key, ttlMs = 5000) {
    const token = crypto.randomUUID();
    const ok = await redis.set(key, token, 'PX', ttlMs, 'NX');
    return ok === 'OK' ? token : null;
}

// 写完用 Lua 脚本删锁，脚本里先比对现在存的是不是我这个 token，是才删
// 为什么不能直接删：万一我这次执行超时了、锁自动过期了、别人抢到了，我这一删删掉的是别人的锁。别人以为锁还在自己手上，实际没了，两个请求同时改数据，锁就白加了。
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