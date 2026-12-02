async function clearOfflineCaches() {
    if (!("caches" in window)) return;
    const names = await window.caches.keys();
    await Promise.all(names
        .filter(name => name.startsWith("civico7-"))
        .map(name => window.caches.delete(name)));
}

function clearAuthCache() {
    try {
        const keys = [];
        for (let index = 0; index < window.localStorage.length; index++) {
            const key = window.localStorage.key(index);
            if (key && key.startsWith("civico7-bozza-v1:")) keys.push(key);
        }
        keys.forEach(key => {
            try {
                window.localStorage.removeItem(key);
            } catch {
                return;
            }
        });
    } catch {
        // Storage can be unavailable in private browsing.
    }
    try {
        window.localStorage.removeItem("civico7-account-v1");
    } catch {
        // Storage can be unavailable in private browsing.
    }
    try {
        window.sessionStorage.removeItem("civico7-account-role-reload");
    } catch {
        // Storage can be unavailable in private browsing.
    }
}

document.getElementById("logout").addEventListener("click", async () => {
    try {
        const response = await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
        if (!response.ok) throw new Error("Impossibile terminare la sessione.");
        clearAuthCache();
        await clearOfflineCaches();
        window.location.replace("/login.html");
    } catch {
        document.querySelector("main p").textContent = "Impossibile terminare la sessione. Riprova.";
    }
});
