const fs = require('fs');
const path = require('path');
const { pool, ensureTable } = require('../lib/db');

const SRC = path.resolve(__dirname, '../../src/data/interview-content.json');

async function main(params) {
    const raw = JSON.parse(fs.readFileSync(SRC, 'utf8'));
    if (!raw.title || !Array.isArray(raw.groups)) {
        throw new Error('题库格式不对，缺title或groups');
    }
    await ensureTable();

    const [row] = await pool.execute('SELECT version FROM interview_doc WHERE id = ?', ['default']);
    const current = row.length ? row[0].version : 0;

    await pool.execute(
        `INSERT INTO interview_doc (id, title, payload, version) 
         VALUES (?, ?, ?, ?) AS new
         ON DUPLICATE KEY UPDATE
         title = new.title,
         payload = new.payload,
         version = new.version
        `,
        ['default', raw.title, JSON.stringify({title: raw.title, groups:raw.groups}), current + 1],
    );
    const 题数 = raw.groups.reduce((n, g) => n + ((g.blocks && g.blocks.length) || 0), 0);
    console.log(`导入完成：${raw.groups.length}组 / ${题数}题, version=${current+1}`);
    await pool.end();
}

main().catch(e => {
    console.error('导入失败:', e.message);
    process.exit(1)
})