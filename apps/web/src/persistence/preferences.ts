export type Preferences = { reduced: boolean; portrait: boolean }

export function parsePreferences(raw: unknown, reduced: boolean): Preferences {
  const stored = raw as Partial<Preferences> | null
  return {
    reduced: typeof stored?.reduced === 'boolean' ? stored.reduced : reduced,
    portrait: stored?.portrait === true,
  }
}

// Keep settings independent of future versioned campaign saves.
export function openPreferences() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(
      previewAct() === 6
        ? 'golden-empires-demo-b24'
        : previewAct() === 5
          ? 'golden-empires-demo-b18'
          : previewAct() === 4
            ? 'golden-empires-demo-b14'
            : actThreePreview()
              ? 'golden-empires-demo-b10'
              : actTwoPreview()
                ? 'golden-empires-demo-b05'
                : preview()
                  ? 'golden-empires-demo-b02'
                  : 'golden-empires-preferences',
      1,
    )
    request.onupgradeneeded = () => request.result.createObjectStore('preferences')
    request.onblocked = () => reject(new Error('Storage blocked'))
    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result)
  })
}
export function preferences(db: IDBDatabase, write?: Preferences | string, key = 'display') {
  return new Promise<unknown>((resolve, reject) => {
    const transaction = db.transaction('preferences', write ? 'readwrite' : 'readonly')
    const store = transaction.objectStore('preferences')
    const request = write ? store.put(write, key) : store.get(key)
    transaction.oncomplete = () => resolve(request.result)
    transaction.onabort = () => reject(transaction.error)
  })
}

// An explicit choice must also override the starting point of an offline HTML file.
export function previewAct() {
  if (typeof document === 'undefined') return null
  const act = new URLSearchParams(location.search).get('act')
  if (act === 'main') return null
  if (act === '6') return 6
  if (act === '2' || act === '3' || act === '4' || act === '5') return Number(act)
  if (document.querySelector('#legacy-checkpoint')) return 6
  if (document.querySelector('#south-checkpoint')) return 5
  if (document.querySelector('#east-checkpoint')) return 4
  if (document.querySelector('#north-checkpoint')) return 3
  if (document.querySelector('#restoration-checkpoint')) return 2
  if (document.querySelector('#act-checkpoint')) return 1
  return null
}
export function campaignURL(act: 'main' | 2 | 3 | 4 | 5 | 6) {
  const url = new URL(location.href)
  url.hash = ''
  url.searchParams.delete('story')
  url.searchParams.delete('classic')
  url.searchParams.delete('field')
  url.searchParams.delete('rules')
  if (
    act === 'main' &&
    !document.querySelector(
      '#legacy-checkpoint,#south-checkpoint,#east-checkpoint,#north-checkpoint,#restoration-checkpoint,#act-checkpoint,meta[name="battle-preview"]',
    )
  )
    url.searchParams.delete('act')
  else url.searchParams.set('act', String(act))
  return url.href
}
function preview() {
  return previewAct() === 1
}
export function actTwoPreview() {
  return previewAct() === 2
}
export function actThreePreview() {
  return previewAct() === 3
}
// Preserve the last committed order during a reload before IndexedDB completes.
const pendingKey =
  previewAct() === 6
    ? 'golden-empires:legacy:pending'
    : previewAct() === 5
      ? 'golden-empires:south:pending'
      : previewAct() === 4
        ? 'golden-empires:east:pending'
        : actThreePreview()
          ? 'golden-empires:north:pending'
          : actTwoPreview()
            ? 'golden-empires:restoration:pending'
            : preview()
              ? 'golden-empires:demo:pending'
              : 'golden-empires:B01:pending'
export async function saveBattle(db: IDBDatabase, raw: string) {
  try {
    localStorage.setItem(pendingKey, raw)
  } catch {
    /* IndexedDB still works without localStorage. */
  }
  await preferences(db, raw, 'B01')
  try {
    if (localStorage.getItem(pendingKey) === raw) localStorage.removeItem(pendingKey)
  } catch {
    /* Storage restricted. */
  }
}
export async function restoreBattle(db: IDBDatabase, load: (raw: string) => boolean) {
  const durable = await preferences(db, undefined, 'B01')
  let pending: string | null = null
  try {
    pending = localStorage.getItem(pendingKey)
  } catch {
    /* Read the durable save. */
  }
  const valid = typeof durable === 'string' && load(durable)
  if (pending) {
    try {
      if (!valid || JSON.parse(pending).revision > JSON.parse(String(durable)).revision) {
        if (load(pending)) {
          await saveBattle(db, pending)
          return true
        }
      }
    } catch {
      /* A malformed pending save cannot replace the durable one. */
    }
  }
  return valid || (durable === undefined && !pending)
}
