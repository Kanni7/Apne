/* The doctor-visit recordings, kept in this browser's IndexedDB (too big for localStorage, which holds the rest of
   the state). Both phones on the demo stage share it, so the family app plays the same file. Phase 4 uploads it, so
   a child's phone in another city can play it too. */

const DB = 'apne-audio'
const STORE = 'visits'

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await open()
  try {
    return await new Promise<T>((resolve, reject) => {
      const req = fn(db.transaction(STORE, mode).objectStore(STORE))
      req.onsuccess = () => resolve(req.result as T)
      req.onerror = () => reject(req.error)
    })
  } finally {
    db.close()
  }
}

export const saveVisitAudio = (id: string, audio: Blob) => run<IDBValidKey>('readwrite', (s) => s.put(audio, id))
export const loadVisitAudio = (id: string) => run<Blob | undefined>('readonly', (s) => s.get(id))
export const clearVisitAudio = () => run<undefined>('readwrite', (s) => s.clear())
