// Ordini: gestione della bozza della pagina Nuova comanda.
/* global aggiornaBottoneCostoConsegna:readonly, aggiornaPulsanteNote:readonly, aggiornaRicercaClienteAbituale:readonly, aggiornaSelettorePersone:readonly, aggiornaSelettoreTavoli:readonly, aggiornaStatoIntestazione:readonly, aggiornaTipoOrdine:readonly, aggiornatoAlleModifica:writable, bozzaComanda:readonly, bozzaPronta:writable, chiudiIntestazione:readonly, chiudiRisultatiClientiIndirizzo:readonly, clientiAbituali:readonly, convenzioneOrdine:writable, costoConsegna:writable, creaPayloadCorrente:readonly, datiIntestazioneCorrenti:readonly, datiOrdineCompleti:readonly, fascettaBozza:readonly, fascettaBozzaTesto:readonly, firmaBozzaRipristinata:writable, firmaComandaVuota:writable, firmaModificaOriginale:writable, gestioneTavoli:readonly, impostaPersonePersonalizzate:readonly, mostraMessaggio:readonly, note:readonly, noteAperta:writable */
/* global numeroModifica:readonly, numeroPersone:readonly, numeroTavoloDaNome:readonly, orario:readonly, pagamentoConsegna:readonly, pagamentoModifica:writable, pagamentoRitiro:readonly, preparaRigheModifica:readonly, renderRiepilogo:readonly, stato:readonly, timerFascettaBozza:writable, timerSalvataggioBozza:writable, tipoOrdine:readonly, tipoOrdineCorrente:writable, versioneBozzaScartata:writable */
/* exported aggiornaBottoneCostoConsegna, aggiornaPulsanteNote, aggiornaRicercaClienteAbituale, aggiornaSelettorePersone, aggiornaSelettoreTavoli, aggiornaStatoIntestazione, aggiornaTipoOrdine, aggiornatoAlleModifica, applicaContenutoBozza, bozzaComanda, bozzaPronta, chiaveBozzaCorrente, chiudiIntestazione, chiudiRisultatiClientiIndirizzo, clientiAbituali, convenzioneOrdine, costoConsegna, creaPayloadCorrente, datiIntestazioneCorrenti, datiOrdineCompleti, fascettaBozza, fascettaBozzaTesto, firmaBozzaRipristinata, firmaComandaCorrente, firmaComandaVuota, firmaModificaOriginale, gestioneTavoli, impostaPersonePersonalizzate, inizializzaBozzaNuova, mostraFascettaBozza, mostraMessaggio, nascondiFascettaBozza, note, noteAperta, numeroModifica, numeroPersone, numeroTavoloDaNome, orario, pagamentoConsegna, pagamentoModifica, pagamentoRitiro */
/* exported pianificaSalvataggioBozza, preparaRigheModifica, renderRiepilogo, rimuoviBozzaCorrente, ripristinaBozza, salvaBozzaOra, stato, timerFascettaBozza, timerSalvataggioBozza, tipoOrdine, tipoOrdineCorrente, versioneBozzaScartata */

function chiaveBozzaCorrente() {
    try {
        const email = bozzaComanda.emailAccount(window.localStorage);
        return bozzaComanda.chiaveBozza(email, numeroModifica);
    } catch {
        return null;
    }
}
function rimuoviBozzaCorrente() {
    window.clearTimeout(timerSalvataggioBozza);
    timerSalvataggioBozza = 0;
    const chiave = chiaveBozzaCorrente();
    if (!chiave) return;
    try {
        bozzaComanda.rimuovi(window.localStorage, chiave);
    } catch {
        return;
    }
}
function salvaBozzaOra() {
    window.clearTimeout(timerSalvataggioBozza);
    timerSalvataggioBozza = 0;
    if (!bozzaPronta) return;
    const chiave = chiaveBozzaCorrente();
    if (!chiave) return;
    if (numeroModifica && firmaModificaOriginale
        && firmaComandaCorrente(false) === firmaModificaOriginale
        && !firmaBozzaRipristinata) {
        rimuoviBozzaCorrente();
        return;
    }
    if (firmaComandaVuota && !stato.righe.length && firmaComandaCorrente() === firmaComandaVuota) {
        try {
            bozzaComanda.rimuovi(window.localStorage, chiave);
        } catch {
            return;
        }
        return;
    }
    let payload;
    let bozza;
    try {
        payload = creaPayloadCorrente();
        bozza = bozzaComanda.serializza({
            payload,
            righe: stato.righe,
            chiaveInvio: stato.chiaveInvio,
            modalita: numeroModifica ? "modifica" : "nuova",
            numeroOrdine: numeroModifica,
            aggiornatoAlle: aggiornatoAlleModifica
        });
        if (!bozza) {
            bozzaComanda.rimuovi(window.localStorage, chiave);
            return;
        }
        bozzaComanda.salva(window.localStorage, chiave, bozza);
    } catch {
        return;
    }
}
function firmaComandaCorrente(includiChiave = true) {
    try {
        const firma = {
            payload: creaPayloadCorrente(),
            righe: stato.righe
        };
        if (includiChiave) firma.chiaveInvio = stato.chiaveInvio;
        return JSON.stringify(firma);
    } catch {
        return "";
    }
}
function pianificaSalvataggioBozza() {
    if (!bozzaPronta) return;
    if (numeroModifica && firmaModificaOriginale
        && firmaComandaCorrente(false) === firmaModificaOriginale
        && !firmaBozzaRipristinata) {
        window.clearTimeout(timerSalvataggioBozza);
        timerSalvataggioBozza = 0;
        rimuoviBozzaCorrente();
        return;
    }
    if (firmaComandaVuota && !stato.righe.length && firmaComandaCorrente() === firmaComandaVuota) {
        window.clearTimeout(timerSalvataggioBozza);
        timerSalvataggioBozza = 0;
        rimuoviBozzaCorrente();
        return;
    }
    if (firmaBozzaRipristinata && firmaComandaCorrente() !== firmaBozzaRipristinata) {
        nascondiFascettaBozza();
        firmaBozzaRipristinata = null;
    }
    window.clearTimeout(timerSalvataggioBozza);
    timerSalvataggioBozza = window.setTimeout(salvaBozzaOra, 300);
}
function nascondiFascettaBozza() {
    window.clearTimeout(timerFascettaBozza);
    timerFascettaBozza = 0;
    fascettaBozza.hidden = true;
}
function mostraFascettaBozza(salvataAlle) {
    const orarioSalvataggio = new Intl.DateTimeFormat("it-IT", {
        timeZone: "Europe/Rome",
        hour: "2-digit",
        minute: "2-digit"
    }).format(new Date(salvataAlle));
    fascettaBozzaTesto.textContent = `Comanda ripristinata (salvata alle ${orarioSalvataggio})`;
    fascettaBozza.hidden = false;
    window.clearTimeout(timerFascettaBozza);
    timerFascettaBozza = window.setTimeout(nascondiFascettaBozza, 10000);
}
function applicaContenutoBozza(payload, righe, chiaveInvio) {
    const tipo = payload.tipo;
    tipoOrdine.value = tipo;
    tipoOrdineCorrente = tipo;
    gestioneTavoli.reset();
    const numeroTavoloOrdine = numeroTavoloDaNome(payload.tavoloOCliente);
    if (tipo === "tavolo" && numeroTavoloOrdine) {
        if (Number(numeroTavoloOrdine) <= 15) gestioneTavoli.scegli(numeroTavoloOrdine);
        else gestioneTavoli.impostaNumeroPersonalizzato(numeroTavoloOrdine);
    }
    aggiornaSelettoreTavoli();
    const persone = Number.isInteger(payload.numeroPersone) && payload.numeroPersone > 0
        ? payload.numeroPersone
        : 1;
    numeroPersone.value = String(persone);
    impostaPersonePersonalizzate(persone > 8);
    aggiornaSelettorePersone();
    document.getElementById("cliente-ritiro").value = tipo === "ritiro"
        ? payload.tavoloOCliente || ""
        : "";
    document.getElementById("indirizzo-consegna").value = payload.indirizzoConsegna || "";
    document.getElementById("telefono-consegna").value = payload.telefonoConsegna || "";
    document.getElementById("telefono-ritiro").value = payload.telefonoRitiro || "";
    document.getElementById("cognome-banco").value = payload.cognomeBanco || "";
    note.value = payload.note || "";
    noteAperta = Boolean(note.value);
    orario.value = tipo === "tavolo" ? "" : payload.orario || "";
    if (orario.value) orario.dataset.sceltoAMano = "true";
    pagamentoRitiro.value = payload.statoPagamento || "non_pagato";
    pagamentoConsegna.value = payload.statoPagamento || "non_pagato";
    pagamentoModifica = payload.statoPagamento || "";
    costoConsegna = tipo === "consegna" && Number(payload.costoConsegna) === 2 ? 2 : 0;
    convenzioneOrdine = payload.convenzione ? { tipo: payload.convenzione.tipo } : null;
    stato.righe = preparaRigheModifica(righe, stato.menu, stato.extra);
    stato.rigaAttiva = stato.righe.length ? stato.righe.length - 1 : null;
    stato.chiaveInvio = chiaveInvio || stato.chiaveInvio;
    aggiornaTipoOrdine();
    aggiornaPulsanteNote();
    aggiornaStatoIntestazione();
    aggiornaBottoneCostoConsegna();
    chiudiRisultatiClientiIndirizzo();
    clientiAbituali.reset();
    aggiornaRicercaClienteAbituale();
    if (datiOrdineCompleti(tipo, datiIntestazioneCorrenti())) chiudiIntestazione();
}
function ripristinaBozza(modalita, aggiornatoAlle = null) {
    const chiave = chiaveBozzaCorrente();
    if (!chiave) return false;
    let bozza;
    try {
        bozza = bozzaComanda.leggi(window.localStorage, chiave);
    } catch {
        return false;
    }
    if (!bozza) return false;
    const opzioniValidazione = {
        modalita,
        ...(modalita === "modifica" ? { numeroOrdine: numeroModifica } : {})
    };
    if (!bozzaComanda.valida(bozza, opzioniValidazione)) {
        try {
            bozzaComanda.rimuovi(window.localStorage, chiave);
        } catch {
            return false;
        }
        return false;
    }
    if (modalita === "modifica" && bozza.aggiornatoAlle !== aggiornatoAlle) {
        try {
            bozzaComanda.rimuovi(window.localStorage, chiave);
        } catch {
            return false;
        }
        versioneBozzaScartata = true;
        mostraMessaggio("L'ordine e' stato modificato da un altro dispositivo: bozza scartata", "errore");
        return false;
    }
    const ripulite = bozzaComanda.ripulisciRighe(bozza.righe, stato.menu, stato.extra);
    const righeMenuRimaste = ripulite.righe.some(riga => typeof riga.menuConvenzione === "string");
    const payload = {
        ...bozza.payload,
        righe: ripulite.righe,
        ...(bozza.payload.convenzione?.tipo === "menu" && !righeMenuRimaste
            ? { convenzione: null }
            : {})
    };
    if (payload.convenzione === null) delete payload.convenzione;
    applicaContenutoBozza(payload, ripulite.righe, bozza.chiaveInvio);
    mostraFascettaBozza(bozza.salvataAlle);
    if (ripulite.rimossi > 0) {
        mostraMessaggio(
            `${ripulite.rimossi} prodotti non piu' disponibili tolti dalla comanda ripristinata`,
            ""
        );
    }
    firmaBozzaRipristinata = firmaComandaCorrente();
    firmaComandaVuota = null;
    // Aggiorna subito riepilogo, totale e pulsante d'invio con le righe ripristinate.
    renderRiepilogo();
    return true;
}
function inizializzaBozzaNuova() {
    if (numeroModifica) return;
    ripristinaBozza("nuova");
    bozzaPronta = true;
    if (!firmaBozzaRipristinata) pianificaSalvataggioBozza();
}