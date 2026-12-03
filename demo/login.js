// Demo sign-in: the visitor picks a role instead of typing a password.
(() => {
    for (const button of document.querySelectorAll("[data-role]")) {
        button.addEventListener("click", async () => {
            for (const other of document.querySelectorAll("[data-role]")) other.disabled = true;
            try {
                window.localStorage.removeItem("civico7-account-v1");
                window.sessionStorage.removeItem("civico7-account-role-reload");
            } catch {
                // Storage unavailable: the guard will verify the account again anyway.
            }
            window.civico7Demo.setRole(button.dataset.role);
            await window.civico7Demo.ready;
            window.location.replace(button.dataset.next);
        });
    }
})();
