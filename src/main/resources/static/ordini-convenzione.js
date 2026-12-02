// Ordini: menu convenzione, totali e coperto.
/* global aggiungiMenuConvenzione:readonly, calcolaCoperto:readonly, chiudiRiepilogoSheet:readonly, confermaModale:readonly, controllaLimiteRighe:readonly, convenzioneOrdine:writable, copertoOrdine:writable, costoConsegna:writable, escapeHtml:readonly, euro:readonly, menuConvenzioneAggiungi:readonly, menuConvenzioneAnnulla:readonly, menuConvenzioneBibitaSelezionata:writable, menuConvenzioneBibitaStep:readonly, menuConvenzioneBibite:readonly, menuConvenzioneDisponibilita:readonly, menuConvenzioneIndietro:readonly, menuConvenzioneModale:readonly, menuConvenzionePasso:writable, menuConvenzionePassoLabel:readonly, menuConvenzionePizzaSelezionata:writable, menuConvenzionePizzaStep:readonly, menuConvenzionePizze:readonly, menuConvenzioneRiepilogo:readonly, menuConvenzioneRiepilogoPrezzoPieno:readonly, menuConvenzioneRiepilogoTesto:readonly */
/* global menuConvenzioneTrigger:writable, mostraMessaggio:readonly, notificaPizzaAggiunta:readonly, numeroModifica:readonly, numeroPersone:readonly, numeroPersoneOriginale:writable, orderDiscountRules:readonly, paginaPrincipale:readonly, prodottoCoperto:writable, renderRiepilogo:readonly, ricercaModale:readonly, riepilogo:readonly, riepilogoSheetAperto:writable, riepilogoSheetApri:readonly, riepilogoSheetDisponibile:readonly, stato:readonly, statoRigheMenuConvenzione:readonly, tipoOrdine:readonly, tipoOrdineOriginale:writable */
/* exported aggiornaMenuConvenzioneGuidato, aggiungiMenuConvenzione, aggiungiMenuConvenzioneSelezionato, anteprimaTotaliOrdine, apriMenuConvenzione, calcolaCoperto, chiudiMenuConvenzione, chiudiRiepilogoSheet, confermaModale, controllaLimiteRighe, convenzioneOrdine, copertoCorrente, copertoOrdine, costoConsegna, creaIdMenuConvenzione, creaPulsanteSceltaMenu, datiRigaMenuConvenzione, escapeHtml, euro, markupRiepilogoFinanziario, menuConvenzioneAggiungi, menuConvenzioneAnnulla, menuConvenzioneBibitaSelezionata, menuConvenzioneBibitaStep, menuConvenzioneBibite, menuConvenzioneDisponibilita, menuConvenzioneIndietro, menuConvenzioneModale, menuConvenzionePasso, menuConvenzionePassoLabel, menuConvenzionePizzaSelezionata, menuConvenzionePizzaStep, menuConvenzionePizze, menuConvenzioneRiepilogo, menuConvenzioneRiepilogoPrezzoPieno */
/* exported menuConvenzioneRiepilogoTesto, menuConvenzioneTrigger, mostraMessaggio, nomiExtra, notificaPizzaAggiunta, numeroModifica, numeroPersone, numeroPersoneOriginale, orderDiscountRules, paginaPrincipale, prezzoRiga, prodottiConvenzioneDisponibili, prodottoCoperto, renderRiepilogo, ricercaModale, riepilogo, riepilogoSheetAperto, riepilogoSheetApri, riepilogoSheetDisponibile, rigaRiepilogoFinanziario, stato, statoRigheMenuConvenzione, testoCoperto, tipoOrdine, tipoOrdineOriginale, totaleOrdine */

function nomiExtra(extra) {
    return (extra || []).map(elemento => (typeof elemento === "string" ? elemento : elemento.nome));
}
function prezzoRiga(riga) {
    return (
        Number(riga.prezzo || 0) +
        nomiExtra(riga.extra).reduce(
            (somma, nome) => somma + Number(stato.extra.find(extra => extra.nome === nome)?.prezzo || 0),
            0
        )
    );
}
function prodottiConvenzioneDisponibili(tipo) {
    return stato.menu
        .filter(prodotto => prodotto.convenzione === tipo
            && prodotto.disponibile !== false
            && prodotto.archiviato !== true)
        .sort(window.htmlUtils.compareMenuItemsByName);
}
function creaIdMenuConvenzione() {
    const cryptoApi = globalThis.crypto;
    if (cryptoApi && typeof cryptoApi.randomUUID === "function") {
        return cryptoApi.randomUUID().replace(/-/g, "").slice(0, 12);
    }
    const alfabeto = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-";
    return Array.from({ length: 12 }, () => alfabeto[Math.floor(Math.random() * alfabeto.length)]).join("");
}
function creaPulsanteSceltaMenu(prodotto, tipo, seleziona) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "menu-convenzione-prodotto";
    const name = document.createElement("span");
    name.textContent = prodotto.nome;
    const price = document.createElement("strong");
    price.textContent = euro.format(Number(prodotto.prezzo) || 0);
    button.append(name, price);
    button.addEventListener("click", () => seleziona(prodotto));
    button.setAttribute("aria-label", `${tipo}: ${prodotto.nome}, ${price.textContent}`);
    button.dataset.prodottoMenu = prodotto.nome;
    return button;
}
function aggiornaMenuConvenzioneGuidato() {
    const pizze = prodottiConvenzioneDisponibili("pizza");
    const bibite = prodottiConvenzioneDisponibili("bibita");
    const disponibilita = [];
    if (!pizze.length) disponibilita.push("Non ci sono pizze idonee disponibili.");
    if (!bibite.length) disponibilita.push("Non ci sono bibite idonee disponibili.");
    const disponibile = pizze.length > 0 && bibite.length > 0;
    menuConvenzioneDisponibilita.hidden = disponibile;
    menuConvenzioneDisponibilita.textContent = disponibilita.join(" ");
    menuConvenzionePizzaStep.hidden = !disponibile || menuConvenzionePasso !== 1;
    menuConvenzioneBibitaStep.hidden = !disponibile || menuConvenzionePasso !== 2;
    menuConvenzioneIndietro.hidden = !disponibile || menuConvenzionePasso === 1;
    menuConvenzioneRiepilogo.hidden = !disponibile || menuConvenzionePasso !== 3;
    menuConvenzioneAggiungi.disabled = !disponibile
        || !menuConvenzionePizzaSelezionata
        || !menuConvenzioneBibitaSelezionata
        || menuConvenzionePasso !== 3;
    menuConvenzionePassoLabel.textContent = !disponibile
        ? "Menu convenzione non disponibile"
        : menuConvenzionePasso === 1
            ? "Passaggio 1 di 2 · Scegli la pizza"
            : menuConvenzionePasso === 2
                ? "Passaggio 2 di 2 · Scegli la bibita"
                : "Controlla il menu";

    menuConvenzionePizze.replaceChildren(...pizze.map(prodotto => (
        creaPulsanteSceltaMenu(prodotto, "Pizza", pizza => {
            menuConvenzionePizzaSelezionata = pizza;
            menuConvenzioneBibitaSelezionata = null;
            menuConvenzionePasso = 2;
            aggiornaMenuConvenzioneGuidato();
            menuConvenzioneBibite.querySelector("button")?.focus();
        })
    )));
    menuConvenzioneBibite.replaceChildren(...bibite.map(prodotto => (
        creaPulsanteSceltaMenu(prodotto, "Bibita", bibita => {
            menuConvenzioneBibitaSelezionata = bibita;
            menuConvenzionePasso = 3;
            aggiornaMenuConvenzioneGuidato();
            menuConvenzioneIndietro.focus();
        })
    )));

    if (menuConvenzionePizzaSelezionata && menuConvenzioneBibitaSelezionata) {
        const fullPriceCents = orderDiscountRules.toCents(menuConvenzionePizzaSelezionata.prezzo)
            + orderDiscountRules.toCents(menuConvenzioneBibitaSelezionata.prezzo);
        const names = `${menuConvenzionePizzaSelezionata.nome} + ${menuConvenzioneBibitaSelezionata.nome}`;
        menuConvenzioneRiepilogoTesto.textContent = `${names} · ${euro.format(orderDiscountRules.CONVENZIONE_PREZZO_MENU)}`;
        menuConvenzioneRiepilogoPrezzoPieno.replaceChildren(document.createTextNode("prezzo pieno "));
        const prezzoPieno = document.createElement(
            fullPriceCents > orderDiscountRules.CONVENZIONE_PREZZO_MENU_CENTESIMI ? "del" : "span"
        );
        prezzoPieno.textContent = euro.format(fullPriceCents / 100);
        menuConvenzioneRiepilogoPrezzoPieno.appendChild(prezzoPieno);
    } else {
        menuConvenzioneRiepilogoTesto.textContent = "";
        menuConvenzioneRiepilogoPrezzoPieno.replaceChildren();
    }
}
function apriMenuConvenzione(trigger) {
    if (convenzioneOrdine?.tipo === "percentuale"
            || statoRigheMenuConvenzione(stato.righe).haProdottiNormali) return;
    if (riepilogoSheetAperto) chiudiRiepilogoSheet(false);
    menuConvenzioneTrigger = trigger;
    menuConvenzionePasso = 1;
    menuConvenzionePizzaSelezionata = null;
    menuConvenzioneBibitaSelezionata = null;
    aggiornaMenuConvenzioneGuidato();
    menuConvenzioneModale.hidden = false;
    paginaPrincipale.inert = true;
    document.body.classList.add("modale-aperta");
    const primoPulsante = menuConvenzioneDisponibilita.hidden
        ? menuConvenzionePizze.querySelector("button")
        : null;
    (primoPulsante || menuConvenzioneAnnulla).focus();
}
function chiudiMenuConvenzione(ripristinaFocus = true) {
    menuConvenzioneModale.hidden = true;
    paginaPrincipale.inert = false;
    if (confermaModale.hidden && ricercaModale.hidden && !riepilogoSheetAperto) {
        document.body.classList.remove("modale-aperta");
    }
    menuConvenzionePizzaSelezionata = null;
    menuConvenzioneBibitaSelezionata = null;
    const focusTarget = menuConvenzioneTrigger?.closest("#riepilogo-sheet")
        ? riepilogoSheetApri
        : menuConvenzioneTrigger;
    if (ripristinaFocus && focusTarget?.isConnected) focusTarget.focus();
    menuConvenzioneTrigger = null;
}
function aggiungiMenuConvenzioneSelezionato() {
    if (!menuConvenzionePizzaSelezionata || !menuConvenzioneBibitaSelezionata) return;
    if (statoRigheMenuConvenzione(stato.righe).haProdottiNormali) {
        chiudiMenuConvenzione();
        return;
    }
    const limite = controllaLimiteRighe(stato.righe.length, 2);
    if (!limite.consentito) {
        mostraMessaggio("Non puoi aggiungere altre righe a questa comanda.", "errore");
        return;
    }
    const pizzaAggiunta = menuConvenzionePizzaSelezionata;
    const aggiunta = aggiungiMenuConvenzione(
        stato.righe,
        menuConvenzionePizzaSelezionata,
        menuConvenzioneBibitaSelezionata,
        creaIdMenuConvenzione()
    );
    stato.righe = aggiunta.righe;
    stato.rigaAttiva = aggiunta.rigaAttiva;
    convenzioneOrdine = { tipo: "menu" };
    chiudiMenuConvenzione(false);
    renderRiepilogo();
    notificaPizzaAggiunta(pizzaAggiunta);
    mostraMessaggio("Menu convenzione aggiunto.", "");
    const focusTarget = riepilogoSheetDisponibile()
        ? riepilogoSheetApri
        : riepilogo.querySelector('[data-convenzione="menu"]:not(:disabled)');
    focusTarget?.focus();
}

function datiRigaMenuConvenzione(menuGroup) {
    const isPizza = group => stato.menu.find(prodotto => prodotto.nome === group.riga.prodotto)?.convenzione === "pizza";
    const pizzaGroup = menuGroup.righe.find(isPizza) || menuGroup.righe[0];
    const bibitaGroup = menuGroup.righe.find(group => group !== pizzaGroup) || menuGroup.righe[1];
    const pizzaRow = pizzaGroup?.riga;
    const bibitaRow = bibitaGroup?.riga;
    const fullPriceCents = orderDiscountRules.toCents(pizzaRow?.prezzo)
        + orderDiscountRules.toCents(bibitaRow?.prezzo);
    const extrasCents = [pizzaGroup, bibitaGroup].reduce((sum, group) => (
        sum + Math.max(
            0,
            orderDiscountRules.toCents(prezzoRiga(group.riga))
                - orderDiscountRules.toCents(group.riga.prezzo)
        ) * group.quantita
    ), 0);
    const menuPriceCents = orderDiscountRules.CONVENZIONE_PREZZO_MENU_CENTESIMI;
    return {
        pizzaGroup,
        bibitaGroup,
        fullPriceCents,
        extrasCents,
        menuPriceCents,
        totalFullCents: fullPriceCents + extrasCents,
        totalMenuCents: menuPriceCents + extrasCents
    };
}

function anteprimaTotaliOrdine() {
    let righeLordoCentesimi = 0;
    const menuItems = stato.righe.map(riga => {
        const lordoCentesimi = orderDiscountRules.toCents(prezzoRiga(riga));
        righeLordoCentesimi += lordoCentesimi;
        const prodotto = stato.menu.find(item => item.nome === riga.prodotto);
        return {
            tipo: prodotto?.convenzione || "",
            prezzoCentesimi: lordoCentesimi,
            prezzoBaseCentesimi: orderDiscountRules.toCents(riga.prezzo),
            ...(typeof riga.menuConvenzione === "string"
                ? { menuConvenzione: riga.menuConvenzione }
                : {})
        };
    });
    const copertoCentesimi = orderDiscountRules.toCents(copertoCorrente()?.totale || 0);
    const consegnaCentesimi = orderDiscountRules.toCents(costoConsegna);
    const imponibileCentesimi = righeLordoCentesimi + copertoCentesimi;
    let convenzioneCentesimi = 0;
    const hasExplicitMenus = menuItems.some(item => item.menuConvenzione);
    const menuConvenzione = hasExplicitMenus
        ? orderDiscountRules.calculateExplicitMenuConvention(menuItems)
        : convenzioneOrdine?.tipo === "menu"
            ? orderDiscountRules.calculateMenuConvention(menuItems)
            : { menu: 0, importo: 0 };
    if (convenzioneOrdine?.tipo === "percentuale") {
        convenzioneCentesimi = orderDiscountRules.percentageDiscountCents(
            imponibileCentesimi,
            orderDiscountRules.CONVENZIONE_PERCENTUALE
        );
    } else if (convenzioneOrdine?.tipo === "menu") {
        convenzioneCentesimi = menuConvenzione.importo;
    }
    return {
        righeLordoCentesimi,
        copertoCentesimi,
        consegnaCentesimi,
        imponibileCentesimi,
        convenzioneCentesimi,
        menuConvenzione,
        totaleLordoCentesimi: righeLordoCentesimi + copertoCentesimi + consegnaCentesimi,
        totaleCentesimi: Math.max(
            0,
            imponibileCentesimi - convenzioneCentesimi + consegnaCentesimi
        )
    };
}
function totaleOrdine() {
    return anteprimaTotaliOrdine().totaleCentesimi / 100;
}
function rigaRiepilogoFinanziario(label, cents, negativa = false) {
    const sign = negativa ? (cents < 0 ? "+" : "−") : "";
    return `<div class="riepilogo-finanziario__riga"><span>${label}</span><strong>${sign}${euro.format(Math.abs(cents) / 100)}</strong></div>`;
}
function markupRiepilogoFinanziario(preview, controlli = false) {
    const conventionType = convenzioneOrdine?.tipo || "";
    const availableMenus = preview.menuConvenzione.menu;
    const righeMenu = statoRigheMenuConvenzione(stato.righe);
    const menuDescription = availableMenus
        ? `${availableMenus} menu · ${euro.format(orderDiscountRules.CONVENZIONE_PREZZO_MENU * availableMenus)}`
        : "Scegli una pizza e una bibita per aggiungere un menu.";
    const menuAttivo = righeMenu.haMenu || availableMenus > 0;
    const percentLabel = menuAttivo ? "Togli i menu per usare il 10%" : "10% sul totale";
    const menuLabel = conventionType === "percentuale"
        ? "Togli il 10% per usare i menu"
        : righeMenu.haProdottiNormali
            ? "Il menu convenzione va in un ordine separato"
            : "Menu 6 €";
    const controls = controlli
        ? `<div class="riepilogo-sconti-controlli">
                <p class="convenzione-titolo" id="convenzione-titolo">Convenzione universitaria</p>
                <div class="convenzione-scelte" role="group" aria-labelledby="convenzione-titolo">
                    <button class="convenzione-scelta${conventionType === "percentuale" ? " is-active" : ""}" type="button" data-convenzione="percentuale" aria-pressed="${conventionType === "percentuale"}"${menuAttivo ? " disabled" : ""}>${percentLabel}</button>
                    <button class="convenzione-scelta${righeMenu.haMenu || availableMenus > 0 ? " is-active" : ""}" type="button" data-convenzione="menu" aria-haspopup="dialog"${conventionType === "percentuale" || righeMenu.haProdottiNormali ? " disabled" : ""}>${menuLabel}</button>
                </div>
                <p class="convenzione-anteprima">${escapeHtml(menuDescription)}</p>
            </div>`
        : "";
    const rows = [
        rigaRiepilogoFinanziario("Subtotale prodotti", preview.righeLordoCentesimi),
        ...(preview.copertoCentesimi ? [
            rigaRiepilogoFinanziario("Coperto", preview.copertoCentesimi)
        ] : []),
        ...(convenzioneOrdine ? [
            rigaRiepilogoFinanziario(
                convenzioneOrdine.tipo === "menu"
                    ? `Menu convenzione ${preview.menuConvenzione.menu} x ${orderDiscountRules.CONVENZIONE_PREZZO_MENU.toLocaleString("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                    : "Convenzione universitaria · 10%",
                preview.convenzioneCentesimi,
                true
            )
        ] : []),
        ...(preview.consegnaCentesimi ? [
            rigaRiepilogoFinanziario("Costo consegna", preview.consegnaCentesimi)
        ] : []),
        rigaRiepilogoFinanziario("Totale netto", preview.totaleCentesimi)
    ].join("");
    return `${controls}<div class="riepilogo-finanziario">${rows}</div>`;
}
function copertoCorrente() {
    const persone = Number(numeroPersone.value);
    if (numeroModifica
            && tipoOrdine.value === tipoOrdineOriginale
            && persone === numeroPersoneOriginale
            && Number(copertoOrdine?.prezzoUnitario) > 0) {
        return calcolaCoperto(tipoOrdine.value, persone, copertoOrdine.prezzoUnitario);
    }
    return calcolaCoperto(
        tipoOrdine.value,
        persone,
        prodottoCoperto?.disponibile === false || prodottoCoperto?.archiviato === true
            ? 0
            : prodottoCoperto?.prezzo
    );
}
function testoCoperto(coperto) {
    return `Coperto ${coperto.persone} × ${euro.format(coperto.prezzoUnitario)} = ${euro.format(coperto.totale)}`;
}