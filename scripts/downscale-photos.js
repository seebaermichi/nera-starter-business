// Writes the sample photographs of the variants: downscaled copies of the
// originals in each theme's fixture (nera-theme-<id>/test/site), so the
// package stays small while plugin-images still gets its 2400 px width.
//
//     node scripts/downscale-photos.js [<variant id> ...]
//
// Without ids it runs every variant of PHOTO_VARIANTS. Re-runnable and
// deterministic: every run rewrites the JPEGs in
// variants/<id>/theme/assets/images/ from the originals and removes stale ones.
// Every other file there, above all CREDITS.md, is kept. Not part of the
// published package.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

// The long edge the copies get; config/images.yaml asks for at most 2400.
export const LONG_EDGE = 2400
const QUALITY = 82

const ROOT = path.resolve(import.meta.dirname, '..')

// The variants whose photographs come from a theme fixture. Plain keeps its
// own hero.jpg.
export const PHOTO_VARIANTS = ['werkbank', 'sprechzeit', 'tresen']

/** Where variant `id` reads its originals and writes its copies. */
export function variantFolders(id) {
    return {
        source: path.resolve(ROOT, `../nera-theme-${id}/test/site/theme/assets/images`),
        target: path.join(ROOT, 'variants', id, 'theme/assets/images'),
    }
}

/**
 * Writes a downscaled, metadata-free copy of every JPEG in `source` into
 * `target`, removes the JPEGs there that have no original, and keeps every
 * other file.
 *
 * @param {string} source folder with the originals
 * @param {string} target folder the copies go to (created if missing)
 * @returns {Promise<Array<{ file: string, width: number, height: number, size: number }>>}
 */
export async function downscale(source, target) {
    if (!fs.existsSync(source)) throw new Error(`No originals found at ${source}`)
    const originals = fs.readdirSync(source).filter((file) => file.endsWith('.jpg')).sort()

    fs.mkdirSync(target, { recursive: true })
    // Only stale JPEGs go; the credits and anything else next to them stay.
    for (const file of fs.readdirSync(target)) {
        if (file.endsWith('.jpg') && !originals.includes(file)) fs.rmSync(path.join(target, file))
    }

    const written = []
    for (const file of originals) {
        // sharp writes no metadata unless asked to, so EXIF, GPS and the ICC
        // profile are dropped; rotate() first bakes any EXIF orientation in.
        const { data, info } = await sharp(path.join(source, file))
            .rotate()
            .resize({
                width: LONG_EDGE,
                height: LONG_EDGE,
                fit: 'inside',
                withoutEnlargement: true,
            })
            .jpeg({ quality: QUALITY, mozjpeg: true })
            .toBuffer({ resolveWithObject: true })
        fs.writeFileSync(path.join(target, file), data)
        written.push({ file, width: info.width, height: info.height, size: data.length })
    }
    return written
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const ids = process.argv.slice(2)
    const unknown = ids.filter((id) => !PHOTO_VARIANTS.includes(id))
    if (unknown.length) {
        console.error(`Unknown variant: ${unknown.join(', ')} (known: ${PHOTO_VARIANTS.join(', ')})`)
        process.exit(1)
    }
    for (const id of ids.length ? ids : PHOTO_VARIANTS) {
        const { source, target } = variantFolders(id)
        let written
        try {
            written = await downscale(source, target)
        } catch (error) {
            console.error(error.message)
            process.exit(1)
        }
        for (const { file, width, height, size } of written) {
            console.log(`${file}  ${width} × ${height}  ${Math.round(size / 1024)} KB`)
        }
        const total = written.reduce((sum, { size }) => sum + size, 0)
        const megabytes = (total / 1024 / 1024).toFixed(1)
        console.log(`${written.length} files, ${megabytes} MB in ${path.relative(ROOT, target)}/`)
    }
}
