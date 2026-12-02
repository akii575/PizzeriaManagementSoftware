// Nessun nome globale: ordini.js legge window.bozzaComanda.
(() => {
    const bozzaComanda = (() => {
        const VERSIONE = 1;
        const PREFISSO_CHIAVI = "civico7-bozza-v1:";
        const DURATA_MASSIMA_MS = 6 * 60 * 60 * 1000;
        const formattatoreRoma = new Intl.DateTimeFormat("en-CA", {
            timeZone: "Europe/Rome",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            hourCycle: "h23"
        });

        function giornataServizio(data = new Date()) {
            const istante = data instanceof Date ? data : new Date(data);
            if (!Number.isFinite(istante.getTime())) return null;
            const parti = Object.fromEntries(formattatoreRoma.formatToParts(istante)
                .map(({ type, value }) => [type, value]));
            const giorno = new Date(Date.UTC(
                Number(parti.year),
                Number(parti.month) - 1,
                Number(parti.day)
            ));
            if (Number(parti.hour) < 5) giorno.setUTCDate(giorno.getUTCDate() - 1);
            return giorno.toISOString().slice(0, 10);
        }

        function chiaveBozza(email, numeroOrdine = null) {
            if (typeof email !== "string" || !email.trim()) return null;
            const account = email.trim().toLocaleLowerCase("en-US");
            if (numeroOrdine === null || typeof numeroOrdine === "undefined" || numeroOrdine === "") {
                return `${PREFISSO_CHIAVI}${account}:nuova`;
            }
            const numero = Number(numeroOrdine);
            if (!Number.isSafeInteger(numero) || numero <= 0) return null;
            return `${PREFISSO_CHIAVI}${account}:modifica:${numero}`;
        }

        function contieneIntestazione(payload) {
            if (!payload || typeof payload !== "object") return false;
            const campiTestuali = [
                "orario",
                "statoPagamento",
                "cognomeBanco",
                "tavoloOCliente",
                "indirizzoConsegna",
                "telefonoConsegna",
                "telefonoRitiro",
                "note"
            ];
            if (campiTestuali.some(campo => (
                typeof payload[campo] === "string" && payload[campo].trim().length > 0
            ))) return true;
            if (Number(payload.numeroPersone) > 1 || Number(payload.costoConsegna) > 0) return true;
            return Boolean(payload.convenzione);
        }

        function comandaVuota(payload, righe = payload?.righe) {
            return (!Array.isArray(righe) || righe.length === 0) && !contieneIntestazione(payload);
        }

        function clonaJson(valore) {
            return JSON.parse(JSON.stringify(valore));
        }

        function rigaValida(riga, payload = false) {
            if (!riga || typeof riga !== "object" || Array.isArray(riga)
                || typeof riga.prodotto !== "string" || !riga.prodotto.trim()) return false;
            if (typeof riga.menuConvenzione !== "undefined"
                && (typeof riga.menuConvenzione !== "string"
                    || !/^[A-Za-z0-9_-]{1,36}$/.test(riga.menuConvenzione))) return false;
            if (typeof riga.categoria !== "undefined" && typeof riga.categoria !== "string") return false;
            for (const campo of ["extra", "senza", "note"]) {
                if (typeof riga[campo] !== "undefined" && !Array.isArray(riga[campo])) return false;
            }
            if (!payload && typeof riga.ingredienti !== "undefined" && !Array.isArray(riga.ingredienti)) return false;
            return true;
        }

        function serializza({
            payload,
            righe,
            chiaveInvio,
            modalita = "nuova",
            numeroOrdine = null,
            aggiornatoAlle = null,
            adesso = new Date()
        }) {
            const istante = adesso instanceof Date ? adesso : new Date(adesso);
            if (!Number.isFinite(istante.getTime()) || !payload || typeof payload !== "object"
                || !["tavolo", "banco", "ritiro", "consegna"].includes(payload.tipo)
                || !Array.isArray(payload.righe)) return null;
            const righeComanda = Array.isArray(righe) ? righe : payload.righe;
            if (comandaVuota(payload, righeComanda)) return null;
            if (!["nuova", "modifica"].includes(modalita)
                || (modalita === "modifica" && (!Number.isSafeInteger(Number(numeroOrdine)) || Number(numeroOrdine) <= 0))
                || (modalita === "modifica" && (typeof aggiornatoAlle !== "string" || !aggiornatoAlle))
                || typeof chiaveInvio !== "string"
                || !chiaveInvio.trim()
                || !Array.isArray(righeComanda)
                || !righeComanda.every(riga => rigaValida(riga))
                || !payload.righe.every(riga => rigaValida(riga, true))) {
                return null;
            }
            return {
                versione: VERSIONE,
                salvataAlle: istante.toISOString(),
                giornata: giornataServizio(istante),
                modalita,
                ...(modalita === "modifica" ? { numeroOrdine: Number(numeroOrdine) } : {}),
                payload: clonaJson(payload),
                righe: clonaJson(righeComanda),
                chiaveInvio: chiaveInvio.trim(),
                aggiornatoAlle: modalita === "modifica" && typeof aggiornatoAlle === "string"
                    ? aggiornatoAlle
                    : null
            };
        }

        function valida(bozza, {
            adesso = new Date(),
            modalita,
            numeroOrdine = null,
            aggiornatoAlle
        } = {}) {
            const istante = adesso instanceof Date ? adesso : new Date(adesso);
            if (!bozza || typeof bozza !== "object" || Array.isArray(bozza)
                || bozza.versione !== VERSIONE
                || !Number.isFinite(istante.getTime())
                || typeof bozza.salvataAlle !== "string"
                || !Number.isFinite(Date.parse(bozza.salvataAlle))
                || new Date(bozza.salvataAlle).toISOString() !== bozza.salvataAlle
                || typeof bozza.giornata !== "string"
                || bozza.giornata !== giornataServizio(istante)
                || typeof bozza.chiaveInvio !== "string"
                || !bozza.chiaveInvio.trim()
                || !bozza.payload || typeof bozza.payload !== "object" || Array.isArray(bozza.payload)
                || !["tavolo", "banco", "ritiro", "consegna"].includes(bozza.payload.tipo)
                || !Array.isArray(bozza.payload.righe)
                || !bozza.payload.righe.every(riga => rigaValida(riga, true))
                || (bozza.payload.convenzione
                    && (typeof bozza.payload.convenzione !== "object"
                        || !["percentuale", "menu"].includes(bozza.payload.convenzione.tipo)))
                || !Array.isArray(bozza.righe)
                || !bozza.righe.every(riga => rigaValida(riga))
                || !["nuova", "modifica"].includes(bozza.modalita)
                || (bozza.modalita === "modifica"
                    && (!Number.isSafeInteger(Number(bozza.numeroOrdine))
                        || Number(bozza.numeroOrdine) <= 0
                        || typeof bozza.aggiornatoAlle !== "string"
                        || !bozza.aggiornatoAlle))) {
                return false;
            }
            const salvataAlle = Date.parse(bozza.salvataAlle);
            const eta = istante.getTime() - salvataAlle;
            if (!Number.isFinite(salvataAlle) || eta < 0 || eta > DURATA_MASSIMA_MS
                || comandaVuota(bozza.payload, bozza.righe)) return false;
            if (modalita && bozza.modalita !== modalita) return false;
            if (modalita === "modifica"
                && (Number(bozza.numeroOrdine) !== Number(numeroOrdine)
                    || (typeof aggiornatoAlle === "string" && bozza.aggiornatoAlle !== aggiornatoAlle))) return false;
            if (modalita === "nuova" && bozza.modalita !== "nuova") return false;
            return true;
        }

        function ripulisciRighe(righe, menu, extraMenu) {
            const prodotti = new Map((Array.isArray(menu) ? menu : [])
                .filter(prodotto => prodotto && typeof prodotto.nome === "string")
                .map(prodotto => [prodotto.nome, prodotto]));
            const extraPerId = new Map((Array.isArray(extraMenu) ? extraMenu : [])
                .filter(extra => extra && typeof extra.id === "string")
                .map(extra => [extra.id, extra]));
            const extraPerNome = new Map((Array.isArray(extraMenu) ? extraMenu : [])
                .filter(extra => extra && typeof extra.nome === "string")
                .map(extra => [extra.nome, extra]));
            const gruppiMenu = new Map();
            const presenti = [];
            let rimossi = 0;

            (Array.isArray(righe) ? righe : []).forEach((riga, indice) => {
                if (!riga || typeof riga.prodotto !== "string") {
                    rimossi++;
                    return;
                }
                const prodotto = prodotti.get(riga.prodotto);
                if (!prodotto || prodotto.disponibile === false || prodotto.archiviato === true
                    || !Number.isFinite(Number(prodotto.prezzo))) {
                    rimossi++;
                    return;
                }
                const rigaPulita = {
                    ...riga,
                    prodotto: prodotto.nome,
                    categoria: prodotto.categoria || riga.categoria || "",
                    prezzo: Number(prodotto.prezzo),
                    ingredienti: Array.isArray(prodotto.ingredienti) ? prodotto.ingredienti : [],
                    extra: [],
                    senza: Array.isArray(riga.senza) ? riga.senza : [],
                    note: Array.isArray(riga.note) ? riga.note : []
                };
                const menuId = typeof riga.menuConvenzione === "string" ? riga.menuConvenzione : "";
                if (menuId) {
                    rigaPulita.menuConvenzione = menuId;
                    rigaPulita.extra = [];
                    rigaPulita.senza = [];
                    gruppiMenu.set(menuId, [...(gruppiMenu.get(menuId) || []), { indice, riga: rigaPulita }]);
                } else {
                    delete rigaPulita.menuConvenzione;
                    const extra = [];
                    for (const elemento of Array.isArray(riga.extra) ? riga.extra : []) {
                        const nome = typeof elemento === "string" ? elemento : elemento?.nome;
                        const id = typeof elemento === "string" ? "" : elemento?.id;
                        const corrente = extraPerId.get(id) || extraPerNome.get(nome);
                        if (!corrente || corrente.disponibile === false || corrente.archiviato === true
                            || prodotto.ammetteExtra !== true) {
                            rimossi++;
                        } else {
                            extra.push(corrente);
                        }
                    }
                    rigaPulita.extra = extra;
                    presenti.push({ indice, riga: rigaPulita });
                }
            });

            for (const gruppo of gruppiMenu.values()) {
                const valido = gruppo.length === 2
                    && gruppo.filter(({ riga }) => prodotti.get(riga.prodotto)?.convenzione === "pizza").length === 1
                    && gruppo.filter(({ riga }) => prodotti.get(riga.prodotto)?.convenzione === "bibita").length === 1;
                if (valido) presenti.push(...gruppo);
                else rimossi += gruppo.length;
            }
            presenti.sort((first, second) => first.indice - second.indice);
            return { righe: presenti.map(elemento => elemento.riga), rimossi };
        }

        function leggi(storage, chiave) {
            if (!storage || typeof chiave !== "string" || !chiave) return null;
            let valore;
            try {
                valore = storage.getItem(chiave);
            } catch {
                return null;
            }
            if (valore === null) return null;
            let bozza;
            try {
                bozza = JSON.parse(valore);
            } catch {
                rimuovi(storage, chiave);
                return null;
            }
            if (!bozza || typeof bozza !== "object" || Array.isArray(bozza)) {
                rimuovi(storage, chiave);
                return null;
            }
            return bozza;
        }

        function salva(storage, chiave, bozza) {
            if (!storage || typeof chiave !== "string" || !chiave || !bozza) return false;
            try {
                storage.setItem(chiave, JSON.stringify(bozza));
                return true;
            } catch {
                return false;
            }
        }

        function rimuovi(storage, chiave) {
            if (!storage || typeof chiave !== "string" || !chiave) return false;
            try {
                storage.removeItem(chiave);
                return true;
            } catch {
                return false;
            }
        }

        function rimuoviTutte(storage) {
            if (!storage) return 0;
            let chiavi = [];
            try {
                for (let indice = 0; indice < storage.length; indice++) {
                    const chiave = storage.key(indice);
                    if (typeof chiave === "string" && chiave.startsWith(PREFISSO_CHIAVI)) chiavi.push(chiave);
                }
            } catch {
                return 0;
            }
            let rimosse = 0;
            chiavi.forEach(chiave => {
                if (rimuovi(storage, chiave)) rimosse++;
            });
            return rimosse;
        }

        function emailAccount(storage) {
            try {
                const account = JSON.parse(storage.getItem("civico7-account-v1") || "null");
                return typeof account?.email === "string" && account.email.trim()
                    ? account.email.trim()
                    : null;
            } catch {
                return null;
            }
        }

        return {
            VERSIONE,
            PREFISSO_CHIAVI,
            DURATA_MASSIMA_MS,
            giornataServizio,
            chiaveBozza,
            comandaVuota,
            serializza,
            valida,
            ripulisciRighe,
            leggi,
            salva,
            rimuovi,
            rimuoviTutte,
            emailAccount
        };
    })();

    if (typeof module !== "undefined" && module.exports) module.exports = bozzaComanda;
    if (typeof window !== "undefined") window.bozzaComanda = bozzaComanda;
})();
