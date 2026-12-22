# @nera-static/starter-business

[![Test](https://github.com/seebaermichi/nera-starter-business/actions/workflows/test.yml/badge.svg)](https://github.com/seebaermichi/nera-starter-business/actions/workflows/test.yml)
[![npm version](https://img.shields.io/npm/v/@nera-static/starter-business)](https://www.npmjs.com/package/@nera-static/starter-business)

📖 **Documentation:** [nera.js.org](https://nera.js.org)

A ready-to-edit site for a small business, built with the
[Nera](https://github.com/seebaermichi/nera) static site generator, in four
looks: Plain for shops and studios, Werkbank for trades, Sprechzeit for
practices and consultancies, Tresen for cafés and restaurants. Each look
brings its own theme and sample content; all four have opening hours, a
contact form, navigation, responsive images, social links, a sitemap,
schema.org structured data and imprint and privacy placeholders. One small
script for the contact form, no third-party requests; a fresh site passes
`nera build --check` and `nera validate` without a single finding.

## Usage

```bash
npx @nera-static/nera new my-site --starter business
npx @nera-static/nera new my-site --starter business --variant werkbank
npx @nera-static/nera new my-site --starter business --variant tresen --name "Café Lotte" --lang de
```

In a terminal, `nera new` asks "Which look?" when `--variant` is not given.
Without a terminal, and with `--yes`, it takes Plain. `--name` and `--lang`
set `name` and `lang` in `config/app.yaml`; a new language gets a copy of the
English `translations:` entry to translate.

## What you get

Every look:

- `pages/imprint.md`, `pages/privacy.md`: **placeholders, not legal texts**
- `config/app.yaml`: name, language, the look's `theme:`, `origin`, the
  business's facts (`business:` address, phone, opening hours) and the theme
  and plugin texts
- `config/theme.yaml` (the footer's legal links), `contact-form.yaml`,
  `navigation.yaml`, `images.yaml` (widths up to 2400 px),
  `social-media-links.yaml`
- `config/structured-data.yaml`: the business as a schema.org entity of the
  look's type, written as JSON-LD into the `<head>` of every page;
  `config/plugin-order.yaml` runs that plugin last
- `theme/views/partials/`: the themes' seams, filled with the plugins' output
- `theme/views/vendor/`: the plugins' published templates
- the contact form's script, which opens the visitor's own mail program (the
  form has no backend): plugin-contact-form writes it to
  `/_nera/contact-form.js` on every build, and its template loads it from there
- plugins: contact-form, images, navigation, one-page, social-media-links,
  sitemap, stacks, structured-data (Plain does not use one-page and stacks;
  they do nothing there)

Per look:

- the sample pages in `pages/`
- the pictures in `theme/assets/images/`: Plain's generated `hero.jpg`, or
  six photographs with their `CREDITS.md` (see [Picture credits](#picture-credits));
  `.neraignore` keeps `CREDITS.md` out of `public/`
- `config/validate.yaml` (Werkbank, Sprechzeit, Tresen): the one-page sources
  in `pages/sections/` or `pages/home/` have no layout on purpose
- `config/cms.yaml`: the editing schema for Nera Pro (format `version: 1`;
  labels, help texts and field types per page type, including a page's
  `facts` and `cards`, and, except in Plain, the folder a new page goes
  to); Nera ignores it

## The four looks

| `--variant` | Look | For | Theme | Sample site | Structured data |
|---|---|---|---|---|---|
| `plain` (default) | Plain | shops and studios | [`theme-business`](https://www.npmjs.com/package/@nera-static/theme-business) 3.x | the bakery "Brot & Zeit" | `LocalBusiness` |
| `werkbank` | Werkbank | trades | [`theme-werkbank`](https://www.npmjs.com/package/@nera-static/theme-werkbank) | the joinery "Holm & Sons" | `HomeAndConstructionBusiness` |
| `sprechzeit` | Sprechzeit | practices and consultancies | [`theme-sprechzeit`](https://www.npmjs.com/package/@nera-static/theme-sprechzeit) | the physiotherapy practice "Linden Practice" | `MedicalBusiness` |
| `tresen` | Tresen | cafés and restaurants | [`theme-tresen`](https://www.npmjs.com/package/@nera-static/theme-tresen) | the café "Café Lotte" | `CafeOrCoffeeShop` |

A site gets the theme of its look and none of the others.

- **Plain**: home with a hero picture and three service cards, about,
  services, opening hours and contact. Black on white, one sans-serif, no
  colour.
- **Werkbank**: home with a hero photograph, facts, a section from the
  workshop, service cards and two customer voices; services, the workshop,
  four projects with their facts, opening hours and contact. The phone number
  stands in the header of every page.
- **Sprechzeit**: home with a hero photograph, facts, what the practice
  treats, a section on its back class and two principles; the practice, your
  first visit, the team with three portraits, and contact. Quiet and light,
  with a petrol accent.
- **Tresen**: home with a hero photograph, facts, the menu's cards, this
  week's dishes and three dates; the menu (breakfast, lunch, cake and coffee
  as menu-card tables), the room, opening hours and "Find us". Bodoni
  italics on blush.

Werkbank, Sprechzeit and Tresen use plugin-one-page for the home page's
section and plugin-stacks for its stack group, and their contact forms ask a
question of their own (the job, the complaint and the insurance, the number
of guests).

## Picture credits

The photographs of Werkbank, Sprechzeit and Tresen are **not** under the MIT
licence of this package. They are photographs from
[Unsplash](https://unsplash.com), the same as in their themes' fixture
sites, used under the [Unsplash License](https://unsplash.com/license) and
downscaled to a long edge of at most 2400 px without metadata. The `CREDITS.md` next to them
(`variants/<look>/theme/assets/images/CREDITS.md`, in a site
`theme/assets/images/CREDITS.md`) names each photographer and links each
photo. Plain's `hero.jpg` is a generated picture with no photographer, under
the MIT licence.

Sprechzeit's three team portraits show recognisable people under invented
names: the licence covers the photographs, not the rights of the people in
them. They are samples to replace with portraits of your own team, taken with
their consent. Replace every sample photograph with your own before you
publish the site as yours.

## German texts for `--lang de`

Replace the copied `de:` entry in `config/app.yaml` with the one of your look.

### Plain

```yaml
    de:
        language_name: Deutsch
        Skip to content: Zum Inhalt springen
        Main navigation: Hauptnavigation
        Language: Sprache
        Legal: Rechtliches
        Opening hours: Öffnungszeiten
        Closed: Geschlossen
        Contact details: Kontakt
        Phone: Telefon
        Email: E-Mail
        Imprint: Impressum
        Privacy: Datenschutz
        Mon–Fri: Mo–Fr
        Sat: Sa
        Sun: So
        Closed on public holidays.: An Feiertagen geschlossen.
        Navigation: Navigation
        Message from the website: Nachricht über die Website
        Send message: Nachricht senden
        Please fill in all required fields.: Bitte füllen Sie alle Pflichtfelder aus.
        Please enter a valid email address.: Bitte geben Sie eine gültige E-Mail-Adresse an.
        'Yes': Ja
        'No': Nein
        Your name: Ihr Name
        Your email: Ihre E-Mail-Adresse
        Message: Nachricht
        I have read the privacy notice: Ich habe die Datenschutzerklärung gelesen
        contact_intro: Wir antworten innerhalb eines Werktags. In dringenden Fällen rufen Sie uns bitte an.
        contact_consent: 'Beim Senden öffnet sich Ihr eigenes E-Mail-Programm; diese Website versendet nichts. Mehr dazu in der <a href="/privacy.html">Datenschutzerklärung</a>.'
```

### Werkbank

```yaml
    de:
        language_name: Deutsch
        Skip to content: Zum Inhalt springen
        Main navigation: Hauptnavigation
        Language: Sprache
        Legal: Rechtliches
        Opening hours: Öffnungszeiten
        Closed: Geschlossen
        Contact details: Kontakt
        Phone: Telefon
        Email: E-Mail
        Imprint: Impressum
        Privacy: Datenschutz
        Mon–Thu: Mo–Do
        Fri: Fr
        Sat–Sun: Sa–So
        Site visits by appointment.: Aufmaß vor Ort nach Vereinbarung.
        Navigation: Navigation
        Message from the website: Nachricht über die Website
        Send message: Nachricht senden
        Please fill in all required fields.: Bitte füllen Sie alle Pflichtfelder aus.
        Please enter a valid email address.: Bitte geben Sie eine gültige E-Mail-Adresse an.
        'Yes': Ja
        'No': Nein
        Your name: Ihr Name
        Your email: Ihre E-Mail-Adresse
        What is it about?: Worum geht es?
        Stairs: Treppe
        Kitchen: Küche
        Built-in furniture: Einbaumöbel
        Repair: Reparatur
        Reply by: Antwort per
        Message: Nachricht
        I have read the privacy notice: Ich habe die Datenschutzerklärung gelesen
        contact_intro: Erzählen Sie uns, was Sie vorhaben. Wir rufen innerhalb von zwei Werktagen zurück.
        contact_consent: 'Beim Senden öffnet sich Ihr eigenes E-Mail-Programm; diese Website versendet nichts. Mehr dazu in der <a href="/privacy.html">Datenschutzerklärung</a>.'
```

### Sprechzeit

```yaml
    de:
        language_name: Deutsch
        Skip to content: Zum Inhalt springen
        Main navigation: Hauptnavigation
        Language: Sprache
        Legal: Rechtliches
        Opening hours: Sprechzeiten
        Closed: Geschlossen
        Contact details: Kontakt
        Phone: Telefon
        Email: E-Mail
        Imprint: Impressum
        Privacy: Datenschutz
        Mon–Thu: Mo–Do
        Fri: Fr
        Sat–Sun: Sa–So
        Appointments only.: Nur nach Terminvereinbarung.
        Navigation: Navigation
        Message from the website: Nachricht über die Website
        Send message: Nachricht senden
        Please fill in all required fields.: Bitte füllen Sie alle Pflichtfelder aus.
        Please enter a valid email address.: Bitte geben Sie eine gültige E-Mail-Adresse an.
        'Yes': Ja
        'No': Nein
        Your name: Ihr Name
        Your email: Ihre E-Mail-Adresse
        What is it about?: Worum geht es?
        Back and neck: Rücken und Nacken
        Sports injury: Sportverletzung
        After surgery: Nach einer Operation
        Head and jaw: Kopf und Kiefer
        Insurance: Versicherung
        Public: Gesetzlich
        Private: Privat
        Message: Nachricht
        I have read the privacy notice: Ich habe die Datenschutzerklärung gelesen
        contact_intro: Wir antworten werktags, meist noch am selben Tag.
        contact_consent: 'Beim Senden öffnet sich Ihr eigenes E-Mail-Programm; diese Website versendet nichts. Mehr dazu in der <a href="/privacy.html">Datenschutzerklärung</a>.'
```

### Tresen

```yaml
    de:
        language_name: Deutsch
        Skip to content: Zum Inhalt springen
        Main navigation: Hauptnavigation
        Language: Sprache
        Legal: Rechtliches
        Opening hours: Öffnungszeiten
        Closed: Geschlossen
        Contact details: Kontakt
        Phone: Telefon
        Email: E-Mail
        Imprint: Impressum
        Privacy: Datenschutz
        Tue–Fri: Di–Fr
        Sat–Sun: Sa–So
        Mon: Mo
        Kitchen until 3 pm.: Küche bis 15 Uhr.
        Navigation: Navigation
        Message from the website: Nachricht über die Website
        Send message: Nachricht senden
        Please fill in all required fields.: Bitte füllen Sie alle Pflichtfelder aus.
        Please enter a valid email address.: Bitte geben Sie eine gültige E-Mail-Adresse an.
        'Yes': Ja
        'No': Nein
        Your name: Ihr Name
        Your email: Ihre E-Mail-Adresse
        How many are you?: Wie viele sind Sie?
        Reply by: Antwort per
        Message: Nachricht
        I have read the privacy notice: Ich habe die Datenschutzerklärung gelesen
        contact_intro: Für Tische ab sechs Personen oder einen Kuchen auf Bestellung. Wir antworten bis zum Abend.
        contact_consent: 'Beim Senden öffnet sich Ihr eigenes E-Mail-Programm; diese Website versendet nichts. Mehr dazu in der <a href="/privacy.html">Datenschutzerklärung</a>.'
```

The pages' own texts stay English: translate them in `pages/`.

## Development

```bash
npx vitest run   # scaffolds sites of every look from this repo and builds them with the real CLI
npm run lint     # nera-stan: code, Pug and structure
node scripts/downscale-photos.js   # rewrites the looks' photographs from the themes' fixtures
```

The shared files sit at the root, each look's own in `variants/<id>/`;
`nera new` lays the look's over the shared ones. The published templates in
`theme/views/vendor/` are the installed plugins' own, unedited; a test fails
when a plugin update changes one, until it is published again
(`npx nera-<name> --force`). `scripts/downscale-photos.js` reads the
originals from the sibling theme repos (`../nera-theme-<id>/test/site`) and
is not in the package.

## Requirements

- `@nera-static/nera` 1.33.0 or later, the first that knows a starter's
  looks (`--variant` and the "Which look?" question); an older one ignores
  `variants/` and gives an incomplete site
- `@nera-static/core` 4.15.0 or later (the themes' floor; a fresh install
  brings the newest)
- Node.js `>=22.12.0` (its bundled npm 10.9 or later)

## License

MIT, except the photographs of Werkbank, Sprechzeit and Tresen (see
[Picture credits](#picture-credits)).

## First steps

After `nera new` the files are yours: a starter has no update path. Each
file named in steps 1 to 6 marks its placeholders as such.

1. Replace `origin: https://example.com` in `config/app.yaml` with your
   site's real address. The sitemap and the structured data's URLs are
   built from it.
2. Replace the business's facts under `business:` in `config/app.yaml`:
   street, postal code, city, country, phone and opening hours. A row's
   `days` and the `hours_note` are translation keys: add new ones to
   `translations:`.
3. Replace the same facts in `config/structured-data.yaml`, which does not
   read `business:`: `type` (the look's schema.org type, or a subtype the
   comment there names), `address`, `telephone`, `opening_hours`, `image`
   and, where it is set, `priceRange`. The business's name is `name` in
   `config/app.yaml`.
   Keep them in step with `business:`, so the page and its structured data
   say the same.
4. Replace `recipient: hello@example.com` in `config/contact-form.yaml` with
   the address the contact form writes to.
5. Replace the social link in `config/social-media-links.yaml`.
6. Replace `pages/imprint.md` and `pages/privacy.md` with your own legal texts.
7. Replace the sample copy of the pages, the pictures in
   `theme/assets/images/` and the grey placeholder icon
   `theme/assets/favicon.ico` with your own. A look's sample photographs are
   not your work: `theme/assets/images/CREDITS.md` names who took each one;
   delete it with the last of them. Team portraits show real people: replace
   them with your own team's.
