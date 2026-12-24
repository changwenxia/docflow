# DocFlow — 在线文档与流式问答全栈服务

围绕长文档在线编辑与自动保存场景的全栈项目：**前端 SPA → Node BFF → MySQL / Redis → Go 聚合服务**，重点处理自动保存的并发冲突、上游不稳定时的降级、缓存一致性三个工程问题。

> 个人项目，独立完成。开发自 2026.10 起步，2026.12 初始化 git 仓库并整理开源。

## 架构

```text
浏览器
  React 19 + TypeScript + Vite + Zustand + TanStack Query + axios（Bearer / 401 处理）
        │ HTTP / SSE
        ▼
Node BFF（Express :3000）
  ├─ 统一响应 { code, message, traceId, data } + 错误码 + pino 日志（traceId 串联、字段脱敏）
  ├─ JWT 鉴权；限流：内存滑动窗口（按用户/IP）+ Redis 固定窗口
  ├─ 熔断器（3 次失败 → OPEN 10s → HALF_OPEN 探测）+ LRU 降级缓存（stale 标记）
  ├─ Promise.allSettled 接口聚合，支持部分降级
  ├─ SSE 流式输出（15s 心跳 / 断连中止）
  └─ MySQL（mysql2 连接池、事务、SELECT ... FOR UPDATE）+ Redis（缓存、single-flight、分布式锁）
        ▲
Go 服务（聚合 / 重写实现，均调用 Node 的 /internal/*）
  server-go(:3004)  net/http + JWT 鉴权 + 按 IP 限流 + 结构化日志 + 优雅退出 + Dockerfile
  server-gin(:3002) Gin 版        server-rewrite(:3003)  net/http 重写版
```

## 功能

- **文档编辑**：分组 / block 拖拽排序、目录大纲、格式工具条、防抖自动保存；保存带 `baseVersion`，版本冲突返回 409 后从服务端重新加载。
- **流式输出**：SSE 分块推送，心跳保活，客户端断开时中止上游。
- **外部数据源同步**：以 LeetCode 的 GraphQL 接口为例，分页拉取（最多 14 页 × 100 条、4 路并发）、5 分钟内存缓存、请求去重，凭证通过 `.env` 注入且日志脱敏。
- **BFF 服务治理**：JWT 鉴权、两级限流、熔断降级、聚合接口部分降级、ETag / Cache-Control。
- **Go 服务**：并发扇出 + context 单次调用超时控制，作为 BFF 聚合层的另一种实现。

## 快速开始

环境：Node.js 18+；MySQL（库名 `interview`，默认 `root` 空密码，连接失败只记日志不阻塞启动）；Redis（默认 `127.0.0.1:6379`，故障时降级）。

```bash
# 前端
npm install
npm run setup:data    # 首次生成示例数据（predev / prebuild 会自动执行）
npm run dev           # http://localhost:5173

# Node BFF
cd server
npm install
cp .env.example .env  # 可选：填 LEETCODE_COOKIE 才启用进度同步
npm run dev           # http://localhost:3000

# Go 服务（按需，需先启动 Node BFF）
cd server-go && go run .          # :3004
cd server-gin && go run .         # :3002
cd server-rewrite && go run .     # :3003
```

演示账号：`admin` / `123456`（`POST /api/login` 返回 JWT）。

### 数据文件说明

`src/data/interview-content.json` 与 `src/data/leetcode-content.json` 是本地数据文件，已写入 `.gitignore`，仓库只提交脱敏的 `*.example.json`。`npm run setup:data` 会在文件不存在时从示例文件复制，不会覆盖已有本地内容。

## 主要接口

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/api/login` | 登录，返回 JWT |
| GET | `/api/interview` | 获取文档（Redis 缓存 + ETag） |
| GET | `/api/interview/toc` | 仅目录 |
| GET | `/api/interview/items?page=&pageSize=` | 预处理语句分页 |
| PUT | `/api/interview/save` | 保存文档：分布式锁 + 事务内版本校验，冲突返回 409 |
| GET | `/api/stream` | SSE 流式输出 |
| GET | `/api/home` | 聚合接口，`Promise.allSettled` 部分降级 |
| GET | `/api/todos` | 演示：鉴权 + 限流 + 熔断 + LRU 降级 |
| GET | `/api/leetcode/solved` | 外部数据源同步示例（GraphQL 分页 + 缓存去重） |

统一响应格式：`{ code, message, traceId, data }`，`traceId` 由 `x-request-id` 透传或自动生成。

## 设计取舍

1. **自动保存的并发冲突**：前端防抖 + `baseVersion` 乐观并发；服务端用 Redis 分布式锁（`SET NX PX` + Lua 比较删除）串行化写操作，事务内 `SELECT ... FOR UPDATE` 再次校验版本，冲突返回 409 让客户端重载，避免静默覆盖。
2. **上游故障不雪崩**：熔断器 3 次失败进入 OPEN，10s 后 HALF_OPEN 探测；失败时回退 LRU 缓存并标记 `stale`；聚合接口用 `Promise.allSettled`，单个上游失败只记录在 `degraded` 列表里。
3. **缓存一致性**：读接口缓存加 TTL 抖动防雪崩、空值缓存防穿透、single-flight 重建锁防击穿；配合 ETag / `Cache-Control: private, no-cache` 做协商缓存；写成功主动失效。

## 目录结构

```text
src/          React 前端（pages / store / api / data / components）
server/       Node BFF（routes / middleware / lib / scripts）
server-go/    Go 服务（net/http，JWT、限流、优雅退出、Dockerfile）
server-gin/   Go 服务（Gin 版聚合）
server-rewrite/ Go 服务（net/http 重写版）
scripts/      仓库脚本（setup-data.mjs）
```
