// The look Werkbank (variants/werkbank/, theme-werkbank): the joinery of the
// theme's fixture, scaffolded with `nera new --variant werkbank` (plan D5).
// The checks every look shares are variantSuite's; this file holds the
// look's facts and what only Werkbank has.
import { describe, expect, it } from 'vitest'
import { elementByClass, readPublic } from '@nera-static/test-utils'
import { variantSuite } from './helpers.js'

const sites = variantSuite({
    id: 'werkbank',
    label: 'Werkbank',
    description: 'Trades',
    audience: 'trades',
    // A name other than the look's own "Holm & Sons", with an `&` that YAML
    // and HTML must escape.
    newName: 'Becker Joinery & Co',
    ownName: /Holm|Sons/,
    // The rendered pages: the fixture's English pages plus the shared legal ones.
    pages: [
        'index.html', 'services.html', 'about.html', 'opening-hours.html', 'contact.html',
        'projects/index.html', 'projects/oak-stairs.html', 'projects/wall-shelving.html',
        'projects/library.html', 'projects/window-bench.html', 'imprint.html', 'privacy.html',
    ],
    // Sources merged into other pages rather than rendered: plugin-one-page's
    // section and plugin-stacks' stacks.
    merged: ['sections/in-the-workshop.md', 'stacks/voice-1.md', 'stacks/voice-2.md'],
    onePageDir: 'sections',
    openingDays: { 'Mon–Thu': 'Mo-Th', Fri: 'Fr' },
    schemaDays: {
        'Mon–Thu': ['Monday', 'Tuesday', 'Wednesday', 'Thursday'],
        Fri: ['Friday'],
    },
    form: {
        asks: 'what the job is about and how to reply',
        fields: [
            ['name', 'text'], ['email', 'email'], ['job', 'select'], ['reply_by', 'radio'],
            ['message', 'textarea'], ['privacy', 'checkbox'],
        ],
    },
    entity: { type: 'HomeAndConstructionBusiness', image: '/images/adam-patterson-v13x0qU4afA-unsplash.jpg' },
    // Werkbank alone shows the phone in the header.
    phone: { header: true, link: '<a class="site-header__phone" href="tel:+493411234567">+49 341 1234567</a>' },
    home: {
        heroAlt: 'A joiner\'s workshop with workbenches, tools and timber',
        facts: ['Master workshop since: 1998', 'Joiners: 7', 'We travel: 60 km', 'Guarantee: 5 years'],
        section: /<section>\s*<a id="in-the-workshop"><\/a>\s*<h2>In the workshop this month<\/h2>/,
        cards: 6,
        stacks: ['Family R., Plagwitz', 'Café owner, Südvorstadt'],
    },
    contact: {
        renders: 'the job select and the reply radios',
        labels: ['What is it about?', 'Built-in furniture', 'Reply by'],
    },
    german: {
        days: 'Mo–Do',
        note: 'Aufmaß vor Ort nach Vereinbarung.',
        labels: ['Ihr Name', 'Worum geht es?', 'Einbaumöbel', 'Antwort per', 'Nachricht senden'],
        english: /Your name|Send message|privacy notice|What is it about\?|Built-in furniture/,
    },
})

describe('nera new --starter <this repo> --variant werkbank', () => {
    it('lists the projects in their order, and shows a project\'s facts', () => {
        const list = elementByClass(readPublic(sites.site, 'projects/index.html'), 'ul', 'cards')
        expect([...list.matchAll(/<a class="card__link" href="([^"]+)"/g)].map(([, href]) => href)).toEqual([
            '/projects/oak-stairs.html', '/projects/wall-shelving.html',
            '/projects/library.html', '/projects/window-bench.html',
        ])
        expect(readPublic(sites.site, 'projects/oak-stairs.html')).toContain('<dt class="facts__label">Timber</dt>')
    })
})
