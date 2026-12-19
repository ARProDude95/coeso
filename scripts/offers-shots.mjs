/* Regenerate the Offers Board screenshots and their metadata from full-width
   captures.

     offers-src/board.{png,webp,jpg}          -> public/offers-board/board.webp
     offers-src/members-only.*                -> public/offers-board/members-only.webp
     offers-src/offer.*                       -> public/offers-board/offer.webp
     offers-src/compare.*                     -> public/offers-board/compare.webp
     offers-src/results.*                     -> public/offers-board/results.webp
     offers-src/control-room.*                -> public/offers-board/control-room.webp

   Run `npm run shots:offers`. For every capture it writes the native-width
   WebP plus the 480w/768w variants, then rewrites
   src/lib/offers-shots.json, which is where the page gets each shot's width,
   height and available widths. Nothing in the app hard-codes a pixel size, so
   a wider capture is picked up by the intrinsic width/height attributes, the
   srcset and the sizes hint at once.

   The captures themselves stay out of public/ so they are never shipped. */

import { readdir, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'

import sharp from 'sharp'

const ROOT = path.resolve(import.meta.dirname, '..')
const SRC_DIR = process.env.OFFERS_SRC_DIR
  ? path.resolve(process.env.OFFERS_SRC_DIR)
  : path.join(ROOT, 'offers-src')
const OUT_DIR = process.env.OFFERS_OUT_DIR
  ? path.resolve(process.env.OFFERS_OUT_DIR)
  : path.join(ROOT, 'public', 'offers-board')
const JSON_PATH = process.env.OFFERS_JSON_PATH
  ? path.resolve(process.env.OFFERS_JSON_PATH)
  : path.join(ROOT, 'src', 'lib', 'offers-shots.json')

const NAMES = [
  'board',
  'members-only',
  'offer',
  'compare',
  'results',
  'control-room',
]
const VARIANTS = [480, 768]
const EXTENSIONS = ['.png', '.webp', '.jpg', '.jpeg']

/* Below this the app's own nav is cut off by the capture, which is the whole
   reason for regenerating from a wider source. */
const MIN_WIDTH = 1440

const QUALITY = 82

async function findSource(dir, name) {
  const entries = await readdir(dir)
  const match = entries.find((file) => {
    const ext = path.extname(file).toLowerCase()
    return EXTENSIONS.includes(ext) && path.basename(file, ext) === name
  })
  return match ? path.join(dir, match) : null
}

async function main() {
  const found = []
  const missing = []

  for (const name of NAMES) {
    const file = await findSource(SRC_DIR, name).catch(() => null)
    if (file) found.push({ name, file })
    else missing.push(name)
  }

  if (missing.length) {
    console.error(
      `Missing capture${missing.length > 1 ? 's' : ''} in ${path.relative(ROOT, SRC_DIR)}: ${missing.join(', ')}\n` +
        `Expected ${NAMES.map((n) => `${n}.png`).join(', ')} (png, webp or jpg).`,
    )
    console.error('Nothing was written and offers-shots.json is unchanged.')
    process.exit(1)
  }

  /* Read every capture first: one unreadable file should not leave the output
     half-regenerated. */
  const measured = []
  for (const { name, file } of found) {
    const meta = await sharp(file).metadata()
    if (!meta.width || !meta.height) {
      console.error(`${path.basename(file)}: could not read its dimensions.`)
      process.exit(1)
    }
    if (meta.width < MIN_WIDTH) {
      console.warn(
        `warning: ${path.basename(file)} is ${meta.width}px wide (under ${MIN_WIDTH}px) — ` +
          `the app nav may still be clipped.`,
      )
    }
    measured.push({ name, file, width: meta.width, height: meta.height })
  }

  const data = {}
  for (const shot of measured) {
    const out = path.join(OUT_DIR, `${shot.name}.webp`)
    await sharp(shot.file)
      .rotate()
      .webp({ quality: QUALITY, effort: 5 })
      .toFile(out)

    const variants = []
    for (const width of VARIANTS) {
      if (width >= shot.width * 0.95) continue
      await sharp(shot.file)
        .rotate()
        .resize({ width, withoutEnlargement: true })
        .webp({ quality: QUALITY, effort: 5 })
        .toFile(path.join(OUT_DIR, `${shot.name}-${width}w.webp`))
      variants.push(width)
    }

    data[shot.name] = { width: shot.width, height: shot.height, variants }

    const { size } = await stat(out)
    console.log(
      `${shot.name.padEnd(14)} ${path.basename(shot.file).padEnd(20)} ` +
        `${shot.width}×${shot.height}  ${Math.round(size / 1024)}kB  ` +
        `variants: ${variants.length ? variants.join(', ') : 'none'}`,
    )
  }

  await writeFile(JSON_PATH, `${JSON.stringify(data, null, 2)}\n`)
  console.log(`\nwrote ${path.relative(ROOT, JSON_PATH)}`)
}

await main()
