const api=require('../../services/station')
const ui=require('../../services/ui')
const cfg=require('../../config/catalog')
Page({
 data:{code:cfg.code,bind:{},events:[],hot:[],level:19,more:false,shortcuts:['找阵容','找配兵','查进度','去投稿'],
  icons:['/assets/coc/home_th19.webp','/assets/coc/troop_pekka_titan_squad.webp','/assets/coc/home_progress.webp','/assets/coc/home_post.webp']},
 onShow(){ui.showTab(this,0);this.refresh();this.timer=setInterval(()=>this.tick(),1000)},
 onHide(){clearInterval(this.timer)},onUnload(){clearInterval(this.timer)},
 tick(){this.setData({events:api.clock().slice(0,this.data.more?6:2)});if(this.data.bind.text!==api.binding().text)this.setData({bind:api.binding()})},
 refresh(){
  const level=cfg.levels[Math.min(Math.max(0,api.read('level',0)),cfg.levels.length-1)]
  const hot=api.list({type:0,lv:19,category:'传奇1'}).sort((a,b)=>b.copies-a.copies).slice(0,2)
  this.setData({level,bind:api.binding(),hot});this.tick()
 },
 expand(){this.setData({more:!this.data.more});this.tick()},
 rank(){ui.go('board',{mode:0})},
 shortcut(e){const i=e.currentTarget.dataset.i;if(i===0)ui.go('library',{type:0});else if(i===1)ui.go('board',{mode:1});else if(i===2)ui.go('tools');else ui.post()},
 copyCode(){api.clipboard(cfg.code)},openBind:ui.openBind,detail:ui.detail,
 all(){ui.go('library',{lev:0,cat:1})}
})
