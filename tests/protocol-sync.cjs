// Le protocole existe en deux exemplaires : src/shared/protocol.ts (applications) et
// desktop/src/protocol.cjs (Hub). Ce test échoue dès qu'ils divergent.
const assert = require('assert')
const fs = require('fs')
const path = require('path')
const ts = require('typescript')

const ROOT = path.join(__dirname, '..')
const source = fs.readFileSync(path.join(ROOT, 'src/shared/protocol.ts'), 'utf8')
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } })
const app = {}
new Function('exports', 'require', outputText)(app, () => ({}))
const hub = require(path.join(ROOT, 'desktop/src/protocol.cjs'))

assert.deepEqual(app.BTN, hub.BTN, 'masques des boutons')
assert.equal(app.DEFAULT_PORT, hub.DEFAULT_PORT, 'port par défaut')
assert.equal(app.PROTOCOL_VERSION, hub.PROTOCOL_VERSION, 'version du protocole')
assert.deepEqual(app.neutralState(), hub.neutralState(), 'état neutre')
// L'état envoyé par le téléphone doit passer tel quel le nettoyage du Hub
const s = { b: hub.BTN.A | hub.BTN.LB, lx: 0.5, ly: -0.25, rx: 1, ry: -1, lt: 0.125, rt: 1 }
const { t, ...sent } = app.stateMessage(s)
assert.equal(t, 's')
assert.deepEqual(hub.sanitizeState(sent), s, 'état transmis sans perte')
console.log('Protocole : application et Hub alignés')
