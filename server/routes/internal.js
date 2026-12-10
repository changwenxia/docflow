const express = require('express');
const router = express.Router();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const randomDelay = () => 100 + Math.floor(Math.random() * 500); // 100~500ms

router.get('/shop', async (req, res) => {
    await sleep(req.query.slow === '1' ? 5000 : randomDelay());
    if (req.query.fail === '1') {
        return res.status(500).json({ message: 'shop服务抖动' });
    }
    res.json({
        shopId: 1001,
        shopName: '望京烤鱼',
        packageName: '双人餐',
        price: 128,
        stock: 37,
        cover: 'https://example.com/cover.jpg',
        businessHours: '10:00-22:00',
        tags: ['川菜', '烤鱼'],
    });
});

router.get('/order', async (req, res) => {
    await sleep(req.query.slow === '1' ? 5000 : randomDelay());
    if (req.query.fail === '1') {
        return res.status(500).json({ message: 'order服务抖动' });
    }
    res.json({
        orderNo: 'E20261210001',
        status: 'PAID',
        amount: 128,
        payTime: '2026-12-10 13:20:00',
        userId: 1,
        channel: 'WECHAT',
    });
})

module.exports = router;