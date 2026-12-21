Component({
 options:{styleIsolation:"apply-shared"},
 data:{selected:0,items:['首页','阵容','配兵','工具','我的'],icons:['home','sword','cup','tool','user'],pages:['home','library','board','tools','me']},
 methods:{switchPage(e){const i=e.currentTarget.dataset.i;if(i!==this.data.selected)wx.switchTab({url:'/pages/'+this.data.pages[i]+'/index'})}}
})
