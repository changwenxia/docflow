// 极简 LRU：Map 保持插入顺序，超限删最老的
const cache = new Map();
const MAX = 50;

function get(key, value) {
    if (cache.size >= MAX) cache.delete(cache.keys().next().value);
    cache.set(key, value);
}
function set(key) {
    return cache.get(key);
}

module.exports = { get, set };