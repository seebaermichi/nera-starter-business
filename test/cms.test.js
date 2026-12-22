import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { isPlainObject } from '@nera-static/plugin-utils/values'
import { frontmatter, loadYaml, parseYaml } from '@nera-static/test-utils'
import { ROOT, starterFiles } from './helpers.js'

const CMS_FILE = 'config/cms.yaml'
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf-8'))
const looks = pkg.nera.starter.variants.map(({ id }) => id)

// Format v1, as nera-pro reads it (file-service/src/cms.js, types.js). A key
// outside these lists is a typo or a flow-mapping value cut at an unquoted
// comma (`help: a, b` makes `b` a key).
const PAGE_TYPE_KEYS = ['label', 'folder', 'fields']
const FIELD_KEYS = ['label', 'help', 'type', 'entries']
const ENTRY_KEYS = ['label', 'help']
const FITS_TYPE = {
    string: (value) => typeof value === 'string',
    boolean: (value) => typeof value === 'boolean',
    date: (value) => value instanceof Date,
    number: (value) => typeof value === 'number',
    list: (value) => Array.isArray(value) && !value.some(isPlainObject),
    list_of_objects: (value) => Array.isArray(value) && value.every(isPlainObject),
}

// Where "New page" opens: the folder of the look's list page. Plain has none.
const NEW_PAGE_FOLDERS = {
    plain: {},
    werkbank: { 'pages/gallery.pug': 'projects' },
    sprechzeit: { 'pages/default.pug': 'team' },
    tresen: { 'pages/default.pug': 'menu' },
}

// The one mapping among the sample values, for which format v1 has no type.
const UNTYPED_MAPPING = 'hero'

// Texts whose sample values Nera Pro cannot settle on its own: a comma, as in
// `focus=62,85` or "Thursday, 7 pm", may also separate a list.
const AMBIGUOUS_FIELDS = ['image', 'image_alt']
const STACKS_TYPE = 'folder:pages/stacks'
const isAmbiguousText = (pageType, name) =>
    AMBIGUOUS_FIELDS.includes(name) || (pageType === STACKS_TYPE && name === 'title')

// A page without a layout is typed by its folder, as nera-pro's groupKeyOf
// writes it.
const FOLDER_PREFIX = 'folder:'
const pageTypeOf = ({ file, front }) => front.layout ?? `${FOLDER_PREFIX}${path.posix.dirname(file)}`

/** What a page's file needs but nobody edits: the layout, and a stack's marker. */
const isMarker = (key, value) => key === 'layout' || (key === 'type' && value === 'stack')

function expectTexts(where, declaration, keys) {
    expect(isPlainObject(declaration), where).toBe(true)
    for (const key of Object.keys(declaration)) expect(keys, `${where} key`).toContain(key)
    expect(declaration.label, `${where}.label`).toEqual(expect.stringMatching(/\S/))
    if ('help' in declaration) expect(declaration.help, `${where}.help`).toEqual(expect.stringMatching(/\S/))
}

/** A look's cms.yaml and sample pages, the shared legal pages included. */
function readLook(id) {
    const dir = path.join(ROOT, 'variants', id)
    const source = fs.readFileSync(path.join(dir, CMS_FILE), 'utf-8')
    return {
        dir,
        source,
        cms: parseYaml(source),
        pages: Object.entries(starterFiles(id, 'pages')).map(([file, from]) => ({ file, front: frontmatter(from) })),
    }
}

describe.each(looks)('variants/%s/config/cms.yaml', (id) => {
    const { dir, source, cms, pages } = readLook(id)
    const pageTypes = Object.entries(cms.page_types)
    const fields = pageTypes.flatMap(([key, pageType]) =>
        Object.entries(pageType.fields).map(([name, field]) => ({ key, name, where: `${key}.${name}`, field })))

    it('says that only Nera Pro reads it, and declares format version 1 first', () => {
        expect(source.split('\n')[0]).toBe('# Read by Nera Pro only; Nera ignores this file.')
        expect(Object.keys(cms)).toEqual(['version', 'page_types'])
        expect(cms.version).toBe(1)
    })

    it('declares exactly the page types of the sample pages', () => {
        expect(pages.length).toBeGreaterThan(0)
        expect(Object.keys(cms.page_types).sort()).toEqual([...new Set(pages.map(pageTypeOf))].sort())
    })

    it('keys every page type with a layout by a view of the look\'s theme', () => {
        const { theme } = loadYaml(path.join(dir, 'config', 'app.yaml'))
        const views = path.join(ROOT, 'node_modules', '@nera-static', `theme-${theme}`, 'views')
        const layouts = Object.keys(cms.page_types).filter((key) => !key.startsWith(FOLDER_PREFIX))
        expect(layouts.length).toBeGreaterThan(0)
        for (const layout of layouts) expect(fs.existsSync(path.join(views, layout)), layout).toBe(true)
    })

    it('puts new pages only into the folder of the look\'s list page', () => {
        const folders = pageTypes.filter(([, pageType]) => 'folder' in pageType)
            .map(([key, { folder }]) => [key, folder])
        expect(Object.fromEntries(folders)).toEqual(NEW_PAGE_FOLDERS[id])
        for (const [key, folder] of folders) {
            const inFolder = pages.filter(({ file }) => path.posix.dirname(file) === `pages/${folder}`)
            const types = inFolder.map(pageTypeOf)
            expect(types, folder).toContain('pages/list.pug')
            expect(types, folder).toContain(key)
        }
    })

    it('labels every page type, field and entry, with known keys and types only', () => {
        for (const [key, pageType] of pageTypes) {
            expectTexts(key, pageType, PAGE_TYPE_KEYS)
            expect(isPlainObject(pageType.fields), `${key}.fields`).toBe(true)
        }
        for (const { where, field } of fields) {
            expectTexts(where, field, FIELD_KEYS)
            if ('type' in field) expect(Object.keys(FITS_TYPE), `${where}.type`).toContain(field.type)
        }
    })

    it('gives every list_of_objects field its entries, and no other field', () => {
        for (const { where, field } of fields) {
            expect('entries' in field, `${where}.entries`).toBe(field.type === 'list_of_objects')
            if (!('entries' in field)) continue
            expect(Object.keys(field.entries).length, `${where}.entries`).toBeGreaterThan(0)
            for (const [name, entry] of Object.entries(field.entries)) {
                expectTexts(`${where}.entries.${name}`, entry, ENTRY_KEYS)
            }
        }
    })

    it('types the texts whose comma could pass for a list as string', () => {
        const ambiguous = fields.filter(({ key, name }) => isAmbiguousText(key, name))
        expect(ambiguous.length).toBeGreaterThan(0)
        for (const { where, field } of ambiguous) expect(field.type, where).toBe('string')
    })

    it('declares every key the sample pages write, with a type its value fits', () => {
        for (const { file, front } of pages) {
            const declared = cms.page_types[pageTypeOf({ file, front })].fields
            for (const [key, value] of Object.entries(front)) {
                if (isMarker(key, value)) continue
                const where = `${file}: ${key}`
                const field = declared[key]
                expect(field, where).toBeDefined()
                if (key === UNTYPED_MAPPING) {
                    expect(field.type, where).toBeUndefined()
                    expect(isPlainObject(value), where).toBe(true)
                    continue
                }
                expect(FITS_TYPE[field.type ?? 'string'](value), where).toBe(true)
                if (field.type !== 'list_of_objects') continue
                for (const entry of value) {
                    for (const name of Object.keys(entry)) expect(field.entries, where).toHaveProperty(name)
                }
            }
        }
    })
})

describe('the looks\' cms.yaml files together', () => {
    it('declare a field of the same layout identically, so a look switch keeps the editor', () => {
        const first = {}
        let compared = 0
        for (const id of looks) {
            for (const [key, pageType] of Object.entries(readLook(id).cms.page_types)) {
                if (key.startsWith(FOLDER_PREFIX)) continue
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
