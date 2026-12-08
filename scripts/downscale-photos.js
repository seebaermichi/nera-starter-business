// Writes the sample photographs of the variants: downscaled copies of the
// originals in each theme's fixture (nera-theme-<id>/test/site), so the
// package stays small while plugin-images still gets its 2400 px width.
//
//     node scripts/downscale-photos.js [<variant id> ...]
//
// Without ids it runs every variant of PHOTO_VARIANTS. The image work is
// downscalePhotos from @nera-static/test-utils/photos: re-runnable and
// deterministic, every run rewrites the JPEGs in
// variants/<id>/theme/assets/images/ from the originals and removes stale ones.
// Every other file there, above all CREDITS.md, is kept. Not part of the
// published package.
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { downscalePhotos } from '@nera-static/test-utils/photos'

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
            written = await downscalePhotos({ source, target, longEdge: LONG_EDGE, quality: QUALITY })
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
