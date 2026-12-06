// Éditeur de disposition : glisser, pincer, − / +, retirer, ajouter, renommer, enregistrer, puis jouer.
const { BTN, assert, openPage, sleep, startHub, suite, waitFor } = require('./harness.cjs')

const PORT = 47932
const W = 844
const H = 390

const START = {
  id: 'e2e',
  name: 'Départ',
  updated: 0,
  widgets: [
    { type: 'lt', x: 0.075, y: 0.09, s: 0.12 },
    { type: 'rt', x: 0.925, y: 0.09, s: 0.12 },
    { type: 'ls', x: 0.15, y: 0.6, s: 0.34 },
    { type: 'rs', x: 0.69, y: 0.82, s: 0.3 },
    { type: 'y', x: 0.865, y: 0.36, s: 0.155 },
    { type: 'x', x: 0.79, y: 0.53, s: 0.155 },
    { type: 'b', x: 0.94, y: 0.53, s: 0.155 },
    { type: 'a', x: 0.865, y: 0.7, s: 0.155 },
  ],
}

suite('Éditeur de disposition', async ({ check, cleanup }) => {
  const hub = await startHub(PORT)
  cleanup(() => hub.hub.stop())
  const page = await openPage(`${hub.url}/?model=xbox&skin=xb-carbon`)
  cleanup(() => page.close())
  await page.evalJs(`localStorage.setItem('pocketpad.settings.v1', JSON.stringify({ modelId: 'xbox', layouts: [${JSON.stringify(START)}], layoutId: 'e2e' })); location.hash = '#/edit'`)
  await page.reload()
  // L'éditeur mesure l'écran à la première image : on attend qu'il soit prêt
  await waitFor(() => page.evalJs(`document.body.innerText.includes('Glissez une touche')`), 'éditeur ouvert', 8000)
  await sleep(300)

  const saved = async () => {
    const s = JSON.parse(await page.evalJs(`localStorage.getItem('pocketpad.settings.v1')`))
    return s.layouts.find((l) => l.id === s.layoutId)
  }
  const button = (text) => page.evalJs(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim().includes(${JSON.stringify(text)})); if (!b) throw new Error('bouton « ${text} » absent'); b.click() })()`)
  const label = (name) => page.evalJs(`document.querySelector('[aria-label=${JSON.stringify(name)}]').click()`)
  const size = async () => Number((await waitFor(() => page.evalJs(`[...document.querySelectorAll('span,p,div')].map((e) => e.textContent.trim()).find((t) => /^Taille \\d+ %$/.test(t))`), 'panneau de taille')).match(/\d+/)[0])

  const a0 = START.widgets.find((w) => w.type === 'a')
  const y0 = START.widgets.find((w) => w.type === 'y')
  const from = [a0.x * W, a0.y * H]
  const to = [0.6 * W, 0.45 * H]

  await check('glisser une touche', async () => {
    await page.touch('touchStart', [[...from, 1]])
    for (let i = 1; i <= 8; i++) {
      await page.touch('touchMove', [[from[0] + ((to[0] - from[0]) * i) / 8, from[1] + ((to[1] - from[1]) * i) / 8, 1]])
      await sleep(25)
    }
    await page.touch('touchEnd', [])
    await size()
  })

  await check('pincer à deux doigts pour agrandir', async () => {
    const s0 = await size()
    await page.touch('touchStart', [[to[0] - 10, to[1], 1]])
    await sleep(40)
    await page.touch('touchStart', [[to[0] - 10, to[1], 1], [to[0] + 30, to[1], 2]])
    for (let i = 1; i <= 5; i++) {
      await page.touch('touchMove', [[to[0] - 10 - i * 4, to[1], 1], [to[0] + 30 + i * 4, to[1], 2]])
      await sleep(25)
    }
    await page.touch('touchEnd', [])
    await waitFor(async () => (await size()) > s0, 'taille augmentée')
  })

  await check('boutons − et +', async () => {
    // Le pincement a pu atteindre la taille maximale : on réduit d'abord
    const s0 = await size()
    await label('Réduire')
    await waitFor(async () => (await size()) < s0, 'plus petit')
    const s1 = await size()
    await label('Agrandir')
    await waitFor(async () => (await size()) > s1, 'plus grand')
  })

  await check('retirer une touche', async () => {
    await page.touch('touchStart', [[y0.x * W, y0.y * H, 3]])
    await page.touch('touchEnd', [])
    await sleep(150)
    await button('Retirer')
  })

  await check('ajouter une touche depuis la palette', async () => {
    await button('Touches')
    await sleep(300)
    await button('LS (clic)')
    await sleep(300)
  })

  await check('renommer et enregistrer', async () => {
    await page.evalJs(`(() => { const i = document.querySelector('[aria-label="Nom de la manette"]'); i.focus(); i.select() })()`)
    await page.send('Input.insertText', { text: 'Test FPS' })
    await sleep(100)
    await button('Enregistrer')
    const l = await waitFor(async () => {
      const x = await saved()
      return x.name === 'Test FPS' && x
    }, 'disposition enregistrée')
    const a = l.widgets.find((w) => w.type === 'a')
    assert.ok(Math.abs(a.x - 0.6) < 0.03 && Math.abs(a.y - 0.45) < 0.05, `A en ${a.x}, ${a.y}`)
    assert.ok(a.s > a0.s, 'A agrandie')
    assert.ok(!l.widgets.some((w) => w.type === 'y'), 'Y retirée')
    assert.ok(l.widgets.some((w) => w.type === 'l3'), 'L3 ajoutée')
  })

  await check('la disposition enregistrée sert en jeu', async () => {
    await page.evalJs(`location.hash = '#/play'`)
    await page.reload()
    const L = await waitFor(() => page.layout(), 'manette affichée')
    assert.ok(Math.abs(L.F4096[0] - 0.6 * W) < 25 && Math.abs(L.F4096[1] - 0.45 * H) < 20, `A en ${L.F4096}`)
    assert.ok(!L.F32768, 'Y absente')
    assert.ok(L.B64, 'L3 présente')
    await waitFor(() => hub.hub.players().length === 1, 'connecté')
    await page.touch('touchStart', [[L.B64[0], L.B64[1], 1]])
    await waitFor(() => (hub.last().b & BTN.LS) === BTN.LS, 'L3 transmise au PC')
    await page.touch('touchEnd', [])
  })
})
