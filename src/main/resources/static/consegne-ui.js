const consegneUI = (() => {
    const formatterOraRoma = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/Rome",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23"
    });

    function oraRiferimento(ordine) {
        if (typeof ordine?.orario === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(ordine.orario)) {
            return ordine.orario;
        }
        const dataOra = new Date(ordine?.dataOra);
        if (!Number.isFinite(dataOra.getTime())) return null;
        const parti = Object.fromEntries(formatterOraRoma.formatToParts(dataOra)
            .filter(parte => parte.type !== "literal")
            .map(parte => [parte.type, parte.value]));
        return `${parti.hour}:${parti.minute}`;
    }

    function fasciaConsegna(ordine, inizioSera = "16:00") {
        const ora = oraRiferimento(ordine);
        if (!ora) return null;
        return ora >= inizioSera || ora < "05:00" ? "sera" : "mattina";
    }

    function creaTotali() {
        const pagamento = () => ({ consegne: 0, totaleCentesimi: 0 });
        return {
            consegne: 0,
            totaleCentesimi: 0,
            pos: pagamento(),
            pagato: pagamento(),
            nonPagato: pagamento(),
            daVerificare: pagamento()
        };
    }

    function aggiungiImporto(totali, pagamento, ordine) {
        const importo = Number(ordine?.totale);
        const centesimi = Number.isFinite(importo)
            ? Math.round((importo + Number.EPSILON) * 100)
            : 0;
        totali.consegne++;
        totali.totaleCentesimi += centesimi;
        pagamento.consegne++;
        pagamento.totaleCentesimi += centesimi;
    }

    function totaliFascia(ordini, inizioSera = "16:00") {
        const totali = { mattina: creaTotali(), sera: creaTotali() };
        for (const ordine of Array.isArray(ordini) ? ordini : []) {
            const fascia = fasciaConsegna(ordine, inizioSera);
            if (!fascia) continue;
            const fasciaTotale = totali[fascia];
            const stato = ordine?.statoPagamento;
            const chiavePagamento = stato === "pos"
                ? "pos"
                : stato === "pagato" ? "pagato" : stato === "non_pagato" ? "nonPagato" : "daVerificare";
            aggiungiImporto(fasciaTotale, fasciaTotale[chiavePagamento], ordine);
        }
        return totali;
    }

    // Minuti dall'inizio della giornata di servizio (05:00): 00:30 viene dopo 23:00.
    function minutiServizio(orario) {
        const [ore, minuti] = orario.split(":").map(Number);
        const totale = ore * 60 + minuti;
        return totale < 5 * 60 ? totale + 24 * 60 : totale;
    }

    function ordinaConsegneAttive(ordini) {
        return (Array.isArray(ordini) ? ordini : [])
            .filter(ordine => ["da_consegnare", "in_consegna"].includes(ordine?.statoConsegna || "da_consegnare"))
            .sort((primo, secondo) => {
                const valido = orario => typeof orario === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(orario);
                const primoOrario = valido(primo.orario) ? primo.orario : "";
                const secondoOrario = valido(secondo.orario) ? secondo.orario : "";
                if (primoOrario && !secondoOrario) return -1;
                if (!primoOrario && secondoOrario) return 1;
                if (primoOrario && secondoOrario && primoOrario !== secondoOrario) {
                    return minutiServizio(primoOrario) - minutiServizio(secondoOrario);
                }
                return Number(primo.numero) - Number(secondo.numero);
            });
    }

    return Object.freeze({ fasciaConsegna, ordinaConsegneAttive, totaliFascia });
})();

if (typeof module !== "undefined" && module.exports) module.exports = consegneUI;
if (typeof window !== "undefined") window.consegneUI = consegneUI;
