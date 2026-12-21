const fs = require('node:fs')
const path = require('node:path')

function mergeMeta(base, top) {
  if (!Array.isArray(base.armies) || !Array.isArray(base.stats)) throw new Error('包内 meta.json 格式无效')
  if (!top || top.topBase !== 200 || !top.hasArmyDetails || !Number.isInteger(top.armySampleCount) || top.armySampleCount < 1 ||
      !Array.isArray(top.items) || !top.items.length || !top.window?.label || !top.source || !top.updatedAt) {
    throw new Error('本期没有可核实的前 200 配兵统计，保留上一次发布的数据')
  }
  const keys = new Set()
  for (const item of top.items) {
    if (!item.key || keys.has(item.key) || !item.name || !['陆军', '空军'].includes(item.category) ||
        !Number.isInteger(item.samples) || item.samples < 1 || !Number.isFinite(item.usage) || item.usage < 0 || item.usage > 100 ||
        (item.stars != null && (!Number.isFinite(item.stars) || item.stars < 0 || item.stars > 100))) {
      throw new Error('前 200 榜单存在无效统计')
    }
    keys.add(item.key)
  }
  if (top.items.reduce((sum, item) => sum + item.samples, 0) > top.armySampleCount) throw new Error('榜单样本数大于有效配兵样本数')
  return { ...base, top200: top }
}

function main() {
  const root = path.resolve(__dirname, '..')
  const input = process.argv[2] || path.join(root, 'data', 'lineups.json')
  const output = process.argv[3] || path.join(root, 'data', 'meta.json')
  const base = JSON.parse(fs.readFileSync(path.join(root, 'config', 'meta.json'), 'utf8'))
  const top = JSON.parse(fs.readFileSync(input, 'utf8'))
  const doc = mergeMeta(base, top)
  fs.mkdirSync(path.dirname(output), { recursive: true })
  fs.writeFileSync(output + '.tmp', JSON.stringify(doc, null, 2) + '\n', 'utf8')
  fs.renameSync(output + '.tmp', output)
  console.log(`已生成 meta.json，前 200 有效配兵样本 ${top.armySampleCount} 场，${top.items.length} 组流派`)
}

if (require.main === module) {
  try { main() } catch (error) { console.error(error.message); process.exitCode = 1 }
}
module.exports = { mergeMeta }
