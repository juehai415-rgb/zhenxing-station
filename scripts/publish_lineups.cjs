/**
 * 每周一北京时间 14:20（UTC 06:20，等待 14:00 的采集）汇总生成 data/lineups.json。
 *
 * 用法：
 *   node scripts/publish_lineups.cjs
 *   node scripts/publish_lineups.cjs --in data/raw-week.json --out data/lineups.json
 */
const fs = require('fs')
const path = require('path')

const DEFAULT_IN = path.resolve(__dirname, '../data/raw-week.json')
const DEFAULT_OUT = path.resolve(__dirname, '../data/lineups.json')
const TOP_BASE = 200

const AIR_KEYWORDS = [
  'Dragon', 'Balloon', 'Lava Hound', 'Ice Hound', 'Inferno Dragon',
  'Electro Dragon', 'Dragon Rider', 'Minion', 'Baby Dragon', 'Rocket Balloon',
  'Super Dragon', 'Super Minion',
]
const AIR_UNIT_IDS = new Set([5, 7, 8, 10, 17, 23, 57, 59, 63, 65, 76, 81, 84, 104, 120, 130, 198, 199, 203, 205, 206])

function parseArgs(argv) {
  const opts = { inFile: DEFAULT_IN, outFile: DEFAULT_OUT }
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--in' && argv[i + 1]) opts.inFile = path.resolve(argv[++i])
    else if (argv[i] === '--out' && argv[i + 1]) opts.outFile = path.resolve(argv[++i])
    else if (argv[i] === '--now' && argv[i + 1]) opts.now = argv[++i]
  }
  return opts
}

/**
 * 计算刚刚结算的上一周传奇联赛窗口：[上周一 UTC 05:00, 本周一 UTC 05:00)
 * 北京时间即 [上周一 13:00, 本周一 13:00)
 */
function getLastLegendWindow(nowDate = new Date()) {
  const utcDay = nowDate.getUTCDay() // 0=Sun, 1=Mon, ...
  const daysSinceMon = (utcDay + 6) % 7
  const end = new Date(Date.UTC(
    nowDate.getUTCFullYear(),
    nowDate.getUTCMonth(),
    nowDate.getUTCDate() - daysSinceMon,
    5, 0, 0, 0
  ))
  // 如果还没到本周一 UTC 05:00，则退回到上一周的周一 UTC 05:00
  if (nowDate.getTime() < end.getTime()) {
    end.setUTCDate(end.getUTCDate() - 7)
  }
  const start = new Date(end.getTime() - 7 * 86400 * 1000)
  const fmt = d => d.toISOString().slice(0, 10)
  return {
    startIso: start.toISOString(),
    endIso: end.toISOString(),
    startMs: start.getTime(),
    endMs: end.getTime(),
    label: `${fmt(start)} 至 ${fmt(end)}`,
  }
}

function classifyArmy(troops) {
  if (!Array.isArray(troops) || !troops.length) return '其他'
  let airWeight = 0
  let totalWeight = 0
  for (const t of troops) {
    const w = Number(t.count) || 1
    totalWeight += w
    if (AIR_UNIT_IDS.has(t.id) || AIR_KEYWORDS.some(k => String(t.name).includes(k))) airWeight += w
  }
  if (!totalWeight) return '其他'
  return airWeight / totalWeight >= 0.45 ? '空军' : '陆军'
}

function buildLineupSignature(b) {
  const core = (Array.isArray(b.troops) ? b.troops : [])
    .slice()
    .sort((a, c) => (c.count || 0) - (a.count || 0) || a.name.localeCompare(c.name))
    .slice(0, 3)
  if (!core.length) return null
  return {
    key: core.map(x => encodeURIComponent(x.name.toLowerCase().trim())).sort().join('+'),
    name: core.map(x => x.name).join(' + '),
    category: classifyArmy(b.troops),
    units: core.map(x => ({ name: x.name, qty: x.count })),
  }
}

function summarizeBattles(battles, window, nowDate = new Date()) {
  const inWindow = (battles || []).filter(b =>
    b && Number.isFinite(b.tsMs) && b.tsMs >= window.startMs && b.tsMs < window.endMs
  )
  const sampleCount = inWindow.length
  const uniqueAttackers = new Set(inWindow.map(b => b.attackerTag).filter(Boolean)).size
  const uniqueDefenders = new Set(inWindow.map(b => b.defenderTag).filter(Boolean)).size
  const withArmy = inWindow.filter(b => Array.isArray(b.troops) && b.troops.length > 0)
  const hasArmyDetails = withArmy.length > 0

  const buckets = new Map()
  for (const b of withArmy) {
    const sig = buildLineupSignature(b)
    if (!sig) continue
    if (!buckets.has(sig.key)) {
      buckets.set(sig.key, {
        key: sig.key,
        name: sig.name,
        category: sig.category,
        units: sig.units,
        samples: 0,
        threeStars: 0,
        starCount: 0,
        destSum: 0,
        destCount: 0,
      })
    }
    const g = buckets.get(sig.key)
    g.samples++
    if (Number.isInteger(b.stars) && b.stars >= 0 && b.stars <= 3) {
      g.starCount++
      if (b.stars === 3) g.threeStars++
    }
    if (Number.isFinite(b.destructionPercentage)) {
      g.destSum += b.destructionPercentage
      g.destCount++
    }
  }

  const denom = hasArmyDetails ? withArmy.length : 0
  const items = [...buckets.values()]
    .sort((a, b) => b.samples - a.samples || a.name.localeCompare(b.name))
    .slice(0, 15)
    .map((g, i) => {
      const usage = denom ? Math.round((g.samples / denom) * 1000) / 10 : 0
      const stars = g.starCount ? Math.round((g.threeStars / g.starCount) * 1000) / 10 : null
      const avgDestruction = g.destCount ? Math.round((g.destSum / g.destCount) * 10) / 10 : null
      return {
        rank: i + 1,
        key: g.key,
        name: g.name,
        category: g.category,
        units: g.units,
        samples: g.samples,
        usage,
        stars,
        avgDestruction,
        estPlayers: Math.round((usage / 100) * TOP_BASE),
      }
    })

  const listedSamples = items.reduce((s, x) => s + x.samples, 0)
  const groundSamples = items.filter(x => x.category === '陆军').reduce((s, x) => s + x.samples, 0)
  const airSamples = items.filter(x => x.category === '空军').reduce((s, x) => s + x.samples, 0)
  const pct = n => (denom ? Math.round((n / denom) * 1000) / 10 : 0)
  const listedPct = pct(listedSamples)
  const groundPct = pct(groundSamples)
  const airPct = pct(airSamples)
  const otherPct = hasArmyDetails ? Math.max(0, Math.round((100 - listedPct) * 10) / 10) : 0

  // 整体三星率 / 摧毁率（即使 battlelog 未返回配兵明细也依然真实可统计）
  const starsValid = inWindow.filter(b => Number.isFinite(b.stars))
  const overallThreeStarRate = starsValid.length
    ? Math.round((starsValid.filter(b => b.stars === 3).length / starsValid.length) * 1000) / 10
    : null

  return {
    schema: 1,
    topBase: TOP_BASE,
    source: 'Clash of Clans Official API (via RoyaleAPI proxy)',
    updatedAt: nowDate.toISOString(),
    window: {
      start: window.startIso,
      end: window.endIso,
      label: window.label,
    },
    sampleCount,
    uniqueAttackers,
    uniqueDefenders,
    hasArmyDetails,
    armySampleCount: withArmy.length,
    overallThreeStarRate,
    summary: {
      listedPct,
      groundPct,
      airPct,
      otherPct,
      groundEstPlayers: Math.round((groundPct / 100) * TOP_BASE),
      airEstPlayers: Math.round((airPct / 100) * TOP_BASE),
      otherEstPlayers: Math.round((otherPct / 100) * TOP_BASE),
    },
    items,
  }
}

function main() {
  const opts = parseArgs(process.argv.slice(2))
  if (!fs.existsSync(opts.inFile)) {
    console.error('找不到原始累积文件:', opts.inFile)
    console.error('请先运行 node scripts/collect_top200.cjs 采集数据。')
    process.exit(1)
  }
  const raw = JSON.parse(fs.readFileSync(opts.inFile, 'utf8').replace(/^\uFEFF/, ''))
  const nowDate = opts.now ? new Date(opts.now) : new Date()
  const window = getLastLegendWindow(nowDate)
  const { normalizeBattle } = require('./collect_top200.cjs')
  const battles = (Array.isArray(raw) ? raw : raw.battles || []).map(b => normalizeBattle(null, b)).filter(Boolean)
  const doc = summarizeBattles(battles, window, nowDate)

  fs.mkdirSync(path.dirname(opts.outFile), { recursive: true })
  fs.writeFileSync(opts.outFile, JSON.stringify(doc, null, 2), 'utf8')

  console.log('=== data/lineups.json 汇总完成 ===')
  console.log(`统计窗口: ${doc.window.label} (UTC 05:00 / 北京时间 13:00 结算)`)
  console.log(`窗口内样本量: ${doc.sampleCount} | 去重进攻方: ${doc.uniqueAttackers} | 含配兵明细: ${doc.armySampleCount}`)
  if (!doc.hasArmyDetails) {
    console.warn('[提示] 当前 battlelog 样本中未包含配兵明细字段（hasArmyDetails=false），items 保持为空，绝不编造流派数据。')
  } else {
    console.log(`流派数: ${doc.items.length} | 陆军 ${doc.summary.groundPct}% / 空军 ${doc.summary.airPct}% / 其他 ${doc.summary.otherPct}%`)
  }
  console.log(`已写入: ${opts.outFile}`)
}

if (require.main === module) main()

module.exports = { getLastLegendWindow, classifyArmy, summarizeBattles }
