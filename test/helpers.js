// What the tests of every look share: where the starter's files sit, the
// translation keys a look's config/app.yaml must cover, the check that Nera
// ignores config/cms.yaml, and the suite every look besides Plain runs
// (variantSuite).
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
    elementByClass, expectCleanBuild, jsonLd, listFiles, loadYaml, nera, parseYaml, readPublic, scaffoldStarter,
    STRICT_VALIDATE, tempDir,
} from '@nera-static/test-utils'
import { escapeHtml } from '@nera-static/plugin-utils/html'

export const ROOT = path.resolve(import.meta.dirname, '..')

// What `nera new --starter` copies into a site (nera-cli/src/starter.js).
export const STARTER_ENTRIES = ['pages', 'config', 'theme', 'assets', 'plugins', '.neraignore']

// The editing schema for Nera Pro, one per look.
export const CMS_FILE = 'config/cms.yaml'

/**
 * The starter's files under `entry` (a folder or a single file) as a site of
 * variant `id` gets them: { relative path → source path }, the variant's
 * own laid over the shared ones at the root (ROADMAP-ai.md V-D1).
 *
 * @param {string} id the variant
 * @param {string} entry one of STARTER_ENTRIES
 * @returns {Record<string, string>}
 */
export function starterFiles(id, entry) {
    const files = {}
    for (const dir of [ROOT, path.join(ROOT, 'variants', id)]) {
        const source = path.join(dir, entry)
        if (!fs.existsSync(source)) continue
        if (!fs.statSync(source).isDirectory()) {
            files[entry] = source
            continue
        }
        for (const file of listFiles(source)) files[path.join(entry, file)] = path.join(source, file)
    }
    return files
}

/**
 * The literal keys of every `t('…')` call in the .pug files under `dir`.
 *
 * @param {string} dir
 * @returns {string[]}
 */
export function literalKeys(dir) {
    return listFiles(dir, ['.pug'])
        .flatMap((f) => [...fs.readFileSync(path.join(dir, f), 'utf-8').matchAll(/\bt\('([^']+)'\)/g)])
        .map((match) => match[1])
}

/**
 * The texts of a parsed config/contact-form.yaml, every one a t() key in the
 * plugin's template.
 *
 * @param {object} config
 * @returns {string[]}
 */
export function contactFormKeys(config) {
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

/**
 * The README's `## First steps` section, from its heading to the end: what
 * `nera new` prints for every look, since no variant has a README of its own.
 *
 * @returns {string}
 */
export function firstSteps() {
    const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf-8')
    return readme.slice(readme.indexOf('\n## First steps\n') + 1).trim()
}

/**
 * The `de:` entry the README gives for the look labelled `label`: the YAML
 * block under its `### <label>` heading in "German texts for `--lang de`".
 *
 * @param {string} label the look's label, e.g. 'Werkbank'
 * @returns {string}
 */
export function germanTexts(label) {
    const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf-8')
    const section = readme.split(/^## German texts for `--lang de`$/m)[1].split(/^## /m)[0]
    const block = section.split(/^### /m).find((part) => part.startsWith(`${label}\n`))
    if (!block) throw new Error(`README: no German texts under "### ${label}"`)
    return block.match(/```yaml\n( {4}de:\n[\s\S]*?)```/)[1]
}

/**
 * Replace the copied `de:` entry of the site's config/app.yaml with the
 * README's for the look, keeping `en:`, as the README says.
 *
 * @param {string} site
 * @param {string} label
 */
export function useGermanTexts(site, label) {
    const file = path.join(site, 'config', 'app.yaml')
    const app = fs.readFileSync(file, 'utf-8')
    fs.writeFileSync(file, `${app.split(/^ {4}de:$/m)[0]}${germanTexts(label)}`)
}

/**
 * Build the site and hash what it publishes.
 *
 * @param {string} site
 * @returns {Promise<Record<string, string>>} every file of public/ → its SHA-256
 */
async function buildHashes(site) {
    const { code, stdout, stderr } = await nera(site, ['build'], { root: ROOT })
    expect(code, `${stdout}\n${stderr}`).toBe(0)
    const pub = path.join(site, 'public')
    return Object.fromEntries(listFiles(pub).sort().map((file) => [
        file, createHash('sha256').update(fs.readFileSync(path.join(pub, file))).digest('hex'),
    ]))
}

/**
 * Assert that Nera ignores the site's config/cms.yaml: `nera build` writes the
 * same files with the same contents with and without it. The file is back
 * afterwards, also when the check fails.
 *
 * @param {string} site
 */
export async function expectSameBuildWithoutCms(site) {
    const file = path.join(site, CMS_FILE)
    const cms = fs.readFileSync(file)
    const withCms = await buildHashes(site)
    expect(Object.keys(withCms)).toContain('index.html')
    fs.rmSync(file)
    try {
        const withoutCms = await buildHashes(site)
        // The second build really ran without the file.
        expect(fs.existsSync(file)).toBe(false)
        expect(withoutCms).toEqual(withCms)
    } finally {
        fs.writeFileSync(file, cms)
    }
}

// The origin, the theme range and the number of photographs every look's
// site has.
const ORIGIN = 'https://example.com'
const THEME_RANGE = '^1.0.1'
const PHOTOS = 6

// Each site encodes the photographs on its first build (plugin-images' cache
// is per site), which takes longer than the preset's 60 s when the other test
// files run beside it.
export const BUILD_TIMEOUT = 240000

/**
 * A look built from its theme's fixture (ROADMAP-themes.md §S21), as its test
 * file describes it to variantSuite.
 *
 * @typedef {object} Look
 * @property {string} id the variant, also the theme's name
 * @property {string} label
 * @property {string} description the variant's description in package.json
 * @property {string} audience whom the description names, for a test title ('trades')
 * @property {string} newName the `--name` of the German site, with an `&`
 * @property {RegExp} ownName the fixture's business name, which no page may carry
 * @property {string[]} pages the rendered pages, the shared legal ones included
 * @property {string[]} merged the sources merged into other pages (one-page sections, stacks)
 * @property {string} onePageDir the pages/ folder of the one-page sources, exempt from layout-missing
 * @property {Record<string, string>} openingDays app.business.hours' days in plugin-structured-data's notation
 * @property {Record<string, string[]>} schemaDays the same days in schema.org's
 * @property {{ asks: string, fields: string[][] }} form what the form asks, and its fields' [name, type]
 * @property {{ type: string, image: string }} entity the structured-data entity
 * @property {{ header: boolean, link: string }} phone whether the header shows the phone link, and the link
 * @property {{ heroAlt: string, facts: string[], section: RegExp, cards: number, stacks: string[] }} home
 * @property {{ renders: string, labels: string[] }} contact what the contact form renders, and labels it shows
 * @property {{ days: string, note: string, labels: string[], english: RegExp }} german
 *     the German site's first opening-hours days and note, its contact labels, and the English left out
 */

/**
 * The tests every look besides Plain shares: its declaration, sample pages
 * and config, and the three sites `nera new --variant <id>` scaffolds for it
 * (default, strict, `--name … --lang de`; plan D5). The look's own checks go
 * in its test file and read the sites from the returned object, filled before
 * the first test.
 *
 * @param {Look} look
 * @returns {{ site?: string, siteStrict?: string, siteDe?: string }}
 */
export function variantSuite(look) {
    const { id, label } = look
    const variant = path.join(ROOT, 'variants', id)
    const theme = `@nera-static/theme-${id}`
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf-8'))
    const read = (dir, file) => fs.readFileSync(path.join(dir, file), 'utf-8')
    const text = (file) => fs.readFileSync(file, 'utf-8')
    const sources = starterFiles(id, 'pages')
    const app = loadYaml(path.join(variant, 'config', 'app.yaml'))
    const variantConfig = (name) => loadYaml(path.join(variant, 'config', `${name}.yaml`))

    const sites = {}
    const siteArgs = {
        site: [],
        siteStrict: [],
        siteDe: ['--name', look.newName, '--lang', 'de'],
    }

    beforeAll(async () => {
        for (const [name, args] of Object.entries(siteArgs)) {
            sites[name] = await scaffoldStarter(ROOT, name, ['--variant', id, ...args])
        }
    }, 120000)

    afterAll(() => {
        for (const site of Object.values(sites)) fs.rmSync(path.dirname(site), { recursive: true, force: true })
    })

    describe(`the ${label} variant in package.json`, () => {
        const title = `is declared with its label, the ${look.audience} it is for and its theme alone`
            + ' (ROADMAP-ai.md V-D2)'
        it(title, () => {
            expect(pkg.nera.starter.variants.find((entry) => entry.id === id)).toEqual({
                id,
                label,
                description: look.description,
                dependencies: [theme],
            })
            expect(pkg.dependencies[theme]).toBe(THEME_RANGE)
        })
    })

    describe(`the ${label} sample pages`, () => {
        it('are the fixture\'s English pages plus the shared legal ones, without lang or slug (plan D3)', () => {
            expect(Object.keys(sources).map((file) => path.relative('pages', file)).sort())
                .toEqual([...look.pages.map((page) => page.replace(/\.html$/, '.md')), ...look.merged].sort())
            for (const [file, source] of Object.entries(sources)) {
                expect(text(source).split(/^---$/m)[1], file).not.toMatch(/^(?:lang|slug):/m)
            }
        })

        it('give every rendered page a layout, the merged sources none', () => {
            for (const [file, source] of Object.entries(sources)) {
                const front = text(source).split(/^---$/m)[1]
                if (look.merged.includes(path.relative('pages', file))) expect(front, file).not.toMatch(/^layout:/m)
                else expect(front, file).toMatch(/^layout: pages\/\w+\.pug$/m)
            }
        })

        it('never name the business, so `nera new --name` renames the whole site', () => {
            for (const [file, source] of Object.entries(sources)) {
                expect(text(source), file).not.toMatch(look.ownName)
            }
        })

        it('start their bodies at ## and give every picture an alt text', () => {
            for (const [file, source] of Object.entries(sources)) {
                const [, front, ...body] = text(source).split(/^---$/m)
                expect(body.join('---'), file).not.toMatch(/^# /m)
                expect(body.join('---'), file).not.toMatch(/!\[\]\(/)
                if (/^image:/m.test(front)) expect(front, file).toMatch(/^image_alt: \S/m)
            }
        })
    })

    describe(`the ${label} config`, () => {
        it('keeps the lines `nera new --name/--lang` edit, its theme and a translations entry', () => {
            const appYaml = read(variant, 'config/app.yaml')
            expect(appYaml).toMatch(/^name: \S.*$/m)
            expect(appYaml).toMatch(/^lang: en$/m)
            expect(appYaml.split('\n')).toContain(`theme: ${id}`)
            expect(appYaml).toMatch(/^translations:\n {4}en:$/m)
            expect(app.business.email).toBeUndefined()
            expect(typeof app.business.phone).toBe('string')
        })

        it('translates every theme, plugin, footer-link and opening-hours key', () => {
            const keys = new Set([
                'language_name',
                ...literalKeys(path.join(ROOT, 'node_modules', theme, 'views')),
                ...literalKeys(path.join(ROOT, 'theme/views')),
                ...loadYaml(path.join(ROOT, 'config/theme.yaml')).footer_links.map((link) => link.label),
                ...app.business.hours.map((row) => row.days),
                app.business.hours_note,
                ...contactFormKeys(variantConfig('contact-form')),
            ])
            expect([...keys].filter((key) => typeof app.translations.en[key] !== 'string')).toEqual([])
            expect(app.translations.en.contact_consent).toContain('href="/privacy.html"')
        })

        it(`asks ${look.form.asks}, with a placeholder recipient`, () => {
            const form = variantConfig('contact-form')
            expect(form.recipient).toBe('hello@example.com')
            expect(form.fields.map((field) => [field.name, field.type])).toEqual(look.form.fields)
        })

        it(`describes the business as a ${look.entity.type} that mirrors app.business`, () => {
            const { entity, ...rest } = variantConfig('structured-data')
            expect(rest).toEqual({})
            expect(entity).toEqual({
                ...look.entity,
                telephone: app.business.phone,
                address: {
                    streetAddress: app.business.street,
                    postalCode: app.business.postal_code,
                    addressLocality: app.business.city,
                    addressCountry: app.business.country,
                },
                opening_hours: app.business.hours
                    .filter((row) => !row.closed)
                    .map((row) => `${look.openingDays[row.days]} ${row.opens}-${row.closes}`),
            })
            expect(fs.existsSync(path.join(variant, 'theme/assets', entity.image))).toBe(true)
        })

        it('exempts only the one-page source from layout-missing', () => {
            expect(variantConfig('validate')).toEqual({ ignore: { 'layout-missing': [`pages/${look.onePageDir}`] } })
        })
    })

    describe(`nera new --starter <this repo> --variant ${id}`, () => {
        it('scaffolds a site that builds, checks and validates clean', async () => {
            await expectCleanBuild(sites.site)
        }, BUILD_TIMEOUT)

        it('stays clean with every output rule at error', async () => {
            const { siteStrict } = sites
            const { ignore } = parseYaml(read(siteStrict, 'config/validate.yaml'))
            // The strict rules, keeping the look's own exemption.
            fs.writeFileSync(path.join(siteStrict, 'config', 'validate.yaml'),
                `${STRICT_VALIDATE}ignore:\n    layout-missing:\n${ignore['layout-missing'].map((dir) => `        - ${dir}\n`).join('')}`)
            await expectCleanBuild(siteStrict)
        }, BUILD_TIMEOUT)

        it(`copies the shared and the ${label} files into the site, byte for byte`, () => {
            const files = Object.assign({}, ...STARTER_ENTRIES.map((entry) => starterFiles(id, entry)))
            for (const [file, source] of Object.entries(files)) {
                expect(fs.readFileSync(path.join(sites.site, file)).equals(fs.readFileSync(source)), file).toBe(true)
            }
            // None of Plain's own files.
            expect(fs.existsSync(path.join(sites.site, 'theme/assets/images/hero.jpg'))).toBe(false)
        })

        it('builds the same public/ with and without config/cms.yaml, which only Nera Pro reads', async () => {
            await expectSameBuildWithoutCms(sites.site)
        }, BUILD_TIMEOUT)

        it('keeps the photo credits in the site but out of public/', () => {
            expect(fs.existsSync(path.join(sites.site, 'theme/assets/images/CREDITS.md'))).toBe(true)
            expect(read(sites.site, '.neraignore').split('\n')).toContain('images/CREDITS.md')
            const images = listFiles(path.join(sites.site, 'public', 'images'))
            expect(images).toHaveLength(PHOTOS)
            expect(images).not.toContain('CREDITS.md')
        })

        it(`depends on the shared plugins and theme-${id} alone`, () => {
            const sitePkg = JSON.parse(read(sites.site, 'package.json'))
            const others = pkg.nera.starter.variants.filter((entry) => entry.id !== id)
                .flatMap((entry) => entry.dependencies)
            expect(sitePkg.dependencies).toEqual({
                '@nera-static/nera': sitePkg.dependencies['@nera-static/nera'],
                ...Object.fromEntries(Object.entries(pkg.dependencies).filter(([name]) => !others.includes(name))),
            })
            expect(sitePkg.dependencies).toHaveProperty(theme)
            expect(sitePkg.dependencies).not.toHaveProperty('@nera-static/theme-business')
        })

        it('renders every page and lists the public ones in the sitemap', () => {
            const sitemap = readPublic(sites.site, 'sitemap.xml')
            for (const page of look.pages) {
                expect(fs.existsSync(path.join(sites.site, 'public', page)), page).toBe(true)
                const loc = `<loc>${ORIGIN}/${page}</loc>`
                if (['imprint.html', 'privacy.html'].includes(page)) expect(sitemap, page).not.toContain(loc)
                else expect(sitemap, page).toContain(loc)
            }
            // The merged sources are no pages of their own.
            expect(fs.existsSync(path.join(sites.site, 'public', look.onePageDir))).toBe(false)
            expect(fs.existsSync(path.join(sites.site, 'public', 'stacks'))).toBe(false)
        })

        if (look.phone.header) {
            it('shows the phone link in the header of every page', () => {
                for (const page of look.pages) expect(readPublic(sites.site, page), page).toContain(look.phone.link)
            })
        } else {
            it('shows no phone link in the header, the phone in the footer address', () => {
                for (const page of look.pages) {
                    const html = readPublic(sites.site, page)
                    expect(html, page).not.toContain('site-header__phone')
                    expect(html, page).toContain(look.phone.link)
                }
            })
        }

        it('fills the home page: hero picture, facts, the one-page section, cards and the stack group', () => {
            const { home: expected } = look
            const home = readPublic(sites.site, 'index.html')
            expect(home).toMatch(/<div class="hero__media">\s*<picture>/)
            expect(home).toContain(`alt="${expected.heroAlt}"`)

            const facts = [...elementByClass(home, 'dl', 'facts')
                .matchAll(/<dt class="facts__label">([^<]*)<\/dt>\s*<dd class="facts__value">([^<]*)<\/dd>/g)]
                .map(([, factLabel, value]) => `${factLabel}: ${value}`)
            expect(facts).toEqual(expected.facts)

            // plugin-one-page merges the section into the page body, with its anchor.
            expect(home).toMatch(expected.section)

            expect(home.match(/<li class="card">/g)).toHaveLength(expected.cards)
            // The stack group follows the cards, its stacks in stack_order.
            expect(home).toMatch(/<\/ul>\s*<div class="stack-group">/)
            const group = elementByClass(home, 'div', 'stack-group')
            expect(group.match(/<article class="stack-group__item">/g)).toHaveLength(expected.stacks.length)
            expect([...group.matchAll(/<p class="stack-group__title">([^<]*)<\/p>/g)].map(([, title]) => title))
                .toEqual(expected.stacks)
        })

        it(`renders ${look.contact.renders} of the contact form`, () => {
            const contact = readPublic(sites.site, 'contact.html')
            for (const field of look.contact.labels) expect(contact, field).toContain(field)
            expect(contact).not.toContain('hello@example.com')
        })

        it(`describes the business as a ${look.entity.type} in every page's head`, () => {
            const { name, business } = app
            for (const page of look.pages) {
                const blocks = jsonLd(readPublic(sites.site, page))
                expect(blocks, page).toHaveLength(1)
                const [entity] = blocks[0]['@graph']
                expect(entity, page).toEqual({
                    '@id': `${ORIGIN}/#entity`,
                    '@type': look.entity.type,
                    name,
                    url: `${ORIGIN}/`,
                    image: `${ORIGIN}${look.entity.image}`,
                    telephone: business.phone,
                    address: {
                        '@type': 'PostalAddress',
                        streetAddress: business.street,
                        postalCode: business.postal_code,
                        addressLocality: business.city,
                        addressCountry: business.country,
                    },
                    openingHoursSpecification: business.hours.filter((row) => !row.closed).map((row) => ({
                        '@type': 'OpeningHoursSpecification',
                        dayOfWeek: look.schemaDays[row.days].map((day) => `https://schema.org/${day}`),
                        opens: `${row.opens}:00`,
                        closes: `${row.closes}:00`,
                    })),
                })
                expect(fs.existsSync(path.join(sites.site, 'public', new URL(entity.image).pathname)), page).toBe(true)
            }
        })
    })

    describe(`the First steps nera new prints for ${label}`, () => {
        it('are the README\'s shared section, and every file they name is in the site', async () => {
            const { code, stdout } = await nera(
                tempDir(), ['new', 'printed', '--starter', ROOT, '--variant', id, '--yes', '--no-install'], { root: ROOT })
            expect(code).toBe(0)
            const steps = firstSteps()
            expect(stdout).toContain(steps)
            const files = [...steps.matchAll(/`((?:config|pages|theme)\/[^`\s]+)`/g)].map(([, file]) => file)
            expect(files.length).toBeGreaterThan(5)
            for (const file of files) expect(fs.existsSync(path.join(sites.site, file)), file).toBe(true)
        })
    })

    describe(`nera new --starter <this repo> --variant ${id} --name "${look.newName}" --lang de`, () => {
        it('sets name and lang, keeps the theme and copies the English texts into a de entry', () => {
            const appYaml = read(sites.siteDe, 'config/app.yaml')
            expect(appYaml.split('\n')).toContain(`name: "${look.newName}"`)
            expect(appYaml).toMatch(/^lang: de$/m)
            expect(appYaml.split('\n')).toContain(`theme: ${id}`)
            expect(parseYaml(appYaml).translations.de).toEqual(parseYaml(appYaml).translations.en)
        })

        it('still builds, checks and validates clean, under the new name', async () => {
            await expectCleanBuild(sites.siteDe)
            const html = readPublic(sites.siteDe, 'index.html')
            expect(html).toContain('<html lang="de">')
            expect(html).toContain(`${escapeHtml(look.newName)}</title>`)
            expect(html).not.toContain('lang-switch')
            const [entity, website] = jsonLd(html)[0]['@graph']
            expect(entity.name).toBe(look.newName)
            expect(website.name).toBe(look.newName)
            expect(website.inLanguage).toBe('de')
        }, BUILD_TIMEOUT)

        const title = `renders German with the README's German texts for ${label} alone, which cover every English key`
        it(title, async () => {
            useGermanTexts(sites.siteDe, label)
            const { translations } = parseYaml(read(sites.siteDe, 'config/app.yaml'))
            expect(Object.keys(translations.de)).toEqual(Object.keys(translations.en))

            await expectCleanBuild(sites.siteDe)
            const home = readPublic(sites.siteDe, 'index.html')
            expect(home).toContain('Zum Inhalt springen')
            expect(home).toContain('aria-label="Hauptnavigation"')
            expect(home).toContain(`<dt class="opening-hours__days">${look.german.days}</dt>`)
            expect(home).toContain(`<p class="opening-hours__note">${look.german.note}</p>`)
            expect(home).toContain('>Impressum</a>')

            const contact = readPublic(sites.siteDe, 'contact.html')
            for (const field of look.german.labels) expect(contact, field).toContain(field)
            expect(contact).toContain('<a href="/privacy.html">Datenschutzerklärung</a>')
            expect(contact).not.toMatch(look.german.english)
        }, BUILD_TIMEOUT)
    })

    return sites
}
