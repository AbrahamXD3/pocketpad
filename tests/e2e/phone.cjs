// Téléphone servi par le Hub : touches et sticks transmis au PC, manette d'origine et manette
// personnalisée, réglages abîmés, reconnexion après un redémarrage du Hub.
const { BTN, assert, openPage, sleep, startHub, suite, waitFor } = require('./harness.cjs')

const PORT = 47931

suite('Téléphone → Hub', async ({ check, cleanup }) => {
  let H = await startHub(PORT)
  cleanup(() => H.hub.stop())
  const pressed = (mask) => (H.last().b & mask) === mask

  /** Les quatre gestes de base, valables pour toute disposition. */
  async function gestures(page, label) {
    const L = await waitFor(() => page.layout(), 'disposition affichée')
    await waitFor(() => H.hub.players().length === 1, 'téléphone connecté au Hub')
    const A = L.F4096
    const Y = L.F32768
    await check(`${label} : A`, async () => {
      await page.touch('touchStart', [[A[0], A[1], 1]])
      await waitFor(() => pressed(BTN.A), 'A pressé')
      await page.touch('touchEnd', [])
      await waitFor(() => !(H.last().b & BTN.A), 'A relâché')
    })
    await check(`${label} : A + stick gauche en diagonale`, async () => {
      await page.touch('touchStart', [[L.LS[0], L.LS[1], 1], [A[0], A[1], 2]])
      await sleep(40)
      await page.touch('touchMove', [[L.LS[0] + L.LS[2] * 2, L.LS[1] - L.LS[2] * 2, 1], [A[0], A[1], 2]])
      await waitFor(() => pressed(BTN.A) && H.last().lx > 0.5 && H.last().ly > 0.5, `stick en haut à droite (${H.last().lx}, ${H.last().ly})`)
      await page.touch('touchEnd', [])
      await waitFor(() => H.last().b === 0 && Math.abs(H.last().lx) < 0.01, 'tout relâché')
    })
    await check(`${label} : gâchette RT`, async () => {
      await page.touch('touchStart', [[L.RT[0], L.RT[1], 1]])
      await waitFor(() => H.last().rt > 0.9, 'RT enfoncée')
      await page.touch('touchEnd', [])
      await waitFor(() => H.last().rt === 0, 'RT relâchée')
    })
    await check(`${label} : glisser de A vers Y`, async () => {
      await page.touch('touchStart', [[A[0], A[1], 1]])
      for (let i = 1; i <= 6; i++) {
        await page.touch('touchMove', [[A[0] + ((Y[0] - A[0]) * i) / 6, A[1] + ((Y[1] - A[1]) * i) / 6, 1]])
        await sleep(25)
      }
      await waitFor(() => pressed(BTN.Y) && !(H.last().b & BTN.A), 'Y pressé, A relâché')
      await page.touch('touchEnd', [])
      await waitFor(() => H.last().b === 0, 'relâché')
    })
  }

  let page = await openPage(`${H.url}/?model=dualsense&skin=ds-black#/play`)
  await gestures(page, 'manette d\'origine')
  page.close()
  await waitFor(() => H.hub.players().length === 0, 'téléphone parti')

  page = await openPage(`${H.url}/?model=xbox&skin=xb-carbon&layout=custom#/play`)
  cleanup(() => page.close())
  await gestures(page, 'manette personnalisée')

  await check('réglages abîmés : l\'application démarre quand même', async () => {
    await page.evalJs(`localStorage.setItem('pocketpad.settings.v1', JSON.stringify({
      modelId: 'inconnu', skins: 5, playerName: 42, vibeTouchLevel: 'fort', recentHosts: 'non',
      layouts: [{ id: 'abime', name: 7, widgets: [{ type: 'nope' }, { type: 'a', x: 'mauvais', s: 99 }, { type: 'toString' }, null, { type: 'a' }] }],
      layoutId: 'abime',
    }))`)
    await page.reload()
    const L = await waitFor(() => page.layout(), 'disposition affichée')
    assert.deepEqual(Object.keys(L), ['F4096'], 'seule la touche A, valide, est gardée')
    assert.equal(await page.evalJs(`!!document.querySelector('[role=alert]')`), false)
    await page.evalJs(`localStorage.setItem('pocketpad.settings.v1', '{pas du json')`)
    await page.reload()
    await waitFor(() => page.layout(), 'manette affichée avec les réglages par défaut')
    assert.equal(await page.evalJs(`!!document.querySelector('[role=alert]')`), false)
  })

  await check('reconnexion automatique après un redémarrage du Hub', async () => {
    await waitFor(() => H.hub.players().length === 1, 'connecté')
    H.hub.stop()
    await sleep(400)
    H = await startHub(PORT)
    await waitFor(() => H.hub.players().length === 1, 'téléphone revenu tout seul', 15000)
    const L = await page.layout()
    await page.touch('touchStart', [[L.F4096[0], L.F4096[1], 1]])
    await waitFor(() => pressed(BTN.A), 'A transmis au nouveau Hub')
    await page.touch('touchEnd', [])
  })
})
