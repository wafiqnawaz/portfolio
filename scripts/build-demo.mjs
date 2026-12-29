// Only this explicit review build includes fictional evidence.
import { build } from 'vite'
import { cp } from 'node:fs/promises'

await build({ mode: 'demo', build: { outDir: 'dist-demo' } })
await cp('specimens', 'dist-demo/specimens', { recursive: true })
