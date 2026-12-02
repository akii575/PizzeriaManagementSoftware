const PRINTER_AGENT_LEASE_MILLISECONDS = 120 * 1000;
// Ogni dispositivo chiede lo stato della stampa ogni 15-30 secondi: per 10 secondi
// la stessa risposta vale per tutti (1 lettura + 3 conteggi in meno per ogni richiesta).
const PRINTER_STATUS_CACHE_MILLISECONDS = 10 * 1000;
const cachedStatuses = new WeakMap();

function leaseMillis(lock) {
    const lease = lock?.leaseUntil;
    if (!lease || typeof lease.toMillis !== "function") return null;
    const value = lease.toMillis();
    return Number.isFinite(value) ? value : null;
}

async function readPrinterStatus(db) {
    const metadata = db.collection("metadata");
    const jobs = db.collection("printerJobs");
    const [lockSnapshot, queuedCount, printingCount, failedCount] = await Promise.all([
        metadata.doc("printerAgentLock").get(),
        jobs.where("status", "==", "queued").count().get(),
        jobs.where("status", "==", "printing").count().get(),
        jobs.where("status", "==", "failed").count().get()
    ]);
    const leaseUntil = leaseMillis(lockSnapshot.data());
    const now = Date.now();
    return {
        attiva: lockSnapshot.exists && leaseUntil !== null && leaseUntil > now,
        ultimoContatto: leaseUntil === null
            ? null
            : new Date(leaseUntil - PRINTER_AGENT_LEASE_MILLISECONDS).toISOString(),
        inCoda: queuedCount.data().count,
        inStampa: printingCount.data().count,
        nonRiuscite: failedCount.data().count
    };
}

async function printerStatus(db) {
    const cached = cachedStatuses.get(db);
    if (cached && Date.now() - cached.readAt < PRINTER_STATUS_CACHE_MILLISECONDS) {
        return { ...(await cached.promise) };
    }
    const entry = { readAt: Date.now(), promise: readPrinterStatus(db) };
    cachedStatuses.set(db, entry);
    try {
        return { ...(await entry.promise) };
    } catch (error) {
        if (cachedStatuses.get(db) === entry) cachedStatuses.delete(db);
        throw error;
    }
}

// Dopo "Riprova comande" lo stato va riletto subito.
function invalidatePrinterStatus(db) {
    cachedStatuses.delete(db);
}

module.exports = { invalidatePrinterStatus, printerStatus };
