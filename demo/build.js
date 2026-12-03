// Builds the static browser demo in demo/site: the real pages and API handlers, with Firebase
// replaced by an in-memory database seeded with made-up data. Run "npm run build" first.
const fs = require("node:fs");
const path = require("node:path");
const esbuild = require("esbuild");
const { buildSeedData } = require("../scripts/seed-menu");

const root = path.join(__dirname, "..");
const publicDir = path.join(root, "public");
const siteDir = path.join(__dirname, "site");
const pages = require(path.join(root, "lib", "generated-pages.js"));

function copyDir(from, to) {
    fs.mkdirSync(to, { recursive: true });
    for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
        const source = path.join(from, entry.name);
        const target = path.join(to, entry.name);
        if (entry.isDirectory()) copyDir(source, target);
        else fs.copyFileSync(source, target);
    }
}

function injectDemo(html) {
    const tags = "\n    <link rel=\"stylesheet\" href=\"/demo.css\">\n    <script src=\"/demo.js\"></script>";
    return html.replace(/<head>/i, `<head>${tags}`);
}

async function main() {
    if (!fs.existsSync(path.join(publicDir, "index.html")) && !pages["/index.html"]) {
        throw new Error("Run npm run build before building the demo.");
    }
    fs.rmSync(siteDir, { recursive: true, force: true });
    copyDir(publicDir, siteDir);
    for (const [page, html] of Object.entries(pages)) {
        fs.writeFileSync(path.join(siteDir, page.replace(/^\//, "")), html);
    }

    fs.writeFileSync(path.join(__dirname, "menu-seed.json"), JSON.stringify(buildSeedData()));
    await esbuild.build({
        entryPoints: [path.join(__dirname, "client.js")],
        bundle: true,
        minify: true,
        format: "iife",
        platform: "browser",
        target: ["es2020"],
        outfile: path.join(siteDir, "demo.js"),
        alias: {
            "firebase-admin/app": path.join(__dirname, "shims", "firebase-app.js"),
            "firebase-admin/auth": path.join(__dirname, "shims", "firebase-auth.js"),
            "firebase-admin/firestore": path.join(__dirname, "shims", "firestore.js"),
            "node:crypto": path.join(__dirname, "shims", "node-crypto.js")
        },
        define: {
            "process.env.FIREBASE_PROJECT_ID": JSON.stringify("demo"),
            "process.env.FIREBASE_SERVICE_ACCOUNT_JSON": JSON.stringify(JSON.stringify({ client_email: "demo", private_key: "demo" })),
            "process.env.NODE_ENV": JSON.stringify("production")
        },
        logLevel: "warning"
    });

    for (const file of fs.readdirSync(siteDir)) {
        if (!file.endsWith(".html")) continue;
        const target = path.join(siteDir, file);
        fs.writeFileSync(target, injectDemo(fs.readFileSync(target, "utf8")));
    }
    fs.copyFileSync(path.join(__dirname, "login.html"), path.join(siteDir, "login.html"));
    fs.copyFileSync(path.join(__dirname, "login.js"), path.join(siteDir, "demo-login.js"));
    fs.copyFileSync(path.join(__dirname, "demo.css"), path.join(siteDir, "demo.css"));
    fs.copyFileSync(path.join(__dirname, "sw.js"), path.join(siteDir, "sw.js"));
    console.log(`Demo built in ${path.relative(root, siteDir)}`);
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
