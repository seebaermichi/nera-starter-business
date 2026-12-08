// The look Tresen (variants/tresen/, theme-tresen): the café of the theme's
// fixture, scaffolded with `nera new --variant tresen` (plan D5). The checks
// every look shares are variantSuite's; this file holds the look's facts and
// what only Tresen has: its menu tables.
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { elementByClass, readPublic } from '@nera-static/test-utils'
import { ROOT, variantSuite } from './helpers.js'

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

const sites = variantSuite({
    id: 'tresen',
    label: 'Tresen',
    description: 'Cafés and restaurants',
    audience: 'businesses',
    // A name other than the look's own "Café Lotte", with an `&` that YAML
    // and HTML must escape.
    newName: 'Becker Kaffee & Co',
    ownName: /Lotte/,
    // The rendered pages: the fixture's English pages plus the shared legal ones.
    pages: [
        'index.html', 'room.html', 'opening-hours.html', 'contact.html',
        'menu/index.html', 'menu/breakfast.html', 'menu/lunch.html', 'menu/cakes.html',
        'imprint.html', 'privacy.html',
    ],
    // Sources merged into other pages rather than rendered: plugin-one-page's
    // section and plugin-stacks' stacks.
    merged: ['home/week.md', 'stacks/b1.md', 'stacks/b2.md', 'stacks/b3.md'],
    onePageDir: 'home',
    openingDays: { 'Tue–Fri': 'Tu-Fr', 'Sat–Sun': 'Sa-Su' },
    schemaDays: {
        'Tue–Fri': ['Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        'Sat–Sun': ['Saturday', 'Sunday'],
    },
    form: {
        asks: 'how many guests are coming and how to reply',
        fields: [
            ['name', 'text'], ['email', 'email'], ['guests', 'text'], ['reply_by', 'radio'],
            ['message', 'textarea'], ['privacy', 'checkbox'],
        ],
    },
    entity: { type: 'CafeOrCoffeeShop', image: '/images/alexander-fae-PK1pzUGQSjc-unsplash.jpg' },
    phone: { header: false, link: '<a class="address__link" href="tel:+49301234567">+49 30 1234567</a>' },
    home: {
        heroAlt: 'A café with wooden tables, a bar and a patterned tile floor',
        facts: ['Kitchen: 8 am – 3 pm', 'Cakes: Baked every morning', 'Seats: 34 and a terrace', 'Dogs: Welcome'],
        // The week's dishes, with their anchor and their table.
        section: /<section>\s*<a id="this-week"><\/a>\s*<h2>This week<\/h2>\s*<table>/,
        cards: 3,
        stacks: ['Thursday, 7 pm', 'Saturday', 'All month'],
    },
    contact: {
        renders: 'the guests field and the reply radios',
        labels: ['How many are you?', 'Reply by', 'Email', 'Phone'],
    },
    german: {
        days: 'Di–Fr',
        note: 'Küche bis 15 Uhr.',
        labels: ['Ihr Name', 'Wie viele sind Sie?', 'Antwort per', 'Nachricht senden'],
        english: /Your name|Send message|privacy notice|How many are you\?|Reply by/,
    },
})

describe('nera new --starter <this repo> --variant tresen', () => {
    it('merges the week\'s dishes into the home page as a price table', () => {
        expect(tables(readPublic(sites.site, 'index.html'))[0].body).toEqual([
            ['Pumpkin soup, brown butter, sourdough', '8.50'],
            ['Leek and gruyère tart, green salad', '11.00'],
            ['Plum crumble cake', '4.80'],
        ])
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
})
