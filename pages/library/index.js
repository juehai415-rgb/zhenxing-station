const api=require('../../services/station')
const ui=require('../../services/ui')
const cfg=require('../../config/catalog')
const optsFor=lv=>['全部',...(lv===19?cfg.categories[0]:cfg.categories[0].filter(x=>x!=='传奇1'))]
Page({
 data:{levels:cfg.levels,levelTabs:cfg.levels.map(x=>x+' 本'),lev:0,cat:0,search:false,query:'',grid:false,
   options:optsFor(19),servers:['全服',...cfg.servers],server:0,orders:['精选优先','复制最多','最新发布'],order:0,items:[]},
 onShow(){
  ui.showTab(this,1)
  const jump=ui.jump('library')
  const lev=jump&&jump.lev!=null?jump.lev:Math.min(Math.max(0,api.read('level',0)),cfg.levels.length-1)
  const options=optsFor(cfg.levels[lev])
  const grid=api.read('grid',false)
  if(jump&&jump.lev!=null)api.write('level',lev)
  const cat=jump?Math.min(jump.cat||0,options.length-1):Math.min(this.data.cat,options.length-1)
  this.setData({lev,options,cat,grid})
  if(jump)this.setData({query:'',server:0,search:false,order:0})
  this.load()
 },
 load(){
  const {lev,cat,query,order,server,servers,options}=this.data
  const filter={type:0,lv:cfg.levels[lev]}
  if(cat&&options[cat])filter.category=options[cat]
  if(server)filter.server=servers[server]
  let items=api.list(filter).filter(x=>[x.title,...x.tags,x.server].join(' ').includes(query.trim()))
  if(order===1)items.sort((a,b)=>b.copies-a.copies)
  if(order===2)items.sort((a,b)=>b.date.localeCompare(a.date))
  this.setData({items})
 },
 change(e){
  const key=e.currentTarget.dataset.key,idx=e.detail.index
  if(key==='lev'){
   const options=optsFor(cfg.levels[idx])
   this.setData({lev:idx,options,cat:0})
   api.write('level',idx)
  }else{
   this.setData({[key]:idx})
  }
  this.load();wx.pageScrollTo({scrollTop:0,duration:0})
 },
 search(){this.setData({search:!this.data.search,query:''});this.load()},
 input(e){this.setData({query:e.detail.value});this.load()},
 switchView(){this.setData({grid:!this.data.grid});api.write('grid',this.data.grid)},
 choose(e){
  const key=e.currentTarget.dataset.key
  ui.select(this.data[key+'s'],i=>{this.setData({[key]:i});this.load()})
 },
 reset(){this.setData({cat:0,server:0,query:'',search:false,order:0});this.load()},
 detail:ui.detail,post:ui.post
})
