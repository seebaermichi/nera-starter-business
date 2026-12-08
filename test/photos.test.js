import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { tempDir } from '@nera-static/test-utils'
import { downscalePhotos } from '@nera-static/test-utils/photos'
import { LONG_EDGE, PHOTO_VARIANTS, variantFolders } from '../scripts/downscale-photos.js'

const ROOT = path.resolve(import.meta.dirname, '..')
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf-8'))

// The credits live next to the pictures, so `nera new` copies them into the site.
const CREDITS = 'CREDITS.md'

/** The pictures, credits and fixture originals of variant `id`. */
function photos(id) {
    const { source, target } = variantFolders(id)
    const entries = fs.readdirSync(target).filter((file) => !file.startsWith('.')).sort()
    const credits = fs.readFileSync(path.join(target, CREDITS), 'utf-8')
    return {
        dir: target,
        // The theme's fixture, the only source the script reads. Absent in CI,
        // where only this repo is checked out.
        originalsDir: source,
        hasOriginals: fs.existsSync(source),
        entries,
        images: entries.filter((file) => file !== CREDITS),
        credits,
        // File names relative to the folder: the table's first column.
        creditedFiles: [...credits.matchAll(/`([^`/\s]+\.jpg)`/g)].map((match) => match[1]),
    }
}

describe.each(PHOTO_VARIANTS)('sample photographs of %s', (id) => {
    const { dir, originalsDir, hasOriginals, entries, images, credits, creditedFiles } = photos(id)

    it('ships the fixture\'s six JPEGs and their credits, nothing else', () => {
        expect(entries).toEqual([...images, CREDITS].sort())
        expect(images).toHaveLength(6)
        expect(images.every((file) => file.endsWith('.jpg'))).toBe(true)
    })

    it.each(images)('%s has a long edge of at most 2400 px and no metadata', async (file) => {
        const meta = await sharp(path.join(dir, file)).metadata()
        expect(meta.format).toBe('jpeg')
        expect(Math.max(meta.width, meta.height)).toBeLessThanOrEqual(LONG_EDGE)
        expect(meta.exif).toBeUndefined()
        expect(meta.xmp).toBeUndefined()
        expect(meta.iptc).toBeUndefined()
        expect(meta.icc).toBeUndefined()
        expect(meta.orientation).toBeUndefined()
    })

    it('credits every file once, and only files that exist, by names relative to the folder', () => {
        expect([...creditedFiles].sort()).toEqual(images)
        // Inside a scaffolded site the starter's paths would point nowhere.
        expect(credits).not.toContain('variants/')
        expect(credits).not.toContain('theme/assets/images/')
    })

    it('says the files are downscaled copies under the Unsplash License', () => {
        expect(credits).toContain('https://unsplash.com/license')
        expect(credits).toContain('downscaled')
        expect(credits).not.toMatch(/unmodified originals/)
    })

    describe.runIf(hasOriginals)('against the fixture\'s originals', () => {
        it('has exactly the fixture\'s file names', () => {
            const originals = fs.readdirSync(originalsDir).filter((file) => file.endsWith('.jpg')).sort()
            expect(images).toEqual(originals)
        })

        it.each(images)('%s is no larger than its original and keeps its aspect ratio', async (file) => {
            const copy = path.join(dir, file)
            const original = path.join(originalsDir, file)
            const [a, b] = await Promise.all([sharp(copy).metadata(), sharp(original).metadata()])
            // Downscaling to the long edge exactly, or not at all.
            expect(Math.max(a.width, a.height)).toBe(Math.min(LONG_EDGE, Math.max(b.width, b.height)))
            expect(Math.abs(a.width / a.height - b.width / b.height)).toBeLessThan(0.01)
            expect(fs.statSync(copy).size).toBeLessThanOrEqual(fs.statSync(original).size)
        })
    })
})

describe('the team portraits of Sprechzeit', () => {
    it('are named samples to replace', () => {
        const { credits } = photos('sprechzeit')
        expect(credits).toContain('## The team portraits are samples to replace')
        expect(credits.match(/\| team portrait "/g)).toHaveLength(3)
    })
})

describe('scripts/downscale-photos.js', () => {
    // A re-run must never delete the credits that sit next to the pictures.
    it('replaces only JPEGs, removes stale ones and keeps CREDITS.md', async () => {
        const tmp = tempDir('business-downscale-')
        const source = path.join(tmp, 'originals')
        const target = path.join(tmp, 'images')
        fs.mkdirSync(source)
        fs.mkdirSync(target)
        await sharp({ create: { width: 3000, height: 1500, channels: 3, background: '#808080' } })
            .jpeg()
            .withExifMerge({ IFD0: { Copyright: 'someone' } })
            .toFile(path.join(source, 'kept.jpg'))
        fs.writeFileSync(path.join(target, CREDITS), '# Credits\n')
        fs.writeFileSync(path.join(target, 'stale.jpg'), 'old')

        const written = await downscalePhotos({ source, target, longEdge: LONG_EDGE })

        expect(written.map(({ file, width, height }) => [file, width, height]))
            .toEqual([['kept.jpg', LONG_EDGE, LONG_EDGE / 2]])
        expect(fs.readdirSync(target).sort()).toEqual([CREDITS, 'kept.jpg'])
        expect(fs.readFileSync(path.join(target, CREDITS), 'utf-8')).toBe('# Credits\n')
        const meta = await sharp(path.join(target, 'kept.jpg')).metadata()
        expect([meta.width, meta.height]).toEqual([LONG_EDGE, LONG_EDGE / 2])
        expect(meta.exif).toBeUndefined()
    })

    it('fails on a missing folder of originals', async () => {
        const tmp = tempDir('business-downscale-')
        const options = { source: path.join(tmp, 'missing'), target: path.join(tmp, 'images'), longEdge: LONG_EDGE }
        await expect(downscalePhotos(options)).rejects.toThrow(/no originals found/)
    })

    it('reads each variant\'s photographs from its theme\'s fixture', () => {
        expect(variantFolders('tresen')).toEqual({
            source: path.resolve(ROOT, '../nera-theme-tresen/test/site/theme/assets/images'),
            target: path.join(ROOT, 'variants/tresen/theme/assets/images'),
        })
    })

    it('is not part of the package', () => {
        expect(pkg.files).not.toContain('scripts')
        expect(pkg.dependencies.sharp).toBeUndefined()
        expect(pkg.devDependencies.sharp).toMatch(/^\^\d+\.\d+\.\d+$/)
    })
})

describe('LICENSE', () => {
    const license = fs.readFileSync(path.join(ROOT, 'LICENSE'), 'utf-8')

    it('is the MIT licence with a note that excludes the photographs', () => {
        expect(license).toMatch(/^MIT License\n/)
        expect(license).toContain('Unsplash License')
        for (const id of PHOTO_VARIANTS) expect(license).toContain(`\`variants/${id}/theme/assets/images/\``)
        expect(pkg.license).toBe('SEE LICENSE IN LICENSE')
    })
})
