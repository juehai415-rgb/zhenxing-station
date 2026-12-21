const api=require('../../services/station')
const ui=require('../../services/ui')
const cfg=require('../../config/catalog')
Page({
 data:{feedback:false,kinds:['功能建议','阵型求助','问题反馈'],kind:0,type:0,levels:cfg.levels,lev:0,server:0,servers:cfg.servers,categories:cfg.categories[0],cat:0,images:[],title:'',link:'',text:'',message:'',contact:'',busy:false},
 onLoad(){this.setData({lev:api.read('level',0)})},
 mode(e){if(!this.data.busy)this.setData({feedback:e.currentTarget.dataset.i===1})},
 input(e){this.setData({[e.currentTarget.dataset.k]:e.detail.value})},
 pick(e){
  const key=e.currentTarget.dataset.k, val=Number(e.detail.value)
  this.setData({[key]:val})
  if(key==='type')this.setData({categories:cfg.categories[val],cat:0})
 },
 add(){
  const remain=3-this.data.images.length
  if(remain<=0||this.data.busy)return
  wx.chooseMedia({count:remain,mediaType:['image'],sourceType:['album','camera'],sizeType:['compressed'],
   success:r=>{
    const selected=r.tempFiles.filter(f=>f.size<=3*1024*1024)
    this.setData({images:[...this.data.images,...selected.map(f=>f.tempFilePath)].slice(0,3)})
    if(selected.length<r.tempFiles.length)api.tip('请选用不超过 3 MB 的图片')
   },fail:e=>{if(!e.errMsg.includes('cancel'))api.tip('图片未读取，请检查相册授权')}})
 },
 remove(e){if(this.data.busy)return;this.setData({images:this.data.images.filter((_,i)=>i!==e.currentTarget.dataset.i)})},
 zoom(e){wx.previewImage({urls:this.data.images,current:e.currentTarget.dataset.src})},
 async submit(){
  const d=this.data
  if(d.busy)return
  if(d.feedback&&!d.message.trim())return api.tip('请填写反馈内容')
  if(!d.feedback){
   if(!d.title.trim())return api.tip('请填写标题')
   if(!d.images.length)return api.tip('请至少添加一张截图')
   if(!/^(https:\/\/[^\s]+|MOCK_[A-Za-z0-9_-]+)$/.test(d.link.trim()))return api.tip('请填写 HTTPS 链接或 MOCK_TEST')
   if(!d.text.trim())return api.tip('请填写方案说明')
  }
  this.setData({busy:true})
  let paths=[]
  try{
   if(!d.feedback)paths=await api.upload(d.images)
   const entry=d.feedback?{feedback:true,kind:d.kinds[d.kind],text:d.message.trim(),contact:d.contact.trim(),images:[]}:
    {feedback:false,type:d.type,title:d.title.trim(),lv:d.levels[d.lev],category:d.categories[d.cat],server:d.servers[d.server],link:d.link.trim(),text:d.text.trim(),images:paths}
   if(!api.addPost(entry)){api.removeLocal(paths);return}
   ui.go('me',{mode:1})
  }catch(e){api.tip('图片保存失败，请换用较小的图片重试')}
  finally{this.setData({busy:false})}
 }
})
