// Browser demo runtime: runs the real API handlers on an in-memory database kept in localStorage,
// fakes the session for the role the visitor picks and simulates the kitchen printer agent.
const router = require("../api/router");
const { FieldValue, getFirestore, Timestamp } = require("./shims/firestore");
const { currentServiceDayInRome, getRomeDayRange } = require("../lib/rome-day-range");
const { seedDemo } = require("./seed");

const STORAGE_KEY = "civico7-demo-db-v1";
const ROLE_KEY = "civico7-demo-role";
const ACCOUNT_CACHE_KEY = "civico7-account-v1";
const ROLE_LABELS = { admin: "Titolare", staff: "Sala", delivery: "Rider" };
const db = getFirestore();
const nativeFetch = window.fetch.bind(window);

function storageGet(key) {
    try {
        return window.localStorage.getItem(key);
    } catch {
        return null;
    }
}

function storageSet(key, value) {
    try {
        if (value === null) window.localStorage.removeItem(key);
        else window.localStorage.setItem(key, value);
    } catch {
        // Private browsing: the demo still works, it just forgets on reload.
    }
}

function currentRole() {
    const role = storageGet(ROLE_KEY);
    return ROLE_LABELS[role] ? role : null;
}
globalThis.__demoRole = currentRole;

let saveTimer = null;
function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
        storageSet(STORAGE_KEY, JSON.stringify({ giorno: currentServiceDayInRome(), dati: db.exportData() }));
    }, 50);
}

function createResponse() {
    const headers = {};
    let resolve;
    const done = new Promise(r => {
        resolve = r;
    });
    const res = {
        statusCode: 200,
        setHeader(name, value) {
            headers[name.toLowerCase()] = String(value);
            return res;
        },
        getHeader: name => headers[name.toLowerCase()],
        status(code) {
            res.statusCode = code;
            return res;
        },
        json(body) {
            headers["content-type"] = "application/json";
            resolve({ status: res.statusCode, headers, body });
            return res;
        },
        send(body) {
            resolve({ status: res.statusCode, headers, body });
            return res;
        },
        end(body) {
            resolve({ status: res.statusCode, headers, body: body === undefined ? null : body });
            return res;
        },
        redirect(code, location) {
            const target = typeof code === "string" ? code : location;
            res.statusCode = typeof code === "number" ? code : 302;
            headers.location = target;
            resolve({ status: res.statusCode, headers, body: null });
            return res;
        }
    };
    return { res, done };
}

async function runApi(method, url, body) {
    const parsed = new URL(url, window.location.origin);
    const query = {};
    for (const [key, value] of parsed.searchParams) {
        if (key in query) query[key] = [].concat(query[key], value);
        else query[key] = value;
    }
    const role = currentRole();
    const req = {
        method: method.toUpperCase(),
        url: parsed.pathname + parsed.search,
        headers: {
            host: window.location.host,
            origin: window.location.origin,
            "content-type": "application/json",
            cookie: role ? "__Host-session=demo" : ""
        },
        query,
        body
    };
    await db.collection("metadata").doc("printerAgentLock")
        .set({ owner: "demo", leaseUntil: Timestamp.fromMillis(Date.now() + 120 * 1000) });
    const { res, done } = createResponse();
    router(req, res);
    const result = await done;
    if (method.toUpperCase() !== "GET") save();
    return result;
}

async function initialise() {
    const stored = storageGet(STORAGE_KEY);
    if (stored) {
        try {
            const parsed = JSON.parse(stored);
            if (parsed.giorno === currentServiceDayInRome() && parsed.dati) {
                db.importData(parsed.dati);
                return;
            }
        } catch {
            // Corrupted or old data: rebuild it below.
        }
    }
    const previousRole = storageGet(ROLE_KEY);
    storageSet(ROLE_KEY, "admin");
    db.importData({});
    const { start } = getRomeDayRange();
    await seedDemo(db, (method, url, body) => runApi(method, url, body).then(r => ({ status: r.status, body: r.body })), start);
    storageSet(ROLE_KEY, previousRole);
    storageSet(STORAGE_KEY, JSON.stringify({ giorno: currentServiceDayInRome(), dati: db.exportData() }));
}

const ready = initialise();

function toResponse(result) {
    const isJson = (result.headers["content-type"] || "").includes("json");
    const text = result.body === null || result.body === undefined
        ? ""
        : isJson || typeof result.body !== "string" ? JSON.stringify(result.body) : result.body;
    const status = result.status === 204 || result.status === 304 ? result.status : result.status;
    return new Response(status === 204 || status === 304 ? null : text, { status, headers: result.headers });
}

async function demoFetch(input, init = {}) {
    const request = input instanceof Request ? input : null;
    const url = new URL(request ? request.url : String(input), window.location.origin);
    if (url.origin !== window.location.origin || !url.pathname.startsWith("/api/")) {
        return nativeFetch(input, init);
    }
    await ready;
    const method = (init.method || (request && request.method) || "GET").toUpperCase();
    let rawBody = init.body;
    if (rawBody === undefined && request && method !== "GET") rawBody = await request.clone().text();
    let body;
    if (typeof rawBody === "string" && rawBody) {
        try {
            body = JSON.parse(rawBody);
        } catch {
            body = rawBody;
        }
    }
    if (url.pathname === "/api/auth/logout") {
        storageSet(ROLE_KEY, null);
        storageSet(ACCOUNT_CACHE_KEY, null);
        return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { "content-type": "application/json" } });
    }
    if (url.pathname === "/api/config") {
        return new Response(JSON.stringify({ demo: true }), { status: 200, headers: { "content-type": "application/json" } });
    }
    await new Promise(resolve => setTimeout(resolve, 120 + Math.random() * 120));
    return toResponse(await runApi(method, url.pathname + url.search, body));
}
window.fetch = demoFetch;

// Simulated printer agent: keeps the "printer online" heartbeat and prints queued jobs after a moment.
const pendingToasts = [];
async function printerTick() {
    await ready;
    const lock = db.collection("metadata").doc("printerAgentLock");
    await lock.set({ owner: "demo", leaseUntil: Timestamp.fromMillis(Date.now() + 120 * 1000) });
    const queued = await db.collection("printerJobs").where("status", "==", "queued").get();
    const now = Date.now();
    for (const job of queued.docs) {
        const data = job.data();
        const created = Date.parse(data.createdAt) || now;
        if (now - created < 1500) continue;
        const printers = Array.isArray(data.stampanti) && data.stampanti.length ? data.stampanti : ["Cucina", "Sala"];
        const label = data.tipoStampa === "variazione" ? "Variazione" : data.tipoStampa === "aggiunta" ? "Aggiunta" : data.tipoStampa === "ristampa" ? "Ristampa" : "Comanda";
        await db.runTransaction(async transaction => {
            const orderRef = db.collection("orders").doc(String(data.numero));
            const order = await transaction.get(orderRef);
            transaction.update(job.ref, { status: "printed", printedPrinters: printers, printedAt: Timestamp.now() });
            if (order.exists) {
                transaction.update(orderRef, {
                    stampaCompletata: true,
                    stampaInCoda: false,
                    messaggioStampa: label === "Comanda" ? "Comanda stampata." : `${label} completata.`
                });
            }
            transaction.set(db.collection("metadata").doc("ordersVersion"), { versione: FieldValue.increment(1) }, { merge: true });
        });
        pendingToasts.push(`${label} n. ${data.numero} stampata in ${printers.join(" e ")} (simulata)`);
        save();
    }
}
setInterval(() => {
    printerTick().catch(() => undefined);
}, 1000);

// Small demo bar: who you are, switch role, reset data.
function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
}

function showToast(message) {
    const toast = element("div", "demo-toast", message);
    document.body.append(toast);
    setTimeout(() => toast.classList.add("demo-toast-out"), 3200);
    setTimeout(() => toast.remove(), 3800);
}

function mountBar() {
    if (window.location.pathname === "/login.html") return;
    const role = currentRole();
    const bar = element("div", "demo-bar");
    bar.setAttribute("role", "note");
    const toggle = element("button", "demo-bar-toggle");
    toggle.type = "button";
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Opzioni della demo");
    toggle.append(element("strong", "", "DEMO"), element("span", "demo-bar-text", role ? ROLE_LABELS[role] : "nessun accesso"), element("span", "demo-bar-caret", "▾"));
    const menu = element("div", "demo-bar-menu");
    menu.hidden = true;
    menu.append(element("p", "demo-bar-info", "Dati di prova nel tuo browser · stampa simulata"));
    const change = element("a", "demo-bar-link", "Cambia ruolo");
    change.href = "/login.html";
    const reset = element("button", "demo-bar-link", "Ripristina i dati");
    reset.type = "button";
    reset.addEventListener("click", () => {
        storageSet(STORAGE_KEY, null);
        storageSet("civico7-bozza-comanda-v1", null);
        window.location.reload();
    });
    const repo = element("a", "demo-bar-link", "Codice su GitHub");
    repo.href = "https://github.com/akii575/PizzeriaManagementSoftware";
    repo.target = "_blank";
    repo.rel = "noopener";
    menu.append(change, reset, repo);
    toggle.addEventListener("click", () => {
        menu.hidden = !menu.hidden;
        toggle.setAttribute("aria-expanded", String(!menu.hidden));
    });
    document.addEventListener("click", event => {
        if (!bar.contains(event.target) && !menu.hidden) {
            menu.hidden = true;
            toggle.setAttribute("aria-expanded", "false");
        }
    });
    bar.append(toggle, menu);
    document.body.append(bar);
    setInterval(() => {
        while (pendingToasts.length) showToast(pendingToasts.shift());
    }, 400);
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountBar);
else mountBar();

window.civico7Demo = { ready, setRole: role => storageSet(ROLE_KEY, role), roleLabels: ROLE_LABELS };
