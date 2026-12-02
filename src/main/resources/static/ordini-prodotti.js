// Ordini: prodotti, pagine, ingredienti, ricerca e moltiplicatore.
/* global aggiornaStatoIntestazione:readonly, aggiungiProdotti:readonly, portaPannelloExtraInVista:readonly, bottoneIngredienti:readonly, bottoneRicerca:readonly, chiaveIngredientiVisibili:readonly, controllaLimiteRighe:readonly, creaPagineProdotti:readonly, creaStatoMoltiplicatore:readonly, etichetteCategorie:writable, euro:readonly, extraAperto:writable, extraRicerca:readonly, filtraProdotti:readonly, ingredientiVisibili:writable, isCoperto:readonly, menuConvenzioneAvvisoProdotti:readonly, mostraMessaggio:readonly, notificaPizzaAggiunta:readonly, paginaPrincipale:readonly, premiTastoMoltiplicatore:readonly, prodotti:readonly, quantitaDaApplicare:readonly, quantitaProdotto:readonly, renderRiepilogo:readonly, ricercaInput:readonly, ricercaMessaggio:readonly, ricercaModale:readonly, ricercaMoltiplicatore:readonly, ricercaPagine:readonly, ricercaRisultati:readonly */
/* global ricercaWrapper:readonly, stato:readonly, statoMoltiplicatore:writable, statoRigheMenuConvenzione:readonly, testoMoltiplicatore:readonly */
/* exported aggiornaBadgeQuantitaProdotti, aggiornaBadgeQuantitaProdotto, aggiornaDisplayMoltiplicatore, aggiornaIndicatoreProdotti, aggiornaRestrizioniProdottiMenu, aggiornaRigheIngredienti, aggiornaRighePaginaProdotti, aggiornaStatoIntestazione, aggiornaToggleIngredienti, aggiungiProdotti, aggiungiProdotto, apriRicerca, azzeraMoltiplicatore, bottoneIngredienti, bottoneRicerca, chiaveIngredientiVisibili, chiudiRicerca, controllaLimiteRighe, creaBottoneProdotto, creaPagineProdotti, creaStatoMoltiplicatore, etichetteCategorie, euro, extraAperto, extraRicerca, filtraProdotti, gestisciTastoMoltiplicatore, ingredientiVisibili, isCoperto, menuConvenzioneAvvisoProdotti, mostraMessaggio, notificaPizzaAggiunta, paginaPrincipale, premiTastoMoltiplicatore, prodotti, quantitaDaApplicare, quantitaProdotto, renderPagineProdotti, renderRiepilogo */
/* exported renderRisultatiRicerca, ricercaInput, ricercaMessaggio, ricercaModale, ricercaMoltiplicatore, ricercaPagine, ricercaRisultati, ricercaWrapper, stato, statoMoltiplicatore, statoRigheMenuConvenzione, testoMoltiplicatore */

function aggiornaRestrizioniProdottiMenu() {
    const { haMenu } = statoRigheMenuConvenzione(stato.righe);
    menuConvenzioneAvvisoProdotti.hidden = !haMenu;
    menuConvenzioneAvvisoProdotti.textContent = haMenu
        ? "Ordine con menu convenzione: puoi aggiungere solo altri menu"
        : "";
    bottoneRicerca.disabled = haMenu;
    for (const bottone of [...prodotti.querySelectorAll(".prodotto-btn"), ...ricercaRisultati.querySelectorAll(".prodotto-btn")]) {
        bottone.disabled = haMenu || bottone.dataset.disponibile === "false";
    }
}
function renderPagineProdotti(griglia, elenco, configuraBottone) {
    creaPagineProdotti(elenco).forEach(prodottiPagina => {
        const pagina = document.createElement("div");
        pagina.className = "pagina-prodotti";
        prodottiPagina.forEach(prodotto => {
            const bottone = creaBottoneProdotto(prodotto);
            configuraBottone(bottone, prodotto);
            pagina.appendChild(bottone);
        });
        griglia.appendChild(pagina);
        aggiornaRighePaginaProdotti(griglia, pagina);
    });
}
function aggiornaRighePaginaProdotti(griglia, pagina = null) {
    const pagine = pagina
        ? [pagina]
        : [...griglia.querySelectorAll(".pagina-prodotti")];
    if (!pagine.length) return;
    const altezzaMassima = Number.parseFloat(
        window.getComputedStyle(pagine[0]).getPropertyValue("--prodotti-altezza-massima")
    ) || 132;
    const mostraIngredientiCompleti = window.matchMedia("(min-width: 600px)").matches;
    pagine.forEach(paginaCorrente => {
        const stilePagina = window.getComputedStyle(paginaCorrente);
        const gap = Number.parseFloat(stilePagina.rowGap) || 0;
        const paddingVerticale = (Number.parseFloat(stilePagina.paddingTop) || 0)
            + (Number.parseFloat(stilePagina.paddingBottom) || 0);
        const altezzaDisponibile = paginaCorrente.clientHeight - paddingVerticale - (gap * 2);
        const altezzaRiga = Math.min(
            altezzaMassima,
            Math.max(0, altezzaDisponibile / 3)
        );
        paginaCorrente.style.setProperty("--prodotti-altezza-riga", `${altezzaRiga}px`);
        if (mostraIngredientiCompleti) {
            aggiornaRigheIngredienti(paginaCorrente);
            return;
        }
        paginaCorrente.querySelectorAll(".ingredienti-wrapper").forEach(wrapper => {
            wrapper.hidden = false;
            wrapper.style.removeProperty("--ingredienti-righe");
            wrapper.style.removeProperty("--ingredienti-altezza");
        });
    });
}
function aggiornaRigheIngredienti(pagina) {
    pagina.querySelectorAll(".ingredienti-wrapper").forEach(wrapper => {
        const bottone = wrapper.closest(".prodotto-btn");
        const ingredienti = wrapper.querySelector(".ingredienti");
        const intestazione = bottone?.querySelector(".prodotto-btn__meta");
        if (!bottone || !ingredienti || !intestazione) return;

        const stileBottone = window.getComputedStyle(bottone);
        const stileWrapper = window.getComputedStyle(wrapper);
        const altezzaRiga = Number.parseFloat(window.getComputedStyle(ingredienti).lineHeight);
        if (!Number.isFinite(altezzaRiga) || altezzaRiga <= 0) return;

        const esaurito = bottone.querySelector(".prodotto-esaurito");
        const stileEsaurito = esaurito ? window.getComputedStyle(esaurito) : null;
        const altezzaDisponibile = bottone.clientHeight
            - (Number.parseFloat(stileBottone.paddingTop) || 0)
            - (Number.parseFloat(stileBottone.paddingBottom) || 0)
            - intestazione.offsetHeight
            - (esaurito?.offsetHeight || 0)
            - (Number.parseFloat(stileEsaurito?.marginTop) || 0)
            - (Number.parseFloat(stileWrapper.marginTop) || 0);
        const righe = Math.max(0, Math.min(5, Math.floor(Math.max(0, altezzaDisponibile) / altezzaRiga)));
        wrapper.hidden = righe === 0;
        wrapper.style.setProperty("--ingredienti-righe", String(righe));
        wrapper.style.setProperty("--ingredienti-altezza", `${righe * altezzaRiga}px`);
    });
}
function creaBottoneProdotto(prodotto) {
    const bottone = document.createElement("button");
    bottone.className = "prodotto-btn";
    bottone.type = "button";
    bottone.dataset.prodotto = prodotto.nome;
    bottone.dataset.disponibile = String(prodotto.disponibile !== false);
    bottone.disabled = prodotto.disponibile === false;
    bottone.classList.toggle("esaurito", prodotto.disponibile === false);

    const intestazioneProdotto = document.createElement("span");
    intestazioneProdotto.className = "prodotto-btn__meta";
    const nome = document.createElement("strong");
    nome.className = "prodotto-nome";
    nome.textContent = prodotto.nome;
    const prezzo = document.createElement("span");
    prezzo.className = "prezzo-prodotto";
    prezzo.textContent = euro.format(Number(prodotto.prezzo));
    intestazioneProdotto.append(nome, prezzo);
    bottone.append(intestazioneProdotto);

    if (prodotto.disponibile === false) {
        const esaurito = document.createElement("span");
        esaurito.className = "prodotto-esaurito";
        esaurito.textContent = "Esaurito";
        bottone.append(esaurito);
    }
    if (prodotto.magazzino
            && Number(prodotto.magazzino.giacenza) <= Number(prodotto.magazzino.sogliaMinima)) {
        const scorta = document.createElement("span");
        scorta.className = "prodotto-scorta-bassa";
        scorta.textContent = `Ne restano ${prodotto.magazzino.giacenza}`;
        bottone.append(scorta);
    }

    const descrizioneIngredienti = Array.isArray(prodotto.ingredienti)
        ? prodotto.ingredienti.join(", ")
        : "";
    if (descrizioneIngredienti) {
        const wrapperIngredienti = document.createElement("span");
        wrapperIngredienti.className = "ingredienti-wrapper";
        const ingredienti = document.createElement("span");
        ingredienti.className = "ingredienti";
        ingredienti.textContent = descrizioneIngredienti;
        ingredienti.title = descrizioneIngredienti;
        wrapperIngredienti.append(ingredienti);
        bottone.append(wrapperIngredienti);
    }

    aggiornaBadgeQuantitaProdotto(bottone);
    return bottone;
}
function aggiornaIndicatoreProdotti(griglia, wrapper, indicatore) {
    const larghezza = griglia.clientWidth;
    const numeroPagine = Math.ceil(griglia.querySelectorAll(".prodotto-btn").length / 9);
    const ciSonoAltriProdotti = larghezza > 0 && numeroPagine > 1;
    wrapper.classList.toggle("ha-altri-prodotti", ciSonoAltriProdotti);
    indicatore.hidden = !ciSonoAltriProdotti;
    if (!ciSonoAltriProdotti) return;

    const posizione = Math.min(
        numeroPagine - 1,
        Math.max(0, Math.round(griglia.scrollLeft / larghezza))
    );
    indicatore.textContent = `${posizione + 1}/${numeroPagine}`;
    indicatore.setAttribute("aria-label", `Pagina ${posizione + 1} di ${numeroPagine}`);
}
function aggiornaBadgeQuantitaProdotto(bottone) {
    const quantita = quantitaProdotto(stato.righe, bottone.dataset.prodotto);
    let badge = bottone.querySelector(".prodotto-quantita");
    const intestazioneProdotto = bottone.querySelector(".prodotto-btn__meta");
    bottone.classList.toggle("ha-quantita", quantita > 0);
    if (quantita === 0) {
        badge?.remove();
        return;
    }
    if (!badge) {
        badge = document.createElement("span");
        badge.className = "prodotto-quantita";
        intestazioneProdotto.prepend(badge);
    }
    badge.textContent = String(quantita);
    badge.setAttribute("aria-label", `${quantita} già nell'ordine`);
}
function aggiornaBadgeQuantitaProdotti() {
    prodotti.querySelectorAll(".prodotto-btn").forEach(aggiornaBadgeQuantitaProdotto);
}
function aggiornaToggleIngredienti(salva = true) {
    document.documentElement.classList.toggle("ingredienti-nascosti", !ingredientiVisibili);
    bottoneIngredienti.setAttribute("aria-pressed", String(ingredientiVisibili));
    bottoneIngredienti.setAttribute(
        "aria-label",
        ingredientiVisibili ? "Nascondi ingredienti" : "Mostra ingredienti"
    );
    bottoneIngredienti.title = ingredientiVisibili ? "Ingredienti visibili" : "Ingredienti nascosti";
    if (!salva) return;
    try {
        window.localStorage.setItem(chiaveIngredientiVisibili, String(ingredientiVisibili));
    } catch {
        return;
    }
}
// Unico punto di aggiunta al conto: usato dalle tab delle categorie e dalla ricerca.
function aggiungiProdotto(prodotto, origine = "ricerca") {
    if (prodotto.disponibile === false) return false;
    if (statoRigheMenuConvenzione(stato.righe).haMenu) return false;
    const limite = controllaLimiteRighe(stato.righe.length, 1);
    if (!limite.consentito) {
        mostraMessaggio(`Massimo 100 prodotti per comanda: puoi aggiungerne ancora ${limite.disponibili}`, "errore");
        return false;
    }
    extraRicerca.value = "";
    extraAperto = prodotto.componibile === true;
    const primoProdotto = stato.righe.length === 0;
    const risultato = aggiungiProdotti(stato.righe, stato.rigaAttiva, prodotto);
    stato.righe = risultato.righe;
    stato.rigaAttiva = risultato.rigaAttiva;
    if (origine === "griglia") aggiornaStatoIntestazione("prodotto");
    else if (primoProdotto) aggiornaStatoIntestazione("aggiunta");
    renderRiepilogo();
    portaPannelloExtraInVista();
    notificaPizzaAggiunta(prodotto);
    return true;
}
function aggiornaDisplayMoltiplicatore() {
    ricercaMoltiplicatore.textContent = testoMoltiplicatore(statoMoltiplicatore);
    ricercaMoltiplicatore.classList.toggle("armato", statoMoltiplicatore.armato);
}
function renderRisultatiRicerca() {
    const testo = ricercaInput.value;
    ricercaRisultati.replaceChildren();
    ricercaRisultati.scrollLeft = 0;
    ricercaMessaggio.textContent = "";
    if (statoRigheMenuConvenzione(stato.righe).haMenu) {
        ricercaMessaggio.textContent = "Ordine con menu convenzione: puoi aggiungere solo altri menu";
        aggiornaIndicatoreProdotti(ricercaRisultati, ricercaWrapper, ricercaPagine);
        return;
    }
    const trovati = filtraProdotti(stato.menu.filter(prodotto => !isCoperto(prodotto)), testo);
    if (!testo.trim()) {
        aggiornaIndicatoreProdotti(ricercaRisultati, ricercaWrapper, ricercaPagine);
        return;
    }
    if (!trovati.length) {
        const vuoto = document.createElement("p");
        vuoto.className = "ricerca-vuota";
        vuoto.textContent = "Nessun prodotto trovato";
        ricercaRisultati.appendChild(vuoto);
        aggiornaIndicatoreProdotti(ricercaRisultati, ricercaWrapper, ricercaPagine);
        return;
    }
    renderPagineProdotti(ricercaRisultati, trovati, (bottone, prodotto) => {
        bottone.classList.add("ricerca-risultato");
        const categoria = document.createElement("span");
        categoria.className = "ricerca-categoria";
        categoria.textContent = etichetteCategorie[prodotto.categoria] || prodotto.categoriaNome || prodotto.categoria;
        const ingredienti = bottone.querySelector(".ingredienti-wrapper");
        if (ingredienti) ingredienti.before(categoria);
        else bottone.append(categoria);
        bottone.addEventListener("click", () => {
            const quantita = quantitaDaApplicare(statoMoltiplicatore);
            const moltiplicatoreArmato = statoMoltiplicatore.armato;
            const limite = controllaLimiteRighe(stato.righe.length, quantita);
            if (!limite.consentito) {
                ricercaMessaggio.textContent = `Massimo 100 prodotti per comanda: puoi aggiungerne ancora ${limite.disponibili}`;
                return;
            }
            for (let indice = 0; indice < quantita; indice++) {
                aggiungiProdotto(prodotto);
            }
            statoMoltiplicatore = creaStatoMoltiplicatore();
            aggiornaDisplayMoltiplicatore();
            chiudiRicerca();
            const descrizioneAggiunta = moltiplicatoreArmato
                ? `Aggiunti ${quantita} × ${prodotto.nome}`
                : `Aggiunto: ${prodotto.nome}`;
            mostraMessaggio(descrizioneAggiunta, "successo");
        });
        aggiornaRestrizioniProdottiMenu();
    });
    aggiornaIndicatoreProdotti(ricercaRisultati, ricercaWrapper, ricercaPagine);
}
function gestisciTastoMoltiplicatore(evento) {
    const tasto = evento.target.closest("[data-moltiplicatore]");
    if (!tasto) return;
    statoMoltiplicatore = premiTastoMoltiplicatore(statoMoltiplicatore, tasto.dataset.moltiplicatore);
    aggiornaDisplayMoltiplicatore();
    ricercaMessaggio.textContent = "";
}
function azzeraMoltiplicatore() {
    statoMoltiplicatore = creaStatoMoltiplicatore();
    aggiornaDisplayMoltiplicatore();
}
function apriRicerca() {
    if (statoRigheMenuConvenzione(stato.righe).haMenu) return;
    ricercaInput.value = "";
    azzeraMoltiplicatore();
    ricercaMessaggio.textContent = "";
    renderRisultatiRicerca();
    ricercaModale.hidden = false;
    bottoneRicerca.setAttribute("aria-expanded", "true");
    document.body.classList.add("modale-aperta");
    // La pagina sotto diventa non interattiva: Tab resta dentro il pannello.
    paginaPrincipale.inert = true;
    // Focus sincrono nel gesto dell'utente: necessario perché iPad/Android aprano la tastiera.
    ricercaInput.focus();
}
function chiudiRicerca() {
    if (ricercaModale.hidden) return;
    ricercaModale.hidden = true;
    bottoneRicerca.setAttribute("aria-expanded", "false");
    document.body.classList.remove("modale-aperta");
    paginaPrincipale.inert = false;
    bottoneRicerca.focus({ preventScroll: true });
}