// The look Tresen (variants/tresen/, theme-tresen): the café of the theme's
// fixture, scaffolded with `nera new --variant tresen` (plan D5).
import fs from 'node:fs'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
    elementByClass, expectCleanBuild, jsonLd, listFiles, loadYaml, nera, parseYaml, readPublic, scaffoldStarter,
    STRICT_VALIDATE, tempDir,
} from '@nera-static/test-utils'
import {
    contactFormKeys, firstSteps, literalKeys, ROOT, STARTER_ENTRIES, starterFiles, useGermanTexts,
} from './helpers.js'

const ID = 'tresen'
const VARIANT = path.join(ROOT, 'variants', ID)
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf-8'))

// A name other than the look's own "Café Lotte", with an `&` that YAML and
// HTML must escape.
const NEW_NAME = 'Becker Kaffee & Co'

// The rendered pages: the fixture's English pages plus the shared legal ones.
const PAGES = [
    'index.html', 'room.html', 'opening-hours.html', 'contact.html',
    'menu/index.html', 'menu/breakfast.html', 'menu/lunch.html', 'menu/cakes.html',
    'imprint.html', 'privacy.html',
]
// Sources merged into other pages rather than rendered: plugin-one-page's
// section and plugin-stacks' stacks.
const MERGED = ['home/week.md', 'stacks/b1.md', 'stacks/b2.md', 'stacks/b3.md']

// The days of app.business.hours in plugin-structured-data's notation, and
// in schema.org's.
const OPENING_DAYS = { 'Tue–Fri': 'Tu-Fr', 'Sat–Sun': 'Sa-Su' }
const SCHEMA_DAYS = {
    'Tue–Fri': ['Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    'Sat–Sun': ['Saturday', 'Sunday'],
}

const ORIGIN = 'https://example.com'

const read = (dir, file) => fs.readFileSync(path.join(dir, file), 'utf-8')
const text = (file) => fs.readFileSync(file, 'utf-8')
const sources = starterFiles(ID, 'pages')
const app = loadYaml(path.join(VARIANT, 'config', 'app.yaml'))
const variantConfig = (name) => loadYaml(path.join(VARIANT, 'config', `${name}.yaml`))

/**
 * The rows of every Markdown table in a page: each row its cells' texts.
 *
 * @param {string} html
 * @returns {{ head: string[], body: string[][] }[]}
 */
const tables = (html) => [...html.matchAll(/<table>([\s\S]*?)<\/table>/g)].map(([, table]) => {
    const cells = (row) => [...row.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map(([, cell]) => cell.trim())
    const rows = (part) => [...(table.match(new RegExp(`<${part}>([\\s\\S]*?)</${part}>`)) || ['', ''])[1]
        .matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map(([, row]) => cells(row))
    return { head: rows('thead')[0], body: rows('tbody') }
})

// Scaffolded once for the file: the look as it is, with every output rule
// at error, and renamed into German.
const SITES = {
    site: [],
    siteStrict: [],
    siteDe: ['--name', NEW_NAME, '--lang', 'de'],
}
const sites = {}

// Each site encodes the six photographs on its first build (plugin-images'
// cache is per site), which takes longer than the preset's 60 s when the
// other test files run beside it.
const BUILD_TIMEOUT = 240000

beforeAll(async () => {
    for (const [name, args] of Object.entries(SITES)) {
        sites[name] = await scaffoldStarter(ROOT, name, ['--variant', ID, ...args])
    }
}, 120000)

afterAll(() => {
    for (const site of Object.values(sites)) fs.rmSync(path.dirname(site), { recursive: true, force: true })
})

describe('the Tresen variant in package.json', () => {
    it('is declared with its label, the businesses it is for and its theme alone (ROADMAP-ai.md V-D2)', () => {
        expect(pkg.nera.starter.variants.find((variant) => variant.id === ID)).toEqual({
            id: ID,
            label: 'Tresen',
            description: 'Cafés and restaurants',
            dependencies: ['@nera-static/theme-tresen'],
        })
        expect(pkg.dependencies['@nera-static/theme-tresen']).toBe('^1.0.1')
    })
})

describe('the Tresen sample pages', () => {
    it('are the fixture\'s English pages plus the shared legal ones, without lang or slug (plan D3)', () => {
        expect(Object.keys(sources).map((file) => path.relative('pages', file)).sort())
            .toEqual([...PAGES.map((page) => page.replace(/\.html$/, '.md')), ...MERGED].sort())
        for (const [file, source] of Object.entries(sources)) {
            expect(text(source).split(/^---$/m)[1], file).not.toMatch(/^(?:lang|slug):/m)
        }
    })

    it('give every rendered page a layout, the merged sources none', () => {
        for (const [file, source] of Object.entries(sources)) {
            const front = text(source).split(/^---$/m)[1]
            if (MERGED.includes(path.relative('pages', file))) expect(front, file).not.toMatch(/^layout:/m)
            else expect(front, file).toMatch(/^layout: pages\/\w+\.pug$/m)
        }
    })

    it('never name the business, so `nera new --name` renames the whole site', () => {
        for (const [file, source] of Object.entries(sources)) {
            expect(text(source), file).not.toMatch(/Lotte/)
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

describe('the Tresen config', () => {
    it('keeps the lines `nera new --name/--lang` edit, its theme and a translations entry', () => {
        const appYaml = read(VARIANT, 'config/app.yaml')
        expect(appYaml).toMatch(/^name: \S.*$/m)
        expect(appYaml).toMatch(/^lang: en$/m)
        expect(appYaml).toMatch(/^theme: tresen$/m)
        expect(appYaml).toMatch(/^translations:\n {4}en:$/m)
        expect(app.business.email).toBeUndefined()
        expect(typeof app.business.phone).toBe('string')
    })

    it('translates every theme, plugin, footer-link and opening-hours key', () => {
        const keys = new Set([
            'language_name',
            ...literalKeys(path.join(ROOT, 'node_modules/@nera-static/theme-tresen/views')),
            ...literalKeys(path.join(ROOT, 'theme/views')),
            ...loadYaml(path.join(ROOT, 'config/theme.yaml')).footer_links.map((link) => link.label),
            ...app.business.hours.map((row) => row.days),
            app.business.hours_note,
            ...contactFormKeys(variantConfig('contact-form')),
        ])
        expect([...keys].filter((key) => typeof app.translations.en[key] !== 'string')).toEqual([])
        expect(app.translations.en.contact_consent).toContain('href="/privacy.html"')
    })

    it('asks how many guests are coming and how to reply, with a placeholder recipient', () => {
        const form = variantConfig('contact-form')
        expect(form.recipient).toBe('hello@example.com')
        expect(form.fields.map((field) => [field.name, field.type])).toEqual([
            ['name', 'text'], ['email', 'email'], ['guests', 'text'], ['reply_by', 'radio'],
            ['message', 'textarea'], ['privacy', 'checkbox'],
        ])
    })

    it('describes the business as a CafeOrCoffeeShop that mirrors app.business', () => {
        const { entity, ...rest } = variantConfig('structured-data')
        expect(rest).toEqual({})
        expect(entity).toEqual({
            type: 'CafeOrCoffeeShop',
            image: '/images/alexander-fae-PK1pzUGQSjc-unsplash.jpg',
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
        })
        expect(fs.existsSync(path.join(VARIANT, 'theme/assets', entity.image))).toBe(true)
    })

    it('exempts only the one-page source from layout-missing', () => {
        expect(variantConfig('validate')).toEqual({ ignore: { 'layout-missing': ['pages/home'] } })
    })
})

describe('nera new --starter <this repo> --variant tresen', () => {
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

    it('copies the shared and the Tresen files into the site, byte for byte', () => {
        const files = Object.assign({}, ...STARTER_ENTRIES.map((entry) => starterFiles(ID, entry)))
        for (const [file, source] of Object.entries(files)) {
            expect(fs.readFileSync(path.join(sites.site, file)).equals(fs.readFileSync(source)), file).toBe(true)
        }
        // None of Plain's own files.
        expect(fs.existsSync(path.join(sites.site, 'theme/assets/images/hero.jpg'))).toBe(false)
    })

    it('keeps the photo credits in the site but out of public/', () => {
        expect(fs.existsSync(path.join(sites.site, 'theme/assets/images/CREDITS.md'))).toBe(true)
        expect(read(sites.site, '.neraignore').split('\n')).toContain('images/CREDITS.md')
        const images = listFiles(path.join(sites.site, 'public', 'images'))
        expect(images).toHaveLength(6)
        expect(images).not.toContain('CREDITS.md')
    })

    it('depends on the shared plugins and theme-tresen alone', () => {
        const sitePkg = JSON.parse(read(sites.site, 'package.json'))
        const others = pkg.nera.starter.variants.filter((variant) => variant.id !== ID)
            .flatMap((variant) => variant.dependencies)
        expect(sitePkg.dependencies).toEqual({
            '@nera-static/nera': sitePkg.dependencies['@nera-static/nera'],
            ...Object.fromEntries(Object.entries(pkg.dependencies).filter(([name]) => !others.includes(name))),
        })
        expect(sitePkg.dependencies).toHaveProperty('@nera-static/theme-tresen')
        expect(sitePkg.dependencies).not.toHaveProperty('@nera-static/theme-business')
    })

    it('renders every page and lists the public ones in the sitemap', () => {
        const sitemap = readPublic(sites.site, 'sitemap.xml')
        for (const page of PAGES) {
            expect(fs.existsSync(path.join(sites.site, 'public', page)), page).toBe(true)
            const loc = `<loc>${ORIGIN}/${page}</loc>`
            if (['imprint.html', 'privacy.html'].includes(page)) expect(sitemap, page).not.toContain(loc)
            else expect(sitemap, page).toContain(loc)
        }
        // The merged sources are no pages of their own.
        expect(fs.existsSync(path.join(sites.site, 'public', 'home'))).toBe(false)
        expect(fs.existsSync(path.join(sites.site, 'public', 'stacks'))).toBe(false)
    })

    it('shows no phone link in the header, the phone in the footer address', () => {
        for (const page of PAGES) {
            const html = readPublic(sites.site, page)
            expect(html, page).not.toContain('site-header__phone')
            expect(html, page).toContain('<a class="address__link" href="tel:+49301234567">+49 30 1234567</a>')
        }
    })

    it('fills the home page: hero picture, facts, the one-page section, cards and the stack group', () => {
        const home = readPublic(sites.site, 'index.html')
        expect(home).toMatch(/<div class="hero__media">\s*<picture>/)
        expect(home).toContain('alt="A café with wooden tables, a bar and a patterned tile floor"')

        const facts = [...elementByClass(home, 'dl', 'facts')
            .matchAll(/<dt class="facts__label">([^<]*)<\/dt>\s*<dd class="facts__value">([^<]*)<\/dd>/g)]
            .map(([, label, value]) => `${label}: ${value}`)
        expect(facts).toEqual([
            'Kitchen: 8 am – 3 pm', 'Cakes: Baked every morning', 'Seats: 34 and a terrace', 'Dogs: Welcome',
        ])

        // plugin-one-page merges the week's dishes into the page body, with
        // their anchor and their table.
        expect(home).toMatch(/<section>\s*<a id="this-week"><\/a>\s*<h2>This week<\/h2>\s*<table>/)
        expect(tables(home)[0].body).toEqual([
            ['Pumpkin soup, brown butter, sourdough', '8.50'],
            ['Leek and gruyère tart, green salad', '11.00'],
            ['Plum crumble cake', '4.80'],
        ])

        expect(home.match(/<li class="card">/g)).toHaveLength(3)
        // The stack group follows the cards, its stacks in stack_order.
        expect(home).toMatch(/<\/ul>\s*<div class="stack-group">/)
        const group = elementByClass(home, 'div', 'stack-group')
        expect(group.match(/<article class="stack-group__item">/g)).toHaveLength(3)
        expect([...group.matchAll(/<p class="stack-group__title">([^<]*)<\/p>/g)].map(([, title]) => title))
            .toEqual(['Thursday, 7 pm', 'Saturday', 'All month'])
    })

    it('lists the menu\'s three pages in their order with their pictures', () => {
        const list = elementByClass(readPublic(sites.site, 'menu/index.html'), 'ul', 'cards')
        expect([...list.matchAll(/<a class="card__link" href="([^"]+)"/g)].map(([, href]) => href))
            .toEqual(['/menu/breakfast.html', '/menu/lunch.html', '/menu/cakes.html'])
        expect(list.match(/<picture>/g)).toHaveLength(3)
    })

    it('renders the menu as price tables whose header row is wholly empty, so the theme hides it', () => {
        const rows = { 'menu/breakfast.html': [4, 3], 'menu/lunch.html': [3], 'menu/cakes.html': [4, 4] }
        for (const [page, counts] of Object.entries(rows)) {
            const found = tables(readPublic(sites.site, page))
            expect(found.map((table) => table.body.length), page).toEqual(counts)
            for (const { head, body } of found) {
                // Tresen hides a header row only when every cell is empty.
                expect(head, page).toEqual(['', ''])
                for (const [, price] of body) expect(price, page).toMatch(/^\d+\.\d\d$/)
            }
        }
        expect(fs.readFileSync(path.join(ROOT, 'node_modules/@nera-static/theme-tresen/assets/css/theme.css'), 'utf-8'))
            .toContain('thead:not(:has(th:not(:empty)))')
    })

    it('shows the room\'s four pictures in the gallery', () => {
        const room = readPublic(sites.site, 'room.html')
        expect(room.match(/<figure class="nera-image">/g)).toHaveLength(4)
        expect(room).toContain('<figcaption class="nera-image__caption">Nine metres of counter</figcaption>')
    })

    it('renders the guests field and the reply radios of the contact form', () => {
        const contact = readPublic(sites.site, 'contact.html')
        for (const label of ['How many are you?', 'Reply by', 'Email', 'Phone']) expect(contact, label).toContain(label)
        expect(contact).not.toContain('hello@example.com')
    })

    it('describes the business as a CafeOrCoffeeShop in every page\'s head', () => {
        const { name, business } = app
        for (const page of PAGES) {
            const blocks = jsonLd(readPublic(sites.site, page))
            expect(blocks, page).toHaveLength(1)
            const [entity] = blocks[0]['@graph']
            expect(entity, page).toEqual({
                '@id': `${ORIGIN}/#entity`,
                '@type': 'CafeOrCoffeeShop',
                name,
                url: `${ORIGIN}/`,
                image: `${ORIGIN}/images/alexander-fae-PK1pzUGQSjc-unsplash.jpg`,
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
                    dayOfWeek: SCHEMA_DAYS[row.days].map((day) => `https://schema.org/${day}`),
                    opens: `${row.opens}:00`,
                    closes: `${row.closes}:00`,
                })),
            })
            expect(fs.existsSync(path.join(sites.site, 'public', new URL(entity.image).pathname)), page).toBe(true)
        }
    })
})

describe('the First steps nera new prints for Tresen', () => {
    it('are the README\'s shared section, and every file they name is in the site', async () => {
        const { code, stdout } = await nera(
            tempDir(), ['new', 'printed', '--starter', ROOT, '--variant', ID, '--yes', '--no-install'], { root: ROOT })
        expect(code).toBe(0)
        const steps = firstSteps()
        expect(stdout).toContain(steps)
        const files = [...steps.matchAll(/`((?:config|pages|theme)\/[^`\s]+)`/g)].map(([, file]) => file)
        expect(files.length).toBeGreaterThan(5)
        for (const file of files) expect(fs.existsSync(path.join(sites.site, file)), file).toBe(true)
    })
})

describe(`nera new --starter <this repo> --variant tresen --name "${NEW_NAME}" --lang de`, () => {
    it('sets name and lang, keeps the theme and copies the English texts into a de entry', () => {
        const appYaml = read(sites.siteDe, 'config/app.yaml')
        expect(appYaml).toMatch(/^name: "Becker Kaffee & Co"$/m)
        expect(appYaml).toMatch(/^lang: de$/m)
        expect(appYaml).toMatch(/^theme: tresen$/m)
        expect(parseYaml(appYaml).translations.de).toEqual(parseYaml(appYaml).translations.en)
    })

    it('still builds, checks and validates clean, under the new name', async () => {
        await expectCleanBuild(sites.siteDe)
        const html = readPublic(sites.siteDe, 'index.html')
        expect(html).toContain('<html lang="de">')
        expect(html).toContain('Becker Kaffee &amp; Co</title>')
        expect(html).not.toContain('lang-switch')
        const [entity, website] = jsonLd(html)[0]['@graph']
        expect(entity.name).toBe(NEW_NAME)
        expect(website.name).toBe(NEW_NAME)
        expect(website.inLanguage).toBe('de')
    }, BUILD_TIMEOUT)

    it('renders German with the README\'s German texts for Tresen alone, which cover every English key', async () => {
        useGermanTexts(sites.siteDe, 'Tresen')
        const { translations } = parseYaml(read(sites.siteDe, 'config/app.yaml'))
        expect(Object.keys(translations.de)).toEqual(Object.keys(translations.en))

        await expectCleanBuild(sites.siteDe)
        const home = readPublic(sites.siteDe, 'index.html')
        expect(home).toContain('Zum Inhalt springen')
        expect(home).toContain('aria-label="Hauptnavigation"')
        expect(home).toContain('<dt class="opening-hours__days">Di–Fr</dt>')
        expect(home).toContain('<p class="opening-hours__note">Küche bis 15 Uhr.</p>')
        expect(home).toContain('>Impressum</a>')

        const contact = readPublic(sites.siteDe, 'contact.html')
        for (const label of ['Ihr Name', 'Wie viele sind Sie?', 'Antwort per', 'Nachricht senden']) {
            expect(contact, label).toContain(label)
        }
        expect(contact).toContain('<a href="/privacy.html">Datenschutzerklärung</a>')
        expect(contact).not.toMatch(/Your name|Send message|privacy notice|How many are you\?|Reply by/)
    }, BUILD_TIMEOUT)
})
