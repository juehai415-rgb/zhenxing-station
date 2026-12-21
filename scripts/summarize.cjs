const fs = require('fs');
const path = require('path');
const rawFile = path.join('data', 'raw-week.json');
const outFile = path.join('data', 'lineups.json');
const all = fs.existsSync(rawFile) ? JSON.parse(fs.readFileSync(rawFile, 'utf8')) : [];
const now = Date.now();
const windowStart = now - 7 * 24 * 3600 * 1000;
function ts(b) {
  const s = String(b.battleTimestamp || '');
  const m = s.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})/);
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]) : NaN;
}
const battles = all.filter(b => { const t = ts(b); return !isNaN(t) && t >= windowStart && b.armyShareCode; });
const groups = new Map();
for (const b of battles) {
  const g = groups.get(b.armyShareCode) || { armyShareCode: b.armyShareCode, battles: 0, threeStars: 0, players: new Set(), destruction: 0 };
  g.battles++; g.destruction += b.destructionPercentage || 0;
  if (b.stars === 3) g.threeStars++;
  if (b.attackerTag) g.players.add(b.attackerTag);
  groups.set(b.armyShareCode, g);
}
const lineups = [...groups.values()].map(g => ({
  armyShareCode: g.armyShareCode,
  battles: g.battles,
  players: g.players.size,
  usageRate: battles.length ? +(g.battles / battles.length).toFixed(4) : 0,
  threeStarRate: g.battles ? +(g.threeStars / g.battles).toFixed(4) : 0,
  avgDestruction: g.battles ? +(g.destruction / g.battles).toFixed(1) : 0,
})).sort((a, b) => b.battles - a.battles);
const out = {
  sample: 'global-top-200',
  windowStart: new Date(windowStart).toISOString(),
  windowEnd: new Date(now).toISOString(),
  updatedAt: new Date(now).toISOString(),
  totalBattles: battles.length,
  note: 'Grouped by exact armyShareCode. Decode codes to troop names in the frontend or a later step; do not label as global top 1000.',
  lineups,
};
fs.mkdirSync('data', { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(out, null, 2));
console.log('battles:', battles.length, 'lineups:', lineups.length);
