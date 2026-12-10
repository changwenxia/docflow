const {CODES, appErr} = require('../lib/errors');

const bucket = new Map();
const WINDOW_MS = 60*1000;
const MAX = 30;
const MAX_KEYS = 5000;

module.exports = function rateLimit(req, res, next) {
    const key = req.user?.id ? `u:${req.user.id}` : `ip:${req.ip}`;
    const now = Date.now();

    const arr = (bucket.get(key) || []).filter(t => now - t < WINDOW_MS);
    if (arr.length >= MAX) {
        return next(appErr(CODES.RATE_LIMITED));
    }
    arr.push(now);
    bucket.set(key, arr);

    if (bucket.size > MAX_KEYS) bucket.clear(); // 防止内存占用过大
    next();
}