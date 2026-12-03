// Demo data: an evening of made-up orders, a drinks stock and a few past days for the history page.
// Orders are created through the real API handlers, so they have exactly the production shape.
const { Timestamp } = require("./shims/firestore");
const menuSeed = require("./menu-seed.json");

const NOMI = ["Rossi", "Esposito", "Russo", "Romano", "Colombo", "Ricci", "Marino", "Greco", "Bruno", "Gallo",
    "Conti", "De Luca", "Costa", "Giordano", "Mancini", "Rizzo", "Lombardi", "Moretti"];
const VIE = ["Via Roma", "Corso Italia", "Via Garibaldi", "Via Mazzini", "Viale dei Pini", "Via Dante",
    "Piazza Libertà", "Via Verdi", "Via Manzoni", "Via Leopardi"];

function righe(...items) {
    const out = [];
    for (const item of items) {
        const [prodotto, quantita = 1, extra] = Array.isArray(item) ? item : [item];
        for (let i = 0; i < quantita; i++) out.push(extra ? { prodotto, extra } : { prodotto });
    }
    return out;
}

const ORDINI_SERATA = [
    { tipo: "tavolo", tavoloOCliente: "Tavolo 3", numeroPersone: 4, righe: righe(["Margherita", 2], "Diavola", "Capricciosa", ["Coca Cola 33cl", 2], ["Acqua 1L", 1]), minuti: 95, chiuso: true },
    { tipo: "ritiro", tavoloOCliente: "Rossi", telefonoRitiro: "333 000 0101", orario: "19:15", righe: righe(["Margherita", 3], "Marinara"), pagato: true },
    { tipo: "consegna", indirizzoConsegna: "Via Roma 14", telefonoConsegna: "333 000 0102", orario: "19:30", costoConsegna: 2, righe: righe(["Margherita", 2], "Diavola", ["Coca Cola 33cl", 2]), consegna: "consegnata", pagamento: "pos" },
    { tipo: "tavolo", tavoloOCliente: "Tavolo 7", numeroPersone: 2, righe: righe("Margherita", ["Diavola", 1, ["Bufala"]], "Peroni 66cl"), minuti: 70 },
    { tipo: "banco", cognomeBanco: "Esposito", righe: righe("Margherita", "Coca Cola 33cl"), minuti: 60, pagato: true },
    { tipo: "ritiro", tavoloOCliente: "Russo", telefonoRitiro: "333 000 0103", orario: "20:00", righe: righe(["Margherita", 4], ["Capricciosa", 2], "Patatine Grandi") },
    { tipo: "consegna", indirizzoConsegna: "Corso Italia 8", telefonoConsegna: "333 000 0104", orario: "20:15", righe: righe(["Diavola", 2], "Quattro Formaggi", ["Fanta 33cl", 2]), consegna: "in_consegna" },
    { tipo: "tavolo", tavoloOCliente: "Tavolo 12", numeroPersone: 6, righe: righe(["Margherita", 3], ["Diavola", 2], "Capricciosa", ["Acqua 1L", 2], ["Peroni 66cl", 2]), minuti: 40 },
    { tipo: "ritiro", tavoloOCliente: "Romano", telefonoRitiro: "333 000 0105", orario: "20:30", righe: righe(["Margherita", 6], ["Marinara", 2]) },
    { tipo: "consegna", indirizzoConsegna: "Via Garibaldi 21", telefonoConsegna: "333 000 0106", orario: "20:45", costoConsegna: 2, righe: righe(["Margherita", 2], ["Coca Cola 1L (plastica)", 1]) },
    { tipo: "consegna", indirizzoConsegna: "Viale dei Pini 3", telefonoConsegna: "333 000 0107", orario: "21:00", righe: righe(["Capricciosa", 2], ["Diavola", 2], "Patatine Grandi", ["Coca Cola 33cl", 3]) },
    { tipo: "ritiro", tavoloOCliente: "Colombo", telefonoRitiro: "333 000 0108", orario: "21:15", righe: righe(["Margherita", 2], "Quattro Formaggi") },
    { tipo: "tavolo", tavoloOCliente: "Tavolo 5", numeroPersone: 3, righe: righe("Marinara", ["Margherita", 2, ["Bufala"]], ["Acqua 0,5L", 3]), minuti: 15 }
];

const BIBITE = [
    ["coca-cola-33cl", 24, 6, 31],
    ["fanta-33cl", 24, 6, 5],
    ["acqua-1l", 6, 6, 40],
    ["acqua-0-5l", 24, 12, 52],
    ["peroni-66cl", 15, 6, 0],
    ["heineken-33cl", 24, 6, 18],
    ["coca-cola-1l-plastica", 6, 4, 9]
];

function productIdByName(prefix) {
    const product = menuSeed.products.find(item => item.id.startsWith(`${prefix}-`) || item.id === prefix);
    return product ? product.id : null;
}

function existingProduct(name) {
    return menuSeed.products.some(product => product.data.nome === name);
}

function cleanRows(rows) {
    return rows.filter(row => existingProduct(row.prodotto));
}

async function seedMenu(db) {
    const batch = db.batch();
    for (const category of menuSeed.categories) batch.set(db.collection("menuCategorie").doc(category.id), category.data);
    for (const product of menuSeed.products) batch.set(db.collection("menuProdotti").doc(product.id), { ...product.data, aggiornatoIl: Timestamp.now() });
    for (const extra of menuSeed.extras) batch.set(db.collection("menuExtra").doc(extra.id), extra.data);
    batch.set(db.collection("metadata").doc("menuVersion"), { versione: 1, aggiornatoIl: Timestamp.now() });
    await batch.commit();
}

function minutesAgo(minutes, dayStartIso) {
    const value = Math.max(Date.now() - minutes * 60 * 1000, Date.parse(dayStartIso) + 60 * 1000);
    return new Date(value).toISOString();
}

function shiftToDay(iso, daysBack) {
    return new Date(Date.parse(iso) - daysBack * 24 * 60 * 60 * 1000).toISOString();
}

async function seedDemo(db, call, dayStartIso) {
    await seedMenu(db);

    for (const [prefix, pezziPerCassa, sogliaMinima, giacenza] of BIBITE) {
        const prodottoId = productIdByName(prefix);
        if (!prodottoId) continue;
        await call("POST", "/api/magazzino", { azione: "impostazioni", prodottoId, attivo: true, pezziPerCassa, sogliaMinima });
        await call("POST", "/api/magazzino", { azione: "carico", prodottoId, casse: 0, pezzi: giacenza + 6 });
    }

    const created = [];
    for (const [index, spec] of ORDINI_SERATA.entries()) {
        const { minuti, chiuso, pagato, consegna, pagamento, ...input } = spec;
        const body = { ...input, righe: cleanRows(input.righe), idempotencyKey: globalThis.crypto.randomUUID() };
        if (!body.righe.length) continue;
        const response = await call("POST", "/api/ordini", body);
        if (response.status >= 300) continue;
        const numero = response.body.numero;
        const ref = db.collection("orders").doc(String(numero));
        const minutes = minuti === undefined ? 100 - index * 6 : minuti;
        const update = { dataOra: minutesAgo(minutes, dayStartIso), stampaCompletata: true, stampaInCoda: false, messaggioStampa: "Comanda stampata." };
        if (chiuso) Object.assign(update, { tavoloChiuso: true, chiusoAlle: minutesAgo(10, dayStartIso), statoPagamento: "pagato" });
        if (pagato) update.statoPagamento = "pagato";
        if (consegna) update.statoConsegna = consegna;
        if (consegna === "consegnata") update.consegnataAlle = minutesAgo(20, dayStartIso);
        if (pagamento) update.statoPagamento = pagamento;
        await ref.update(update);
        created.push((await ref.get()).data());
    }

    // One drink runs out during the evening, so the "sold out" state is visible.
    for (const [prefix, , , giacenza] of BIBITE) {
        const prodottoId = productIdByName(prefix);
        if (prodottoId && giacenza === 0) await call("POST", "/api/magazzino", { azione: "correzione", prodottoId, giacenza: 0 });
    }

    const jobs = await db.collection("printerJobs").get();
    const batch = db.batch();
    for (const job of jobs.docs) {
        batch.update(job.ref, { status: "printed", printedPrinters: ["Cucina", "Sala"], printedAt: Timestamp.now() });
    }
    await batch.commit();

    // Past days for the history page: the same evening, with a different mix each day.
    const history = db.batch();
    let numero = 100000;
    for (let daysBack = 1; daysBack <= 20; daysBack++) {
        const weekday = new Date(Date.now() - daysBack * 86400000).getDay();
        if (weekday === 1) continue; // closed on Mondays
        const busy = weekday === 5 || weekday === 6 ? 2 : 1;
        for (let copy = 0; copy < busy; copy++) {
            created.forEach((order, index) => {
                if ((index + daysBack + copy) % 4 === 0) return;
                numero += 1;
                const nome = NOMI[(index + daysBack * 3 + copy) % NOMI.length];
                history.set(db.collection("orders").doc(String(numero)), {
                    ...order,
                    numero,
                    tavoloOCliente: order.tipo === "ritiro" ? nome : order.tavoloOCliente,
                    cognomeBanco: order.tipo === "banco" ? nome : order.cognomeBanco || "",
                    indirizzoConsegna: order.tipo === "consegna" ? `${VIE[(index + daysBack) % VIE.length]} ${(index * 7 + daysBack) % 60 + 1}` : "",
                    dataOra: shiftToDay(order.dataOra, daysBack),
                    aggiornatoAlle: shiftToDay(order.dataOra, daysBack),
                    statoPagamento: order.statoPagamento === null ? null : order.tipo === "consegna" ? "pos" : "pagato",
                    ...(order.tipo === "consegna" ? { statoConsegna: "consegnata", consegnataAlle: shiftToDay(order.dataOra, daysBack) } : {}),
                    ...(order.tipo === "tavolo" ? { tavoloChiuso: true } : {})
                });
            });
        }
    }
    await history.commit();
}

module.exports = { seedDemo };
