const api=require('../../services/station')
const ui=require('../../services/ui')
Page({
 data:{item:null,bind:{},hint:''},
 onLoad(q){
  this.id=q.id
  const item=api.one(q.id)
  if(!item)return
  this.setData({item,hint:q.rank?(api.ranking(item.lv,2,'usage').find(x=>x.id===q.id)||{}).hint||'':''})
  wx.setNavigationBarTitle({title:item.type?'配兵详情':'阵型详情'})
 },
 onShow(){this.fresh();this.t=setInterval(()=>this.fresh(),30000)},
 onHide(){clearInterval(this.t)},onUnload(){clearInterval(this.t)},
 fresh(){this.setData({bind:api.binding()})},
 like(){const item=api.like(this.id);this.setData({item});api.tip(item.liked?'已加入我的喜欢':'已取消喜欢')},
 view(){const src=this.data.item.image;wx.previewImage({current:src,urls:[src]})},
 copy(){this.fresh();api.copyLink(this.id,()=>this.openBind(),item=>this.setData({item}))},
 openBind:ui.openBind,
 back(){ui.go('library')}
})
