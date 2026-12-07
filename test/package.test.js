import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { satisfiesFloor } from '@nera-static/plugin-utils/guard'
import { listFiles, loadYaml, parseYaml } from '@nera-static/test-utils'

const ROOT = path.resolve(import.meta.dirname, '..')
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf-8'))

// The plugins every variant's site gets (ROADMAP-ai.md L5, ROADMAP-themes.md
// §S21; plan D4).
const SHARED_DEPENDENCIES = [
    '@nera-static/plugin-contact-form',
    '@nera-static/plugin-images',
    '@nera-static/plugin-navigation',
    '@nera-static/plugin-one-page',
    '@nera-static/plugin-sitemap',
    '@nera-static/plugin-social-media-links',
    '@nera-static/plugin-stacks',
    '@nera-static/plugin-structured-data',
]

// The themes of the four looks; each variant names its own (V-D2), and a
// theme is a dependency only once its variant is declared, so the CLI never
// merges it into another look's site as a shared one.
const THEMES = [
    '@nera-static/theme-business',
    '@nera-static/theme-sprechzeit',
    '@nera-static/theme-tresen',
    '@nera-static/theme-werkbank',
]
const VARIANT_THEMES = pkg.nera.starter.variants.flatMap((variant) => variant.dependencies)

// The default variant, and where its own files sit (V-D1).
const DEFAULT_VARIANT = 'plain'
const VARIANT = path.join(ROOT, 'variants', DEFAULT_VARIANT)

/** A starter file as the default variant's site gets it: its own, else the shared one. */
const source = (file) => fs.existsSync(path.join(VARIANT, file)) ? path.join(VARIANT, file) : path.join(ROOT, file)

describe('package.json starter contract', () => {
    it('names the starter with a label and a description', () => {
        expect(pkg.nera.starter.label).toBe('Business')
        expect(pkg.nera.starter.description.trim()).not.toBe('')
        // The `nera new` picker shows the npm description, so both say the same.
        expect(pkg.description).toBe(pkg.nera.starter.description)
    })

    it('is found by the starter search', () => {
        expect(pkg.keywords).toEqual(['nera', 'nera-starter', 'static-site-generator', 'starter', 'business'])
    })

    it('depends on the eight shared plugins and the theme of each declared variant, with caret ranges', () => {
        expect(Object.keys(pkg.dependencies).sort()).toEqual([...SHARED_DEPENDENCIES, ...VARIANT_THEMES].sort())
        for (const range of Object.values(pkg.dependencies)) expect(range).toMatch(/^\^\d+\.\d+\.\d+$/)
        expect(pkg.peerDependencies).toBeUndefined()
        expect(pkg.optionalDependencies).toBeUndefined()
    })

    it('uses theme-business 3 and plugins that satisfy its peer ranges', () => {
        // A caret range stays in the major of its floor.
        const satisfies = (range, floor) => {
            const version = range.slice(1)
            return version.split('.')[0] === floor.split('.')[0] && satisfiesFloor(version, floor)
        }
        expect(satisfies(pkg.dependencies['@nera-static/theme-business'], '3.0.0')).toBe(true)
        const theme = JSON.parse(fs.readFileSync(
            path.join(ROOT, 'node_modules', '@nera-static', 'theme-business', 'package.json'), 'utf-8'))
        const peers = Object.entries(theme.peerDependencies)
        expect(peers.length).toBeGreaterThan(0)
        for (const [name, range] of peers) {
            expect(range, name).toMatch(/^\^\d+\.\d+\.\d+$/)
            expect(satisfies(pkg.dependencies[name], range.slice(1)), name).toBe(true)
        }
        // plugin-contact-form 2.0.0 ships its script to /_nera/contact-form.js.
        expect(satisfies(pkg.dependencies['@nera-static/plugin-contact-form'], '2.0.0')).toBe(true)
    })

    it('has no lifecycle scripts besides prepare', () => {
        const lifecycle = [
            'preinstall', 'install', 'postinstall', 'prepublish',
            'preprepare', 'postprepare', 'prepublishOnly', 'prepack', 'postpack',
            'publish', 'postpublish',
        ]
        expect(Object.keys(pkg.scripts).filter((s) => lifecycle.includes(s))).toEqual([])
        expect(Object.keys(pkg.scripts).sort()).toEqual(['lint', 'prepare', 'test', 'test:watch'])
        expect(pkg.scripts.prepare).toBe('husky')
    })

    it('ships the starter folders plus the changelog', () => {
        // What `nera new --starter` copies (nera-cli/src/starter.js) is pages,
        // config, theme, assets, plugins and .neraignore; this starter uses the
        // first three, shared at the root and per variant in variants/<id>/.
        expect([...pkg.files].sort()).toEqual(['CHANGELOG.md', 'config', 'pages', 'theme', 'variants'])
        for (const dir of ['config', 'pages', 'theme', 'variants']) {
            expect(fs.existsSync(path.join(ROOT, dir)), dir).toBe(true)
        }
    })

    it('ends the README with First steps, the section nera new prints', () => {
        const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf-8')
        expect(readme.match(/^## .+$/gm).at(-1)).toBe('## First steps')
    })

    it('declares the toolchain floor and the npm package form', () => {
        expect(pkg.engines.node).toBe('>=22.12.0')
        expect(pkg.repository.url).toMatch(/^git\+https:\/\/github\.com\/seebaermichi\/nera-starter-business\.git$/)
        // 1.33.0 is the first CLI that lays a variant over the shared files.
        expect(pkg.devDependencies['@nera-static/nera']).toMatch(/^\^1\.(3[3-9]|[4-9]\d)\./)
    })
})

describe('variants (ROADMAP-ai.md V-D1, V-D2)', () => {
    const { variants } = pkg.nera.starter

    it('takes Plain without a choice', () => {
        expect(pkg.nera.starter.default).toBe(DEFAULT_VARIANT)
        expect(variants.find((variant) => variant.id === DEFAULT_VARIANT)).toEqual({
            id: 'plain',
            label: 'Plain',
            description: 'Shops and studios',
            dependencies: ['@nera-static/theme-business'],
        })
    })

    it('declares exactly the folders under variants/, each with a label and its theme alone', () => {
        // A folder without config/ holds only the photographs of a look still
        // to be declared (plan Step 2); Step 5 restores the strict equality.
        const folders = fs.readdirSync(path.join(ROOT, 'variants'))
            .filter((id) => fs.existsSync(path.join(ROOT, 'variants', id, 'config'))).sort()
        expect(variants.map((variant) => variant.id).sort()).toEqual(folders)
        for (const variant of variants) {
            expect(variant.id).toMatch(/^[a-z0-9][a-z0-9-]*$/)
            expect(variant.label.trim(), variant.id).not.toBe('')
            expect(variant.description.trim(), variant.id).not.toBe('')
            expect(variant.dependencies, variant.id).toHaveLength(1)
            expect(THEMES, variant.id).toContain(variant.dependencies[0])
        }
    })

    it('holds only starter folders in a variant, and each its own config/app.yaml with its theme', () => {
        for (const { id } of variants) {
            const dir = path.join(ROOT, 'variants', id)
            expect(fs.readdirSync(dir).filter((entry) => !['config', 'pages', 'theme', 'assets'].includes(entry)), id)
                .toEqual([])
            // nera new reads the variant's theme: line to leave out the
            // scaffold-default views (nera-cli starterSetsTheme).
            expect(fs.readFileSync(path.join(dir, 'config', 'app.yaml'), 'utf-8'), id).toMatch(/^theme: [a-z-]+$/m)
        }
    })

    it('keeps nothing variant-specific at the root', () => {
        // The sample content, the business's facts and its entity are a variant's.
        for (const file of ['config/app.yaml', 'config/navigation.yaml', 'config/contact-form.yaml',
            'config/structured-data.yaml', 'pages/index.md', 'theme/assets/images']) {
            expect(fs.existsSync(path.join(ROOT, file)), file).toBe(false)
        }
        expect(fs.readdirSync(path.join(ROOT, 'pages')).sort()).toEqual(['imprint.md', 'privacy.md'])
    })
})

// The seams the starter fills: §S3.2 and §S19.3 of ROADMAP-themes.md plus the shared ones.
const SEAMS = ['hero-media', 'card-media', 'contact-form', 'nav-main', 'footer-extra', 'head-extra', 'stack-group']

describe('theme folder', () => {
    it('ships none of the scaffold-default views, which would shadow the theme', () => {
        for (const file of ['theme/views/layouts/layout.pug', 'theme/views/pages/default.pug']) {
            expect(fs.existsSync(path.join(ROOT, file)), file).toBe(false)
        }
    })

    it('fills the seams', () => {
        for (const seam of SEAMS) {
            expect(fs.existsSync(path.join(ROOT, 'theme/views/partials', `${seam}.pug`)), seam).toBe(true)
        }
    })

    it('ships every plugin\'s published views unedited, as the installed version publishes them', () => {
        const vendor = path.join(ROOT, 'theme', 'views', 'vendor')
        const plugins = fs.readdirSync(vendor).sort()
        // Every plugin dependency that publishes views.
        expect(plugins).toEqual(Object.keys(pkg.dependencies)
            .filter((name) => name.startsWith('@nera-static/plugin-'))
            .map((name) => name.replace('@nera-static/', ''))
            .filter((name) => fs.existsSync(path.join(ROOT, 'node_modules', '@nera-static', name, 'views'))))
        for (const plugin of plugins) {
            const views = path.join(ROOT, 'node_modules', '@nera-static', plugin, 'views')
            expect(listFiles(path.join(vendor, plugin)), plugin).toEqual(listFiles(views))
            for (const file of listFiles(views)) {
                expect(fs.readFileSync(path.join(vendor, plugin, file), 'utf-8'), `${plugin}/${file}`)
                    .toBe(fs.readFileSync(path.join(views, file), 'utf-8'))
            }
        }
    })

    it('ships no copy of the contact form\'s script, which every build writes to /_nera/', () => {
        for (const dir of ['theme', 'variants']) {
            expect(listFiles(path.join(ROOT, dir)).filter((file) => file.endsWith('.js')), dir).toEqual([])
        }
        expect(fs.readFileSync(path.join(ROOT, 'theme/views/vendor/plugin-contact-form/contact-form.pug'), 'utf-8'))
            .toContain("script(src='/_nera/contact-form.js')")
        // Nor does any starter file point at the old copy.
        for (const dir of ['config', 'pages', 'theme', 'variants']) {
            for (const file of listFiles(path.join(ROOT, dir), ['.md', '.pug', '.yaml'])) {
                expect(fs.readFileSync(path.join(ROOT, dir, file), 'utf-8'), `${dir}/${file}`)
                    .not.toMatch(/(?<!_nera)\/js\/contact-form\.js/)
            }
        }
    })
})

// The days of app.business.hours in the plugin's opening_hours notation.
const OPENING_DAYS = { 'Mon–Fri': 'Mo-Fr', Sat: 'Sa' }

/** Parses `config/<name>.yaml` as the default variant's site gets it. */
const readConfig = (name) => loadYaml(source(path.join('config', `${name}.yaml`)))

/** The literal keys of every `t('…')` call in the .pug files under `dir`. */
function literalKeys(dir) {
    return listFiles(dir)
        .filter((f) => f.endsWith('.pug'))
        .flatMap((f) => [...fs.readFileSync(path.join(dir, f), 'utf-8').matchAll(/\bt\('([^']+)'\)/g)])
        .map((match) => match[1])
}

/** The texts of config/contact-form.yaml, every one a t() key in the plugin's template. */
function contactFormKeys(config) {
    const keys = [
        'subject', 'submit_label', 'error_required', 'error_email',
        'checkbox_checked_label', 'checkbox_unchecked_label', 'intro_text', 'consent_text',
    ].map((key) => config[key])
    for (const field of config.fields) {
        keys.push(field.label, ...(field.options || []).map((option) => option.label))
        if (field.placeholder) keys.push(field.placeholder)
    }
    return keys
}

describe('site config of the default variant', () => {
    const appYaml = fs.readFileSync(source('config/app.yaml'), 'utf-8')
    const app = parseYaml(appYaml)

    it('keeps the lines `nera new --name/--lang` edit, the theme and a translations entry', () => {
        // setAppValue and addLangTranslations in nera-cli/src/scaffold.js are line-based.
        expect(appYaml).toMatch(/^name: \S.*$/m)
        expect(appYaml).toMatch(/^lang: en$/m)
        expect(appYaml).toMatch(/^theme: business$/m)
        expect(appYaml).toMatch(/^translations:\n {4}en:$/m)
    })

    it('fills app.business without an email, with readable opening hours', () => {
        expect(app.business.email).toBeUndefined()
        for (const key of ['street', 'postal_code', 'city', 'country', 'phone']) {
            expect(typeof app.business[key], key).toBe('string')
        }
        // The theme shows a row only when it is closed or has both times.
        for (const row of app.business.hours) {
            expect(row.closed === true || (/^\d\d:\d\d$/.test(row.opens) && /^\d\d:\d\d$/.test(row.closes)), row.days)
                .toBe(true)
        }
    })

    it('translates every theme, plugin, footer-link and opening-hours key', () => {
        const keys = new Set([
            'language_name',
            ...literalKeys(path.join(ROOT, 'node_modules/@nera-static/theme-business/views')),
            ...literalKeys(path.join(ROOT, 'theme/views')),
            ...readConfig('theme').footer_links.map((link) => link.label),
            ...app.business.hours.map((row) => row.days),
            app.business.hours_note,
            ...contactFormKeys(readConfig('contact-form')),
        ])
        const missing = [...keys].filter((key) => typeof app.translations.en[key] !== 'string')
        expect(missing).toEqual([])
    })

    it('links the imprint and the privacy page from the footer and the consent text', () => {
        expect(readConfig('theme').footer_links).toEqual([
            { label: 'Imprint', href: '/imprint.html' },
            { label: 'Privacy', href: '/privacy.html' },
        ])
        expect(app.translations.en.contact_consent).toContain('href="/privacy.html"')
    })

    it('asks only for name, email, message and the privacy checkbox (plan D5)', () => {
        const form = readConfig('contact-form')
        expect(form.recipient).toBe('hello@example.com')
        expect(form.fields.map((field) => [field.name, field.type])).toEqual([
            ['name', 'text'], ['email', 'email'], ['message', 'textarea'], ['privacy', 'checkbox'],
        ])
        expect(form.fields.every((field) => field.required)).toBe(true)
    })

    it('configures images, navigation and social links as the theme expects', () => {
        // Widths up to the photographs' 2400 px long edge (plan D7).
        expect(readConfig('images')).toEqual({
            eager_first: false, widths: [480, 800, 1600, 2400], og: false, frontmatter_keys: ['image'],
        })
        const navigation = readConfig('navigation')
        expect(Object.keys(navigation)).toEqual(['elements'])
        expect(navigation.elements.map((element) => element.href)).toEqual([
            '/index.html', '/about.html', '/services.html', '/opening-hours.html', '/contact.html',
        ])
        const social = readConfig('social-media-links')
        expect(social.open_in_new_tab).toBe(false)
        expect(social.social_media_links).toHaveLength(1)
    })

    it('runs plugin-structured-data last, in the shape core reads', () => {
        expect(readConfig('plugin-order')).toEqual({ 'plugin-order': [{ end: ['plugin-structured-data'] }] })
    })

    it('describes the business as a LocalBusiness that mirrors app.business (plan D2, D3)', () => {
        const { entity, ...rest } = readConfig('structured-data')
        expect(rest).toEqual({})
        expect(entity).toEqual({
            type: 'LocalBusiness',
            image: '/images/hero.jpg',
            telephone: app.business.phone,
            address: {
                streetAddress: app.business.street,
                postalCode: app.business.postal_code,
                addressLocality: app.business.city,
                addressCountry: app.business.country,
            },
            opening_hours: app.business.hours
                .filter((row) => !row.closed)
                .map((row) => `${OPENING_DAYS[row.days]} ${row.opens}-${row.closes}`),
            properties: { priceRange: '€€' },
        })
        expect(fs.existsSync(source(path.join('theme/assets', entity.image)))).toBe(true)
    })

    it('leaves the entity\'s name to `name` in config/app.yaml, which `nera new --name` sets', () => {
        const { entity } = readConfig('structured-data')
        expect(entity).not.toHaveProperty('name')
    })
})
