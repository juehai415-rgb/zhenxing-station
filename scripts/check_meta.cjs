/**
 * 每日流派数据校验脚本（仅依赖 Node.js 内置模块）。
 * 用法：
 *   node scripts/check_meta.cjs                        # 校验包内 miniprogram/config/meta.json
 *   node scripts/check_meta.cjs path/to/new-meta.json  # 上传云端前校验新文件
 */
const fs = require('fs')
const path = require('path')

const target = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.resolve(__dirname, '../miniprogram/config/meta.json')

if (!fs.existsSync(target)) {
  console.error('文件不存在:', target)
  process.exit(1)
}

let doc
try {
  doc = JSON.parse(fs.readFileSync(target, 'utf8').replace(/^\uFEFF/, ''))
} catch (e) {
  console.error('JSON 解析失败:', e.message)
  process.exit(1)
}

const VALID_RANGES = new Set(['top100', 'top500', 'top1000', 'legend1'])
const VALID_CATS = new Set(['陆军', '空军'])
const errors = []
const warnings = []

if (!Array.isArray(doc.armies) || doc.armies.length < 5) {
  errors.push('armies 数组缺失或数量少于 5')
}
if (!Array.isArray(doc.stats) || doc.stats.length < 5) {
  errors.push('stats 数组缺失或数量少于 5')
}

const armyKeys = new Set()
for (const a of (doc.armies || [])) {
  if (!a || typeof a.key !== 'string' || !a.key.trim()) {
    errors.push('发现空 army.key')
    continue
  }
  if (armyKeys.has(a.key)) errors.push('重复的 army.key: ' + a.key)
  armyKeys.add(a.key)
  if (!a.name || typeof a.name !== 'string') errors.push('流派缺少中文名 name: ' + a.key)
  if (a.category && !VALID_CATS.has(a.category)) warnings.push(`流派分类非常规 (${a.key}): ${a.category}`)
}

const statSeen = new Set()
let verifiedCount = 0
let legend1 = []
let th19Top1000 = []
const byLv = {}
const statTimes = new Set()

for (const s of (doc.stats || [])) {
  if (!s || typeof s !== 'object') { errors.push('stats 含无效条目'); continue }
  if (!armyKeys.has(s.army)) errors.push(`stat 引用了不存在的 army.key: ${s.army}`)
  if (!VALID_RANGES.has(s.range)) errors.push(`非法 range (${s.army}): ${s.range}`)
  const lv = Number(s.lv)
  const sk = `${s.army}|${lv}|${s.range}`
  if (statSeen.has(sk)) warnings.push('重复的 stat 记录: ' + sk)
  statSeen.add(sk)

  if (s.usage != null && (typeof s.usage !== 'number' || s.usage < 0 || s.usage > 100)) {
    errors.push(`使用率越界 (${sk}): ${s.usage}`)
  }
  if (s.stars != null && (typeof s.stars !== 'number' || s.stars < 0 || s.stars > 100)) {
    errors.push(`三星率越界 (${sk}): ${s.stars}`)
  }
  if (s.samples != null && (!Number.isInteger(s.samples) || s.samples < 0)) {
    errors.push(`样本量无效 (${sk}): ${s.samples}`)
  }
  if (s.status === '已核实') verifiedCount++
  const st = s.statTime || doc.defaultStatTime
  if (st) statTimes.add(st)

  if (s.range === 'legend1' && lv === 0) legend1.push(s)
  if (s.range === 'top1000') {
    byLv[lv] = (byLv[lv] || 0) + 1
    if (lv === 19) th19Top1000.push(s)
  }
}

const sumUsage = arr => Math.round(arr.reduce((n, x) => n + (Number(x.usage) || 0), 0) * 10) / 10
const l1Sum = sumUsage(legend1)
const t19Sum = sumUsage(th19Top1000)
if (legend1.length && l1Sum > 105) warnings.push(`传奇1 使用率合计偏高: ${l1Sum}%`)
if (th19Top1000.length && t19Sum > 105) warnings.push(`19本前1000 使用率合计偏高: ${t19Sum}%`)

console.log('=== meta.json 校验摘要 ===')
console.log('文件:', target)
console.log(`流派数: ${(doc.armies || []).length} | 统计条数: ${(doc.stats || []).length} | 已核实: ${verifiedCount}`)
console.log(`传奇1 (lv=0): ${legend1.length} 组 | 使用率合计: ${l1Sum}%`)
console.log(`Top流派 (19本前1000): ${th19Top1000.length} 组 | 使用率合计: ${t19Sum}%`)
console.log('各本位配兵库条数 (top1000):', Object.keys(byLv).sort((a, b) => b - a).map(k => `${k}本:${byLv[k]}`).join('  '))
console.log('统计时间:', [...statTimes].sort().join(', ') || '未填写')

if (warnings.length) {
  console.log('\n[警告]')
  warnings.forEach(w => console.log('  -', w))
}
if (errors.length) {
  console.error('\n[错误 — 请修复后再上传]')
  errors.forEach(e => console.error('  -', e))
  process.exit(1)
}
console.log('\nPASS: 校验通过，可以安全上传至云端或覆盖 config/meta.json。')
