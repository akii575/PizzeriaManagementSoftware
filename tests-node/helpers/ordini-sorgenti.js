// Reads order-page scripts and styles in the same order used by ordini.html.
const fs = require("node:fs");
const path = require("node:path");

const staticDirectory = path.join(__dirname, "..", "..", "src", "main", "resources", "static");

function readOrdiniSources(directory = staticDirectory) {
    const html = fs.readFileSync(path.join(directory, "ordini.html"), "utf8");
    const scriptFiles = Array.from(
        html.matchAll(/<script\b[^>]*\bsrc="\/([^"?#]+\.js)(?:\?[^"]*)?"/g),
        match => match[1]
    ).filter(file => /^ordini(?:-[\w-]+)?\.js$/.test(file));
    const styleFiles = Array.from(
        html.matchAll(/<link\b[^>]*\bhref="\/([^"?#]+\.css)(?:\?[^"]*)?"/g),
        match => match[1]
    ).filter(file => /^ordini(?:-[\w-]+)?\.css$/.test(file));

    return {
        scripts: scriptFiles.map(file => ({
            file,
            source: fs.readFileSync(path.join(directory, file), "utf8")
        })),
        styles: styleFiles.map(file => ({
            file,
            source: fs.readFileSync(path.join(directory, file), "utf8")
        }))
    };
}

function readOrdiniScript(directory) {
    return readOrdiniSources(directory).scripts.map(file => file.source).join("\n");
}

function readOrdiniCss(directory) {
    return readOrdiniSources(directory).styles.map(file => file.source).join("");
}

module.exports = { readOrdiniSources, readOrdiniScript, readOrdiniCss };
