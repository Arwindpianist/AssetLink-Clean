/* eslint-disable no-restricted-globals */
const DB_NAME = 'condoclean-outbox'
const STORE = 'worklogs'
const DB_VERSION = 1

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

function getAllRows(db) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const store = tx.objectStore(STORE)
    const r = store.getAll()
    r.onsuccess = () => resolve(r.result || [])
    r.onerror = () => reject(r.error)
  })
}

function deleteRow(db, id) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    const store = tx.objectStore(STORE)
    store.delete(id)
    tx.oncomplete = () => resolve(undefined)
    tx.onerror = () => reject(tx.error)
  })
}

async function flushOutbox() {
  const db = await openDb()
  const rows = await getAllRows(db)
  const origin = self.location.origin

  for (const row of rows) {
    if (!row || !row.id || !row.bodyText) continue
    try {
      const res = await fetch(`${origin}/api/work-logs`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: row.bodyText,
      })
      if (res.ok) {
        await deleteRow(db, row.id)
      }
    } catch {
      // keep row for next sync
    }
  }
}

self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-worklogs') {
    event.waitUntil(flushOutbox())
  }
})
