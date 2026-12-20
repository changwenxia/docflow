const express = require('express');
const router = express.Router();
const {LEETCODE} = require('../config');
const logger = require('../lib/logger');

// 力扣中文站前端自己用的那个 GraphQL 口，带登录态就能拿到每道题的 status
const ENDPOINT = 'https://leetcode.cn/graphql/';
const LIMIT = 100;
// 题库按题号升序返回，热题 100 里最大题号是 1143，14 页（约 1400 题号）足够覆盖，
// 全量是 4500+ 题（46 页），没必要为了 100 道题去打满
const PAGES = 14;
const CACHE_MS = 5 * 60 * 1000;

const QUERY = `query q($limit:Int,$skip:Int){problemsetQuestionList(limit:$limit,skip:$skip){questions{frontendQuestionId status titleSlug}}}`;

let cache = {at: 0, payload: null};
let inflight = null;

function buildHeaders() {
    const cookie = (LEETCODE && LEETCODE.COOKIE) || '';
    const headers = {
        'Content-Type': 'application/json',
        Referer: 'https://leetcode.cn/problemset/',
        Origin: 'https://leetcode.cn',
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
    };
    if (cookie) headers.Cookie = cookie;
    // 力扣的写接口要校验 csrftoken，读接口通常不校验，但带上更稳
    const csrf = cookie.match(/csrftoken=([^;]+)/);
    if (csrf) headers['x-csrftoken'] = csrf[1];
    return headers;
}

async function fetchPage(skip) {
    const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify({query: QUERY, variables: {limit: LIMIT, skip}}),
        signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`力扣接口返回 ${res.status}`);
    const json = await res.json();
    if (json.errors && json.errors.length) {
        throw new Error(json.errors[0].message || '力扣接口报错');
    }
    const node = json.data && json.data.problemsetQuestionList;
    return (node && node.questions) || [];
}

async function fetchAll() {
    const rows = new Map();
    let cursor = 0;
    // 4 路并发，14 页大概 1 秒多；next 的递增是同步的，单线程下不会抢
    const worker = async () => {
        while (cursor < PAGES) {
            const skip = cursor * LIMIT;
            cursor += 1;
            const list = await fetchPage(skip);
            if (!list.length) return;
            list.forEach((q) => rows.set(String(q.frontendQuestionId), q.status));
        }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    return rows;
}

async function loadSolved() {
    if (cache.payload && Date.now() - cache.at < CACHE_MS) return cache.payload;
    if (inflight) return inflight;

    inflight = fetchAll()
        .then((rows) => {
            const solved = [];
            const attempted = [];
            for (const [id, status] of rows) {
                const no = Number(id);
                if (!Number.isFinite(no)) continue;
                // 中文站返回的是 AC，国际站历史上用 SOLVED，两个都认
                if (status === 'AC' || status === 'SOLVED') solved.push(no);
                else if (status === 'TRIED' || status === 'ATTEMPTED') attempted.push(no);
            }
            solved.sort((a, b) => a - b);
            attempted.sort((a, b) => a - b);
            const payload = {solved, attempted, scanned: rows.size, fetchedAt: Date.now()};
            cache = {at: Date.now(), payload};
            logger.info({scanned: rows.size, solved: solved.length}, '力扣进度拉取完成');
            return payload;
        })
        .catch((err) => {
            logger.error({err: err.message}, '力扣进度拉取失败');
            throw err;
        })
        .finally(() => {
            inflight = null;
        });

    return inflight;
}

router.get('/leetcode/solved', async (req, res, next) => {
    const cookie = (LEETCODE && LEETCODE.COOKIE) || '';
    if (!cookie.trim()) {
        return res.status(400).json({
            code: 1,
            message: '还没配登录态：打开 server/config.js，把 LEETCODE.COOKIE 换成浏览器里复制的 Cookie',
        });
    }
    if (req.query.refresh) {
        cache = {at: 0, payload: null};
    }

    try {
        const data = await loadSolved();
        const warning = data.solved.length === 0
            ? '一道已通过都没拉到，登录态大概过期了，重新复制一次 Cookie'
            : '';
        res.json({code: 0, data: {...data, warning}});
    } catch (err) {
        // 明确的业务失败，不走全局 errorHandler，方便前端直接展示
        return res.status(502).json({
            code: 1,
            message: `调用力扣失败：${err.message}`,
        });
    }
});

module.exports = router;
