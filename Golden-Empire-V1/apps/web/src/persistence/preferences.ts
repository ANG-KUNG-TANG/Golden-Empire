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
      actThreePreview()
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

// Preserve the last committed order during a reload before IndexedDB completes.
function preview() {
  return typeof document !== 'undefined' && !!document.querySelector('#act-checkpoint')
}
export function actTwoPreview() {
  return (
    typeof document !== 'undefined' &&
    (!!document.querySelector('#restoration-checkpoint') ||
      new URLSearchParams(location.search).get('act') === '2')
  )
}
export function actThreePreview() {
  return (
    typeof document !== 'undefined' &&
    (!!document.querySelector('#north-checkpoint') ||
      new URLSearchParams(location.search).get('act') === '3')
  )
}
const pendingKey = actThreePreview()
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
