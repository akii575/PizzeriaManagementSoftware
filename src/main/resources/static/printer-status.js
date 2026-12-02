(() => {
    const statusElement = document.getElementById("printer-status");
    const queueElement = document.getElementById("printer-queue");
    const warningElement = document.getElementById("printer-warning");
    const agentElement = document.getElementById("printer-agent-status");
    const listElement = document.getElementById("printer-list");
    const retryButton = document.getElementById("printer-retry");
    const ovenCard = document.getElementById("forno-card");
    const beverageCard = document.getElementById("bibite-card");
    const beverageList = document.getElementById("bibite-elenco");
    const summaryElements = {
        tavoli: {
            value: document.getElementById("tavoli-value"),
            label: document.getElementById("tavoli-label")
        },
        consegne: {
            value: document.getElementById("consegne-value"),
            label: document.getElementById("consegne-label")
        },
        ritiri: {
            value: document.getElementById("ritiri-value"),
            label: document.getElementById("ritiri-label")
        },
        banco: {
            value: document.getElementById("banco-value"),
            label: document.getElementById("banco-label")
        },
        incasso: {
            value: document.getElementById("incasso-value"),
            label: document.getElementById("incasso-label")
        }
    };
    if (Object.values(summaryElements).some(summary => !summary.value || !summary.label)
        || !statusElement || !queueElement || !warningElement || !agentElement || !listElement || !retryButton) {
        return;
    }

    let version;
    let today;
    let currentServiceDayValue;
    let refreshing = false;
    let refreshRequested = false;
    const euro = new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" });
    const clock = new Intl.DateTimeFormat("it-IT", {
        timeZone: "Europe/Rome",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23"
    });
    const serviceDayFormatter = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/Rome",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        hourCycle: "h23"
    });

    function currentServiceDay() {
        const parts = Object.fromEntries(serviceDayFormatter.formatToParts(new Date())
            .filter(part => part.type !== "literal")
            .map(part => [part.type, Number(part.value)]));
        const date = new Date(Date.UTC(
            parts.year,
            parts.month - 1,
            parts.day - (parts.hour < 5 ? 1 : 0)
        ));
        return date.toISOString().slice(0, 10);
    }

    function updateSummary(today) {
        summaryElements.tavoli.value.textContent = today.tavoli;
        summaryElements.tavoli.label.textContent = `Tavoli · ${today.coperti} coperti · ${today.tavoliPagati} pagati`;
        summaryElements.consegne.value.textContent = today.consegneDaFare;
        summaryElements.consegne.label.textContent = `Consegne da fare · ${today.consegneInCorso} in giro`;
        summaryElements.ritiri.value.textContent = today.ritiri;
        summaryElements.ritiri.label.textContent = "Ritiri";
        summaryElements.banco.value.textContent = today.banco;
        summaryElements.banco.label.textContent = "Banco";
        // Lo staff (camerieri) non riceve l'incasso della giornata.
        if (typeof today.totale !== "number") return;
        summaryElements.incasso.value.textContent = euro.format(today.totale);
        summaryElements.incasso.label.textContent = `Incasso · ${today.ordini} ordini`;
    }

    function updateBeverageAlert(beverages) {
        if (!beverageCard || !beverageList) return;
        const alerts = Array.isArray(beverages) ? beverages : [];
        beverageCard.hidden = alerts.length === 0;
        beverageList.textContent = alerts
            .map(item => `${item.nome} ${item.giacenza}`)
            .join(" · ");
    }

    function updateOven(fasce) {
        if (!ovenCard || !Array.isArray(fasce) || fasce.length !== 5) {
            if (ovenCard) ovenCard.hidden = true;
            return;
        }
        let pizzeMassime = 0;
        const righe = new Map(Array.from(ovenCard.querySelectorAll("[data-forno-fascia]"))
            .map(riga => [riga.dataset.fornoFascia, riga]));
        for (const fascia of fasce) {
            const riga = righe.get(fascia.etichetta);
            if (!riga) continue;
            const pizze = Number.isSafeInteger(fascia.pizze) ? Math.max(0, fascia.pizze) : 0;
            const polli = Number.isSafeInteger(fascia.polli) ? Math.max(0, fascia.polli) : 0;
            pizzeMassime = Math.max(pizzeMassime, pizze);
            riga.querySelector("[data-forno-pizze]").textContent = `${pizze}/80`;
            riga.querySelector("[data-forno-polli]").textContent = `${polli} polli`;
            const barra = riga.querySelector(".forno-card__barra");
            barra.value = Math.min(pizze, 80);
            barra.classList.toggle("is-quasi", fascia.stato === "quasi");
            barra.classList.toggle("is-pieno", fascia.stato === "pieno");
        }
        ovenCard.classList.toggle("is-quasi", pizzeMassime >= 70 && pizzeMassime < 80);
        ovenCard.classList.toggle("is-pieno", pizzeMassime >= 80);
        ovenCard.hidden = false;
    }

    function updatePrinter(stampa, oggi) {
        publishPrinterStatus(stampa);
        statusElement.classList.toggle("is-active", stampa.attiva);
        statusElement.classList.toggle("is-inactive", !stampa.attiva);
        statusElement.textContent = stampa.attiva
            ? `Stampa attiva (ultimo contatto ${clock.format(new Date(stampa.ultimoContatto))})`
            : "PC della stampa spento o non collegato: le comande restano in coda e usciranno appena si riaccende";
        queueElement.textContent =
            `In coda ${stampa.inCoda} · In stampa ${stampa.inStampa} · Non riuscite ${stampa.nonRiuscite}`;
        retryButton.hidden = stampa.nonRiuscite === 0;
        retryButton.textContent = `Riprova ${stampa.nonRiuscite} comande`;
        warningElement.hidden = oggi.nonStampati === 0 || stampa.attiva;
        warningElement.textContent = `Attenzione: ${oggi.nonStampati} comande non sono state stampate.`;
    }

    function publishPrinterStatus(stampa) {
        window.civico7PrinterStatus = stampa;
        document.dispatchEvent(new CustomEvent("civico7:printer-status", { detail: stampa }));
    }

    async function refreshLocalPrinters() {
        try {
            const response = await fetch("http://127.0.0.1:8765/status", {
                cache: "no-store",
                credentials: "omit",
                signal: AbortSignal.timeout(3000)
            });
            if (!response.ok) return;
            const result = await response.json();
            if (!Array.isArray(result.printers)) return;

            listElement.replaceChildren();
            for (const printer of result.printers) {
                const item = document.createElement("li");
                const state = {
                    ready: "online e pronta",
                    busy: "online, stampa in corso",
                    unavailable: "non raggiungibile sulla rete"
                }[printer.state] || `stato non disponibile (${printer.status})`;
                item.textContent = `${printer.name} — ${state}`;
                listElement.append(item);
            }
            listElement.hidden = result.printers.length === 0;
            agentElement.textContent = result.agent?.workerState === "ready"
                ? "Stampa automatica attiva (istantanea)."
                : "";
            agentElement.hidden = !agentElement.textContent;
        } catch {
            listElement.replaceChildren();
            listElement.hidden = true;
            agentElement.textContent = "";
            agentElement.hidden = true;
        }
    }

    async function refreshStatus() {
        if (refreshing) {
            refreshRequested = true;
            return;
        }
        if (document.visibilityState !== "visible") return;
        refreshRequested = false;
        refreshing = true;
        try {
            const serviceDay = currentServiceDay();
            if (serviceDay !== currentServiceDayValue) {
                currentServiceDayValue = serviceDay;
                version = undefined;
            }
            const parametri = new URLSearchParams();
            if (typeof version !== "undefined") parametri.set("versione", String(version));
            const queryString = parametri.toString();
            const query = queryString ? `?${queryString}` : "";
            const response = await fetch(`/api/stato-serata${query}`, {
                cache: "no-store",
                credentials: "same-origin"
            });
            if (!response.ok) throw new Error("evening_status_unavailable");
            const result = await response.json();
            updateBeverageAlert(result.bibite);
            if (!result.invariato) {
                today = result.oggi;
                updateSummary(today);
                updateOven(result.forno);
                version = result.versione;
                updatePrinter(result.stampa, today);
            } else {
                updatePrinter(result.stampa, today);
            }
            void refreshLocalPrinters();
        } catch {
            statusElement.classList.remove("is-active", "is-inactive");
            statusElement.textContent = "Impossibile aggiornare il riepilogo della serata.";
            publishPrinterStatus(null);
        } finally {
            refreshing = false;
            if (refreshRequested) {
                refreshRequested = false;
                if (document.visibilityState === "visible") void refreshStatus();
            }
        }
    }

    retryButton.addEventListener("click", async () => {
        retryButton.disabled = true;
        try {
            const response = await fetch("/api/stato-serata?azione=riprova", {
                method: "POST",
                cache: "no-store",
                credentials: "same-origin"
            });
            if (!response.ok) throw new Error("retry_failed");
            await refreshStatus();
        } catch {
            statusElement.classList.remove("is-active", "is-inactive");
            statusElement.textContent = "Impossibile riprovare ora. Riprova tra poco.";
            publishPrinterStatus(null);
        } finally {
            retryButton.disabled = false;
        }
    });

    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") void refreshStatus();
    });
    document.addEventListener("civico7:online", () => {
        void refreshStatus();
    });
    void refreshStatus();
    window.setInterval(() => {
        if (document.visibilityState === "visible") void refreshStatus();
    }, 15000);
})();
