/**
 * Renders the Art page's carved wooden frames (src/lib/frames) to WebP
 * pictures in public/frames, and notes what each was drawn from in
 * src/lib/frames/manifest.json, so a test can tell when a picture is stale.
 *
 *   npm run frames                    # render every frame
 *   npm run frames -- oak oval        # render only these
 *   npm run frames -- --check         # change nothing; fail if a picture is missing or stale
 *   npm run frames -- --svg           # also write each frame's SVG beside it, to look at
 *
 * docs/frames.md has the whole story.
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs"
import path from "node:path"
import sharp from "sharp"

import { FRAME_NAMES, FRAMES_DIR, frameSize, frameSvg, type FrameName } from "@/lib/frames"
import { averageColour, MANIFEST_PATH, svgHash, type Manifest } from "@/lib/frames/manifest"

const ROOT = path.resolve(__dirname, "..")
const args = process.argv.slice(2)
const check = args.includes("--check")
const keepSvg = args.includes("--svg")
const named = args.filter((arg) => !arg.startsWith("--"))

for (const name of named) {
  if (!FRAME_NAMES.includes(name as FrameName)) {
    console.error(`No frame called "${name}". The frames: ${FRAME_NAMES.join(", ")}.`)
    process.exit(1)
  }
}

const manifestFile = path.join(ROOT, MANIFEST_PATH)
const manifest: Manifest = existsSync(manifestFile) ? JSON.parse(readFileSync(manifestFile, "utf8")) : {}

async function main() {
  const dir = path.join(ROOT, FRAMES_DIR)
  mkdirSync(dir, { recursive: true })
  const stale: string[] = []
  const changedWood: string[] = []
  for (const name of named.length ? (named as FrameName[]) : FRAME_NAMES) {
    const svg = frameSvg(name)
    const hash = svgHash(svg)
    const file = path.join(dir, `${name}.webp`)
    if (check) {
      if (manifest[name]?.hash !== hash || !existsSync(file)) stale.push(name)
      continue
    }
    const started = Date.now()
    const { width, height, size } = await sharp(Buffer.from(svg)).webp({ quality: 90, effort: 6 }).toFile(file)
    const want = frameSize(name)
    if (width !== want.width || height !== want.height) throw new Error(`${name} rendered at ${width} by ${height}, not ${want.width} by ${want.height}`)
    if (keepSvg) writeFileSync(path.join(dir, `${name}.svg`), svg)
    const wood = averageColour(await sharp(file).ensureAlpha().raw().toBuffer())
    if (manifest[name]?.wood && manifest[name].wood !== wood) changedWood.push(`${name}: --wood: ${wood};`)
    manifest[name] = { hash, width, height, bytes: size, wood }
    console.log(`${name.padEnd(10)} ${width} by ${height}, ${(size / 1024).toFixed(1)} KB, ${wood}, in ${Date.now() - started} ms`)
  }
  if (check) {
    if (stale.length) {
      console.error(`Stale or missing: ${stale.join(", ")}. Run npm run frames.`)
      process.exit(1)
    }
    console.log("Every frame's picture is up to date.")
    return
  }
  const sorted = Object.fromEntries(Object.entries(manifest).filter(([name]) => FRAME_NAMES.includes(name as FrameName)).sort(([a], [b]) => a.localeCompare(b)))
  writeFileSync(manifestFile, JSON.stringify(sorted, null, 2) + "\n")
  if (changedWood.length) console.log(`\nA frame's colour has moved: set it in site-pages.css ("The frames"), under the carving:\n  ${changedWood.join("\n  ")}`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
