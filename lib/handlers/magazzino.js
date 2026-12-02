const { api, methodNotAllowed } = require("../api");
const { httpError, requireStaffAccess, requireSameOrigin } = require("../auth");
const { getFirebaseServices } = require("../firebase-admin");
const { getMenuData, invalidateMenuData } = require("../menu-store");
const { getRomeDayRange } = require("../rome-day-range");
const {
    defaultInventory,
    inventoryState,
    isBibita,
    MOTIVI_SCARICO,
    numeroIntero
} = require("../magazzino");

function getServiceDayRange(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)
            || !Number.isFinite(Date.parse(`${value}T12:00:00Z`))
            || new Date(`${value}T12:00:00Z`).toISOString().slice(0, 10) !== value) {
        throw httpError(400, "La data dei movimenti non e' valida.");
    }
    return getRomeDayRange(value);
}

function validateMovementBody(body) {
    if (!body || typeof body !== "object" || Array.isArray(body)
            || typeof body.prodottoId !== "string" || !body.prodottoId.trim()) {
        throw httpError(400, "Seleziona una bibita valida.");
    }
    if (!["carico", "scarico", "correzione", "impostazioni"].includes(body.azione)) {
        throw httpError(400, "L'operazione di magazzino non e' valida.");
    }
    const allowedFields = {
        carico: ["azione", "prodottoId", "casse", "pezzi"],
        scarico: ["azione", "prodottoId", "pezzi", "motivo"],
        correzione: ["azione", "prodottoId", "giacenza"],
        impostazioni: ["azione", "prodottoId", "attivo", "pezziPerCassa", "sogliaMinima"]
    };
    if (Object.keys(body).some(field => !allowedFields[body.azione].includes(field))) {
        throw httpError(400, "La richiesta di magazzino contiene campi non validi.");
    }
    if (body.azione === "carico") {
        numeroIntero(body.casse, 0, 5000, "Indica un numero valido di casse.");
        numeroIntero(body.pezzi, 0, 5000, "Indica un numero valido di pezzi.");
    } else if (body.azione === "scarico") {
        numeroIntero(body.pezzi, 1, Number.MAX_SAFE_INTEGER, "Indica quanti pezzi scaricare.");
        if (!MOTIVI_SCARICO.includes(body.motivo)) {
            throw httpError(400, "Seleziona un motivo valido per lo scarico.");
        }
    } else if (body.azione === "correzione") {
        numeroIntero(body.giacenza, 0, Number.MAX_SAFE_INTEGER, "La giacenza deve essere un numero intero non negativo.");
    } else {
        if (typeof body.attivo !== "boolean") {
            throw httpError(400, "Indica se il conteggio e' attivo.");
        }
        numeroIntero(body.pezziPerCassa, 1, 100, "Indica quante bibite ci sono in una cassa (da 1 a 100).");
        numeroIntero(body.sogliaMinima, 0, Number.MAX_SAFE_INTEGER, "La soglia minima deve essere un numero intero non negativo.");
    }
    return body;
}

async function readProductInTransaction(transaction, db, prodottoId) {
    const productRef = db.collection("menuProdotti").doc(prodottoId);
    const productSnapshot = await transaction.get(productRef);
    if (!productSnapshot.exists) throw httpError(404, "La bibita selezionata non esiste nel menu.");
    const product = { ...productSnapshot.data(), id: prodottoId };
    if (!isBibita(product)) throw httpError(400, "Il magazzino e' disponibile solo per le bibite.");
    const categoryRef = db.collection("menuCategorie").doc(product.categoriaId);
    const categorySnapshot = await transaction.get(categoryRef);
    const category = categorySnapshot.exists
        ? { ...categorySnapshot.data(), id: product.categoriaId }
        : { id: product.categoriaId };
    if (!isBibita({ ...product, categoriaNome: category.nome })) {
        throw httpError(400, "Il magazzino e' disponibile solo per le bibite.");
    }
    return { product, productRef };
}

module.exports = api(async (req, res) => {
    const user = await requireStaffAccess(req);
    res.setHeader("Cache-Control", "no-store");
    const { db } = getFirebaseServices();

    if (req.method === "GET") {
        const { menu } = await getMenuData(db);
        const products = menu.filter(isBibita);
        // Solo filtri su dataOra: non serve un indice composto da pubblicare su Firestore.
        // Il filtro per bibita si applica dopo la lettura.
        let query = db.collection("movimentiMagazzino").orderBy("dataOra", "desc");
        let filtroProdotto = null;
        if (typeof req.query?.prodottoId !== "undefined") {
            if (typeof req.query.prodottoId !== "string" || !req.query.prodottoId.trim()) {
                throw httpError(400, "La bibita del filtro non e' valida.");
            }
            filtroProdotto = req.query.prodottoId.trim();
        }
        if (req.query?.data) {
            const { start, end } = getServiceDayRange(req.query.data);
            query = query.where("dataOra", ">=", start).where("dataOra", "<", end);
        }
        const [inventorySnapshot, movementSnapshot] = await Promise.all([
            db.collection("magazzinoBibite").get(),
            query.limit(filtroProdotto ? 500 : 50).get()
        ]);
        const inventoryById = new Map(inventorySnapshot.docs.map(document => [document.id, document.data()]));
        const bibite = products.map(product => {
            const inventory = {
                ...defaultInventory(product),
                ...(inventoryById.get(product.id) || {}),
                prodottoId: product.id,
                nome: product.nome
            };
            const pezziPerCassa = Number.isSafeInteger(inventory.pezziPerCassa) && inventory.pezziPerCassa > 0
                ? inventory.pezziPerCassa
                : null;
            return {
                ...inventory,
                pezziPerCassa,
                casse: pezziPerCassa ? Math.floor(inventory.giacenza / pezziPerCassa) : null,
                pezziSciolti: pezziPerCassa ? inventory.giacenza % pezziPerCassa : null,
                stato: inventoryState(inventory)
            };
        }).sort((first, second) => {
            const priority = { esaurita: 0, bassa: 1, ok: 2, "non tracciata": 3 };
            return priority[first.stato] - priority[second.stato]
                || first.nome.localeCompare(second.nome, "it");
        });
        const movimenti = movementSnapshot.docs
            .map(document => ({ id: document.id, ...document.data() }))
            .filter(movimento => !filtroProdotto || movimento.prodottoId === filtroProdotto)
            .slice(0, 50);
        return res.status(200).json({ bibite, movimenti });
    }

    if (req.method !== "POST") return methodNotAllowed(res, ["GET", "POST"]);
    requireSameOrigin(req);
    const body = validateMovementBody(req.body);
    const prodottoId = body.prodottoId.trim();
    const result = await db.runTransaction(async transaction => {
        const { product, productRef } = await readProductInTransaction(transaction, db, prodottoId);
        const stockRef = db.collection("magazzinoBibite").doc(prodottoId);
        const stockSnapshot = await transaction.get(stockRef);
        const versionRef = db.collection("metadata").doc("menuVersion");
        const versionSnapshot = await transaction.get(versionRef);
        const previous = {
            ...defaultInventory({ id: prodottoId, nome: product.nome }),
            ...(stockSnapshot.exists ? stockSnapshot.data() : {})
        };
        let next = { ...previous, nome: product.nome, prodottoId };
        let movementType = body.azione;
        let quantity = 0;
        let menuUpdate = null;
        if (body.azione === "carico") {
            const pezziPerCassa = Number.isSafeInteger(previous.pezziPerCassa) && previous.pezziPerCassa > 0
                ? previous.pezziPerCassa
                : null;
            if (body.casse > 0 && !pezziPerCassa) {
                throw httpError(400, "Imposta prima quante bibite ci sono in una cassa, dalle impostazioni della bibita.");
            }
            const total = body.casse * (pezziPerCassa || 0) + body.pezzi;
            numeroIntero(total, 1, 5000, "Il carico deve essere da 1 a 5000 pezzi.");
            quantity = total;
            next.giacenza += total;
        } else if (body.azione === "scarico") {
            quantity = -body.pezzi;
            if (next.giacenza + quantity < 0) {
                throw httpError(409, `${product.nome}: ne restano solo ${next.giacenza}.`);
            }
            next.giacenza += quantity;
        } else if (body.azione === "correzione") {
            quantity = body.giacenza - next.giacenza;
            next.giacenza = body.giacenza;
        } else {
            next = {
                ...next,
                attivo: body.attivo,
                pezziPerCassa: body.pezziPerCassa,
                sogliaMinima: body.sogliaMinima
            };
            if (body.attivo && previous.attivo !== true
                    && previous.giacenza === 0 && previous.esauritoAutomatico !== true) {
                next.giacenza = 0;
                next.esauritoAutomatico = true;
                menuUpdate = { disponibile: false, esauritoAutomatico: true };
            }
            movementType = "correzione";
        }
        if (next.giacenza === 0 && next.attivo) {
            next.esauritoAutomatico = true;
            menuUpdate = { disponibile: false, esauritoAutomatico: true };
        } else if (previous.esauritoAutomatico === true && (next.giacenza > 0 || !next.attivo)) {
            next.esauritoAutomatico = false;
            // Se nel frattempo qualcuno l'ha segnata esaurita a mano dal Menu, resta esaurita.
            if (product.esauritoAutomatico === true) {
                menuUpdate = { disponibile: true, esauritoAutomatico: false };
            }
        }
        const now = new Date().toISOString();
        next.aggiornatoAlle = now;
        next.aggiornatoDa = user.email || "";
        transaction.set(stockRef, next);
        transaction.set(db.collection("movimentiMagazzino").doc(), {
            prodottoId,
            nome: product.nome,
            tipo: movementType,
            quantita: body.azione === "impostazioni" ? 0 : quantity,
            giacenzaDopo: next.giacenza,
            ...(body.azione === "scarico" ? { motivo: body.motivo } : {}),
            utente: user.email || "",
            dataOra: now
        });
        if (menuUpdate) {
            transaction.set(productRef, menuUpdate, { merge: true });
            const version = versionSnapshot.exists ? Number(versionSnapshot.data().versione || 0) : 0;
            transaction.set(versionRef, { versione: version + 1 });
        }
        return { saved: next, menuChanged: Boolean(menuUpdate) };
    });
    if (result.menuChanged) invalidateMenuData(db);
    return res.status(200).json(result.saved);
});
