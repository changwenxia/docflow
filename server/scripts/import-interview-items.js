const fs = require('fs');
const path = require('path');
const { pool, ensureTable } = require('../lib/db');

const DOC_ID = 'default';
const SRC = path.join(__dirname, '../../src/data/interview-content.json');

(async () => {
    await ensureTable();
    const doc = JSON.parse(fs.readFileSync(SRC, 'utf8'));

    const rows = [];
    let sortNo = 0;
    for (const g of doc.groups) {
        for (const b of g.blocks) {
            rows.push([DOC_ID, g.id, g.title, b.id, b.title, b.html, ++sortNo]);
        }
    }

    // 先清后灌，保证可重复执行
    await pool.query('DELETE FROM interview_item WHERE doc_id = ?', [DOC_ID]);

    // 分批插入：MySQL 单条语句有大小限制，50 条一批最稳
    const CHUNK = 50;
    for (let i = 0; i < rows.length; i += CHUNK) {
        const chunk = rows.slice(i, i + CHUNK);
        await pool.query(
            'INSERT INTO interview_item (doc_id, group_id, group_title, block_id, title, html, sort_no) VALUES ?',
            [chunk],
        );
    }

    console.log(`导入完成: ${rows.length} 条`);
    process.exit(0);
})();
