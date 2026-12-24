import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { loadYaml } from '@nera-static/test-utils'
import { cmsSuite } from '@nera-static/test-utils/cms'
import { CMS_FILE, ROOT, starterFiles } from './helpers.js'

const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf-8'))
const looks = pkg.nera.starter.variants.map(({ id }) => id)
const cmsFile = (id) => path.join(ROOT, 'variants', id, CMS_FILE)

// Where "New page" opens: the folder of the look's list page. Plain has none.
const NEW_PAGE_FOLDERS = {
    plain: {},
    werkbank: { 'pages/gallery.pug': 'projects' },
    sprechzeit: { 'pages/default.pug': 'team' },
    tresen: { 'pages/default.pug': 'menu' },
}

// Texts whose comma, as in `focus=62,85` or "Thursday, 7 pm", may also
// separate a list. Plain has no stacks.
const AMBIGUOUS_FIELDS = ['image', 'image_alt']
const STACK_TITLE = 'folder:pages/stacks.title'

for (const id of looks) {
    const { theme } = loadYaml(path.join(ROOT, 'variants', id, 'config/app.yaml'))
    cmsSuite({
        title: `variants/${id}/${CMS_FILE}`,
        file: cmsFile(id),
        // The shared legal pages included.
        pages: starterFiles(id, 'pages'),
        views: [path.join(ROOT, `node_modules/@nera-static/theme-${theme}/views`)],
        folders: NEW_PAGE_FOLDERS[id],
        listLayout: 'pages/list.pug',
        stringFields: id === 'plain' ? AMBIGUOUS_FIELDS : [...AMBIGUOUS_FIELDS, STACK_TITLE],
        untypedMappings: ['hero'],
        // What a stack's file needs but nobody edits.
        markers: { type: 'stack' },
    })
}

describe('the looks\' cms.yaml files together', () => {
    it('declare a field of the same layout identically, so a look switch keeps the editor', () => {
        const first = {}
        let compared = 0
        for (const id of looks) {
            for (const [key, pageType] of Object.entries(loadYaml(cmsFile(id)).page_types)) {
                if (key.startsWith('folder:')) continue
                for (const [name, field] of Object.entries(pageType.fields)) {
                    const where = `${key}.${name}`
                    if (where in first) {
                        expect(field, `${id}: ${where}`).toEqual(first[where])
                        compared += 1
                    } else {
                        first[where] = field
                    }
                }
            }
        }
        expect(compared).toBeGreaterThan(0)
    })
})
