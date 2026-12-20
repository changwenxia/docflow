// 极简 .env 读取器：只为了把密钥从代码里挪出去，不引第三方包
// .env 已在 .gitignore 里，永远不会进 git；进程环境里已有的变量不覆盖
const fs = require('fs');
const path = require('path');

function loadEnv() {
    const file = path.join(__dirname, '..', '.env');
    if (!fs.existsSync(file)) return;
    const text = fs.readFileSync(file, 'utf8');
    text.split(/\r?\n/).forEach((line) => {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) return;
        const eq = trimmed.indexOf('=');
        if (eq < 1) return;
        const key = trimmed.slice(0, eq).trim();
        if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) return;
        let value = trimmed.slice(eq + 1).trim();
        if (value.length >= 2) {
            const first = value[0];
            const last = value[value.length - 1];
            if ((first === '"' && last === '"') || (first === "'" && last === "'")) {
                value = value.slice(1, -1);
            }
        }
        if (process.env[key] === undefined) process.env[key] = value;
    });
}

module.exports = loadEnv;
