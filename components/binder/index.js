const api=require('../../services/station')
const {code}=require('../../config/catalog')
Component({
 options:{styleIsolation:"apply-shared"},
 data:{visible:false,code,bind:{}},
 methods:{
  open(){this.setData({visible:true,bind:api.binding()})},
  dismiss(){this.setData({visible:false})},stop(){},
  copyCode(){api.clipboard(code)},
  confirm(){
   if(!api.confirmBinding())return
   this.dismiss();this.triggerEvent('updated',api.binding());api.tip('已记录 7 天，可复制示例链接')
  }
 }
})
