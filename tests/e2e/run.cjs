// Lance tous les tests de bout en bout (chacun dans son processus). Prérequis : `pnpm build:apps`.
const { spawnSync } = require('child_process')
const fs = require('fs')
const path = require('path')

if (!fs.existsSync(path.join(__dirname, '..', '..', 'out', 'mobile', 'index.html'))) {
  console.error('Build absente : lancez d\'abord `pnpm build:apps`.')
  process.exit(1)
}
let failed = 0
for (const f of ['phone.cjs', 'editor.cjs']) {
  const r = spawnSync(process.execPath, [path.join(__dirname, f)], { stdio: 'inherit', timeout: 180_000 })
  if (r.status !== 0) failed++
}
process.exit(failed ? 1 : 0)
