const jwt = require('jsonwebtoken');
const {CODES, appErr} = require('../lib/errors');
const {SECRET} = require('../config');

module.exports = function auth(req, res, next) {
    const parts = (req.headers.authorization || '').split(' ');
    const token = parts[0]?.toLowerCase() === 'bearer' ? parts[1] : null;
    if (!token) return next(appErr(CODES.NO_TOKEN));
    try {
        req.user = jwt.verify(token, SECRET);
        next();
    } catch (error) {
        const spec = error.name === 'TokenExpiredError' ? CODES.TOKEN_EXPIRED : CODES.BAD_SIGN;
        next(appErr(spec));
    }
}