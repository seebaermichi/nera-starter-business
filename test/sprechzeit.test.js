// The look Sprechzeit (variants/sprechzeit/, theme-sprechzeit): the
// physiotherapy practice of the theme's fixture, scaffolded with
// `nera new --variant sprechzeit` (plan D5). The checks every look shares are
// variantSuite's; this file holds the look's facts and what only Sprechzeit
// has.
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { elementByClass, parseYaml, readPublic } from '@nera-static/test-utils'
import { starterFiles, variantSuite } from './helpers.js'

const ID = 'sprechzeit'

// The team pages: invented people with portraits of others (CREDITS.md).
const PEOPLE = ['team/mara.md', 'team/jonas.md', 'team/elif.md']

const sites = variantSuite({
    id: ID,
    label: 'Sprechzeit',
    description: 'Practices and consultancies',
    audience: 'businesses',
    // A name other than the look's own "Linden Practice", with an `&` that
    // YAML and HTML must escape.
    newName: 'Becker Physio & Co',
    ownName: /Linden/,
    // The rendered pages: the fixture's English pages plus the shared legal ones.
    pages: [
        'index.html', 'first-visit.html', 'practice.html', 'contact.html',
        'team/index.html', 'team/mara.html', 'team/jonas.html', 'team/elif.html',
        'imprint.html', 'privacy.html',
    ],
    // Sources merged into other pages rather than rendered: plugin-one-page's
    // section and plugin-stacks' stacks.
    merged: ['sections/back-class.md', 'stacks/p1.md', 'stacks/p2.md'],
    onePageDir: 'sections',
    openingDays: { 'Mon–Thu': 'Mo-Th', Fri: 'Fr' },
    schemaDays: {
        'Mon–Thu': ['Monday', 'Tuesday', 'Wednesday', 'Thursday'],
        Fri: ['Friday'],
    },
    form: {
        asks: 'what the visit is about and how the patient is insured',
        fields: [
            ['name', 'text'], ['email', 'email'], ['concern', 'select'], ['insurance', 'radio'],
            ['message', 'textarea'], ['privacy', 'checkbox'],
        ],
    },
    entity: { type: 'MedicalBusiness', image: '/images/n1ce-ypybViUc6ho-unsplash.jpg' },
    phone: { header: false, link: '<a class="address__link" href="tel:+49401234567">+49 40 1234567</a>' },
    home: {
        heroAlt: 'Two leather chairs by an open window in a quiet room',
        facts: [
            'A session: 40 minutes', 'Next free slot: about a week', 'Insurance: Public and private', 'Access: Step-free',
        ],
        section: /<section>\s*<a id="back-class"><\/a>\s*<h2>Back class on Tuesday evenings<\/h2>/,
        cards: 4,
        stacks: ['Listen first', 'Explain plainly'],
    },
    contact: {
        renders: 'the concern select and the insurance radios',
        labels: ['What is it about?', 'Sports injury', 'Insurance', 'Private'],
    },
    german: {
        days: 'Mo–Do',
        note: 'Nur nach Terminvereinbarung.',
        labels: ['Ihr Name', 'Worum geht es?', 'Rücken und Nacken', 'Versicherung', 'Gesetzlich', 'Nachricht senden'],
        english: /Your name|Send message|privacy notice|What is it about\?|Back and neck|Insurance/,
    },
})

describe('the Sprechzeit sample pages', () => {
    const sources = starterFiles(ID, 'pages')
    const front = (file) => fs.readFileSync(sources[path.join('pages', file)], 'utf-8').split(/^---$/m)[1]

    it('mark the team as samples and describe each portrait without naming the person', () => {
        expect(front('team/index.md')).toMatch(/^# The three team pages are samples/m)
        for (const file of PEOPLE) {
            expect(front(file), file)
                .toMatch(/^# A sample: the name is invented and the portrait is an Unsplash photograph/m)
            const { title, image_alt: alt } = parseYaml(front(file))
            expect(alt, file).toMatch(/^Portrait of /)
            for (const part of title.split(' ')) expect(alt, file).not.toContain(part)
        }
    })
})

describe('nera new --starter <this repo> --variant sprechzeit', () => {
    it('lists the team in their order with their portraits, and shows a therapist\'s facts', () => {
        const list = elementByClass(readPublic(sites.site, 'team/index.html'), 'ul', 'cards')
        expect([...list.matchAll(/<a class="card__link" href="([^"]+)"/g)].map(([, href]) => href))
            .toEqual(['/team/mara.html', '/team/jonas.html', '/team/elif.html'])
        expect(list.match(/<picture>/g)).toHaveLength(3)
        expect(list).toContain('alt="Portrait of a smiling woman in a white shirt"')
        expect(readPublic(sites.site, 'team/mara.html')).toContain('<dt class="facts__label">Languages</dt>')
    })

    it('shows the practice\'s three rooms in the gallery', () => {
        const practice = readPublic(sites.site, 'practice.html')
        expect(practice.match(/<figure class="nera-image">/g)).toHaveLength(3)
        expect(practice).toContain('<figcaption class="nera-image__caption">Reception</figcaption>')
    })
})
