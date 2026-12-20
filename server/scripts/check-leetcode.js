// 力扣登录态体检：只看状态，不打印任何 cookie 值
// 用法：cd server && node scripts/check-leetcode.js
const {LEETCODE} = require('../config');

const cookie = (LEETCODE && LEETCODE.COOKIE) || '';
const keys = cookie
    .split(';')
    .map((s) => s.trim().split('=')[0])
    .filter(Boolean);

console.log('--- cookie 形态 ---');
console.log('长度:', cookie.length);
console.log('键名:', keys.join(', ') || '(空)');
console.log('有 LEETCODE_SESSION:', cookie.includes('LEETCODE_SESSION='));
console.log('有 csrftoken:', cookie.includes('csrftoken='));
console.log('带 Cookie: 前缀:', /^\s*Cookie\s*:/i.test(cookie));
console.log('含换行:', /\n|\r/.test(cookie));
console.log('首尾引号:', JSON.stringify(cookie.slice(0, 1)), JSON.stringify(cookie.slice(-1)));

const headers = {
    'Content-Type': 'application/json',
    Referer: 'https://leetcode.cn/problemset/',
    Origin: 'https://leetcode.cn',
    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
    Cookie: cookie,
};
const csrf = cookie.match(/csrftoken=([^;]+)/);
if (csrf) headers['x-csrftoken'] = csrf[1];

async function gql(query, variables) {
    const res = await fetch('https://leetcode.cn/graphql/', {
        method: 'POST',
        headers,
        body: JSON.stringify({query, variables}),
        signal: AbortSignal.timeout(15000),
    });
    const text = await res.text();
    let json = null;
    try {
        json = JSON.parse(text);
    } catch {
        return {status: res.status, raw: text.slice(0, 200)};
    }
    return {status: res.status, json};
}

(async () => {
    console.log('\n--- 登录态 ---');
    const me = await gql('query{globalData{userStatus{isSignedIn username}}}', {});
    console.log(JSON.stringify(me.json || me.raw, null, 2).slice(0, 600));

    console.log('\n--- 第一页状态分布 ---');
    const list = await gql(
        'query q($limit:Int,$skip:Int){problemsetQuestionList(limit:$limit,skip:$skip){questions{frontendQuestionId status}}}',
        {limit: 100, skip: 0},
    );
    const qs = (((list.json || {}).data || {}).problemsetQuestionList || {}).questions || [];
    const dist = {};
    qs.forEach((q) => {
        dist[q.status] = (dist[q.status] || 0) + 1;
    });
    console.log('条数:', qs.length, '状态分布:', JSON.stringify(dist));
    if (list.json && list.json.errors) console.log('报错:', JSON.stringify(list.json.errors).slice(0, 300));
})().catch((e) => console.error('跑挂了:', e.message));
