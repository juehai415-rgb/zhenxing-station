// Parse only local data. Never execute input or send player tags to a network service.
const levels=require('../config/levels')
const cocIcons=require('../config/icons')
const api=require('./station')
const LIMIT=262144
const bins=[
 ['buildings','其他建筑'],['traps','陷阱'],['units','兵种','troops'],['siege_machines','攻城机器','siegeMachines'],
 ['heroes','英雄'],['spells','法术'],['pets','战宠'],['equipment','英雄装备','heroEquipment'],
 ['guardians','守护者'],['squads','小队'],['helpers','助手']
]
const icons={'防御建筑':7,'城墙':9,'资源建筑':8,'工人小屋':1,'其他建筑':7,'军队建筑':4,'大本营':7,'陷阱':5,'兵种':1,'英雄':0,'法术':3,'战宠':4,'英雄装备':2,'守护者':6,'攻城机器':9,'小队':1,'助手':2,'升级研究':2,'药水':3,'宠物':4,'实验室研究':6}
const catIcons={
 '防御建筑':'/assets/coc/bld_air_defense.webp',
 '城墙':'/assets/coc/bld_wall.webp',
 '资源建筑':'/assets/coc/bld_gold_storage.webp',
 '工人小屋':'/assets/coc/bld_builders_hut.webp',
 '其他建筑':'/assets/coc/home_th19.webp',
 '大本营':'/assets/coc/home_th19.webp',
 '军队建筑':'/assets/coc/bld_barracks.webp',
 '陷阱':'/assets/coc/trp_giant_bomb.webp',
 '兵种':'/assets/coc/troop_barbarian.webp',
 '小队':'/assets/coc/troop_dragons_squad.webp',
 '攻城机器':'/assets/coc/troop_log_launcher.webp',
 '英雄':'/assets/coc/hero_barbarian_king.webp',
 '法术':'/assets/coc/spell_rage_spell.webp',
 '战宠':'/assets/coc/pet_unicorn.webp',
 '英雄装备':'/assets/coc/eq_fireball.webp',
 '守护者':'/assets/coc/bld_guardian_shrine.webp',
 '助手':'/assets/coc/bld_helper_hut.webp'
}
const itemIcons={
 '大本营':'/assets/coc/home_th19.webp',
 '建筑大师大本营':'/assets/coc/home_th19.webp',
 '城墙':'/assets/coc/bld_wall.webp',
 '建筑工人小屋':'/assets/coc/bld_builders_hut.webp',
 '第六工人小屋':'/assets/coc/bld_bobs_hut.webp',
 '助手小屋':'/assets/coc/bld_helper_hut.webp',
 '储金罐':'/assets/coc/bld_gold_storage.webp',
 '金矿':'/assets/coc/bld_gold_mine.webp',
 '圣水瓶':'/assets/coc/bld_elixir_storage.webp',
 '圣水收集器':'/assets/coc/bld_elixir_collector.webp',
 '暗黑重油罐':'/assets/coc/bld_dark_elixir_storage.webp',
 '暗黑重油钻井':'/assets/coc/bld_dark_elixir_drill.webp',
 '防空火箭':'/assets/coc/bld_air_defense.webp',
 '空气炮':'/assets/coc/bld_air_sweeper.webp',
 '箭塔':'/assets/coc/bld_archer_tower.webp',
 '多头箭塔':'/assets/coc/bld_multi_archer_tower.webp',
 '法师塔':'/assets/coc/bld_wizard_tower.webp',
 '迫击炮':'/assets/coc/bld_mortar.webp',
 '隐形电塔':'/assets/coc/bld_hidden_tesla.webp',
 'X连弩':'/assets/coc/bld_xbow.webp',
 '天鹰火炮':'/assets/coc/bld_eagle_artillery.webp',
 '复仇之塔':'/assets/coc/bld_revenge_tower.webp',
 '训练营':'/assets/coc/bld_barracks.webp',
 '暗黑训练营':'/assets/coc/bld_dark_barracks.webp',
 '小队训练营':'/assets/coc/bld_squad_barracks.webp',
 '部落城堡':'/assets/coc/bld_clan_castle.webp',
 '实验室':'/assets/coc/bld_laboratory.webp',
 '法术工厂':'/assets/coc/bld_spell_factory.webp',
 '暗黑法术工厂':'/assets/coc/bld_dark_spell_factory.webp',
 '攻城机器工坊':'/assets/coc/bld_workshop.webp',
 '铁匠铺':'/assets/coc/bld_blacksmith.webp',
 '英雄殿堂':'/assets/coc/bld_hero_hall.webp',
 '守护者神殿':'/assets/coc/bld_guardian_shrine.webp',
 '野蛮人之王':'/assets/coc/hero_barbarian_king.webp',
 '弓箭女皇':'/assets/coc/hero_archer_queen.webp',
 '大守护者':'/assets/coc/hero_grand_warden.webp',
 '飞盾战神':'/assets/coc/hero_royal_champion.webp',
 '亡灵王子':'/assets/coc/hero_minion_prince.webp',
 '飞龙公爵':'/assets/coc/hero_dragon_duke.webp',
 '投矛手':'/assets/coc/troop_thrower.webp',
 '掘地矿工':'/assets/coc/troop_miner.webp',
 '雷电飞龙':'/assets/coc/troop_dragon.webp',
 '雷霆泰坦':'/assets/coc/troop_electro_titan.webp',
 '飞龙骑士':'/assets/coc/troop_dragon_rider.webp',
 '学徒咏王':'/assets/coc/troop_apprentice_warden.webp',
 '烈焰车':'/assets/coc/troop_flame_flinger.webp',
 '攻城滚木车':'/assets/coc/troop_log_launcher.webp',
 '训练营车':'/assets/coc/troop_siege_barracks.webp',
 '天空战车':'/assets/coc/troop_sky_wagon.webp',
 '部队发射器':'/assets/coc/troop_troop_launcher.webp',
 '熔炉':'/assets/coc/troop_furnace.webp',
 '治疗法术':'/assets/coc/spell_healing_spell.webp',
 '隐形法术':'/assets/coc/spell_invisibility_spell.webp',
 '冰封法术':'/assets/coc/spell_ice_block_spell.webp',
 '暗黑王冠':'/assets/coc/eq_dark_crown.webp',
 '地震战靴':'/assets/coc/eq_earthquake_boots.webp',
 '英勇火炬':'/assets/coc/eq_heroic_torch.webp',
 '黑暗魔球':'/assets/coc/eq_dark_orb.webp',
 '雷电之牙':'/assets/coc/eq_electro_fangs.webp',
 '巨型箭':'/assets/coc/eq_giant_arrow.webp',
 '挖挖':'/assets/coc/pet_diggy.webp',
 '冰牙':'/assets/coc/pet_frosty.webp',
 '喷嚏兽':'/assets/coc/pet_sneezy.webp',
 '贪心乌鸦':'/assets/coc/pet_greedy_raven.webp',
 '巨型炸弹':'/assets/coc/trp_giant_bomb.webp',
 '炸弹':'/assets/coc/trp_giant_bomb.webp',
 '巨型炸弹陷阱':'/assets/coc/trp_giant_bomb.webp',
 'Barch Squad':'/assets/coc/troop_barch_squad.webp',
 'Wall Breaker Squad':'/assets/coc/troop_wall_breaker_squad.webp',
 'Minion Squad':'/assets/coc/troop_minion_squad.webp',
 'Balloon Squad':'/assets/coc/troop_balloon_squad.webp',
 'Golem Witch Squad':'/assets/coc/troop_golem_witch_squad.webp',
 'Hog Rider Squad':'/assets/coc/troop_hog_rider_squad.webp',
 'Healer Squad':'/assets/coc/troop_healer_squad.webp',
 'P.E.K.K.A Titan Squad':'/assets/coc/troop_pekka_titan_squad.webp',
 'Dragons Squad':'/assets/coc/troop_dragons_squad.webp'
}
function pickIcon(name,cat){
 const n=String(name||'').trim()
 const short=n.replace(/法术$/,'')
 return itemIcons[n]||cocIcons[n]||cocIcons[short]||catIcons[cat]||'/assets/coc/home_th19.webp'
}
function fail(s){throw new Error(s)}
function number(v,max,label,min=0){
 if(typeof v==='string'&&/^\d+$/.test(v))v=Number(v)
 if(!Number.isSafeInteger(v)||v<min||v>max)fail(label+' 数值无效')
 return v
}
function string(x){return typeof x==='string'?x.trim().slice(0,48):''}
function byteCount(s){
 let total=0
 for(const c of s){
  const n=c.codePointAt(0)
  total+=n<128?1:n<2048?2:n<65536?3:4
 }
 return total
}
function unix(v){
 if(v==null)return 0
 const n=number(v,4102444800000,'时间戳',1)
 const sec=n>1e11?Math.floor(n/1000):n
 if(sec<1000000000||sec>4102444800)fail('导出时间应为 Unix 秒或毫秒')
 return sec
}
function pad(v){return ('0'+v).slice(-2)}
function date(t,year=true){
 const d=new Date(t*1000)
 return (year?d.getFullYear()+'/':'')+pad(d.getMonth()+1)+'/'+pad(d.getDate())+' '+pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds())
}
function duration(s){
 if(s<=0)return '预计已完成'
 return (s>=86400?Math.floor(s/86400)+'天 ':'')+[Math.floor(s/3600)%24,Math.floor(s/60)%60,s%60].map(pad).join(':')
}
function pct(n,d){return d?Math.floor(n*1000/d)/10:0}
function clock(jobs,now=Math.floor(Date.now()/1000)){
 const run=[],done=[]
 for(const j of jobs){
  const left=j.finish-now
  ;(left>0?run:done).push({...j,left:duration(left)})
 }
 return {run,done:done.reverse()}
}
function example(now=Math.floor(Date.now()/1000)){
 return {tag:'#DEMO',name:'示例村庄',timestamp:now,stationDemo:true,
  buildings:[{data:1000001,lvl:19},{data:1000009,lvl:21,cnt:2},{data:1000021,lvl:13,cnt:3},{data:1000021,lvl:12,timer:8638},{data:1000012,lvl:16,cnt:4},{data:1000013,lvl:17,cnt:3},{data:1000010,lvl:18,cnt:112},{data:1000010,lvl:20,cnt:80},{data:1000003,lvl:18,cnt:4},{data:1000007,lvl:17}],
  traps:[{data:12000000,lvl:12,cnt:6},{data:12000002,lvl:11,cnt:4}],
  units:[{data:4000005,lvl:12},{data:4000008,lvl:13,timer:42725},{data:4000059,lvl:9}],
  heroes:[{data:28000000,lvl:110},{data:28000001,lvl:108,timer:121810},{data:28000002,lvl:89}],
  pets:[{data:73000003,lvl:13,timer:259090}],
  spells:[{data:26000000,lvl:13}],equipment:[{data:90000010,lvl:24}],
  buildings2:[{data:1000034,lvl:10},{data:1000041,lvl:9,timer:16900}],units2:[{data:4000031,lvl:16}]}
}
function inspect(raw,now=Math.floor(Date.now()/1000)){
 if(typeof raw!=='string'||!raw.trim())fail('请先粘贴 JSON 或选择文件')
 if(raw.length>LIMIT||byteCount(raw)>LIMIT)fail('文件过大，请选用 256 KB 以内的村庄导出')
 let doc
 try{doc=JSON.parse(raw.replace(/^\uFEFF/,'').trim())}catch(e){fail('JSON 解析失败，请完整复制从 { 到 } 的内容')}
 if(!doc||Array.isArray(doc)||typeof doc!=='object')fail('需要完整的村庄 JSON 对象')
 const stamp=unix(doc.timestamp)||now
 if(stamp>now+300)fail('导出时间在未来，请检查设备时间和文件')
 const noTime=doc.timestamp==null
 if(noTime)doc.timestamp=stamp
 const tag=string(doc.tag),name=string(doc.name)
 const data={tag,name:name||tag||'未命名村庄',stamp,when:date(stamp),demo:doc.stationDemo===true,noTime:noTime||doc.stationTimeEstimated===true}
 if(noTime)doc.stationTimeEstimated=true
 const views=[],jobs=[]
 let count=0,skipped=0
 function groupRows(bb){
  const suffix=bb?'2':'',hallId=bb?1000034:1000001
  function rowsFor(key,alt){
   const take=post=>doc[key+post]!=null?doc[key+post]:(alt?doc[alt+post]:undefined)
   let rows=take(suffix)
   if(rows==null)rows=[]
   if(!Array.isArray(rows))fail(key+suffix+' 应该是数组')
   const isNight=r=>r&&(r.village==='builderBase'||r.village==='builder')
   if(!bb)return rows.filter(r=>!isNight(r))
   const base=take('')
   return rows.length||!Array.isArray(base)?rows:base.filter(isNight)
  }
  const buildings=rowsFor('buildings')
  if(buildings!=null&&!Array.isArray(buildings))fail('建筑列表应该是数组')
  const hall=(buildings||[]).find(x=>x&&String(x.data)===String(hallId))
  const v=hall?(hall.lvl==null?hall.level:hall.lvl):(bb?doc.builderHallLevel:doc.townHallLevel)
  const lv=v==null?0:number(v,100,'大本等级',1)
  const village=bb?'夜世界':'家乡'
  const table=new Map()
  function add(cat,r,source,locked){
   if(++count>1800)fail('项目过多，请检查是否导出了单个村庄')
   if(!r||typeof r!=='object'||Array.isArray(r))fail(source+' 中含有无效条目')
   const code=r.data!=null?number(r.data,2000000000,'项目 ID',1):0
   const info=levels[code]
   const name=info?info[0]:(string(r.name)||(code?'项目 #'+code:''))
   const timer=r.timer==null?0:number(r.timer,315360000,'剩余秒数')
   const val=r.lvl==null?r.level:r.lvl
   if(val==null&&!timer){if(!code&&!name)fail('条目缺少项目 ID 或名称');skipped++;return}
   if(!name)fail('项目需要 data 编号或名称')
   const cur=number(val==null?0:val,10000,name+' 等级')
   const qty=number(r.cnt==null?(r.count==null?1:r.count):r.cnt,100000,name+' 数量',1)
   const local=info&&lv?info[2][lv-1]:0
   const limit=r.maxLevel!=null?number(r.maxLevel,10000,name+' 等级上限',1):local||0
   const cap=cur<=limit?limit:0
   if(!locked&&info&&info[1])cat=info[1]
   if(!table.has(cat))table.set(cat,{title:cat,icon:icons[cat]==null?7:icons[cat],iconSrc:catIcons[cat]||'/assets/coc/home_th19.webp',rows:[],quantity:0,unknown:0,n:0,d:0})
   const g=table.get(cat)
   const key='v'+count
   g.quantity+=qty
   if(cap){g.n+=qty*cur;g.d+=qty*cap}else g.unknown+=qty
   const charged=r.supercharge!=null||r.supercharge_level!=null||r.super_charge!=null
   const special=charged?'超充':r.gear_up!=null?'改装 / 升级':(code===hallId&&r.weapon!=null?'大本营 / 武器':'')
   const action=special||((code===hallId||cap&&cur<cap)?cur+' → '+(cur+1)+' 级':cur+' 级 · 计时')
   const finish=timer?stamp+timer:0
   if(timer)jobs.push({key,name,action,finish,at:date(finish,false),quantity:qty,village,bb,icon:g.icon,iconSrc:pickIcon(name,cat),cat,interval:duration(timer)})
   g.rows.push({key,name,qty,cur,cap,finish,ending:finish?date(finish,false):'',pct:pct(cur,cap),special:charged?'超充 '+(r.supercharge||r.supercharge_level||r.super_charge||0):''})
  }
  for(const [key,title,alt] of bins){
   for(const r of rowsFor(key,alt)){
    add(title,r,key)
    if(r&&Array.isArray(r.types))for(const t of r.types){
     if(t&&Array.isArray(t.modules))for(const m of t.modules)if(m&&m.timer)add('建筑模块',m,'modules',true)
    }
   }
  }
  const groups=Array.from(table.values())
  if(!groups.length)return
  let n=0,d=0,unknown=0,quantity=0
  for(const g of groups){
   n+=g.n;d+=g.d;unknown+=g.unknown;quantity+=g.quantity;g.pct=pct(g.n,g.d)
   g.rows.sort((a,b)=>Number(!!b.finish)-Number(!!a.finish)||a.cur-b.cur)
  }
  const work=jobs.filter(x=>x.bb===bb).sort((a,b)=>a.finish-b.finish)
  views.push({village,lv,bb,quantity,unknown,total:pct(n,d),known:d>0,groups,jobs:work})
 }
 groupRows(false)
 groupRows(true)
 if(!views.length)fail('未找到村庄项目。请使用游戏数据导出，不能只填玩家标签')
 let source
 try{source=noTime?JSON.stringify(doc):raw.replace(/^\uFEFF/,'').trim()}catch(e){fail('JSON 嵌套层级过多，请检查文件')}
 if(source.length>LIMIT||byteCount(source)>LIMIT)fail('内容过长，无法保存')
 return {source,data:{...data,skipped},views}
}
function save(result){
 return api.write('village-v1',result.source)
}
function load(){
 const raw=api.read('village-v1','')
 return raw?inspect(raw):null
}
function exportFile(raw,kind){
 const fileName='village-'+kind+'-'+Date.now()+'.json'
 if(wx.savePreviewJSON)return wx.savePreviewJSON(raw,fileName)
 if(!wx.shareFileMessage||!wx.getFileSystemManager)return api.tip('当前环境不支持文件分享，请用复制 JSON')
 const fs=wx.getFileSystemManager()
 const filePath=wx.env.USER_DATA_PATH+'/'+fileName
 fs.writeFile({filePath,data:raw,encoding:'utf8',success(){
  wx.shareFileMessage({filePath,fileName,fail(e){if(!/cancel/.test(e.errMsg||''))api.tip('文件分享失败，请用复制 JSON')},complete(){fs.unlink({filePath,fail(){}})}})
 },fail(){api.tip('文件写入失败，请用复制 JSON')}})
}
module.exports={LIMIT,clock,inspect,example,save,load,exportFile}

