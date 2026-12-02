// Ordini: invio, listener, menu e avvio della pagina.
/* global aggiornaAccessibilitaBarraSheet:readonly, aggiornaBottoneCostoConsegna:readonly, aggiornaCacheClienteDopoInvio:readonly, aggiornaForno:readonly, aggiornaIndicatoreProdotti:readonly, aggiornaMenuConvenzioneGuidato:readonly, aggiornaPaginazioneExtra:readonly, aggiornaPosizionePannelloExtra:readonly, aggiornaPulsanteNote:readonly, aggiornaRicercaClienteAbituale:readonly, aggiornaRicercaClientiIndirizzo:readonly, aggiornaRighePaginaProdotti:readonly, aggiornaSelettorePersone:readonly, aggiornaSelettoreTavoli:readonly, aggiornaSheetAlCambioViewport:readonly, aggiornaStatoCaricamentoModifica:readonly, aggiornaStatoIntestazione:readonly, aggiornaTavoliOccupati:readonly, aggiornaTipoOrdine:readonly, aggiornaToggleIngredienti:readonly, aggiornaTrascinamentoChiusuraSheet:readonly, aggiornaTrascinamentoRiepilogo:readonly */
/* global aggiornatoAlleModifica:writable, aggiungiMenuConvenzioneSelezionato:readonly, aggiungiNotaRapida:readonly, annullaModificaModale:readonly, annullaTrascinamentoChiusuraSheet:readonly, annullaTrascinamentoRiepilogo:readonly, apriConferma:readonly, apriForno:readonly, apriIntestazione:readonly, apriRicerca:readonly, attivaRiepilogoSheetDaTastiera:readonly, avviaTrascinamentoChiusuraSheet:readonly, avviaTrascinamentoRiepilogo:readonly, barraConto:readonly, bottoneCostoConsegna:readonly, bottoneIngredienti:readonly, bottoneRicerca:readonly, bozzaPronta:writable, calcolaCoperto:readonly, caricamentoModificaInCorso:writable, chiudiConferma:readonly, chiudiIntestazione:readonly, chiudiMenuConvenzione:readonly, chiudiPannelloExtra:readonly, chiudiRicerca:readonly, chiudiRiepilogoSheet:readonly, chiudiRisultatiClientiIndirizzo:readonly */
/* global clientiAbituali:readonly, clientiIndirizzoRisultati:readonly, composerMain:readonly, confermaModale:readonly, configuraAggiornamentoTavoliOccupati:readonly, convenzioneOrdine:writable, copertoOrdine:writable, costoConsegna:writable, creaPayloadCorrente:readonly, creaSelettoriOrdine:readonly, datiIntestazioneCorrenti:readonly, datiOrdineCompleti:readonly, erroreCaricamentoModifica:writable, etichetteCategorie:writable, extraAperto:writable, extraFatto:readonly, extraIntestazione:readonly, extraLista:readonly, extraPaginaPrecedente:readonly, extraPaginaSuccessiva:readonly, extraRicerca:readonly, firmaBozzaRipristinata:writable, firmaComandaCorrente:readonly, firmaComandaVuota:writable, firmaModificaOriginale:writable, fornoApri:readonly, fornoChiudi:readonly, fornoDialog:readonly, gestioneTavoli:readonly */
/* global gestisciTastoMoltiplicatore:readonly, ignoraClickDopoTrascinamentoExtra:writable, impostaPersonePersonalizzate:readonly, ingredientiVisibili:writable, inizializzaBozzaNuova:readonly, inputIndirizzoConsegna:readonly, intestazione:readonly, intestazioneCompatta:readonly, intrappolaFocusNelRiepilogoSheet:readonly, invia:readonly, isCoperto:readonly, mediaGrigliaExtra:readonly, mediaPannelloExtra:readonly, mediaRiepilogoSheet:readonly, menuConvenzioneAggiungi:readonly, menuConvenzioneAnnulla:readonly, menuConvenzioneBibitaSelezionata:writable, menuConvenzioneBibite:readonly, menuConvenzioneIndietro:readonly, menuConvenzioneModale:readonly, menuConvenzionePasso:writable, menuConvenzionePizze:readonly, mostraMessaggio:readonly, nascondiFascettaBozza:readonly, notaContiene:readonly, note:readonly, noteAperta:writable, noteRapide:readonly */
/* global noteRigaLista:readonly, noteToggle:readonly, notificaCaricoForno:readonly, numeroModifica:readonly, numeroPersone:readonly, numeroPersoneOriginale:writable, numeroTavoloDaNome:readonly, numeroTavoloPersonalizzato:readonly, nuovaChiaveInvio:readonly, oraLocale:readonly, orario:readonly, pagamentoConsegna:readonly, pagamentoModifica:writable, pagamentoRitiro:readonly, paginaRitornoModifica:readonly, payloadOriginaleModifica:writable, pianificaSalvataggioBozza:readonly, preparaRigheModifica:readonly, prodotti:readonly, prodottiIndicatore:readonly, prodottiWrapper:readonly, prodottoCoperto:writable, puoSalvareModifica:readonly, renderGrigliaExtra:readonly, renderProdotti:readonly, renderRiepilogo:readonly, renderRisultatiRicerca:readonly, ricercaInput:readonly, ricercaModale:readonly, ricercaPagine:readonly, ricercaRisultati:readonly */
/* global ricercaTasti:readonly, ricercaWrapper:readonly, riepilogo:readonly, riepilogoSheetAperto:writable, riepilogoSheetApri:readonly, riepilogoSheetBackdrop:readonly, riepilogoSheetChiudi:readonly, riepilogoSheetHeader:readonly, riepilogoSheetLista:readonly, rimuoviBozzaCorrente:readonly, rimuoviRigaRiepilogo:readonly, ripristinaBozza:readonly, ripristinaIntestazioneComanda:readonly, riprovaModifica:readonly, salvaBozzaOra:readonly, senzaIngredientiLista:readonly, sezionePersone:readonly, sezioneTavoli:readonly, spostaPaginaExtra:readonly, stato:readonly, tabsCategorie:readonly, tavolo:readonly, terminaTrascinamentoChiusuraSheet:readonly, terminaTrascinamentoExtra:readonly, terminaTrascinamentoRiepilogo:readonly, tipoOrdine:readonly, tipoOrdineCorrente:writable, tipoOrdineOriginale:writable, toggleNotaRiga:readonly, toggleSenza:readonly */
/* global portaPannelloExtraInVista:readonly, togliNotaRapida:readonly, trascinamentoExtra:writable, versioneBozzaScartata:writable */
/* exported abilitaTrascinamentoOrizzontale, aggiornaAccessibilitaBarraSheet, aggiornaBottoneCostoConsegna, aggiornaCacheClienteDopoInvio, aggiornaForno, aggiornaIndicatoreProdotti, aggiornaMenuConvenzioneGuidato, aggiornaPaginazioneExtra, aggiornaPosizionePannelloExtra, aggiornaPulsanteNote, aggiornaRicercaClienteAbituale, aggiornaRicercaClientiIndirizzo, aggiornaRighePaginaProdotti, aggiornaSelettorePersone, aggiornaSelettoreTavoli, aggiornaSheetAlCambioViewport, aggiornaStatoCaricamentoModifica, aggiornaStatoIntestazione, aggiornaTavoliOccupati, aggiornaTipoOrdine, aggiornaToggleIngredienti, aggiornaTrascinamentoChiusuraSheet, aggiornaTrascinamentoRiepilogo, aggiornatoAlleModifica, aggiungiMenuConvenzioneSelezionato, aggiungiNotaRapida, annullaModificaModale, annullaTrascinamentoChiusuraSheet, annullaTrascinamentoRiepilogo, applicaMenu */
/* exported apriConferma, apriForno, apriIntestazione, apriRicerca, attivaRiepilogoSheetDaTastiera, avviaTrascinamentoChiusuraSheet, avviaTrascinamentoRiepilogo, barraConto, bottoneCostoConsegna, bottoneIngredienti, bottoneRicerca, bozzaPronta, calcolaCoperto, caricamentoMenu, caricamentoModificaInCorso, chiudiConferma, chiudiIntestazione, chiudiMenuConvenzione, chiudiPannelloExtra, chiudiRicerca, chiudiRiepilogoSheet, chiudiRisultatiClientiIndirizzo, clientiAbituali, clientiIndirizzoRisultati, composerMain, confermaModale, configuraAggiornamentoTavoliOccupati, convenzioneOrdine, copertoOrdine, costoConsegna, creaPayloadCorrente, creaSelettoriOrdine, datiIntestazioneCorrenti, datiOrdineCompleti, erroreCaricamentoModifica, etichetteCategorie, extraAperto, extraFatto, extraIntestazione, extraLista, extraPaginaPrecedente, extraPaginaSuccessiva */
/* exported extraRicerca, firmaBozzaRipristinata, firmaComandaCorrente, firmaComandaVuota, firmaModificaOriginale, fornoApri, fornoChiudi, fornoDialog, gestioneTavoli, gestisciTastoMoltiplicatore, ignoraClickDopoTrascinamentoExtra, impostaPersonePersonalizzate, ingredientiVisibili, inizializzaBozzaNuova, inizializzaModifica, inputIndirizzoConsegna, intestazione, intestazioneCompatta, intrappolaFocusNelRiepilogoSheet, invia, inviaOrdine, isCoperto, mediaGrigliaExtra, mediaPannelloExtra, mediaRiepilogoSheet, menuConvenzioneAggiungi, menuConvenzioneAnnulla, menuConvenzioneBibitaSelezionata, menuConvenzioneBibite, menuConvenzioneIndietro, menuConvenzioneModale, menuConvenzionePasso, menuConvenzionePizze, mostraMessaggio, nascondiFascettaBozza, notaContiene, note, noteAperta, noteRapide, noteRigaLista, noteToggle, notificaCaricoForno, numeroModifica */
/* exported numeroPersone, numeroPersoneOriginale, numeroTavoloDaNome, numeroTavoloPersonalizzato, nuovaChiaveInvio, oraLocale, orario, pagamentoConsegna, pagamentoModifica, pagamentoRitiro, paginaRitornoModifica, payloadOriginaleModifica, pianificaSalvataggioBozza, preparaRigheModifica, prodotti, prodottiIndicatore, prodottiWrapper, prodottoCoperto, puoSalvareModifica, renderGrigliaExtra, renderProdotti, renderRiepilogo, renderRisultatiRicerca, ricercaInput, ricercaModale, ricercaPagine, ricercaRisultati, ricercaTasti, ricercaWrapper, riepilogo, riepilogoSheetAperto, riepilogoSheetApri, riepilogoSheetBackdrop, riepilogoSheetChiudi, riepilogoSheetHeader, riepilogoSheetLista, rimuoviBozzaCorrente, rimuoviRigaRiepilogo, ripristinaBozza, ripristinaIntestazioneComanda, riprovaModifica, salvaBozzaOra, senzaIngredientiLista, sezionePersone, sezioneTavoli */
/* exported spostaPaginaExtra, stato, tabsCategorie, tavolo, terminaTrascinamentoChiusuraSheet, terminaTrascinamentoExtra, terminaTrascinamentoRiepilogo, tipoOrdine, tipoOrdineCorrente, tipoOrdineOriginale, toggleNotaRiga, toggleSenza, togliNotaRapida, trascinamentoExtra, versioneBozzaScartata */

async function inviaOrdine() {
    if (numeroModifica && !puoSalvareModifica(payloadOriginaleModifica)) return;
    chiudiConferma();
    invia.disabled = true;
    const ordine = creaPayloadCorrente();
    salvaBozzaOra();
    if (numeroModifica) {
        mostraMessaggio("Salvataggio modifiche in corso...", "");
        try {
            if (navigator.onLine === false) throw new TypeError("offline");
            const risposta = await fetch(`/api/ordini/${numeroModifica}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(ordine)
            });
            const dati = await risposta.json();
            if (!risposta.ok) throw new Error(dati.errore || "Salvataggio non riuscito.");
            rimuoviBozzaCorrente();
            nascondiFascettaBozza();
            bozzaPronta = false;
            mostraMessaggio(
                `Ordine #${numeroModifica} aggiornato. ${dati.messaggioStampa}`,
                dati.stampaCompletata || dati.stampaInCoda ? "successo" : "errore"
            );
            window.setTimeout(() => window.location.replace(paginaRitornoModifica), 1200);
        } catch (errore) {
            const senzaConnessione = navigator.onLine === false || errore instanceof TypeError;
            mostraMessaggio(
                senzaConnessione
                    ? "Modifiche NON salvate: manca la connessione. Riprova appena torna internet."
                    : errore.message,
                "errore"
            );
            invia.disabled = false;
        }
        return;
    }
    mostraMessaggio("Invio ordine in corso...", "");
    let richiestaPartita = false;
    try {
        if (navigator.onLine === false) throw new TypeError("offline");
        richiestaPartita = true;
        const risposta = await fetch("/api/ordini", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...ordine, idempotencyKey: stato.chiaveInvio })
        });
        const dati = await risposta.json();
        if (!risposta.ok) throw new Error(dati.errore || "Invio non riuscito.");
        rimuoviBozzaCorrente();
        nascondiFascettaBozza();
        aggiornaCacheClienteDopoInvio(ordine, dati);
        // Le bibite vendute cambiano le scorte: aggiorna "Ne restano N" sulle card.
        aggiornaMenuSeCambiato(versioneMenuApplicata, true);
        mostraMessaggio(
            `Ordine #${dati.numero} salvato. ${dati.messaggioStampa}`,
            dati.stampaCompletata || dati.stampaInCoda ? "successo" : "errore"
        );
        stato.righe = [];
        stato.rigaAttiva = null;
        convenzioneOrdine = null;
        stato.chiaveInvio = nuovaChiaveInvio();
        costoConsegna = 0;
        aggiornaBottoneCostoConsegna();
        document.getElementById("cliente-ritiro").value = "";
        document.getElementById("telefono-ritiro").value = "";
        document.getElementById("cognome-banco").value = "";
        document.getElementById("indirizzo-consegna").value = "";
        document.getElementById("telefono-consegna").value = "";
        chiudiRisultatiClientiIndirizzo();
        clientiAbituali.reset();
        aggiornaRicercaClienteAbituale();
        ripristinaIntestazioneComanda();
        orario.value = window.prodottiUI.orarioPredefinito(tipoOrdine.value);
        pagamentoRitiro.value = "non_pagato";
        pagamentoConsegna.value = "non_pagato";
        firmaBozzaRipristinata = null;
        firmaComandaVuota = firmaComandaCorrente();
        renderRiepilogo();
        void aggiornaTavoliOccupati();
    } catch (errore) {
        const senzaConnessione = navigator.onLine === false || errore instanceof TypeError;
        mostraMessaggio(
            senzaConnessione
                ? richiestaPartita
                    ? "Connessione persa durante l'invio: la comanda potrebbe essere gia' arrivata. Riprova: se era gia' arrivata non verra' duplicata."
                    : "Comanda NON inviata: manca la connessione. Riprova appena torna internet."
                : errore.message,
            "errore"
        );
        invia.disabled = false;
    }
}
function abilitaTrascinamentoOrizzontale(griglia) {
    let trascinamento = null;
    let ignoraClick = false;
    griglia.addEventListener("pointerdown", evento => {
        if (evento.pointerType !== "mouse" || evento.button !== 0) return;
        trascinamento = {
            inizioX: evento.clientX,
            scrollIniziale: griglia.scrollLeft,
            iniziato: false
        };
    });
    document.addEventListener("pointermove", evento => {
        if (!trascinamento) return;
        const spostamento = evento.clientX - trascinamento.inizioX;
        if (!trascinamento.iniziato && Math.abs(spostamento) < 5) return;
        trascinamento.iniziato = true;
        griglia.classList.add("is-dragging");
        griglia.scrollLeft = trascinamento.scrollIniziale - spostamento;
        evento.preventDefault();
    });
    function terminaTrascinamento() {
        if (!trascinamento) return;
        const trascinata = trascinamento.iniziato;
        trascinamento = null;
        griglia.classList.remove("is-dragging");
        if (!trascinata) return;
        ignoraClick = true;
        setTimeout(() => (ignoraClick = false), 0);
    }
    document.addEventListener("pointerup", terminaTrascinamento);
    document.addEventListener("pointercancel", terminaTrascinamento);
    griglia.addEventListener(
        "click",
        evento => {
            if (!ignoraClick) return;
            evento.preventDefault();
            evento.stopImmediatePropagation();
        },
        true
    );
}
function applicaMenu(menu, extra) {
    const categoriaPrecedente = stato.categoria;
    stato.menu = menu;
    prodottoCoperto = stato.menu.find(prodotto => isCoperto(prodotto)) || null;
    stato.menu = stato.menu.filter(prodotto => !isCoperto(prodotto));
    stato.extra = extra;
    const labels = new Map(
        [...tabsCategorie.querySelectorAll(".tab[data-tab]")]
            .map(tab => [tab.dataset.tab, tab.textContent.trim()])
    );
    const categorie = new Map();
    for (const prodotto of stato.menu) {
        if (isCoperto(prodotto)) continue;
        if (!categorie.has(prodotto.categoria)) {
            categorie.set(prodotto.categoria, {
                id: prodotto.categoria,
                nome: prodotto.categoriaNome || labels.get(prodotto.categoria) || prodotto.categoria,
                ordine: Number(prodotto.categoriaOrdine || 0)
            });
        }
    }
    tabsCategorie.querySelectorAll(".tab[data-tab]").forEach(tab => tab.remove());
    const ordinate = [...categorie.values()].sort((first, second) => first.ordine - second.ordine);
    etichetteCategorie = {};
    for (const categoria of ordinate) {
        const tab = document.createElement("button");
        tab.type = "button";
        tab.className = "tab";
        tab.dataset.tab = categoria.id;
        tab.textContent = categoria.nome || labels.get(categoria.id) || categoria.id;
        etichetteCategorie[categoria.id] = tab.textContent;
        tabsCategorie.appendChild(tab);
    }
    stato.categoria = categorie.has(categoriaPrecedente) ? categoriaPrecedente : ordinate[0]?.id || "";
    tabsCategorie.querySelectorAll(".tab[data-tab]").forEach(tab => {
        tab.classList.toggle("active", tab.dataset.tab === stato.categoria);
    });
    renderGrigliaExtra();
    renderProdotti();
    renderRiepilogo();
    if (!ricercaModale.hidden) renderRisultatiRicerca();
}

async function inizializzaModifica() {
    if (!numeroModifica || caricamentoModificaInCorso) return;
    caricamentoModificaInCorso = true;
    erroreCaricamentoModifica = false;
    bozzaPronta = false;
    firmaModificaOriginale = null;
    payloadOriginaleModifica = null;
    aggiornaStatoCaricamentoModifica();
    mostraMessaggio(`Caricamento ordine #${numeroModifica}...`, "");
    document.title = `Modifica ordine #${numeroModifica} | CIVICO7`;
    document.querySelector("main.container > header h1").textContent = `Modifica ordine #${numeroModifica}`;
    document.getElementById("btn-annulla").textContent = "Annulla";
    document.getElementById("conferma-invio").textContent = "Salva modifiche";

    try {
        try {
            await caricamentoMenu.aggiornamento;
        } catch (errore) {
            if (!caricamentoMenu.cache) throw errore;
        }
        const risposta = await fetch(`/api/ordini/${numeroModifica}`);
        const ordine = await risposta.json();
        if (!risposta.ok) throw new Error(ordine.errore || "Impossibile caricare l'ordine.");

        const tipo = ordine.tipo === "sala" ? "tavolo" : ordine.tipo || "tavolo";
        const persone = Number.isInteger(ordine.numeroPersone) && ordine.numeroPersone > 0
            ? ordine.numeroPersone
            : 1;
        tipoOrdine.value = tipo;
        tipoOrdineOriginale = tipo;
        numeroPersoneOriginale = persone;
        copertoOrdine = ordine.coperto || null;
        const righeCopertoLegacy = (ordine.righe || []).filter(riga => isCoperto({ nome: riga.prodotto }));
        if (!copertoOrdine && tipoOrdineOriginale === "tavolo" && righeCopertoLegacy.length) {
            const totaleCopertoLegacy = righeCopertoLegacy.reduce(
                (totale, riga) => totale + Number(riga.totale ?? riga.prezzoBase ?? 0),
                0
            );
            copertoOrdine = calcolaCoperto("tavolo", persone, totaleCopertoLegacy / persone);
        }

        gestioneTavoli.reset();
        const numeroTavoloOrdine = numeroTavoloDaNome(ordine.tavoloOCliente);
        if (tipo === "tavolo" && numeroTavoloOrdine) {
            if (Number(numeroTavoloOrdine) <= 15) {
                gestioneTavoli.scegli(numeroTavoloOrdine);
            } else {
                gestioneTavoli.impostaNumeroPersonalizzato(numeroTavoloOrdine);
            }
        }
        aggiornaSelettoreTavoli();
        numeroPersone.value = String(persone);
        impostaPersonePersonalizzate(persone > 8);
        aggiornaSelettorePersone();

        document.getElementById("cliente-ritiro").value = ordine.tipo === "ritiro"
            ? ordine.tavoloOCliente || ""
            : "";
        document.getElementById("indirizzo-consegna").value = ordine.indirizzoConsegna || "";
        document.getElementById("telefono-consegna").value = ordine.telefonoConsegna || "";
        document.getElementById("telefono-ritiro").value = ordine.telefonoRitiro || "";
        document.getElementById("cognome-banco").value = ordine.cognomeBanco || "";
        note.value = ordine.note || "";
        noteAperta = Boolean(note.value);
        orario.value = tipo === "tavolo" ? "" : ordine.orario || oraLocale();
        pagamentoRitiro.value = ordine.statoPagamento || "";
        pagamentoConsegna.value = ordine.statoPagamento || "";
        pagamentoModifica = ordine.statoPagamento || "";
        aggiornatoAlleModifica = ordine.aggiornatoAlle || ordine.dataOra || null;
        costoConsegna = Number(ordine.costoConsegna) === 2 ? 2 : 0;
        convenzioneOrdine = ordine.convenzione
            ? { tipo: ordine.convenzione.tipo }
            : null;
        tipoOrdineCorrente = tipo;
        aggiornaTipoOrdine();
        aggiornaPulsanteNote();

        stato.righe = preparaRigheModifica(ordine.righe, stato.menu, stato.extra);
        stato.rigaAttiva = stato.righe.length ? stato.righe.length - 1 : null;
        extraAperto = false;
        aggiornaBottoneCostoConsegna();
        chiudiRisultatiClientiIndirizzo();
        if (datiOrdineCompleti(tipo, datiIntestazioneCorrenti())) chiudiIntestazione();
        payloadOriginaleModifica = JSON.stringify(creaPayloadCorrente());
        firmaModificaOriginale = firmaComandaCorrente(false);
        versioneBozzaScartata = false;
        const bozzaRestaurata = ripristinaBozza("modifica", aggiornatoAlleModifica);
        bozzaPronta = true;
        erroreCaricamentoModifica = false;
        renderRiepilogo();
        if (!bozzaRestaurata && !versioneBozzaScartata) mostraMessaggio("", "");
    } catch (errore) {
        payloadOriginaleModifica = null;
        erroreCaricamentoModifica = true;
        mostraMessaggio(`Impossibile caricare l'ordine #${numeroModifica}. Riprova.`, "errore");
    } finally {
        caricamentoModificaInCorso = false;
        aggiornaStatoCaricamentoModifica();
    }
}

intestazione.addEventListener("focusout", () => {
    window.setTimeout(() => aggiornaStatoIntestazione("sfocatura"), 0);
});
aggiornaToggleIngredienti(false);
tabsCategorie.addEventListener("click", evento => {
    const tab = evento.target.closest(".tab[data-tab]");
    if (!tab || !tabsCategorie.contains(tab)) return;
    chiudiPannelloExtra();
    stato.categoria = tab.dataset.tab;
    extraRicerca.value = "";
    tabsCategorie.querySelectorAll(".tab[data-tab]")
        .forEach(elemento => elemento.classList.toggle("active", elemento === tab));
    renderProdotti();
});
abilitaTrascinamentoOrizzontale(prodotti);
abilitaTrascinamentoOrizzontale(ricercaRisultati);
prodotti.addEventListener("scroll", () => {
    aggiornaIndicatoreProdotti(prodotti, prodottiWrapper, prodottiIndicatore);
}, { passive: true });
ricercaRisultati.addEventListener("scroll", () => {
    aggiornaIndicatoreProdotti(ricercaRisultati, ricercaWrapper, ricercaPagine);
}, { passive: true });
window.addEventListener("resize", () => {
    aggiornaRighePaginaProdotti(prodotti);
    aggiornaRighePaginaProdotti(ricercaRisultati);
    aggiornaIndicatoreProdotti(prodotti, prodottiWrapper, prodottiIndicatore);
    aggiornaIndicatoreProdotti(ricercaRisultati, ricercaWrapper, ricercaPagine);
});
if (window.ResizeObserver) {
    const osservatoreRigheProdotti = new window.ResizeObserver(() => {
        aggiornaRighePaginaProdotti(prodotti);
        aggiornaRighePaginaProdotti(ricercaRisultati);
    });
    osservatoreRigheProdotti.observe(prodotti);
    osservatoreRigheProdotti.observe(ricercaRisultati);
}
bottoneIngredienti.addEventListener("click", () => {
    ingredientiVisibili = !ingredientiVisibili;
    aggiornaToggleIngredienti();
});
extraLista.addEventListener("pointerdown", evento => {
    if (evento.pointerType !== "mouse" || evento.button !== 0) return;
    trascinamentoExtra = {
        inizioX: evento.clientX,
        scrollIniziale: extraLista.scrollLeft,
        iniziato: false
    };
});
document.addEventListener("pointermove", evento => {
    if (!trascinamentoExtra) return;
    const spostamento = evento.clientX - trascinamentoExtra.inizioX;
    if (!trascinamentoExtra.iniziato && Math.abs(spostamento) < 5) return;
    trascinamentoExtra.iniziato = true;
    extraLista.classList.add("is-dragging");
    extraLista.scrollLeft = trascinamentoExtra.scrollIniziale - spostamento;
    evento.preventDefault();
});
document.addEventListener("pointerup", terminaTrascinamentoExtra);
document.addEventListener("pointercancel", terminaTrascinamentoExtra);
extraLista.addEventListener(
    "click",
    evento => {
        if (!ignoraClickDopoTrascinamentoExtra) return;
        evento.preventDefault();
        evento.stopImmediatePropagation();
    },
    true
);
senzaIngredientiLista.addEventListener("click", evento => {
    const bottone = evento.target.closest("[data-senza-ingrediente]");
    if (!bottone || !senzaIngredientiLista.contains(bottone)) return;
    stato.righe = toggleSenza(
        stato.righe,
        stato.rigaAttiva,
        bottone.dataset.senzaIngrediente
    );
    renderRiepilogo();
});
noteRigaLista.addEventListener("click", evento => {
    const bottone = evento.target.closest("[data-nota-riga]");
    if (!bottone || !noteRigaLista.contains(bottone)) return;
    stato.righe = toggleNotaRiga(stato.righe, stato.rigaAttiva, bottone.dataset.notaRiga);
    renderRiepilogo();
});
bottoneRicerca.addEventListener("click", apriRicerca);
ricercaInput.addEventListener("input", renderRisultatiRicerca);
ricercaTasti.addEventListener("pointerdown", evento => {
    if (evento.target.closest("[data-moltiplicatore]")) evento.preventDefault();
});
ricercaTasti.addEventListener("click", gestisciTastoMoltiplicatore);
document.getElementById("ricerca-chiudi").addEventListener("click", chiudiRicerca);
// Tocco/click sullo sfondo (fuori dal pannello) chiude la ricerca.
ricercaModale.addEventListener("click", evento => {
    if (evento.target === ricercaModale) chiudiRicerca();
});
tipoOrdine.addEventListener("change", () => {
    if (tipoOrdine.value !== tipoOrdineCorrente) apriIntestazione();
    const pagamentoPrecedente = tipoOrdineCorrente === "ritiro"
        ? pagamentoRitiro.value
        : tipoOrdineCorrente === "consegna" ? pagamentoConsegna.value : "";
    const pagamentoAttuale = tipoOrdine.value === "ritiro"
        ? pagamentoRitiro
        : tipoOrdine.value === "consegna" ? pagamentoConsegna : null;
    if (numeroModifica && pagamentoAttuale) {
        const nuovoPagamento = pagamentoPrecedente || pagamentoModifica || "non_pagato";
        pagamentoAttuale.value = tipoOrdine.value !== "consegna" && nuovoPagamento === "pos"
            ? "non_pagato"
            : nuovoPagamento;
        pagamentoModifica = pagamentoAttuale.value;
    } else if (numeroModifica && pagamentoPrecedente) {
        pagamentoModifica = pagamentoPrecedente;
    }
    tipoOrdineCorrente = tipoOrdine.value;
    // Nuova comanda: l'orario segue il tipo finche' non viene scelto a mano.
    if (!numeroModifica && orario.dataset.sceltoAMano !== "true") {
        orario.value = window.prodottiUI.orarioPredefinito(tipoOrdine.value);
    }
    if (tipoOrdine.value !== "consegna") costoConsegna = 0;
    aggiornaTipoOrdine();
    aggiornaStatoIntestazione();
    aggiornaRicercaClienteAbituale();
    aggiornaRicercaClientiIndirizzo();
    renderRiepilogo();
});
pagamentoRitiro.addEventListener("change", () => {
    if (numeroModifica) pagamentoModifica = pagamentoRitiro.value;
});
pagamentoConsegna.addEventListener("change", () => {
    if (numeroModifica) pagamentoModifica = pagamentoConsegna.value;
});
noteToggle.addEventListener("click", () => {
    noteAperta = !noteAperta;
    aggiornaPulsanteNote();
    if (noteAperta) note.focus();
});
composerMain.addEventListener("input", pianificaSalvataggioBozza);
composerMain.addEventListener("change", pianificaSalvataggioBozza);
noteRapide.addEventListener("click", evento => {
    const bottone = evento.target.closest("[data-note-rapida]");
    if (!bottone || !noteRapide.contains(bottone)) return;
    const testo = bottone.dataset.noteRapida;
    note.value = notaContiene(note.value, testo)
        ? togliNotaRapida(note.value, testo)
        : aggiungiNotaRapida(note.value, testo);
    note.dispatchEvent(new Event("input", { bubbles: true }));
});
note.addEventListener("input", aggiornaPulsanteNote);
intestazioneCompatta.addEventListener("click", apriIntestazione);
tavolo.addEventListener("change", () => {
    sezioneTavoli.classList.remove("errore");
    aggiornaSelettoreTavoli();
    aggiornaStatoIntestazione();
});
numeroTavoloPersonalizzato.addEventListener("input", () => {
    gestioneTavoli.impostaNumeroPersonalizzato(numeroTavoloPersonalizzato.value);
    aggiornaSelettoreTavoli();
});
for (const id of ["telefono-consegna", "telefono-ritiro"]) {
    document.getElementById(id).addEventListener("input", aggiornaRicercaClienteAbituale);
}
inputIndirizzoConsegna.addEventListener("input", aggiornaRicercaClientiIndirizzo);
inputIndirizzoConsegna.addEventListener("blur", evento => {
    if (!clientiIndirizzoRisultati.contains(evento.relatedTarget)) {
        chiudiRisultatiClientiIndirizzo();
    }
});
clientiIndirizzoRisultati.addEventListener("focusout", evento => {
    if (!clientiIndirizzoRisultati.contains(evento.relatedTarget)
            && evento.relatedTarget !== inputIndirizzoConsegna) {
        chiudiRisultatiClientiIndirizzo();
    }
});
document.addEventListener("pointerdown", evento => {
    if (!clientiIndirizzoRisultati.hidden
            && !clientiIndirizzoRisultati.contains(evento.target)
            && evento.target !== inputIndirizzoConsegna) {
        chiudiRisultatiClientiIndirizzo();
    }
});
numeroPersone.addEventListener("input", () => {
    sezionePersone.classList.remove("errore");
    aggiornaSelettorePersone();
    aggiornaStatoIntestazione();
    renderRiepilogo();
});
bottoneCostoConsegna.addEventListener("click", () => {
    costoConsegna = costoConsegna === 2 ? 0 : 2;
    aggiornaBottoneCostoConsegna();
    renderRiepilogo();
});
orario.value = oraLocale();
orario.addEventListener("change", evento => {
    if (evento.isTrusted) orario.dataset.sceltoAMano = "true";
    aggiornaForno();
    notificaCaricoForno();
});
document.getElementById("orario-rapido").addEventListener("click", evento => {
    const bottone = evento.target.closest("[data-orario-tra]");
    if (!bottone) return;
    orario.value = window.prodottiUI.orarioTraMinuti(Number(bottone.dataset.orarioTra));
    orario.dataset.sceltoAMano = "true";
    orario.dispatchEvent(new Event("input", { bubbles: true }));
    orario.dispatchEvent(new Event("change", { bubbles: true }));
});
fornoApri.addEventListener("click", apriForno);
fornoChiudi.addEventListener("click", () => fornoDialog.close());
fornoDialog.addEventListener("click", evento => {
    if (evento.target === fornoDialog) fornoDialog.close();
});
fornoDialog.addEventListener("cancel", evento => {
    evento.preventDefault();
    fornoDialog.close();
});
creaSelettoriOrdine();
numeroPersone.min = "1";
numeroPersone.max = "30";
aggiornaPulsanteNote();
aggiornaTipoOrdine();
aggiornaPosizionePannelloExtra();
window.addEventListener("resize", aggiornaPosizionePannelloExtra);
window.addEventListener("resize", renderGrigliaExtra);
mediaPannelloExtra.addEventListener("change", renderGrigliaExtra);
extraPaginaPrecedente.addEventListener("click", () => spostaPaginaExtra(-1));
extraPaginaSuccessiva.addEventListener("click", () => spostaPaginaExtra(1));
extraLista.addEventListener("scroll", aggiornaPaginazioneExtra, { passive: true });
extraFatto.addEventListener("click", () => {
    chiudiPannelloExtra();
    extraIntestazione.focus({ preventScroll: true });
});
extraIntestazione.addEventListener("click", () => {
    extraAperto = !extraAperto;
    if (!extraAperto) extraRicerca.value = "";
    renderRiepilogo();
    portaPannelloExtraInVista();
});
extraRicerca.addEventListener("input", () => {
    if (mediaPannelloExtra.matches) {
        extraLista.classList.add("is-dragging");
        extraLista.scrollLeft = 0;
        extraLista.classList.remove("is-dragging");
    }
    renderGrigliaExtra();
});
riprovaModifica.addEventListener("click", inizializzaModifica);
invia.addEventListener("click", apriConferma);
document.getElementById("conferma-invio").addEventListener("click", inviaOrdine);
document.getElementById("annulla-invio").addEventListener("click", chiudiConferma);
riepilogo.addEventListener("click", rimuoviRigaRiepilogo);
riepilogoSheetLista.addEventListener("click", rimuoviRigaRiepilogo);
menuConvenzioneIndietro.addEventListener("click", () => {
    if (menuConvenzionePasso === 3) {
        menuConvenzionePasso = 2;
        aggiornaMenuConvenzioneGuidato();
        const bibitaSelezionata = [...menuConvenzioneBibite.querySelectorAll("button")]
            .find(button => button.dataset.prodottoMenu === menuConvenzioneBibitaSelezionata?.nome);
        (bibitaSelezionata || menuConvenzioneBibite.querySelector("button"))?.focus();
        return;
    }
    menuConvenzionePasso = 1;
    menuConvenzioneBibitaSelezionata = null;
    aggiornaMenuConvenzioneGuidato();
    menuConvenzionePizze.querySelector("button")?.focus();
});
menuConvenzioneAnnulla.addEventListener("click", () => chiudiMenuConvenzione());
menuConvenzioneAggiungi.addEventListener("click", aggiungiMenuConvenzioneSelezionato);
menuConvenzioneModale.addEventListener("click", evento => {
    if (evento.target === menuConvenzioneModale) chiudiMenuConvenzione();
});
barraConto.addEventListener("pointerdown", avviaTrascinamentoRiepilogo);
barraConto.addEventListener("pointermove", aggiornaTrascinamentoRiepilogo);
barraConto.addEventListener("pointerup", terminaTrascinamentoRiepilogo);
barraConto.addEventListener("pointercancel", terminaTrascinamentoRiepilogo);
barraConto.addEventListener("lostpointercapture", annullaTrascinamentoRiepilogo);
riepilogoSheetApri.addEventListener("keydown", attivaRiepilogoSheetDaTastiera);
riepilogoSheetHeader.addEventListener("pointerdown", avviaTrascinamentoChiusuraSheet);
riepilogoSheetHeader.addEventListener("pointermove", aggiornaTrascinamentoChiusuraSheet);
riepilogoSheetHeader.addEventListener("pointerup", terminaTrascinamentoChiusuraSheet);
riepilogoSheetHeader.addEventListener("pointercancel", terminaTrascinamentoChiusuraSheet);
riepilogoSheetHeader.addEventListener("lostpointercapture", annullaTrascinamentoChiusuraSheet);
riepilogoSheetChiudi.addEventListener("click", () => chiudiRiepilogoSheet());
document.getElementById("riepilogo-sheet-invia").addEventListener("click", () => {
    chiudiRiepilogoSheet();
    apriConferma();
});
riepilogoSheetBackdrop.addEventListener("click", evento => {
    if (evento.target === riepilogoSheetBackdrop) chiudiRiepilogoSheet();
});
window.addEventListener("resize", aggiornaSheetAlCambioViewport);
window.addEventListener("orientationchange", aggiornaSheetAlCambioViewport);
mediaRiepilogoSheet.addEventListener("change", aggiornaSheetAlCambioViewport);
mediaGrigliaExtra.addEventListener("change", renderGrigliaExtra);
aggiornaAccessibilitaBarraSheet();
document.getElementById("bozza-ripristinata-scarta").addEventListener("click", () => {
    rimuoviBozzaCorrente();
    nascondiFascettaBozza();
    if (numeroModifica) {
        bozzaPronta = false;
        window.location.replace(paginaRitornoModifica);
        return;
    }
    stato.righe = [];
    stato.rigaAttiva = null;
    convenzioneOrdine = null;
    stato.chiaveInvio = nuovaChiaveInvio();
    chiudiRisultatiClientiIndirizzo();
    clientiAbituali.reset();
    costoConsegna = 0;
    aggiornaBottoneCostoConsegna();
    ripristinaIntestazioneComanda();
    firmaBozzaRipristinata = null;
    firmaComandaVuota = firmaComandaCorrente();
    renderRiepilogo();
    mostraMessaggio("Bozza scartata.", "");
});
document.getElementById("btn-annulla").addEventListener("click", () => {
    if (numeroModifica) {
        if (payloadOriginaleModifica !== null
                && JSON.stringify(creaPayloadCorrente()) !== payloadOriginaleModifica) {
            annullaModificaModale.hidden = false;
            document.body.classList.add("modale-aperta");
            document.getElementById("annulla-modifica-esci").focus({ preventScroll: true });
        } else {
            rimuoviBozzaCorrente();
            bozzaPronta = false;
            window.location.replace(paginaRitornoModifica);
        }
        return;
    }
    rimuoviBozzaCorrente();
    stato.righe = [];
    stato.rigaAttiva = null;
    convenzioneOrdine = null;
    stato.chiaveInvio = nuovaChiaveInvio();
    chiudiRisultatiClientiIndirizzo();
    clientiAbituali.reset();
    costoConsegna = 0;
    aggiornaBottoneCostoConsegna();
    ripristinaIntestazioneComanda();
    firmaBozzaRipristinata = null;
    firmaComandaVuota = firmaComandaCorrente();
    renderRiepilogo();
    mostraMessaggio("Ordine annullato.", "");
});
document.getElementById("annulla-modifica-continua").addEventListener("click", () => {
    annullaModificaModale.hidden = true;
    document.body.classList.remove("modale-aperta");
});
document.getElementById("annulla-modifica-esci").addEventListener("click", () => {
    rimuoviBozzaCorrente();
    bozzaPronta = false;
    window.location.replace(paginaRitornoModifica);
});
annullaModificaModale.addEventListener("click", evento => {
    if (evento.target === annullaModificaModale) {
        annullaModificaModale.hidden = true;
        document.body.classList.remove("modale-aperta");
    }
});
document.addEventListener("keydown", evento => {
    intrappolaFocusNelRiepilogoSheet(evento);
    if (!menuConvenzioneModale.hidden) {
        if (evento.key === "Escape") {
            chiudiMenuConvenzione();
            evento.preventDefault();
            return;
        }
        if (evento.key === "Tab") {
            const focusable = [...menuConvenzioneModale.querySelectorAll("button:not(:disabled)")]
                .filter(button => !button.closest("[hidden]"));
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (!first) {
                evento.preventDefault();
            } else if (evento.shiftKey && document.activeElement === first) {
                evento.preventDefault();
                last.focus();
            } else if (!evento.shiftKey && document.activeElement === last) {
                evento.preventDefault();
                first.focus();
            }
            return;
        }
    }
    if (evento.key !== "Escape") return;
    if (!clientiIndirizzoRisultati.hidden) {
        chiudiRisultatiClientiIndirizzo();
        evento.preventDefault();
        return;
    }
    if (!annullaModificaModale.hidden) {
        annullaModificaModale.hidden = true;
        document.body.classList.remove("modale-aperta");
        evento.preventDefault();
        return;
    }
    if (riepilogoSheetAperto) chiudiRiepilogoSheet();
    else if (!ricercaModale.hidden) chiudiRicerca();
    else if (!confermaModale.hidden) chiudiConferma();
});

async function scaricaMenu() {
    const risposte = await Promise.all([fetch("/api/menu"), fetch("/api/extra")]);
    if (risposte.some(risposta => !risposta.ok)) throw new Error("Menu non disponibile.");
    const [menu, extra] = await Promise.all(risposte.map(risposta => risposta.json()));
    const versioneMenu = risposte[0].headers.get("X-Menu-Version");
    const versioneExtra = risposte[1].headers.get("X-Menu-Version");
    return {
        menu,
        extra,
        versione: versioneMenu !== null && versioneMenu === versioneExtra ? Number(versioneMenu) : null
    };
}
const caricamentoMenu = window.prodottiUI.caricaMenuConCache(scaricaMenu, applicaMenu);
// Versione del menu mostrata ora: se nel Menu cambia (esaurito, prezzo...) la pagina si aggiorna da sola.
let versioneMenuApplicata = null;
let ricaricaMenuInCorso = false;

// forza: ricarica anche a versione invariata (per esempio per aggiornare le scorte delle bibite).
async function aggiornaMenuSeCambiato(versione, forza = false) {
    if (versioneMenuApplicata === null || (!forza && versione === versioneMenuApplicata) || ricaricaMenuInCorso) return;
    ricaricaMenuInCorso = true;
    try {
        const dati = await scaricaMenu();
        applicaMenu(dati.menu, dati.extra);
        if (Number.isSafeInteger(dati.versione)) {
            versioneMenuApplicata = dati.versione;
            window.prodottiUI.salvaCacheMenu({ versione: dati.versione, menu: dati.menu, extra: dati.extra });
        }
        if (numeroModifica) return;
        const esauriti = [...new Set(stato.righe.map(riga => riga.prodotto))]
            .filter(nome => stato.menu.find(prodotto => prodotto.nome === nome)?.disponibile === false);
        if (esauriti.length) {
            mostraMessaggio(`Appena esaurito: ${esauriti.join(", ")}. Toglilo dalla comanda prima di inviarla.`, "errore");
        }
    } catch {
        // Nessun problema: si riprova al prossimo controllo (ogni 15 secondi).
    } finally {
        ricaricaMenuInCorso = false;
    }
}

caricamentoMenu.aggiornamento.then(dati => {
    versioneMenuApplicata = Number.isSafeInteger(dati.versione) ? dati.versione : null;
}, errore => {
    versioneMenuApplicata = caricamentoMenu.cache?.versione ?? null;
    if (!caricamentoMenu.cache) mostraMessaggio(errore.message, "errore");
});
document.addEventListener("civico7:versione-menu", evento => void aggiornaMenuSeCambiato(evento.detail));
if (!numeroModifica) {
    caricamentoMenu.aggiornamento.then(inizializzaBozzaNuova, () => {
        if (caricamentoMenu.cache) inizializzaBozzaNuova();
        else bozzaPronta = true;
    });
}

inizializzaModifica();
void aggiornaTavoliOccupati();
configuraAggiornamentoTavoliOccupati();
document.addEventListener("civico7:online", () => void aggiornaTavoliOccupati());
document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void aggiornaTavoliOccupati();
    else salvaBozzaOra();
    configuraAggiornamentoTavoliOccupati();
});
window.addEventListener("pagehide", salvaBozzaOra);
