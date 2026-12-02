const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const acorn = require("acorn");
const { readOrdiniSources } = require("./helpers/ordini-sorgenti");

const fixture = JSON.parse(
    fs.readFileSync(path.join(__dirname, "fixtures", "ordini-split-baseline.json"), "utf8")
);
const expectedScripts = [
    "ordini-stato.js",
    "ordini-clienti.js",
    "ordini-tavoli-forno.js",
    "ordini-intestazione.js",
    "ordini-convenzione.js",
    "ordini-extra.js",
    "ordini-prodotti.js",
    "ordini-riepilogo.js",
    "ordini-bozza-pagina.js",
    "ordini.js"
];
const expectedStyles = [
    "ordini-base.css",
    "ordini-intestazione.css",
    "ordini-prodotti.css",
    "ordini-extra.css",
    "ordini-riepilogo.css",
    "ordini-responsive.css"
];

function namesFromPattern(pattern, names) {
    if (!pattern) return;
    if (pattern.type === "Identifier") names.push(pattern.name);
    else if (pattern.type === "RestElement") namesFromPattern(pattern.argument, names);
    else if (pattern.type === "AssignmentPattern") namesFromPattern(pattern.left, names);
    else if (pattern.type === "ArrayPattern") pattern.elements.forEach(item => namesFromPattern(item, names));
    else if (pattern.type === "ObjectPattern") {
        pattern.properties.forEach(property => namesFromPattern(property.value || property.argument, names));
    }
}

function topLevelNames(scripts) {
    const names = [];
    for (const script of scripts) {
        const ast = acorn.parse(script.source, { ecmaVersion: "latest", sourceType: "script" });
        for (const node of ast.body) {
            if (node.type === "FunctionDeclaration" || node.type === "ClassDeclaration") {
                names.push(node.id.name);
            } else if (node.type === "VariableDeclaration") {
                node.declarations.forEach(declaration => namesFromPattern(declaration.id, names));
            }
        }
    }
    return names;
}

test("order-page scripts and styles follow their declared HTML order", () => {
    const sources = readOrdiniSources();
    assert.deepEqual(sources.scripts.map(file => file.file), expectedScripts);
    assert.deepEqual(sources.styles.map(file => file.file), expectedStyles);

    const directory = path.join(__dirname, "..", "src", "main", "resources", "static");
    const html = fs.readFileSync(path.join(directory, "ordini.html"), "utf8");
    const scriptFiles = Array.from(
        html.matchAll(/<script\b[^>]*\bsrc="\/([^"?#]+\.js)/g),
        match => match[1]
    );
    const productUiIndex = scriptFiles.indexOf("prodotti-ui.js");
    assert.deepEqual(
        scriptFiles.slice(productUiIndex + 1, productUiIndex + 1 + expectedScripts.length),
        expectedScripts
    );
    assert.equal(scriptFiles[productUiIndex + 1 + expectedScripts.length], "theme.js");
    assert.equal(scriptFiles[productUiIndex + 2 + expectedScripts.length], "nav.js");
});

test("split order scripts retain the original top-level declarations", () => {
    const names = topLevelNames(readOrdiniSources().scripts);
    assert.equal(names.length, new Set(names).size);
    assert.deepEqual([...names].sort(), fixture.topLevelNames);
});

test("split order styles preserve the original stylesheet content", () => {
    const { styles } = readOrdiniSources();
    const content = styles.map(file => file.source.replace(/^\/\* Ordini: [^\r\n]*\*\/(?:\r?\n)?/, "")).join("");
    const normalized = content.replace(/\r\n/g, "\n");
    assert.equal(crypto.createHash("sha256").update(normalized).digest("hex"), fixture.cssSha256);
});

test("every extracted order source file stays below 900 lines", () => {
    const { scripts, styles } = readOrdiniSources();
    for (const file of [...scripts, ...styles]) {
        assert.ok(file.source.split(/\r?\n/).length < 900, `${file.file} exceeds 900 lines`);
    }
});
