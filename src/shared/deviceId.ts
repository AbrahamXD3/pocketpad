import { Capacitor } from '@capacitor/core'

// Identifiant aléatoire et durable de l'appareil : le Hub s'en sert pour rendre sa place
// (et sa manette virtuelle) à un téléphone ou une TV qui se reconnecte après une coupure.
// Dans l'application, il est conservé ; dans un navigateur, il vaut pour l'onglet, afin que
// deux onglets restent deux manettes distinctes.

const cache: Record<string, string> = {}

function random() {
  const b = new Uint8Array(16)
  crypto.getRandomValues(b)
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
}

export function deviceId(scope: 'pad' | 'tv') {
  if (cache[scope]) return cache[scope]
  const key = `pocketpad.device.${scope}`
  let store: Storage | null = null
  try {
    store = Capacitor.isNativePlatform() ? localStorage : sessionStorage
    const v = store.getItem(key)
    if (v && /^[0-9a-f]{32}$/.test(v)) return (cache[scope] = v)
  } catch {
    /* stockage indisponible : identifiant valable pour la session */
  }
  const id = random()
  try {
    store?.setItem(key, id)
  } catch {
    /* idem */
  }
  return (cache[scope] = id)
}
