const express = require('express');
const {fetchWithTimeout} = require('../lib/fetchWithTimeout');
const auth = require('../middleware/auth');
const rateLimit = require('../middleware/rateLimit');
const { appErr, CODES } = require('../lib/errors');

const router = express.Router();
const BASE = 'http://localhost:3000/internal';
const TIMEOUT = 2000;

function callInternal(path) {
    return fetchWithTimeout(`${BASE}${path}`, {}, TIMEOUT)
        .then(r => {
            if (!r.ok) throw new Error(`${path} ${r.status}`);
            return r.json();
        })
}

router.get('/home', auth, rateLimit, async (req, res, next) => {
    const [shopR, orderR] = await Promise.allSettled([
        callInternal(`/shop${req.query.shop || ''}`),
        callInternal(`/order${req.query.order || ''}`)
    ])

    const degraded = [];
    let shop = null;
    let order = null;

    if (shopR.status === 'fulfilled') {
        const v = shopR.value;
        shop = {id: v.shopId, name: v.shopName, packageName: v.packageName, price: v.price, stock: v.stock};
    } else  {
        degraded.push('shop');
        req.log.warn({downstream: 'shop', reason: String(shopR.reason)}, 'downstream failed');
    }

    if (orderR.status === 'fulfilled') {
        const v = orderR.value;
        order = { no: v.orderNo, status: v.status };
    } else  {
        degraded.push('order');
        req.log.warn({downstream: 'order', reason: String(orderR.reason)}, 'downstream failed');

    }

    if (!shop && !order) {
        return next(appErr(CODES.UPSTREAM_DOWN));
    }
    res.json({
        code: 0,
        message: degraded.length ? '部分数据暂不可用' : 'ok',
        traceId: req.traceId,
        data: { shop, order,degraded, degradedCount: degraded.length },
    })
})

module.exports = router;