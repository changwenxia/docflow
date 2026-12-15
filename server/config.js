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
    }
}