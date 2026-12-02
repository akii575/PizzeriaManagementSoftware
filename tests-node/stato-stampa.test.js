const test = require("node:test");
const assert = require("node:assert/strict");
const auth = require("../lib/auth");
const firebaseAdmin = require("../lib/firebase-admin");
const { apiRoute } = require("./api-router-helper");
const { colorForStatus, noticesForChange } = require("../src/main/resources/static/nav.js");

function makeDatabase({ lockLease, queued = 0, printing = 0, failed = 0 } = {}) {
    const collectionNames = [];
    const counts = { queued, printing, failed };
    return {
        collectionNames,
        collection(name) {
            collectionNames.push(name);
            if (name === "orders") throw new Error("The printer endpoint must not read orders.");
            if (name === "metadata") {
                return {
                    doc() {
                        return {
                            async get() {
                                return {
                                    exists: typeof lockLease === "number",
                                    data: () => typeof lockLease === "number"
                                        ? { leaseUntil: { toMillis: () => lockLease } }
                                        : {}
                                };
                            }
                        };
                    }
                };
            }
            if (name === "printerJobs") {
                return {
                    where(field, operator, value) {
                        assert.equal(field, "status");
                        assert.equal(operator, "==");
                        return {
                            count() {
                                return {
                                    async get() {
                                        return { data: () => ({ count: counts[value] }) };
                                    }
                                };
                            }
                        };
                    }
                };
            }
            throw new Error(`Unexpected collection: ${name}`);
        }
    };
}

function invoke(handler, headers = {}) {
    return new Promise(resolve => {
        const response = {
            headers: {},
            status(code) {
                this.statusCode = code;
                return this;
            },
            json(body) {
                this.body = body;
                resolve(this);
                return this;
            },
            setHeader(name, value) {
                this.headers[name] = value;
            }
        };
        handler({ method: "GET", headers, query: {} }, response);
    });
}

function setup(t, db) {
    t.mock.method(auth, "requireStaffAccess", async request => {
        if (request.headers.role === "staff") return { staff: true };
        const error = new Error("Accesso negato.");
        error.statusCode = 403;
        throw error;
    });
    t.mock.method(firebaseAdmin, "getFirebaseServices", () => ({ db }));
    return apiRoute("stato-stampa");
}

test("printer status endpoint returns only the agent lease and job counts", async t => {
    const lockLease = Date.now() + 60000;
    const db = makeDatabase({ lockLease, queued: 4, printing: 2, failed: 1 });
    const response = await invoke(setup(t, db), { role: "staff" });

    assert.equal(response.statusCode, 200);
    assert.equal(response.headers["Cache-Control"], "no-store");
    assert.deepEqual(response.body, {
        attiva: true,
        ultimoContatto: new Date(lockLease - 120000).toISOString(),
        inCoda: 4,
        inStampa: 2,
        nonRiuscite: 1
    });
    assert.deepEqual(db.collectionNames, ["metadata", "printerJobs"]);
});

test("printer status endpoint denies delivery-only accounts", async t => {
    const db = makeDatabase();
    const response = await invoke(setup(t, db), { role: "delivery" });

    assert.equal(response.statusCode, 403);
    assert.deepEqual(response.body, { errore: "Accesso negato." });
    assert.deepEqual(db.collectionNames, []);
});

test("printer status colors distinguish unknown, inactive, active and backed-up states", () => {
    const active = {
        attiva: true,
        ultimoContatto: null,
        inCoda: 0,
        inStampa: 0,
        nonRiuscite: 0
    };
    assert.equal(colorForStatus(null, null, 100000), "grigio");
    assert.equal(colorForStatus({ ...active, attiva: false }, null, 100000), "rosso");
    assert.equal(colorForStatus(active, null, 100000), "verde");
    assert.equal(colorForStatus({ ...active, nonRiuscite: 1 }, null, 100000), "arancione");
    assert.equal(colorForStatus({ ...active, inCoda: 4 }, 1000, 60999), "verde");
    assert.equal(colorForStatus({ ...active, inCoda: 4 }, 1000, 61000), "arancione");
    assert.equal(colorForStatus({ ...active, inCoda: "invalid" }, null, 100000), "grigio");
});

test("printer status notices are emitted only for state transitions and new failures", () => {
    const active = {
        attiva: true,
        ultimoContatto: null,
        inCoda: 0,
        inStampa: 0,
        nonRiuscite: 0
    };
    const green = { status: active, color: "verde" };
    const red = { status: { ...active, attiva: false }, color: "rosso" };
    const recovered = { status: { ...active, attiva: true }, color: "verde" };
    const failures = { status: { ...active, nonRiuscite: 2 }, color: "arancione" };

    assert.deepEqual(noticesForChange(green, red), [
        "PC della stampa spento o non collegato: le comande restano in coda."
    ]);
    assert.deepEqual(noticesForChange(red, recovered), ["Stampa di nuovo attiva."]);
    assert.deepEqual(noticesForChange(green, failures), [
        "2 comande non stampate: apri la Home per riprovare."
    ]);
    assert.deepEqual(noticesForChange(green, green), []);
    assert.deepEqual(noticesForChange(null, red), []);
});

test("navigation exposes the printer indicator without inserting unescaped HTML", () => {
    const fs = require("node:fs");
    const path = require("node:path");
    const navigation = fs.readFileSync(
        path.join(__dirname, "../src/main/resources/static/nav.js"),
        "utf8"
    );
    const styles = fs.readFileSync(
        path.join(__dirname, "../src/main/resources/static/nav.css"),
        "utf8"
    );

    assert.match(navigation, /app-printer-status-link/);
    assert.match(navigation, /app-mobile-printer-status/);
    assert.match(navigation, /app-printer-status-menu-link/);
    assert.doesNotMatch(navigation, /\.innerHTML\s*=/);
    assert.match(styles, /\.app-printer-status-link/);
    assert.match(styles, /\.app-mobile-printer-status/);
});

test("printer status is shared for ten seconds and re-read after a retry", async t => {
    const { invalidatePrinterStatus, printerStatus } = require("../lib/printer-status");
    let reads = 0;
    let failed = 2;
    const count = value => ({ count: () => ({ get: async () => ({ data: () => ({ count: value() }) }) }) });
    const db = {
        collection(name) {
            if (name === "metadata") {
                return { doc: () => ({ get: async () => { reads++; return { exists: false, data: () => undefined }; } }) };
            }
            return {
                where: (_field, _operator, status) => count(() => (status === "failed" ? failed : 0))
            };
        }
    };
    let now = 1_000_000;
    t.mock.method(Date, "now", () => now);

    assert.equal((await printerStatus(db)).nonRiuscite, 2);
    failed = 0;
    now += 9_000;
    assert.equal((await printerStatus(db)).nonRiuscite, 2);
    assert.equal(reads, 1);

    invalidatePrinterStatus(db);
    assert.equal((await printerStatus(db)).nonRiuscite, 0);
    assert.equal(reads, 2);

    failed = 5;
    now += 10_000;
    assert.equal((await printerStatus(db)).nonRiuscite, 5);
    assert.equal(reads, 3);
});
