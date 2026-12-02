const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const auth = require("../lib/auth");
const firebaseAdmin = require("../lib/firebase-admin");
const menuStore = require("../lib/menu-store");
const { apiRoute } = require("./api-router-helper");

function createDatabase(initial = {}) {
    const documents = new Map(Object.entries(initial));
    let generatedId = 0;

    function snapshot(path, value) {
        return {
            id: path.split("/").at(-1),
            exists: typeof value !== "undefined",
            data: () => value
        };
    }

    function queryFor(collection, filters = [], ordering = null, maximum = Infinity) {
        return {
            isQuery: true,
            collection,
            filters,
            ordering,
            maximum,
            where(field, operator, value) {
                return queryFor(collection, [...filters, { field, operator, value }], ordering, maximum);
            },
            orderBy(field, direction = "asc") {
                return queryFor(collection, filters, { field, direction }, maximum);
            },
            limit(value) {
                return queryFor(collection, filters, ordering, value);
            },
            async get() {
                return readQuery({ collection, filters, ordering, maximum });
            }
        };
    }

    function readQuery(query) {
        let docs = [...documents.entries()]
            .filter(([path]) => path.startsWith(`${query.collection}/`))
            .map(([path, value]) => snapshot(path, value))
            .filter(document => query.filters.every(({ field, operator, value }) => {
                const actual = document.data()[field];
                if (operator === "==") return actual === value;
                if (operator === ">=") return actual >= value;
                if (operator === "<") return actual < value;
                return false;
            }));
        if (query.ordering) {
            const { field, direction } = query.ordering;
            docs.sort((first, second) => {
                const result = String(first.data()[field] || "").localeCompare(String(second.data()[field] || ""));
                return direction === "desc" ? -result : result;
            });
        }
        return { docs: docs.slice(0, query.maximum) };
    }

    const db = {
        collection(name) {
            return {
                doc(id) {
                    const documentId = id || `generated-${++generatedId}`;
                    return { id: documentId, path: `${name}/${documentId}`, collection: name };
                },
                where: (field, operator, value) => queryFor(name).where(field, operator, value),
                orderBy: (field, direction) => queryFor(name).orderBy(field, direction),
                async get() {
                    return readQuery(queryFor(name));
                }
            };
        },
        async runTransaction(callback) {
            const writes = [];
            let hasWritten = false;
            const transaction = {
                async get(target) {
                    if (hasWritten) throw new Error("Transaction read occurred after a write.");
                    if (target.isQuery) return readQuery(target);
                    return snapshot(target.path, documents.get(target.path));
                },
                set(target, value, options = {}) {
                    hasWritten = true;
                    writes.push(() => {
                        const next = options.merge
                            ? { ...(documents.get(target.path) || {}), ...value }
                            : value;
                        documents.set(target.path, next);
                    });
                },
                update(target, value) {
                    hasWritten = true;
                    writes.push(() => documents.set(target.path, {
                        ...(documents.get(target.path) || {}),
                        ...value
                    }));
                },
                delete(target) {
                    hasWritten = true;
                    writes.push(() => documents.delete(target.path));
                }
            };
            const result = await callback(transaction);
            writes.forEach(write => write());
            return result;
        }
    };
    return { db, documents };
}

function drink(id, name, category = "bibite") {
    return {
        id,
        nome: name,
        categoria: category,
        categoriaId: category,
        categoriaNome: category === "bibite" ? "Bibite" : "Pizze",
        prezzo: 2,
        ingredienti: [],
        ammetteExtra: false,
        disponibile: true,
        convenzione: category === "bibite" ? "bibita" : "pizza"
    };
}

function createEnvironment(initial = {}, products = [drink("coca", "Coca Cola")]) {
    const { db, documents } = createDatabase({
        "metadata/orderCounter": { value: 0 },
        "metadata/menuVersion": { versione: 3 },
        "menuProdotti/coca": {
            nome: "Coca Cola",
            categoriaId: "bibite",
            disponibile: true,
            esauritoAutomatico: false
        },
        "menuCategorie/bibite": { nome: "Bibite" },
        ...initial
    });
    const catalog = { menu: products, allProducts: products, extras: [], allExtras: [] };
    return { db, documents, catalog };
}

function configureMocks(t, environment, user = { staff: true, email: "staff@example.test" }) {
    t.mock.method(firebaseAdmin, "getFirebaseServices", () => ({ db: environment.db }));
    t.mock.method(menuStore, "getMenuData", async () => environment.catalog);
    t.mock.method(auth, "requireStaffAccess", async () => user);
}

function request(path, method, body, extra = {}) {
    return {
        method,
        body,
        headers: {
            host: "example.test",
            origin: "https://example.test",
            ...(extra.headers || {})
        },
        query: extra.query || {},
        ...(extra.user ? { user: extra.user } : {})
    };
}

function invoke(handler, req) {
    return new Promise(resolve => {
        const response = {
            headers: {},
            status(code) {
                this.statusCode = code;
                return this;
            },
            json(value) {
                this.body = value;
                resolve(this);
                return this;
            },
            end() {
                resolve(this);
                return this;
            },
            setHeader(name, value) {
                this.headers[name] = value;
            }
        };
        void handler(req, response);
    });
}

function orderBody(rows, idempotencyKey) {
    return {
        tipo: "tavolo",
        tavoloOCliente: "Tavolo 1",
        numeroPersone: 1,
        righe: rows.map(prodotto => ({ prodotto })),
        ...(idempotencyKey ? { idempotencyKey } : {})
    };
}

function stock(giacenza, overrides = {}) {
    return {
        prodottoId: "coca",
        nome: "Coca Cola",
        attivo: true,
        giacenza,
        pezziPerCassa: 24,
        sogliaMinima: 6,
        esauritoAutomatico: false,
        ...overrides
    };
}

function documentsFor(documents, collection) {
    return [...documents.entries()]
        .filter(([path]) => path.startsWith(`${collection}/`))
        .map(([, value]) => value);
}

test("order creation reduces active beverage stock and records a sale", async t => {
    const environment = createEnvironment({
        "magazzinoBibite/coca": stock(5)
    });
    configureMocks(t, environment);
    const response = await invoke(apiRoute("ordini"), request(
        "ordini",
        "POST",
        orderBody(["Coca Cola", "Coca Cola"])
    ));

    assert.equal(response.statusCode, 201);
    assert.equal(environment.documents.get("magazzinoBibite/coca").giacenza, 3);
    assert.equal(documentsFor(environment.documents, "movimentiMagazzino").length, 1);
    assert.equal(documentsFor(environment.documents, "movimentiMagazzino")[0].tipo, "vendita");
    assert.equal(documentsFor(environment.documents, "movimentiMagazzino")[0].quantita, -2);
});

test("a sale that empties a beverage disables it and increments menu version atomically", async t => {
    const environment = createEnvironment({
        "magazzinoBibite/coca": stock(1)
    });
    configureMocks(t, environment);
    const response = await invoke(apiRoute("ordini"), request(
        "ordini",
        "POST",
        orderBody(["Coca Cola"])
    ));

    assert.equal(response.statusCode, 201);
    assert.equal(environment.documents.get("menuProdotti/coca").disponibile, false);
    assert.equal(environment.documents.get("menuProdotti/coca").esauritoAutomatico, true);
    assert.equal(environment.documents.get("magazzinoBibite/coca").esauritoAutomatico, true);
    assert.equal(environment.documents.get("metadata/menuVersion").versione, 4);
    assert.equal(documentsFor(environment.documents, "orders").length, 1);
    assert.equal(documentsFor(environment.documents, "movimentiMagazzino")[0].giacenzaDopo, 0);
});

test("insufficient stock rejects the complete order without any writes", async t => {
    const environment = createEnvironment({
        "magazzinoBibite/coca": stock(1)
    });
    configureMocks(t, environment);
    const before = [...environment.documents.entries()];
    const response = await invoke(apiRoute("ordini"), request(
        "ordini",
        "POST",
        orderBody(["Coca Cola", "Coca Cola"])
    ));

    assert.equal(response.statusCode, 409);
    assert.equal(response.body.errore, "Coca Cola: ne restano solo 1.");
    assert.deepEqual([...environment.documents.entries()], before);
});

test("adding an automatically exhausted beverage to an order returns the stock conflict", async t => {
    const product = { ...drink("coca", "Coca Cola"), disponibile: false, esauritoAutomatico: true };
    const environment = createEnvironment({
        "menuProdotti/coca": {
            nome: "Coca Cola",
            categoriaId: "bibite",
            disponibile: false,
            esauritoAutomatico: true
        },
        "magazzinoBibite/coca": stock(0, { esauritoAutomatico: true }),
        "orders/1": {
            numero: 1,
            tipo: "tavolo",
            tavoloOCliente: "Tavolo 1",
            numeroPersone: 1,
            righe: [{ prodotto: "Coca Cola", prezzoBase: 2, totale: 2, extra: [], senza: [], note: [] }]
        }
    }, [product]);
    configureMocks(t, environment);
    const before = [...environment.documents.entries()];
    const response = await invoke(apiRoute("ordini/1"), request(
        "ordini/1",
        "PUT",
        orderBody(["Coca Cola", "Coca Cola"])
    ));

    assert.equal(response.statusCode, 409);
    assert.match(response.body.errore, /ne restano solo 0/);
    assert.deepEqual([...environment.documents.entries()], before);
});

test("repeating the same idempotent order only reduces beverage stock once", async t => {
    const environment = createEnvironment({
        "magazzinoBibite/coca": stock(1)
    });
    configureMocks(t, environment);
    const handler = apiRoute("ordini");
    const body = orderBody(["Coca Cola"], "3f2b8c1e-9a4d-4f6b-8e2a-1c5d7e9f0a1b");
    const first = await invoke(handler, request("ordini", "POST", body));
    const retry = await invoke(handler, request("ordini", "POST", body));

    assert.equal(first.statusCode, 201);
    assert.equal(retry.statusCode, 200);
    assert.equal(environment.documents.get("magazzinoBibite/coca").giacenza, 0);
    assert.equal(documentsFor(environment.documents, "movimentiMagazzino").length, 1);
});

test("order updates account for increases, decreases and beverage changes", async t => {
    const products = [
        drink("coca", "Coca Cola"),
        drink("acqua", "Acqua 0,5L")
    ];
    const environment = createEnvironment({
        "menuProdotti/acqua": {
            nome: "Acqua 0,5L",
            categoriaId: "bibite",
            disponibile: true,
            esauritoAutomatico: false
        },
        "magazzinoBibite/coca": stock(10),
        "magazzinoBibite/acqua": {
            ...stock(5),
            prodottoId: "acqua",
            nome: "Acqua 0,5L"
        },
        "orders/1": {
            numero: 1,
            tipo: "banco",
            dataOra: new Date().toISOString(),
            righe: [{ prodotto: "Coca Cola", prezzoBase: 2, totale: 2, extra: [], senza: [], note: [] }]
        }
    }, products);
    configureMocks(t, environment);
    const handler = apiRoute("ordini/1");

    const increased = await invoke(handler, request("ordini/1", "PUT", orderBody([
        "Coca Cola", "Coca Cola", "Coca Cola"
    ])));
    assert.equal(increased.statusCode, 200);
    assert.equal(environment.documents.get("magazzinoBibite/coca").giacenza, 8);

    const decreased = await invoke(handler, request("ordini/1", "PUT", orderBody(["Coca Cola"])));
    assert.equal(decreased.statusCode, 200);
    assert.equal(environment.documents.get("magazzinoBibite/coca").giacenza, 10);

    const swapped = await invoke(handler, request("ordini/1", "PUT", orderBody(["Acqua 0,5L"])));
    assert.equal(swapped.statusCode, 200);
    assert.equal(environment.documents.get("magazzinoBibite/coca").giacenza, 11);
    assert.equal(environment.documents.get("magazzinoBibite/acqua").giacenza, 4);
    const movements = documentsFor(environment.documents, "movimentiMagazzino");
    assert.deepEqual(movements.map(movement => movement.quantita).sort((a, b) => a - b), [-2, -1, 1, 2]);
});

test("deleting an order restores its tracked beverages with a reversal movement", async t => {
    const environment = createEnvironment({
        "magazzinoBibite/coca": stock(2),
        "orders/8": {
            numero: 8,
            tipo: "banco",
            righe: [{ prodotto: "Coca Cola" }]
        }
    });
    configureMocks(t, environment);
    const response = await invoke(apiRoute("ordini/8"), request("ordini/8", "DELETE"));

    assert.equal(response.statusCode, 204);
    assert.equal(environment.documents.get("magazzinoBibite/coca").giacenza, 3);
    assert.equal(documentsFor(environment.documents, "movimentiMagazzino")[0].tipo, "storno");
    assert.equal(documentsFor(environment.documents, "movimentiMagazzino")[0].quantita, 1);
});

test("a stock load restores automatic exhaustion but leaves manual unavailability untouched", async t => {
    const products = [drink("coca", "Coca Cola"), drink("acqua", "Acqua 0,5L")];
    const environment = createEnvironment({
        "menuProdotti/coca": {
            nome: "Coca Cola", categoriaId: "bibite", disponibile: false, esauritoAutomatico: true
        },
        "menuProdotti/acqua": {
            nome: "Acqua 0,5L", categoriaId: "bibite", disponibile: false, esauritoAutomatico: false
        },
        "magazzinoBibite/coca": stock(0, { esauritoAutomatico: true }),
        "magazzinoBibite/acqua": {
            ...stock(0),
            prodottoId: "acqua",
            nome: "Acqua 0,5L"
        }
    }, products);
    configureMocks(t, environment);
    const handler = apiRoute("magazzino");
    const first = await invoke(handler, request("magazzino", "POST", {
        azione: "carico", prodottoId: "coca", casse: 0, pezzi: 1
    }));
    const second = await invoke(handler, request("magazzino", "POST", {
        azione: "carico", prodottoId: "acqua", casse: 0, pezzi: 1
    }));

    assert.equal(first.statusCode, 200);
    assert.equal(environment.documents.get("menuProdotti/coca").disponibile, true);
    assert.equal(environment.documents.get("menuProdotti/coca").esauritoAutomatico, false);
    assert.equal(environment.documents.get("metadata/menuVersion").versione, 4);
    assert.equal(second.statusCode, 200);
    assert.equal(environment.documents.get("menuProdotti/acqua").disponibile, false);
    assert.equal(environment.documents.get("menuProdotti/acqua").esauritoAutomatico, false);
});

test("stock removal cannot make inventory negative", async t => {
    const environment = createEnvironment({
        "magazzinoBibite/coca": stock(1)
    });
    configureMocks(t, environment);
    const before = [...environment.documents.entries()];
    const response = await invoke(apiRoute("magazzino"), request("magazzino", "POST", {
        azione: "scarico",
        prodottoId: "coca",
        pezzi: 2,
        motivo: "rottura"
    }));

    assert.equal(response.statusCode, 409);
    assert.match(response.body.errore, /ne restano solo 1/);
    assert.deepEqual([...environment.documents.entries()], before);
});

test("stock corrections record the signed difference", async t => {
    const environment = createEnvironment({
        "magazzinoBibite/coca": stock(5)
    });
    configureMocks(t, environment);
    const response = await invoke(apiRoute("magazzino"), request("magazzino", "POST", {
        azione: "correzione",
        prodottoId: "coca",
        giacenza: 8
    }));
    const movement = documentsFor(environment.documents, "movimentiMagazzino")[0];

    assert.equal(response.statusCode, 200);
    assert.equal(environment.documents.get("magazzinoBibite/coca").giacenza, 8);
    assert.equal(movement.tipo, "correzione");
    assert.equal(movement.quantita, 3);
    assert.equal(movement.giacenzaDopo, 8);
});

test("first activation starts at zero and automatically marks the beverage exhausted", async t => {
    const environment = createEnvironment();
    environment.documents.delete("magazzinoBibite/coca");
    configureMocks(t, environment);
    const response = await invoke(apiRoute("magazzino"), request("magazzino", "POST", {
        azione: "impostazioni",
        prodottoId: "coca",
        attivo: true,
        pezziPerCassa: 24,
        sogliaMinima: 6
    }));

    assert.equal(response.statusCode, 200);
    assert.equal(environment.documents.get("magazzinoBibite/coca").giacenza, 0);
    assert.equal(environment.documents.get("menuProdotti/coca").disponibile, false);
    assert.equal(environment.documents.get("menuProdotti/coca").esauritoAutomatico, true);
    assert.equal(environment.documents.get("metadata/menuVersion").versione, 4);
});

test("turning off tracking makes an automatically exhausted beverage orderable again", async t => {
    const environment = createEnvironment({
        "menuProdotti/coca": {
            nome: "Coca Cola", categoriaId: "bibite", disponibile: false, esauritoAutomatico: true
        },
        "magazzinoBibite/coca": stock(0, { esauritoAutomatico: true })
    });
    configureMocks(t, environment);
    const response = await invoke(apiRoute("magazzino"), request("magazzino", "POST", {
        azione: "impostazioni",
        prodottoId: "coca",
        attivo: false,
        pezziPerCassa: 24,
        sogliaMinima: 6
    }));

    assert.equal(response.statusCode, 200);
    assert.equal(environment.documents.get("menuProdotti/coca").disponibile, true);
    assert.equal(environment.documents.get("menuProdotti/coca").esauritoAutomatico, false);
    assert.equal(environment.documents.get("magazzinoBibite/coca").esauritoAutomatico, false);
});

test("a load does not re-enable a beverage that was later marked unavailable by hand", async t => {
    const environment = createEnvironment({
        "menuProdotti/coca": {
            nome: "Coca Cola", categoriaId: "bibite", disponibile: false, esauritoAutomatico: false
        },
        "magazzinoBibite/coca": stock(0, { esauritoAutomatico: true })
    });
    configureMocks(t, environment);
    const response = await invoke(apiRoute("magazzino"), request("magazzino", "POST", {
        azione: "carico", prodottoId: "coca", casse: 1, pezzi: 0
    }));

    assert.equal(response.statusCode, 200);
    assert.equal(environment.documents.get("magazzinoBibite/coca").giacenza, 24);
    assert.equal(environment.documents.get("menuProdotti/coca").disponibile, false);
});

test("only beverage categories can be configured in the stock API", async t => {
    const products = [drink("pizza", "Margherita", "pizze")];
    const environment = createEnvironment({
        "menuProdotti/pizza": { nome: "Margherita", categoriaId: "pizze", disponibile: true },
        "menuCategorie/pizze": { nome: "Pizze" }
    }, products);
    configureMocks(t, environment);
    const response = await invoke(apiRoute("magazzino"), request("magazzino", "POST", {
        azione: "impostazioni",
        prodottoId: "pizza",
        attivo: true,
        pezziPerCassa: 24,
        sogliaMinima: 6
    }));

    assert.equal(response.statusCode, 400);
    assert.equal(response.body.errore, "Il magazzino e' disponibile solo per le bibite.");
    assert.equal(environment.documents.has("magazzinoBibite/pizza"), false);
});

test("stock API requires a session, denies riders and rejects cross-origin mutations", async t => {
    const environment = createEnvironment();
    t.mock.method(firebaseAdmin, "getFirebaseServices", () => ({ db: environment.db }));
    t.mock.method(menuStore, "getMenuData", async () => environment.catalog);
    t.mock.method(auth, "requireStaffAccess", async req => {
        const token = (req.headers.cookie || "").split("=").at(-1);
        if (!token) throw auth.httpError(401, "Autenticazione richiesta.");
        if (token.startsWith("rider")) throw auth.httpError(403, "Accesso negato.");
        return { admin: token.startsWith("admin"), staff: true, email: `${token}@example.test` };
    });
    const handler = apiRoute("magazzino");
    const noSession = await invoke(handler, request("magazzino", "GET"));
    const rider = await invoke(handler, request("magazzino", "GET", undefined, {
        headers: { cookie: "__Host-session=rider-magazzino-test" }
    }));
    const staff = await invoke(handler, request("magazzino", "GET", undefined, {
        headers: { cookie: "__Host-session=staff-magazzino-test" }
    }));
    const admin = await invoke(handler, request("magazzino", "GET", undefined, {
        headers: { cookie: "__Host-session=admin-magazzino-test" }
    }));
    const before = [...environment.documents.entries()];
    const crossOrigin = await invoke(handler, request("magazzino", "POST", {
        azione: "carico", prodottoId: "coca", casse: 0, pezzi: 1
    }, {
        headers: {
            cookie: "__Host-session=staff-magazzino-test",
            origin: "https://attacker.example"
        }
    }));

    assert.equal(noSession.statusCode, 401);
    assert.equal(rider.statusCode, 403);
    assert.equal(staff.statusCode, 200);
    assert.equal(admin.statusCode, 200);
    assert.equal(crossOrigin.statusCode, 403);
    assert.deepEqual([...environment.documents.entries()], before);
});

test("beverage stock API exposes default stock and recent movement filtering", async t => {
    const products = [
        drink("coca", "Coca Cola"),
        drink("acqua", "Acqua 0,5L"),
        drink("pizza", "Margherita", "pizze")
    ];
    const environment = createEnvironment({
        "magazzinoBibite/coca": stock(38),
        "movimentiMagazzino/m1": {
            prodottoId: "coca",
            nome: "Coca Cola",
            tipo: "carico",
            quantita: 24,
            giacenzaDopo: 38,
            dataOra: "2026-11-30T12:00:00.000Z",
            utente: "staff@example.test"
        }
    }, products);
    configureMocks(t, environment);
    const response = await invoke(apiRoute("magazzino"), request("magazzino", "GET", undefined, {
        query: { prodottoId: "coca", data: "2026-11-30" }
    }));

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.bibite.length, 2);
    const coca = response.body.bibite.find(product => product.prodottoId === "coca");
    const acqua = response.body.bibite.find(product => product.prodottoId === "acqua");
    assert.equal(coca.casse, 1);
    assert.equal(coca.pezziSciolti, 14);
    assert.equal(coca.stato, "ok");
    assert.equal(acqua.attivo, false);
    assert.equal(acqua.giacenza, 0);
    assert.equal(acqua.pezziPerCassa, null);
    assert.equal(acqua.casse, null);
    assert.equal(acqua.sogliaMinima, 6);
    assert.equal(acqua.stato, "non tracciata");
    assert.equal(response.body.movimenti.length, 1);
    assert.equal(response.body.movimenti[0].id, "m1");
});

test("menu API attaches available stock details only to actively tracked beverages", async t => {
    const products = [
        drink("coca", "Coca Cola"),
        drink("acqua", "Acqua 0,5L")
    ];
    const environment = createEnvironment({
        "magazzinoBibite/coca": stock(4, { sogliaMinima: 6 }),
        "magazzinoBibite/acqua": {
            ...stock(12),
            prodottoId: "acqua",
            nome: "Acqua 0,5L",
            attivo: false
        }
    }, products);
    configureMocks(t, environment);
    const response = await invoke(apiRoute("menu"), request("menu", "GET"));
    const coca = response.body.find(product => product.id === "coca");
    const acqua = response.body.find(product => product.id === "acqua");

    assert.equal(response.statusCode, 200);
    assert.deepEqual(coca.magazzino, { giacenza: 4, sogliaMinima: 6 });
    assert.equal(Object.prototype.hasOwnProperty.call(acqua, "magazzino"), false);
});

test("loading by cases requires the pieces per case set by the owner", async t => {
    const environment = createEnvironment({
        "magazzinoBibite/coca": stock(5, { pezziPerCassa: null })
    });
    configureMocks(t, environment);
    const handler = apiRoute("magazzino");
    const byCase = await invoke(handler, request("magazzino", "POST", {
        azione: "carico", prodottoId: "coca", casse: 1, pezzi: 0
    }));
    const byPiece = await invoke(handler, request("magazzino", "POST", {
        azione: "carico", prodottoId: "coca", casse: 0, pezzi: 12
    }));

    assert.equal(byCase.statusCode, 400);
    assert.match(byCase.body.errore, /quante bibite ci sono in una cassa/);
    assert.equal(byPiece.statusCode, 200);
    assert.equal(environment.documents.get("magazzinoBibite/coca").giacenza, 17);
});

test("stock cards turn green when stock is at least twice the minimum threshold", () => {
    const script = fs.readFileSync(path.join(__dirname, "../src/main/resources/static/magazzino.js"), "utf8");
    const styles = fs.readFileSync(path.join(__dirname, "../src/main/resources/static/magazzino.css"), "utf8");

    assert.match(script, /giacenza > 0 && giacenza >= soglia \* 2/);
    assert.match(script, /card\.dataset\.scorta = "abbondante"/);
    assert.match(styles, /\.magazzino-card\[data-scorta="abbondante"\]\s*\{[^}]*background:\s*#f1faf4;/);
});

test("stock state follows the minimum threshold at its boundaries", () => {
    const { inventoryState } = require("../lib/magazzino");
    const stato = (giacenza, sogliaMinima, attivo = true) => inventoryState({ attivo, giacenza, sogliaMinima });

    assert.equal(stato(0, 6), "esaurita");
    assert.equal(stato(1, 6), "bassa");
    assert.equal(stato(6, 6), "bassa");
    assert.equal(stato(7, 6), "ok");
    assert.equal(stato(1, 0), "ok");
    assert.equal(stato(0, 0), "esaurita");
    assert.equal(stato(50, 6, false), "non tracciata");
});

test("changing the threshold keeps stock and immediately changes the state", async t => {
    const environment = createEnvironment({
        "magazzinoBibite/coca": stock(10, { pezziPerCassa: 24, sogliaMinima: 6 })
    });
    configureMocks(t, environment);
    const handler = apiRoute("magazzino");
    const before = await invoke(handler, request("magazzino", "GET"));
    const saved = await invoke(handler, request("magazzino", "POST", {
        azione: "impostazioni", prodottoId: "coca", attivo: true, pezziPerCassa: 24, sogliaMinima: 12
    }));
    const after = await invoke(handler, request("magazzino", "GET"));

    assert.equal(before.body.bibite.find(item => item.prodottoId === "coca").stato, "ok");
    assert.equal(saved.statusCode, 200);
    assert.equal(environment.documents.get("magazzinoBibite/coca").giacenza, 10);
    assert.equal(after.body.bibite.find(item => item.prodottoId === "coca").stato, "bassa");
    assert.equal(environment.documents.get("menuProdotti/coca").disponibile, true);
});

test("order page shows the low stock label from the threshold included", () => {
    const script = fs.readFileSync(path.join(__dirname, "../src/main/resources/static/ordini-prodotti.js"), "utf8");
    assert.match(script, /Number\(prodotto\.magazzino\.giacenza\) <= Number\(prodotto\.magazzino\.sogliaMinima\)/);
});
