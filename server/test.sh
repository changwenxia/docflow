#!/usr/bin/env bash

# 登录获取token
TOKEN=$(
    curl -s -X POST "http://localhost:3000/api/login" \
        -H 'Content-Type: application/json' \
        -d '{"username":"admin","password":"123456"}' \
        | python3 -c 'import sys,json;print(json.load(sys.stdin)["data"]["token"])'
)

echo 'token 获取成功'

# 请求sse流式接口
curl -s -N -G "http://localhost:3000/api/stream" \
 --data-urlencode "token=$TOKEN" \
 --data-urlencode "prompt=你好" \
 --max-time 10 \
  | python3 -c "
import sys, time
t0 = time.time()
for line in sys.stdin:
    if line.strip().startswith('data:'):
        print(f'{time.time()-t0:.3f}s  {line.strip()[:50]}')
"
 