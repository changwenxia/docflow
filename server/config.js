module.exports = {
    PORT: 3000,
    SECRET: 'dev-secret-change-in-prod',
    CORS_ORIGIN: ['http://localhost:5173', 'http://localhost:5174'],
    MYSQL: {
        host: "127.0.0.1",
        port: 3306,
        user: 'root',
        password: "",
        database: "interview",
    },
    // 力扣中文站登录态：浏览器 F12 → Application → Cookies → leetcode.cn，
    // 把 LEETCODE_SESSION 和 csrftoken 两个值按 `LEETCODE_SESSION=xxx; csrftoken=yyy` 拼成一行粘到下面。
    // 重新登录会失效，报「cookie 过期」时回来重新粘一次。
    LEETCODE: {
        COOKIE: '',
    }
}