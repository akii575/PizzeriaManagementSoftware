const prodottiUI = (() => {
    const compareMenuItemsByName = typeof module !== "undefined" && module.exports
        ? require("./html-utils").compareMenuItemsByName
        : window.htmlUtils.compareMenuItemsByName;
    const LIMITE_RIGHE_ORDINE = 100;
    const FORNO_LIMITE_PIZZE_ORA = 80;
    const FORNO_SOGLIA_AVVISO = 70;
    const TIPI_ORDINE_FORNO = Object.freeze(["tavolo", "banco", "ritiro", "consegna"]);
    const NOTE_RIGA = Object.freeze([
        "Ben cotta",
        "Poco cotta",
        "Tagliata",
        "Senza glutine",
        "Senza lattosio"
    ]);
    const menuCacheKey = "civico7-menu-v1";

    function leggiCacheMenu(storage) {
        try {
            const archivio = storage || globalThis.localStorage;
            const cache = JSON.parse(archivio.getItem(menuCacheKey));
            const versione = Number(cache?.versione);
            if (!Number.isSafeInteger(versione) || versione < 0
                    || !Array.isArray(cache.menu) || !Array.isArray(cache.extra)) {
                return null;
            }
            return { versione, menu: cache.menu, extra: cache.extra };
        } catch {
            return null;
        }
    }

    function salvaCacheMenu(cache, storage) {
        try {
            const archivio = storage || globalThis.localStorage;
            archivio.setItem(menuCacheKey, JSON.stringify(cache));
            return true;
        } catch {
            return false;
        }
    }

    function caricaMenuConCache(fetchMenu, disegna, storage) {
        const cache = leggiCacheMenu(storage);
        if (cache) disegna(cache.menu, cache.extra);

        let richiesta;
        try {
            richiesta = fetchMenu();
        } catch (errore) {
            richiesta = Promise.reject(errore);
        }
        const aggiornamento = Promise.resolve(richiesta).then(dati => {
            if (!dati || !Array.isArray(dati.menu) || !Array.isArray(dati.extra)) {
                throw new Error("La risposta del menu non e' valida.");
            }
            const versioneRicevuta = typeof dati.versione === "number"
                || (typeof dati.versione === "string" && dati.versione.trim() !== "");
            const versione = versioneRicevuta ? Number(dati.versione) : NaN;
            const versioneValida = Number.isSafeInteger(versione) && versione >= 0;
            const menuHaFlagForno = dati.menu.some(prodotto => typeof prodotto?.contaForno === "boolean");
            const cacheHaFlagForno = cache?.menu.length > 0
                && cache.menu.every(prodotto => typeof prodotto?.contaForno === "boolean");
            // Le scorte delle bibite cambiano senza cambiare la versione del menu.
            const firmaScorte = menu => JSON.stringify((menu || [])
                .filter(prodotto => prodotto?.magazzino)
                .map(prodotto => [prodotto.id, prodotto.magazzino.giacenza, prodotto.magazzino.sogliaMinima]));
            if (!cache || !versioneValida || versione !== cache.versione
                    || (menuHaFlagForno && !cacheHaFlagForno)
                    || firmaScorte(dati.menu) !== firmaScorte(cache.menu)) {
                disegna(dati.menu, dati.extra);
            }
            if (versioneValida) {
                salvaCacheMenu({ versione, menu: dati.menu, extra: dati.extra }, storage);
            }
            return dati;
        });
        return { cache, aggiornamento };
    }

    function creaGestoreSuggerimentiClienti() {
        const telefoniChiusi = new Set();
        return {
            chiudi(container, telefono) {
                telefoniChiusi.add(telefono);
                container.hidden = true;
                container.replaceChildren();
            },
            visibile(telefono, trovato) {
                return Boolean(trovato) && !telefoniChiusi.has(telefono);
            },
            reset() {
                telefoniChiusi.clear();
            }
        };
    }

    function etichettaOrdiniCliente(numero) {
        const totale = Number.isSafeInteger(numero) && numero >= 0 ? numero : 0;
        return `${totale} ${totale === 1 ? "ordine" : "ordini"}`;
    }

    function applicaClienteIndirizzo(cliente, campi, mostra) {
        campi.telefono.value = cliente.telefono;
        campi.indirizzo.value = cliente.indirizzo;
        mostra(cliente);
    }

    // Minuscolo e senza accenti: "Caffè" -> "caffe", "Crocché" -> "crocche".
    function normalizza(testo) {
        return String(testo ?? "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .replace(/\s+/g, " ")
            .trim();
    }

    // Cerca nel nome di tutti i prodotti: ogni parola digitata deve comparire nel nome.
    // Prima i nomi che iniziano con il testo cercato, poi gli altri; a parità, ordine alfabetico.
    function filtraProdotti(menu, testo) {
        const query = normalizza(testo);
        if (!query) return [];
        const parole = query.split(" ");
        return (menu || [])
            .map(prodotto => ({ prodotto, nome: normalizza(prodotto.nome) }))
            .filter(voce => parole.every(parola => voce.nome.includes(parola)))
            .sort(
                (a, b) =>
                    Number(b.nome.startsWith(query)) - Number(a.nome.startsWith(query)) ||
                    compareMenuItemsByName(a.prodotto, b.prodotto)
            )
            .map(voce => voce.prodotto);
    }

    function creaPagineProdotti(prodotti) {
        const elenco = Array.isArray(prodotti) ? prodotti : [];
        const pagine = [];
        for (let inizio = 0; inizio < elenco.length; inizio += 9) {
            pagine.push(elenco.slice(inizio, inizio + 9));
        }
        return pagine;
    }

    function filtraExtra(extra, testo) {
        const query = normalizza(testo);
        const parole = query.split(" ");
        return (extra || [])
            .filter(elemento => {
                if (!query) return true;
                const nome = normalizza(elemento?.nome);
                return parole.every(parola => nome.includes(parola));
            })
            .sort(compareMenuItemsByName);
    }

    function trovaComponibileSenzaIngredienti(righe) {
        return (righe || []).findIndex(riga => (
            riga?.componibile === true && (!Array.isArray(riga.extra) || riga.extra.length === 0)
        ));
    }

    function ammetteExtra(prodotto) {
        return typeof prodotto?.menuConvenzione !== "string" && prodotto?.ammetteExtra === true;
    }

    function rigaModificabile(riga) {
        if (typeof riga?.menuConvenzione === "string") return false;
        return ammetteExtra(riga) || (Array.isArray(riga?.ingredienti) && riga.ingredienti.length > 0);
    }

    function isCoperto(prodotto) {
        return typeof prodotto?.nome === "string"
            && prodotto.nome.trim().toLocaleLowerCase("it-IT") === "coperto";
    }

    function calcolaCoperto(tipo, numeroPersone, prezzoUnitario) {
        const prezzo = Number(prezzoUnitario);
        const persone = Number(numeroPersone);
        if (tipo !== "tavolo" || !Number.isInteger(persone) || persone < 1 || prezzo <= 0 || !Number.isFinite(prezzo)) {
            return null;
        }
        return {
            persone,
            prezzoUnitario: prezzo,
            totale: Math.round((persone * prezzo + Number.EPSILON) * 100) / 100
        };
    }

    function creaRiga(prodotto) {
        const conExtra = ammetteExtra(prodotto);
        return {
            prodotto: prodotto.nome,
            prezzo: prodotto.prezzo,
            categoria: prodotto.categoria,
            ingredienti: prodotto.ingredienti || [],
            ammetteExtra: conExtra,
            componibile: prodotto.componibile === true,
            extra: [],
            senza: [],
            note: []
        };
    }

    function preparaRigheModifica(righe, menu, extraMenu) {
        const prodotti = new Map((menu || []).map(prodotto => [prodotto.nome, prodotto]));
        const extraPerId = new Map((extraMenu || []).map(extra => [extra.id, extra]));
        const extraPerNome = new Map((extraMenu || []).map(extra => [extra.nome, extra]));
        return (righe || [])
            .filter(riga => riga && typeof riga === "object" && !isCoperto({ nome: riga.prodotto }))
            .map(riga => {
                const prodotto = prodotti.get(riga.prodotto);
                const ingredienti = Array.isArray(riga.ingredienti)
                    ? riga.ingredienti
                    : Array.isArray(prodotto?.ingredienti) ? prodotto.ingredienti : [];
                const extra = (Array.isArray(riga.extra) ? riga.extra : [])
                    .map(elemento => {
                        const nome = typeof elemento === "string" ? elemento : elemento?.nome;
                        const id = typeof elemento === "string" ? "" : elemento?.id;
                        return extraPerId.get(id) || extraPerNome.get(nome)
                            || (typeof elemento === "string" ? null : elemento);
                    })
                    .filter(Boolean);
                const menuConvenzione = typeof riga.menuConvenzione === "string";
                return {
                    prodotto: riga.prodotto,
                    prezzo: Number(prodotto?.prezzo ?? riga.prezzoBase ?? riga.prezzo ?? 0),
                    ...(menuConvenzione
                        ? { menuConvenzione: riga.menuConvenzione }
                        : {}),
                    categoria: prodotto?.categoria || riga.categoria || "",
                    ingredienti,
                    ammetteExtra: !menuConvenzione && prodotto?.ammetteExtra === true,
                    componibile: prodotto?.componibile === true,
                    extra: menuConvenzione ? [] : extra,
                    senza: menuConvenzione ? [] : normalizzaSenzaIngredienti(riga.senza, ingredienti),
                    note: normalizzaNoteRiga(riga.note),
                    nonDisponibile: !prodotto
                        || prodotto.disponibile === false
                        || prodotto.archiviato === true
                };
            });
    }

    function creaPayloadComanda(dati, righe) {
        const tipo = dati.tipo;
        const ritiro = tipo === "ritiro";
        const consegna = tipo === "consegna";
        const tavolo = tipo === "tavolo";
        const banco = tipo === "banco";
        return {
            tipo,
            orario: tavolo ? "" : dati.orario,
            statoPagamento: ritiro || consegna ? dati.statoPagamento || null : null,
            cognomeBanco: banco ? dati.cognomeBanco : "",
            tavoloOCliente: tavolo || ritiro ? dati.tavoloOCliente : "",
            numeroPersone: tavolo ? Number(dati.numeroPersone) : null,
            indirizzoConsegna: consegna ? dati.indirizzoConsegna : "",
            telefonoConsegna: consegna ? dati.telefonoConsegna : "",
            costoConsegna: consegna ? dati.costoConsegna : 0,
            telefonoRitiro: ritiro ? dati.telefonoRitiro : "",
            note: dati.note,
            righe: righe.map(riga => ({
                prodotto: riga.prodotto,
                extra: typeof riga.menuConvenzione === "string"
                    ? []
                    : Array.isArray(riga.extra) ? riga.extra : [],
                senza: typeof riga.menuConvenzione === "string"
                    ? []
                    : Array.isArray(riga.senza) ? riga.senza : [],
                note: Array.isArray(riga.note) ? [...riga.note] : [],
                ...(typeof riga.menuConvenzione === "string"
                    ? { menuConvenzione: riga.menuConvenzione }
                    : {})
            })),
            ...(dati.convenzione ? { convenzione: { tipo: dati.convenzione.tipo } } : {})
        };
    }

    function puoSalvareModifica(payloadOriginale) {
        return payloadOriginale !== null;
    }

    function aggiungiProdotti(righe, rigaAttiva, prodotto, quantita = 1) {
        const aggiunte = Array.from({ length: quantita }, () => creaRiga(prodotto));
        const nuoveRighe = [...righe, ...aggiunte];
        return {
            righe: nuoveRighe,
            rigaAttiva: rigaModificabile(prodotto) ? nuoveRighe.length - 1 : rigaAttiva
        };
    }

    function aggiungiMenuConvenzione(righe, pizza, bibita, menuId) {
        if (!pizza || !bibita || !/^[A-Za-z0-9_-]{1,36}$/.test(menuId || "")) {
            throw new Error("Il menu convenzione non e' valido.");
        }
        const pizzaRiga = { ...creaRiga(pizza), menuConvenzione: menuId };
        const bibitaRiga = { ...creaRiga(bibita), menuConvenzione: menuId };
        const nuoveRighe = [...righe, pizzaRiga, bibitaRiga];
        return { righe: nuoveRighe, rigaAttiva: nuoveRighe.length - 2 };
    }

    function quantitaProdotto(righe, nomeProdotto) {
        if (!Array.isArray(righe) || typeof nomeProdotto !== "string") return 0;
        return righe.filter(riga => riga?.prodotto === nomeProdotto).length;
    }

    function preparaRipetizione(ultimoOrdine, menu, extraMenu, postiDisponibili) {
        const disponibili = new Map((menu || []).map(prodotto => [prodotto.nome, prodotto]));
        const extraDisponibili = new Map((extraMenu || []).map(extra => [extra.nome, extra]));
        const righe = [];
        const nonDisponibili = new Set();
        let limiteRaggiunto = false;

        for (const voce of ultimoOrdine?.righe || []) {
            const prodotto = disponibili.get(voce.prodotto);
            const nomiExtra = Array.isArray(voce.extra) ? voce.extra : [];
            const extra = nomiExtra.map(nome => extraDisponibili.get(nome));
            const prodottoValido = prodotto
                && prodotto.disponibile !== false
                && prodotto.archiviato !== true
                && (!nomiExtra.length || prodotto.ammetteExtra === true)
                && extra.every(elemento => elemento && elemento.disponibile !== false && elemento.archiviato !== true);
            if (!prodottoValido) {
                nonDisponibili.add(voce.prodotto);
                continue;
            }

            const quantita = Number.isSafeInteger(voce.quantita) && voce.quantita > 0
                ? voce.quantita
                : 1;
            for (let indice = 0; indice < quantita; indice++) {
                if (righe.length >= postiDisponibili) {
                    limiteRaggiunto = true;
                    break;
                }
                righe.push({
                    prodotto,
                    extra,
                    senza: normalizzaSenzaIngredienti(voce.senza, prodotto.ingredienti),
                    note: normalizzaNoteRiga(voce.note)
                });
            }
        }
        return { righe, nonDisponibili: [...nonDisponibili], limiteRaggiunto };
    }

    function impostaRigaAttiva(righe, indice) {
        return {
            righe,
            rigaAttiva: Number.isInteger(indice) && indice >= 0 && indice < righe.length ? indice : null
        };
    }

    function chiaveRigaConferma(riga) {
        const extra = (Array.isArray(riga.extra) ? riga.extra : [])
            .map(elemento => typeof elemento === "string" ? elemento : elemento?.id || elemento?.nome || "")
            .sort();
        const senza = (Array.isArray(riga.senza) ? riga.senza : []).slice().sort();
        const note = normalizzaNoteRiga(riga.note).sort((first, second) =>
            first.localeCompare(second, "it-IT")
        );
        return JSON.stringify([riga.prodotto, extra, senza, note, riga.menuConvenzione || null]);
    }

    function indiciGruppoUguale(righe, rigaAttiva) {
        if (!Array.isArray(righe) || !Number.isInteger(rigaAttiva)
                || rigaAttiva < 0 || rigaAttiva >= righe.length) {
            return [];
        }
        const riga = righe[rigaAttiva];
        if (!riga || typeof riga.menuConvenzione === "string") return [];
        const chiave = chiaveRigaConferma(riga);
        let primoIndice = rigaAttiva;
        let ultimoIndice = rigaAttiva;
        while (primoIndice > 0) {
            const precedente = righe[primoIndice - 1];
            if (!precedente || typeof precedente.menuConvenzione === "string"
                    || chiaveRigaConferma(precedente) !== chiave) {
                break;
            }
            primoIndice--;
        }
        while (ultimoIndice < righe.length - 1) {
            const successiva = righe[ultimoIndice + 1];
            if (!successiva || typeof successiva.menuConvenzione === "string"
                    || chiaveRigaConferma(successiva) !== chiave) {
                break;
            }
            ultimoIndice++;
        }
        return Array.from(
            { length: ultimoIndice - primoIndice + 1 },
            (_, indice) => primoIndice + indice
        );
    }

    function raggruppaRigheConferma(righe) {
        const gruppi = new Map();
        (righe || []).forEach((riga, indice) => {
            const chiave = chiaveRigaConferma(riga);
            const gruppo = gruppi.get(chiave);
            if (gruppo) {
                gruppo.quantita++;
                gruppo.indici.push(indice);
            } else {
                gruppi.set(chiave, { riga, quantita: 1, indici: [indice] });
            }
        });
        return [...gruppi.values()];
    }

    function raggruppaRigheConMenu(righe) {
        const entries = [];
        const menus = new Map();
        for (const group of raggruppaRigheConferma(righe)) {
            const menuId = group.riga.menuConvenzione;
            if (!menuId) {
                entries.push({
                    tipo: "prodotto",
                    posizione: group.indici[0],
                    ...group
                });
                continue;
            }
            if (!menus.has(menuId)) {
                menus.set(menuId, {
                    tipo: "menu",
                    menuId,
                    posizione: group.indici[0],
                    righe: [],
                    indici: []
                });
                entries.push(menus.get(menuId));
            }
            menus.get(menuId).righe.push(group);
            menus.get(menuId).indici.push(...group.indici);
        }
        return entries.sort((first, second) => first.posizione - second.posizione);
    }

    function rimuoviProdotto(righe, rigaAttiva, indice) {
        if (!Number.isInteger(indice) || indice < 0 || indice >= righe.length) {
            return { righe, rigaAttiva };
        }
        const menuId = righe[indice].menuConvenzione;
        const removedPositions = new Set(menuId
            ? righe.reduce((positions, row, position) => {
                if (row.menuConvenzione === menuId) positions.push(position);
                return positions;
            }, [])
            : [indice]);
        const nuoveRighe = righe.filter((_, posizione) => !removedPositions.has(posizione));
        if (rigaAttiva !== null && removedPositions.has(rigaAttiva)) {
            let prossimoAttivo = null;
            nuoveRighe.forEach((riga, posizione) => {
                if (rigaModificabile(riga)) prossimoAttivo = posizione;
            });
            return { righe: nuoveRighe, rigaAttiva: prossimoAttivo };
        }
        const rimossePrimaDellAttiva = rigaAttiva === null
            ? 0
            : [...removedPositions].filter(position => position < rigaAttiva).length;
        const prossimoIndice = rigaAttiva === null ? null : rigaAttiva - rimossePrimaDellAttiva;
        return {
            righe: nuoveRighe,
            rigaAttiva: prossimoIndice !== null && rigaModificabile(nuoveRighe[prossimoIndice]) ? prossimoIndice : null
        };
    }

    function toggleExtra(righe, rigaAttiva, extra) {
        const riga = righe[rigaAttiva];
        if (!riga || !ammetteExtra(riga)) return { righe, rigaAttiva };
        const indici = riga.componibile
            ? [rigaAttiva]
            : indiciGruppoUguale(righe, rigaAttiva);
        if (!indici.length) return { righe, rigaAttiva };
        const indiciGruppo = new Set(indici);
        const identitaExtra = elemento => typeof elemento === "string"
            ? elemento
            : elemento?.id || elemento?.nome || "";
        const extraRiga = Array.isArray(riga.extra) ? riga.extra : [];
        const presente = extraRiga.some(elemento => identitaExtra(elemento) === identitaExtra(extra));
        const nuoveRighe = righe.map((elemento, indice) => {
            if (!indiciGruppo.has(indice)) return elemento;
            const extraRiga = Array.isArray(elemento.extra) ? elemento.extra : [];
            return {
                ...elemento,
                extra: presente
                    ? extraRiga.filter(voce => identitaExtra(voce) !== identitaExtra(extra))
                    : [...extraRiga, extra]
            };
        });
        return { righe: nuoveRighe, rigaAttiva };
    }

    function normalizzaSenzaIngredienti(senza, ingredienti) {
        if (!Array.isArray(senza) || !Array.isArray(ingredienti)) return [];
        const ingredientiMenu = new Map(
            ingredienti
                .filter(ingrediente => typeof ingrediente === "string")
                .map(ingrediente => [ingrediente.trim().toLocaleLowerCase("it-IT"), ingrediente])
        );
        const selezionati = new Set();
        return senza.reduce((risultato, ingrediente) => {
            if (typeof ingrediente !== "string") return risultato;
            const normalizzato = ingrediente.trim().toLocaleLowerCase("it-IT");
            const canonico = ingredientiMenu.get(normalizzato);
            if (canonico && !selezionati.has(normalizzato)) {
                selezionati.add(normalizzato);
                risultato.push(canonico);
            }
            return risultato;
        }, []);
    }

    function normalizzaNoteRiga(note) {
        if (!Array.isArray(note)) return [];
        const selezionate = new Set();
        return note.reduce((risultato, valore) => {
            if (typeof valore !== "string") return risultato;
            const normalizzato = valore.trim().toLocaleLowerCase("it-IT");
            const canonico = NOTE_RIGA.find(elemento =>
                elemento.toLocaleLowerCase("it-IT") === normalizzato
            );
            if (canonico && !selezionate.has(normalizzato)) {
                selezionate.add(normalizzato);
                risultato.push(canonico);
            }
            return risultato;
        }, []);
    }

    function toggleSenza(righe, rigaAttiva, ingrediente) {
        const riga = righe[rigaAttiva];
        if (!riga || typeof riga.menuConvenzione === "string" || typeof ingrediente !== "string") return righe;
        const canonical = (riga.ingredienti || []).find(item =>
            typeof item === "string"
            && item.trim().toLocaleLowerCase("it-IT") === ingrediente.trim().toLocaleLowerCase("it-IT")
        );
        if (!canonical) return righe;
        const senza = Array.isArray(riga.senza) ? riga.senza : [];
        const chiaveIngrediente = canonical.trim().toLocaleLowerCase("it-IT");
        const presente = senza.some(item =>
            typeof item === "string"
            && item.trim().toLocaleLowerCase("it-IT") === chiaveIngrediente
        );
        return righe.map((elemento, indice) => indice !== rigaAttiva ? elemento : {
            ...elemento,
            senza: presente
                ? senza.filter(item => typeof item !== "string"
                    || item.trim().toLocaleLowerCase("it-IT") !== chiaveIngrediente)
                : [...senza, canonical]
        });
    }

    function toggleNotaRiga(righe, rigaAttiva, valore) {
        const riga = righe[rigaAttiva];
        if (!riga || typeof valore !== "string") return righe;
        const canonical = NOTE_RIGA.find(item =>
            item.toLocaleLowerCase("it-IT") === valore.trim().toLocaleLowerCase("it-IT")
        );
        if (!canonical) return righe;
        const notes = normalizzaNoteRiga(riga.note);
        const normalized = canonical.toLocaleLowerCase("it-IT");
        const presente = notes.some(item => item.toLocaleLowerCase("it-IT") === normalized);
        return righe.map((elemento, indice) => indice !== rigaAttiva ? elemento : {
            ...elemento,
            note: presente
                ? notes.filter(item => item.toLocaleLowerCase("it-IT") !== normalized)
                : [...notes, canonical]
        });
    }

    function intestazioneExtra(righe, rigaAttiva) {
        const riga = righe[rigaAttiva];
        if (!riga || !ammetteExtra(riga)) return "Extra — aggiungi prima una pizza";
        const righeConStessoNome = righe.filter(elemento => elemento.prodotto === riga.prodotto);
        const posizione = righeConStessoNome.indexOf(riga) + 1;
        const disambiguazione = righeConStessoNome.length > 1 ? ` (n° ${posizione})` : "";
        return `Extra per: ${riga.prodotto}${disambiguazione}`;
    }

    function creaStatoMoltiplicatore() {
        return { numero: "", armato: false };
    }

    function premiTastoMoltiplicatore(stato, tasto) {
        if (tasto === "C") return creaStatoMoltiplicatore();
        if (tasto === "×") {
            return stato.numero ? { ...stato, armato: true } : stato;
        }
        if (!/^\d$/.test(tasto)) return stato;

        const numeroCorrente = stato.armato ? "" : stato.numero;
        if (numeroCorrente.length >= 2 || (!numeroCorrente && tasto === "0")) {
            return stato.armato ? creaStatoMoltiplicatore() : stato;
        }
        return { numero: `${numeroCorrente}${tasto}`, armato: false };
    }

    function quantitaDaApplicare(stato) {
        return stato.armato ? Number(stato.numero) : 1;
    }

    function testoMoltiplicatore(stato) {
        if (!stato.numero) return "—";
        return stato.armato ? `${stato.numero} ×` : stato.numero;
    }

    function aggiornaConteggioProdotti(elemento, numero) {
        elemento.textContent = `${numero} ${numero === 1 ? "prodotto" : "prodotti"}`;
    }

    function controllaLimiteRighe(righeAttuali, quantitaRichiesta) {
        const righeValide = Number.isInteger(righeAttuali) && righeAttuali >= 0;
        const disponibili = righeValide ? Math.max(0, LIMITE_RIGHE_ORDINE - righeAttuali) : 0;
        return {
            consentito: righeValide && righeAttuali <= LIMITE_RIGHE_ORDINE && Number.isInteger(quantitaRichiesta)
                && quantitaRichiesta > 0 && quantitaRichiesta <= disponibili,
            disponibili
        };
    }

    function impostaValoreControllo(controllo, valore, tipoEvento) {
        controllo.value = valore;
        controllo.dispatchEvent(new Event(tipoEvento, { bubbles: true }));
    }

    function normalizzaNumeroTavolo(valore) {
        const testo = String(valore ?? "").trim();
        if (!/^\d+$/.test(testo)) return "";
        const numero = Number(testo);
        return Number.isInteger(numero) && numero >= 1 && numero <= 99 ? String(numero) : "";
    }

    function nomeTavoloDaNumero(valore) {
        const numero = normalizzaNumeroTavolo(valore);
        return numero ? `Tavolo ${numero}` : "";
    }

    function numeroTavoloDaNome(nome) {
        const corrispondenza = /^Tavolo\s+(\d+)$/i.exec(String(nome ?? "").trim());
        return corrispondenza ? normalizzaNumeroTavolo(corrispondenza[1]) : "";
    }

    function calcolaTavoliOccupati(orders) {
        const occupied = new Map();
        for (const order of orders || []) {
            const type = order?.tipo === "sala" ? "tavolo" : order?.tipo || "tavolo";
            if (type !== "tavolo" || order?.tavoloChiuso === true) continue;
            const table = numeroTavoloDaNome(order.tavoloOCliente);
            if (!table) continue;
            const previous = occupied.get(table);
            const timestamp = Date.parse(order.dataOra);
            const previousTimestamp = Date.parse(previous?.ordine.dataOra);
            if (!previous) {
                occupied.set(table, { ordine: order, numeroOrdini: 1 });
                continue;
            }
            previous.numeroOrdini++;
            const timestampValue = Number.isFinite(timestamp) ? timestamp : -Infinity;
            const previousTimestampValue = Number.isFinite(previousTimestamp) ? previousTimestamp : -Infinity;
            const stessoOrario = timestampValue === previousTimestampValue;
            if (timestampValue > previousTimestampValue
                    || (stessoOrario && Number(order.numero) > Number(previous.ordine.numero))) {
                previous.ordine = order;
            }
        }
        return occupied;
    }

    function partiDataOraRoma(valore) {
        const data = new Date(valore);
        if (!Number.isFinite(data.getTime())) return null;
        const parti = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {
            timeZone: "Europe/Rome",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            hourCycle: "h23"
        }).formatToParts(data)
            .filter(parte => parte.type !== "literal")
            .map(parte => [parte.type, parte.value]));
        return parti;
    }

    function giornataServizioForno(valore) {
        const parti = partiDataOraRoma(valore);
        if (!parti) return null;
        const data = new Date(Date.UTC(
            Number(parti.year),
            Number(parti.month) - 1,
            Number(parti.day) - (Number(parti.hour) < 5 ? 1 : 0)
        ));
        return data.toISOString().slice(0, 10);
    }

    function indiceFasciaForno(orario) {
        if (typeof orario !== "string" || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(orario)) return -1;
        const ora = Number(orario.slice(0, 2));
        return ora >= 18 && ora < 23 ? ora - 18 : -1;
    }

    // Nel forno vanno pizze, ripieni e panuozzi; i polli si contano a parte.
    // Le pizze fritte e gli altri fritti non passano dal forno.
    function tipoProdottoForno(categoriaId, categoriaNome) {
        const testo = `${categoriaId} ${categoriaNome}`
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase();
        if (/poll/.test(testo)) return "pollo";
        if (/fritt/.test(testo)) return null;
        if (/pizz|ripien|panuozz/.test(testo)) return "pizza";
        return null;
    }

    function calcolaCaricoForno({
        ordini = [],
        menu = [],
        tipo,
        orario,
        righeCorrenti = [],
        numeroEscluso = null,
        dataServizio,
        adesso = new Date()
    } = {}) {
        const categorie = new Map();
        for (const prodotto of Array.isArray(menu) ? menu : []) {
            const id = String(prodotto?.categoria ?? prodotto?.id ?? "");
            if (!id) continue;
            const nome = String(prodotto.categoriaNome || prodotto.nomeCategoria
                || (prodotto.categoria === undefined ? prodotto.nome : "") || "");
            if (!categorie.has(id)) categorie.set(id, { nome });
        }
        const contaRighe = righe => (Array.isArray(righe) ? righe : []).reduce((conteggio, riga) => {
            if (!riga || isCoperto({ nome: riga.prodotto })) return conteggio;
            const categoriaId = String(riga.categoria ?? riga.categoriaId ?? "");
            const categoria = categorie.get(categoriaId);
            const categoriaNome = String(riga.categoriaNome || riga.nomeCategoria || categoria?.nome || "");
            const tipoForno = tipoProdottoForno(categoriaId, categoriaNome);
            if (!tipoForno) return conteggio;
            const quantitaValore = riga.quantita === undefined ? 1 : Number(riga.quantita);
            const quantita = Number.isSafeInteger(quantitaValore) && quantitaValore > 0
                ? quantitaValore
                : 1;
            if (tipoForno === "pollo") conteggio.polli += quantita;
            else conteggio.pizze += quantita;
            return conteggio;
        }, { pizze: 0, polli: 0 });
        const conteggi = Array.from({ length: 5 }, () => ({
            pizze: 0,
            polli: 0,
            pizzeComanda: 0,
            pizzePerTipo: Object.fromEntries(TIPI_ORDINE_FORNO.map(voce => [voce, 0]))
        }));
        const giorno = typeof dataServizio === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dataServizio)
            ? dataServizio
            : giornataServizioForno(adesso);

        for (const ordine of Array.isArray(ordini) ? ordini : []) {
            const tipoOrdine = ordine?.tipo === "sala" ? "tavolo" : ordine?.tipo;
            if (!TIPI_ORDINE_FORNO.includes(tipoOrdine)
                    || numeroEscluso !== null && String(ordine.numero) === String(numeroEscluso)
                    || giornataServizioForno(ordine.dataOra) !== giorno) {
                continue;
            }
            let oraOrdine = ordine.orario;
            if (tipoOrdine === "tavolo") {
                const parti = partiDataOraRoma(ordine.dataOra);
                if (!parti) continue;
                oraOrdine = `${parti.hour}:${parti.minute}`;
            }
            const indice = indiceFasciaForno(oraOrdine);
            if (indice < 0) continue;
            const carico = contaRighe(ordine.righe);
            conteggi[indice].pizze += carico.pizze;
            conteggi[indice].polli += carico.polli;
            conteggi[indice].pizzePerTipo[tipoOrdine] += carico.pizze;
        }

        const tipoCorrente = tipo === "sala" ? "tavolo" : tipo;
        const riferimento = adesso instanceof Date ? adesso : new Date(adesso);
        const partiRiferimento = partiDataOraRoma(riferimento);
        const orarioCorrente = tipoCorrente === "tavolo" && partiRiferimento
            ? `${partiRiferimento.hour}:${partiRiferimento.minute}`
            : orario;
        const indiceComanda = indiceFasciaForno(orarioCorrente);
        const corrente = contaRighe(righeCorrenti);
        if (indiceComanda >= 0) {
            conteggi[indiceComanda].pizzeComanda = corrente.pizze;
            conteggi[indiceComanda].pizze += corrente.pizze;
            conteggi[indiceComanda].polli += corrente.polli;
            if (TIPI_ORDINE_FORNO.includes(tipoCorrente)) {
                conteggi[indiceComanda].pizzePerTipo[tipoCorrente] += corrente.pizze;
            }
        }
        const fasce = [];
        for (let indice = 0; indice < conteggi.length; indice++) {
            const conteggio = conteggi[indice];
            const pizze = conteggio.pizze;
            const stato = pizze >= FORNO_LIMITE_PIZZE_ORA
                ? "pieno"
                : pizze >= FORNO_SOGLIA_AVVISO ? "quasi" : "ok";
            fasce.push({
                etichetta: `${indice + 18}-${indice + 19}`,
                pizze,
                polli: conteggio.polli,
                pizzeComanda: conteggio.pizzeComanda,
                pizzePerTipo: conteggio.pizzePerTipo,
                selezionata: indice === indiceComanda,
                stato
            });
        }
        return { fasce, pizzeComanda: indiceComanda >= 0 ? corrente.pizze : 0 };
    }

    function riepilogoCaricoForno(fasce) {
        const avvisi = (Array.isArray(fasce) ? fasce : [])
            .filter(fascia => Number.isFinite(fascia?.pizze) && fascia.pizze >= FORNO_SOGLIA_AVVISO);
        const testo = avvisi.length
            ? `Forno ${avvisi.map(fascia => `${fascia.etichetta}: ${fascia.pizze}/${FORNO_LIMITE_PIZZE_ORA} pizze`).join(" · ")}`
            : "";
        return {
            testo,
            stato: avvisi.some(fascia => fascia.pizze >= FORNO_LIMITE_PIZZE_ORA)
                ? "pieno"
                : avvisi.length ? "quasi" : ""
        };
    }

    function creaGestoreTavoli() {
        let tavolo = "";
        let numero = "";
        let numeroPersonalizzato = "";
        let aperto = false;
        let errore = "";

        function statoCorrente() {
            return { tavolo, numero, numeroPersonalizzato, aperto, errore };
        }

        return {
            stato: statoCorrente,
            togglePersonalizzato() {
                aperto = !aperto;
                if (aperto && !numeroPersonalizzato) {
                    tavolo = "";
                    numero = "";
                    errore = "";
                }
                return statoCorrente();
            },
            impostaNumeroPersonalizzato(valore) {
                aperto = true;
                numero = String(valore ?? "");
                numeroPersonalizzato = normalizzaNumeroTavolo(numero);
                tavolo = nomeTavoloDaNumero(numero);
                errore = numeroPersonalizzato ? "" : "Numero tavolo da 1 a 99";
                return statoCorrente();
            },
            scegli(numeroScelto) {
                tavolo = nomeTavoloDaNumero(numeroScelto);
                numero = "";
                numeroPersonalizzato = "";
                aperto = false;
                errore = tavolo ? "" : "Numero tavolo da 1 a 99";
                return statoCorrente();
            },
            reset() {
                tavolo = "";
                numero = "";
                numeroPersonalizzato = "";
                aperto = false;
                errore = "";
                return statoCorrente();
            }
        };
    }

    function datiObbligatoriMancanti(tipo, dati) {
        if (tipo === "tavolo") {
            const persone = Number(dati.numeroPersone);
            if (!String(dati.tavolo || "").trim()) return "tavolo";
            if (!Number.isInteger(persone) || persone < 1 || persone > 30) return "persone";
            return null;
        }
        if (tipo === "banco") return String(dati.cognome || "").trim() ? null : "cognome";
        if (tipo === "ritiro") {
            if (!String(dati.nome || "").trim()) return "nome";
            if (!String(dati.telefono || "").trim() || dati.telefonoValido === false) return "telefono";
            return null;
        }
        if (tipo === "consegna") {
            if (!String(dati.indirizzo || "").trim()) return "indirizzo";
            if (!String(dati.telefono || "").trim() || dati.telefonoValido === false) return "telefono";
            return null;
        }
        return "tipo";
    }

    function datiOrdineCompleti(tipo, dati) {
        return datiObbligatoriMancanti(tipo, dati) === null;
    }

    function deveChiudereIntestazione(
        tipo,
        dati,
        { inputAttivo = false, motivo = "cambio", chiudiSuProdotto = false } = {}
    ) {
        if (inputAttivo) return false;
        if (motivo === "prodotto" && chiudiSuProdotto) return true;
        if (tipo === "tavolo") return datiOrdineCompleti(tipo, dati);
        if (tipo === "banco") {
            return datiOrdineCompleti(tipo, dati) && ["sfocatura", "aggiunta"].includes(motivo);
        }
        if (tipo === "ritiro" || tipo === "consegna") {
            return motivo === "prodotto" || (motivo === "sfocatura" && datiOrdineCompleti(tipo, dati));
        }
        return false;
    }

    function riepilogoIntestazione(tipo, dati, { mostraCampiMancanti = false } = {}) {
        if (tipo === "tavolo") {
            const tavolo = String(dati.tavolo || "").trim() || "Tavolo ?";
            const persone = Number(dati.numeroPersone);
            const tavoloMancante = !String(dati.tavolo || "").trim();
            const personeValide = Number.isInteger(persone) && persone >= 1 && persone <= 30;
            if (mostraCampiMancanti && (tavoloMancante || !personeValide)) {
                const campiMancanti = [];
                if (tavoloMancante) campiMancanti.push("tavolo");
                if (!personeValide) campiMancanti.push("persone");
                return `${tavolo} · scegli ${campiMancanti.join(" e ")}`;
            }
            return `${dati.tavolo} · ${persone} ${persone === 1 ? "persona" : "persone"}`;
        }
        if (tipo === "banco") {
            const cognome = String(dati.cognome || "").trim();
            if (cognome) return `Banco · ${cognome}`;
            return mostraCampiMancanti ? "Banco · manca il cognome" : "Banco · ";
        }
        if (tipo === "ritiro") {
            const nome = String(dati.nome || "").trim();
            const telefono = String(dati.telefono || "").trim();
            const mancanti = [];
            if (!nome) mancanti.push("nome");
            if (!telefono || dati.telefonoValido === false) mancanti.push("telefono");
            if (mostraCampiMancanti && mancanti.length) {
                const riepilogoMancanti = mancanti.length > 1
                    ? `mancano ${mancanti.join("/")}`
                    : `manca ${mancanti[0]}`;
                return `Ritiro · ${riepilogoMancanti}`;
            }
            return ["Ritiro", nome, String(dati.orario || "").trim()].filter(Boolean).join(" · ");
        }
        if (tipo === "consegna") {
            const indirizzo = String(dati.indirizzo || "").trim();
            const telefono = String(dati.telefono || "").trim();
            const mancanti = [];
            if (!indirizzo) mancanti.push("indirizzo");
            if (!telefono || dati.telefonoValido === false) mancanti.push("telefono");
            if (mostraCampiMancanti && mancanti.length) {
                const riepilogoMancanti = mancanti.length > 1
                    ? `mancano ${mancanti.join("/")}`
                    : `manca ${mancanti[0]}`;
                return `Consegna · ${riepilogoMancanti}`;
            }
            return ["Consegna", indirizzo, String(dati.orario || "").trim()].filter(Boolean).join(" · ");
        }
        return "";
    }

    // Orario "HH:MM" tra N minuti, arrotondato per eccesso ai 5 minuti.
    function orarioTraMinuti(minuti, adesso = new Date()) {
        const passo = 5 * 60 * 1000;
        const data = new Date(Math.ceil((adesso.getTime() + minuti * 60 * 1000) / passo) * passo);
        return `${String(data.getHours()).padStart(2, "0")}:${String(data.getMinutes()).padStart(2, "0")}`;
    }

    // Consegne e ritiri partono da "tra 30 minuti"; banco e tavolo dall'ora attuale.
    function orarioPredefinito(tipo, adesso = new Date()) {
        if (tipo === "consegna" || tipo === "ritiro") return orarioTraMinuti(30, adesso);
        return `${String(adesso.getHours()).padStart(2, "0")}:${String(adesso.getMinutes()).padStart(2, "0")}`;
    }

    function anteprimaNota(testo, lunghezza = 40) {
        const nota = String(testo || "").replace(/\s+/g, " ").trim();
        return nota.length > lunghezza ? `${nota.slice(0, lunghezza)}…` : nota;
    }

    function notaContiene(testo, nota) {
        const ricerca = String(nota ?? "").trim();
        if (!ricerca) return false;
        const notaNormalizzata = ricerca.toLocaleLowerCase("it-IT");
        return String(testo ?? "").split(",").some(voce =>
            voce.trim().toLocaleLowerCase("it-IT") === notaNormalizzata
        );
    }

    function aggiungiNotaRapida(testo, nota) {
        const valoreNota = String(nota ?? "").trim();
        const valoreTesto = String(testo ?? "");
        if (!valoreNota || notaContiene(valoreTesto, valoreNota)) return valoreTesto;
        return valoreTesto.trim() ? `${valoreTesto.trimEnd()}, ${valoreNota}` : valoreNota;
    }

    function togliNotaRapida(testo, nota) {
        const valoreNota = String(nota ?? "").trim();
        const valoreTesto = String(testo ?? "");
        if (!valoreNota) return valoreTesto;
        const notaNormalizzata = valoreNota.toLocaleLowerCase("it-IT");
        return valoreTesto.split(",")
            .filter(voce => voce.trim().toLocaleLowerCase("it-IT") !== notaNormalizzata)
            .join(", ")
            .replace(/ {2,}/g, " ")
            .trim();
    }

    function statoRigheMenuConvenzione(righe) {
        const rows = Array.isArray(righe) ? righe : [];
        return {
            haMenu: rows.some(riga => typeof riga?.menuConvenzione === "string"),
            haProdottiNormali: rows.some(riga => typeof riga?.menuConvenzione !== "string")
        };
    }

    return {
        LIMITE_RIGHE_ORDINE,
        NOTE_RIGA,
        leggiCacheMenu,
        salvaCacheMenu,
        caricaMenuConCache,
        creaGestoreSuggerimentiClienti,
        etichettaOrdiniCliente,
        applicaClienteIndirizzo,
        normalizza,
        filtraProdotti,
        creaPagineProdotti,
        filtraExtra,
        trovaComponibileSenzaIngredienti,
        ammetteExtra,
        isCoperto,
        calcolaCoperto,
        creaRiga,
        preparaRigheModifica,
        creaPayloadComanda,
        puoSalvareModifica,
        aggiungiProdotti,
        aggiungiMenuConvenzione,
        quantitaProdotto,
        preparaRipetizione,
        impostaRigaAttiva,
        indiciGruppoUguale,
        raggruppaRigheConferma,
        raggruppaRigheConMenu,
        rimuoviProdotto,
        statoRigheMenuConvenzione,
        toggleExtra,
        toggleSenza,
        toggleNotaRiga,
        normalizzaNoteRiga,
        normalizzaSenzaIngredienti,
        intestazioneExtra,
        creaStatoMoltiplicatore,
        premiTastoMoltiplicatore,
        quantitaDaApplicare,
        testoMoltiplicatore,
        aggiornaConteggioProdotti,
        controllaLimiteRighe,
        impostaValoreControllo,
        normalizzaNumeroTavolo,
        nomeTavoloDaNumero,
        numeroTavoloDaNome,
        calcolaTavoliOccupati,
        calcolaCaricoForno,
        riepilogoCaricoForno,
        FORNO_LIMITE_PIZZE_ORA,
        FORNO_SOGLIA_AVVISO,
        creaGestoreTavoli,
        datiObbligatoriMancanti,
        datiOrdineCompleti,
        deveChiudereIntestazione,
        riepilogoIntestazione,
        anteprimaNota,
        orarioTraMinuti,
        orarioPredefinito,
        aggiungiNotaRapida,
        togliNotaRapida,
        notaContiene
    };
})();

if (typeof module !== "undefined" && module.exports) module.exports = prodottiUI;
if (typeof window !== "undefined") window.prodottiUI = prodottiUI;
