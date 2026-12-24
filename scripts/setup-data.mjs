// 首次运行前把示例数据复制成真实数据文件；已存在则跳过，不会覆盖本地内容。
// 真实数据文件（src/data/*.json）在 .gitignore 中，仅保存在本地。
import { copyFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const pairs = [
  ['src/data/interview-content.example.json', 'src/data/interview-content.json'],
  ['src/data/leetcode-content.example.json', 'src/data/leetcode-content.json'],
]

for (const [from, to] of pairs) {
  const src = path.join(root, from)
  const dest = path.join(root, to)
  if (existsSync(dest)) continue
  if (!existsSync(src)) {
    console.warn(`[setup:data] 缺少示例文件 ${from}，跳过`)
    continue
  }
  copyFileSync(src, dest)
  console.log(`[setup:data] 已从示例文件生成 ${to}`)
}
