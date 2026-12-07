// What the tests of every look share: where the starter's files sit, and the
// translation keys a look's config/app.yaml must cover.
import fs from 'node:fs'
import path from 'node:path'
import { listFiles } from '@nera-static/test-utils'

export const ROOT = path.resolve(import.meta.dirname, '..')

// What `nera new --starter` copies into a site (nera-cli/src/starter.js).
export const STARTER_ENTRIES = ['pages', 'config', 'theme', 'assets', 'plugins', '.neraignore']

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
