// Stand-in for "firebase-admin/auth" in the browser demo: the session is the role the visitor picked.
function currentClaims() {
    const role = globalThis.__demoRole ? globalThis.__demoRole() : null;
    if (!role) {
        const error = new Error("No demo session");
        error.code = "auth/session-cookie-revoked";
        throw error;
    }
    const nowSeconds = Math.floor(Date.now() / 1000);
    return {
        uid: `demo-${role}`,
        email: role === "admin" ? "admin@demo.test" : role === "staff" ? "sala@demo.test" : "rider@demo.test",
        admin: role === "admin",
        staff: role === "staff",
        delivery: role === "delivery",
        auth_time: nowSeconds,
        iat: nowSeconds,
        exp: nowSeconds + 3600
    };
}
const auth = {
    verifySessionCookie: async () => currentClaims(),
    verifyIdToken: async () => currentClaims(),
    createSessionCookie: async () => "demo-session",
    revokeRefreshTokens: async () => undefined,
    getUser: async uid => ({ uid, customClaims: currentClaims() })
};
module.exports = { getAuth: () => auth };
