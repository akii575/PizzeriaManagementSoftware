const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const { readOrdiniScript } = require("./helpers/ordini-sorgenti");
const bozza = require("../src/main/resources/static/bozza-comanda");

const now = new Date("2026-11-29T11:00:00.000Z");
const payload = {
    tipo: "consegna",
    orario: "19:30",
    statoPagamento: "non_pagato",
    cognomeBanco: "",
    tavoloOCliente: "",
    numeroPersone: null,
    indirizzoConsegna: "Via Roma 10",
    telefonoConsegna: "3331234567",
    costoConsegna: 2,
    telefonoRitiro: "",
    note: "Citofonare",
    righe: [{
        prodotto: "Pizza",
        extra: [{ id: "extra-1", nome: "Bufala" }],
        senza: ["Cipolla"],
        note: ["Ben cotta"],
        menuConvenzione: "menu-a"
    }],
    convenzione: { tipo: "menu" }
};
const row = {
    prodotto: "Pizza",
    categoria: "pizze",
    ingredienti: ["Pomodoro", "Cipolla"],
    prezzo: 8,
    senza: ["Cipolla"],
    extra: [{ id: "extra-1", nome: "Bufala" }],
    note: ["Ben cotta"],
    menuConvenzione: "menu-a"
};

function creaBozza(overrides = {}) {
    return bozza.serializza({
        payload,
        righe: [row],
        chiaveInvio: "request-key",
        adesso: now,
        ...overrides
    });
}

test("serializes complete order rows, heading, convention, and idempotency key", () => {
    const saved = creaBozza();

    assert.equal(saved.versione, 1);
    assert.equal(saved.salvataAlle, now.toISOString());
    assert.equal(saved.giornata, "2026-11-29");
    assert.deepEqual(saved.righe, [row]);
    assert.deepEqual(saved.payload, payload);
    assert.equal(saved.payload.tipo, "consegna");
    assert.equal(saved.payload.indirizzoConsegna, "Via Roma 10");
    assert.deepEqual(saved.payload.convenzione, { tipo: "menu" });
    assert.equal(saved.chiaveInvio, "request-key");
});

test("serializes the heading fields for table, counter, pickup, and delivery orders", () => {
    const orders = [
        { tipo: "tavolo", tavoloOCliente: "Tavolo 8", numeroPersone: 4 },
        { tipo: "banco", cognomeBanco: "Rossi" },
        {
            tipo: "ritiro",
            tavoloOCliente: "Anna",
            telefonoRitiro: "3331234567",
            orario: "20:15",
            statoPagamento: "pagato"
        },
        {
            tipo: "consegna",
            indirizzoConsegna: "Via Roma 10",
            telefonoConsegna: "3331234567",
            orario: "20:30",
            statoPagamento: "non_pagato",
            costoConsegna: 2
        }
    ];

    for (const fields of orders) {
        const orderPayload = { ...payload, ...fields, righe: payload.righe };
        const saved = bozza.serializza({
            payload: orderPayload,
            righe: [row],
            chiaveInvio: "request-key",
            adesso: now
        });
        assert.deepEqual(saved.payload, orderPayload);
    }
});

test("draft storage keys differ by account and new or edited order", () => {
    assert.equal(
        bozza.chiaveBozza("Admin@Example.com"),
        "civico7-bozza-v1:admin@example.com:nuova"
    );
    assert.equal(
        bozza.chiaveBozza("admin@example.com", 42),
        "civico7-bozza-v1:admin@example.com:modifica:42"
    );
    assert.notEqual(bozza.chiaveBozza("first@example.com"), bozza.chiaveBozza("second@example.com"));
    assert.notEqual(bozza.chiaveBozza("admin@example.com"), bozza.chiaveBozza("admin@example.com", 42));
});

test("uses the Europe/Rome 05:00 service-day boundary including daylight-saving changes", () => {
    assert.equal(bozza.giornataServizio("2026-01-02T03:30:00.000Z"), "2026-01-01");
    assert.equal(bozza.giornataServizio("2026-01-02T04:00:00.000Z"), "2026-01-02");
    assert.equal(bozza.giornataServizio("2026-03-29T02:59:00.000Z"), "2026-03-28");
    assert.equal(bozza.giornataServizio("2026-03-29T03:00:00.000Z"), "2026-03-29");
});

test("rejects drafts older than six hours or from a different service day", () => {
    const saved = creaBozza();
    assert.equal(bozza.valida(saved, { adesso: now }), true);
    assert.equal(bozza.valida(saved, { adesso: new Date(now.getTime() + bozza.DURATA_MASSIMA_MS + 1) }), false);
    assert.equal(bozza.valida(saved, { adesso: new Date(now.getTime() - 1) }), false);

    const beforeServiceBoundary = creaBozza({ adesso: new Date("2026-11-29T03:30:00.000Z") });
    assert.equal(
        bozza.valida(beforeServiceBoundary, { adesso: new Date("2026-11-29T04:30:00.000Z") }),
        false
    );
});

test("validates edited-order identity and server version before restoring", () => {
    const edited = creaBozza({
        modalita: "modifica",
        numeroOrdine: 19,
        aggiornatoAlle: "2026-11-29T10:00:00.000Z"
    });

    assert.equal(bozza.valida(edited, {
        adesso: now,
        modalita: "modifica",
        numeroOrdine: 19,
        aggiornatoAlle: "2026-11-29T10:00:00.000Z"
    }), true);
    assert.equal(bozza.valida(edited, {
        adesso: now,
        modalita: "modifica",
        numeroOrdine: 19,
        aggiornatoAlle: "2026-11-29T10:01:00.000Z"
    }), false);
    assert.equal(bozza.valida(edited, {
        adesso: now,
        modalita: "modifica",
        numeroOrdine: 20
    }), false);
});

test("removes unavailable products and extras and counts the removed items", () => {
    const result = bozza.ripulisciRighe([
        { ...row, menuConvenzione: undefined },
        { ...row, prodotto: "Out of stock", menuConvenzione: undefined },
        { ...row, menuConvenzione: undefined, extra: [{ id: "sold-out" }] }
    ], [
        { nome: "Pizza", categoria: "pizze", prezzo: 9, ingredienti: ["Pomodoro"], ammetteExtra: true },
        { nome: "Out of stock", prezzo: 5, disponibile: false }
    ], [
        { id: "extra-1", nome: "Bufala", prezzo: 2, disponibile: true },
        { id: "sold-out", nome: "Funghi", prezzo: 1, disponibile: false }
    ]);

    assert.equal(result.rimossi, 2);
    assert.equal(result.righe.length, 2);
    assert.equal(result.righe[0].prezzo, 9);
    assert.equal(result.righe[0].categoria, "pizze");
    assert.equal(result.righe[0].extra[0].id, "extra-1");
    assert.deepEqual(result.righe[0].note, ["Ben cotta"]);
    assert.deepEqual(result.righe[1].extra, []);
});

test("removes an entire explicit menu when one paired product is unavailable", () => {
    const result = bozza.ripulisciRighe([
        { ...row, prodotto: "Pizza", menuConvenzione: "group" },
        { ...row, prodotto: "Drink", menuConvenzione: "group" }
    ], [
        { nome: "Pizza", prezzo: 7, convenzione: "pizza" },
        { nome: "Drink", prezzo: 2, convenzione: "bibita", disponibile: false }
    ], []);

    assert.deepEqual(result.righe, []);
    assert.equal(result.rimossi, 2);
});

test("does not serialize or store an empty command and tolerates storage exceptions", () => {
    assert.equal(bozza.serializza({
        payload: {
            ...payload,
            righe: [],
            orario: "",
            statoPagamento: null,
            indirizzoConsegna: "",
            telefonoConsegna: "",
            telefonoRitiro: "",
            costoConsegna: 0,
            note: "",
            convenzione: null
        },
        righe: [],
        chiaveInvio: "empty-key",
        adesso: now
    }), null);

    const writes = [];
    const storage = {
        getItem() { throw new Error("blocked"); },
        setItem(key, value) { writes.push([key, value]); throw new Error("full"); },
        removeItem() { throw new Error("blocked"); }
    };
    const saved = creaBozza();
    assert.equal(bozza.leggi(storage, "draft"), null);
    assert.equal(bozza.salva(storage, "draft", saved), false);
    assert.equal(writes.length, 1);
    assert.equal(bozza.rimuovi(storage, "draft"), false);
    assert.equal(bozza.emailAccount(storage), null);
    assert.equal(bozza.rimuoviTutte(storage), 0);
});

test("stores, reads, and removes drafts safely from local storage", () => {
    const values = new Map([
        ["civico7-account-v1", JSON.stringify({ email: "admin@example.com" })]
    ]);
    const storage = {
        get length() { return values.size; },
        getItem(key) { return values.get(key) || null; },
        setItem(key, value) { values.set(key, value); },
        removeItem(key) { values.delete(key); },
        key(index) { return [...values.keys()][index] || null; }
    };
    const key = bozza.chiaveBozza(bozza.emailAccount(storage));
    const saved = creaBozza();

    assert.equal(key, "civico7-bozza-v1:admin@example.com:nuova");
    assert.equal(bozza.salva(storage, key, saved), true);
    assert.deepEqual(bozza.leggi(storage, key), saved);
    assert.equal(bozza.rimuovi(storage, key), true);
    assert.equal(bozza.leggi(storage, key), null);
});

test("clears every account draft key without touching unrelated local storage", () => {
    const values = new Map([
        ["civico7-bozza-v1:a:nuova", "one"],
        ["civico7-bozza-v1:b:modifica:3", "two"],
        ["civico7-account-v1", "account"]
    ]);
    const storage = {
        get length() { return values.size; },
        key(index) { return [...values.keys()][index] || null; },
        removeItem(key) { values.delete(key); }
    };

    assert.equal(bozza.rimuoviTutte(storage), 2);
    assert.deepEqual([...values.keys()], ["civico7-account-v1"]);
});

test("logout scripts clear draft keys and the composer loads the draft helper before its UI", () => {
    const staticRoot = path.join(__dirname, "..", "src", "main", "resources", "static");
    for (const file of ["auth-logout.js", "auth-guard.js", "login.js"]) {
        assert.match(fs.readFileSync(path.join(staticRoot, file), "utf8"), /civico7-bozza-v1:/);
    }
    const html = fs.readFileSync(path.join(staticRoot, "ordini.html"), "utf8");
    const orders = readOrdiniScript(staticRoot);
    assert.ok(html.indexOf('src="/bozza-comanda.js"') < html.indexOf('src="/ordini.js"'));
    assert.match(html, /id="bozza-ripristinata"[^>]*role="status"/);
    assert.match(orders, /window\.setTimeout\(salvaBozzaOra, 300\)/);
    assert.match(orders, /window\.addEventListener\("pagehide", salvaBozzaOra\)/);
    assert.match(orders, /else salvaBozzaOra\(\)/);
    assert.match(orders, /rimuoviBozzaCorrente\(\);\s*nascondiFascettaBozza\(\);\s*aggiornaCacheClienteDopoInvio/);
    assert.match(orders, /getElementById\("btn-annulla"\)[\s\S]*rimuoviBozzaCorrente\(\)/);
    assert.match(orders, /bozza-ripristinata-scarta[\s\S]*rimuoviBozzaCorrente\(\)/);
});

test("a restored draft refreshes the summary so it can be sent right away", () => {
    const source = readOrdiniScript();
    const start = source.indexOf("function ripristinaBozza(");
    const end = source.indexOf("\nfunction ", start + 1);
    const body = source.slice(start, end);
    const lastReturn = body.lastIndexOf("return true;");

    assert.ok(start >= 0 && lastReturn > 0);
    assert.ok(body.lastIndexOf("renderRiepilogo();", lastReturn) > body.indexOf("applicaContenutoBozza("));
});
