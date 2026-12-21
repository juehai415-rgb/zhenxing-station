const fs = require('node:fs')
const path = require('node:path')
const levels = require('../config/levels.js')

const TOP_BASE = 200
const GLOBAL_LOCATION_ID = 'global'
const BASE = process.env.COC_API_BASE || 'https://cocproxy.royaleapi.dev/v1'
const RAW_FILE = path.resolve(__dirname, '../data/raw-week.json')

function extractToken(value) {
  const matches = String(value || '').match(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g) || []
  if (matches.length !== 1) throw new Error('COC_API_TOKEN 必须包含一个有效的 API JWT，请核对仓库 Secret')
  return matches[0]
}

function parseBattleTime(value) {
  if (typeof value !== 'string') return null
  const m = value.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(?:\.(\d{1,3}))?Z$/)
  if (!m) return null
  const date = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6], Number((m[7] || '').padEnd(3, '0'))))
  return Number.isFinite(date.getTime()) ? date : null
}

function normalizeTroops(value) {
  const list = Array.isArray(value) ? value : []
  return list.filter(t => t && typeof t.name === 'string' && t.name.trim() && Number.isInteger(t.count ?? t.quantity) && (t.count ?? t.quantity) > 0)
    .map(t => ({ name: t.name.trim(), count: t.count ?? t.quantity, ...(Number.isInteger(t.id) ? { id: t.id } : {}) }))
}

function decodeArmyShareCode(value) {
  if (typeof value !== 'string' || !value) return []
  let code = value.trim()
  if (code.startsWith('https://')) {
    try { code = new URL(code).searchParams.get('army') || '' } catch { return [] }
  }
  const match = code.match(/u(\d+x\d+(?:-\d+x\d+)*)(?=[a-z]|$)/)
  if (!match) return []
  const troops = []
  for (const part of match[1].split('-')) {
    const [count, id] = part.split('x').map(Number)
    const unit = levels[String(4000000 + id)]
    if (!unit || !Number.isSafeInteger(count) || count < 1) return []
    troops.push({ id, name: unit[0], count })
  }
  return troops
}

function normalizeBattle(playerTag, raw) {
  if (!raw || typeof raw !== 'object') return null
  const battleTimestamp = raw.battleTimestamp || raw.battleTime
  const time = parseBattleTime(battleTimestamp)
  if (!time) return null
  const opponentTag = raw.opponentPlayerTag || raw.opponent?.tag
  const attackerTag = raw.attackerTag || raw.attacker?.tag || (raw.attack === true ? playerTag : raw.attack === false ? opponentTag : null)
  const defenderTag = raw.defenderTag || raw.defender?.tag || (raw.attack === true ? opponentTag : raw.attack === false ? playerTag : null)
  if (!attackerTag || !defenderTag) return null
  const detail = raw.attacker?.army?.troops || raw.attacker?.troops || raw.attacker?.units ||
    (raw.attack !== false ? raw.troops || raw.units || raw.army?.troops : null)
  const stars = raw.stars ?? raw.attacker?.stars
  const destruction = raw.destructionPercentage ?? raw.attacker?.destructionPercentage
  const armyShareCode = typeof raw.armyShareCode === 'string' ? raw.armyShareCode : null
  const troops = normalizeTroops(detail)
  return {
    battleTimestamp, tsMs: time.getTime(), attackerTag, defenderTag,
    battleType: typeof raw.battleType === 'string' ? raw.battleType : null,
    stars: Number.isInteger(stars) && stars >= 0 && stars <= 3 ? stars : null,
    destructionPercentage: Number.isFinite(destruction) && destruction >= 0 && destruction <= 100 ? destruction : null,
    troops: troops.length ? troops : decodeArmyShareCode(armyShareCode),
    armyShareCode,
  }
}

function makeBattleKey(b) {
  return [b.battleTimestamp, b.attackerTag, b.defenderTag].join('|')
}

function mergeBattles(old, incoming, nowMs, retentionDays = 10) {
  const cutoff = nowMs - retentionDays * 86400000
  const byKey = new Map()
  let added = 0
  for (const [batch, isNew] of [[old, false], [incoming, true]]) {
    for (const raw of batch) {
      const b = normalizeBattle(null, raw)
      if (!b || b.tsMs < cutoff || b.tsMs > nowMs) continue
      const key = makeBattleKey(b)
      const known = byKey.get(key)
      if (!known) {
        byKey.set(key, b)
        if (isNew) added++
      } else {
        if (b.troops.length > known.troops.length) known.troops = b.troops
        if (known.stars == null) known.stars = b.stars
        if (known.destructionPercentage == null) known.destructionPercentage = b.destructionPercentage
        if (!known.armyShareCode) known.armyShareCode = b.armyShareCode
      }
    }
  }
  return { battles: [...byKey.values()].sort((a, b) => a.tsMs - b.tsMs), added }
}

async function api(token, endpoint) {
  const response = await fetch(BASE + endpoint, {
    headers: { Authorization: 'Bearer ' + token },
    signal: AbortSignal.timeout(20000),
    redirect: 'error',
  })
  if (!response.ok) throw new Error('HTTP ' + response.status + ' (' + endpoint.split('?')[0] + ')')
  return response.json()
}

async function main() {
  const token = extractToken(process.env.COC_API_TOKEN)
  const rank = await api(token, `/locations/${GLOBAL_LOCATION_ID}/rankings/players?limit=${TOP_BASE}`)
  const tags = [...new Set((rank.items || []).map(x => x.tag).filter(x => typeof x === 'string' && x.startsWith('#')))].slice(0, TOP_BASE)
  if (!tags.length) throw new Error('排行榜没有返回有效玩家')
  const ranked = new Set(tags)
  const raw = fs.existsSync(RAW_FILE) ? JSON.parse(fs.readFileSync(RAW_FILE, 'utf8')) : []
  const old = Array.isArray(raw) ? raw : Array.isArray(raw.battles) ? raw.battles : []
  const incoming = []
  let failed = 0
  let invalid = 0
  for (const tag of tags) {
    try {
      const log = await api(token, `/players/${encodeURIComponent(tag)}/battlelog`)
      const items = Array.isArray(log) ? log : log.items
      if (!Array.isArray(items)) throw new Error('battlelog 响应缺少有效记录列表')
      for (const item of items) {
        const mode = String(item?.battleType || '').toUpperCase()
        if (mode && !['RANKED', 'LEGEND'].includes(mode)) continue
        const battle = normalizeBattle(tag, item)
        if (!battle) invalid++
        else if (ranked.has(battle.attackerTag)) incoming.push(battle)
      }
    } catch (error) {
      failed++
      console.error('玩家战斗记录采集失败:', error.message)
    }
  }
  if (failed === tags.length) throw new Error('所有战斗记录请求失败，请检查最近的 HTTP 状态')
  if (!incoming.length) throw new Error('本轮没有解析到有效进攻记录，保留现有数据')
  const now = new Date()
  const result = mergeBattles(old, incoming, now.getTime())
  if (!result.battles.length) throw new Error('没有可保留的战斗记录')
  const doc = { schema: 1, collectedAt: now.toISOString(), requestedPlayers: TOP_BASE, rankedPlayers: tags.length,
    fetchedPlayers: tags.length - failed, failedPlayers: failed, invalidRecords: invalid, battles: result.battles }
  fs.mkdirSync(path.dirname(RAW_FILE), { recursive: true })
  fs.writeFileSync(RAW_FILE + '.tmp', JSON.stringify(doc), 'utf8')
  fs.renameSync(RAW_FILE + '.tmp', RAW_FILE)
  console.log(`采集玩家 ${tags.length - failed}/${tags.length}；新增 ${result.added}；保留 ${result.battles.length} 条；无法解析 ${invalid} 条`)
}

if (require.main === module) main().catch(error => { console.error(error.message); process.exitCode = 1 })
module.exports = { extractToken, decodeArmyShareCode, parseBattleTime, normalizeBattle, makeBattleKey, mergeBattles }
