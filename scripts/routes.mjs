// Runs after the build. GitHub Pages only knows real files, so every page address gets its own copy of index.html.
// 404.html covers all other addresses (it opens the "Lost in space" page).
import { copyFileSync, existsSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { projects } from '../src/data/projects.js'

const pages = ['work', 'services', 'shots', 'about', 'contact', ...projects.map(p => `work/${p.slug}`)]
const copy = to => { mkdirSync(dirname(to), { recursive: true }); copyFileSync('dist/index.html', to) }

copy('dist/404.html')
for (const page of pages) {
  copy(`dist/${page}.html`)
  if (page === 'work' || existsSync(`dist/${page}`)) copy(`dist/${page}/index.html`)      // address shared with a picture folder
}
console.log(`${pages.length} page addresses ready`)
