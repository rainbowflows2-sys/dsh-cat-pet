// Copies ../client.js into ./pet-client.js so the Electron page can load it as a plain script.
import { copyFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const here = path.dirname(fileURLToPath(import.meta.url))
const src = path.join(here, '..', 'client.js')
const dst = path.join(here, 'pet-client.js')
if (!existsSync(src)) {
  console.error('client.js not found at', src)
  process.exit(1)
}
copyFileSync(src, dst)
console.log('staged', dst)
