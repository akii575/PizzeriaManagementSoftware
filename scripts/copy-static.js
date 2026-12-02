const crypto = require("node:crypto");
const esbuild = require("esbuild");
const fs = require("node:fs");
const path = require("node:path");

const source = path.join(__dirname, "..", "src", "main", "resources", "static");
const destination = path.join(__dirname, "..", "public");
const protectedPages = ["index.html", "ordini.html", "gestionale.html", "consegne.html", "ritiri.html", "banco.html", "tavoli.html", "menu.html", "magazzino.html", "storico.html"];
const fontFiles = [
    "poppins-latin-400-normal.woff2",
    "poppins-latin-500-normal.woff2",
    "poppins-latin-600-normal.woff2",
    "poppins-latin-ext-400-normal.woff2",
    "poppins-latin-ext-500-normal.woff2",
    "poppins-latin-ext-600-normal.woff2"
];

function staticFiles(directory) {
    return fs.readdirSync(directory, { withFileTypes: true })
        .flatMap(entry => {
            const fullPath = path.join(directory, entry.name);
            return entry.isDirectory() ? staticFiles(fullPath) : [fullPath];
        })
        .sort();
}

function minifyPublicAssets(directory) {
    const chartVendor = path.join(directory, "vendor", "chart.umd.js");
    for (const file of staticFiles(directory)) {
        const extension = path.extname(file).toLowerCase();
        if (![".js", ".css"].includes(extension) || file === chartVendor) continue;
        const result = esbuild.transformSync(fs.readFileSync(file, "utf8"), {
            loader: extension.slice(1),
            minify: true,
            minifyIdentifiers: false,
            target: ["safari15", "chrome100"]
        });
        fs.writeFileSync(file, result.code);
    }
}

function serviceWorkerBuildData() {
    const files = staticFiles(source);
    const hash = crypto.createHash("sha256");
    for (const file of files) {
        hash.update(path.relative(source, file).split(path.sep).join("/"));
        hash.update(fs.readFileSync(file));
    }
    const fontSources = fontFiles.map(file => path.join(
        __dirname,
        "..",
        "node_modules",
        "@fontsource",
        "poppins",
        "files",
        file
    ));
    for (const file of fontSources) hash.update(fs.readFileSync(file));

    const chartSource = path.join(__dirname, "..", "node_modules", "chart.js", "dist", "chart.umd.js");
    hash.update(fs.readFileSync(chartSource));
    const version = hash.digest("hex").slice(0, 12);
    const assetPattern = /\.(?:css|js|woff2?|png|jpe?g|svg|ico|webp)$/i;
    const precacheUrls = files
        .filter(file => assetPattern.test(file) || path.basename(file) === "manifest.webmanifest")
        .map(file => `/${path.relative(source, file).split(path.sep).join("/")}`)
        .filter(url => url !== "/sw.js")
        .map(url => urlVersionato(url, version));
    precacheUrls.push(...fontFiles.map(file => `/fonts/${file}`), urlVersionato("/vendor/chart.umd.js", version));
    return {
        version,
        precacheUrls: [...new Set(precacheUrls)].sort()
    };
}

// Script e fogli di stile hanno la versione nell'URL: una pagina nuova non
// puo' ricevere dalla cache del service worker i file della versione precedente.
function urlVersionato(url, version) {
    return /\.(?:css|js)$/i.test(url) ? `${url}?v=${version}` : url;
}

function versionaRiferimenti(html, version) {
    return html.replace(
        /(<(?:script|link)\b[^>]*?\s(?:src|href)=")(\/[^"?#]+\.(?:css|js))(")/gi,
        (_, inizio, url, fine) => `${inizio}${urlVersionato(url, version)}${fine}`
    );
}

const { version, precacheUrls } = serviceWorkerBuildData();
fs.rmSync(destination, { recursive: true, force: true });
fs.cpSync(source, destination, { recursive: true });
for (const page of protectedPages) {
    fs.rmSync(path.join(destination, page), { force: true });
}
fs.writeFileSync(
    path.join(destination, "magazzino.html"),
    `<!doctype html><html lang="it"><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=/api/pages/magazzino.html"><title>Magazzino</title><body><p><a href="/api/pages/magazzino.html">Apri Magazzino</a></p></body></html>\n`
);
for (const file of fs.readdirSync(destination)) {
    if (!file.endsWith(".html")) continue;
    const filePath = path.join(destination, file);
    fs.writeFileSync(filePath, versionaRiferimenti(fs.readFileSync(filePath, "utf8"), version));
}
const pages = Object.fromEntries(protectedPages.map(page => [
    `/${page}`,
    versionaRiferimenti(fs.readFileSync(path.join(source, page), "utf8"), version)
]));
fs.writeFileSync(
    path.join(__dirname, "..", "lib", "generated-pages.js"),
    `module.exports = ${JSON.stringify(pages)};\n`
);
const fontsDirectory = path.join(destination, "fonts");
fs.mkdirSync(fontsDirectory, { recursive: true });
for (const fontFile of fontFiles) {
    fs.copyFileSync(
        path.join(__dirname, "..", "node_modules", "@fontsource", "poppins", "files", fontFile),
        path.join(fontsDirectory, fontFile)
    );
}
const vendorDirectory = path.join(destination, "vendor");
fs.mkdirSync(vendorDirectory, { recursive: true });
fs.copyFileSync(
    path.join(__dirname, "..", "node_modules", "chart.js", "dist", "chart.umd.js"),
    path.join(vendorDirectory, "chart.umd.js")
);

const serviceWorkerPath = path.join(destination, "sw.js");
let serviceWorker = fs.readFileSync(serviceWorkerPath, "utf8");
if (!serviceWorker.includes("__CACHE_VERSION__") || !serviceWorker.includes("__PRECACHE_URLS__")) {
    throw new Error("Service worker build placeholders are missing.");
}
serviceWorker = serviceWorker
    .replace("__CACHE_VERSION__", version)
    .replace('"__PRECACHE_URLS__"', JSON.stringify(precacheUrls));
fs.writeFileSync(serviceWorkerPath, serviceWorker);
minifyPublicAssets(destination);
console.log(`Copied static assets to ${destination}`);
