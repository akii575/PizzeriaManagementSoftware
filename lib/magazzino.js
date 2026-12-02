const { httpError } = require("./auth");

const MOTIVI_SCARICO = ["rottura", "consumo interno", "scaduto", "altro"];

function isBibita(product) {
    return [product.categoriaId, product.categoria, product.categoriaNome]
        .some(value => typeof value === "string" && /bibit/i.test(value));
}

function numeroIntero(value, minimo, massimo, message) {
    if (!Number.isSafeInteger(value) || value < minimo
            || (typeof massimo === "number" && value > massimo)) {
        throw httpError(400, message);
    }
    return value;
}

function defaultInventory(product) {
    return {
        prodottoId: product.id,
        nome: product.nome,
        attivo: false,
        giacenza: 0,
        // Lo imposta il titolare nelle impostazioni della bibita: finche' manca si carica solo a pezzi.
        pezziPerCassa: null,
        sogliaMinima: 6,
        esauritoAutomatico: false,
        aggiornatoAlle: null,
        aggiornatoDa: null
    };
}

function inventoryState(inventory) {
    if (!inventory.attivo) return "non tracciata";
    if (inventory.giacenza === 0) return "esaurita";
    if (inventory.giacenza <= inventory.sogliaMinima) return "bassa";
    return "ok";
}

function quantitiesByProduct(rows, catalog) {
    const products = catalog.allProducts || catalog.menu || [];
    const byName = new Map(products.map(product => [product.nome, product]));
    const quantities = new Map();
    for (const row of rows || []) {
        const product = byName.get(row.prodotto);
        if (!product || !product.id || !isBibita(product)) continue;
        quantities.set(product.id, (quantities.get(product.id) || 0) + 1);
    }
    return { products: new Map(products.map(product => [product.id, product])), quantities };
}

async function readStockAdjustments(transaction, db, products, changes, userEmail, numeroOrdine) {
    const productIds = [...changes.keys()].filter(id => products.has(id));
    if (!productIds.length) return { applica() {} };

    const entries = productIds.map(prodottoId => {
        const product = products.get(prodottoId);
        return {
            prodottoId,
            product,
            change: changes.get(prodottoId),
            stockRef: db.collection("magazzinoBibite").doc(prodottoId),
            menuRef: db.collection("menuProdotti").doc(prodottoId)
        };
    });
    const [stockSnapshots, menuSnapshots, versionSnapshot] = await Promise.all([
        Promise.all(entries.map(entry => transaction.get(entry.stockRef))),
        Promise.all(entries.map(entry => transaction.get(entry.menuRef))),
        transaction.get(db.collection("metadata").doc("menuVersion"))
    ]);

    const now = new Date().toISOString();
    let menuChanged = false;
    const writes = [];
    entries.forEach((entry, index) => {
        const stockSnapshot = stockSnapshots[index];
        const menuSnapshot = menuSnapshots[index];
        if (!stockSnapshot.exists) return;
        const previous = stockSnapshot.data();
        if (previous.attivo !== true || entry.change === 0) return;
        const inventory = { ...defaultInventory(entry.product), ...previous };
        const giacenza = inventory.giacenza + entry.change;
        if (giacenza < 0) {
            throw httpError(409, `${entry.product.nome}: ne restano solo ${inventory.giacenza}.`);
        }
        const automaticExhaustion = giacenza === 0;
        const menuAutomatico = menuSnapshot.exists && menuSnapshot.data().esauritoAutomatico === true;
        const restoration = giacenza > 0 && inventory.esauritoAutomatico === true && menuAutomatico;
        if (automaticExhaustion || restoration) menuChanged = true;
        writes.push({
            ...entry,
            inventory: {
                ...inventory,
                prodottoId: entry.prodottoId,
                nome: entry.product.nome,
                giacenza,
                aggiornatoAlle: now,
                aggiornatoDa: userEmail
            },
            giacenza,
            menuSnapshot,
            automaticExhaustion,
            restoration
        });
    });

    return {
        menuChanged,
        applica() {
            for (const write of writes) {
                transaction.set(write.stockRef, write.inventory, { merge: true });
                if (write.automaticExhaustion) {
                    transaction.set(write.menuRef, {
                        disponibile: false,
                        esauritoAutomatico: true
                    }, { merge: true });
                    transaction.set(write.stockRef, { esauritoAutomatico: true }, { merge: true });
                } else if (write.restoration) {
                    transaction.set(write.menuRef, {
                        disponibile: true,
                        esauritoAutomatico: false
                    }, { merge: true });
                    transaction.set(write.stockRef, { esauritoAutomatico: false }, { merge: true });
                } else if (write.giacenza > 0 && write.inventory.esauritoAutomatico === true) {
                    transaction.set(write.stockRef, { esauritoAutomatico: false }, { merge: true });
                }
                const movement = db.collection("movimentiMagazzino").doc();
                transaction.set(movement, {
                    prodottoId: write.prodottoId,
                    nome: write.product.nome,
                    tipo: write.change < 0 ? "vendita" : "storno",
                    quantita: write.change,
                    giacenzaDopo: write.giacenza,
                    ...(typeof numeroOrdine === "number" ? { numeroOrdine } : {}),
                    utente: userEmail,
                    dataOra: now
                });
            }
            if (menuChanged) {
                const version = versionSnapshot.exists
                    ? Number(versionSnapshot.data().versione || 0)
                    : 0;
                transaction.set(db.collection("metadata").doc("menuVersion"), {
                    versione: version + 1
                });
            }
        }
    };
}

async function readOrderStockChange(transaction, db, catalog, previousRows, nextRows, userEmail, numeroOrdine) {
    const oldOrder = quantitiesByProduct(previousRows, catalog);
    const newOrder = quantitiesByProduct(nextRows, catalog);
    const changes = new Map();
    const ids = new Set([...oldOrder.quantities.keys(), ...newOrder.quantities.keys()]);
    for (const id of ids) {
        const quantity = (oldOrder.quantities.get(id) || 0) - (newOrder.quantities.get(id) || 0);
        if (quantity) changes.set(id, quantity);
    }
    return readStockAdjustments(
        transaction,
        db,
        oldOrder.products,
        changes,
        userEmail,
        numeroOrdine
    );
}

module.exports = {
    MOTIVI_SCARICO,
    defaultInventory,
    inventoryState,
    isBibita,
    numeroIntero,
    readOrderStockChange,
    readStockAdjustments
};
