#!/usr/bin/env bash
set -e
RESP=$(
    curl -s -X POST "http://localhost:3000/api/login" \
        -H 'Content-Type: application/json' \
        -d '{"username":"admin","password":"123456"}'
)

TOKEN=$(echo "$RESP" | python3 -c 
    'import sys,json;d=json.load(sys.stdin);print(d.get("token")  or d.get("data", {}).get("token", ""))
')

echo $TOKEN