require('./lib/env')();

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
    // 力扣中文站登录态的值不写在代码里：放 server/.env 的 LEETCODE_COOKIE，.env 已被 .gitignore 忽略。
    // 换 cookie 只改 .env，这里永远不用动。重新登录会失效，报「一条都没拉到」就回 .env 重新粘一次。
    LEETCODE: {
        COOKIE: process.env.LEETCODE_COOKIE || '',
    }
}
