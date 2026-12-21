Component({
 options:{styleIsolation:"apply-shared"},properties:{item:Object,grid:Boolean},methods:{open(){this.triggerEvent('open',{id:this.data.item.id})}}})
