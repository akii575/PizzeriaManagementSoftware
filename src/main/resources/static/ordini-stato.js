// Stato condiviso, costanti, riferimenti DOM e integrazioni.
/* exported FORNO_LIMITE_PIZZE_ORA, FORNO_SOGLIA_AVVISO, NOTE_RIGA, aggiornaConteggioProdotti, aggiornatoAlleModifica, aggiungiMenuConvenzione, aggiungiNotaRapida, aggiungiProdotti, annullaModificaModale, anteprimaNota, barraConteggio, barraConto, barraTotale, bottoneCostoConsegna, bottoneIngredienti, bottoneRicerca, bozzaComanda, bozzaPronta, cacheClienti, cacheRicercaClientiIndirizzo, calcolaCaricoForno, calcolaCoperto, calcolaTavoliOccupati, campiConsegna, campoOrario, campoPagamentoConsegna, campoPagamentoRitiro, campoRitiro, campoTavolo, caricamentoModificaInCorso, chiaveIngredientiVisibili, clientiAbituali, clientiIndirizzoLista, clientiIndirizzoRisultati, composerMain, confermaIntestazione, confermaModale, confermaRighe, confermaSconti, confermaTotale, controllaLimiteRighe, convenzioneOrdine, copertoOrdine, costoConsegna, creaPagineProdotti */
/* exported creaPayloadComanda, creaStatoMoltiplicatore, datiObbligatoriMancanti, datiOrdineCompleti, deveChiudereIntestazione, erroreCaricamentoModifica, escapeHtml, etichetteCategorie, euro, extraAperto, extraConteggio, extraDettagli, extraDettagliProdotto, extraFatto, extraFreccia, extraIntestazione, extraLista, extraListaContenitore, extraPaginaIndicatore, extraPaginaPrecedente, extraPaginaSuccessiva, extraPaginazione, extraProdotto, extraRicerca, extraRicercaVuota, extraSenzaConteggio, fascettaBozza, fascettaBozzaTesto, filtraExtra, filtraProdotti, firmaBozzaRipristinata, firmaComandaVuota, firmaModificaOriginale, fornoApri, fornoAvviso, fornoChiudi, fornoDialog, fornoFasce, fornoIndicatore, fornoMessaggio, fornoTitolo, gestioneTavoli, iconeCliente, ignoraClickDopoTrascinamentoExtra, impostaRigaAttiva, impostaValoreControllo, indiciGruppoUguale */
/* exported ingredientiVisibili, inputIndirizzoConsegna, inputTelefonoConsegna, intestazione, intestazioneCompatta, intestazioneCompattaTesto, invia, isCoperto, leggiIngredientiVisibili, mediaGrigliaExtra, mediaPannelloExtra, mediaRiepilogoSheet, menuConvenzioneAggiungi, menuConvenzioneAnnulla, menuConvenzioneAvvisoProdotti, menuConvenzioneBibitaSelezionata, menuConvenzioneBibitaStep, menuConvenzioneBibite, menuConvenzioneDisponibilita, menuConvenzioneIndietro, menuConvenzioneModale, menuConvenzionePasso, menuConvenzionePassoLabel, menuConvenzionePizzaSelezionata, menuConvenzionePizzaStep, menuConvenzionePizze, menuConvenzioneRiepilogo, menuConvenzioneRiepilogoPrezzoPieno, menuConvenzioneRiepilogoTesto, menuConvenzioneTrigger, messaggio, nomeTavoloDaNumero, normalizzaNoteRiga, notaContiene, note, noteAperta, noteEditor, noteRapide, noteRiga */
/* exported noteRigaConteggio, noteRigaLista, noteToggle, numeroModifica, numeroModificaParametro, numeroPersone, numeroPersoneOriginale, numeroTavoloDaNome, numeroTavoloPersonalizzato, nuovaChiaveInvio, orario, orderDiscountRules, originiModifica, overflowRadicePrecedente, pagamentoConsegna, pagamentoModifica, pagamentoRitiro, paginaPrincipale, paginaRitornoModifica, parametriUrl, payloadOriginaleModifica, personePersonalizzate, personeSelettore, premiTastoMoltiplicatore, preparaRigheModifica, preparaRipetizione, prodotti, prodottiIndicatore, prodottiWrapper, prodottoCoperto, puoSalvareModifica, quantitaDaApplicare, quantitaProdotto, raggruppaRigheConMenu, ricercaInput, ricercaMessaggio, ricercaModale, ricercaMoltiplicatore, ricercaPagine, ricercaRisultati, ricercaTasti, ricercaWrapper, riepilogo, riepilogoConteggio, riepilogoIntestazione */
/* exported riepilogoSheet, riepilogoSheetAperto, riepilogoSheetApri, riepilogoSheetBackdrop, riepilogoSheetChiudi, riepilogoSheetHeader, riepilogoSheetLista, rimuoviProdotto, riprovaModifica, selettoreTipoOrdine, senzaIngredienti, senzaIngredientiLista, sezioneExtra, sezionePersone, sezioneTavoli, stato, statoMoltiplicatore, statoRigheMenuConvenzione, statoTavoliOccupati, statoTavoliOccupatiElement, tabsCategorie, tavoliGriglia, tavolo, tavoloPersonalizzato, testoMoltiplicatore, timerAvvisoForno, timerFascettaBozza, timerNascondiRiepilogoSheet, timerRicercaCliente, timerRicercaClientiIndirizzo, timerSalvataggioBozza, tipoOrdine, tipoOrdineCorrente, tipoOrdineOriginale, toggleExtra, toggleNotaRiga, toggleSenza, togliNotaRapida, tokenRicercaCliente, tokenRicercaClientiIndirizzo, trascinamentoChiusuraSheet, trascinamentoExtra, trascinamentoRiepilogo */
/* exported trovaComponibileSenzaIngredienti, versioneAvvisoForno, versioneBozzaScartata */
const stato = { categoria: "pizze", menu: [], extra: [], righe: [], rigaAttiva: null, chiaveInvio: nuovaChiaveInvio() };
// Una chiave per ogni bozza di comanda: se lo stesso invio arriva due volte
// (doppio tocco o rete instabile) il server restituisce l'ordine gia' creato.
function nuovaChiaveInvio() {
    const cryptoApi = globalThis.crypto;
    if (cryptoApi && typeof cryptoApi.randomUUID === "function") return cryptoApi.randomUUID();
    const hex = Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join("");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20)}`;
}
const statoTavoliOccupati = {
    ordini: new Map(),
    ordiniForno: [],
    erroreForno: "",
    versione: null,
    data: "",
    caricato: false,
    richiesta: 0,
    timer: null
};
const parametriUrl = new URLSearchParams(window.location.search);
const numeroModificaParametro = parametriUrl.get("modifica") || "";
const numeroModifica = /^\d+$/.test(numeroModificaParametro)
    && Number.isSafeInteger(Number(numeroModificaParametro))
    && Number(numeroModificaParametro) > 0
    ? Number(numeroModificaParametro)
    : null;
const originiModifica = new Set(["gestionale", "consegne", "tavoli", "ritiri", "banco"]);
const paginaRitornoModifica = originiModifica.has(parametriUrl.get("da"))
    ? `/${parametriUrl.get("da")}.html`
    : "/gestionale.html";
let payloadOriginaleModifica = null;
let caricamentoModificaInCorso = false;
let erroreCaricamentoModifica = false;
let aggiornatoAlleModifica = null;
let bozzaPronta = false;
let firmaBozzaRipristinata = null;
let firmaComandaVuota = null;
let firmaModificaOriginale = null;
let versioneBozzaScartata = false;
let timerSalvataggioBozza = 0;
let timerFascettaBozza = 0;
let tipoOrdineOriginale = null;
let numeroPersoneOriginale = null;
let copertoOrdine = null;
let pagamentoModifica = "";
let convenzioneOrdine = null;
const prodotti = document.getElementById("prodotti");
const riepilogo = document.getElementById("riepilogo-items");
const riepilogoConteggio = document.getElementById("riepilogo-conteggio");
const barraTotale = document.getElementById("barra-totale");
const barraConteggio = document.getElementById("barra-conteggio");
const riepilogoSheetBackdrop = document.getElementById("riepilogo-sheet-backdrop");
const riepilogoSheet = document.getElementById("riepilogo-sheet");
const riepilogoSheetHeader = document.querySelector(".riepilogo-sheet-header");
const riepilogoSheetChiudi = document.getElementById("riepilogo-sheet-chiudi");
const riepilogoSheetLista = document.getElementById("riepilogo-sheet-items");
const mediaRiepilogoSheet = window.matchMedia("(max-width: 1023px) and (orientation: portrait)");
const barraConto = document.querySelector(".barra-conto");
const riepilogoSheetApri = document.querySelector(".barra-conto-dettagli");
let riepilogoSheetAperto = false;
let trascinamentoRiepilogo = null;
let trascinamentoChiusuraSheet = null;
let timerNascondiRiepilogoSheet = 0;
let overflowRadicePrecedente = null;
let menuConvenzionePasso = 1;
let menuConvenzionePizzaSelezionata = null;
let menuConvenzioneBibitaSelezionata = null;
const messaggio = document.getElementById("messaggio");
const fascettaBozza = document.getElementById("bozza-ripristinata");
const fascettaBozzaTesto = document.getElementById("bozza-ripristinata-testo");
const bozzaComanda = window.bozzaComanda;
const riprovaModifica = document.getElementById("riprova-modifica");
const invia = document.getElementById("btn-invia");
const sezioneExtra = document.getElementById("extra-section");
const menuConvenzioneAvvisoProdotti = document.getElementById("menu-convenzione-avviso-prodotti");
const extraLista = document.getElementById("extra-lista");
const extraListaContenitore = document.getElementById("extra-lista-contenitore");
const extraPaginazione = document.getElementById("extra-paginazione");
const extraPaginaPrecedente = document.getElementById("extra-pagina-precedente");
const extraPaginaIndicatore = document.getElementById("extra-pagina-indicatore");
const extraPaginaSuccessiva = document.getElementById("extra-pagina-successiva");
const extraIntestazione = document.getElementById("extra-intestazione");
const extraProdotto = document.getElementById("extra-prodotto");
const extraSenzaConteggio = document.getElementById("extra-senza-conteggio");
const extraConteggio = document.getElementById("extra-conteggio");
const extraRicerca = document.getElementById("extra-ricerca");
const extraRicercaVuota = document.getElementById("extra-ricerca-vuota");
const noteRigaConteggio = document.getElementById("note-riga-conteggio");
const extraFreccia = document.getElementById("extra-freccia");
const extraDettagli = document.getElementById("extra-dettagli");
const extraDettagliProdotto = document.getElementById("extra-dettagli-prodotto");
const senzaIngredienti = document.getElementById("senza-ingredienti");
const senzaIngredientiLista = document.getElementById("senza-ingredienti-lista");
const noteRiga = document.getElementById("note-riga");
const noteRigaLista = document.getElementById("note-riga-lista");
const mediaGrigliaExtra = window.matchMedia("(max-width: 699px)");
const mediaPannelloExtra = window.matchMedia("(min-width: 800px)");
const prodottiWrapper = document.querySelector(".prodotti-wrapper");
const prodottiIndicatore = document.getElementById("prodotti-indicatore");
const extraFatto = document.getElementById("extra-fatto");
let extraAperto = false;
let prodottoCoperto = null;
const tipoOrdine = document.getElementById("tipo-ordine");
const campoTavolo = document.getElementById("campo-tavolo");
const tavolo = document.getElementById("tavolo");
const tavoloPersonalizzato = document.getElementById("tavolo-personalizzato");
const numeroTavoloPersonalizzato = document.getElementById("numero-tavolo-personalizzato");
const numeroPersone = document.getElementById("numero-persone");
const selettoreTipoOrdine = document.getElementById("selettore-tipo-ordine");
const tavoliGriglia = document.getElementById("tavoli-griglia");
const personeSelettore = document.getElementById("persone-selettore");
const personePersonalizzate = document.getElementById("persone-personalizzate");
const sezioneTavoli = document.getElementById("sezione-tavoli");
const statoTavoliOccupatiElement = document.getElementById("stato-tavoli-occupati");
const sezionePersone = document.getElementById("sezione-persone");
const intestazione = document.querySelector(".composer-main > .tavolo-input");
const intestazioneCompatta = document.getElementById("intestazione-compatta");
const intestazioneCompattaTesto = document.getElementById("intestazione-compatta-testo");
const noteToggle = document.getElementById("note-toggle");
const noteRapide = document.getElementById("note-rapide");
const noteEditor = document.getElementById("note-editor");
const note = document.getElementById("note");
const composerMain = document.querySelector(".composer-main");
let noteAperta = false;
const campoRitiro = document.getElementById("campo-ritiro");
const campiConsegna = document.getElementById("campi-consegna");
const inputIndirizzoConsegna = document.getElementById("indirizzo-consegna");
const inputTelefonoConsegna = document.getElementById("telefono-consegna");
const clientiIndirizzoRisultati = document.getElementById("clienti-indirizzo-risultati");
const clientiIndirizzoLista = document.getElementById("clienti-indirizzo-lista");
const campoOrario = document.getElementById("campo-orario");
const orario = document.getElementById("orario");
const fornoApri = document.getElementById("forno-apri");
const fornoIndicatore = document.getElementById("forno-indicatore");
const fornoDialog = document.getElementById("forno-dialog");
const fornoTitolo = document.getElementById("forno-titolo");
const fornoChiudi = document.getElementById("forno-chiudi");
const fornoMessaggio = document.getElementById("forno-messaggio");
const fornoFasce = document.getElementById("forno-fasce");
const fornoAvviso = document.getElementById("forno-avviso");
const campoPagamentoRitiro = document.getElementById("campo-pagamento-ritiro");
const campoPagamentoConsegna = document.getElementById("campo-pagamento-consegna");
const pagamentoRitiro = document.getElementById("pagamento-ritiro");
const pagamentoConsegna = document.getElementById("pagamento-consegna");
const confermaModale = document.getElementById("conferma-modale");
const annullaModificaModale = document.getElementById("annulla-modifica-modale");
const confermaIntestazione = document.getElementById("conferma-intestazione");
const confermaRighe = document.getElementById("conferma-righe");
const confermaTotale = document.getElementById("conferma-totale");
const confermaSconti = document.getElementById("conferma-sconti");
const menuConvenzioneModale = document.getElementById("menu-convenzione-modale");
const menuConvenzionePassoLabel = document.getElementById("menu-convenzione-passo-label");
const menuConvenzioneDisponibilita = document.getElementById("menu-convenzione-disponibilita");
const menuConvenzionePizzaStep = document.getElementById("menu-convenzione-pizza-step");
const menuConvenzionePizze = document.getElementById("menu-convenzione-pizze");
const menuConvenzioneBibitaStep = document.getElementById("menu-convenzione-bibita-step");
const menuConvenzioneBibite = document.getElementById("menu-convenzione-bibite");
const menuConvenzioneRiepilogo = document.getElementById("menu-convenzione-riepilogo");
const menuConvenzioneRiepilogoTesto = document.getElementById("menu-convenzione-riepilogo-testo");
const menuConvenzioneRiepilogoPrezzoPieno = document.getElementById("menu-convenzione-riepilogo-prezzo-pieno");
const menuConvenzioneIndietro = document.getElementById("menu-convenzione-indietro");
const menuConvenzioneAggiungi = document.getElementById("menu-convenzione-aggiungi");
const menuConvenzioneAnnulla = document.getElementById("menu-convenzione-annulla");
const bottoneCostoConsegna = document.getElementById("btn-costo-consegna");
const bottoneRicerca = document.getElementById("btn-ricerca");
const bottoneIngredienti = document.getElementById("btn-ingredienti");
const ricercaModale = document.getElementById("ricerca-modale");
const ricercaInput = document.getElementById("ricerca-input");
const ricercaRisultati = document.getElementById("ricerca-risultati");
const ricercaWrapper = ricercaRisultati.parentElement;
const ricercaPagine = document.getElementById("ricerca-pagine");
const ricercaTasti = document.getElementById("ricerca-tasti");
const ricercaMoltiplicatore = document.getElementById("ricerca-moltiplicatore");
const ricercaMessaggio = document.getElementById("ricerca-messaggio");
const paginaPrincipale = document.querySelector("main");
const euro = new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" });
const { escapeHtml } = window.htmlUtils;
const orderDiscountRules = window.orderDiscounts;
const {
    NOTE_RIGA,
    filtraProdotti,
    creaPagineProdotti,
    filtraExtra,
    trovaComponibileSenzaIngredienti,
    isCoperto,
    calcolaCoperto,
    preparaRigheModifica,
    creaPayloadComanda,
    puoSalvareModifica,
    aggiungiProdotti,
    aggiungiMenuConvenzione,
    quantitaProdotto,
    preparaRipetizione,
    impostaRigaAttiva,
    indiciGruppoUguale,
    raggruppaRigheConMenu,
    rimuoviProdotto,
    statoRigheMenuConvenzione,
    toggleExtra,
    toggleSenza,
    toggleNotaRiga,
    normalizzaNoteRiga,
    creaStatoMoltiplicatore,
    premiTastoMoltiplicatore,
    quantitaDaApplicare,
    testoMoltiplicatore,
    aggiornaConteggioProdotti,
    controllaLimiteRighe,
    impostaValoreControllo,
    nomeTavoloDaNumero,
    numeroTavoloDaNome,
    calcolaTavoliOccupati,
    calcolaCaricoForno,
    FORNO_LIMITE_PIZZE_ORA,
    FORNO_SOGLIA_AVVISO,
    datiObbligatoriMancanti,
    datiOrdineCompleti,
    deveChiudereIntestazione,
    riepilogoIntestazione,
    anteprimaNota,
    aggiungiNotaRapida,
    togliNotaRapida,
    notaContiene
} = window.prodottiUI;
const clientiAbituali = window.prodottiUI.creaGestoreSuggerimentiClienti();
const gestioneTavoli = window.prodottiUI.creaGestoreTavoli();
let etichetteCategorie = Object.fromEntries(
    [...document.querySelectorAll(".tab[data-tab]")].map(tab => [tab.dataset.tab, tab.textContent.trim()])
);
const tabsCategorie = document.querySelector(".tab-container");
let costoConsegna = 0;
const chiaveIngredientiVisibili = "civico7-ordini-ingredienti-visibili";
let ingredientiVisibili = leggiIngredientiVisibili();
let statoMoltiplicatore = creaStatoMoltiplicatore();
let trascinamentoExtra = null;
let ignoraClickDopoTrascinamentoExtra = false;
const cacheClienti = new Map();
let timerRicercaCliente = 0;
let tokenRicercaCliente = 0;
let timerAvvisoForno = 0;
let versioneAvvisoForno = 0;
const cacheRicercaClientiIndirizzo = new Map();
let timerRicercaClientiIndirizzo = 0;
let tokenRicercaClientiIndirizzo = 0;
let tipoOrdineCorrente = tipoOrdine.value;
const iconeCliente = {
    pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    stella: '<path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.4l6.1-.9L12 3Z" fill="currentColor" stroke="none"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    orologio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    refresh: '<path d="M20 7v5h-5"/><path d="M4 17v-5h5"/><path d="M5.5 9A7 7 0 0 1 18 6l2 2M4 16l2 2a7 7 0 0 0 12.5-3"/>',
    chiudi: '<path d="m6 6 12 12M18 6 6 18"/>',
    chevron: '<path d="m9 18 6-6-6-6"/>'
};
let menuConvenzioneTrigger = null;
function leggiIngredientiVisibili() {
    try {
        return window.localStorage.getItem(chiaveIngredientiVisibili) !== "false";
    } catch {
        return true;
    }
}