const { CODES, appErr } = require('../lib/errors');
function notFound(req, res, next) {
    const err = appErr(CODES.NOT_FOUND);
    next(err);
}

function errorHandler(err, req, res, next) {
    const e = err && err.code !== undefined ? err : CODES.INTERNAL;
    res.status(e.http).json({
        code: e.code,
        message: err.message || e.message,
        traceId: req.traceId,
        data: null,
    })
}

module.exports = {notFound, errorHandler};