const { api, methodNotAllowed } = require("../../api");
const { httpError, requireSameOrigin } = require("../../auth");
const { getFirebaseServices } = require("../../firebase-admin");

const maxAgeSeconds = 5 * 24 * 60 * 60;
// Un token rubato o vecchio non deve diventare una sessione di 5 giorni:
// la sessione si crea solo subito dopo l'inserimento della password.
const maxSignInAgeSeconds = 5 * 60;

module.exports = api(async (req, res) => {
    if (req.method !== "POST") {
        return methodNotAllowed(res, ["POST"]);
    }
    requireSameOrigin(req);
    const idToken = req.body && req.body.idToken;
    if (typeof idToken !== "string" || !idToken) {
        throw httpError(400, "Token di accesso mancante.");
    }
    const { auth } = getFirebaseServices();
    let decoded;
    try {
        decoded = await auth.verifyIdToken(idToken, true);
    } catch {
        throw httpError(401, "Credenziali non valide.");
    }
    const authTime = Number(decoded.auth_time);
    if (!Number.isFinite(authTime) || Date.now() / 1000 - authTime > maxSignInAgeSeconds) {
        throw httpError(401, "Accesso scaduto: inserisci di nuovo email e password.");
    }
    if (decoded.admin !== true && decoded.staff !== true && decoded.delivery !== true) {
        throw httpError(403, "Accesso negato.");
    }
    const sessionCookie = await auth.createSessionCookie(idToken, { expiresIn: maxAgeSeconds * 1000 });
    res.setHeader("Set-Cookie", `__Host-session=${encodeURIComponent(sessionCookie)}; Max-Age=${maxAgeSeconds}; Path=/; Secure; HttpOnly; SameSite=Lax`);
    res.setHeader("Cache-Control", "no-store");
    return res.status(204).end();
});
