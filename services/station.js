// 本地数据服务。页面只使用下面导出的方法，将来在这一层替换持久化和远端读取。
const cfg=require('../config/catalog')
const cocIcons=require('../config/icons')
const DAY=86400000, prefix='station-v2:'
function read(k,def){
  try { const x=wx.getStorageSync(prefix+k); return x===''||x==null?def:x }catch(e){return def}
}
function write(k,v){
  try {wx.setStorageSync(prefix+k,v);return true}
  catch(e){wx.showToast({title:'本机保存失败，请检查空间',icon:'none'});return false}
}
function tip(title){wx.showToast({title,icon:'none',duration:1900})}
function binding(now=Date.now()){
 const at=Number(read('bound',0)), age=now-at
 const left=at>0 && age>=0?Math.max(0,Math.ceil(7-age/DAY)):0
 return {at,left,valid:left>0,urgent:left<=1,text:left>1?'还剩 '+left+' 天':left===1?'仅剩 1 天，请续绑':at?'已过期，请重新绑定':'未绑定',action:at?'我已重新绑定':'我已绑定'}
}
function confirmBinding(){return write('bound',Date.now())}
function clipboard(text,done){
 wx.setClipboardData({data:text,success(){if(done)done()},fail(){tip('复制失败，请重试')}})
}
const teams=['雷翼突袭','重甲推进','冰霜飞阵','烈焰破墙','双翼环绕','护盾步阵','风暴俯冲','地面合围','龙翼绕后','雷霆突进','空中穿插','前排掩护','分路飞袭','双线推进','侧翼奇袭','冰封开路','纵深突袭','地面平推','飞翼迂回','中路强攻']
const plans=['传奇1 · 回字防三阵','传奇1 · 菱形核心阵','排位 · 护资源均衡阵','资源升级 · 仓库分置阵','传奇1 · 四角分仓岛阵','排位 · 均衡升级阵','排位 · 方格多区阵','资源升级 · 建筑分组阵']
function crest(i){return [0,1,6,5,0,4,2,1,0,2,6,4,0,5,8,6,0,1,2,1][i%20]}
function lineup(n){
 const pool=[2,3,6,4,5,8,9,7], a=[n%2?1:0]
 for(let i=0;i<5;i++)a.push(pool[(i*3+n+Math.floor(n/5))%8])
 return a.map((icon,j)=>({icon,name:cfg.icons[icon],qty:1+(n*3+j*5)%7}))
}
function record(type,lv,i){
 const id=[type,lv,i].join('-'), n=19-lv, isArmy=type===1
 const cat=isArmy?(i%2?0:1):[0,0,2,1,0,2,2,1][i]
 const server=cfg.servers[isArmy?(i>=20?1:0):(i%3===1?1:0)]
 const label=cfg.categories[type][cat]
 const tags=[label,isArmy?['边路','推进','控场','破防'][i%4]:['防三星','防空','护资源','分仓','防地面','日常','均衡','易升级'][i]]
 const day=18-((i+n*3)%15)
 return {id,i,lv,type,server,category:label,title:isArmy?teams[i%20]:plans[i],tags,
   image:'/assets/'+(isArmy?'crest'+crest(i)+'.png':'plan1.jpg'),
   units:isArmy?lineup(i):[],pin:i===0?'精选':i===1?'置顶':'',source:'小站演示库',
   link:'MOCK_'+(isArmy?'ARMY_':'BASE_')+id,baseCopies:167+(i*349+lv*41)%1683,baseLikes:8+(i*3+lv*5)%41,
   status:'示例',date:'2026-12-'+('0'+day).slice(-2),shortDate:'12/'+day,
   note:isArmy?'配兵构成和数量仅供演示。复制前核对大本等级与所在服务器。':['传奇杯 1 段高难防三阵参考布局，留意核心防御与陷阱分区。','资源保护与建筑升级分组布局，方便日常打鱼与规划升级。','排位赛常规防三/护资源/均衡阵，适合 13–19 本常规使用。'][cat]}
}
const base=[]
function readBasesText(){
 const fs=wx.getFileSystemManager&&wx.getFileSystemManager()
 if(!fs||!fs.readFileSync)throw new Error('no readFileSync')
 let err
 for(const p of ['/config/bases.json','config/bases.json']){try{return fs.readFileSync(p,'utf8')}catch(e){err=e}}
 throw err
}
function populateBases(){
 let real=[]
 try{const doc=JSON.parse(readBasesText());if(Array.isArray(doc.bases))real=doc.bases}catch(e){}
 const byLv={}
 real.forEach(b=>{const lv=Number(b.lv);if(!cfg.levels.includes(lv))return;(byLv[lv]=byLv[lv]||[]).push(b)})
 cfg.levels.forEach(lv=>{
  const list=byLv[lv]
  if(list&&list.length){
   const n=19-lv
   list.forEach((b,i)=>{
    const id=['0',lv,i].join('-')
    base.push({id,i,lv,type:0,server:'国际服',category:b.cat,title:b.title,tags:b.tags||[b.cat],
     image:b.image||'/assets/plan1.jpg',units:[],pin:i===0?'精选':i===1?'置顶':'',
     source:'clashofclans-layouts.com',link:b.link,baseCopies:0,baseLikes:0,
     status:'已核实',date:'2026-12-20',shortDate:'12/20',
     note:'国际服真实导入链接（国服与国际服不互通）。示意图暂为占位，导入前请确认大本等级。来源：'+b.src})
   })
  }else{
   for(let i=0;i<8;i++)base.push(record(0,lv,i))
  }
 })
}
populateBases()
function list(filter={}){
 const likes=read('likes',[]),counts=read('copies',{})
 return base.filter(x=>Object.keys(filter).every(k=>x[k]===filter[k])).map(x=>{
  const liked=likes.indexOf(x.id)>=0
  return {...x,liked,likes:x.baseLikes+Number(liked),copies:x.baseCopies+(counts[x.id]||0)}
 })
}
function one(id){return list({id})[0]}
function like(id){
 const ids=read('likes',[]),i=ids.indexOf(id)
 if(i===-1)ids.unshift(id);else ids.splice(i,1)
 write('likes',ids);return one(id)
}
function copyLink(id,blocked,success){
 const item=one(id)
 if(!item)return tip('方案不存在')
 if(!binding().valid)return blocked()
 clipboard(item.link,()=>{
  const map=read('copies',{});map[id]=(map[id]||0)+1;write('copies',map)
  if(success)success(one(id))
 })
}
// 流派榜数据优先读取远端云端 meta.json（配置 META_REMOTE_URL 后自动启用热更新），失败时自动回退本地缓存或代码包内置 config/meta.json。
const META_REMOTE_URL='' // 填入你的 HTTPS meta.json 地址，例如 https://your-bucket.cos.ap-guangzhou.myqcloud.com/meta.json
const META_CACHE_KEY='meta-remote-v1'
const RANGES=['top100','top500','top1000','legend1'],VERIFIED='已核实',PENDING='待核实'
let metaCache=null
let metaRefreshing=false
function readMetaText(){
 const fs=wx.getFileSystemManager&&wx.getFileSystemManager()
 if(!fs||!fs.readFileSync)throw new Error('no readFileSync')
 let err
 for(const p of ['/config/meta.json','config/meta.json']){try{return fs.readFileSync(p,'utf8')}catch(e){err=e}}
 throw err
}
function pct(v){return typeof v==='number'&&isFinite(v)&&v>=0&&v<=100?Math.round(v*10)/10:null}
function count(v){return Number.isInteger(v)&&v>=0?v:null}
function str(v){return typeof v==='string'?v.trim():''}
function strList(a){return Array.isArray(a)?a.map(str).filter(Boolean):[]}
function chipParts(t){const i=t.indexOf('×');return i>=0?{qty:'×'+t.slice(0,i).trim(),name:t.slice(i+1).trim()}:{qty:'',name:t.trim()}}
function chipName(t){return chipParts(t).name}
function chipify(a){return strList(a).map(text=>{const p=chipParts(text);return {text,qty:p.qty,name:p.name,icon:cocIcons[p.name]||''}})}
function parseHeroLine(line){
 const raw=str(line)
 if(!raw)return null
 const ci=raw.indexOf('：')
 if(ci<0)return {raw,hero:raw,heroIcon:cocIcons[raw]||'',pet:'',petIcon:'',equips:[]}
 const hero=raw.slice(0,ci).trim(),rest=raw.slice(ci+1).trim()
 const di=rest.indexOf('·')
 const pet=di>=0?rest.slice(0,di).trim():rest
 const eqStr=di>=0?rest.slice(di+1).trim():''
 const equips=eqStr?eqStr.split('/').map(x=>{const n=x.trim();return {name:n,icon:cocIcons[n]||''}}).filter(x=>x.name):[]
 return {raw,hero,heroIcon:cocIcons[hero]||'',pet,petIcon:cocIcons[pet]||'',equips}
}
function parseLoadout(l){
 if(!l||typeof l!=='object')return null
 const siege=str(l.siege),sp=chipParts(siege)
 return {troops:chipify(l.troops),siege,siegeQty:sp.qty,siegeName:sp.name,siegeIcon:cocIcons[sp.name]||'',spells:chipify(l.spells),
  ccTroops:chipify(l.ccTroops),ccSpells:chipify(l.ccSpells),heroes:strList(l.heroes).map(parseHeroLine).filter(Boolean)}
}
function parseMeta(doc){
 doc=doc&&typeof doc==='object'?doc:{}
 const armies=[],keys=new Set(),stats={},caps=doc.caps&&typeof doc.caps==='object'?doc.caps:{}
 const squads=Array.isArray(doc.squads)?doc.squads:[]
 ;(Array.isArray(doc.armies)?doc.armies:[]).forEach(a=>{
  const key=str(a&&a.key),name=str(a&&a.name)
  if(!key||!name||keys.has(key))return
  keys.add(key)
  const units=(Array.isArray(a.units)?a.units:[]).filter(u=>u&&str(u.name)).slice(0,6)
   .map((u,j)=>({icon:Number.isInteger(u.icon)&&u.icon>=0&&u.icon<=9?u.icon:j%10,iconSrc:cocIcons[str(u.name)]||'',name:str(u.name),qty:count(u.qty)}))
  armies.push({key,name,nameEn:str(a.nameEn),units,category:cfg.categories[1].includes(a.category)?a.category:cfg.categories[1][0],
   armyId:str(a.armyId),hint:str(a.hint),verified:a.status===VERIFIED})
 })
 ;(Array.isArray(doc.stats)?doc.stats:[]).forEach(s=>{
  if(!s||!keys.has(s.army)||!(Number(s.lv)===0||cfg.levels.includes(Number(s.lv)))||!RANGES.includes(s.range))return
  const source=str(s.source)||str(doc.defaultSource),statTime=str(s.statTime)||str(doc.defaultStatTime)
  stats[[s.army,Number(s.lv),s.range].join('|')]={usage:pct(s.usage),stars:pct(s.stars),samples:count(s.samples),
   source,statTime,verified:s.status===VERIFIED&&!!source&&!!statTime,loadout:parseLoadout(s.loadout)}
 })
 const t=doc.top200
 const top200=t&&t.topBase===200&&t.hasArmyDetails===true&&count(t.armySampleCount)>0&&Array.isArray(t.items)&&
  t.items.length&&t.items.every(x=>x&&str(x.key)&&str(x.name)&&['陆军','空军'].includes(x.category)&&count(x.samples)>0&&pct(x.usage)!=null)&&
  t.items.reduce((n,x)=>n+x.samples,0)<=t.armySampleCount&&str(t.source)&&str(t.window&&t.window.label)?t:null
 return {armies,stats,caps,squads,top200,error:''}
}
function isValidRemoteMeta(doc){
 if(!doc||typeof doc!=='object'||Array.isArray(doc))return false
 const parsed=parseMeta(doc)
 if(doc.top200!=null&&!parsed.top200)return false
 const statKeys=Object.keys(parsed.stats)
 if(parsed.armies.length<5||statKeys.length<5)return false
 // 防止异常/空数据覆盖线上好数据：确保至少有 5 条已核实统计记录且使用率在 0~100 之间
 const ok=statKeys.filter(k=>parsed.stats[k].verified&&parsed.stats[k].usage!=null)
 return ok.length>=5
}
function loadMeta(){
 if(metaCache)return metaCache
 // 1. 优先尝试上次从云端拉取并缓存的最新流派数据
 try{
  const cached=read(META_CACHE_KEY,'')
  if(cached){
   const doc=typeof cached==='string'?JSON.parse(cached):cached
   if(isValidRemoteMeta(doc)){metaCache=parseMeta(doc);return metaCache}
  }
 }catch(e){}
 // 2. 兜底回退代码包内置 config/meta.json
 try{metaCache=parseMeta(JSON.parse(readMetaText()))}
 catch(e){metaCache={armies:[],stats:{},caps:{},squads:[],error:'流派数据文件读取失败'}}
 return metaCache
}
function rebuildArmies(){
 for(let i=base.length-1;i>=0;i--)if(base[i].type===1)base.splice(i,1)
 Object.keys(armyIdByLvKey).forEach(k=>{delete armyIdByLvKey[k]})
 populateArmies()
}
function refreshMeta(onDone,customUrl){
 const url=str(customUrl||META_REMOTE_URL)
 if(!url||typeof wx==='undefined'||!wx.request){if(onDone)onDone(false,{reason:'not-configured'});return}
 if(metaRefreshing)return
 metaRefreshing=true
 wx.request({
  url,method:'GET',dataType:'json',timeout:8000,
  success(res){
   metaRefreshing=false
   const raw=res&&res.statusCode===200?res.data:null
   let doc=raw
   if(typeof raw==='string'){try{doc=JSON.parse(raw)}catch(e){doc=null}}
   if(!isValidRemoteMeta(doc)||(loadMeta().top200&&!parseMeta(doc).top200)){if(onDone)onDone(false,{reason:'invalid-data'});return}
   try{write(META_CACHE_KEY,JSON.stringify(doc))}catch(e){}
   metaCache=parseMeta(doc)
   rebuildArmies()
   if(onDone)onDone(true,{armies:metaCache.armies.length,stats:Object.keys(metaCache.stats).length})
  },
  fail(err){metaRefreshing=false;if(onDone)onDone(false,{reason:'network',err})}
 })
}
// 兵阵-配兵库直接从 meta.json 的已核实统计生成，不再使用假名演示配兵。
const armyIdByLvKey={}
function populateArmies(){
 const m=loadMeta(),armyLvs=cfg.armyLevels||cfg.levels
 armyLvs.forEach(lv=>{
  const rows=m.armies.map((a,i)=>{
   const s=m.stats[[a.key,lv,'top1000'].join('|')]
   return s&&s.verified&&a.verified?{a,i,s}:null
  }).filter(Boolean).sort((x,y)=>(y.s.usage==null?-1:y.s.usage)-(x.s.usage==null?-1:x.s.usage)||x.i-y.i)
  rows.forEach(({a,i,s},idx)=>{
   const id=['1',lv,idx].join('-')
   armyIdByLvKey[lv+'|'+a.key]=id
   const tags=[a.category]
   if(s.usage!=null)tags.push('使用率 '+s.usage.toFixed(1)+'%')
   if(s.stars!=null)tags.push('三星率 '+s.stars.toFixed(1)+'%')
   const noteParts=['全球前 1000（'+s.statTime+'）']
   if(s.usage!=null)noteParts.push('使用率 '+s.usage.toFixed(1)+'%')
   if(s.stars!=null)noteParts.push('三星率 '+s.stars.toFixed(1)+'%')
   if(s.samples!=null)noteParts.push('样本 '+s.samples+' 场')
   const note=noteParts.join(' · ')+(a.nameEn?'。英文名：'+a.nameEn:'')
   const cap=m.caps[String(lv)]||null
   const capText=cap?'兵营上限 '+cap.camp+' · 援兵 '+cap.cc+' · 法术 '+cap.spellsFactory+'+'+cap.ccSpells:''
   base.push({id,i:idx,lv,type:1,server:'全球',category:a.category,title:a.name,tags,
    image:(a.units[0]&&a.units[0].iconSrc)||('/assets/crest'+crest(i)+'.png'),units:a.units,loadout:s.loadout||null,capText,
    pin:idx===0?'精选':idx===1?'置顶':'',source:'Goofy Goblins',
    link:'MOCK_ARMY_'+id,baseCopies:0,baseLikes:0,
    status:VERIFIED,date:'2026-12-19',shortDate:'12/19',note})
  })
 })
}
populateArmies()
function ranking(lv,range,sort){
 // 每个分组独立：range='legend1' 时读取 lv=0 的传奇1全段位榜单，并关联对应配兵详情与药水。
 const m=loadMeta(),rk=RANGES[range]||'legend1',isLeague=rk==='legend1'
 const rows=m.armies.map((a,i)=>{
  const s=m.stats[[a.key,isLeague?0:lv,rk].join('|')]
  if(isLeague&&!s)return null
  const st=s||{}
  const nil=v=>v==null?null:v
  const usage=nil(st.usage),stars=nil(st.stars),samples=nil(st.samples),verified=!!st.verified&&a.verified
  const matchedId=armyIdByLvKey[(isLeague?19:lv)+'|'+a.key]||Object.keys(armyIdByLvKey).filter(k=>k.endsWith('|'+a.key)).map(k=>armyIdByLvKey[k])[0]||(a.armyId&&base.some(x=>x.id===a.armyId)?a.armyId:'')
  const refDetail=matchedId?base.find(x=>x.id===matchedId):null
  const lo=st.loadout||(refDetail&&refDetail.loadout)||null
  return {id:matchedId,key:a.key,order:i,name:a.name,category:a.category,
   status:verified?VERIFIED:PENDING,label:verified?a.category:a.category+' · '+PENDING,units:a.units,
   usageValue:usage,starsValue:stars,usage:usage==null?0:usage,stars:stars==null?0:stars,
   usageText:usage==null?PENDING:usage.toFixed(1)+'%',starsText:stars==null?PENDING:stars.toFixed(1)+'%',
   samples,plays:samples,playsText:samples==null?'样本'+PENDING:'样本 '+samples+' 场',
   source:st.source||'',statTime:st.statTime||'',hint:a.hint,icon:crest(i),leadIcon:(a.units[0]&&a.units[0].iconSrc)||'',
   spells:lo&&lo.spells?lo.spells.slice(0,5):[]}
 }).filter(Boolean).sort((a,b)=>{
  const x=a[sort+'Value'],y=b[sort+'Value']
  if(x==null||y==null)return x==null&&y==null?a.order-b.order:x==null?1:-1
  return y-x||a.order-b.order
 }).map((x,i)=>({...x,rank:i+1}))
 return rows
}
// 榜单页顶部标签、分组说明和页脚的数据来源文字。
function rankingInfo(lv,range){
 const m=loadMeta(),rows=ranking(lv,range,'usage'),ok=rows.filter(x=>x.status===VERIFIED)
 const uniq=arr=>arr.filter((v,i)=>v&&arr.indexOf(v)===i)
 const sources=uniq(ok.map(x=>x.source)),times=uniq(ok.map(x=>x.statTime)).sort()
 const badge=!rows.length?'暂无数据':ok.length===rows.length?VERIFIED:ok.length?'部分核实':PENDING
 const foot=m.error||(ok.length?'来源：'+sources.join('、')+' · 统计时间：'+(times.length>1?times[0]+' 至 '+times[times.length-1]:times[0]):'本组暂无已核实的统计数据')
 return {badge,note:'进攻流派 · '+rows.length+' 组',foot}
}
function clock(){
 const now=Date.now();let start=read('timer',0);if(!start){start=now;write('timer',start)}
 return cfg.events.map((title,i)=>{
 const secs=Math.max(0,Math.floor(([1046205,221093,421037,82945,962203,1256610][i]*1000+start-now)/1000))
 const time=[secs/3600%24,secs/60%60,secs%60].map(v=>('0'+Math.floor(v)).slice(-2)).join(':')
 const eventIcons=['/assets/coc/evt_cwl.webp','/assets/coc/evt_clangames.webp','/assets/coc/evt_raid.webp','/assets/coc/evt_trader.webp','/assets/coc/evt_legend.webp','/assets/coc/evt_goldpass.webp']
 return {title,icon:[1,4,5,9,0,8][i],iconSrc:eventIcons[i]||'',left:secs?(secs>=86400?Math.floor(secs/86400)+'天 ':'')+time:'已结束'}
 })
}
function addPost(d){
 const arr=read('posts',[])
 const entry={...d,id:Date.now(),state:d.feedback?'已收到':'待审核',date:new Date().toLocaleDateString()}
 return write('posts',[entry,...arr])
}
// 本地图片持久化接口，后期可以切换云存储，失败时清理本次刚保存的副本。
async function upload(paths){
 const fs=wx.getFileSystemManager(),saved=[]
 try{
 for(const tempFilePath of paths){
   const p=await new Promise((resolve,reject)=>fs.saveFile({tempFilePath,success:r=>resolve(r.savedFilePath),fail:reject}))
   saved.push(p)
 }
 return saved
 }catch(e){removeLocal(saved);throw e}
}
function removeLocal(paths){paths.forEach(filePath=>wx.getFileSystemManager().unlink({filePath,fail(){}}))}
function topStats(sort='usage'){
 const live=loadMeta().top200
 if(live){
  const rows=live.items.slice().sort((a,b)=>(pct(b[sort])??-1)-(pct(a[sort])??-1)||a.rank-b.rank)
  const totalAttacks=live.armySampleCount
  const listedAttacks=rows.reduce((n,x)=>n+x.samples,0)
  const groundAttacks=rows.filter(x=>x.category==='陆军').reduce((n,x)=>n+x.samples,0)
  const airAttacks=rows.filter(x=>x.category==='空军').reduce((n,x)=>n+x.samples,0)
  const percent=n=>(100*n/totalAttacks).toFixed(1)
  const items=rows.map((x,i)=>({...x,rank:i+1,id:'',leadIcon:'',usageText:pct(x.usage).toFixed(1)+'%',
   starsText:pct(x.stars)==null?PENDING:pct(x.stars).toFixed(1)+'%',shareBar:Math.min(100,Math.round(x.usage*3.4))}))
  return {scope:'全球前 200 采集样本',source:live.source,period:live.window.label,live:true,totalAttacks,listedAttacks,
   listedPct:percent(listedAttacks),groundPct:percent(groundAttacks),airPct:percent(airAttacks),otherPct:percent(totalAttacks-listedAttacks),
   groundAttacks,airAttacks,otherAttacks:totalAttacks-listedAttacks,count:items.length,items}
 }
 const rows=ranking(19,2,sort).filter(x=>x.usageValue!=null)
 const totalAttacks=55250
 const listedAttacks=rows.reduce((s,x)=>s+(x.samples||0),0)
 const groundAttacks=rows.filter(x=>x.category==='陆军').reduce((s,x)=>s+(x.samples||0),0)
 const airAttacks=rows.filter(x=>x.category==='空军').reduce((s,x)=>s+(x.samples||0),0)
 const listedPct=Math.round(listedAttacks/totalAttacks*1000)/10
 const otherPct=Math.max(0,Math.round((100-listedPct)*10)/10)
 const groundPct=Math.round(groundAttacks/totalAttacks*1000)/10
 const airPct=Math.round(airAttacks/totalAttacks*1000)/10
 const items=rows.map(x=>({...x,estPlayers:Math.round(x.usage*10),
  shareBar:Math.min(100,Math.round(x.usage*3.4))}))
 return {scope:'全球前 1000',source:'Goofy Goblins (goofygoblins.gg/meta)',period:'2026-12-13 至 2026-12-19',live:false,totalAttacks,listedAttacks,listedPct:listedPct.toFixed(1),otherPct:otherPct.toFixed(1),
  otherEstPlayers:Math.round(otherPct*10),
  groundAttacks,groundPct:groundPct.toFixed(1),groundEstPlayers:Math.round(groundPct*10),
  airAttacks,airPct:airPct.toFixed(1),airEstPlayers:Math.round(airPct*10),
  count:items.length,items}
}
module.exports={read,write,tip,binding,confirmBinding,clipboard,one,list,like,copyLink,ranking,rankingInfo,topStats,parseMeta,isValidRemoteMeta,refreshMeta,META_REMOTE_URL,clock,addPost,upload,removeLocal}

