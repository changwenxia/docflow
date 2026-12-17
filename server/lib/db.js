const mysql = require('mysql2/promise');
const {MYSQL} = require("../config");

const pool = mysql.createPool({
    host: MYSQL.host,
    port: MYSQL.port,
    user: MYSQL.user,
    password: MYSQL.password,
    database: MYSQL.database,
    charset: 'utf8mb4_unicode_ci', // utf8mb4 才能存 emoji 和生僻字，老的 utf8 三字节存不了。
    waitForConnections: true, // 池满时请求排队等，不报错
    connectionLimit: 10, // 池里最多 10 条连接，超出排队
    queueLimit: 0, // 排队队列不设上限
})

const DDL = `
CREATE TABLE IF NOT EXISTS interview_doc (
    id              VARCHAR(64)  NOT NULL PRIMARY KEY,
    title           VARCHAR(255) NOT NULL,
    payload         JSON         NOT NULL,
    version         INT          NOT NULL DEFAULT 1,
    updated_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`;

const DDL_ITEM = `
    CREATE TABLE IF NOT EXISTS interview_item (
        id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        doc_id      VARCHAR(64)  NOT NULL,
        group_id    VARCHAR(64)  NOT NULL,
        group_title VARCHAR(255) NOT NULL,
        block_id    VARCHAR(64)  NOT NULL,
        title       VARCHAR(255) NOT NULL,
        html        MEDIUMTEXT   NOT NULL,
        sort_no     INT          NOT NULL,
        created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uk_doc_block (doc_id, block_id),
        KEY idx_doc_sort (doc_id, sort_no)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`;


let tableReady = false;
async function ensureTable() {
    if (tableReady) return;
    await pool.execute(DDL);
    await pool.execute(DDL_ITEM);
    tableReady = true;
}

module.exports = {
    pool,
    ensureTable,
}