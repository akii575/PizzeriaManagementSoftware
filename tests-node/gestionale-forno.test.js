const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const staticDirectory = path.join(__dirname, "../src/main/resources/static");
const page = fs.readFileSync(path.join(staticDirectory, "gestionale.html"), "utf8");
const script = fs.readFileSync(path.join(staticDirectory, "gestionale.js"), "utf8");
const styles = fs.readFileSync(path.join(staticDirectory, "gestionale.css"), "utf8");

test("the order dashboard loads the oven calculation before rendering", () => {
    const sharedHtml = page.indexOf('src="/html-utils.js"');
    const ovenScript = page.indexOf('src="/prodotti-ui.js"');
    const dashboardScript = page.indexOf('src="/gestionale.js"');

    assert.ok(sharedHtml >= 0 && ovenScript > sharedHtml && dashboardScript > ovenScript);
    assert.match(page, /id="avviso-forno"[^>]*role="status"[^>]*aria-live="polite"[^>]*hidden/);
    assert.match(script, /window\.prodottiUI\.calcolaCaricoForno\(/);
    assert.match(script, /window\.prodottiUI\.riepilogoCaricoForno\(fasce\)/);
    assert.match(script, /function render\(\) \{\s*aggiornaAvvisoForno\(\);/);
    assert.match(styles, /\.avviso-forno\.is-pieno\s*\{/);
    assert.match(styles, /\.avviso-forno\[hidden\]\s*\{\s*display:\s*none;/);
});
