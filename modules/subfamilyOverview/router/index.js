export default [
  {
    name: 'subfamily-overview',
    path: '/subfamilies/:name',
    component: () => import('../SubfamilyOverview.vue')
  },
  // The old hand-made overview page
  { path: '/Acaenitinae', redirect: '/subfamilies/Acaenitinae' },
  // The old "Classification" page, now the full tree
  { path: '/taxonomy', redirect: '/classification' }
]
