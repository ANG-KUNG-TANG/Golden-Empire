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
    const request = indexedDB.open('golden-empires-preferences', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('preferences')
    request.onblocked = () => reject(new Error('Storage blocked'))
    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result)
  })
}
export function preferences(db: IDBDatabase, write?: Preferences) {
  return new Promise<unknown>((resolve, reject) => {
    const transaction = db.transaction('preferences', write ? 'readwrite' : 'readonly')
    const store = transaction.objectStore('preferences')
    const request = write ? store.put(write, 'display') : store.get('display')
    transaction.oncomplete = () => resolve(request.result)
    transaction.onabort = () => reject(transaction.error)
  })
}
