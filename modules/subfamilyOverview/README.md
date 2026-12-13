# Subfamily overview pages

`/subfamilies/<Name>` (e.g. `/subfamilies/Ophioninae`): one page for each subfamily of
Ichneumonidae, read live from TaxonWorks. It brings together:

- header numbers (genera, species curated / not yet / world total, curation status), the
  same as the Subfamilies table (`pages/components/subfamilies/`);
- a strip of photographs (TaxonWorks images of the subfamily and below);
- the "at a glance" box (`panels/PanelSubfamilyProfile`): place in the family tree after
  Santos et al. (2026), species described over time, key works, newest species, fossils;
- the distribution map (`panels/PanelMapV2`) and the host summary
  (`panels/PanelAssociationsSummary`) of the subfamily's taxon page;
- the curation checklist kept in `pages/components/subfamilies/data/<Name>.js`.

The header menu "Subfamilies" (`src/components/Navbar/NavbarSubfamilies.vue`) lists every
subfamily, grouped as in the tree.
