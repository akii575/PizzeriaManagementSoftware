const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const staticDir = path.join(__dirname, "..", "src", "main", "resources", "static");

// Nel browser gli script classici di una pagina condividono i nomi di primo livello:
// lo stesso const/let/class dichiarato in due file blocca il secondo script.
function topLevelNames(source) {
    const names = [];
    const pattern = /^(?:const|let|class|function\*?|async function)\s+([A-Za-z_$][\w$]*)/gm;
    for (const match of source.matchAll(pattern)) names.push(match[1]);
    return names;
}

function localScripts(html) {
    return Array.from(html.matchAll(/<script\b[^>]*\bsrc="\/([^"?#]+\.js)"/g), match => match[1])
        .filter(file => fs.existsSync(path.join(staticDir, file)));
}

test("scripts loaded by the same page never declare the same top-level name twice", () => {
    const pages = fs.readdirSync(staticDir).filter(file => file.endsWith(".html"));
    assert.ok(pages.includes("ordini.html"));

    for (const page of pages) {
        const html = fs.readFileSync(path.join(staticDir, page), "utf8");
        const owners = new Map();
        for (const script of localScripts(html)) {
            const source = fs.readFileSync(path.join(staticDir, script), "utf8");
            for (const name of new Set(topLevelNames(source))) {
                assert.equal(
                    owners.has(name),
                    false,
                    `${page}: "${name}" dichiarato sia in ${owners.get(name)} sia in ${script}`
                );
                owners.set(name, script);
            }
        }
    }
});

test("every input pattern is valid with the v flag used by current browsers", () => {
    const pages = fs.readdirSync(staticDir).filter(file => file.endsWith(".html"));
    let checked = 0;
    for (const page of pages) {
        const html = fs.readFileSync(path.join(staticDir, page), "utf8");
        for (const match of html.matchAll(/\spattern="([^"]*)"/g)) {
            checked++;
            assert.doesNotThrow(
                () => new RegExp(`^(?:${match[1]})$`, "v"),
                `${page}: pattern non valido ${match[1]}`
            );
        }
    }
    assert.ok(checked >= 3);
});
