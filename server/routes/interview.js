const express = require("express");
const { pool, ensureTable } = require('../lib/db');
const { CODES, appErr } = require('../lib/errors');

const router = express.Router();
const DOC_ID="default";

function parsePayload(p) {
    return typeof p === 'string' ? JSON.parse(p) : p;
}

router.get("/interview", async (req, res, next) => {
    try {
        await ensureTable();
        const [rows] = await pool.execute(
            'SELECT title, payload, version, updated_at FROM interview_doc WHERE id = ?', [DOC_ID],
        )
        if (!rows.length) {
            return res.json({code: 0, message: "ok", traceId: req.traceId, data: null});
        }
        const doc = parsePayload(rows[0].payload);
        res.json({
            code: 0,
            message: "ok",
            traceId: req.traceId,
            data: {
                title: rows[0].title,
                groups: doc.groups,
                version:rows[0].version,
                updated_at:rows[0].updated_at
            }
        });
    } catch (error) {
        next(error);
    }
});

router.put('/interview', async (req, res, next) => {
    const {title, groups, baseVersion} = req.body || {};
    if (!title || !Array.isArray(groups)) {
        return next(appErr(CODES.BAD_PARAM));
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
        conn.release();
    }
})

module.exports = router;