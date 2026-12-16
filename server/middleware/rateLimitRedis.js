const redis = require('../lib/redis');

const LIMIT = 10;

module.exports = async function rateLimitRedis(req, res, next) {
    try {
        const windowKey = `rl:interview:${Math.floor(Date.now() / 1000)}`;
        const n = await redis.incr(windowKey);
        // if (n === 1)才设过期
        if (n === 1) {
            await redis.expire(windowKey, 1);
        }
        if (n > LIMIT) {
            return res.status(429).json({
                code: 40001,
                message: "请求过于频繁",
                traceId: req.traceId,
                data: null,
            })
        }
        // 告诉客户端还剩几次
        res.setHeader('X-RateLimit-Remaining', String(Math.max(0, LIMIT - n)));
        next();
    } catch (error) {
        next(error)
    }
}