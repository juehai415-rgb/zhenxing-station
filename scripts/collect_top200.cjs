const fs = require('fs');
const path = require('path');
const TOKEN = (process.env.COC_API_TOKEN || '').trim();
if (!TOKEN) { console.error('missing COC_API_TOKEN'); process.exit(1); }
console.log('token length:', TOKEN.length);
const BASE = process.env.COC_API_BASE || 'https://cocproxy.royaleapi.dev/v1';
const GLOBAL_LOCATION_ID = 32000006;
const file = path.join('data', 'raw-week.json');
async function api(p) {
    const r = await fetch(BASE + p, { headers: { Authorization: 'Bearer ' + TOKEN } });
    if (!r.ok) { const body = await r.text().catch(() => ''); throw new Error(p + ' -> HTTP ' + r.status + ' ' + body.slice(0, 300)); }
    return r.json();
}
function save(old) {
    fs.mkdirSync('data', { recursive: true });
    fs.writeFileSync(file, JSON.stringify(old));
}
(async () => {
    const rank = await api(`/locations/${GLOBAL_LOCATION_ID}/rankings/players?limit=200`);
    const tags = rank.items.map(x => x.tag);
    console.log('tags:', tags.length);
    const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
    const seen = new Set(old.map(b => b.battleTimestamp + b.attackerTag + b.defenderTag));
    let added = 0, failed = 0;
    for (const tag of tags) {
          try {
                  const log = await api(`/players/${encodeURIComponent(tag)}/battlelog`);
                  for (const b of log.items || []) {
                            const key = b.battleTimestamp + (b.attacker && b.attacker.tag) + (b.defender && b.defender.tag);
                            if (!seen.has(key)) {
                                        seen.add(key);
                                        old.push({ battleTimestamp: b.battleTimestamp, attackerTag: b.attacker && b.attacker.tag, defenderTag: b.defender && b.defender.tag, stars: b.stars, destructionPercentage: b.destructionPercentage, armyShareCode: b.armyShareCode || null });
                                        added++;
                            }
                  }
          } catch (e) {
                  failed++;
                  console.error('skip', tag, e.message);
          }
          save(old);
    }
    console.log('added:', added, 'total:', old.length, 'failedPlayers:', failed);
})().catch(e => { console.error('failed:', e.message); process.exit(1); });
