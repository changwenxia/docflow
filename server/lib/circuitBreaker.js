// 熔断器三态：CLOSED（正常）→ 连续失败达阈值 → OPEN（快速失败）→ 冷却时间到 → HALF_OPEN（放一个试探请求）→ 成功回 CLOSED，失败回 OPEN。
class CircuitBreaker {
    constructor({ failureThreshold = 3, resetTimeout = 10000, halfOpenMaxCalls = 1 } = {}) {
        this.failureThreshold = failureThreshold;
        this.resetTimeout = resetTimeout;
        this.halfOpenMaxCalls = halfOpenMaxCalls;

        this.state = 'CLOSE'; // CLOSED | OPEN | HALF_OPEN
        this.failureCount = 0;
        this.nextAttempt = 0; // OPEN 状态下，下次允许试探的时间戳
        this.halfOpenCalls = 0;  // HALF_OPEN 状态下已放行的请求数
    }
    getState() {
        return this.state;
    }
    async execute(fn) {
        // OPEN：冷却未到，直接快速失败
        if (this.state === 'OPEN') {
            if (Date.now() < this.nextAttempt) {
                throw new Error(`Circuit is OPEN, retry after ${this.nextAttempt - Date.now()}ms`);
            }
            // 冷却到了，转 HALF_OPEN
            this.state = 'HALF_OPEN';
            this.halfOpenCalls = 0;
            console.log('[CircuitBreaker] OPEN -> HALF_OPEN');
        }
        // HALF_OPEN：限制放行数量，超了直接失败
        if (this.state === 'HALF_OPEN') {
            if (this.halfOpenCalls >= this.halfOpenMaxCalls) {
                throw new Error('Circuit is HALF_OPEN, probe limit reached');
            }
            this.halfOpenCalls++;
        }
        try {
            const res = await fn();
            this.onSuccess();
            return res;
        } catch(err) {
            this.onFailure();
            throw err;
        }
    }

    onSuccess() {
        this.failureThreshold = 0;
        if (this.state === 'HALF_OPEN') {
            this.state = 'CLOSE';
            console.log('[CircuitBreaker] HALF_OPEN -> CLOSED（上游恢复）');
        }
    }
    onFailure() {
        this.failureCount++;
        if (this.state === 'HALF_OPEN') {
            // 试探失败，立刻回 OPEN，重新计时
            this.state = 'OPEN';
            this.nextAttempt = Date.now() + this.resetTimeout;
            console.log('[CircuitBreaker] HALF_OPEN -> OPEN（试探失败）');
            return;
        }
        if (this.failureCount >= this.failureThreshold) {
            this.state = 'OPEN';
            this.nextAttempt = Date.now() + this.resetTimeout;
            console.log(`[CircuitBreaker] CLOSED -> OPEN（连续失败 ${this.failureCount} 次）`);
        }
    }
}
module.exports = {CircuitBreaker};
