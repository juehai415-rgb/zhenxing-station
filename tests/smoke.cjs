// Run with node tests/smoke.cjs in this folder. No network or account.
const assert = require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'../miniprogram'), app=require('../miniprogram/app.json')
const store=new Map(),copied=[]
global.wx={
 getStorageSync:k=>store.get(k)??'',
 setStorageSync:(k,v)=>store.set(k,structuredClone(v)),
 setClipboardData(o){copied.push(o.data);o.success()},showToast(){},
 showModal({success}){success({confirm:true})},
 // 代码包文件按小程序根目录的绝对路径读取
 getFileSystemManager:()=>({readFileSync:(p,enc)=>fs.readFileSync(path.join(root,p),enc)})
}
const api=require('../miniprogram/services/station')
const cfg=require('../miniprogram/config/catalog')
let full=api.list()
assert.equal(full.length,new Set(full.map(x=>x.id)).size)
assert.equal(app.pages.length,7)
assert.equal(app.tabBar.list.length,5)
for(const x of app.tabBar.list)assert(app.pages.includes(x.pagePath))
const comp=new Set(['custom-tab-bar/index'])
for (const entry of app.pages) {
 const dir=path.join(root,entry)
 const decl=require(dir+'.json')
 for(let val of Object.values(decl.usingComponents))comp.add(val.substring(1))
}
for(const entry of [...app.pages,...comp]){
 const p=path.join(root,entry)
 for(const ext of ['js','wxml','wxss','json'])assert(fs.existsSync(p+'.'+ext),p+'.'+ext)
 let def
 global.Component=global.Page=o=>def=o
 require(p+'.js')
 const handlers=def.methods||def
 const markup=fs.readFileSync(p+'.wxml','utf8')
 for(const [,func] of markup.matchAll(/(?:bind|catch)[:a-z]+="([a-zA-Z]+)"/g))assert.equal(typeof handlers[func],'function',entry+' '+func)
 for(const [,ref] of markup.matchAll(/src="(\/assets\/[^"{]+)"/g))assert(fs.existsSync(path.join(root,ref)),ref)
}
for(const r of full){
 assert(fs.existsSync(path.join(root,r.image)))
 assert(r.link.startsWith('MOCK_')||r.link.startsWith('https://link.clashofclans.com/'),r.id+' '+r.link)
 assert(cfg.categories[r.type].includes(r.category))
 if(r.type)assert(r.units.length>=1&&r.units.length<=6)
}
const meta=JSON.parse(fs.readFileSync(path.join(root,'config/meta.json'),'utf8'))
for(let lv of (cfg.armyLevels||cfg.levels)){
 for(let range of [0,1,2])for(let key of ['usage','stars']){
  const result=api.ranking(lv,range,key)
  assert.equal(result.length,meta.armies.length)
  result.forEach((x,i)=>{
   assert(cfg.categories[1].includes(x.category))
   assert(x.units.length>=1&&x.units.length<=6)
   for(const u of x.units)assert(fs.existsSync(path.join(root,'/assets/unit'+u.icon+'.png')))
   if(x.id)assert(api.one(x.id))
   assert.equal(x.rank,i+1)
   if(x[key+'Value']==null)assert.equal(x[key+'Text'],'待核实')
   if(i){const a=result[i-1][key+'Value'],b=x[key+'Value'];if(b!=null)assert(a!=null&&a>=b)}
  })
  const info=api.rankingInfo(lv,range)
  assert(info.badge&&info.note&&info.foot)
 }
}
// meta.json 解析：只有「已核实」且有来源和统计时间的行算已核实，越界数值按空值处理
{
 const m=api.parseMeta({armies:[{key:'a',name:'A',category:'空军',status:'已核实',units:[{name:'x',qty:3}]},{key:'b',name:'B',category:'未知',units:[]},{key:'a',name:'重复'}],
  stats:[{army:'a',lv:19,range:'top1000',usage:52.34,stars:101,samples:-1,source:'S',statTime:'2026-12-20',status:'已核实'},
   {army:'b',lv:19,range:'top1000',usage:60,source:'',statTime:'2026-12-20',status:'已核实'},{army:'zz',lv:19,range:'top1000',usage:1},{army:'a',lv:3,range:'top1000',usage:1},{army:'a',lv:19,range:'top9',usage:1}]})
 assert.equal(m.armies.length,2);assert.equal(m.armies[1].category,'陆军')
 assert.deepEqual(Object.keys(m.stats),['a|19|top1000','b|19|top1000'])
 assert.deepEqual(m.stats['a|19|top1000'],{usage:52.3,stars:null,samples:null,source:'S',statTime:'2026-12-20',verified:true,loadout:null})
 assert.equal(m.stats['b|19|top1000'].verified,false)
}
let blocked=0
const copy=id=>api.copyLink(id,()=>blocked++)
const ids=['0-19-1','1-19-0']
ids.forEach(copy)
assert.equal(blocked,2)
assert.equal(copied.length,0)
api.confirmBinding()
const start=api.read('bound',0),day=86400000
assert.equal(api.binding(start).left,7)
assert.equal(api.binding(start+6*day).left,1)
assert(api.binding(start+7*day-1).valid)
assert(!api.binding(start+7*day).valid)
assert(!api.binding(start-1).valid)
ids.forEach(copy)
assert.equal(copied.length,2)
api.write('bound',start-7*day);ids.forEach(copy)
assert.equal(blocked,4)
assert.equal(copied.length,2)
assert(api.like(ids[0]).liked);assert(!api.like(ids[0]).liked)
api.addPost({feedback:true});api.addPost({feedback:false})
assert.deepEqual(api.read('posts',[]).map(x=>x.state),['待审核','已收到'])
// 用临时数据测排序：有数值的按降序，空值按文件顺序排在后面；文件读取失败时榜单为空
const fresh=doc=>{
 wx.getFileSystemManager=()=>({readFileSync:()=>{if(doc==null)throw new Error('missing');return JSON.stringify(doc)}})
 delete require.cache[require.resolve('../miniprogram/services/station')]
 return require('../miniprogram/services/station')
}
{
 const u=[{name:'x'}],armies=['p','q','r','s'].map(key=>({key,name:key,category:'陆军',status:'已核实',units:u,armyId:key==='p'?'1-19-0':key==='q'?'nope':''}))
 const st=(army,usage,stars)=>({army,lv:19,range:'top100',usage,stars,samples:10,source:'S',statTime:'2026-12-01',status:'已核实'})
 const t=fresh({armies,stats:[st('r',30,70),st('q',50,null),{...st('s',40,80),statTime:'2026-12-09'}]})
 assert.deepEqual(t.ranking(19,0,'usage').map(x=>x.key),['q','s','r','p'])
 assert.deepEqual(t.ranking(19,0,'stars').map(x=>x.key),['s','r','p','q'])
 assert.deepEqual(t.ranking(19,0,'usage').map(x=>x.id),['','','',''])
 assert.deepEqual(t.ranking(18,0,'usage').map(x=>x.key),['p','q','r','s'])
 assert.equal(t.ranking(19,0,'usage')[0].usageText,'50.0%')
 assert.deepEqual(t.rankingInfo(19,0),{badge:'部分核实',note:'进攻流派 · 4 组',foot:'来源：S · 统计时间：2026-12-01 至 2026-12-09'})
 const bad=fresh(null)
 assert.equal(bad.ranking(19,2,'usage').length,0)
 assert.equal(bad.rankingInfo(19,2).foot,'流派数据文件读取失败')
}
console.log('PASS: 7 pages, 5 components, '+full.length+' examples, 30 ranking permutations from meta.json, meta parsing, binding, copies, favorites, posts')

