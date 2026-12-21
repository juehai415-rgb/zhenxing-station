const assert = require('assert')
const { extractToken, decodeArmyShareCode, parseBattleTime, makeBattleKey, normalizeBattle, mergeBattles } = require('../scripts/collect_top200.cjs')
const { getLastLegendWindow, summarizeBattles } = require('../scripts/publish_lineups.cjs')
const { mergeMeta } = require('../scripts/publish_meta.cjs')

// 1. Supercell timestamp parsing
const d = parseBattleTime('20261221T053015.000Z')
assert(d && d.toISOString() === '2026-12-21T05:30:15.000Z', 'Supercell timestamp parse failed')

// 2. Normalize & composite dedupe key (battleTimestamp + attackerTag + defenderTag)
const b1 = normalizeBattle('#P1', {
  battleTime: '20261220T120000.000Z',
  attack: true,
  opponent: { tag: '#P2' },
  stars: 3,
  destructionPercentage: 100,
  units: [{ name: 'Dragon', count: 10 }, { name: 'Balloon', count: 6 }],
})
const b1Dup = normalizeBattle('#P2', {
  battleTime: '20261220T120000.000Z',
  attack: false,
  opponent: { tag: '#P1' },
  stars: 3,
  destructionPercentage: 100,
})
assert.strictEqual(makeBattleKey(b1), '20261220T120000.000Z|#P1|#P2')
assert.strictEqual(makeBattleKey(b1), makeBattleKey(b1Dup), 'Reverse defense record must dedupe against attack record')

// 3. Merge + retention pruning (10 days)
const nowMs = Date.parse('2026-12-21T06:00:00.000Z')
const oldBattle = normalizeBattle('#P1', { battleTime: '20261201T000000.000Z', attack: true, opponent: { tag: '#P9' }, stars: 2 })
const b2 = normalizeBattle('#P3', {
  battleTime: '20261219T080000.000Z',
  attack: true,
  opponent: { tag: '#P4' },
  stars: 2,
  destructionPercentage: 84,
  units: [{ name: 'Root Rider', count: 6 }, { name: 'Valkyrie', count: 8 }],
})
const merged = mergeBattles([oldBattle, b1], [b1Dup, b2], nowMs, 10)
assert.strictEqual(merged.added, 1, 'Expected only b2 to be added after dedupe')
assert.strictEqual(merged.battles.length, 2, 'Expected oldBattle pruned and b1+b2 retained')

// 4. Last Legend League window: Monday UTC 06:00 (BJT 14:00) -> [prev Mon UTC 05:00, this Mon UTC 05:00)
const win = getLastLegendWindow(new Date('2026-12-21T06:00:00.000Z'))
assert.strictEqual(win.startIso, '2026-12-14T05:00:00.000Z')
assert.strictEqual(win.endIso, '2026-12-21T05:00:00.000Z')
assert.strictEqual(win.label, '2026-12-14 至 2026-12-21')

// 5. Before Monday reset (Monday UTC 04:00) -> should roll back to previous week
const winBefore = getLastLegendWindow(new Date('2026-12-21T04:00:00.000Z'))
assert.strictEqual(winBefore.endIso, '2026-12-14T05:00:00.000Z')

// 6. Summarize with topBase = 200
const summary = summarizeBattles(merged.battles, win, new Date('2026-12-21T06:00:00.000Z'))
assert.strictEqual(summary.topBase, 200)
assert.strictEqual(summary.sampleCount, 2)
assert.strictEqual(summary.hasArmyDetails, true)
assert.strictEqual(summary.items.length, 2)
assert.strictEqual(summary.summary.airPct, 50)
assert.strictEqual(summary.summary.groundPct, 50)
assert.strictEqual(summary.summary.airEstPlayers, 100)
assert.strictEqual(summary.summary.groundEstPlayers, 100)

// 7. Honesty check: no army fields -> hasArmyDetails=false, items=[]
const noArmy = summarizeBattles([b1Dup], win, new Date('2026-12-21T06:00:00.000Z'))
assert.strictEqual(noArmy.hasArmyDetails, false)
assert.strictEqual(noArmy.items.length, 0)
assert.strictEqual(noArmy.overallThreeStarRate, 100)

// A token pasted with a trailing description is normalized without reading or logging a real secret.
const testToken = 'eyJtest.header.signature'
assert.equal(extractToken(testToken + '描述'), testToken)
assert.throws(() => extractToken('missing-token'))
assert.throws(() => extractToken(testToken + ' ' + testToken))
const decoded = decodeArmyShareCode('h0p10e14_32i1x87d1x9u10x8-6x5s1x2')
assert.deepStrictEqual(decoded, [{ id: 8, name: '飞龙', count: 10 }, { id: 5, name: '气球兵', count: 6 }])
assert.deepStrictEqual(decodeArmyShareCode('u1x999999'), [])
const apiBattle = normalizeBattle('#P1', { battleType: 'LEGEND', attack: true, opponentPlayerTag: '#P2', battleTimestamp: '20261220T120000.000Z', battleTime: 90, stars: 3, armyShareCode: 'u10x8-6x5' })
assert.equal(makeBattleKey(apiBattle), makeBattleKey(b1))
assert.deepStrictEqual(apiBattle.troops, decoded)

const fs = require('node:fs')
const path = require('node:path')
const base = require('../config/meta.json')
const meta = mergeMeta(base, summary)
assert.deepStrictEqual(meta.armies, base.armies)
assert.deepStrictEqual(meta.stats, base.stats)
assert.equal(meta.top200.armySampleCount, 2)
assert.throws(() => mergeMeta(base, noArmy))

// Exercise the same service that reads data on the Top流派 page.
global.wx = {
  getStorageSync: () => '',
  setStorageSync: () => {},
  getFileSystemManager: () => ({ readFileSync: p => p.endsWith('config/meta.json') ? JSON.stringify(meta) : fs.readFileSync(path.resolve(__dirname, '..', p), 'utf8') }),
}
const station = require('../services/station.js')
assert(station.isValidRemoteMeta(meta))
const top = station.topStats()
assert.equal(top.live, true)
assert.equal(top.totalAttacks, 2)
assert.equal(top.items.length, 2)
assert.equal(top.groundAttacks + top.airAttacks + top.otherAttacks, 2)
assert.equal(station.isValidRemoteMeta({ ...meta, top200: { ...summary, armySampleCount: 0 } }), false)

console.log('PASS: top200 timestamp parse, attack/defense dedupe, 10d retention, Mon 05:00 UTC window, topBase=200 summary, honesty check')
