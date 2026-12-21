// Run with Node.js. All data is synthetic. No game account or network service is used.
const assert=require('node:assert/strict')
const store=new Map()
global.wx={
 getStorageSync:k=>store.get(k)??'',
 setStorageSync:(k,x)=>store.set(k,structuredClone(x)),
 showToast(){}
}
const v=require('../miniprogram/services/village')
const t=1788900000
Date.now=()=>t*1000
const read=(obj,at=t)=>v.inspect(JSON.stringify(obj),at)
const demo=v.example(t)
const a=read(demo),[main,night]=a.views
assert.equal(main.lv,19)
assert.equal(night.lv,10)
assert.equal(main.jobs.length,4)
assert.equal(night.jobs.length,1)
assert.equal(main.unknown+night.unknown,0)
assert.deepEqual(main.jobs.map(j=>j.name),['X连弩','飞龙','弓箭女皇','独角兽'])
assert.equal(main.jobs[0].finish,t+8638)
assert.equal(v.clock(main.jobs,t+1).run[0].left,'02:23:57')
assert.equal(v.clock(main.jobs,t+8638).done.length,1)
assert.equal(v.clock(main.jobs,t+8638).run.length,3)
assert.equal(v.clock(main.jobs,t+300000).run.length,0)
assert.equal(main.groups.find(g=>g.title==='英雄').rows[0].cur,108)
assert.equal(v.clock(main.jobs,t).run[2].left,'1天 09:50:10')
assert.deepEqual(JSON.parse(a.source),demo)
assert.equal(v.inspect(JSON.stringify(demo,null,2),t).source,JSON.stringify(demo,null,2))
assert.throws(()=>v.inspect('村'.repeat(90000),t),/文件过大/)
const alt=read({townHallLevel:16,builderHallLevel:10,troops:[{name:'甲',level:1,maxLevel:4,village:'home'},{name:'乙',level:2,maxLevel:5,village:'builderBase'}]})
assert.deepEqual(alt.views.map(k=>k.total),[25,40])
assert.equal(v.inspect('\ufeff  '+a.source+'  ',t).data.stamp,t)
assert.equal(read({...demo,timestamp:t*1000}).views[0].jobs[0].finish,t+8638)
const raw={townHallLevel:12,buildings:[{data:1000008,lvl:11,cnt:2},{data:1000008,lvl:13,timer:44},{data:1000008,lvl:15}],arbitrary:{ok:true}}
const local=read(raw),x=local.views[0]
assert.equal(x.quantity,4)
assert.equal(x.groups[0].rows[0].cap,17)
assert.equal(x.total,73.5) // (11*2+13+15) / (17*4)
assert.equal(x.groups[0].rows.length,3)
assert(local.data.noTime)
assert.equal(v.inspect(local.source,t+10).views[0].jobs[0].finish,t+44)
assert.equal(JSON.parse(local.source).arbitrary.ok,true)
assert(v.save(local))
assert.equal(v.load().source,local.source)
assert.equal(v.clock(v.load().views[0].jobs,t+44).done.length,1)
const unknown=read({townHallLevel:12,heroes:[{data:28000001,lvl:70,timer:1}],helpers:[{data:93000002,lvl:1,helper_cooldown:333}],buildings:[{data:1000008,lvl:15},{data:888888,lvl:5,cnt:3},{data:1000001,lvl:12}],spells:[{data:26000000}]})
assert.equal(unknown.views[0].jobs.length,1)
assert.equal(unknown.data.skipped,1)
assert(unknown.views[0].unknown>=4)
assert.equal(read({buildings:[{data:123456789,lvl:4}]}).views[0].known,false)
const b=read({buildings2:[{data:1000034,lvl:10}],heroes2:[{data:28000005,lvl:30}],units2:[{data:4000042,lvl:16},{data:4000106,lvl:17}]}).views[0]
assert.equal(b.village,'夜世界')
assert.equal(b.groups.find(z=>z.title==='英雄').rows[0].cap,35)
assert.deepEqual(b.groups.find(z=>z.title==='兵种').rows.map(r=>r.cap),[20,20])
const special=read({buildings:[{data:1000001,lvl:18,weapon:4,timer:55},{data:1000009,lvl:21,supercharge:1,timer:66},{data:1000097,types:[{modules:[{data:102000033,lvl:1,timer:100}]}]}]})
assert.equal(special.views[0].jobs.length,3)
assert.equal(special.views[0].jobs[1].action,'超充')
for(const bad of ['','{','null','[]','{"tag":"#A"}','x'.repeat(v.LIMIT+1),'{"units":{}}','{"heroes":[null]}'])assert.throws(()=>v.inspect(bad,t))
for(const bad of [{lvl:0,cnt:-2},{lvl:3,timer:-60},{lvl:2.1},{lvl:2,cnt:0},{lvl:1,timer:'00:05'}])assert.throws(()=>read({units:[{data:4000005,...bad}]}))
assert.throws(()=>read({...demo,timestamp:t+301}))
assert.throws(()=>read({...demo,timestamp:1}))
assert.throws(()=>read({units:Array(1801).fill({data:4000005,lvl:5})}))
assert.equal(v.load().source,local.source)
assert.throws(()=>read({groups:[{items:[]}],plan:[]}),/未找到村庄项目/)
assert.equal(v.load().source,local.source)
let flow=[]
global.wx.env={USER_DATA_PATH:'local'}
global.wx.getFileSystemManager=()=>({writeFile(o){assert.equal(o.data,local.source);flow.push('write');o.success()},unlink(){flow.push('unlink')}})
global.wx.shareFileMessage=o=>{assert.match(o.fileName,/\.json$/);flow.push('choose');o.complete()}
v.exportFile(local.source,'player')
assert.deepEqual(flow,['write','choose','unlink'])
console.log('PASS: village JSON, caps, counts, unknowns, both villages, upgrade countdowns, validation, file callbacks')
