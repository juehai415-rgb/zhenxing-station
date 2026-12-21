Component({
 options:{styleIsolation:"apply-shared"},properties:{items:Array,value:Number},methods:{choose(e){this.triggerEvent('choose',{index:e.currentTarget.dataset.i})}}})
