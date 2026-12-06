// Outils des tests de bout en bout : vrai serveur PocketPad Hub (servant la build `out/`)
// et Chromium sans interface piloté par le protocole DevTools (touchers multipoints, captures).
const { spawn, execFileSync } = require('child_process')
const assert = require('assert')
const fs = require('fs')
const http = require('http')
const os = require('os')
const path = require('path')
const WebSocket = require('ws')

const ROOT = path.join(__dirname, '..', '..')
const { createHubServer } = require(path.join(ROOT, 'desktop/src/server.cjs'))
const { BTN } = require(path.join(ROOT, 'desktop/src/protocol.cjs'))

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** Attend qu'une condition soit vraie (les délais réseau varient d'une machine à l'autre). */
async function waitFor(fn, label, timeout = 4000) {
  const end = Date.now() + timeout
  let last
  while (Date.now() < end) {
    try {
      if ((last = await fn())) return last
    } catch (e) {
      last = e
    }
    await sleep(40)
  }
  throw new Error(`${label} (délai dépassé${last instanceof Error ? ` : ${last.message}` : ''})`)
}

/** Hub de test : les manettes virtuelles enregistrent l'état reçu au lieu de piloter Windows. */
async function startHub(port) {
  const applied = []
  const hub = createHubServer({
    staticDir: path.join(ROOT, 'out'),
    pin: '123456',
    hubName: 'E2E',
    // Place gardée 1 s seulement après une coupure (20 s en vrai), pour enchaîner les tests
    reconnectMs: 1000,
    createPad: (type) => ({ type, apply: (s) => applied.push({ ...s }), destroy() {} }),
    log: () => {},
    onChange: () => {},
    games: { list: async () => [], launch: async () => ({ ok: true }) },
    ensureStreamer: () => {},
    input: { available: () => false },
  })
  const got = await hub.start(port)
  assert.equal(got, port, `port ${port} occupé`)
  return { hub, applied, last: () => applied.at(-1) || {}, url: `http://127.0.0.1:${port}` }
}

function findChrome() {
  if (process.env.CHROME_BIN) return process.env.CHROME_BIN
  for (const c of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']) {
    try {
      execFileSync('which', [c], { stdio: 'ignore' })
      return c
    } catch {
      /* suivant */
    }
  }
  throw new Error('Chromium introuvable : définissez CHROME_BIN')
}

function getJson(url) {
  return new Promise((res, rej) =>
    http
      .get(url, (r) => {
        let d = ''
        r.on('data', (c) => (d += c))
        r.on('end', () => {
          try {
            res(JSON.parse(d))
          } catch (e) {
            rej(e)
          }
        })
      })
      .on('error', rej),
  )
}

let nextPort = 9420

/** Ouvre une page dans un Chromium neuf (profil vierge), écran de téléphone tactile par défaut. */
async function openPage(url, { w = 844, h = 390, dpr = 1, mobile = true } = {}) {
  const port = nextPort++
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'pocketpad-e2e-'))
  const proc = spawn(findChrome(), ['--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--hide-scrollbars', '--no-first-run', '--disable-background-timer-throttling', `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, `--window-size=${w},${h}`, 'about:blank'], { stdio: 'ignore' })
  const targets = await waitFor(async () => (await getJson(`http://127.0.0.1:${port}/json`)).filter((t) => t.type === 'page'), 'démarrage de Chromium', 15000)
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl, { perMessageDeflate: false })
  await new Promise((r, j) => ws.once('open', r).once('error', j))
  let id = 0
  const pending = new Map()
  ws.on('message', (m) => {
    const j = JSON.parse(m)
    if (j.id && pending.has(j.id)) {
      pending.get(j.id)(j)
      pending.delete(j.id)
    }
  })
  const send = (method, params = {}) =>
    new Promise((res) => {
      const i = ++id
      pending.set(i, res)
      ws.send(JSON.stringify({ id: i, method, params }))
    })
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile })
  await send('Emulation.setFocusEmulationEnabled', { enabled: true })
  if (mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })

  const evalJs = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'erreur JavaScript')
    return r.result?.result?.value
  }
  const page = {
    send,
    evalJs,
    navigate: async (u) => {
      await send('Page.navigate', { url: u })
      await waitFor(() => evalJs(`document.readyState === 'complete' && !!document.querySelector('#root > *')`), `chargement de ${u}`, 15000)
    },
    reload: async () => {
      await evalJs('location.reload()').catch(() => {})
      await sleep(300)
      await waitFor(() => evalJs(`document.readyState === 'complete' && !!document.querySelector('#root > *')`), 'rechargement', 15000)
    },
    /** points : [[x, y, id], …] ; liste vide pour tout relâcher */
    touch: (type, points) => send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y, i]) => ({ x, y, id: i, radiusX: 8, radiusY: 8, force: 1 })) }),
    layout: async () => JSON.parse((await evalJs(`document.querySelector('[data-layout]')?.dataset.layout || 'null'`)) || 'null'),
    shot: async (file) => fs.writeFileSync(file, Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64')),
    close: () => {
      ws.close()
      proc.kill('SIGKILL')
      setTimeout(() => fs.rmSync(profile, { recursive: true, force: true }), 500)
    },
  }
  if (url) await page.navigate(url)
  return page
}

/** Petit lanceur : affiche chaque vérification et s'arrête à la première erreur. */
function suite(name, body) {
  let ok = 0
  const cleanups = []
  const check = async (label, fn) => {
    await fn()
    ok++
    console.log(`  ✓ ${label}`)
  }
  console.log(name)
  body({ check, cleanup: (f) => cleanups.push(f) })
    .then(() => {
      console.log(`${ok} vérifications réussies\n`)
      cleanups.forEach((f) => f())
      process.exit(0)
    })
    .catch((e) => {
      console.error(`  ✗ ÉCHEC : ${e.message}`)
      cleanups.forEach((f) => f())
      process.exit(1)
    })
}

module.exports = { BTN, ROOT, assert, openPage, sleep, startHub, suite, waitFor }
