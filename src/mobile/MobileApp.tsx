import { useCallback, useEffect, useRef, useState } from 'react'
import { Showroom } from './screens/Showroom'
import { PlayScreen } from './screens/PlayScreen'
import { ConnectSheet, type SheetTab } from './screens/ConnectSheet'
import { LayoutsSheet } from './screens/LayoutsSheet'
import { LayoutEditor } from './screens/LayoutEditor'
import { connection, useConnection } from './connection'
import { getModel, getSkin } from '../shared/catalog'
import { activeLayout, getSettings, saveLayout, useSettings } from './store'
import { newLayout, type CustomLayout } from './layouts'
import { servedByHub } from '../shared/platform'
import { DEFAULT_PORT } from '../shared/protocol'
import { PocketPad, isNativeApp } from '../shared/native'

type Screen = 'showroom' | 'play' | 'editor'
interface Editing {
  layout: CustomLayout
  from: 'showroom' | 'play'
}

const hash = () => location.hash
const initialSheet = (): SheetTab | null => {
  const m = hash().match(/^#\/connect(?:\/(usb|wifi|bluetooth|settings))?/)
  return m ? ((m[1] as SheetTab) ?? 'usb') : null
}
// Liens directs : #/play, #/layouts (choix de la disposition), #/edit (éditeur)
const initialEditing = (): Editing | null => (hash().startsWith('#/edit') ? { layout: activeLayout(getSettings()) ?? newLayout(), from: 'showroom' } : null)
const initialScreen = (): Screen => (hash().startsWith('#/play') ? 'play' : hash().startsWith('#/edit') ? 'editor' : 'showroom')

/** APK Android « PocketPad » : transforme le téléphone en manette. */
export function MobileApp() {
  const [screen, setScreen] = useState<Screen>(initialScreen)
  const [sheet, setSheet] = useState<SheetTab | null>(initialSheet)
  const [layoutsOpen, setLayoutsOpen] = useState(() => hash().startsWith('#/layouts'))
  const [editing, setEditing] = useState<Editing | null>(initialEditing)
  const settings = useSettings()
  const conn = useConnection()
  const model = getModel(settings.modelId)
  const skin = getSkin(model, settings.skins[settings.modelId])

  // Ouverte depuis le QR code du Hub (navigateur du téléphone) : connexion directe au PC.
  useEffect(() => {
    if (servedByHub && connection.getInfo().status === 'idle') connection.connectWebSocket(location.host || `localhost:${DEFAULT_PORT}`, 'browser')
  }, [])

  const closeSheet = useCallback(() => setSheet(null), [])

  const edit = (layout: CustomLayout, from: Editing['from']) => {
    setLayoutsOpen(false)
    setEditing({ layout, from })
    setScreen('editor')
  }
  const leaveEditor = (saved?: CustomLayout) => {
    if (saved) saveLayout(saved)
    setScreen(editing?.from ?? 'showroom')
    setEditing(null)
  }

  // Bouton Retour d'Android : ferme la feuille ou l'éditeur, quitte la manette, puis l'application
  const back = useRef(() => {})
  back.current = () => {
    if (sheet) setSheet(null)
    else if (layoutsOpen) setLayoutsOpen(false)
    else if (screen === 'editor') leaveEditor()
    else if (screen === 'play') setScreen('showroom')
    else PocketPad.exitApp().catch(() => {})
  }
  useEffect(() => {
    if (!isNativeApp) return
    PocketPad.setBackHandling({ enabled: true }).catch(() => {})
    const h = PocketPad.addListener('back', () => back.current())
    return () => {
      h.then((x) => x.remove()).catch(() => {})
    }
  }, [])

  const editCurrent = () => {
    const l = activeLayout(settings)
    if (l) edit(l, 'play')
    else setLayoutsOpen(true)
  }

  return (
    <div className="h-full w-full">
      {screen === 'showroom' && (
        <Showroom
          onPlay={() => setScreen('play')}
          onLayouts={() => setLayoutsOpen(true)}
          onConnect={(t) => setSheet(t ?? (conn.transport === 'bluetooth' ? 'bluetooth' : conn.transport === 'usb' ? 'usb' : 'wifi'))}
        />
      )}
      {screen === 'play' && <PlayScreen onExit={() => setScreen('showroom')} onConnect={() => setSheet('wifi')} onLayout={editCurrent} />}
      {screen === 'editor' && editing && <LayoutEditor key={editing.layout.id} initial={editing.layout} model={model} skin={skin} onSave={(l) => leaveEditor(l)} onCancel={() => leaveEditor()} />}
      {layoutsOpen && <LayoutsSheet onClose={() => setLayoutsOpen(false)} onEdit={(l) => edit(l, screen === 'play' ? 'play' : 'showroom')} accent={skin.accent} />}
      {sheet && <ConnectSheet initial={sheet} onClose={closeSheet} accent={skin.accent} />}
    </div>
  )
}
