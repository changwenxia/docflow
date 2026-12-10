const CODES = {
    NO_TOKEN:      { code: 10001, http: 401, message: '未登录' },
    BAD_SIGN:      { code: 10002, http: 401, message: 'token 签名无效' },
    TOKEN_EXPIRED: { code: 10003, http: 401, message: 'token 已过期' },
    BAD_PARAM:     { code: 10004, http: 400, message: '参数错误' },
    NOT_FOUND:     { code: 10005, http: 404, message: '资源不存在' },
    UPSTREAM_DOWN: { code: 20001, http: 503, message: '上游暂不可用' },
    RATE_LIMITED:  { code: 40001, http: 429, message: '请求过于频繁' },
    INTERNAL:      { code: 50000, http: 500, message: '服务异常' },
};
function appErr(spec, extra) {
  return Object.assign(new Error(spec.message), spec, extra);
}
module.exports = { CODES, appErr };