// Local program storage — user-created programs in IndexedDB (§21).
//
// STORAGE ONLY: it knows nothing about the editor, the runtime or the
// library. Programs are stored as their native .pol BYTES — what you save
// is exactly what you export, and reopening decodes through the same
// format validation as a file from disk. Built-in examples never enter
// this store: they live under public/pol/ and are read-only.
//
// Record shape (one object store, key = id):
//   { id, name, createdAt, updatedAt, bytes }   bytes = Uint8Array (.pol)

export type StoredProgram = {
    id: string;        // stable id (returned by save — reopen/delete key)
    name: string;      // display name (also the .pol metadata title)
    createdAt: number; // epoch ms, fixed at first save
    updatedAt: number; // epoch ms, bumped on every save
    bytes: Uint8Array; // the complete .pol file
};

const DB_NAME = "poliac";
const STORE = "programs";
const DB_VERSION = 1;

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
        if (typeof indexedDB === "undefined") {
            reject(new Error("ERROR: STORAGE - IndexedDB unavailable in this browser/context"));
            return;
        }
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
            // v1: the single object store — the whole schema
            if (!req.result.objectStoreNames.contains(STORE)) {
                req.result.createObjectStore(STORE, { keyPath: "id" });
            }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(new Error(`ERROR: STORAGE - cannot open (${req.error?.message ?? "unknown"})`));
    });
    return dbPromise;
}

function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    return openDb().then(
        (db) =>
            new Promise<T>((resolve, reject) => {
                const t = db.transaction(STORE, mode);
                const req = fn(t.objectStore(STORE));
                req.onsuccess = () => resolve(req.result);
                req.onerror = () => reject(new Error(`ERROR: STORAGE - ${req.error?.message ?? "request failed"}`));
            }),
    );
}

// All saved programs, newest first.
export async function listPrograms(): Promise<StoredProgram[]> {
    const all = await tx<StoredProgram[]>("readonly", (s) => s.getAll() as IDBRequest<StoredProgram[]>);
    return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getProgram(id: string): Promise<StoredProgram | undefined> {
    return tx<StoredProgram | undefined>("readonly", (s) => s.get(id) as IDBRequest<StoredProgram | undefined>);
}

// Save (insert when no id given, update when it is). Returns the stored
// record — keep its id to save again in place.
export async function saveProgram(name: string, bytes: Uint8Array, existing?: StoredProgram): Promise<StoredProgram> {
    const now = Date.now();
    const record: StoredProgram = {
        id: existing?.id ?? crypto.randomUUID(),
        name,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        bytes,
    };
    await tx("readwrite", (s) => s.put(record));
    return record;
}

export async function deleteProgram(id: string): Promise<void> {
    await tx("readwrite", (s) => s.delete(id));
}
