// Ordini: intestazione, note e costo consegna.
/* global aggiornaForno:readonly, aggiornaSelettorePersone:readonly, aggiornaSelettoreTavoli:readonly, aggiornaSelettoreTipoOrdine:readonly, anteprimaNota:readonly, bottoneCostoConsegna:readonly, campiConsegna:readonly, campoOrario:readonly, campoPagamentoConsegna:readonly, campoPagamentoRitiro:readonly, campoRitiro:readonly, campoTavolo:readonly, composerMain:readonly, costoConsegna:writable, datiOrdineCompleti:readonly, deveChiudereIntestazione:readonly, gestioneTavoli:readonly, impostaPersonePersonalizzate:readonly, impostaValoreControllo:readonly, inputIndirizzoConsegna:readonly, inputTelefonoConsegna:readonly, intestazione:readonly, intestazioneCompatta:readonly, intestazioneCompattaTesto:readonly, notaContiene:readonly, note:readonly, noteAperta:writable, noteEditor:readonly, noteRapide:readonly, noteToggle:readonly, numeroPersone:readonly */
/* global oraLocale:readonly, orario:readonly, pagamentoConsegna:readonly, pagamentoModifica:writable, pagamentoRitiro:readonly, riepilogoIntestazione:readonly, sezionePersone:readonly, sezioneTavoli:readonly, tavolo:readonly, tipoOrdine:readonly */
/* exported aggiornaBottoneCostoConsegna, aggiornaForno, aggiornaPulsanteNote, aggiornaSelettorePersone, aggiornaSelettoreTavoli, aggiornaSelettoreTipoOrdine, aggiornaStatoIntestazione, aggiornaTipoOrdine, anteprimaNota, apriIntestazione, bottoneCostoConsegna, campiConsegna, campoOrario, campoPagamentoConsegna, campoPagamentoRitiro, campoRitiro, campoTavolo, chiudiIntestazione, composerMain, costoConsegna, datiIntestazioneCorrenti, datiOrdineCompleti, deveChiudereIntestazione, gestioneTavoli, impostaPersonePersonalizzate, impostaValoreControllo, inputIndirizzoConsegna, inputTelefonoConsegna, intestazione, intestazioneCompatta, intestazioneCompattaTesto, notaContiene, note, noteAperta, noteEditor, noteRapide, noteToggle, numeroPersone, oraLocale, orario, pagamentoConsegna, pagamentoModifica, pagamentoRitiro, riepilogoIntestazione */
/* exported ripristinaIntestazioneComanda, sezionePersone, sezioneTavoli, tavolo, tipoOrdine */

function datiIntestazioneCorrenti() {
    return {
        tavolo: tavolo.value,
        numeroPersone: numeroPersone.value,
        cognome: document.getElementById("cognome-banco").value,
        nome: document.getElementById("cliente-ritiro").value,
        telefono: tipoOrdine.value === "consegna" ? inputTelefonoConsegna.value : document.getElementById("telefono-ritiro").value,
        telefonoValido: tipoOrdine.value === "consegna" ? inputTelefonoConsegna.checkValidity() : document.getElementById("telefono-ritiro").checkValidity(),
        indirizzo: inputIndirizzoConsegna.value,
        orario: orario.value
    };
}
function apriIntestazione() {
    intestazione.classList.remove("visually-hidden");
    composerMain.classList.remove("intestazione-chiusa");
    intestazioneCompatta.hidden = true;
}
function chiudiIntestazione() {
    const dati = datiIntestazioneCorrenti();
    const mostraCampiMancanti = window.matchMedia("(min-width: 800px)").matches;
    const datiCompleti = datiOrdineCompleti(tipoOrdine.value, dati);
    intestazioneCompattaTesto.textContent = riepilogoIntestazione(
        tipoOrdine.value,
        dati,
        { mostraCampiMancanti }
    );
    intestazioneCompatta.classList.toggle(
        "dati-mancanti",
        mostraCampiMancanti && !datiCompleti
    );
    intestazione.classList.add("visually-hidden");
    composerMain.classList.add("intestazione-chiusa");
    intestazioneCompatta.hidden = false;
}
function aggiornaStatoIntestazione(motivo = "cambio") {
    const inputAttivo = document.activeElement?.matches("input, textarea, select") === true;
    if (deveChiudereIntestazione(tipoOrdine.value, datiIntestazioneCorrenti(), {
        inputAttivo,
        motivo,
        chiudiSuProdotto: window.matchMedia("(min-width: 800px)").matches
    })) {
        chiudiIntestazione();
    }
}
function aggiornaPulsanteNote() {
    const anteprima = anteprimaNota(note.value);
    noteToggle.textContent = noteAperta ? "− Chiudi nota" : anteprima ? `Nota: ${anteprima}` : "+ Nota";
    noteToggle.setAttribute("aria-expanded", String(noteAperta));
    noteEditor.classList.toggle("visually-hidden", !noteAperta);
    noteRapide.querySelectorAll("[data-note-rapida]").forEach(bottone => {
        const selezionato = notaContiene(note.value, bottone.dataset.noteRapida);
        bottone.classList.toggle("selezionato", selezionato);
        bottone.setAttribute("aria-pressed", String(selezionato));
    });
}
function ripristinaIntestazioneComanda() {
    apriIntestazione();
    noteAperta = false;
    note.value = "";
    document.getElementById("cliente-ritiro").value = "";
    document.getElementById("telefono-ritiro").value = "";
    document.getElementById("cognome-banco").value = "";
    inputIndirizzoConsegna.value = "";
    inputTelefonoConsegna.value = "";
    orario.value = tipoOrdine.value === "tavolo" ? "" : window.prodottiUI.orarioPredefinito(tipoOrdine.value);
    delete orario.dataset.sceltoAMano;
    pagamentoRitiro.value = "non_pagato";
    pagamentoConsegna.value = "non_pagato";
    pagamentoModifica = "";
    aggiornaPulsanteNote();
    impostaPersonePersonalizzate(false);
    gestioneTavoli.reset();
    aggiornaSelettoreTavoli();
    impostaValoreControllo(numeroPersone, "", "input");
    sezioneTavoli.classList.remove("errore");
    sezionePersone.classList.remove("errore");
}
function aggiornaBottoneCostoConsegna() {
    const attivo = costoConsegna === 2;
    bottoneCostoConsegna.setAttribute("aria-pressed", String(attivo));
    bottoneCostoConsegna.textContent = attivo ? "Rimuovi costo consegna (2,00 €)" : "Aggiungi costo consegna (+2,00 €)";
}
function aggiornaTipoOrdine() {
    const consegna = tipoOrdine.value === "consegna";
    const ritiro = tipoOrdine.value === "ritiro";
    const banco = tipoOrdine.value === "banco";
    const tavolo = tipoOrdine.value === "tavolo";
    campoTavolo.hidden = !tavolo;
    campoRitiro.hidden = !ritiro;
    document.getElementById("campo-banco").hidden = !banco;
    campiConsegna.hidden = !consegna;
    campoOrario.hidden = tavolo;
    campoPagamentoRitiro.hidden = !ritiro;
    campoPagamentoConsegna.hidden = !consegna;
    orario.required = !tavolo;
    document.getElementById("tavolo").required = tavolo;
    numeroPersone.required = tavolo;
    document.getElementById("cliente-ritiro").required = ritiro;
    document.getElementById("telefono-ritiro").required = ritiro;
    document.getElementById("cognome-banco").required = banco;
    for (const id of ["indirizzo-consegna", "telefono-consegna"]) {
        document.getElementById(id).required = consegna;
    }
    aggiornaSelettoreTipoOrdine();
    aggiornaSelettoreTavoli();
    aggiornaSelettorePersone();
    aggiornaBottoneCostoConsegna();
    noteRapide.querySelectorAll("[data-note-rapida-consegna]").forEach(bottone => {
        bottone.hidden = !consegna;
    });
    aggiornaForno();
}