// The authors of the site citation ("Cite this page"), taken from the team on the About page
// (pages/components/Section/map/AboutMapData.js), so adding someone there adds them here.
// Order: as on the About page, except the name in config/project.yml → project_authors_last
// (e.g. "Di Giovanni"), which always goes last. If the team list is missing,
// project_authors from config/project.yml is used as it is.
import { collaborators } from '~/pages/components/Section/map/AboutMapData.js'

function short(c) {
  const initial = String(c.first_name || '').trim().charAt(0)
  return `${String(c.last_name || '').trim()}${initial ? ` ${initial}.` : ''}`
}

export function projectAuthors() {
  const { project_authors, project_authors_last } = __APP_ENV__
  const team = (collaborators || []).filter((c) => c.last_name)
  if (!team.length) return project_authors || ''
  const last = String(project_authors_last || '').trim().toLowerCase()
  const isLast = (c) => last && String(c.last_name).trim().toLowerCase() === last
  return [...team.filter((c) => !isLast(c)), ...team.filter(isLast)].map(short).join('; ')
}
