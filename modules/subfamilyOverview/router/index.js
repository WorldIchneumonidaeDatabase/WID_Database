export default [
  {
    name: 'subfamily-overview',
    path: '/subfamilies/:name',
    component: () => import('../SubfamilyOverview.vue')
  },
  // The old hand-made overview page
  { path: '/Acaenitinae', redirect: '/subfamilies/Acaenitinae' }
]
