export default [
  { name: 'genus-overview', path: '/genera/:name', component: () => import('../GenusOverview.vue') },
  { name: 'authors', path: '/authors', component: () => import('../AuthorsPage.vue') },
  { name: 'depositories', path: '/depositories', component: () => import('../DepositoriesPage.vue') },
  { name: 'hosts', path: '/hosts', component: () => import('../HostsPage.vue') },
  { name: 'gallery', path: '/gallery', component: () => import('../GalleryPage.vue') },
  { name: 'guide', path: '/guide', component: () => import('../GuidePage.vue') }
]
