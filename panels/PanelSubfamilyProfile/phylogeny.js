// Where each subfamily sits in Ichneumonidae, after the phylogenomic tree of
// Santos et al. (2026), Current Biology 36: 6155–6167 (CC BY 4.0), topology A
// (Fig. 1D; analyses 1, 3–5) and Fig. 2 (analysis 1). Relationships among the
// groups differ between their analyses, mainly for Labeninae and Orthopelmatinae.

export const PHYLOGENY_SOURCE = {
  short: 'Santos et al. (2026)',
  full: 'Santos, B.F., Bossert, S., Kolasa, J., Broad, G.R., Bennett, A.M.R., Fernandes, D.R.R., Klopfstein, S., Rousse, P., Wahl, D.B. & Brady, S.G. (2026) Directional evolution of parasitoid strategies and contingent host shifts shape the radiation of Darwin wasps (Ichneumonidae). Current Biology, 36, 6155–6167.',
  doi: 'https://doi.org/10.1016/j.cub.2026.10.032'
}

// Tips of the backbone, with the subfamilies they contain and the colours of Fig. 2
export const GROUPS = {
  Xoridinae: { color: '#5b6b8c', members: ['Xoridinae'] },
  Ophioniformes: {
    color: '#9a5a1f',
    members: [
      'Anomaloninae', 'Banchinae', 'Campopleginae', 'Cremastinae', 'Ctenopelmatinae', 'Hybrizontinae',
      'Lycorininae', 'Mesochorinae', 'Metopiinae', 'Neorhacodinae', 'Nesomesochorinae', 'Ophioninae',
      'Oxytorinae', 'Sisyrostolinae', 'Stilbopinae', 'Tatogastrinae', 'Tersilochinae', 'Tryphoninae'
    ]
  },
  Orthopelmatinae: { color: '#3f7f72', members: ['Orthopelmatinae'] },
  Pimpliformes: {
    color: '#3f6f2f',
    members: [
      'Acaenitinae', 'Collyriinae', 'Cylloceriinae', 'Diacritinae', 'Diplazontinae', 'Orthocentrinae',
      'Pimplinae', 'Poemeniinae', 'Rhyssinae'
    ]
  },
  Labeninae: { color: '#7b3f9e', members: ['Labeninae'] },
  Ichneumoniformes: {
    color: '#2f6fa3',
    members: ['Adelognathinae', 'Agriotypinae', 'Ateleutinae', 'Cryptinae', 'Ichneumoninae', 'Microleptinae', 'Phygadeuontinae']
  },
  Brachycyrtiformes: { color: '#d0641e', members: ['Brachycyrtinae', 'Claseinae', 'Eucerotinae', 'Pedunculinae'] }
}

// Topology A: (Xoridinae, (Ophioniformes, (Orthopelmatinae, ((Pimpliformes, Labeninae), (Ichneumoniformes, Brachycyrtiformes)))))
export const TREE = ['Xoridinae', ['Ophioniformes', ['Orthopelmatinae', [['Pimpliformes', 'Labeninae'], ['Ichneumoniformes', 'Brachycyrtiformes']]]]]

// Subfamilies not recovered as monophyletic in their main tree (Table S10, analysis 1)
export const NOTES = {
  Banchinae: 'not monophyletic in this tree: Stilbopinae fall inside it',
  Stilbopinae: 'not monophyletic in this tree: its genera fall within Banchinae',
  Cryptinae: 'monophyletic only without Notocampsis in this tree',
  Ctenopelmatinae: 'not monophyletic in this tree (several separate lineages)',
  Cylloceriinae: 'not monophyletic in this tree',
  Diacritinae: 'not monophyletic in this tree: Diacritus and Ortholaba separate',
  Mesochorinae: 'monophyletic only without Chineater, which groups with Metopiinae',
  Metopiinae: 'monophyletic only with Chineater (Mesochorinae) included',
  Orthocentrinae: 'not monophyletic in this tree',
  Phygadeuontinae: 'not monophyletic in this tree',
  Pimplinae: 'not monophyletic in this tree (monophyletic in amino-acid analyses)',
  Poemeniinae: 'monophyletic only without Rodrigama in this tree',
  Tryphoninae: 'monophyletic only with Neorhacodes (Neorhacodinae) included'
}

export function groupOf(subfamily) {
  return Object.entries(GROUPS).find(([, g]) => g.members.includes(subfamily))?.[0] || null
}
