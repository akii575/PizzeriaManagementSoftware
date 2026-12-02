const { api, methodNotAllowed } = require("../api");
const { requireStaffAccess } = require("../auth");
const { getFirebaseServices } = require("../firebase-admin");
const { printerStatus } = require("../printer-status");

module.exports = api(async (req, res) => {
    await requireStaffAccess(req);
    res.setHeader("Cache-Control", "no-store");
    if (req.method !== "GET") return methodNotAllowed(res, ["GET"]);

    const { db } = getFirebaseServices();
    const stampa = await printerStatus(db);
    return res.status(200).json(stampa);
});
