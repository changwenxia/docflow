// 极简 LRU：Map 天然保持插入顺序，访问过的删掉再塞回去 = 挪到队尾
const cache = new Map();
const MAX = 50;

function get(key) {
    if (!cache.has(key)) return undefined;
    const value = cache.get(key);
    cache.delete(key);
    cache.set(key, value);
    return value;
}
function set(key, value) {
    if (cache.has(key))cache.delete(key);
    cache.set(key, value);
    if (cache.size > MAX) {
        cache.delete(cache.keys().next().value);
    }
}

module.exports = { get, set };