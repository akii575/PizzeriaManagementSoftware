// Ordini: extra, ingredienti senza, note riga e pannello extra.
/* global NOTE_RIGA:readonly, aggiornaIndicatoreProdotti:readonly, aggiornaRestrizioniProdottiMenu:readonly, aggiungiProdotto:readonly, composerMain:readonly, escapeHtml:readonly, euro:readonly, extraAperto:writable, extraConteggio:readonly, extraDettagli:readonly, extraDettagliProdotto:readonly, extraFreccia:readonly, extraIntestazione:readonly, extraLista:readonly, extraListaContenitore:readonly, extraPaginaIndicatore:readonly, extraPaginaPrecedente:readonly, extraPaginaSuccessiva:readonly, extraPaginazione:readonly, extraProdotto:readonly, extraRicerca:readonly, extraRicercaVuota:readonly, extraSenzaConteggio:readonly, filtraExtra:readonly, ignoraClickDopoTrascinamentoExtra:writable, indiciGruppoUguale:readonly, isCoperto:readonly, mediaGrigliaExtra:readonly, mediaPannelloExtra:readonly, normalizzaNoteRiga:readonly, noteRiga:readonly */
/* global noteRigaConteggio:readonly, noteRigaLista:readonly, prodotti:readonly, prodottiIndicatore:readonly, prodottiWrapper:readonly, renderPagineProdotti:readonly, renderRiepilogo:readonly, senzaIngredienti:readonly, senzaIngredientiLista:readonly, sezioneExtra:readonly, stato:readonly, toggleExtra:readonly, trascinamentoExtra:writable */
/* exported NOTE_RIGA, aggiornaIndicatoreProdotti, aggiornaPaginazioneExtra, aggiornaPosizionePannelloExtra, aggiornaRestrizioniProdottiMenu, aggiungiProdotto, chiudiPannelloExtra, composerMain, escapeHtml, euro, extraAperto, extraConteggio, extraDettagli, extraDettagliProdotto, extraFreccia, extraIntestazione, extraLista, extraListaContenitore, extraPaginaIndicatore, extraPaginaPrecedente, extraPaginaSuccessiva, extraPaginazione, extraProdotto, extraRicerca, extraRicercaVuota, extraSelezionato, extraSenzaConteggio, filtraExtra, ignoraClickDopoTrascinamentoExtra, indiciGruppoUguale, isCoperto, mediaGrigliaExtra, mediaPannelloExtra, normalizzaNoteRiga, noteRiga, noteRigaConteggio, noteRigaLista, paginaExtraCorrente, prodotti, prodottiIndicatore, prodottiWrapper, renderGrigliaExtra, renderNoteRiga, renderPagineProdotti, renderProdotti, renderRiepilogo */
/* exported portaPannelloExtraInVista, renderSenzaIngredienti, senzaIngredienti, senzaIngredientiLista, sezioneExtra, spostaPaginaExtra, stato, terminaTrascinamentoExtra, toggleExtra, trascinamentoExtra */

function extraSelezionato(extra, riga) {
    return riga?.extra.some(elemento =>
        (elemento.id || elemento.nome) === (extra.id || extra.nome)
    ) || false;
}
function paginaExtraCorrente(numeroPagine = extraLista.children.length) {
    if (!numeroPagine || !extraLista.clientWidth) return 0;
    return Math.min(
        numeroPagine - 1,
        Math.max(0, Math.round(extraLista.scrollLeft / extraLista.clientWidth))
    );
}
function aggiornaPaginazioneExtra() {
    const numeroPagine = extraLista.children.length;
    const pagina = paginaExtraCorrente(numeroPagine);
    extraPaginaIndicatore.textContent = `${pagina + 1}/${Math.max(1, numeroPagine)}`;
    extraPaginaIndicatore.setAttribute(
        "aria-label",
        `Pagina ${pagina + 1} di ${Math.max(1, numeroPagine)}`
    );
    extraPaginaPrecedente.disabled = pagina === 0;
    extraPaginaSuccessiva.disabled = pagina >= numeroPagine - 1;
    extraPaginazione.hidden = !mediaPannelloExtra.matches || numeroPagine === 0;
    extraListaContenitore.classList.toggle(
        "ha-altre-pagine",
        numeroPagine > 1 && pagina < numeroPagine - 1
    );
}
function spostaPaginaExtra(delta) {
    const numeroPagine = extraLista.children.length;
    if (!numeroPagine || !extraLista.clientWidth) return;
    const pagina = Math.min(
        numeroPagine - 1,
        Math.max(0, paginaExtraCorrente(numeroPagine) + delta)
    );
    extraLista.scrollLeft = pagina * extraLista.clientWidth;
}
function renderGrigliaExtra() {
    const paginaCorrente = paginaExtraCorrente();
    const rigaAttiva = stato.righe[stato.rigaAttiva];
    const rigaMenuConvenzione = typeof rigaAttiva?.menuConvenzione === "string";
    const quantitaGruppoExtra = rigaAttiva?.ammetteExtra === true && !rigaAttiva.componibile
        ? indiciGruppoUguale(stato.righe, stato.rigaAttiva).length
        : 0;
    const ingredienti = !rigaMenuConvenzione && Array.isArray(rigaAttiva?.ingredienti)
        ? rigaAttiva.ingredienti
        : [];
    const supportaNoteRiga = rigaMenuConvenzione || ingredienti.length > 0 || rigaAttiva?.ammetteExtra === true;
    sezioneExtra.hidden = !stato.extra.length && !ingredienti.length && !supportaNoteRiga;
    const nomeProdotto = rigaAttiva?.prodotto || "Seleziona un prodotto";
    const nomeComponibile = nomeProdotto.replace(/\s+da comporre$/i, "");
    const descrizioneProdotto = rigaAttiva?.componibile
        ? `Componi: ${nomeComponibile} — scegli gli ingredienti`
        : nomeProdotto;
    extraProdotto.textContent = quantitaGruppoExtra > 1
        ? `${quantitaGruppoExtra}x ${descrizioneProdotto}`
        : descrizioneProdotto;
    const conteggioSenza = Array.isArray(rigaAttiva?.senza) ? rigaAttiva.senza.length : 0;
    const conteggioExtra = Array.isArray(rigaAttiva?.extra) ? rigaAttiva.extra.length : 0;
    const conteggioNote = Array.isArray(rigaAttiva?.note) ? rigaAttiva.note.length : 0;
    extraSenzaConteggio.textContent = `Senza (${conteggioSenza})`;
    extraSenzaConteggio.hidden = rigaMenuConvenzione || rigaAttiva?.componibile === true;
    extraConteggio.textContent = `Extra (${conteggioExtra})`;
    extraConteggio.hidden = rigaMenuConvenzione;
    noteRigaConteggio.textContent = `Note (${conteggioNote})`;
    extraFreccia.textContent = extraAperto ? "▴" : "▾";
    extraIntestazione.setAttribute(
        "aria-label",
        `${extraProdotto.textContent}${rigaMenuConvenzione ? "" : `${rigaAttiva?.componibile ? "" : ` · Senza (${conteggioSenza})`} · Extra (${conteggioExtra})`} · Note (${conteggioNote})`
    );
    extraDettagliProdotto.textContent = extraProdotto.textContent;
    extraIntestazione.setAttribute("aria-expanded", String(extraAperto));
    sezioneExtra.classList.toggle("extra-aperto", extraAperto);
    extraDettagli.hidden = !extraAperto || sezioneExtra.hidden;
    aggiornaPosizionePannelloExtra();
    extraRicerca.hidden = rigaMenuConvenzione || !stato.extra.length;
    extraLista.replaceChildren();
    const extraVisibili = rigaMenuConvenzione ? [] : filtraExtra(stato.extra, extraRicerca.value);
    extraRicercaVuota.hidden = rigaMenuConvenzione || !extraRicerca.value.trim() || extraVisibili.length > 0;
    extraLista.hidden = !extraVisibili.length;
    const desktop = mediaPannelloExtra.matches;
    extraPaginazione.hidden = !desktop || !extraVisibili.length;
    const gap = 8;
    const altezzaCard = 64;
    const righe = desktop
        ? Math.max(1, Math.floor((extraLista.clientHeight + gap) / (altezzaCard + gap)))
        : mediaGrigliaExtra.matches ? 4 : 3;
    const colonne = desktop
        ? Math.max(1, Math.floor((extraLista.clientWidth - 8 + gap) / (140 + gap)))
        : mediaGrigliaExtra.matches ? 3 : 4;
    if (desktop) extraLista.style.setProperty("--extra-righe", String(righe));
    else extraLista.style.removeProperty("--extra-righe");
    const elementiPerPagina = colonne * righe;
    for (let inizio = 0; inizio < extraVisibili.length; inizio += elementiPerPagina) {
        const pagina = document.createElement("div");
        pagina.className = "pagina-extra";
        extraVisibili.slice(inizio, inizio + elementiPerPagina).forEach(extra => {
            const bottone = document.createElement("button");
            const rigaAttiva = stato.righe[stato.rigaAttiva];
            bottone.type = "button";
            bottone.className = "extra-card";
            bottone.classList.toggle("selezionato", extraSelezionato(extra, rigaAttiva));
            bottone.disabled = rigaMenuConvenzione || !rigaAttiva || rigaAttiva.ammetteExtra !== true || extra.disponibile === false;
            bottone.setAttribute("aria-pressed", String(extraSelezionato(extra, rigaAttiva)));
            bottone.innerHTML = `<strong>${escapeHtml(extra.nome)}</strong><span>${escapeHtml(euro.format(Number(extra.prezzo)))}</span>${extra.disponibile === false ? '<small>Esaurito</small>' : ""}`;
            bottone.addEventListener("click", () => {
                if (bottone.disabled) return;
                const risultato = toggleExtra(stato.righe, stato.rigaAttiva, extra);
                stato.righe = risultato.righe;
                stato.rigaAttiva = risultato.rigaAttiva;
                renderRiepilogo();
            });
            pagina.appendChild(bottone);
        });
        extraLista.appendChild(pagina);
    }
    if (extraLista.children.length) {
        extraLista.scrollLeft = Math.min(paginaCorrente, extraLista.children.length - 1) * extraLista.clientWidth;
    }
    aggiornaPaginazioneExtra();
    renderSenzaIngredienti(rigaAttiva, ingredienti);
    renderNoteRiga(rigaAttiva, supportaNoteRiga);
}
function aggiornaPosizionePannelloExtra() {
    const destinazione = mediaPannelloExtra.matches ? composerMain : sezioneExtra;
    if (extraDettagli.parentElement !== destinazione) destinazione.appendChild(extraDettagli);
    if (mediaPannelloExtra.matches) {
        const altezzaBarraExtra = sezioneExtra.getBoundingClientRect().height;
        const spazioTraRighe = Number.parseFloat(window.getComputedStyle(composerMain).rowGap) || 0;
        extraDettagli.style.setProperty(
            "--extra-pannello-inset-bottom",
            `${altezzaBarraExtra + spazioTraRighe}px`
        );
    } else {
        extraDettagli.style.removeProperty("--extra-pannello-inset-bottom");
    }
}
// Su telefono il pannello Senza/Extra sta sotto la griglia e finirebbe dietro la barra del totale:
// appena si apre, la pagina scorre quanto basta per mostrarlo sopra la barra.
function portaPannelloExtraInVista() {
    if (!extraAperto || mediaPannelloExtra.matches) return;
    window.requestAnimationFrame(() => {
        const barra = document.querySelector(".barra-conto");
        const limite = barra ? barra.getBoundingClientRect().top : window.innerHeight;
        const box = sezioneExtra.getBoundingClientRect();
        const eccesso = box.bottom - limite + 8;
        if (eccesso > 0) window.scrollBy({ top: Math.min(eccesso, box.top - 8), behavior: "smooth" });
    });
}
function chiudiPannelloExtra() {
    if (!extraAperto) return;
    extraAperto = false;
    extraRicerca.value = "";
    renderRiepilogo();
}
function renderSenzaIngredienti(riga, ingredienti) {
    senzaIngredientiLista.replaceChildren();
    senzaIngredienti.hidden = !riga || riga.componibile === true || !ingredienti.length;
    if (!riga || !ingredienti.length) return;
    const selezionati = new Set((Array.isArray(riga.senza) ? riga.senza : [])
        .filter(ingrediente => typeof ingrediente === "string")
        .map(ingrediente => ingrediente.trim().toLocaleLowerCase("it-IT")));
    ingredienti.forEach(ingrediente => {
        if (typeof ingrediente !== "string") return;
        const bottone = document.createElement("button");
        const attivo = selezionati.has(ingrediente.trim().toLocaleLowerCase("it-IT"));
        bottone.type = "button";
        bottone.className = "senza-chip";
        bottone.textContent = ingrediente;
        bottone.classList.toggle("selezionato", attivo);
        bottone.setAttribute("aria-pressed", String(attivo));
        bottone.dataset.senzaIngrediente = ingrediente;
        senzaIngredientiLista.appendChild(bottone);
    });
}
function renderNoteRiga(riga, supportaNote) {
    noteRigaLista.replaceChildren();
    noteRiga.hidden = !riga || !supportaNote;
    if (!riga || !supportaNote) return;
    const selezionate = new Set(normalizzaNoteRiga(riga.note)
        .map(valore => valore.toLocaleLowerCase("it-IT")));
    NOTE_RIGA.forEach(valore => {
        const bottone = document.createElement("button");
        const attivo = selezionate.has(valore.toLocaleLowerCase("it-IT"));
        bottone.type = "button";
        bottone.className = "note-chip";
        bottone.textContent = valore;
        bottone.classList.toggle("selezionato", attivo);
        bottone.setAttribute("aria-pressed", String(attivo));
        bottone.dataset.notaRiga = valore;
        noteRigaLista.appendChild(bottone);
    });
}
function renderProdotti() {
    prodotti.innerHTML = "";
    prodotti.scrollTop = 0;
    prodotti.scrollLeft = 0;
    const disponibili = stato.menu
        .filter(prodotto => !isCoperto(prodotto) && prodotto.categoria === stato.categoria)
        .sort(window.htmlUtils.compareMenuItemsFavoritesFirst);
    renderPagineProdotti(prodotti, disponibili, (bottone, prodotto) => {
        bottone.addEventListener("click", () => aggiungiProdotto(prodotto, "griglia"));
    });
    aggiornaRestrizioniProdottiMenu();
    aggiornaIndicatoreProdotti(prodotti, prodottiWrapper, prodottiIndicatore);
}
function terminaTrascinamentoExtra() {
    if (!trascinamentoExtra) return;
    const trascinato = trascinamentoExtra.iniziato;
    trascinamentoExtra = null;
    extraLista.classList.remove("is-dragging");
    if (!trascinato) return;
    ignoraClickDopoTrascinamentoExtra = true;
    setTimeout(() => (ignoraClickDopoTrascinamentoExtra = false), 0);
}