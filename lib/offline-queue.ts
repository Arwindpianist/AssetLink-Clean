import { openDB } from 'idb'

const DB_NAME = 'condoclean-outbox'
const STORE = 'worklogs'
const DB_VERSION = 1

export type QueuedWorkLogRow = {
  id: string
  bodyText: string
  createdAt: number
}

export async function enqueueWorkLogBody(bodyText: string): Promise<string> {
  const id = crypto.randomUUID()
  const db = await openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' })
      }
    },
  })
  const row: QueuedWorkLogRow = { id, bodyText, createdAt: Date.now() }
  await db.put(STORE, row)
  return id
}

export async function dequeueWorkLog(id: string): Promise<void> {
  const db = await openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' })
      }
    },
  })
  await db.delete(STORE, id)
}

export async function listQueuedWorkLogs(): Promise<QueuedWorkLogRow[]> {
  const db = await openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' })
      }
    },
  })
  return db.getAll(STORE)
}
