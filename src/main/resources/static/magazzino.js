(() => {
    const cards = document.getElementById("magazzino-bibite");
    const message = document.getElementById("magazzino-messaggio");
    const dialog = document.getElementById("magazzino-dialog");
    const form = document.getElementById("magazzino-form");
    const dialogTitle = document.getElementById("magazzino-dialog-titolo");
    const dialogProduct = document.getElementById("magazzino-dialog-prodotto");
    const dialogError = document.getElementById("magazzino-dialog-errore");
    const dialogConfirm = document.getElementById("magazzino-dialog-conferma");
    const fields = {
        carico: document.getElementById("magazzino-carico-campi"),
        scarico: document.getElementById("magazzino-scarico-campi"),
        correzione: document.getElementById("magazzino-correzione-campi"),
        impostazioni: document.getElementById("magazzino-impostazioni-campi")
    };
    const casseInput = document.getElementById("magazzino-casse");
    const pezziCaricoInput = document.getElementById("magazzino-pezzi-carico");
    const caricoTotal = document.getElementById("magazzino-totale-carico");
    const attivoInput = document.getElementById("magazzino-attivo");
    const firstActivation = document.getElementById("magazzino-prima-attivazione");
    const numberFormatter = new Intl.NumberFormat("it-IT");
    const dateFormatter = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Europe/Rome",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        hourCycle: "h23"
    });
    let products = [];
    // Bibita aperta nella finestra (separata dal filtro dei movimenti).
    let prodottoDialog = null;
    let selectedAction = null;
    let refreshing = false;

    function serviceDay() {
        const parts = Object.fromEntries(dateFormatter.formatToParts(new Date())
            .map(({ type, value }) => [type, value]));
        const day = new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)));
        if (Number(parts.hour) < 5) day.setUTCDate(day.getUTCDate() - 1);
        return day.toISOString().slice(0, 10);
    }

    function element(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (typeof text === "string") node.textContent = text;
        return node;
    }

    function setMessage(text, isError = false) {
        message.textContent = text;
        message.classList.toggle("is-errore", isError);
    }

    function makeActionButton(text, action, product) {
        const button = element("button", "", text);
        button.type = "button";
        button.addEventListener("click", () => openDialog(product, action));
        return button;
    }

    function scortaAbbondante(product) {
        const giacenza = Number(product.giacenza);
        const soglia = Number(product.sogliaMinima);
        return product.attivo === true && product.stato === "ok"
            && giacenza > 0 && giacenza >= soglia * 2;
    }

    function renderProducts() {
        cards.replaceChildren();
        for (const product of products) {
            const card = element("article", "magazzino-card");
            card.dataset.stato = product.stato;
            // Verde quando la scorta e' almeno il doppio della soglia minima.
            if (scortaAbbondante(product)) card.dataset.scorta = "abbondante";
            const titleRow = element("div", "magazzino-card__riga");
            titleRow.append(
                element("h3", "magazzino-card__nome", product.nome),
                element("span", "magazzino-card__stato", product.stato)
            );
            const quantityText = product.attivo
                ? `${numberFormatter.format(product.giacenza)} pezzi${product.pezziPerCassa && product.casse > 0 ? ` · ${numberFormatter.format(product.casse)} ${product.casse === 1 ? "cassa" : "casse"}${product.pezziSciolti > 0 ? ` + ${numberFormatter.format(product.pezziSciolti)}` : ""}` : ""}`
                : "Conteggio disattivato";
            // Bibite non contate: card compatta con il solo pulsante per attivare il conteggio.
            if (!product.attivo) {
                const attiva = makeActionButton("Attiva conteggio", "impostazioni", product);
                attiva.className = "magazzino-attiva";
                titleRow.append(attiva);
                card.append(titleRow);
                cards.append(card);
                continue;
            }
            const quantity = element("p", "magazzino-card__quantita", quantityText);
            const actions = element("div", "magazzino-card__azioni");
            actions.append(
                makeActionButton("+ Carico", "carico", product),
                makeActionButton("- Scarico", "scarico", product),
                makeActionButton("Correggi", "correzione", product)
            );
            const settings = makeActionButton("⚙", "impostazioni", product);
            settings.className = "magazzino-impostazioni";
            settings.setAttribute("aria-label", `Impostazioni conteggio ${product.nome}`);
            actions.append(settings);
            card.append(titleRow, quantity, actions);
            cards.append(card);
        }
    }

    async function refresh() {
        if (refreshing) return;
        refreshing = true;
        try {
            const response = await fetch(`/api/magazzino?${new URLSearchParams({ data: serviceDay() })}`, {
                cache: "no-store",
                credentials: "same-origin"
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.errore || "Impossibile caricare il magazzino.");
            products = result.bibite;
            renderProducts();
            if (!message.classList.contains("is-errore")) setMessage("");
        } catch (error) {
            setMessage(error.message || "Impossibile caricare il magazzino.", true);
        } finally {
            refreshing = false;
        }
    }

    function updateCaricoTotal() {
        const casse = Number(casseInput.value) || 0;
        const pezzi = Number(pezziCaricoInput.value) || 0;
        const total = casse * Number(prodottoDialog?.pezziPerCassa || 0) + pezzi;
        caricoTotal.textContent = `Totale: ${numberFormatter.format(total)} pezzi`;
    }

    function openDialog(product, action) {
        prodottoDialog = product;
        selectedAction = action;
        dialogTitle.textContent = {
            carico: "Carico bibite",
            scarico: "Scarico bibite",
            correzione: "Correggi giacenza",
            impostazioni: "Impostazioni conteggio"
        }[action];
        dialogProduct.textContent = product.nome;
        dialogError.textContent = "";
        Object.entries(fields).forEach(([name, field]) => { field.hidden = name !== action; });
        if (action === "carico") {
            casseInput.value = "0";
            pezziCaricoInput.value = "0";
            // Le casse si usano solo dopo aver impostato quante bibite contiene una cassa.
            const conCasse = Boolean(product.pezziPerCassa);
            document.getElementById("magazzino-casse-riga").hidden = !conCasse;
            document.getElementById("magazzino-casse-etichetta").textContent = conCasse
                ? `Casse (da ${product.pezziPerCassa} pezzi)`
                : "Casse";
            document.getElementById("magazzino-casse-mancanti").hidden = conCasse;
            updateCaricoTotal();
        } else if (action === "scarico") {
            document.getElementById("magazzino-pezzi-scarico").value = "1";
        } else if (action === "correzione") {
            document.getElementById("magazzino-giacenza").value = String(product.giacenza);
        } else {
            attivoInput.checked = product.attivo;
            document.getElementById("magazzino-pezzi-cassa").value = product.pezziPerCassa ? String(product.pezziPerCassa) : "";
            document.getElementById("magazzino-soglia").value = String(product.sogliaMinima);
            firstActivation.hidden = product.attivo || product.giacenza !== 0
                || product.esauritoAutomatico === true;
        }
        dialogConfirm.textContent = action === "impostazioni" && firstActivation.hidden === false && attivoInput.checked
            ? "Attiva e continua"
            : "Conferma";
        dialog.showModal();
    }

    function requestBody() {
        if (selectedAction === "carico") {
            return {
                azione: selectedAction,
                prodottoId: prodottoDialog?.prodottoId,
                casse: Number(casseInput.value),
                pezzi: Number(pezziCaricoInput.value)
            };
        }
        if (selectedAction === "scarico") {
            return {
                azione: selectedAction,
                prodottoId: prodottoDialog?.prodottoId,
                pezzi: Number(document.getElementById("magazzino-pezzi-scarico").value),
                motivo: document.getElementById("magazzino-motivo").value
            };
        }
        if (selectedAction === "correzione") {
            return {
                azione: selectedAction,
                prodottoId: prodottoDialog?.prodottoId,
                giacenza: Number(document.getElementById("magazzino-giacenza").value)
            };
        }
        return {
            azione: selectedAction,
            prodottoId: prodottoDialog?.prodottoId,
            attivo: attivoInput.checked,
            pezziPerCassa: Number(document.getElementById("magazzino-pezzi-cassa").value),
            sogliaMinima: Number(document.getElementById("magazzino-soglia").value)
        };
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();
        dialogConfirm.disabled = true;
        dialogError.textContent = "";
        try {
            const response = await fetch("/api/magazzino", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "same-origin",
                body: JSON.stringify(requestBody())
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.errore || "Operazione non riuscita.");
            dialog.close();
            setMessage("Operazione registrata.");
            await refresh();
        } catch (error) {
            dialogError.textContent = error.message || "Operazione non riuscita.";
        } finally {
            dialogConfirm.disabled = false;
        }
    });

    document.getElementById("magazzino-dialog-chiudi")
        .addEventListener("click", () => dialog.close());
    document.getElementById("magazzino-aggiorna").addEventListener("click", refresh);
    [casseInput, pezziCaricoInput].forEach(input => input.addEventListener("input", updateCaricoTotal));
    document.querySelectorAll("[data-step]").forEach(button => {
        button.addEventListener("click", () => {
            const input = button.dataset.step === "casse" ? casseInput : pezziCaricoInput;
            input.value = String(Math.max(0, (Number(input.value) || 0) + Number(button.dataset.delta)));
            updateCaricoTotal();
        });
    });
    attivoInput.addEventListener("change", () => {
        const product = prodottoDialog;
        firstActivation.hidden = !attivoInput.checked
            || Boolean(product?.attivo)
            || Number(product?.giacenza) > 0
            || product?.esauritoAutomatico === true;
        dialogConfirm.textContent = firstActivation.hidden ? "Conferma" : "Attiva e continua";
    });
    document.addEventListener("visibilitychange", () => {
        if (!document.hidden) refresh();
    });
    window.setInterval(() => {
        if (!document.hidden) refresh();
    }, 30000);
    refresh();
})();
