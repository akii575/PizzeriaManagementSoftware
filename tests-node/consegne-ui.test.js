const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {
    fasciaConsegna,
    ordinaConsegneAttive,
    totaliFascia,
} = require("../src/main/resources/static/consegne-ui");

const staticDirectory = path.join(__dirname, "..", "src", "main", "resources", "static");

test("delivery bands use requested time and fall back to Rome creation time across DST", () => {
    assert.equal(fasciaConsegna({ orario: "15:59" }), "mattina");
    assert.equal(fasciaConsegna({ orario: "16:00" }), "sera");
    assert.equal(fasciaConsegna({ orario: "00:30" }), "sera");
    assert.equal(fasciaConsegna({ orario: "05:00" }), "mattina");
    assert.equal(fasciaConsegna({ dataOra: "2026-07-01T14:30:00.000Z" }), "sera");
    assert.equal(fasciaConsegna({ dataOra: "2026-07-01T13:59:00.000Z" }), "mattina");
    assert.equal(fasciaConsegna({ orario: "15:59", dataOra: "2026-07-01T14:30:00.000Z" }), "mattina");
});

test("delivery totals sum integer cents by payment state and include completed orders", () => {
    const orders = [
        { orario: "15:00", totale: 10.1, statoPagamento: "pos" },
        { orario: "15:30", totale: 0.2, statoPagamento: "pagato" },
        { orario: "15:45", totale: 0.3, statoPagamento: "non_pagato" },
        { orario: "15:50", totale: 1.005, statoConsegna: "consegnata" },
        { orario: "20:00", totale: 0.1, statoPagamento: "pos", statoConsegna: "consegnata" },
        { orario: "20:30", totale: 2, statoPagamento: "in_attesa" }
    ];

    assert.deepEqual(totaliFascia(orders), {
        mattina: {
            consegne: 4,
            totaleCentesimi: 1161,
            pos: { consegne: 1, totaleCentesimi: 1010 },
            pagato: { consegne: 1, totaleCentesimi: 20 },
            nonPagato: { consegne: 1, totaleCentesimi: 30 },
            daVerificare: { consegne: 1, totaleCentesimi: 101 }
        },
        sera: {
            consegne: 2,
            totaleCentesimi: 210,
            pos: { consegne: 1, totaleCentesimi: 10 },
            pagato: { consegne: 0, totaleCentesimi: 0 },
            nonPagato: { consegne: 0, totaleCentesimi: 0 },
            daVerificare: { consegne: 1, totaleCentesimi: 200 }
        }
    });
});

test("active delivery list excludes completed orders and sorts by requested time then number", () => {
    const orders = [
        { numero: 4, orario: "20:30", statoConsegna: "da_consegnare" },
        { numero: 2, orario: "19:30", statoConsegna: "in_consegna" },
        { numero: 5, orario: "19:30", statoConsegna: "da_consegnare" },
        { numero: 1, orario: "17:00", statoConsegna: "consegnata" }
    ];

    assert.deepEqual(
        ordinaConsegneAttive(orders).map(ordine => ordine.numero),
        [2, 5, 4]
    );
    orders[0].statoConsegna = "consegnata";
    assert.deepEqual(
        ordinaConsegneAttive(orders).map(ordine => ordine.numero),
        [2, 5]
    );
    assert.deepEqual(ordinaConsegneAttive([]), []);
});

test("delivery page has no collapsible sections and styles the responsive summary dialog", () => {
    const html = fs.readFileSync(path.join(staticDirectory, "consegne.html"), "utf8");
    const styles = fs.readFileSync(path.join(staticDirectory, "consegne.css"), "utf8");
    const script = fs.readFileSync(path.join(staticDirectory, "consegne.js"), "utf8");

    assert.ok(html.indexOf('<script src="/consegne-ui.js"></script>') < html.indexOf('<script src="/consegne.js"></script>'));
    assert.match(script, /^const CONSEGNE_INIZIO_SERA = "16:00";/);
    assert.doesNotMatch(html, /<details\b/i);
    assert.doesNotMatch(script, /<details\b|consegne-fascia__summary|aperturaFasce/);
    assert.match(html, /id="apri-riepilogo-consegne"/);
    assert.match(html, /<dialog id="riepilogo-consegne-dialog"/);
    assert.match(styles, /\.consegne-riepilogo-dialog\s*\{[^}]*width:\s*min\(640px,\s*calc\(100% - 32px\)\)/);
    assert.match(styles, /\.consegne-riepilogo-dialog\s*\{[^}]*height:\s*min\(620px,\s*calc\(100dvh - 32px\)\)/);
    assert.match(styles, /\.consegne-riepilogo-dialog__contenuto\s*\{[^}]*flex:\s*1 1 auto;[^}]*min-height:\s*0;[^}]*overflow:\s*auto/);
    // Totale giornata e fasce usano la stessa griglia di riquadri.
    assert.doesNotMatch(styles, /--compatto/);
    // POS, Pagato e Non pagato sulla stessa riga su ogni schermo.
    assert.match(styles, /\.consegne-riepilogo__pagamenti\s*\{[^}]*grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/);
    assert.doesNotMatch(styles, /@media[^{]*\{[^@]*\.consegne-riepilogo__pagamenti\s*\{[^}]*grid-template-columns/);
    assert.match(styles, /\.consegne-fascia__totale--contanti/);
});

test("active deliveries follow the service day: after midnight comes last", () => {
    const { ordinaConsegneAttive } = require("../src/main/resources/static/consegne-ui");
    const ordini = [
        { numero: 1, orario: "00:30", statoConsegna: "da_consegnare" },
        { numero: 2, orario: "20:00", statoConsegna: "in_consegna" },
        { numero: 3, orario: "12:15", statoConsegna: "da_consegnare" },
        { numero: 4, orario: "23:45", statoConsegna: "da_consegnare" },
        { numero: 5, orario: "", statoConsegna: "da_consegnare" },
        { numero: 6, orario: "21:00", statoConsegna: "consegnata" }
    ];

    assert.deepEqual(ordinaConsegneAttive(ordini).map(ordine => ordine.numero), [3, 2, 4, 1, 5]);
});

test("the summary button sits on the right of the count and total row", () => {
    const html = fs.readFileSync(path.join(__dirname, "..", "src", "main", "resources", "static", "consegne.html"), "utf8");
    const styles = fs.readFileSync(path.join(__dirname, "..", "src", "main", "resources", "static", "consegne.css"), "utf8");

    assert.match(html, /<p id="riepilogo-stati-consegna"[^>]*>[^<]*<\/p>\s*<div class="consegne-stato-riga">\s*<section class="metriche"[\s\S]*?<\/section>\s*<button id="apri-riepilogo-consegne"/);
    assert.match(styles, /\.consegne-stato-riga\s*\{[^}]*display:\s*flex/);
    assert.match(styles, /\.consegne-riepilogo-apri\s*\{[^}]*margin:\s*0 0 0 auto/);
    assert.match(styles, /\.consegne-riepilogo-apri\s*\{[^}]*white-space:\s*nowrap/);
});

test("staff accounts see completed deliveries without the day's money totals", () => {
    const script = fs.readFileSync(path.join(__dirname, "../src/main/resources/static/consegne.js"), "utf8");

    assert.match(script, /const nascondiTotali = window\.currentAccount\?\.staff === true;/);
    assert.match(script, /\$\{nascondiTotali \? "" : totaliPagamentoMarkup\(totale\)\}/);
    assert.match(script, /\$\{nascondiTotali \? "" : totaliPagamentoMarkup\(totaleFascia\)\}/);
});
