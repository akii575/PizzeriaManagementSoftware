const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const sourceDirectory = path.join(root, "src", "main", "resources", "static");
const publicDirectory = path.join(root, "public");

function listFiles(directory) {
    return fs.readdirSync(directory, { withFileTypes: true })
        .flatMap(entry => {
            const file = path.join(directory, entry.name);
            return entry.isDirectory() ? listFiles(file) : [file];
        });
}

test("public JavaScript and CSS assets are smaller than their sources", () => {
    const scripts = listFiles(publicDirectory)
        .filter(file => file.endsWith(".js")
            && path.relative(publicDirectory, file) !== path.join("vendor", "chart.umd.js"));
    const styles = listFiles(publicDirectory).filter(file => file.endsWith(".css"));

    for (const file of [...scripts, ...styles]) {
        const relative = path.relative(publicDirectory, file);
        const source = path.join(sourceDirectory, relative);
        assert.ok(fs.existsSync(source), `missing source for ${relative}`);
        assert.ok(
            fs.statSync(file).size < fs.statSync(source).size,
            `${relative} was not reduced`
        );
    }

    for (const file of scripts) {
        assert.doesNotThrow(
            () => new vm.Script(fs.readFileSync(file, "utf8"), { filename: file }),
            `invalid JavaScript in ${path.relative(publicDirectory, file)}`
        );
    }
});

test("minified classic order scripts retain top-level names and their script format", () => {
    const sourcePath = path.join(sourceDirectory, "ordini-stato.js");
    const outputPath = path.join(publicDirectory, "ordini-stato.js");
    const source = fs.readFileSync(sourcePath, "utf8");
    const output = fs.readFileSync(outputPath, "utf8");

    for (const name of ["stato", "tipoOrdine"]) {
        assert.match(source, new RegExp(`\\b(?:const|let) ${name}\\b`));
        assert.match(output, new RegExp(`\\b(?:const|let) ${name}\\b`));
    }
    assert.doesNotMatch(output, /^\s*["']use strict["'];/);
    assert.doesNotMatch(output, /^\s*(?:\(\(\)=>|!function)/);
});

test("minified order CSS retains its base selectors", () => {
    const styles = fs.readFileSync(path.join(publicDirectory, "ordini-base.css"), "utf8");
    for (const selector of [".container", ".navigazione", ".tavolo-input", ".riepilogo"]) {
        assert.ok(styles.includes(selector), `missing selector ${selector}`);
    }
});

test("Chart.js is copied without further minification", () => {
    const source = fs.readFileSync(path.join(root, "node_modules", "chart.js", "dist", "chart.umd.js"));
    const copied = fs.readFileSync(path.join(publicDirectory, "vendor", "chart.umd.js"));

    assert.deepEqual(copied, source);
});
