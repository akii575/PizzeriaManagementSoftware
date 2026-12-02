// Ordini: riepilogo, bottom sheet, validazione e payload.
/* global aggiornaBadgeQuantitaProdotti:readonly, aggiornaConteggioProdotti:readonly, aggiornaForno:readonly, aggiornaRestrizioniProdottiMenu:readonly, aggiornaSelettoreTavoli:readonly, anteprimaTotaliOrdine:readonly, apriIntestazione:readonly, apriMenuConvenzione:readonly, barraConteggio:readonly, barraConto:readonly, barraTotale:readonly, caricamentoModificaInCorso:writable, composerMain:readonly, confermaIntestazione:readonly, confermaModale:readonly, confermaRighe:readonly, confermaSconti:readonly, confermaTotale:readonly, convenzioneOrdine:writable, copertoCorrente:readonly, costoConsegna:writable, creaPayloadComanda:readonly, datiIntestazioneCorrenti:readonly, datiObbligatoriMancanti:readonly, datiRigaMenuConvenzione:readonly, erroreCaricamentoModifica:writable, escapeHtml:readonly, euro:readonly, extraAperto:writable, extraRicerca:readonly */
/* global gestioneTavoli:readonly, impostaRigaAttiva:readonly, inputIndirizzoConsegna:readonly, inputTelefonoConsegna:readonly, invia:readonly, markupRiepilogoFinanziario:readonly, mediaRiepilogoSheet:readonly, mostraMessaggio:readonly, nomeTavoloDaNumero:readonly, nomiExtra:readonly, normalizzaNoteRiga:readonly, note:readonly, numeroModifica:readonly, numeroPersone:readonly, numeroTavoloDaNome:readonly, numeroTavoloPersonalizzato:readonly, orario:readonly, orderDiscountRules:readonly, overflowRadicePrecedente:writable, pagamentoConsegna:readonly, pagamentoRitiro:readonly, payloadOriginaleModifica:writable, personePersonalizzateAperte:readonly, personeSelettore:readonly, pianificaSalvataggioBozza:readonly, prezzoRiga:readonly, puoSalvareModifica:readonly, raggruppaRigheConMenu:readonly, renderGrigliaExtra:readonly, renderRisultatiRicerca:readonly */
/* global ricercaModale:readonly, riepilogo:readonly, riepilogoConteggio:readonly, riepilogoSheet:readonly, riepilogoSheetAperto:writable, riepilogoSheetApri:readonly, riepilogoSheetBackdrop:readonly, riepilogoSheetChiudi:readonly, riepilogoSheetHeader:readonly, riepilogoSheetLista:readonly, rimuoviProdotto:readonly, riprovaModifica:readonly, sezioneExtra:readonly, sezionePersone:readonly, sezioneTavoli:readonly, stato:readonly, tavoliGriglia:readonly, tavolo:readonly, testoCoperto:readonly, timerNascondiRiepilogoSheet:writable, tipoOrdine:readonly, totaleOrdine:readonly, trascinamentoChiusuraSheet:writable, trascinamentoRiepilogo:writable, trovaComponibileSenzaIngredienti:readonly */
/* exported aggiornaAccessibilitaBarraSheet, aggiornaBadgeQuantitaProdotti, aggiornaConteggioProdotti, aggiornaForno, aggiornaRestrizioniProdottiMenu, aggiornaSelettoreTavoli, aggiornaSheetAlCambioViewport, aggiornaStatoCaricamentoModifica, aggiornaTrascinamentoChiusuraSheet, aggiornaTrascinamentoRiepilogo, annullaTrascinamentoChiusuraSheet, annullaTrascinamentoRiepilogo, anteprimaTotaliOrdine, apriConferma, apriIntestazione, apriMenuConvenzione, apriRiepilogoSheet, attivaRiepilogoSheetDaTastiera, avviaTrascinamentoChiusuraSheet, avviaTrascinamentoRiepilogo, barraConteggio, barraConto, barraTotale, caricamentoModificaInCorso, chiudiConferma, chiudiRiepilogoSheet, composerMain, confermaIntestazione, confermaModale, confermaRighe, confermaSconti, confermaTotale, convenzioneOrdine, copertoCorrente, costoConsegna, creaPayloadComanda, creaPayloadCorrente */
/* exported datiIntestazioneCorrenti, datiObbligatoriMancanti, datiRigaMenuConvenzione, erroreCaricamentoModifica, escapeHtml, euro, extraAperto, extraRicerca, gestioneTavoli, impostaRigaAttiva, impostaStatoSheet, inputIndirizzoConsegna, inputTelefonoConsegna, intrappolaFocusNelRiepilogoSheet, invia, markupRiepilogoFinanziario, mediaRiepilogoSheet, mostraMessaggio, nomeTavoloDaNumero, nomiExtra, normalizzaNoteRiga, note, numeroModifica, numeroPersone, numeroTavoloDaNome, numeroTavoloPersonalizzato, orario, orderDiscountRules, overflowRadicePrecedente, pagamentoConsegna, pagamentoRitiro, payloadOriginaleModifica, personePersonalizzateAperte, personeSelettore, pianificaSalvataggioBozza, prezzoRiga, puoSalvareModifica, raggruppaRigheConMenu, renderGrigliaExtra, renderRiepilogo, renderRigheRiepilogo, renderRisultatiRicerca, ricercaModale, riepilogo */
/* exported riepilogoConteggio, riepilogoSheet, riepilogoSheetAperto, riepilogoSheetApri, riepilogoSheetBackdrop, riepilogoSheetChiudi, riepilogoSheetDisponibile, riepilogoSheetHeader, riepilogoSheetLista, rimuoviProdotto, rimuoviRigaRiepilogo, riprovaModifica, segnalaCampoObbligatorio, sezioneExtra, sezionePersone, sezioneTavoli, stato, tavoliGriglia, tavolo, terminaTrascinamentoChiusuraSheet, terminaTrascinamentoRiepilogo, testoCoperto, timerNascondiRiepilogoSheet, tipoOrdine, totaleOrdine, trascinamentoChiusuraSheet, trascinamentoRiepilogo, trovaComponibileSenzaIngredienti, validaDatiOrdine */

function renderRiepilogo() {
    renderRigheRiepilogo(riepilogo);
    renderRigheRiepilogo(riepilogoSheetLista);
    aggiornaBadgeQuantitaProdotti();
    aggiornaRestrizioniProdottiMenu();
    renderGrigliaExtra();
    if (!ricercaModale.hidden) renderRisultatiRicerca();
    const testoTotale = `Totale: ${euro.format(totaleOrdine())}`;
    document.getElementById("riepilogo-totale").textContent = testoTotale;
    barraTotale.textContent = testoTotale;
    document.getElementById("riepilogo-sheet-totale").textContent = testoTotale;
    aggiornaConteggioProdotti(riepilogoConteggio, stato.righe.length);
    aggiornaConteggioProdotti(barraConteggio, stato.righe.length);
    aggiornaConteggioProdotti(
        document.getElementById("riepilogo-sheet-conteggio"),
        stato.righe.length
    );
    invia.disabled = !stato.righe.length
        || (numeroModifica && !puoSalvareModifica(payloadOriginaleModifica));
    invia.textContent = stato.righe.length
        ? numeroModifica ? "Rivedi e salva" : "Rivedi e invia"
        : "Aggiungi prodotti";
    const inviaSheet = document.getElementById("riepilogo-sheet-invia");
    inviaSheet.disabled = invia.disabled;
    inviaSheet.textContent = invia.textContent;
    aggiornaStatoCaricamentoModifica();
    aggiornaForno();
    pianificaSalvataggioBozza();
}
function aggiornaStatoCaricamentoModifica() {
    if (!numeroModifica) return;
    const ordineNonCaricato = !puoSalvareModifica(payloadOriginaleModifica);
    composerMain.inert = ordineNonCaricato;
    composerMain.setAttribute("aria-busy", String(ordineNonCaricato));
    invia.disabled = ordineNonCaricato || !stato.righe.length;
    document.getElementById("riepilogo-sheet-invia").disabled = invia.disabled;
    document.getElementById("conferma-invio").disabled = ordineNonCaricato;
    if (ordineNonCaricato) {
        riepilogoSheetApri.setAttribute("aria-disabled", "true");
        riepilogoSheetApri.removeAttribute("tabindex");
    } else {
        riepilogoSheetApri.removeAttribute("aria-disabled");
        aggiornaAccessibilitaBarraSheet();
    }
    riprovaModifica.hidden = !erroreCaricamentoModifica;
    riprovaModifica.disabled = caricamentoModificaInCorso;
}
function renderRigheRiepilogo(contenitore) {
    contenitore.replaceChildren();
    raggruppaRigheConMenu(stato.righe).forEach(entry => {
        if (entry.tipo === "menu") {
            const menu = datiRigaMenuConvenzione(entry);
            const pizza = menu.pizzaGroup.riga;
            const bibita = menu.bibitaGroup.riga;
            const pizzaIndex = menu.pizzaGroup.indici[0];
            const bibitaIndex = menu.bibitaGroup.indici[0];
            const voce = document.createElement("div");
            voce.className = "riepilogo-item riepilogo-item--menu";
            voce.classList.toggle("riga-attiva", menu.pizzaGroup.indici.includes(stato.rigaAttiva)
                || menu.bibitaGroup.indici.includes(stato.rigaAttiva));
            voce.dataset.rigaAttiva = pizzaIndex;
            const delPrice = menu.totalMenuCents < menu.totalFullCents
                ? `<del>${euro.format(menu.totalFullCents / 100)}</del>`
                : "";
            const pizzaExtra = pizza.extra?.length
                ? `<small class="riepilogo-extra">+ ${escapeHtml(nomiExtra(pizza.extra).join(", "))}</small>`
                : "";
            const pizzaSenza = pizza.senza?.length
                ? `<small class="riepilogo-senza">senza ${escapeHtml(pizza.senza.join(", "))}</small>`
                : "";
            const pizzaNote = pizza.note?.length
                ? `<small class="riepilogo-note-riga">${escapeHtml(pizza.note.map(value => value.toLocaleLowerCase("it-IT")).join(", "))}</small>`
                : "";
            const pizzaNotAvailable = pizza.nonDisponibile
                ? '<small class="riepilogo-non-disponibile">Non più disponibile</small>'
                : "";
            const bibitaDetails = bibita.extra?.length
                ? `<small class="riepilogo-extra">+ ${escapeHtml(nomiExtra(bibita.extra).join(", "))}</small>`
                : "";
            const bibitaNote = bibita.note?.length
                ? `<small class="riepilogo-note-riga">${escapeHtml(bibita.note.map(value => value.toLocaleLowerCase("it-IT")).join(", "))}</small>`
                : "";
            voce.innerHTML = `<div class="riepilogo-menu-contenuto"><div class="riepilogo-menu-titolo"><strong>Menu convenzione · ${euro.format(menu.menuPriceCents / 100)}</strong>${delPrice}</div><div class="riepilogo-item__descrizione"><button class="seleziona-riga" type="button" data-riga-attiva="${escapeHtml(pizzaIndex)}">${escapeHtml(pizza.prodotto)}</button>${pizzaNotAvailable}${pizzaSenza}${pizzaExtra}${pizzaNote}<button class="seleziona-riga riepilogo-menu-prodotto" type="button" data-riga-attiva="${escapeHtml(bibitaIndex)}">${escapeHtml(bibita.prodotto)}</button>${bibitaDetails}${bibitaNote}</div></div><button class="rimuovi" type="button" data-indice="${escapeHtml(pizzaIndex)}" aria-label="Rimuovi menu convenzione">−</button>`;
            contenitore.appendChild(voce);
            return;
        }
        const { riga, quantita, indici } = entry;
        const indiceUltimaRiga = indici[indici.length - 1];
        const voce = document.createElement("div");
        voce.className = "riepilogo-item";
        voce.classList.toggle("riga-attiva", indici.includes(stato.rigaAttiva));
        voce.dataset.rigaAttiva = indiceUltimaRiga;
        const extra = riga.extra.length
            ? `<small class="riepilogo-extra">+ ${escapeHtml(nomiExtra(riga.extra).join(", "))}</small>`
            : "";
        const senza = Array.isArray(riga.senza) && riga.senza.length
            ? `<small class="riepilogo-senza">senza ${escapeHtml(riga.senza.join(", "))}</small>`
            : "";
        const noteRiga = Array.isArray(riga.note) && riga.note.length
            ? `<small class="riepilogo-note-riga">${escapeHtml(riga.note.map(valore => valore.toLocaleLowerCase("it-IT")).join(", "))}</small>`
            : "";
        const nonDisponibile = riga.nonDisponibile
            ? '<small class="riepilogo-non-disponibile">Non più disponibile</small>'
            : "";
        const nomeRiga = `<button class="seleziona-riga" type="button" data-riga-attiva="${escapeHtml(indiceUltimaRiga)}">${escapeHtml(riga.prodotto)}</button>`;
        const totaleRiga = orderDiscountRules.toCents(prezzoRiga(riga)) * quantita;
        const prezzoGruppo = `<strong>${euro.format(totaleRiga / 100)}</strong>`;
        voce.innerHTML = `<span class="riepilogo-quantita">${quantita}×</span><div class="riepilogo-item__descrizione">${nomeRiga}${nonDisponibile}${senza}${extra}${noteRiga}</div><span class="riepilogo-prezzo">${prezzoGruppo}</span><button class="rimuovi" type="button" data-indice="${escapeHtml(indiceUltimaRiga)}" aria-label="Togli uno">−</button>`;
        contenitore.appendChild(voce);
    });
    if (!stato.righe.length) contenitore.innerHTML = "<p>Nessun prodotto selezionato</p>";
    const coperto = copertoCorrente();
    if (coperto) {
        const voceCoperto = document.createElement("div");
        voceCoperto.className = "riepilogo-coperto";
        voceCoperto.textContent = testoCoperto(coperto);
        contenitore.appendChild(voceCoperto);
    }
    const riepilogoSconti = document.createElement("section");
    riepilogoSconti.className = "riepilogo-sconti";
    riepilogoSconti.innerHTML = markupRiepilogoFinanziario(anteprimaTotaliOrdine(), true);
    contenitore.appendChild(riepilogoSconti);
}
function rimuoviRigaRiepilogo(evento) {
    const pulsanteConvenzione = evento.target.closest("[data-convenzione]");
    if (pulsanteConvenzione && evento.currentTarget.contains(pulsanteConvenzione)) {
        evento.preventDefault();
        evento.stopPropagation();
        const tipo = pulsanteConvenzione.dataset.convenzione;
        if (tipo === "menu") {
            apriMenuConvenzione(pulsanteConvenzione);
            return;
        }
        if (convenzioneOrdine?.tipo === tipo) {
            convenzioneOrdine = null;
        } else if (tipo === "percentuale") {
            convenzioneOrdine = { tipo };
        }
        renderRiepilogo();
        return;
    }
    const pulsante = evento.target.closest(".rimuovi");
    if (pulsante && evento.currentTarget.contains(pulsante)) {
        const menuId = stato.righe[Number(pulsante.dataset.indice)]?.menuConvenzione;
        const risultato = rimuoviProdotto(stato.righe, stato.rigaAttiva, Number(pulsante.dataset.indice));
        stato.righe = risultato.righe;
        stato.rigaAttiva = risultato.rigaAttiva;
        if (menuId && !stato.righe.some(riga => riga.menuConvenzione)) {
            convenzioneOrdine = null;
        }
        renderRiepilogo();
        if (menuId) mostraMessaggio("Menu convenzione rimosso.", "");
        return;
    }
    const selezioneRiga = evento.target.closest(".seleziona-riga[data-riga-attiva]");
    const riga = evento.target.closest(".riepilogo-item[data-riga-attiva]");
    if (!riga || !evento.currentTarget.contains(riga)) return;
    const indiceRiga = selezioneRiga?.dataset.rigaAttiva ?? riga.dataset.rigaAttiva;
    const risultato = impostaRigaAttiva(stato.righe, Number(indiceRiga));
    stato.rigaAttiva = risultato.rigaAttiva;
    extraRicerca.value = "";
    extraAperto = true;
    renderRiepilogo();
    if (evento.currentTarget === riepilogoSheetLista && riepilogoSheetAperto) {
        chiudiRiepilogoSheet(false);
        requestAnimationFrame(() => sezioneExtra.scrollIntoView({ block: "nearest" }));
    }
}
function riepilogoSheetDisponibile() {
    return mediaRiepilogoSheet.matches;
}
function impostaStatoSheet(aperto) {
    const prossimoStato = Boolean(aperto) && riepilogoSheetDisponibile();
    window.clearTimeout(timerNascondiRiepilogoSheet);
    timerNascondiRiepilogoSheet = 0;
    if (prossimoStato) {
        if (!riepilogoSheetAperto) {
            overflowRadicePrecedente = document.documentElement.style.overflow;
        }
        riepilogoSheetAperto = true;
        riepilogoSheetBackdrop.hidden = false;
        document.documentElement.style.overflow = "hidden";
        riepilogoSheetApri.setAttribute("aria-expanded", "true");
        requestAnimationFrame(() => {
            if (riepilogoSheetAperto) riepilogoSheetBackdrop.classList.add("is-open");
        });
        return;
    }
    riepilogoSheetAperto = false;
    riepilogoSheetBackdrop.classList.remove("is-open");
    riepilogoSheetApri.setAttribute("aria-expanded", "false");
    if (overflowRadicePrecedente !== null) {
        document.documentElement.style.overflow = overflowRadicePrecedente;
        overflowRadicePrecedente = null;
    }
    if (riepilogoSheetBackdrop.hidden) return;
    const durata = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 280;
    timerNascondiRiepilogoSheet = window.setTimeout(() => {
        timerNascondiRiepilogoSheet = 0;
        if (!riepilogoSheetAperto) riepilogoSheetBackdrop.hidden = true;
    }, durata);
}
function apriRiepilogoSheet() {
    if (numeroModifica && !puoSalvareModifica(payloadOriginaleModifica)) return;
    if (!riepilogoSheetDisponibile()) return;
    impostaStatoSheet(true);
    riepilogoSheetChiudi.focus({ preventScroll: true });
}
function aggiornaAccessibilitaBarraSheet() {
    if (riepilogoSheetDisponibile()) {
        riepilogoSheetApri.setAttribute("role", "button");
        riepilogoSheetApri.setAttribute("tabindex", "0");
        riepilogoSheetApri.setAttribute("aria-controls", "riepilogo-sheet");
        riepilogoSheetApri.setAttribute("aria-expanded", String(riepilogoSheetAperto));
        return;
    }
    riepilogoSheetApri.removeAttribute("role");
    riepilogoSheetApri.removeAttribute("tabindex");
    riepilogoSheetApri.removeAttribute("aria-controls");
    riepilogoSheetApri.removeAttribute("aria-expanded");
}
function chiudiRiepilogoSheet(ripristinaFocus = true) {
    if (!riepilogoSheetAperto) return;
    impostaStatoSheet(false);
    if (ripristinaFocus && riepilogoSheetDisponibile()) riepilogoSheetApri.focus({ preventScroll: true });
}
function avviaTrascinamentoRiepilogo(evento) {
    if (numeroModifica && !puoSalvareModifica(payloadOriginaleModifica)) return;
    if (!riepilogoSheetDisponibile() || evento.button !== 0 || evento.target.closest("#btn-invia")) return;
    trascinamentoRiepilogo = {
        pointerId: evento.pointerId,
        startY: evento.clientY,
        lastY: evento.clientY,
        lastTime: performance.now(),
        velocity: 0
    };
    barraConto.setPointerCapture(evento.pointerId);
}
function aggiornaTrascinamentoRiepilogo(evento) {
    if (!trascinamentoRiepilogo || evento.pointerId !== trascinamentoRiepilogo.pointerId) return;
    const now = performance.now();
    const elapsed = Math.max(1, now - trascinamentoRiepilogo.lastTime);
    trascinamentoRiepilogo.velocity = (evento.clientY - trascinamentoRiepilogo.lastY) / elapsed;
    trascinamentoRiepilogo.lastY = evento.clientY;
    trascinamentoRiepilogo.lastTime = now;
}
function annullaTrascinamentoRiepilogo(evento) {
    if (trascinamentoRiepilogo?.pointerId === evento.pointerId) trascinamentoRiepilogo = null;
}
function terminaTrascinamentoRiepilogo(evento) {
    if (!trascinamentoRiepilogo || evento.pointerId !== trascinamentoRiepilogo.pointerId) return;
    const trascinamento = trascinamentoRiepilogo;
    trascinamentoRiepilogo = null;
    if (evento.type !== "pointerup") return;
    const distanza = evento.clientY - trascinamento.startY;
    const elapsed = Math.max(1, performance.now() - trascinamento.lastTime);
    const velocitaFinale =
        evento.clientY === trascinamento.lastY
            ? trascinamento.velocity
            : (evento.clientY - trascinamento.lastY) / elapsed;
    if (distanza < -30 || velocitaFinale < -0.3 || Math.abs(distanza) < 8) apriRiepilogoSheet();
}
function attivaRiepilogoSheetDaTastiera(evento) {
    if (!riepilogoSheetDisponibile()) return;
    if (evento.key !== "Enter" && evento.key !== " ") return;
    evento.preventDefault();
    apriRiepilogoSheet();
}
function avviaTrascinamentoChiusuraSheet(evento) {
    if (evento.button !== 0 || evento.target.closest("button")) return;
    trascinamentoChiusuraSheet = {
        pointerId: evento.pointerId,
        startY: evento.clientY,
        lastY: evento.clientY,
        lastTime: performance.now(),
        velocity: 0
    };
    riepilogoSheetHeader.setPointerCapture(evento.pointerId);
}
function aggiornaTrascinamentoChiusuraSheet(evento) {
    if (!trascinamentoChiusuraSheet || evento.pointerId !== trascinamentoChiusuraSheet.pointerId) return;
    const now = performance.now();
    const elapsed = Math.max(1, now - trascinamentoChiusuraSheet.lastTime);
    trascinamentoChiusuraSheet.velocity = (evento.clientY - trascinamentoChiusuraSheet.lastY) / elapsed;
    trascinamentoChiusuraSheet.lastY = evento.clientY;
    trascinamentoChiusuraSheet.lastTime = now;
}
function annullaTrascinamentoChiusuraSheet(evento) {
    if (trascinamentoChiusuraSheet?.pointerId === evento.pointerId) trascinamentoChiusuraSheet = null;
}
function terminaTrascinamentoChiusuraSheet(evento) {
    if (!trascinamentoChiusuraSheet || evento.pointerId !== trascinamentoChiusuraSheet.pointerId) return;
    const trascinamento = trascinamentoChiusuraSheet;
    trascinamentoChiusuraSheet = null;
    if (evento.type !== "pointerup") return;
    const distanza = evento.clientY - trascinamento.startY;
    const elapsed = Math.max(1, performance.now() - trascinamento.lastTime);
    const velocitaFinale =
        evento.clientY === trascinamento.lastY
            ? trascinamento.velocity
            : (evento.clientY - trascinamento.lastY) / elapsed;
    if (distanza > 30 || velocitaFinale > 0.3) chiudiRiepilogoSheet();
}
function intrappolaFocusNelRiepilogoSheet(evento) {
    if (!riepilogoSheetAperto || evento.key !== "Tab") return;
    const elementi = [...riepilogoSheet.querySelectorAll("button:not(:disabled), [tabindex='0']")];
    if (!elementi.length) {
        evento.preventDefault();
        riepilogoSheetChiudi.focus({ preventScroll: true });
        return;
    }
    const primo = elementi[0];
    const ultimo = elementi[elementi.length - 1];
    if (
        evento.shiftKey &&
        document.activeElement === primo
    ) {
        evento.preventDefault();
        ultimo.focus();
    } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault();
        primo.focus();
    }
}
function segnalaCampoObbligatorio(elemento, testo) {
    apriIntestazione();
    mostraMessaggio(testo, "errore");
    elemento.scrollIntoView({ block: "center", behavior: "smooth" });
    elemento.focus();
    return false;
}
function validaDatiOrdine() {
    const dati = datiIntestazioneCorrenti();
    const campoMancante = datiObbligatoriMancanti(tipoOrdine.value, dati);
    if (tipoOrdine.value === "tavolo") {
        const selezione = gestioneTavoli.stato();
        if (selezione.errore || (selezione.aperto && !selezione.tavolo)) {
            if (!selezione.aperto) {
                gestioneTavoli.togglePersonalizzato();
                aggiornaSelettoreTavoli();
            }
            sezioneTavoli.classList.add("errore");
            mostraMessaggio("Numero tavolo da 1 a 99", "errore");
            numeroTavoloPersonalizzato.focus();
            return false;
        }
        if (campoMancante === "tavolo") {
            sezioneTavoli.classList.add("errore");
            apriIntestazione();
            mostraMessaggio("Scegli il tavolo", "errore");
            tavoliGriglia.querySelector("button")?.focus();
            return false;
        }
        sezioneTavoli.classList.remove("errore");
        if (campoMancante === "persone" || !numeroPersone.checkValidity()) {
            sezionePersone.classList.add("errore");
            apriIntestazione();
            mostraMessaggio("Scegli il numero di persone", "errore");
            (personePersonalizzateAperte() ? numeroPersone : personeSelettore.querySelector("button"))?.focus();
            return false;
        }
        sezionePersone.classList.remove("errore");
    } else if (tipoOrdine.value === "banco") {
        const cognome = document.getElementById("cognome-banco");
        if (campoMancante === "cognome" || !cognome.checkValidity()) {
            return segnalaCampoObbligatorio(cognome, "Inserisci il cognome cliente.");
        }
    } else if (tipoOrdine.value === "ritiro") {
        const nome = document.getElementById("cliente-ritiro");
        const telefono = document.getElementById("telefono-ritiro");
        if (campoMancante === "nome" || !nome.checkValidity()) {
            return segnalaCampoObbligatorio(nome, "Inserisci il nome cliente.");
        }
        if (campoMancante === "telefono" || !telefono.checkValidity()) {
            return segnalaCampoObbligatorio(telefono, "Inserisci un numero di telefono valido.");
        }
    } else if (tipoOrdine.value === "consegna") {
        if (campoMancante === "indirizzo" || !inputIndirizzoConsegna.checkValidity()) {
            return segnalaCampoObbligatorio(inputIndirizzoConsegna, "Inserisci l'indirizzo di consegna.");
        }
        if (campoMancante === "telefono" || !inputTelefonoConsegna.checkValidity()) {
            return segnalaCampoObbligatorio(inputTelefonoConsegna, "Inserisci un numero di telefono valido.");
        }
    }
    if (tipoOrdine.value !== "tavolo" && (!orario.value || !orario.checkValidity())) {
        return segnalaCampoObbligatorio(orario, "Scegli l'orario richiesto.");
    }
    return true;
}
function apriConferma() {
    if (numeroModifica && !puoSalvareModifica(payloadOriginaleModifica)) return;
    if (!stato.righe.length) return;
    const indiceComponibileNonCompleto = trovaComponibileSenzaIngredienti(stato.righe);
    if (indiceComponibileNonCompleto >= 0) {
        const riga = stato.righe[indiceComponibileNonCompleto];
        stato.rigaAttiva = indiceComponibileNonCompleto;
        extraRicerca.value = "";
        extraAperto = true;
        renderRiepilogo();
        mostraMessaggio(`Scegli almeno un ingrediente per: ${riga.prodotto}`, "errore");
        riepilogo.querySelector(
            `.riepilogo-item[data-riga-attiva="${indiceComponibileNonCompleto}"]`
        )?.scrollIntoView({ block: "nearest" });
        return;
    }
    const consegna = tipoOrdine.value === "consegna";
    const ritiro = tipoOrdine.value === "ritiro";
    if (!validaDatiOrdine()) return;
    const dettagliServizio =
        tipoOrdine.value === "consegna"
              ? `<div class="conferma-consegna"><strong>Consegna</strong><span>${escapeHtml(document.getElementById("indirizzo-consegna").value.trim())}</span><span>${escapeHtml(document.getElementById("telefono-consegna").value.trim())}</span></div>`
            : tipoOrdine.value === "ritiro"
                ? `<div class="conferma-consegna"><strong>Ritiro: ${escapeHtml(document.getElementById("cliente-ritiro").value.trim())}</strong><span>${escapeHtml(document.getElementById("telefono-ritiro").value.trim())}</span></div>`
              : tipoOrdine.value === "banco"
                  ? `<div class="conferma-consegna"><strong>Banco · ${escapeHtml(document.getElementById("cognome-banco").value.trim())}</strong></div>`
                  : `<div class="conferma-consegna"><strong>${escapeHtml(document.getElementById("tavolo").value)} · ${escapeHtml(numeroPersone.value)} ${Number(numeroPersone.value) === 1 ? "persona" : "persone"}</strong></div>`;
    const dettaglioOrario =
        tipoOrdine.value === "tavolo"
            ? ""
            : `<div class="conferma-consegna"><span>Orario richiesto: ${escapeHtml(orario.value)}</span>${ritiro ? `<span>Pagamento: ${escapeHtml(pagamentoRitiro.selectedOptions[0].textContent)}</span>` : consegna ? `<span>Pagamento: ${escapeHtml(pagamentoConsegna.selectedOptions[0].textContent)}</span>` : ""}</div>`;
    confermaIntestazione.innerHTML =
        dettagliServizio +
        dettaglioOrario;
    confermaRighe.innerHTML = raggruppaRigheConMenu(stato.righe)
        .map(entry => {
            if (entry.tipo === "menu") {
                const menu = datiRigaMenuConvenzione(entry);
                const pizza = menu.pizzaGroup.riga;
                const bibita = menu.bibitaGroup.riga;
                const prezzo = euro.format(menu.totalMenuCents / 100);
                const prezzoPieno = menu.totalMenuCents < menu.totalFullCents
                    ? `<del>${euro.format(menu.totalFullCents / 100)}</del> `
                    : "";
                const extra = nomiExtra(pizza.extra).join(", ");
                const senza = Array.isArray(pizza.senza) && pizza.senza.length
                    ? `<small class="conferma-senza">SENZA ${escapeHtml(pizza.senza.join(", "))}</small>`
                    : "";
                const note = normalizzaNoteRiga(pizza.note)
                    .map(value => `<small class="conferma-nota-riga">• ${escapeHtml(value)}</small>`)
                    .join("");
                return `<div class="conferma-riga"><strong>Menu convenzione — ${prezzoPieno}${prezzo}</strong><small class="conferma-extra">${escapeHtml(pizza.prodotto)} + ${escapeHtml(bibita.prodotto)}</small>${extra ? `<small class="conferma-extra">Extra pizza: ${escapeHtml(extra)}</small>` : ""}${senza}${note}</div>`;
            }
            const { riga, quantita } = entry;
            const extra = nomiExtra(riga.extra).join(", ");
            const senza = Array.isArray(riga.senza) && riga.senza.length
                ? `<small class="conferma-senza">SENZA ${escapeHtml(riga.senza.join(", "))}</small>`
                : "";
            const note = normalizzaNoteRiga(riga.note)
                .map(valore => `<small class="conferma-nota-riga">• ${escapeHtml(valore)}</small>`)
                .join("");
            const quantitaTesto = quantita > 1 ? `${quantita}× ` : "";
            const prezzo = euro.format(prezzoRiga(riga) * quantita);
            return `<div class="conferma-riga"><strong>${quantitaTesto}${escapeHtml(riga.prodotto)} — ${prezzo}</strong>${extra ? `<small class="conferma-extra">+ ${escapeHtml(extra)}</small>` : ""}${senza}${note}</div>`;
        })
        .join("");
    confermaSconti.innerHTML = markupRiepilogoFinanziario(anteprimaTotaliOrdine());
    confermaTotale.textContent = `Totale: ${euro.format(totaleOrdine())}`;
    document.getElementById("conferma-invio").textContent = numeroModifica
        ? "Salva modifiche"
        : "Conferma";
    confermaModale.hidden = false;
    document.body.classList.add("modale-aperta");
    document.getElementById("conferma-invio").focus();
}
function chiudiConferma() {
    confermaModale.hidden = true;
    document.body.classList.remove("modale-aperta");
}
function creaPayloadCorrente() {
    const tipo = tipoOrdine.value;
    const tavoloOrdine = tipo === "tavolo"
        ? numeroModifica
            ? nomeTavoloDaNumero(numeroTavoloDaNome(tavolo.value))
            : tavolo.value
        : tipo === "ritiro" ? document.getElementById("cliente-ritiro").value : "";
    return creaPayloadComanda({
        tipo,
        orario: orario.value,
        statoPagamento: tipo === "ritiro"
            ? pagamentoRitiro.value
            : tipo === "consegna" ? pagamentoConsegna.value : null,
        cognomeBanco: document.getElementById("cognome-banco").value,
        tavoloOCliente: tavoloOrdine,
        numeroPersone: numeroPersone.value,
        indirizzoConsegna: inputIndirizzoConsegna.value,
        telefonoConsegna: inputTelefonoConsegna.value,
        costoConsegna,
        telefonoRitiro: document.getElementById("telefono-ritiro").value,
        note: note.value,
        convenzione: convenzioneOrdine
    }, stato.righe);
}
function aggiornaSheetAlCambioViewport() {
    if (riepilogoSheetAperto && !riepilogoSheetDisponibile()) chiudiRiepilogoSheet(false);
    aggiornaAccessibilitaBarraSheet();
}