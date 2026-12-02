const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const consegneUI = require("../src/main/resources/static/consegne-ui");

function createPageContext(pageScript, currentAccount = { admin: true, staff: false, delivery: false }, orders = []) {
    const elements = new Map();
    const listeners = new Map();
    const elementListeners = new Map();
    const bodyListeners = new Map();
    const requests = [];
    const requestBodies = [];
    const intervals = new Map();
    const renderCounts = new Map();
    const renderedCards = [];
    const renderedMarkup = new Map();
    const renderedOptions = [];
    const detailControllers = [];
    let nextIntervalId = 0;
    let clock = 1_000;

    function element(id) {
        if (!elements.has(id)) {
            let innerMarkup = "";
            const value = {
                addEventListener(name, callback) {
                    if (!elementListeners.has(id)) elementListeners.set(id, new Map());
                    const byName = elementListeners.get(id);
                    if (!byName.has(name)) byName.set(name, []);
                    byName.get(name).push(callback);
                },
                querySelectorAll() { return []; },
                contains() { return true; },
                insertAdjacentHTML(_position, markup) {
                    renderedCards.push(String(markup));
                    renderedMarkup.set(id, (renderedMarkup.get(id) || "") + String(markup));
                    renderCounts.set(id, (renderCounts.get(id) || 0) + 1);
                },
                replaceChildren() {
                    renderedCards.length = 0;
                    renderedMarkup.set(id, "");
                    renderCounts.set(id, (renderCounts.get(id) || 0) + 1);
                },
                showModal() { this.open = true; },
                close() { this.open = false; },
                open: false,
                className: "",
                value: "",
            };
            Object.defineProperty(value, "innerHTML", {
                get() { return innerMarkup; },
                set(nextMarkup) {
                    innerMarkup = String(nextMarkup);
                    if (id.startsWith("lista-")) {
                        renderedCards.length = 0;
                        renderedMarkup.set(id, innerMarkup);
                    }
                    renderCounts.set(id, (renderCounts.get(id) || 0) + 1);
                }
            });
            Object.defineProperty(value, "textContent", {
                get() { return this._textContent || ""; },
                set(text) { this._textContent = String(text); }
            });
            elements.set(id, value);
        }
        return elements.get(id);
    }

    class PageDate extends Date {
        constructor(...args) {
            super(...(args.length ? args : [clock]));
        }
        static now() {
            return clock;
        }
    }

    const document = {
        body: {
            dataset: { serviceType: "" },
            addEventListener(name, callback) {
                if (!bodyListeners.has(name)) bodyListeners.set(name, []);
                bodyListeners.get(name).push(callback);
            },
            classList: { add() {}, remove() {} }
        },
        visibilityState: "visible",
        getElementById: element,
        addEventListener(name, callback) {
            if (!listeners.has(name)) listeners.set(name, []);
            listeners.get(name).push(callback);
        }
    };
    const context = {
        document,
        window: {
            authReady: Promise.resolve(true),
            currentAccount,
            consegneUI,
            htmlUtils: {
                escapeHtml(value) {
                    return String(value).replace(/[&<>"']/g, character => ({
                        "&": "&amp;",
                        "<": "&lt;",
                        ">": "&gt;",
                        "\"": "&quot;",
                        "'": "&#39;"
                    })[character]);
                }
            },
            orderCard: {
                bindReprints() {
                    const controller = {
                        dialog: { contains() { return false; } },
                        refreshCalls: 0,
                        openCalls: [],
                        isOpen() { return false; },
                        openOrder(...args) { controller.openCalls.push(args); },
                        refresh() { controller.refreshCalls++; }
                    };
                    detailControllers.push(controller);
                    return controller;
                },
                bindDateFilter() {},
                currentServiceDate() { return "2026-03-29"; },
                createExpansionState() {
                    let openOrder = null;
                    return {
                        isOpen(number) { return openOrder === String(number); },
                        toggle(number) { openOrder = openOrder === String(number) ? null : String(number); }
                    };
                },
                render(order, options) {
                    renderedOptions.push(options);
                    return `|#${order.numero}|`;
                }
            }
        },
        fetch: async (url, options = {}) => {
            requests.push(String(url));
            requestBodies.push(options.body ? JSON.parse(options.body) : null);
            if (String(url).startsWith("/api/ordini/")) {
                return {
                    ok: true,
                    async json() { return { statoConsegna: "consegnata", consegnataAlle: "2026-03-29T18:00:00.000Z" }; }
                };
            }
            const body = String(url).startsWith("/api/menu")
                ? []
                : String(url).includes("versione=")
                    ? { invariato: true, versione: 4 }
                    : { versione: 4, ordini: orders };
            return { ok: true, async json() { return body; } };
        },
        setInterval(callback, delay) {
            const id = ++nextIntervalId;
            intervals.set(id, { callback, delay });
            return id;
        },
        clearInterval(id) {
            intervals.delete(id);
        },
        Intl,
        Date: PageDate,
        Promise,
        URLSearchParams,
        Set
    };

    vm.runInNewContext(pageScript, context);
    return {
        document,
        intervals,
        listeners,
        elementListeners,
        requests,
        requestBodies,
        renderCounts,
        renderedCards,
        renderedMarkup,
        renderedOptions,
        detailControllers,
        bodyListeners,
        element,
        clickBody(button) {
            const event = {
                target: {
                    closest(selector) {
                        return selector === "[data-stato-consegna]" ? button : null;
                    }
                }
            };
            for (const listener of bodyListeners.get("click") || []) listener(event);
        },
        advance(milliseconds) {
            clock += milliseconds;
        }
    };
}

async function flushPagePromises() {
    await new Promise(resolve => setImmediate(resolve));
}

test("searching a number finds that exact order, with or without the hash sign", async () => {
    const scriptPath = path.join(__dirname, "../src/main/resources/static/gestionale.js");
    const state = createPageContext(fs.readFileSync(scriptPath, "utf8"), undefined, [
        { numero: 4, totale: 0, tavoloOCliente: "Tavolo 1" },
        { numero: 14, totale: 0, tavoloOCliente: "Tavolo 2" },
        { numero: 40, totale: 0, tavoloOCliente: "Tavolo 3" }
    ]);
    await flushPagePromises();
    const search = text => {
        state.element("filtro").value = text;
        for (const listener of state.elementListeners.get("filtro")?.get("input") || []) listener();
        return state.renderedMarkup.get("lista-ordini");
    };

    for (const text of ["4", "#4"]) {
        const markup = search(text);
        assert.match(markup, /\|#4\|/);
        assert.doesNotMatch(markup, /\|#(?:14|40)\|/);
    }
    assert.match(search("tavolo 3"), /\|#40\|/);

    const deliveries = createPageContext(
        fs.readFileSync(path.join(__dirname, "../src/main/resources/static/consegne.js"), "utf8"),
        undefined,
        [
            { numero: 31, totale: 5, orario: "19:00", statoConsegna: "da_consegnare", indirizzoConsegna: "Via Uno" },
            { numero: 3, totale: 7, orario: "19:30", statoConsegna: "da_consegnare", indirizzoConsegna: "Via Tre" }
        ]
    );
    await flushPagePromises();
    deliveries.element("filtro").value = "#31";
    for (const listener of deliveries.elementListeners.get("filtro")?.get("input") || []) listener();
    assert.match(deliveries.renderedMarkup.get("lista-consegne"), /\|#31\|/);
    assert.doesNotMatch(deliveries.renderedMarkup.get("lista-consegne"), /\|#3\|/);
});

test("the all-orders list sorts newest order numbers first", async () => {
    const scriptPath = path.join(__dirname, "../src/main/resources/static/gestionale.js");
    const state = createPageContext(fs.readFileSync(scriptPath, "utf8"), undefined, [
        { numero: 2, totale: 0 },
        { numero: 10, totale: 0 },
        { numero: 4, totale: 0 }
    ]);
    await flushPagePromises();

    assert.deepEqual(state.renderedCards, ["|#10|", "|#4|", "|#2|"]);
});

test("the delivery list contains only active deliveries sorted by requested time", async () => {
    const scriptPath = path.join(__dirname, "../src/main/resources/static/consegne.js");
    const state = createPageContext(fs.readFileSync(scriptPath, "utf8"), undefined, [
        { numero: 2, totale: 0, orario: "20:30", statoConsegna: "da_consegnare" },
        { numero: 7, totale: 0, orario: "19:30", statoConsegna: "in_consegna" },
        { numero: 9, totale: 0, dataOra: "2026-10-27T18:00:00.000Z", statoConsegna: "da_consegnare" },
        { numero: 8, totale: 0, dataOra: "2026-10-27T17:30:00.000Z", statoConsegna: "consegnata", consegnataAlle: "2026-10-27T19:30:00.000Z" },
        { numero: 4, totale: 0, dataOra: "2026-10-27T18:30:00.000Z", statoConsegna: "consegnata", consegnataAlle: "2026-10-27T20:30:00.000Z" }
    ]);
    await flushPagePromises();

    const markup = state.renderedMarkup.get("lista-consegne");
    const orderNumbers = ["7", "2", "9"].map(numero => markup.indexOf(`|#${numero}|`));
    assert.ok(orderNumbers.every(index => index >= 0));
    assert.deepEqual(orderNumbers, [...orderNumbers].sort((first, second) => first - second));
    assert.doesNotMatch(markup, /\|#(?:4|8)\|/);
    assert.equal(state.element("apri-riepilogo-consegne").textContent, "Riepilogo (2)");
    assert.equal(state.element("apri-riepilogo-consegne").disabled, false);
    assert.equal(
        state.element("riepilogo-stati-consegna").textContent,
        "2 da consegnare · 1 in consegna · 2 consegnate"
    );
});

function choosePayment(state, value) {
    const event = {
        target: {
            closest(selector) {
                return selector === "[data-pagamento-consegna]" ? { dataset: { pagamentoConsegna: value } } : null;
            }
        }
    };
    for (const listener of state.elementListeners.get("pagamento-consegna-dialog")?.get("click") || []) {
        listener(event);
    }
}

test("cancelling the payment question keeps the delivery active and sends nothing", async () => {
    const scriptPath = path.join(__dirname, "../src/main/resources/static/consegne.js");
    const state = createPageContext(fs.readFileSync(scriptPath, "utf8"), undefined, [
        { numero: 12, totale: 9, orario: "19:00", statoConsegna: "in_consegna", statoPagamento: "non_pagato" }
    ]);
    await flushPagePromises();
    const requestsBefore = state.requests.length;

    state.clickBody({ dataset: { numero: "12", statoConsegna: "consegnata" } });
    await flushPagePromises();
    choosePayment(state, "annulla");
    await flushPagePromises();

    assert.equal(state.element("pagamento-consegna-dialog").open, false);
    assert.equal(state.requests.length, requestsBefore);
    assert.match(state.renderedMarkup.get("lista-consegne"), /\|#12\|/);
});

test("an already paid delivery is completed without asking how it was paid", async () => {
    const scriptPath = path.join(__dirname, "../src/main/resources/static/consegne.js");
    const state = createPageContext(fs.readFileSync(scriptPath, "utf8"), undefined, [
        { numero: 13, totale: 9, orario: "19:00", statoConsegna: "in_consegna", statoPagamento: "pagato" }
    ]);
    await flushPagePromises();

    state.clickBody({ dataset: { numero: "13", statoConsegna: "consegnata" } });
    await flushPagePromises();

    assert.equal(state.element("pagamento-consegna-dialog").open, false);
    assert.deepEqual(state.requestBodies.at(-1), { statoConsegna: "consegnata" });
    assert.doesNotMatch(state.renderedMarkup.get("lista-consegne"), /\|#13\|/);
});

test("a delivery leaves the active list immediately after it becomes completed", async () => {
    const scriptPath = path.join(__dirname, "../src/main/resources/static/consegne.js");
    const state = createPageContext(fs.readFileSync(scriptPath, "utf8"), undefined, [
        { numero: 11, totale: 12, orario: "18:30", statoConsegna: "in_consegna" }
    ]);
    await flushPagePromises();
    assert.match(state.renderedMarkup.get("lista-consegne"), /\|#11\|/);

    state.clickBody({
        dataset: { numero: "11", statoConsegna: "consegnata" }
    });
    await flushPagePromises();

    // Prima chiede come ha pagato il cliente: la consegna resta in lista finche' non si sceglie.
    assert.equal(state.element("pagamento-consegna-dialog").open, true);
    assert.match(state.renderedMarkup.get("lista-consegne"), /\|#11\|/);
    choosePayment(state, "pos");
    await flushPagePromises();

    assert.equal(state.element("pagamento-consegna-dialog").open, false);
    assert.deepEqual(state.requestBodies.at(-1), { statoConsegna: "consegnata", statoPagamento: "pos" });
    assert.doesNotMatch(state.renderedMarkup.get("lista-consegne"), /\|#11\|/);
    assert.equal(state.renderedMarkup.get("lista-consegne"), '<div class="vuoto">Nessuna consegna da fare</div>');
    assert.equal(state.element("apri-riepilogo-consegne").textContent, "Riepilogo (1)");
});

test("the completed-delivery dialog shows filtered totals, groups and payment summaries", async () => {
    const scriptPath = path.join(__dirname, "../src/main/resources/static/consegne.js");
    const state = createPageContext(fs.readFileSync(scriptPath, "utf8"), undefined, [
        {
            numero: 21,
            totale: 10,
            orario: "15:00",
            statoConsegna: "consegnata",
            statoPagamento: "pos",
            indirizzoConsegna: "Via Alfa 1",
            consegnataAlle: "2026-03-29T14:15:00.000Z"
        },
        {
            numero: 22,
            totale: 2.5,
            orario: "20:00",
            statoConsegna: "consegnata",
            statoPagamento: "non_pagato",
            indirizzoConsegna: "Via Beta 2",
            consegnataAlle: "2026-03-29T18:20:00.000Z"
        },
        {
            numero: 23,
            totale: 1,
            orario: "15:30",
            statoConsegna: "consegnata",
            statoPagamento: "in_attesa",
            indirizzoConsegna: "Via Gamma 3"
        }
    ]);
    await flushPagePromises();
    const markup = state.element("riepilogo-consegne-dialog").innerHTML;

    assert.match(markup, /Totale giornata · 3 consegne · 13,50.{0,2}€/);
    assert.match(markup, /<h3>Mattina<\/h3>/);
    assert.match(markup, /<h3>Sera<\/h3>/);
    assert.match(markup, /POS/);
    assert.match(markup, /Pagato/);
    assert.match(markup, /Non pagato · contanti/);
    assert.match(markup, /Da verificare/);
    assert.match(markup, /data-riepilogo-ordine="21"/);
    assert.match(markup, /Via Beta 2/);
    assert.match(markup, /16:15/);
});

test("search filters the completed-delivery count and rows and disables the button at zero", async () => {
    const scriptPath = path.join(__dirname, "../src/main/resources/static/consegne.js");
    const state = createPageContext(fs.readFileSync(scriptPath, "utf8"), undefined, [
        { numero: 31, totale: 5, orario: "12:00", statoConsegna: "consegnata", indirizzoConsegna: "Via Uno" },
        { numero: 32, totale: 7, orario: "18:00", statoConsegna: "consegnata", indirizzoConsegna: "Via Due" }
    ]);
    await flushPagePromises();
    assert.equal(state.element("apri-riepilogo-consegne").textContent, "Riepilogo (2)");
    state.element("filtro").value = "Via Uno";
    for (const listener of state.elementListeners.get("filtro")?.get("input") || []) listener();

    assert.equal(state.element("apri-riepilogo-consegne").textContent, "Riepilogo (1)");
    assert.match(state.element("riepilogo-consegne-dialog").innerHTML, /Via Uno/);
    assert.doesNotMatch(state.element("riepilogo-consegne-dialog").innerHTML, /Via Due/);

    state.element("filtro").value = "irreperibile";
    for (const listener of state.elementListeners.get("filtro")?.get("input") || []) listener();
    assert.equal(state.element("apri-riepilogo-consegne").textContent, "Riepilogo (0)");
    assert.equal(state.element("apri-riepilogo-consegne").disabled, true);
});

test("the summary dialog opens from its button and opens the selected order detail", async () => {
    const scriptPath = path.join(__dirname, "../src/main/resources/static/consegne.js");
    const order = {
        numero: 41,
        totale: 9,
        orario: "18:30",
        statoConsegna: "consegnata",
        indirizzoConsegna: "Via Centro 4"
    };
    const state = createPageContext(fs.readFileSync(scriptPath, "utf8"), undefined, [order]);
    await flushPagePromises();

    for (const listener of state.elementListeners.get("apri-riepilogo-consegne")?.get("click") || []) listener();
    assert.equal(state.element("riepilogo-consegne-dialog").open, true);

    const row = { dataset: { riepilogoOrdine: "41" } };
    const event = {
        target: {
            closest(selector) {
                if (selector === "[data-riepilogo-ordine]") return row;
                return null;
            }
        }
    };
    for (const listener of state.elementListeners.get("riepilogo-consegne-dialog")?.get("click") || []) listener(event);

    assert.equal(state.detailControllers[0].openCalls.length, 1);
    assert.equal(state.detailControllers[0].openCalls[0][0], order);
    assert.equal(state.detailControllers[0].openCalls[0][1], row);
});

for (const [page, listId] of [
    ["gestionale.js", "lista-ordini"],
    ["consegne.js", "lista-consegne"]
]) {
    test(`${page} refreshes the open detail after a manual list redraw`, async () => {
        const scriptPath = path.join(__dirname, "../src/main/resources/static", page);
        const state = createPageContext(fs.readFileSync(scriptPath, "utf8"), undefined, [
            {
                numero: 42,
                tipo: page === "consegne.js" ? "consegna" : "tavolo",
                totale: 5,
                orario: "19:30",
                righe: []
            }
        ]);
        await flushPagePromises();
        const detailController = state.detailControllers[0];
        assert.ok(detailController);
        const initialRefreshCalls = detailController.refreshCalls;

        for (const listener of state.elementListeners.get("aggiorna")?.get("click") || []) listener();
        await flushPagePromises();

        assert.ok(state.renderedOptions.length >= 2);
        assert.ok(detailController.refreshCalls > initialRefreshCalls);
        assert.equal(state.renderedMarkup.get(listId).includes("|#42|"), true);
    });
}

for (const [page, endpoint, interval, listId] of [
    ["gestionale.js", "/api/ordini", 15_000, "lista-ordini"],
    ["consegne.js", "/api/consegne", 15_000, "lista-consegne"]
]) {
    test(`${page} polls by version, forces full refreshes, and pauses while hidden`, async () => {
        const scriptPath = path.join(__dirname, "../src/main/resources/static", page);
        const state = createPageContext(fs.readFileSync(scriptPath, "utf8"));
        await flushPagePromises();

        assert.equal(state.requests.filter(url => url === "/api/menu").length, 1);
        assert.equal(state.requests.filter(url => url.startsWith(endpoint)).length, 1);
        assert.doesNotMatch(state.requests.find(url => url.startsWith(endpoint)), /versione=/);
        assert.deepEqual([...state.intervals.values()].map(timer => timer.delay), [interval]);

        const beforeUnchangedPoll = state.renderCounts.get(listId) || 0;
        await [...state.intervals.values()][0].callback();
        assert.match(state.requests.filter(url => url.startsWith(endpoint))[1], /versione=4/);
        assert.equal(state.renderCounts.get(listId) || 0, beforeUnchangedPoll);

        // Dopo 2 minuti si controlla ancora solo la versione (una lettura): la rilettura completa
        // di sicurezza avviene ogni 10 minuti.
        state.advance(120_000);
        await [...state.intervals.values()][0].callback();
        assert.match(state.requests.filter(url => url.startsWith(endpoint))[2], /versione=4/);

        state.advance(480_000);
        await [...state.intervals.values()][0].callback();
        assert.equal(state.requests.filter(url => url.startsWith(endpoint)).length, 4);
        assert.doesNotMatch(state.requests.filter(url => url.startsWith(endpoint))[3], /versione=/);

        state.element("data").value = "2026-11-18";
        for (const listener of state.elementListeners.get("data")?.get("change") || []) listener();
        await flushPagePromises();
        assert.doesNotMatch(state.requests.filter(url => url.startsWith(endpoint))[4], /versione=/);

        for (const listener of state.elementListeners.get("aggiorna")?.get("click") || []) listener();
        await flushPagePromises();
        assert.doesNotMatch(state.requests.filter(url => url.startsWith(endpoint))[5], /versione=/);

        state.document.visibilityState = "hidden";
        for (const listener of state.listeners.get("visibilitychange") || []) listener();
        await flushPagePromises();
        assert.equal(state.requests.filter(url => url.startsWith(endpoint)).length, 6);
        assert.equal(state.intervals.size, 0);

        state.document.visibilityState = "visible";
        for (const listener of state.listeners.get("visibilitychange") || []) listener();
        await flushPagePromises();
        assert.equal(state.requests.filter(url => url.startsWith(endpoint)).length, 7);
        assert.doesNotMatch(state.requests.filter(url => url.startsWith(endpoint))[6], /versione=/);
        assert.equal(state.requests.filter(url => url === "/api/menu").length, 1);
        assert.deepEqual([...state.intervals.values()].map(timer => timer.delay), [interval]);
    });
}

test("gestionale always polls while visible and pauses only while hidden", async () => {
    const scriptPath = path.join(__dirname, "../src/main/resources/static/gestionale.js");
    const state = createPageContext(fs.readFileSync(scriptPath, "utf8"));
    await flushPagePromises();
    assert.equal(state.intervals.size, 1);
    assert.doesNotMatch(fs.readFileSync(scriptPath, "utf8"), /autoAggiorna/);

    state.document.visibilityState = "hidden";
    for (const listener of state.listeners.get("visibilitychange") || []) listener();
    assert.equal(state.intervals.size, 0);
    state.document.visibilityState = "visible";
    for (const listener of state.listeners.get("visibilitychange") || []) listener();
    await flushPagePromises();

    const orderRequests = state.requests.filter(url => url.startsWith("/api/ordini"));
    assert.equal(orderRequests.length, 2);
    assert.doesNotMatch(orderRequests[1], /versione=/);
    assert.equal(state.intervals.size, 1);
});

test("delivery accounts do not request the staff-only menu API", async () => {
    const scriptPath = path.join(__dirname, "../src/main/resources/static/consegne.js");
    const state = createPageContext(fs.readFileSync(scriptPath, "utf8"), {
        admin: false,
        staff: false,
        delivery: true
    }, [{
        numero: 15,
        tipo: "consegna",
        orario: "19:30",
        telefonoConsegna: "3331234567"
    }]);
    await flushPagePromises();

    assert.equal(state.requests.filter(url => url === "/api/menu").length, 0);
    assert.equal(state.requests.filter(url => url.startsWith("/api/consegne")).length, 1);
    assert.ok(state.renderedOptions.some(options => options.deliveryMode && options.isRider));
});
