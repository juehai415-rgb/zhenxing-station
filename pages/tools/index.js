const v=require('../../services/village')
const ui=require('../../services/ui')
const api=require('../../services/station')
const top=()=>wx.pageScrollTo({scrollTop:0,duration:0})
Page({
 data:{entry:true,error:'',saved:false,pending:false,meta:{},groups:[],options:[],run:[],done:[],opened:-1,detail:[],only:false,expanded:false,raw:''},
 onLoad(){
  try{this.saved=v.load()}catch(e){this.setData({error:'本地数据无法读取，请重新导入'})}
  if(this.saved)this.open(this.saved,false)
 },
 onShow(){ui.showTab(this,3);this.visible=true;this.start()},
 onHide(){this.visible=false;this.stop();if(this.data.entry&&this.raw)this.setData({raw:this.raw})},
 onUnload(){this.closed=true;this.onHide()},
 stop(){clearInterval(this.handle);this.handle=null},
 start(){
  this.stop()
  if(!this.visible||this.data.entry||!this.view)return
  const tick=()=>{
   const state=v.clock(this.view.jobs)
   this.setData(state.run.length===this.data.run.length?{run:state.run}:state)
   if(!state.run.length)this.stop()
  }
  tick()
  if(this.data.run.length)this.handle=setInterval(tick,1000)
 },
 input(e){this.raw=e.detail.value},
 submit(){this.parse(this.raw||'')},
 parse(raw){
  try{this.open(v.inspect(raw),true)}catch(e){this.setData({error:e.message,raw:this.raw||''})}
 },
 file(){
  if(!wx.chooseMessageFile)return api.tip('请直接粘贴 JSON')
  const error=()=>this.setData({error:'文件读取失败，可改用粘贴 JSON',raw:this.raw||''})
  wx.chooseMessageFile({count:1,type:'file',extension:['json'],success:r=>{
   const f=r.tempFiles[0]
   if(!f)return error()
   if(f.size>v.LIMIT)return this.setData({error:'请选择 256 KB 以内的 JSON 文件',raw:this.raw||''})
   wx.getFileSystemManager().readFile({filePath:f.path,encoding:'utf8',success:r=>{if(!this.closed&&this.data.entry)this.parse(r.data)},fail:error})
  },fail:e=>{if(!/cancel/.test(e.errMsg||''))error()}})
 },
 demo(){this.open(v.inspect(JSON.stringify(v.example())),false,true)},
 enter(){
  this.stop();this.current=null;this.view=null;this.raw=''
  this.setData({entry:true,tryout:false,error:'',raw:'',saved:!!this.saved,run:[],done:[],meta:{},groups:[],detail:[],pending:false})
  top()
 },
 cancel(){if(this.saved)this.open(this.saved,false);else this.enter()},
 open(r,pending,tryout=false){
  this.raw='';this.current=r
  const old=this.saved&&this.saved.data
  let notice=''
  if(pending&&old){
   notice='保存后将替换 '+old.name+' 的记录。'
   if(old.stamp>r.data.stamp)notice='这份数据比已保存的记录旧。'+notice
  }
  this.setData({entry:false,tryout,error:'',raw:'',saved:!!this.saved,notice,meta:r.data,pending,
   options:r.views.map(x=>x.village+(x.lv?' · '+x.lv+' 本':''))})
  this.display(0);top()
 },
 switchView(e){this.display(Number(e.currentTarget.dataset.i))},
 display(i){
  const x=this.view=this.current.views[i]
  const {lv,total,quantity,unknown,known,village}=x
  this.setData({i,lv,total,quantity,unknown,known,village,expanded:false,only:false,...v.clock(x.jobs)})
  this.populate(false);this.start()
 },
 populate(only){
  this.selected=this.view.groups.map(g=>({...g,rows:g.rows.filter(r=>!only||!r.cap||r.cur<r.cap)})).filter(g=>g.rows.length)
  const groups=this.selected.map(g=>({title:g.title,pct:g.pct,icon:g.icon,iconSrc:g.iconSrc,known:g.d>0,quantity:g.rows.reduce((n,r)=>n+r.qty,0)}))
  this.setData({groups,only,opened:-1,detail:[]})
 },
 filter(){this.populate(!this.data.only)},
 expand(e){
  const i=Number(e.currentTarget.dataset.i),opened=i===this.data.opened?-1:i
  this.setData({opened,detail:opened<0?[]:this.selected[opened].rows})
 },
 finished(){this.setData({expanded:!this.data.expanded})},
 commit(){
  const r=this.current
  if(!r||!this.data.pending)return
  if(v.save(r)){this.saved=r;this.setData({saved:true,pending:false,notice:''});api.tip('已保存到本机')}
 },
 erase(){
  wx.showModal({title:'移除本机记录？',content:'仅清除本机保存的村庄数据。已导出的文件会保留。',confirmColor:'#bb3932',confirmText:'移除',success:r=>{
   if(r.confirm&&api.write('village-v1','')){this.saved=null;this.enter()}
  }})
 },
 send(){
  const source=this.current.source
  wx.showActionSheet({itemList:[wx.savePreviewJSON?'下载 .json 文件':'分享 .json 文件','复制 JSON 文本'],success:r=>{
   if(r.tapIndex===0)v.exportFile(source,'player')
   else if(r.tapIndex===1)api.clipboard(source,()=>api.tip('已复制 JSON'))
  }})
 }
})
