const CONSEGNE_INIZIO_SERA = "16:00";
const { fasciaConsegna, ordinaConsegneAttive, totaliFascia } = window.consegneUI;
const stato = {
    ordini: [],
    menu: [],
    timer: null,
    versioni: new Map(),
    ultimoCaricamentoCompleto: 0,
    richiestaCaricamento: 0
};
const euro = new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" });
const lista = document.getElementById("lista-consegne");
const statoPagina = document.getElementById("stato");
const aggiornamentiStatoInCorso = new Set();
const dettagliOrdine = window.orderCard.bindReprints(lista);
const dialogRiepilogo = document.getElementById("riepilogo-consegne-dialog");
const dialogPagamento = document.getElementById("pagamento-consegna-dialog");
let risolviSceltaPagamento = null;
const formatterOraRoma = new Intl.DateTimeFormat("it-IT", {
    timeZone: "Europe/Rome",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
});
const { escapeHtml } = window.htmlUtils;
window.orderCard.bindDateFilter(document.getElementById("data"), document.getElementById("apri-data"));

function statoConsegna(ordine) {
    return ["da_consegnare", "in_consegna", "consegnata"].includes(ordine.statoConsegna)
        ? ordine.statoConsegna
        : "da_consegnare";
}

function mostraStato(testo, classe = "") {
    statoPagina.textContent = testo;
    statoPagina.className = classe;
}

function ordiniFiltrati() {
    const testo = document.getElementById("filtro").value.trim().toLocaleLowerCase("it-IT");
    // "43" o "#43" trova anche la consegna numero 43.
    const numeroCercato = /^#?\d+$/.test(testo) ? testo.replace("#", "") : null;
    return stato.ordini.filter(ordine => {
        const corrispondeTesto = !testo || String(ordine.numero) === numeroCercato || [
            ordine.indirizzoConsegna,
            ordine.telefonoConsegna
        ].some(valore => String(valore || "").toLocaleLowerCase("it-IT").includes(testo));
        return corrispondeTesto;
    });
}

function formattaOraConsegna(ordine) {
    const data = new Date(ordine.consegnataAlle);
    if (Number.isFinite(data.getTime())) return formatterOraRoma.format(data);
    return typeof ordine.orario === "string" && ordine.orario ? ordine.orario : "—";
}

function nomePagamento(statoPagamento) {
    return ({
        pos: "POS",
        pagato: "Pagato",
        non_pagato: "Non pagato · contanti"
    })[statoPagamento] || "Da verificare";
}

function totaliPagamentoMarkup(totali, { titolo = "" } = {}) {
    const pagamenti = [
        ["POS", totali.pos, ""],
        ["Pagato", totali.pagato, ""],
        ["Non pagato · contanti", totali.nonPagato, " consegne-fascia__totale--contanti"]
    ];
    if (totali.daVerificare.consegne > 0) pagamenti.push(["Da verificare", totali.daVerificare, ""]);
    return `${titolo ? `<h4 class="consegne-riepilogo__titolo-pagamenti">${titolo}</h4>` : ""}<div class="consegne-riepilogo__pagamenti">${pagamenti.map(([label, pagamento, classe]) => (
        `<span class="consegne-fascia__totale${classe}"><span>${label}</span><strong>${euro.format(pagamento.totaleCentesimi / 100)}</strong><small>${pagamento.consegne} ${pagamento.consegne === 1 ? "consegna" : "consegne"}</small></span>`
    )).join("")}</div>`;
}

function totaleGiornata(ordini) {
    const fasce = totaliFascia(ordini, CONSEGNE_INIZIO_SERA);
    return ["mattina", "sera"].reduce((totale, fascia) => {
        const dati = fasce[fascia];
        for (const chiave of ["pos", "pagato", "nonPagato", "daVerificare"]) {
            totale[chiave].consegne += dati[chiave].consegne;
            totale[chiave].totaleCentesimi += dati[chiave].totaleCentesimi;
        }
        totale.consegne += dati.consegne;
        totale.totaleCentesimi += dati.totaleCentesimi;
        return totale;
    }, {
        consegne: 0,
        totaleCentesimi: 0,
        pos: { consegne: 0, totaleCentesimi: 0 },
        pagato: { consegne: 0, totaleCentesimi: 0 },
        nonPagato: { consegne: 0, totaleCentesimi: 0 },
        daVerificare: { consegne: 0, totaleCentesimi: 0 }
    });
}

function renderRiepilogoConsegne(ordini) {
    const elementoAttivo = dialogRiepilogo.contains(document.activeElement)
        ? document.activeElement
        : null;
    const rigaAttiva = elementoAttivo?.dataset?.riepilogoOrdine;
    const chiudiAttivo = elementoAttivo?.hasAttribute("data-chiudi-riepilogo") === true;
    const completate = ordini.filter(ordine => statoConsegna(ordine) === "consegnata");
    const data = document.getElementById("data").value || window.orderCard.currentServiceDate();
    const [anno, mese, giorno] = data.split("-");
    const dataEtichetta = `${giorno}/${mese}/${anno}`;
    const fasce = { mattina: [], sera: [] };
    completate.forEach(ordine => {
        const fascia = fasciaConsegna(ordine, CONSEGNE_INIZIO_SERA);
        if (fascia) fasce[fascia].push(ordine);
    });
    const totaliCompleti = totaliFascia(completate, CONSEGNE_INIZIO_SERA);
    const totale = totaleGiornata(completate);
    // I camerieri (staff) vedono le consegne fatte ma non i totali in euro della giornata.
    const nascondiTotali = window.currentAccount?.staff === true;
    const sezioni = ["mattina", "sera"].filter(fascia => fasce[fascia].length > 0).map(fascia => {
        const titolo = fascia === "mattina" ? "Mattina" : "Sera";
        const ordiniFascia = fasce[fascia];
        const totaleFascia = totaliCompleti[fascia];
        const righe = [...ordiniFascia].sort((primo, secondo) => {
            const primoOrario = Date.parse(primo.consegnataAlle);
            const secondoOrario = Date.parse(secondo.consegnataAlle);
            if (Number.isFinite(primoOrario) && Number.isFinite(secondoOrario) && primoOrario !== secondoOrario) {
                return primoOrario - secondoOrario;
            }
            return Number(primo.numero) - Number(secondo.numero);
        }).map(ordine => {
            const descrizione = [ordine.tavoloOCliente, ordine.indirizzoConsegna, ordine.telefonoConsegna]
                .filter(valore => typeof valore === "string" && valore.trim())
                .join(" · ") || "Indirizzo non disponibile";
            return `<button class="consegne-riepilogo-riga" type="button" data-riepilogo-ordine="${escapeHtml(ordine.numero)}" aria-haspopup="dialog"><span class="consegne-riepilogo-riga__ora">${escapeHtml(formattaOraConsegna(ordine))}</span><span class="consegne-riepilogo-riga__descrizione"><strong>#${escapeHtml(ordine.numero)} · ${escapeHtml(descrizione)}</strong><small>${escapeHtml(nomePagamento(ordine.statoPagamento))}</small></span><strong class="consegne-riepilogo-riga__importo">${euro.format(Number(ordine.totale || 0))}</strong></button>`;
        }).join("");
        return `<section class="consegne-riepilogo-fascia"><header><h3>${titolo}</h3><span>${ordiniFascia.length} ${ordiniFascia.length === 1 ? "consegna" : "consegne"}</span>${nascondiTotali ? "" : `<strong>${euro.format(totaleFascia.totaleCentesimi / 100)}</strong>`}</header>${nascondiTotali ? "" : totaliPagamentoMarkup(totaleFascia)}<div class="consegne-riepilogo__righe">${righe}</div></section>`;
    }).join("");
    dialogRiepilogo.innerHTML = `<header class="consegne-riepilogo-dialog__header"><h2 id="riepilogo-consegne-titolo">Riepilogo consegne · ${escapeHtml(dataEtichetta)}</h2><button class="consegne-riepilogo-dialog__close" type="button" data-chiudi-riepilogo aria-label="Chiudi">×</button></header><div class="consegne-riepilogo-dialog__contenuto"><section class="consegne-riepilogo-giornata"><h3>${nascondiTotali ? "Consegne fatte" : "Totale giornata"} · ${totale.consegne} ${totale.consegne === 1 ? "consegna" : "consegne"}${nascondiTotali ? "" : ` · ${euro.format(totale.totaleCentesimi / 100)}`}</h3>${nascondiTotali ? "" : totaliPagamentoMarkup(totale)}</section>${sezioni || '<p class="consegne-riepilogo-vuoto">Nessuna consegna completata.</p>'}</div>`;
    if (rigaAttiva) {
        [...dialogRiepilogo.querySelectorAll("[data-riepilogo-ordine]")]
            .find(riga => riga.dataset.riepilogoOrdine === rigaAttiva)
            ?.focus({ preventScroll: true });
    } else if (chiudiAttivo) {
        dialogRiepilogo.querySelector("[data-chiudi-riepilogo]")?.focus({ preventScroll: true });
    }
    const pulsante = document.getElementById("apri-riepilogo-consegne");
    pulsante.textContent = `Riepilogo (${completate.length})`;
    pulsante.disabled = completate.length === 0;
}

function render() {
    const ordini = ordiniFiltrati();
    const attive = ordinaConsegneAttive(ordini);
    document.getElementById("numero-consegne").textContent = attive.length;
    document.getElementById("etichetta-consegne").textContent = attive.length === 1 ? "consegna" : "consegne";
    document.getElementById("totale-consegne").textContent = euro.format(
        attive.reduce((somma, ordine) => somma + Number(ordine.totale || 0), 0)
    );
    const conteggi = { da_consegnare: 0, in_consegna: 0, consegnata: 0 };
    ordini.forEach(ordine => { conteggi[statoConsegna(ordine)]++; });
    document.getElementById("riepilogo-stati-consegna").textContent =
        `${conteggi.da_consegnare} da consegnare · ${conteggi.in_consegna} in consegna · ${conteggi.consegnata} consegnate`;
    renderRiepilogoConsegne(ordini);

    lista.replaceChildren();
    if (!attive.length) {
        lista.innerHTML = '<div class="vuoto">Nessuna consegna da fare</div>';
        const ordineAperto = stato.ordini.find(ordine => dettagliOrdine.isOpen(ordine.numero));
        dettagliOrdine.refresh(ordineAperto);
        return;
    }

    const isRider = window.currentAccount.delivery === true
        && window.currentAccount.admin !== true
        && window.currentAccount.staff !== true;
    const cardMarkup = ordine => window.orderCard.render(ordine, {
            canEdit: window.currentAccount.admin === true || window.currentAccount.staff === true,
            hideTotalForStaff: false,
            deliveryMode: true,
            isRider,
            menu: stato.menu
        });
    lista.innerHTML = attive.map(cardMarkup).join("");

    const ordineAperto = stato.ordini.find(ordine => dettagliOrdine.isOpen(ordine.numero));
    dettagliOrdine.refresh(ordineAperto);
}

function chiudiSceltaPagamento(scelta) {
    const risolvi = risolviSceltaPagamento;
    risolviSceltaPagamento = null;
    if (dialogPagamento.open) dialogPagamento.close();
    if (risolvi) risolvi(scelta);
}
// Alla consegna si chiede come ha pagato il cliente (contanti o POS), salvo ordini gia' pagati.
// Restituisce undefined (nessuna domanda), lo stato scelto oppure null se si annulla.
function chiediPagamentoConsegna(ordine) {
    if (ordine.statoPagamento === "pagato") return Promise.resolve(undefined);
    chiudiSceltaPagamento(null);
    document.getElementById("pagamento-consegna-titolo").textContent = `Consegna #${ordine.numero}: come ha pagato?`;
    document.getElementById("pagamento-consegna-dettaglio").textContent =
        `Da incassare ${euro.format(Number(ordine.totale || 0))}${ordine.statoPagamento === "pos" ? " · segnato POS" : ""}`;
    return new Promise(resolve => {
        risolviSceltaPagamento = resolve;
        dialogPagamento.showModal();
    });
}
async function aggiornaStatoConsegna(numero, nuovoStato) {
    const id = String(numero);
    if (aggiornamentiStatoInCorso.has(id)) return;
    const ordine = stato.ordini.find(elemento => String(elemento.numero) === id);
    if (!ordine) return;
    aggiornamentiStatoInCorso.add(id);
    let pagamentoScelto;
    if (nuovoStato === "consegnata") {
        pagamentoScelto = await chiediPagamentoConsegna(ordine);
        if (pagamentoScelto === null) {
            aggiornamentiStatoInCorso.delete(id);
            return;
        }
    }
    const statoPrecedente = ordine.statoConsegna;
    const consegnataAllePrecedente = ordine.consegnataAlle;
    const pagamentoPrecedente = ordine.statoPagamento;
    if (pagamentoScelto) ordine.statoPagamento = pagamentoScelto;
    ordine.statoConsegna = nuovoStato;
    if (nuovoStato === "consegnata") ordine.consegnataAlle = new Date().toISOString();
    else delete ordine.consegnataAlle;
    render();

    try {
        const risposta = await fetch(`/api/ordini/${encodeURIComponent(id)}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(pagamentoScelto
                ? { statoConsegna: nuovoStato, statoPagamento: pagamentoScelto }
                : { statoConsegna: nuovoStato })
        });
        const risultato = await risposta.json();
        if (!risposta.ok) throw new Error(risultato.errore || "Aggiornamento dello stato consegna non riuscito.");
        ordine.statoConsegna = risultato.statoConsegna || nuovoStato;
        if (risultato.statoPagamento !== undefined) ordine.statoPagamento = risultato.statoPagamento;
        if (risultato.consegnataAlle) ordine.consegnataAlle = risultato.consegnataAlle;
        else delete ordine.consegnataAlle;
        mostraStato("");
        render();
    } catch (errore) {
        if (statoPrecedente === undefined) delete ordine.statoConsegna;
        else ordine.statoConsegna = statoPrecedente;
        if (consegnataAllePrecedente === undefined) delete ordine.consegnataAlle;
        else ordine.consegnataAlle = consegnataAllePrecedente;
        if (pagamentoPrecedente === undefined) delete ordine.statoPagamento;
        else ordine.statoPagamento = pagamentoPrecedente;
        render();
        mostraStato(errore.message || "Aggiornamento dello stato consegna non riuscito.", "errore");
    } finally {
        aggiornamentiStatoInCorso.delete(id);
    }
}

async function eliminaConsegna(numero) {
    if ((!window.currentAccount.admin && !window.currentAccount.staff) || !window.confirm(`Eliminare la consegna #${numero}?`)) return;
    try {
        const risposta = await fetch(`/api/ordini/${encodeURIComponent(numero)}`, { method: "DELETE" });
        if (!risposta.ok) {
            const risultato = await risposta.json();
            throw new Error(risultato.errore || "Eliminazione non riuscita.");
        }
        stato.ordini = stato.ordini.filter(ordine => String(ordine.numero) !== String(numero));
        render();
        mostraStato(`Consegna #${numero} eliminata.`);
    } catch (errore) {
        mostraStato(errore.message, "errore");
    }
}

function chiaveVersioneOrdini() {
    const dataSelezionata = document.getElementById("data").value;
    const oggiRoma = window.orderCard.currentServiceDate();
    return `${dataSelezionata || oggiRoma}|consegna`;
}

async function aggiornaConsegneAutomaticamente() {
    // Rilettura completa di sicurezza ogni 10 minuti; per il resto basta il controllo di versione.
    const completa = Date.now() - stato.ultimoCaricamentoCompleto >= 600_000;
    await caricaConsegne({ completa });
}

async function caricaConsegne({ completa = true } = {}) {
    const richiesta = ++stato.richiestaCaricamento;
    if (completa && lista.childElementCount === 0) mostraStato("Caricamento consegne...", "loading");
    try {
        const data = document.getElementById("data").value;
        const parametri = new URLSearchParams();
        if (data) parametri.set("data", data);
        const chiave = chiaveVersioneOrdini();
        const versione = stato.versioni.get(chiave);
        if (!completa && Number.isSafeInteger(versione)) parametri.set("versione", String(versione));
        const query = parametri.toString();
        const url = `/api/consegne${query ? `?${query}` : ""}`;
        const risposta = await fetch(url, { cache: "no-store" });
        if (richiesta !== stato.richiestaCaricamento) return;
        if (!risposta.ok) throw new Error("Impossibile caricare le consegne.");
        const risultato = await risposta.json();
        if (richiesta !== stato.richiestaCaricamento) return;
        stato.versioni.set(chiave, risultato.versione);
        if (risultato.invariato) {
            document.getElementById("ultimo-aggiornamento").textContent = new Date().toLocaleTimeString("it-IT");
            mostraStato("");
            return;
        }
        stato.ordini = risultato.ordini;
        if (completa) stato.ultimoCaricamentoCompleto = Date.now();
        document.getElementById("ultimo-aggiornamento").textContent = new Date().toLocaleTimeString("it-IT");
        render();
        mostraStato("");
    } catch (errore) {
        mostraStato(errore.message, "errore");
    }
}

async function caricaMenu() {
    const risposta = await fetch("/api/menu", { cache: "no-store" });
    if (!risposta.ok) throw new Error("Impossibile caricare il menu.");
    stato.menu = await risposta.json();
}

function configuraAggiornamento() {
    if (stato.timer) clearInterval(stato.timer);
    stato.timer = null;
    if (document.visibilityState === "visible") {
        stato.timer = setInterval(aggiornaConsegneAutomaticamente, 15_000);
    }
}

async function avvia() {
    if (!await window.authReady) return;
    if (!window.currentAccount) return;
    await caricaConsegne();
    configuraAggiornamento();
    if (window.currentAccount.delivery !== true) {
        try {
            await caricaMenu();
            render();
        } catch (errore) {
            mostraStato(errore.message, "errore");
        }
    }
}

document.getElementById("aggiorna").addEventListener("click", caricaConsegne);
document.getElementById("filtro").addEventListener("input", render);
document.body.addEventListener("click", event => {
    const statusButton = event.target.closest("[data-stato-consegna]");
    if (statusButton && (lista.contains(statusButton) || dettagliOrdine.dialog.contains(statusButton))) {
        void aggiornaStatoConsegna(statusButton.dataset.numero, statusButton.dataset.statoConsegna);
        return;
    }
    const deleteButton = event.target.closest("[data-elimina]");
    if (deleteButton && (lista.contains(deleteButton) || dettagliOrdine.dialog.contains(deleteButton))) {
        void eliminaConsegna(deleteButton.dataset.elimina);
    }
});
document.getElementById("data").addEventListener("change", () => {
    void caricaConsegne();
});
document.getElementById("apri-riepilogo-consegne").addEventListener("click", () => {
    if (!document.getElementById("apri-riepilogo-consegne").disabled) dialogRiepilogo.showModal();
});
dialogRiepilogo.addEventListener("click", event => {
    if (event.target === dialogRiepilogo || event.target.closest("[data-chiudi-riepilogo]")) {
        dialogRiepilogo.close();
        return;
    }
    const riga = event.target.closest("[data-riepilogo-ordine]");
    if (!riga) return;
    const ordine = stato.ordini.find(elemento => String(elemento.numero) === riga.dataset.riepilogoOrdine);
    if (!ordine) return;
    dettagliOrdine.openOrder(ordine, riga, {
        canEdit: window.currentAccount.admin === true || window.currentAccount.staff === true,
        hideTotalForStaff: false,
        deliveryMode: true,
        isRider: window.currentAccount.delivery === true
            && window.currentAccount.admin !== true
            && window.currentAccount.staff !== true,
        menu: stato.menu
    });
});
dialogPagamento.addEventListener("click", event => {
    if (event.target === dialogPagamento) {
        chiudiSceltaPagamento(null);
        return;
    }
    const scelta = event.target.closest("[data-pagamento-consegna]");
    if (!scelta) return;
    const valore = scelta.dataset.pagamentoConsegna;
    chiudiSceltaPagamento(valore === "non_pagato" || valore === "pos" ? valore : null);
});
dialogPagamento.addEventListener("cancel", event => {
    event.preventDefault();
    chiudiSceltaPagamento(null);
});
dialogRiepilogo.addEventListener("cancel", event => {
    event.preventDefault();
    dialogRiepilogo.close();
});
document.addEventListener("civico7:online", () => {
    void caricaConsegne({ completa: true });
});
document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") caricaConsegne({ completa: true });
    configuraAggiornamento();
});
if (window.paymentUI) {
    window.paymentUI.bind(document.body, {
        canEdit: () => window.currentAccount?.admin === true || window.currentAccount?.staff === true,
        onUpdated: ordine => {
            const esistente = stato.ordini.find(elemento => String(elemento.numero) === String(ordine.numero));
            if (esistente) esistente.statoPagamento = ordine.statoPagamento;
            render();
            if (window.themeToast) window.themeToast(`Consegna #${ordine.numero}: ${ordine.statoPagamento === "pagato" ? "pagato" : "non pagato"}`);
        },
        onError: errore => mostraStato(errore.message, "errore")
    });
}
avvia();
