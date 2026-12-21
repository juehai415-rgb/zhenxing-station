const api=require('../../services/station')
const ui=require('../../services/ui')
Page({
 data:{likes:[],posts:[],bind:{},mode:0},
 onShow(){ui.showTab(this,4);const q=ui.jump('me');if(q)this.setData({mode:q.mode});this.refresh()},
 refresh(){
  this.setData({likes:api.read('likes',[]).map(api.one).filter(Boolean),posts:api.read('posts',[]),bind:api.binding()})
 },
 switchMode(e){this.setData({mode:e.currentTarget.dataset.i})},
 openBind:ui.openBind,detail:ui.detail,post:ui.post,
 pic(e){const {i,src}=e.currentTarget.dataset;wx.previewImage({current:src,urls:this.data.posts[i].images})},
 library(){ui.go('library')},
 help(){wx.showModal({title:'本机演示',content:'无需登录即可浏览、喜欢或提交演示稿。所有记录仅保存在当前设备，清除小程序数据后将丢失。未接入游戏账号或远程审核。',showCancel:false})}
})
