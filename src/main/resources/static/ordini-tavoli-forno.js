// Ordini: tipo, tavoli occupati e carico forno.
/* global FORNO_LIMITE_PIZZE_ORA:readonly, FORNO_SOGLIA_AVVISO:readonly, calcolaCaricoForno:readonly, calcolaTavoliOccupati:readonly, fornoApri:readonly, fornoAvviso:readonly, fornoDialog:readonly, fornoFasce:readonly, fornoIndicatore:readonly, fornoMessaggio:readonly, fornoTitolo:readonly, gestioneTavoli:readonly, impostaValoreControllo:readonly, messaggio:readonly, nomeTavoloDaNumero:readonly, numeroModifica:readonly, numeroPersone:readonly, numeroTavoloDaNome:readonly, numeroTavoloPersonalizzato:readonly, orario:readonly, personePersonalizzate:readonly, personeSelettore:readonly, selettoreTipoOrdine:readonly, sezioneTavoli:readonly, stato:readonly, statoTavoliOccupati:readonly, statoTavoliOccupatiElement:readonly, tavoliGriglia:readonly, tavolo:readonly, tavoloPersonalizzato:readonly, timerAvvisoForno:writable, tipoOrdine:readonly */
/* global versioneAvvisoForno:writable */
/* exported FORNO_LIMITE_PIZZE_ORA, FORNO_SOGLIA_AVVISO, aggiornaForno, aggiornaSelettorePersone, aggiornaSelettoreTavoli, aggiornaSelettoreTipoOrdine, aggiornaTavoliOccupati, apriForno, calcolaCaricoForno, calcolaTavoliOccupati, caricoFornoCorrente, chiudiDialogoTavoloOccupato, configuraAggiornamentoTavoliOccupati, creaSelettoriOrdine, dataOdiernaRoma, fornoApri, fornoAvviso, fornoDialog, fornoFasce, fornoIndicatore, fornoMessaggio, fornoTitolo, gestioneTavoli, impostaPersonePersonalizzate, impostaValoreControllo, messaggio, mostraDialogoTavoloOccupato, mostraFasceForno, mostraMessaggio, nomeTavoloDaNumero, notificaCaricoForno, notificaPizzaAggiunta, numeroModifica, numeroPersone, numeroTavoloDaNome, numeroTavoloPersonalizzato, oraLocale, orario, personePersonalizzate, personePersonalizzateAperte, personeSelettore, selettoreTipoOrdine, sezioneTavoli */
/* exported stato, statoTavoliOccupati, statoTavoliOccupatiElement, tavoliGriglia, tavolo, tavoloPersonalizzato, timerAvvisoForno, tipoOrdine, versioneAvvisoForno */


function mostraMessaggio(testo, classe) {
    messaggio.textContent = testo;
    messaggio.className = classe;
}
function oraLocale() {
    const adesso = new Date();
    return `${String(adesso.getHours()).padStart(2, "0")}:${String(adesso.getMinutes()).padStart(2, "0")}`;
}
function aggiornaSelettoreTipoOrdine() {
    selettoreTipoOrdine.querySelectorAll("[data-tipo-ordine]").forEach(bottone => {
        const selezionato = bottone.dataset.tipoOrdine === tipoOrdine.value;
        bottone.classList.toggle("selezionato", selezionato);
        bottone.setAttribute("aria-checked", String(selezionato));
        bottone.tabIndex = selezionato ? 0 : -1;
    });
}
function aggiornaSelettoreTavoli() {
    const selezione = gestioneTavoli.stato();
    if (selezione.tavolo && !Array.from(tavolo.options).some(opzione => opzione.value === selezione.tavolo)) {
        const opzione = document.createElement("option");
        opzione.value = selezione.tavolo;
        opzione.textContent = selezione.tavolo;
        tavolo.add(opzione);
    }
    if (tavolo.value !== selezione.tavolo) {
        impostaValoreControllo(tavolo, selezione.tavolo, "change");
    }
    tavoliGriglia.querySelectorAll("[data-tavolo]").forEach(bottone => {
        const selezionato = bottone.dataset.tavolo === tavolo.value;
        const numeroTavolo = numeroTavoloDaNome(bottone.dataset.tavolo);
        const occupazione = statoTavoliOccupati.ordini.get(numeroTavolo);
        const occupato = Boolean(occupazione);
        bottone.classList.toggle("selezionato", selezionato);
        bottone.classList.toggle("occupato", occupato);
        bottone.setAttribute("aria-pressed", String(selezionato));
        bottone.setAttribute("aria-label", occupato
            ? `${bottone.dataset.tavolo}, occupato`
            : bottone.dataset.tavolo);
        bottone.title = occupato ? `Occupato · ordine #${occupazione.ordine.numero}` : "";
    });
    const bottonePersonalizzato = tavoliGriglia.querySelector("[data-tavolo-personalizzato]");
    bottonePersonalizzato.textContent = selezione.numeroPersonalizzato || "+";
    bottonePersonalizzato.classList.toggle("selezionato", Boolean(selezione.numeroPersonalizzato));
    bottonePersonalizzato.setAttribute("aria-pressed", String(Boolean(selezione.numeroPersonalizzato)));
    tavoloPersonalizzato.hidden = !selezione.aperto;
    numeroTavoloPersonalizzato.value = selezione.numero;
    sezioneTavoli.classList.toggle("errore", Boolean(selezione.errore));
    if (selezione.errore) {
        mostraMessaggio(selezione.errore, "errore");
    } else if (messaggio.textContent === "Numero tavolo da 1 a 99" || messaggio.textContent === "Scegli il tavolo") {
        mostraMessaggio("", "");
    }
}
// Giornata di servizio: fino alle 05:00 conta ancora come la sera prima (come lato server).
function dataOdiernaRoma(adesso = new Date()) {
    const parti = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
        timeZone: "Europe/Rome",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        hourCycle: "h23"
    }).formatToParts(adesso)
        .filter(parte => parte.type !== "literal")
        .map(parte => [parte.type, Number(parte.value)]));
    const data = new Date(Date.UTC(parti.year, parti.month - 1, parti.day - (parti.hour < 5 ? 1 : 0)));
    return data.toISOString().slice(0, 10);
}
function caricoFornoCorrente(righeCorrenti = stato.righe) {
    return calcolaCaricoForno({
        ordini: statoTavoliOccupati.ordiniForno,
        menu: stato.menu,
        tipo: tipoOrdine.value,
        orario: orario.value,
        righeCorrenti,
        numeroEscluso: numeroModifica,
        dataServizio: dataOdiernaRoma()
    });
}
function mostraFasceForno(fasce) {
    fornoFasce.replaceChildren();
    fasce.forEach(fascia => {
        const card = document.createElement("article");
        card.className = "forno-fascia";
        card.dataset.stato = fascia.stato;
        card.dataset.selezionata = String(fascia.selezionata);

        const testa = document.createElement("div");
        testa.className = "forno-fascia__testa";
        const titolo = document.createElement("h3");
        titolo.textContent = fascia.etichetta;
        const pizze = document.createElement("strong");
        pizze.textContent = `${fascia.pizze} / ${FORNO_LIMITE_PIZZE_ORA} pizze`;
        testa.append(titolo, pizze);

        const barra = document.createElement("progress");
        barra.max = FORNO_LIMITE_PIZZE_ORA;
        barra.value = Math.min(fascia.pizze, FORNO_LIMITE_PIZZE_ORA);
        barra.setAttribute("aria-label", `${fascia.pizze} su ${FORNO_LIMITE_PIZZE_ORA} pizze nella fascia ${fascia.etichetta}`);

        const dettagli = document.createElement("p");
        dettagli.className = "forno-fascia__dettagli";
        dettagli.textContent = `${fascia.polli} ${fascia.polli === 1 ? "pollo" : "polli"}`;

        const tipi = document.createElement("p");
        tipi.className = "forno-fascia__tipi";
        tipi.textContent = [
            ["Tavoli", fascia.pizzePerTipo.tavolo],
            ["Banco", fascia.pizzePerTipo.banco],
            ["Ritiro", fascia.pizzePerTipo.ritiro],
            ["Consegna", fascia.pizzePerTipo.consegna]
        ].map(([etichetta, numero]) => `${etichetta} ${numero}`).join(" · ");

        card.append(testa, barra, dettagli, tipi);
        if (fascia.pizzeComanda > 0) {
            const comanda = document.createElement("p");
            comanda.className = "forno-fascia__comanda";
            comanda.textContent = `+${fascia.pizzeComanda} questa comanda`;
            card.appendChild(comanda);
        }
        fornoFasce.appendChild(card);
    });
}
function aggiornaForno() {
    const datiDisponibili = statoTavoliOccupati.caricato
        && !statoTavoliOccupati.erroreForno
        && stato.menu.length > 0;
    if (!datiDisponibili) {
        fornoIndicatore.dataset.stato = "non-disponibile";
        fornoApri.setAttribute("aria-label", "Forno: dati non disponibili");
        if (fornoDialog.open) {
            fornoFasce.replaceChildren();
            fornoMessaggio.textContent = statoTavoliOccupati.erroreForno
                ? `Impossibile caricare gli ordini del giorno. ${statoTavoliOccupati.erroreForno}`
                : !statoTavoliOccupati.caricato
                    ? "Gli ordini del giorno non sono ancora stati caricati."
                    : "Il menu non è disponibile per il conteggio del forno.";
        }
        return;
    }

    const carico = caricoFornoCorrente();
    const selezionata = carico.fasce.find(fascia => fascia.selezionata);
    fornoIndicatore.dataset.stato = selezionata?.stato || "non-disponibile";
    fornoApri.setAttribute("aria-label", selezionata
        ? `Forno ${selezionata.etichetta}: ${selezionata.pizze} su ${FORNO_LIMITE_PIZZE_ORA} pizze`
        : "Forno: l'orario scelto non rientra nelle fasce disponibili");
    if (fornoDialog.open) {
        fornoMessaggio.textContent = "";
        mostraFasceForno(carico.fasce);
    }
}
function notificaCaricoForno() {
    if (!statoTavoliOccupati.caricato || statoTavoliOccupati.erroreForno || !stato.menu.length) return;
    const fascia = caricoFornoCorrente().fasce.find(voce => voce.selezionata);
    if (!fascia || fascia.pizze < FORNO_SOGLIA_AVVISO) return;
    const testo = fascia.pizze > FORNO_LIMITE_PIZZE_ORA
        ? `Forno ${fascia.etichetta}: ${fascia.pizze}/${FORNO_LIMITE_PIZZE_ORA} pizze, limite superato.`
        : fascia.pizze === FORNO_LIMITE_PIZZE_ORA
            ? `Forno ${fascia.etichetta}: ${fascia.pizze}/${FORNO_LIMITE_PIZZE_ORA} pizze, limite raggiunto.`
        : `Forno ${fascia.etichetta}: ${fascia.pizze}/${FORNO_LIMITE_PIZZE_ORA} pizze, stai per arrivare al limite.`;
    const versione = ++versioneAvvisoForno;
    clearTimeout(timerAvvisoForno);
    fornoAvviso.hidden = false;
    fornoAvviso.dataset.stato = fascia.stato;
    fornoAvviso.textContent = "";
    window.requestAnimationFrame(() => {
        if (versione === versioneAvvisoForno) fornoAvviso.textContent = testo;
    });
    timerAvvisoForno = window.setTimeout(() => {
        if (versione !== versioneAvvisoForno) return;
        fornoAvviso.hidden = true;
        fornoAvviso.textContent = "";
    }, 4000);
}
function notificaPizzaAggiunta(prodotto) {
    const riga = {
        prodotto: prodotto.nome,
        categoria: prodotto.categoria,
        categoriaNome: prodotto.categoriaNome
    };
    const carico = caricoFornoCorrente([riga]);
    if (carico.pizzeComanda > 0) notificaCaricoForno();
}
function apriForno() {
    const [anno, mese, giorno] = dataOdiernaRoma().split("-");
    fornoTitolo.textContent = `Forno · ${giorno}/${mese}/${anno}`;
    fornoFasce.replaceChildren();
    fornoMessaggio.textContent = "Aggiornamento ordini del giorno...";
    fornoDialog.showModal();
    void aggiornaTavoliOccupati();
}
async function aggiornaTavoliOccupati() {
    const data = dataOdiernaRoma();
    if (statoTavoliOccupati.data !== data) {
        statoTavoliOccupati.caricato = false;
        statoTavoliOccupati.versione = null;
        statoTavoliOccupati.ordiniForno = [];
        statoTavoliOccupati.erroreForno = "";
        if (!numeroModifica) {
            statoTavoliOccupati.ordini = new Map();
            aggiornaSelettoreTavoli();
        }
        aggiornaForno();
    }
    const completa = !statoTavoliOccupati.caricato || statoTavoliOccupati.data !== data;
    const richiesta = ++statoTavoliOccupati.richiesta;
    const parametri = new URLSearchParams({ data, menu: "1" });
    if (!completa && Number.isSafeInteger(statoTavoliOccupati.versione)) {
        parametri.set("versione", String(statoTavoliOccupati.versione));
    }
    try {
        const risposta = await fetch(`/api/ordini?${parametri}`, { cache: "no-store" });
        if (richiesta !== statoTavoliOccupati.richiesta) return;
        const risultato = await risposta.json();
        if (!risposta.ok) throw new Error(risultato.errore || "Impossibile verificare i tavoli occupati.");
        if (Number.isSafeInteger(risultato.versioneMenu)) {
            document.dispatchEvent(new CustomEvent("civico7:versione-menu", { detail: risultato.versioneMenu }));
        }
        if (risultato.invariato) {
            statoTavoliOccupati.erroreForno = "";
            aggiornaForno();
            return;
        }
        if (!Array.isArray(risultato.ordini)) {
            throw new Error("La risposta degli ordini della giornata non e' valida.");
        }
        statoTavoliOccupati.ordiniForno = risultato.ordini;
        statoTavoliOccupati.erroreForno = "";
        if (!numeroModifica) {
            statoTavoliOccupati.ordini = calcolaTavoliOccupati(risultato.ordini);
            aggiornaSelettoreTavoli();
            statoTavoliOccupatiElement.hidden = true;
            statoTavoliOccupatiElement.classList.remove("errore");
            statoTavoliOccupatiElement.textContent = "";
        }
        statoTavoliOccupati.versione = risultato.versione;
        statoTavoliOccupati.data = data;
        statoTavoliOccupati.caricato = true;
        aggiornaForno();
    } catch (errore) {
        if (richiesta !== statoTavoliOccupati.richiesta) return;
        statoTavoliOccupati.erroreForno = errore.message;
        if (!numeroModifica) {
            statoTavoliOccupatiElement.textContent = errore.message;
            statoTavoliOccupatiElement.hidden = false;
            statoTavoliOccupatiElement.classList.add("errore");
        }
        aggiornaForno();
    }
}
function configuraAggiornamentoTavoliOccupati() {
    if (statoTavoliOccupati.timer) clearInterval(statoTavoliOccupati.timer);
    statoTavoliOccupati.timer = null;
    if (document.visibilityState === "visible") {
        statoTavoliOccupati.timer = setInterval(() => void aggiornaTavoliOccupati(), 15000);
    }
}
function chiudiDialogoTavoloOccupato(dialog) {
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
}
function mostraDialogoTavoloOccupato(numeroTavolo, occupazione) {
    let dialog = document.getElementById("tavolo-occupato-dialog");
    if (!dialog) {
        dialog = document.createElement("dialog");
        dialog.id = "tavolo-occupato-dialog";
        dialog.className = "app-mappe-dialog tavolo-occupato-dialog";
        dialog.setAttribute("aria-labelledby", "tavolo-occupato-titolo");
        dialog.innerHTML = `
            <h2 id="tavolo-occupato-titolo"></h2>
            <p class="tavolo-occupato-dialog__multipli"></p>
            <div class="tavolo-occupato-dialog__azioni">
                <button type="button" data-azione-tavolo="modifica">Aggiungi all'ordine</button>
                <button type="button" data-azione-tavolo="nuovo">Nuovo ordine sullo stesso tavolo</button>
                <button type="button" data-azione-tavolo="annulla">Annulla</button>
            </div>
        `;
        dialog.querySelector('[data-azione-tavolo="modifica"]').addEventListener("click", () => {
            window.location.href = `/ordini.html?modifica=${encodeURIComponent(dialog.dataset.ordine)}&da=tavoli`;
        });
        dialog.querySelector('[data-azione-tavolo="nuovo"]').addEventListener("click", () => {
            const numero = dialog.dataset.tavolo;
            chiudiDialogoTavoloOccupato(dialog);
            gestioneTavoli.scegli(numero);
            aggiornaSelettoreTavoli();
        });
        dialog.querySelector('[data-azione-tavolo="annulla"]').addEventListener("click", () => {
            chiudiDialogoTavoloOccupato(dialog);
        });
        document.body.append(dialog);
    }
    const ordine = occupazione.ordine;
    const persone = Number(ordine.numeroPersone);
    const labelPersone = Number.isInteger(persone) && persone > 0
        ? `${persone} ${persone === 1 ? "persona" : "persone"}`
        : "persone non indicate";
    dialog.dataset.ordine = String(ordine.numero);
    dialog.dataset.tavolo = String(numeroTavolo);
    dialog.querySelector("#tavolo-occupato-titolo").textContent =
        `Tavolo ${numeroTavolo} è occupato (ordine #${ordine.numero}, ${labelPersone})`;
    dialog.querySelector(".tavolo-occupato-dialog__multipli").textContent =
        occupazione.numeroOrdini > 1
            ? `Ci sono ${occupazione.numeroOrdini} ordini aperti: viene proposto il più recente.`
            : "";
    dialog.querySelector('[data-azione-tavolo="modifica"]').textContent =
        `Aggiungi all'ordine #${ordine.numero}`;
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
}
function aggiornaSelettorePersone() {
    const valore = Number(numeroPersone.value);
    personeSelettore.querySelectorAll("[data-numero-persone]").forEach(bottone => {
        const selezionato = Number(bottone.dataset.numeroPersone) === valore && !personePersonalizzateAperte();
        bottone.classList.toggle("selezionato", selezionato);
        bottone.setAttribute("aria-pressed", String(selezionato));
    });
    const aggiunta = personeSelettore.querySelector("[data-persone-custom]");
    const customSelezionato = personePersonalizzateAperte() || (Number.isInteger(valore) && valore > 8);
    aggiunta.classList.toggle("selezionato", customSelezionato);
    aggiunta.setAttribute("aria-pressed", String(customSelezionato));
}
function personePersonalizzateAperte() {
    return !personePersonalizzate.classList.contains("visually-hidden");
}
function impostaPersonePersonalizzate(aperta) {
    personePersonalizzate.classList.toggle("visually-hidden", !aperta);
    numeroPersone.classList.toggle("visually-hidden", !aperta);
    numeroPersone.min = aperta ? "9" : "1";
}
function creaSelettoriOrdine() {
    for (let numero = 1; numero <= 15; numero++) {
        const bottone = document.createElement("button");
        const valore = nomeTavoloDaNumero(numero);
        bottone.type = "button";
        bottone.className = "opzione-tavolo";
        bottone.dataset.tavolo = valore;
        bottone.textContent = String(numero);
        bottone.setAttribute("aria-label", valore);
        bottone.setAttribute("aria-pressed", "false");
        bottone.addEventListener("click", () => {
            const occupazione = statoTavoliOccupati.ordini.get(numeroTavoloDaNome(valore));
            if (occupazione && !numeroModifica) {
                mostraDialogoTavoloOccupato(numero, occupazione);
                return;
            }
            gestioneTavoli.scegli(numero);
            aggiornaSelettoreTavoli();
        });
        tavoliGriglia.appendChild(bottone);
    }

    const bottoneTavoloPersonalizzato = document.createElement("button");
    bottoneTavoloPersonalizzato.type = "button";
    bottoneTavoloPersonalizzato.className = "opzione-tavolo";
    bottoneTavoloPersonalizzato.dataset.tavoloPersonalizzato = "";
    bottoneTavoloPersonalizzato.textContent = "+";
    bottoneTavoloPersonalizzato.setAttribute("aria-label", "Altro tavolo");
    bottoneTavoloPersonalizzato.setAttribute("aria-pressed", "false");
    bottoneTavoloPersonalizzato.addEventListener("click", () => {
        const selezione = gestioneTavoli.togglePersonalizzato();
        aggiornaSelettoreTavoli();
        if (selezione.aperto) numeroTavoloPersonalizzato.focus();
    });
    tavoliGriglia.appendChild(bottoneTavoloPersonalizzato);

    for (let persone = 1; persone <= 8; persone++) {
        const bottone = document.createElement("button");
        bottone.type = "button";
        bottone.className = "opzione-persone";
        bottone.dataset.numeroPersone = String(persone);
        bottone.textContent = String(persone);
        bottone.setAttribute("aria-pressed", "false");
        bottone.addEventListener("click", () => {
            impostaPersonePersonalizzate(false);
            impostaValoreControllo(numeroPersone, String(persone), "input");
        });
        personeSelettore.appendChild(bottone);
    }
    const bottonePersonePersonalizzate = document.createElement("button");
    bottonePersonePersonalizzate.type = "button";
    bottonePersonePersonalizzate.className = "opzione-persone";
    bottonePersonePersonalizzate.dataset.personeCustom = "";
    bottonePersonePersonalizzate.textContent = "+";
    bottonePersonePersonalizzate.setAttribute("aria-label", "Altre persone");
    bottonePersonePersonalizzate.setAttribute("aria-pressed", "false");
    bottonePersonePersonalizzate.addEventListener("click", () => {
        const aperta = !personePersonalizzateAperte();
        impostaPersonePersonalizzate(aperta);
        aggiornaSelettorePersone();
        if (personePersonalizzateAperte()) {
            if (Number(numeroPersone.value) < 9) impostaValoreControllo(numeroPersone, "", "input");
            numeroPersone.focus();
        }
    });
    personeSelettore.appendChild(bottonePersonePersonalizzate);

    selettoreTipoOrdine.querySelectorAll("[data-tipo-ordine]").forEach((bottone, indice, bottoni) => {
        bottone.addEventListener("click", () => {
            impostaValoreControllo(tipoOrdine, bottone.dataset.tipoOrdine, "change");
        });
        bottone.addEventListener("keydown", evento => {
            if (evento.key !== "ArrowLeft" && evento.key !== "ArrowRight") return;
            evento.preventDefault();
            const direzione = evento.key === "ArrowRight" ? 1 : -1;
            const prossimoIndice = (indice + direzione + bottoni.length) % bottoni.length;
            const prossimo = bottoni[prossimoIndice];
            prossimo.focus();
            impostaValoreControllo(tipoOrdine, prossimo.dataset.tipoOrdine, "change");
        });
    });
}