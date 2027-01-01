# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.1.3] - 2027-01-01

### Changed

-   `@nera-static/plugin-contact-form` ^2.1.0 (was ^2.0.0) and `@nera-static/plugin-images` ^1.1.1 (was ^1.1.0), the versions the current `@nera-static/theme-business` 3.2.0 declares as its peers. A new site already got them, because npm installs the newest version in the range.

## [2.1.2] - 2026-12-27

### Changed

-   The published contact-form template in `theme/views/vendor/plugin-contact-form/` is that of `@nera-static/plugin-contact-form` 2.1.0, so a new site can set `subject_field` in `config/contact-form.yaml` to let a form field supply the email's subject. Without that key the rendered form is the same as before.

## [2.1.1] - 2026-12-27

### Fixed

-   The profile link in `config/social-media-links.yaml` points to the placeholder `https://example.org/@your-name` instead of `https://example.com/@your-name`. The old one lay on the sample `origin`, so `nera check` (1.39.0 and later) reported it as a missing page of the site itself.

## [2.1.0] - 2026-12-22

### Added

-   `config/cms.yaml` in all four looks, the editing schema Nera Pro reads (format `version: 1`, Nera Pro 1.42.0 and later): one entry per page type the look's sample pages use, keyed by its layout (`pages/home.pug`, `pages/default.pug`, `pages/contact.pug`; in Werkbank, Sprechzeit and Tresen also `pages/list.pug` and `pages/gallery.pug`) or, for the stacks and the one-page sections, by its folder. Each has a label and, per field, a label, a help text where useful and a `type` where the value alone would mislead; `facts` and `cards` name their entries' keys.
-   `folder` in that file, where Nera Pro puts a new page: `projects` for a project in Werkbank, `team` for a page in Sprechzeit, `menu` for a page in Tresen. Plain has none.

Nera ignores the file: a site builds the same `public/` with and without it. A site made from an earlier version does not change: a starter has no update path.

## [2.0.0] - 2026-12-07

The starter has four looks: `nera new --starter business` asks "Which look?" in a terminal, and `--variant <id>` picks one (`plain`, `werkbank`, `sprechzeit`, `tresen`). Plain is the default and the bakery site of 1.x on `@nera-static/theme-business` 3. Requires `@nera-static/nera` 1.33.0 or later. A site made from an earlier version is not affected: a starter has no update path.

### Added

-   The look **Werkbank** (trades) on `@nera-static/theme-werkbank` ^1.0.1: the joinery "Holm & Sons" of the theme's fixture in English, with services, the workshop, four projects, opening hours, a contact form that asks about the job, a one-page section and two customer voices on the home page, and a `HomeAndConstructionBusiness` entity.
-   The look **Sprechzeit** (practices and consultancies) on `@nera-static/theme-sprechzeit` ^1.0.1: the physiotherapy practice "Linden Practice", with the practice, a first-visit page, a team of three, a contact form that asks about the complaint and the insurance, a one-page section and two principles on the home page, and a `MedicalBusiness` entity.
-   The look **Tresen** (cafés and restaurants) on `@nera-static/theme-tresen` ^1.0.1: the café "Café Lotte", with a menu of three menu-card pages, the room, opening hours, "Find us" with a contact form that asks how many guests, this week's dishes and three dates on the home page, and a `CafeOrCoffeeShop` entity.
-   Six sample photographs per new look in `theme/assets/images/`, downscaled copies (2400 px long edge, no metadata) of their theme fixture's Unsplash originals, with a `CREDITS.md` that `nera new` copies into the site and `.neraignore` keeps out of `public/`. They are not under the MIT licence (`LICENSE`, README "Picture credits"); Sprechzeit's team portraits are samples to replace.
-   `@nera-static/plugin-one-page` ^3.1.0 and `@nera-static/plugin-stacks` ^2.5.0 for every look, the `stack-group` seam and plugin-stacks' published template; Plain does not use them.
-   A `config/validate.yaml` per new look that exempts its one-page sources from `layout-missing`.
-   README: the four looks, `--variant`, German texts per look and the picture credits.

### Changed

-   **BREAKING**: a new site of the default look Plain gets `@nera-static/theme-business` ^3.0.0 (was ^2.0.0), whose default look "Plain" (black on white, one sans-serif, hairlines) replaces "Crust" (cream and rust, serif headings, dark bands). The pages, config and texts are those of 1.2.0.
-   **BREAKING**: the sample content, `config/app.yaml`, `navigation.yaml`, `contact-form.yaml` and `structured-data.yaml` live per look in `variants/<id>/`; only what all four looks share stays at the root. A site gets the same file names as before; `nera new` from `@nera-static/nera` older than 1.33.0 ignores `variants/` and gives an incomplete site.
-   `config/images.yaml` asks for the widths 480, 800, 1600 and 2400 px.
-   The package and starter description name the four looks.

### Migration from v1.x

A site scaffolded from 1.x is yours and does not change. `nera new --starter business`, also with `--yes` or in a script without a terminal, now gives Plain on theme-business 3: the same pages and texts as 1.x, in Plain instead of Crust. To get Crust's colours and its serif headings back, add Crust's token defaults to the new site's `config/theme.yaml`, as theme-business 3.0.0's own Migration section shows:

```yaml
tokens:
    color:
        bg: '#fbf2e3'
        surface: '#f1e0c3'
        text: '#3b2314'
        muted: '#6e4b2e'
        accent: '#a1400f'
        accent_text: '#fff'
        border: '#dcc6a3'
        focus: '#1c5f74'
    font:
        heading: "'Fraunces', 'Iowan Old Style', 'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif"
```

That brings back Crust's palette and fonts, not its dark bands and boxes. For Crust's full look, pin `"@nera-static/theme-business": "^2.1.0"` in the new site's `package.json` and run `npm install`, or scaffold from 1.2.0's tag, which is on theme-business 2: `npx @nera-static/nera new my-site --starter github:seebaermichi/nera-starter-business#v1.2.0`.

## [1.2.0] - 2026-12-03

A new site gets `@nera-static/theme-business` 2 and the current majors of the plugins. It looks and reads the same as one from 1.1.1. A site made from an earlier version is not affected: a starter has no update path (to move such a site to the new majors, follow the Migration sections of theme-business 2.0.0 and of the plugins named below).

### Changed

-   `@nera-static/theme-business` ^2.0.0 (was ^1.0.2), `@nera-static/plugin-contact-form` ^2.0.0 (was ^1.1.1), `@nera-static/plugin-social-media-links` ^3.0.0 (was ^2.3.0) and `@nera-static/plugin-structured-data` ^2.0.0 (was ^1.1.0). The other plugins are raised to their current releases: `plugin-images` ^1.1.0, `plugin-navigation` ^3.2.0, `plugin-sitemap` ^1.2.0.
-   The contact form's script comes from plugin-contact-form, which copies it to `public/_nera/contact-form.js` on every build: the form's template loads `/_nera/contact-form.js` (was `/js/contact-form.js`), so a site always runs the script of the plugin version it has installed. The comment in `config/contact-form.yaml` and the README name the new place.
-   The published templates in `theme/views/vendor/` are those of the plugin versions above (plugin-contact-form, plugin-navigation, plugin-social-media-links and plugin-structured-data changed, in formatting, comments and the script path; the rendered pages are otherwise the same).
-   Internal: `npm run lint` runs `nera-stan`, the tests use `@nera-static/test-utils`, and `npm test` runs the suite once (`npm run test:watch` watches). The README has a Development section.

### Removed

-   `theme/assets/js/contact-form.js`, the copy of plugin-contact-form 1.x's script.

## [1.1.1] - 2026-11-23

### Changed

-   A scaffolded site depends on `@nera-static/plugin-images` ^1.0.3 (was ^1.0.2).

## [1.1.0] - 2026-11-22

### Added

-   Schema.org structured data: a scaffolded site depends on `@nera-static/plugin-structured-data` ^1.1.0 and writes one JSON-LD block into the `<head>` of every page, describing the business as a `LocalBusiness` (name, address, phone, opening hours, image, price range) and the site as a `WebSite` in the site's language. `nera build --check` and `nera validate` stay without findings, also with every check rule promoted to error and with `--lang de`.
-   `config/structured-data.yaml`: the business's placeholder facts, the same as under `business:` in `config/app.yaml`, which the plugin does not read; no `entity.name`, so the entity and the `WebSite` are named after `name` in `config/app.yaml` and `nera new --name` renames both; `config/plugin-order.yaml` runs the plugin last, as its README asks.
-   `theme/views/partials/head-extra.pug` fills the theme's `head-extra` seam with the plugin's view; `theme/views/vendor/plugin-structured-data/` is its published template, unchanged.
-   README: a First steps item naming the values of `config/structured-data.yaml` to replace and keep in step with `business:`.

### Changed

-   The package and starter description mention the structured data.

## [1.0.1] - 2026-10-18

### Changed

-   A scaffolded site now depends on `@nera-static/theme-business` ^1.0.2 (was ^1.0.1), the version the starter's tests run on.

## [1.0.0] - 2026-10-18

### Added

-   First release: the `business` starter for `nera new --starter business`. Requires `@nera-static/nera` 1.11.0 or later. A small-business site on `@nera-static/theme-business` with one small script for the contact form and no third-party requests; a scaffolded site passes `nera build --check` and `nera validate` with no findings, also with every check rule promoted to error and with `--lang de`.
-   Dependencies merged into the site: `@nera-static/theme-business` ^1.0.1 and the plugins `plugin-contact-form` ^1.1.1, `plugin-images` ^1.0.2, `plugin-navigation` ^3.1.1, `plugin-social-media-links` ^2.3.0 and `plugin-sitemap` ^1.1.0.
-   `config/app.yaml`: `lang`, `name`, `robots`, `theme: business`, `origin: https://example.com` with a comment to replace it before deploying (the sitemap needs it), the business's facts under `business:` (address, phone, opening hours, a holiday note; no `email`, the contact form takes its place) marked as placeholders, and `translations.en` with `language_name` and every theme, footer-link, opening-hours and plugin text, so `--lang` copies them into a new entry to translate.
-   `config/theme.yaml` (`footer_links` to the imprint and privacy pages), `contact-form.yaml` (name, email, message and a privacy checkbox, every text a translation key, a placeholder recipient), `navigation.yaml`, `images.yaml` and `social-media-links.yaml` (no `target="_blank"`, one placeholder link).
-   `theme/views/partials/`: the theme's seams filled with the plugins' output: `hero-media`, `card-media`, `contact-form`, `nav-main` and `footer-extra`.
-   `theme/views/vendor/`: the published templates of plugin-contact-form, plugin-images, plugin-navigation and plugin-social-media-links (without `fontawesome-cdn-link.pug`, which loads a CDN), unchanged.
-   `theme/assets/js/contact-form.js`: the client script plugin-contact-form 1.1.1 publishes; it opens the visitor's own mail program, nothing is sent by the site.
-   `pages/index.md` (home with the hero and three service cards), `about.md`, `services.md`, `opening-hours.md` and `contact.md` (the form, the address and the opening hours); `theme/assets/images/hero.jpg` for the hero.
-   `theme/assets/favicon.ico`: a small grey placeholder icon, built to `public/favicon.ico` so a browser's default request finds a file; the README's First steps say to replace it.
-   `pages/imprint.md` and `pages/privacy.md`: clearly marked placeholders citing § 5 DDG and the TDDDG, to be replaced by the site owner's own legal texts.
