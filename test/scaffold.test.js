import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'yaml'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const cli = path.join(root, 'node_modules', '@nera-static', 'nera', 'bin', 'nera.js')
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf-8'))

const TIMEOUT = 180_000

// What `nera new --starter` copies into a site (nera-cli/src/starter.js).
const STARTER_ENTRIES = ['pages', 'config', 'theme', 'assets', 'plugins', '.neraignore']

// The seven pages of ROADMAP-ai.md L5 (plan D2).
const PAGES = [
    'index.html', 'about.html', 'services.html', 'opening-hours.html',
    'contact.html', 'imprint.html', 'privacy.html',
]

// The theme fixture's config/validate.yaml (nera-theme-business test/site):
// every rule of `nera check` on, the opt-in ones included, promoted to error
// so a finding fails the check; its legal paths reduced to the English pages.
const STRICT_VALIDATE = `rules:
${[
    'a11y-html-lang', 'a11y-title', 'a11y-h1', 'a11y-heading-skip', 'a11y-img-alt',
    'a11y-form-label', 'a11y-link-name', 'a11y-main', 'a11y-skip-link', 'a11y-nav-name',
    'a11y-duplicate-id', 'a11y-viewport-zoom', 'a11y-link-lang', 'a11y-target-blank',
    'a11y-reduced-motion', 'privacy-third-party', 'privacy-insecure', 'privacy-storage',
    'legal-imprint-link', 'legal-privacy-link', 'legal-outdated-law',
].map((rule) => `    ${rule}: error`).join('\n')}
legal:
    imprint:
        en: /imprint.html
    privacy:
        en: /privacy.html
`

let tmp

beforeAll(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nera-starter-business-'))
})

afterAll(() => {
    fs.rmSync(tmp, { recursive: true, force: true })
})

const nera = (args, cwd) =>
    execFileSync(process.execPath, [cli, ...args], {
        cwd,
        encoding: 'utf-8',
        stdio: 'pipe',
    })

// Scaffold `name` from this repo with the devDependency CLI, offline: a
// local starter path is read in place and --no-install skips npm. The site
// then resolves the CLI, the theme and the plugins from this repo's
// node_modules (they are this package's dependencies). Returns the site's
// path and what `nera new` printed.
function scaffold(name, extra = []) {
    const out = nera(['new', name, '--starter', root, '--yes', '--no-install', ...extra], tmp)
    const site = path.join(tmp, name)
    fs.symlinkSync(path.join(root, 'node_modules'), path.join(site, 'node_modules'), 'dir')
    return { site, out }
}

const read = (dir, file) => fs.readFileSync(path.join(dir, file), 'utf-8')

// The schema.org days of the theme's opening-hours rows (config/app.yaml).
const SCHEMA_DAYS = {
    'Mon–Fri': ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    Sat: ['Saturday'],
}

// The opening tag plugin-structured-data's view writes, and its JSON body.
const LD_JSON_TAG = '<script type="application/ld+json">'
const LD_JSON = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g

// Every file below `dir`, as paths relative to it.
function walk(dir, base = dir) {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name)
        return entry.isDirectory() ? walk(full, base) : [path.relative(base, full)]
    })
}

// Build, check and validate: no finding, and no warning from core or a
// plugin anywhere in the build's text output.
function expectCleanBuild(site) {
    const out = nera(['build', '--check'], site)
    expect(out).toContain('No problems found')
    expect(out).not.toMatch(/\d+ error\(s\), \d+ warning\(s\)/)
    expect(out).not.toMatch(/warn|⚠/i)

    const json = JSON.parse(nera(['build', '--check', '--json'], site))
    expect(json).toEqual({ ok: true, results: [] })

    expect(nera(['validate'], site)).toContain('No problems found')
    expect(JSON.parse(nera(['validate', '--json'], site))).toEqual({ ok: true, results: [] })
}

describe('the sample pages', () => {
    const files = fs.readdirSync(path.join(root, 'pages'))

    it('are the seven pages of L5, each with a layout and without lang or slug (plan D1, D2)', () => {
        expect(files.sort()).toEqual(PAGES.map((p) => p.replace(/\.html$/, '.md')).sort())
        for (const file of files) {
            const front = read(path.join(root, 'pages'), file).split(/^---$/m)[1]
            expect(front, file).toMatch(/^layout: pages\/\w+\.pug$/m)
            expect(front, file).not.toMatch(/^(?:lang|slug):/m)
        }
    })

    it('never name the business, so `nera new --name` renames the whole site', () => {
        for (const file of files) {
            expect(read(path.join(root, 'pages'), file), file).not.toMatch(/Brot|Zeit/)
        }
    })

    it('start their bodies at ##', () => {
        for (const file of files) {
            const body = read(path.join(root, 'pages'), file).split(/^---$/m).slice(2).join('---')
            expect(body, file).not.toMatch(/^# /m)
        }
    })
})

describe('nera new --starter <this repo>', () => {
    let site
    let out

    beforeAll(() => {
        ({ site, out } = scaffold('site'))
    }, TIMEOUT)

    it('scaffolds a site that builds, checks and validates clean', () => {
        expectCleanBuild(site)
    }, TIMEOUT)

    it('prints the README\'s whole First steps section, naming every placeholder (plan D6)', () => {
        const readme = read(root, 'README.md')
        // The last section: the CLI prints it from its heading to the end.
        const steps = readme.slice(readme.indexOf('\n## First steps\n') + 1).trim()
        expect(steps).not.toMatch(/\n#{1,2} /)
        expect(out).toContain(steps)
        for (const placeholder of [
            'origin: https://example.com', '`business:` in `config/app.yaml`',
            'recipient: hello@example.com', 'config/social-media-links.yaml',
            'config/structured-data.yaml', 'pages/imprint.md', 'pages/privacy.md',
            'theme/assets/favicon.ico',
        ]) {
            expect(steps, placeholder).toContain(placeholder)
        }
        // No fence: the CLI prints the section raw.
        expect(steps).not.toContain('```')
    })

    it('stays clean with every check rule on and promoted to error', () => {
        const { site: strict } = scaffold('site-strict')
        fs.writeFileSync(path.join(strict, 'config', 'validate.yaml'), STRICT_VALIDATE)
        expectCleanBuild(strict)
    }, TIMEOUT)

    it('renders every page and the sitemap', () => {
        const pub = path.join(site, 'public')
        for (const file of [...PAGES, 'sitemap.xml', 'robots.txt']) {
            expect(fs.existsSync(path.join(pub, file)), file).toBe(true)
        }
        const sitemap = read(site, 'public/sitemap.xml')
        // The legal pages are `robots: noindex`, so the sitemap leaves them out.
        for (const page of PAGES) {
            const loc = `<loc>https://example.com/${page}</loc>`
            if (['imprint.html', 'privacy.html'].includes(page)) expect(sitemap, page).not.toContain(loc)
            else expect(sitemap, page).toContain(loc)
        }
        expect(read(site, 'public/robots.txt')).toContain('Sitemap: https://example.com/sitemap.xml')
    })

    it('serves the placeholder favicon, so the browser\'s /favicon.ico request finds a file', () => {
        const built = fs.readFileSync(path.join(site, 'public', 'favicon.ico'))
        expect(built.equals(fs.readFileSync(path.join(root, 'theme', 'assets', 'favicon.ico')))).toBe(true)
        // An ICO header: reserved 0, type 1 (icon), at least one image.
        expect(built.readUInt16LE(0)).toBe(0)
        expect(built.readUInt16LE(2)).toBe(1)
        expect(built.readUInt16LE(4)).toBeGreaterThan(0)
    })

    it('fills the seams: navigation, hero picture, social links, address and opening hours', () => {
        const home = read(site, 'public/index.html')
        expect(home).toContain('<ul class="nav nav--list">')
        expect(home).toMatch(/<div class="hero__media">\s*<picture>/)
        expect(home).toContain('class="hero__image"')
        expect(home).toContain('alt="Loaves of sourdough bread on a wooden counter"')
        expect(home).toContain('<a class="button" href="/contact.html">Order for pickup</a>')
        expect(home.match(/<li class="card">/g)).toHaveLength(3)
        expect(home).toContain('<nav class="social-media-links" aria-label="Social media">')
        expect(home).not.toContain('target="_blank"')

        // The opening hours and the address come from app.business. The
        // footer shows both on every page, so look at <main> alone.
        const main = (file) => {
            const match = read(site, `public/${file}`).match(/<main\b[\s\S]*?<\/main>/)
            expect(match, file).not.toBeNull()
            return match[0]
        }
        for (const file of ['index.html', 'opening-hours.html', 'contact.html']) {
            const page = main(file)
            expect(page, file).toContain('<dt class="opening-hours__days">Mon–Fri</dt>')
            expect(page, file).toContain('<time datetime="07:00">07:00</time> – <time datetime="18:00">18:00</time>')
            expect(page, file).toContain('<dd class="opening-hours__time">Closed</dd>')
            expect(page, file).toContain('<p class="opening-hours__note">Closed on public holidays.</p>')
        }
        expect(main('about.html')).not.toContain('<dl class="opening-hours">')
        expect(main('contact.html')).toContain('<a class="address__link" href="tel:+49301234567">')
    })

    it('renders the contact form with its recipient hidden and its script loaded', () => {
        const contact = read(site, 'public/contact.html')
        expect(contact).toContain('<form class="contact-form" novalidate data-contact-form>')
        for (const label of ['Your name', 'Your email', 'Message', 'I have read the privacy notice']) {
            expect(contact).toContain(label)
        }
        expect(contact).toContain('<a href="/privacy.html">privacy notice</a>')
        expect(contact).not.toContain('hello@example.com')
        expect(contact).toContain('<script src="/js/contact-form.js"></script>')
    })

    it('describes the business in one JSON-LD block in every page\'s head, matching what the page shows', () => {
        const { name, business } = parse(read(site, 'config/app.yaml'))
        const origin = 'https://example.com'
        // The legal pages are `robots: noindex`, but they still describe the
        // same business: noindex keeps them out of the index, not unread.
        for (const file of PAGES) {
            const page = read(site, `public/${file}`)
            const blocks = [...page.matchAll(LD_JSON)]
            expect(blocks, file).toHaveLength(1)
            expect(page.match(/<head>[\s\S]*<\/head>/)[0], file).toContain(LD_JSON_TAG)

            const { '@context': context, '@graph': graph, ...rest } = JSON.parse(blocks[0][1])
            expect(context, file).toBe('https://schema.org')
            expect(rest, file).toEqual({})
            expect(graph.map((node) => node['@id']), file).toEqual([`${origin}/#entity`, `${origin}/#website`])
            const [entity, website] = graph

            expect(entity, file).toEqual({
                '@id': `${origin}/#entity`,
                '@type': 'LocalBusiness',
                name,
                url: `${origin}/`,
                image: `${origin}/images/hero.jpg`,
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
                priceRange: '€€',
            })
            expect(fs.existsSync(path.join(site, 'public', new URL(entity.image).pathname)), file).toBe(true)

            // The footer shows the address, the phone and the hours on every page.
            expect(page, file).toContain(`<span class="address__line">${entity.address.streetAddress}</span>`)
            expect(page, file).toContain(`>${entity.telephone}</a>`)
            for (const { opens, closes } of entity.openingHoursSpecification) {
                const [from, to] = [opens, closes].map((time) => time.slice(0, 5))
                expect(page, file)
                    .toContain(`<time datetime="${from}">${from}</time> – <time datetime="${to}">${to}</time>`)
            }

            expect(website, file).toEqual({
                '@id': `${origin}/#website`,
                '@type': 'WebSite',
                name,
                url: `${origin}/`,
                inLanguage: 'en',
                publisher: { '@id': `${origin}/#entity` },
            })
        }
    })

    it('makes no third-party request and ships only the JSON-LD and the contact-form script', () => {
        const pub = path.join(site, 'public')
        const html = walk(pub).filter((f) => f.endsWith('.html'))
        expect(html.length).toBe(PAGES.length)
        for (const file of html) {
            const page = read(pub, file)
            const scripts = [...page.matchAll(/<script\b[^>]*>/gi)].map(([tag]) => tag)
            // The JSON-LD is data, not code: inline, no src, in every page.
            const expected = file === 'contact.html'
                ? [LD_JSON_TAG, '<script type="application/json" data-contact-config>', '<script src="/js/contact-form.js">']
                : [LD_JSON_TAG]
            expect(scripts, file).toEqual(expected)
            expect(page, file)
                .not.toMatch(/<(?:link|img|source|iframe|video|audio)\b[^>]*\s(?:href|src|srcset)="(?:https?:)?\/\//i)
        }
        expect(walk(pub).filter((f) => f.endsWith('.js'))).toEqual(['js/contact-form.js'])
        for (const file of walk(pub).filter((f) => f.endsWith('.css'))) {
            expect(read(pub, file), file).not.toMatch(/url\(\s*['"]?(?:https?:)?\/\/|@import/i)
        }
    })

    it('links only to pages and files that exist', () => {
        const pub = path.join(site, 'public')
        for (const file of walk(pub).filter((f) => f.endsWith('.html'))) {
            for (const [, url] of read(pub, file).matchAll(/\s(?:href|src)="(\/[^"#?]*)/g)) {
                expect(fs.existsSync(path.join(pub, url)), `${file} → ${url}`).toBe(true)
            }
            for (const [, set] of read(pub, file).matchAll(/\ssrcset="([^"]*)"/g)) {
                for (const url of set.split(',').map((s) => s.trim().split(/\s+/)[0])) {
                    expect(fs.existsSync(path.join(pub, url)), `${file} → ${url}`).toBe(true)
                }
            }
        }
    })

    it('copies only the starter folders into the site, byte for byte', () => {
        for (const file of [
            'README.md', 'CHANGELOG.md', 'LICENSE', 'eslint.config.js',
            'package-lock.json', 'test', '.github', '.husky', 'plans',
        ]) {
            expect(fs.existsSync(path.join(site, file)), file).toBe(false)
        }
        const entries = STARTER_ENTRIES.filter((e) => fs.existsSync(path.join(root, e)))
        const files = entries.flatMap((e) => walk(path.join(root, e)).map((f) => path.join(e, f)))
        expect(files.length).toBeGreaterThan(30)
        for (const file of files) {
            expect(fs.readFileSync(path.join(site, file)).equals(fs.readFileSync(path.join(root, file))), file)
                .toBe(true)
        }
    })

    it('leaves out the scaffold\'s nera:scaffold-default views', () => {
        for (const file of ['theme/views/layouts/layout.pug', 'theme/views/pages/default.pug']) {
            expect(fs.existsSync(path.join(site, file)), file).toBe(false)
        }
    })

    it('keeps the site\'s own CLI entry and adds the theme and the plugins', () => {
        const sitePkg = JSON.parse(read(site, 'package.json'))
        expect(sitePkg.name).toBe('site')
        expect(sitePkg.dependencies).toHaveProperty('@nera-static/nera')
        expect(sitePkg.dependencies).toEqual({
            '@nera-static/nera': sitePkg.dependencies['@nera-static/nera'],
            ...pkg.dependencies,
        })
    })
})

// A name other than the starter's own "Brot & Zeit", so the assertions prove
// --name renamed the site, and with an `&` that YAML and HTML must escape.
const NEW_NAME = 'My Bakery & Co'

describe(`nera new --starter <this repo> --name "${NEW_NAME}" --lang de`, () => {
    let site

    beforeAll(() => {
        ({ site } = scaffold('site-de', ['--name', NEW_NAME, '--lang', 'de']))
    }, TIMEOUT)

    it('sets name and lang and copies the English texts into a de entry', () => {
        const app = read(site, 'config/app.yaml')
        // Quoted: written by --name, not the starter's own unquoted line.
        expect(app).toMatch(/^name: "My Bakery & Co"$/m)
        expect(app).toMatch(/^lang: de$/m)
        expect(app).toMatch(/^theme: business$/m)
        expect(parse(app).translations.de).toEqual(parse(app).translations.en)
    })

    it('still builds, checks and validates clean', () => {
        expectCleanBuild(site)
        const html = read(site, 'public/index.html')
        expect(html).toContain('<html lang="de">')
        expect(html).toContain('My Bakery &amp; Co</title>')
        // `en` stays beside the copied `de`, but no English page exists: no
        // one-item switch.
        expect(html).not.toContain('lang-switch')
        // Both nodes follow the name --name wrote (config/structured-data.yaml
        // has no entity.name), and the WebSite node follows `lang`.
        const [entity, website] = JSON.parse([...html.matchAll(LD_JSON)][0][1])['@graph']
        expect(entity['@id']).toBe('https://example.com/#entity')
        expect(entity.name).toBe(NEW_NAME)
        expect(website['@id']).toBe('https://example.com/#website')
        expect(website.name).toBe(NEW_NAME)
        expect(website.inLanguage).toBe('de')
    }, TIMEOUT)

    it('renders German with the README\'s German texts alone, which cover every English key', () => {
        const readme = read(root, 'README.md')
        const de = readme.match(/```yaml\n( {4}de:\n[\s\S]*?)```/)[1]
        const app = read(site, 'config/app.yaml')
        // As the README says: replace the copied `de:` entry, keep `en:`.
        fs.writeFileSync(path.join(site, 'config', 'app.yaml'), `${app.split(/^ {4}de:$/m)[0]}${de}`)
        const { translations } = parse(read(site, 'config/app.yaml'))
        expect(Object.keys(translations.de)).toEqual(Object.keys(translations.en))

        expectCleanBuild(site)
        const home = read(site, 'public/index.html')
        expect(home).not.toContain('lang-switch')
        expect(home).toContain('Zum Inhalt springen')
        expect(home).toContain('aria-label="Hauptnavigation"')
        expect(home).toContain('<dt class="opening-hours__days">Mo–Fr</dt>')
        expect(home).toContain('<p class="opening-hours__note">An Feiertagen geschlossen.</p>')
        expect(home).toContain('>Impressum</a>')

        const contact = read(site, 'public/contact.html')
        for (const label of ['Ihr Name', 'Ihre E-Mail-Adresse', 'Ich habe die Datenschutzerklärung gelesen', 'Nachricht senden']) {
            expect(contact, label).toContain(label)
        }
        expect(contact).toContain('<a href="/privacy.html">Datenschutzerklärung</a>')
        expect(contact).not.toMatch(/Your name|Send message|privacy notice/)
    }, TIMEOUT)
})
