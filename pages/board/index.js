const api=require('../../services/station')
const ui=require('../../services/ui')
const cfg=require('../../config/catalog')
const armyLvs=cfg.armyLevels||cfg.levels
const armyCats=['全部',...cfg.categories[1]]
Page({
 data:{mode:0,ranges:['前 100','前 500','前 1000','传奇1'],range:3,levels:armyLvs,lev:0,sort:0,limit:10,
   cat:0,cats:armyCats,search:false,query:'',orders:['使用率优先','复制最多','最新发布'],order:0,
   rows:[],info:{},lead:'',armies:[],top:null},
 onUnload(){this.closed=true},
 onShow(){
  ui.showTab(this,2)
  const j=ui.jump('board')
  if(j)this.setData({mode:j.mode||0,limit:10,cat:0,query:'',search:false})
  const savedLev=api.read('level',0)
  this.setData({lev:Math.min(Math.max(0,savedLev),armyLvs.length-1)});this.load()
  // 配置了 META_REMOTE_URL 时静默拉取最新云端流派数据，失败自动保持本地缓存/内置数据
  if(api.refreshMeta)api.refreshMeta(ok=>{if(ok&&!this.closed)this.load()})
 },
 load(){
  const {lev,range,sort,limit,mode,cat,query,order}=this.data,lv=armyLvs[lev]
  if(mode===0){
    const all=api.ranking(lv,3,sort?'stars':'usage')
    const key=sort?'starsValue':'usageValue',lead=all.length&&all[0][key]!=null?'传奇1'+(sort?'三星率':'使用率')+'最高':'数值待核实'
    this.setData({rows:all.slice(0,limit),more:all.length>limit,info:api.rankingInfo(lv,3),lead})
  }else if(mode===1){
    const filter={type:1,lv}
    if(cat)filter.category=armyCats[cat]
    let armies=api.list(filter).filter(x=>[x.title,...x.tags,x.server].join(' ').includes(query.trim()))
    if(order===1)armies.sort((a,b)=>b.copies-a.copies)
    if(order===2)armies.sort((a,b)=>b.date.localeCompare(a.date))
    this.setData({armies})
  }else{
    this.setData({top:api.topStats(sort?'stars':'usage')})
  }
 },
 change(e){
  const key=e.currentTarget.dataset.key
  this.setData({[key]:Number(e.currentTarget.dataset.i),limit:10});this.load();wx.pageScrollTo({scrollTop:0,duration:0})
 },
 filterCat(e){this.setData({cat:e.detail.index});this.load();wx.pageScrollTo({scrollTop:0,duration:0})},
 level(){
  ui.select(armyLvs.map(x=>x+' 本'),i=>{this.setData({lev:i,limit:10});api.write('level',i);this.load();wx.pageScrollTo({scrollTop:0,duration:0})})
 },
 toggleSearch(){this.setData({search:!this.data.search,query:''});this.load()},
 input(e){this.setData({query:e.detail.value});this.load()},
 sortArmy(){ui.select(this.data.orders,i=>{this.setData({order:i});this.load()})},
 resetArmy(){this.setData({cat:0,query:'',search:false,order:0});this.load()},
 more(){if(this.data.more){this.setData({limit:this.data.limit+10});this.load()}},
 onReachBottom(){if(this.data.mode===0)this.more()},
 open(e){
  const id=e.currentTarget.dataset.id
  if(!id)return api.tip('该流派暂无关联配兵方案')
  wx.navigateTo({url:'/pages/detail/index?rank=1&id='+id})
 },
 detail:ui.detail
})
