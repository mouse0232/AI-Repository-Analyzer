import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    name: 'home',
    component: () => import('../views/HomeView.vue')
  },
  {
    path: '/config',
    name: 'config',
    component: () => import('../views/ConfigView.vue')
  },
  {
    path: '/tree/:owner/:repo',
    name: 'tree',
    component: () => import('../views/TreeView.vue')
  },
  {
    path: '/analyzing/:owner/:repo',
    name: 'analyzing',
    component: () => import('../views/AnalyzingView.vue')
  },
  {
    path: '/doc/:owner/:repo',
    name: 'doc',
    component: () => import('../views/DocView.vue')
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
