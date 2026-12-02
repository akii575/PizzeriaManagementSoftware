const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const page = fs.readFileSync(
    path.join(__dirname, "../src/main/resources/static/index.html"),
    "utf8"
);
const styles = fs.readFileSync(
    path.join(__dirname, "../src/main/resources/static/home.css"),
    "utf8"
);
const printerStatus = fs.readFileSync(
    path.join(__dirname, "../src/main/resources/static/printer-status.js"),
    "utf8"
);
const inventoryCard = page.match(/<a class="bibite-card"[\s\S]*?<\/a>/)?.[0];
const primaryAction = page.match(/<div class="home-actions">([\s\S]*?)<\/div>/)?.[1];

test("home presents one primary action, linked summary cards and printer status", () => {
    assert.ok(primaryAction);
    assert.equal([...primaryAction.matchAll(/<a\b/g)].length, 1);
    assert.match(primaryAction, /href="\/ordini\.html"/);
    assert.match(primaryAction, /<strong>Nuova comanda<\/strong>/);
    assert.match(primaryAction, /aria-hidden="true">\+<\/span>/);
    assert.doesNotMatch(primaryAction, /Tutti gli ordini|Consegne|Ritiri|Banco|Tavoli/);
    assert.match(styles, /\.home-new-order\s*\{[^}]*color:\s*#fff;/);

    for (const [tile, href, value, label] of [
        ["riepilogo-tavoli", "/tavoli.html", "tavoli-value", "tavoli-label"],
        ["riepilogo-consegne", "/consegne.html", "consegne-value", "consegne-label"],
        ["riepilogo-ritiri", "/ritiri.html", "ritiri-value", "ritiri-label"],
        ["riepilogo-banco", "/banco.html", "banco-value", "banco-label"],
        ["riepilogo-incasso", "/gestionale.html", "incasso-value", "incasso-label"]
    ]) {
        assert.match(page, new RegExp(`<a class="serata-tile" id="${tile}" href="${href}"(?: data-hide-for-staff)?>`));
        assert.match(page, new RegExp(`class="serata-value" id="${value}"`));
        assert.match(page, new RegExp(`class="serata-label" id="${label}"`));
    }
    assert.match(page, /id="riepilogo-incasso" href="\/gestionale\.html" data-hide-for-staff>/);
    assert.match(styles, /\.serata-value\s*\{[^}]*font-size:\s*2rem;[^}]*font-weight:\s*700;/);
    assert.match(styles, /#riepilogo-incasso\s*\{\s*grid-column:\s*1\s*\/\s*-1;/);
    assert.match(styles, /@media \(min-width: 1024px\)\s*\{\s*\.serata-grid\s*\{\s*grid-template-columns:\s*repeat\(4, minmax\(0, 1fr\)\);/);
    assert.doesNotMatch(styles, /@media \(min-width:\s*768px\)[^{]*\{[^}]*\.serata-grid[^}]*repeat\(3,/);
    assert.match(styles, /\.serata-grid\s*\{[^}]*grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\);/);
    assert.match(page, /<h2 id="printer-title">Stampa<\/h2>/);
    assert.match(page, /id="printer-status"/);
    assert.match(page, /<a class="forno-card" id="forno-card" href="\/ordini\.html" hidden>/);
    assert.equal([...page.matchAll(/data-forno-fascia=/g)].length, 5);
    assert.match(page, /<progress class="forno-card__barra" max="80" value="0"/);
    assert.match(page, /src="\/printer-status\.js"/);
    assert.match(printerStatus, /today\.tavoliPagati/);
    assert.match(printerStatus, /coperti · \$\{today\.tavoliPagati\} pagati/);
    assert.match(printerStatus, /publishPrinterStatus\(stampa\)/);
    assert.match(printerStatus, /window\.civico7PrinterStatus = stampa/);
    assert.match(printerStatus, /updateOven\(result\.forno\)/);
    assert.match(printerStatus, /ovenCard\.classList\.toggle\("is-quasi"/);
    assert.match(printerStatus, /ovenCard\.classList\.toggle\("is-pieno"/);
    assert.match(printerStatus, /const serviceDayFormatter = new Intl\.DateTimeFormat\("en-GB",\s*\{[\s\S]*?timeZone: "Europe\/Rome"[\s\S]*?hourCycle: "h23"/);
    assert.match(printerStatus, /parts\.day - \(parts\.hour < 5 \? 1 : 0\)/);
    assert.match(printerStatus, /if \(serviceDay !== currentServiceDayValue\) \{\s*currentServiceDayValue = serviceDay;\s*version = undefined;/);
    assert.match(styles, /\.forno-card__barra\.is-quasi\s*\{[^}]*accent-color:\s*#d78a00;/);
    assert.match(styles, /\.forno-card__barra\.is-pieno\s*\{[^}]*accent-color:\s*#c62828;/);
    assert.match(printerStatus, /\}, 15000\)/);
    assert.doesNotMatch(page, /controllo ordini ogni 10 secondi|installa-stampa-automatica\.bat/i);
});

test("home displays low beverage stock from the evening summary without rendering HTML strings", () => {
    assert.ok(inventoryCard);
    assert.match(inventoryCard, /href="\/magazzino\.html"/);
    assert.match(inventoryCard, /id="bibite-elenco"/);
    assert.match(printerStatus, /updateBeverageAlert\(result\.bibite\)/);
    assert.match(printerStatus, /beverageList\.textContent = alerts/);
    assert.doesNotMatch(printerStatus, /beverageList\.innerHTML/);
});
