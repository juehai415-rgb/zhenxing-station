const api=require('./station')
function showTab(page,selected){
 const bar=page.getTabBar&&page.getTabBar()
 if(bar)bar.setData({selected})
}
function detail(e){
 const id=e.currentTarget.dataset.id||e.detail.id
 wx.navigateTo({url:'/pages/detail/index?id='+id})
}
function go(page,params){
 getApp().globalData.jump=params?{page,...params}:null
 wx.switchTab({url:'/pages/'+page+'/index'})
}
function jump(page){
 const app=getApp(),q=app.globalData.jump
 if(q&&q.page===page){app.globalData.jump=null;return q}
}
function select(items,done){
 wx.showActionSheet({itemList:items,success:r=>done(r.tapIndex)})
}
function openBind(){this.selectComponent('#binder').open()}
function post(){wx.navigateTo({url:'/pages/post/index'})}
function stop(){}
module.exports={showTab,go,jump,select,detail,post,openBind,stop}
