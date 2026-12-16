const express = require("express");
const { pool, ensureTable } = require('../lib/db');
const { CODES, appErr } = require('../lib/errors');
const redis = require('../lib/redis');
const {acquire, release} = require('../lib/lock');
const rateLimitRedis = require('../middleware/rateLimitRedis');


const CACHE_KEY = "interview:doc";

const router = express.Router();
const DOC_ID="default";

function parsePayload(p) {
    return typeof p === 'string' ? JSON.parse(p) : p;
}

router.get("/interview", async (req, res, next) => {
    try {
        await ensureTable();
        // 防止雪崩，redis如果故障降级走库
        let hit = null;
        try {
            hit = await redis.get(CACHE_KEY);
        } catch (error) {
            req.log.warn({err: error}, 'redis down, fallback to mysql');
        }
        if (hit === 'NULL') {
            return res.json({ code: 0, message: 'ok', traceId: req.traceId, data: null, cache: 'hit-null' });
        }
        if (hit) {
            return res.json({
                code: 0,
                message: "ok",
                traceId: req.traceId,
                data: JSON.parse(hit),
                cache: 'hit',
            });
        }
        // 防止击穿，单个热点key失效瞬间，用互斥锁重建
        const rebuildLock = await acquire('lock:rebuild:interview', 3000);
        if (!rebuildLock) {
            // 只放一个请求回源重建，其他请求等 100 毫秒重试读缓存
            await new Promise(r => setTimeout(r, 100));
            const retry = await redis.get(CACHE_KEY);
            if (retry) {
                return res.json({ code: 0, message: 'ok', traceId: req.traceId, data: JSON.parse(retry), cache: 'hit-retry' });
            }
            return res.status(503).json({ code: 20001, message: '服务繁忙，请重试', traceId: req.traceId, data: null });
        }

        try {
            const [rows] = await pool.execute(
                'SELECT title, payload, version, updated_at FROM interview_doc WHERE id = ?', [DOC_ID],
            )
            // 防止缓存穿透，空值缓存
            if (!rows.length) {
                await redis.set(CACHE_KEY, 'NULL', 'EX', 60);
                return res.json({ code: 0, message: 'ok', traceId: req.traceId, data: null, cache: 'miss-null' });
            }
            const doc = parsePayload(rows[0].payload);

            const data = {
                title: rows[0].title,
                groups: doc.groups,
                version:rows[0].version,
                updated_at:rows[0].updated_at
            };
            // 防止雪崩：大量 key 同时失效，或者 Redis 整体挂了
            // 现象一：所有 key 都设了 60 秒 TTL，且是同一时刻批量写入的，那么 60 秒后它们会同时失效，所有请求同时回源。
            // 现象二：Redis 服务直接挂了，所有请求全部落到 MySQL。
            // 解法1:ttl加随机抖动，让每个 key 的过期时间散在 60 到 90 秒之间，就不会同时失效。
            const ttl = 60 + Math.floor(Math.random() * 30);
            await redis.set(CACHE_KEY, JSON.stringify(data), 'EX', ttl);
            res.json({
                code: 0,
                message: "ok",
                traceId: req.traceId,
                data,
                cache: 'miss'
            });
        } finally {
            await release('lock:rebuild:interview', rebuildLock);
        }
    } catch (error) {
        next(error);
    }
});

router.put('/interview/save', rateLimitRedis, async (req, res, next) => {
    const {title, groups, baseVersion} = req.body || {};
    if (!title || !Array.isArray(groups)) {
        return next(appErr(CODES.BAD_PARAM));
    }

    // **位置为什么在 getConnection 之前**：拿连接是稀缺资源，先抢锁再拿连接，抢不到锁就不必占连接。顺序反了会浪费连接池。
    const lockToken = await acquire('lock:interview:write', 5000);
    if (!lockToken) {
        return res.status(429).json({
            code: 40001,
            message: "写入过于频繁，请稍后重试",
            traceId: req.traceId,
            data: null,
        }) 
    }
    // 仅用于本地演示锁竞争：SLOW_WRITE=1 启动时，让每个写请求持锁 300ms
    if (process.env.SLOW_WRITE) {
        await new Promise((r) => setTimeout(r, 300));
    }

    const conn = await pool.getConnection();
    try {
        await ensureTable();
        await conn.beginTransaction();
        const [rows] = await conn.execute(
            "SELECT version FROM interview_doc WHERE id = ? FOR UPDATE", [DOC_ID],
        );
        const current = rows.length ? rows[0].version : 0;
        if (baseVersion != null && Number(baseVersion) != current) {
            await conn.rollback();
            return res.status(409).json({
                code: 40900,
                message: "版本冲突，请先拉取最新数据",
                traceId: req.traceId,
                data: {
                    version: current,
                }
            })
        }

        const nextVersion = current  +1;
        await conn.execute(
            `INSERT INTO interview_doc (id, title, payload, version)
            VALUES (?,?, ?, ?) AS new
            ON DUPLICATE KEY UPDATE
                title = new.title,
                payload = new.payload,
                version = new.version`,
            [DOC_ID, title, JSON.stringify({title, groups}), nextVersion], 
        );
        await conn.commit();
        await redis.del(CACHE_KEY);
        res.json({
            code: 0,
            message: "ok",
            traceId: req.traceId,
            data: {
                version: nextVersion,
            }
        });
    } catch (error) {
        try {
            await conn.rollback();
        } catch (_) {/* 事务已结束 */{}}
        next(error);
    } finally {
        if (lockToken) await release('lock:interview:write', lockToken);
        conn.release();
    }
})

module.exports = router;