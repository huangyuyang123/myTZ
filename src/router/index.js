import {createRouter, createWebHashHistory} from 'vue-router'
import NotFound from '../views/NotFound.vue'
import Dashboard from '../views/Dashboard.vue'
import ServerDetail from '../views/ServerDetail.vue'
export default createRouter({
  history:createWebHashHistory(),
  scrollBehavior:(_to,_from,saved)=>saved || {top:0},
  routes:[
    {path:'/', component:Dashboard},
    {path:'/server/:id', component:ServerDetail},
    {path:'/:pathMatch(.*)*', component:NotFound}
  ]
})
