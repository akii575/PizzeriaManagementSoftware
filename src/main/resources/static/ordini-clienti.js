// Ordini: clienti abituali, ricerca per indirizzo e ripetizione.
/* global aggiungiProdotti:readonly, cacheClienti:readonly, cacheRicercaClientiIndirizzo:readonly, calcolaCaricoForno:readonly, clientiAbituali:readonly, clientiIndirizzoLista:readonly, clientiIndirizzoRisultati:readonly, dataOdiernaRoma:readonly, iconeCliente:readonly, inputIndirizzoConsegna:readonly, inputTelefonoConsegna:readonly, mostraMessaggio:readonly, nomiExtra:readonly, notificaPizzaAggiunta:readonly, numeroModifica:readonly, orario:readonly, preparaRipetizione:readonly, renderRiepilogo:readonly, stato:readonly, timerRicercaCliente:writable, timerRicercaClientiIndirizzo:writable, tipoOrdine:readonly, tokenRicercaCliente:writable, tokenRicercaClientiIndirizzo:writable */
/* exported aggiornaCacheClienteDopoInvio, aggiornaRicercaClienteAbituale, aggiornaRicercaClientiIndirizzo, aggiungiIndirizzoEvidenziato, aggiungiProdotti, cacheClienti, cacheRicercaClientiIndirizzo, calcolaCaricoForno, cercaClienteAbituale, cercaClientiPerIndirizzo, chiudiRisultatiClientiIndirizzo, clientiAbituali, clientiIndirizzoLista, clientiIndirizzoRisultati, creaIconaCliente, dataOdiernaRoma, datiUltimoOrdine, formattaTelefonoCliente, iconeCliente, inputIndirizzoConsegna, inputTelefonoConsegna, mostraClienteAbituale, mostraMessaggio, mostraRisultatiClientiIndirizzo, nomiExtra, normalizzaTelefonoCliente, notificaPizzaAggiunta, numeroModifica, orario, preparaRipetizione, renderRiepilogo, ripetiUltimoOrdine, selezionaClienteDaIndirizzo, stato, timerRicercaCliente, timerRicercaClientiIndirizzo, tipoOrdine, tokenRicercaCliente */
/* exported tokenRicercaClientiIndirizzo */


function normalizzaTelefonoCliente(valore) {
    if (typeof valore !== "string") return null;
    const cifre = valore.trim().replace(/^(?:\+39|0039)/, "").replace(/\D/g, "");
    return cifre.length >= 9 ? cifre : null;
}

function creaIconaCliente(nome, dimensione = 18) {
    const icona = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icona.setAttribute("viewBox", "0 0 24 24");
    icona.setAttribute("width", String(dimensione));
    icona.setAttribute("height", String(dimensione));
    icona.setAttribute("aria-hidden", "true");
    icona.setAttribute("focusable", "false");
    icona.setAttribute("fill", "none");
    icona.setAttribute("stroke", "currentColor");
    icona.setAttribute("stroke-width", "1.8");
    icona.setAttribute("stroke-linecap", "round");
    icona.setAttribute("stroke-linejoin", "round");
    icona.innerHTML = iconeCliente[nome];
    return icona;
}

function datiUltimoOrdine(ultimoOrdine) {
    if (!ultimoOrdine || !Array.isArray(ultimoOrdine.righe)) return null;
    const data = new Date(ultimoOrdine.data);
    const dataBreve = Number.isNaN(data.getTime())
        ? ""
        : new Intl.DateTimeFormat("it-IT", {
            day: "2-digit",
            month: "2-digit",
            timeZone: "Europe/Rome"
        }).format(data);
    const righe = ultimoOrdine.righe.map(riga => {
        const extra = Array.isArray(riga.extra) && riga.extra.length
            ? ` + ${riga.extra.join(", ")}`
            : "";
        return `${riga.quantita}× ${riga.prodotto}${extra}`;
    });
    return { dataBreve, righe };
}

function mostraClienteAbituale(container, cliente, tipo, numero, forzaVisibilita = false) {
    container.replaceChildren();
    container.hidden = !cliente?.trovato
        || (!forzaVisibilita && !clientiAbituali.visibile(numero, cliente?.trovato));
    if (container.hidden) return;

    const intestazione = document.createElement("div");
    intestazione.className = "cliente-abituale-intestazione";
    const distintivo = document.createElement("span");
    distintivo.className = "cliente-abituale-distintivo";
    distintivo.appendChild(creaIconaCliente("stella"));
    intestazione.appendChild(distintivo);

    const titolo = document.createElement("strong");
    titolo.className = "cliente-abituale-titolo";
    titolo.textContent = "Cliente abituale";
    intestazione.appendChild(titolo);

    const conteggio = document.createElement("span");
    conteggio.className = "cliente-abituale-conteggio";
    conteggio.textContent = window.prodottiUI.etichettaOrdiniCliente(cliente.ordiniTotali);
    intestazione.appendChild(conteggio);
    container.appendChild(intestazione);

    const chiudi = document.createElement("button");
    chiudi.type = "button";
    chiudi.className = "cliente-abituale-chiudi";
    chiudi.setAttribute("aria-label", "Chiudi suggerimento cliente");
    chiudi.appendChild(creaIconaCliente("chiudi"));
    chiudi.addEventListener("click", () => clientiAbituali.chiudi(container, numero));
    container.appendChild(chiudi);

    const valore = tipo === "consegna" ? cliente.indirizzo : cliente.nome;
    const campo = document.getElementById(tipo === "consegna" ? "indirizzo-consegna" : "cliente-ritiro");
    if (valore) {
        const dettaglio = document.createElement("div");
        dettaglio.className = "cliente-abituale-dettaglio";
        const testo = document.createElement("span");
        testo.className = "cliente-abituale-valore";
        testo.appendChild(creaIconaCliente("pin"));
        const testoValore = document.createElement("span");
        testoValore.textContent = valore;
        testo.appendChild(testoValore);
        dettaglio.appendChild(testo);
        if (!campo.value.trim()) {
            campo.value = valore;
        }
        if (campo.value.trim() === valore.trim()) {
            const statoInserimento = document.createElement("span");
            statoInserimento.className = "cliente-abituale-stato";
            statoInserimento.appendChild(creaIconaCliente("check", 16));
            statoInserimento.append("Inserito");
            dettaglio.appendChild(statoInserimento);
        } else {
            const usa = document.createElement("button");
            usa.type = "button";
            usa.className = "cliente-abituale-usa";
            usa.textContent = tipo === "consegna" ? "Usa indirizzo" : "Usa nome";
            usa.addEventListener("click", () => {
                campo.value = valore;
                const statoInserimento = document.createElement("span");
                statoInserimento.className = "cliente-abituale-stato";
                statoInserimento.appendChild(creaIconaCliente("check", 16));
                statoInserimento.append("Inserito");
                usa.replaceWith(statoInserimento);
            });
            dettaglio.appendChild(usa);
        }
        container.appendChild(dettaglio);
    }

    const ultimoOrdine = datiUltimoOrdine(cliente.ultimoOrdine);
    if (!ultimoOrdine || !ultimoOrdine.righe.length) return;
    const riepilogoOrdine = document.createElement("div");
    riepilogoOrdine.className = "cliente-abituale-ultimo-ordine";
    const intestazioneOrdine = document.createElement("div");
    intestazioneOrdine.className = "cliente-abituale-ultimo-titolo";
    intestazioneOrdine.appendChild(creaIconaCliente("orologio", 16));
    intestazioneOrdine.append(
        `Ultimo ordine${ultimoOrdine.dataBreve ? ` · ${ultimoOrdine.dataBreve}` : ""}`
    );
    riepilogoOrdine.appendChild(intestazioneOrdine);
    const righeOrdine = document.createElement("div");
    righeOrdine.className = "cliente-abituale-righe";
    for (const riga of ultimoOrdine.righe) {
        const chip = document.createElement("span");
        chip.className = "cliente-abituale-riga";
        chip.textContent = riga;
        righeOrdine.appendChild(chip);
    }
    riepilogoOrdine.appendChild(righeOrdine);
    container.appendChild(riepilogoOrdine);
    const ripeti = document.createElement("button");
    ripeti.type = "button";
    ripeti.className = "cliente-abituale-ripeti";
    ripeti.appendChild(creaIconaCliente("refresh"));
    ripeti.append("Ripeti ultimo ordine");
    ripeti.addEventListener("click", () => ripetiUltimoOrdine(cliente.ultimoOrdine));
    container.appendChild(ripeti);
}

function chiudiRisultatiClientiIndirizzo() {
    window.clearTimeout(timerRicercaClientiIndirizzo);
    tokenRicercaClientiIndirizzo++;
    clientiIndirizzoRisultati.hidden = true;
    clientiIndirizzoLista.replaceChildren();
}

function aggiungiIndirizzoEvidenziato(elemento, indirizzo) {
    const query = window.prodottiUI.normalizza(inputIndirizzoConsegna.value);
    if (!query || !window.prodottiUI.normalizza(indirizzo).startsWith(query)) {
        elemento.textContent = indirizzo;
        return;
    }

    let fine = 0;
    for (let indice = 0; indice < indirizzo.length;) {
        indice += String.fromCodePoint(indirizzo.codePointAt(indice)).length;
        const prefisso = window.prodottiUI.normalizza(indirizzo.slice(0, indice));
        if (prefisso === query) {
            fine = indice;
            break;
        }
        if (!query.startsWith(prefisso)) break;
    }
    if (!fine) {
        elemento.textContent = indirizzo;
        return;
    }

    const evidenziato = document.createElement("strong");
    evidenziato.textContent = indirizzo.slice(0, fine);
    elemento.append(evidenziato, document.createTextNode(indirizzo.slice(fine)));
}

function formattaTelefonoCliente(telefono) {
    const cifre = String(telefono || "").replace(/\D/g, "");
    if (cifre.length === 10) return `${cifre.slice(0, 3)} ${cifre.slice(3, 6)} ${cifre.slice(6)}`;
    return cifre.replace(/(\d{3})(?=\d)/g, "$1 ");
}

function mostraRisultatiClientiIndirizzo(clienti) {
    clientiIndirizzoLista.replaceChildren();
    for (const cliente of clienti.slice(0, 5)) {
        const risultato = document.createElement("button");
        risultato.type = "button";
        risultato.setAttribute("role", "option");
        risultato.className = "clienti-indirizzo-risultato";
        const iconaIndirizzo = document.createElement("span");
        iconaIndirizzo.className = "clienti-indirizzo-pin";
        iconaIndirizzo.appendChild(creaIconaCliente("pin"));
        risultato.appendChild(iconaIndirizzo);

        const testo = document.createElement("span");
        testo.className = "clienti-indirizzo-testo";
        const indirizzo = document.createElement("span");
        indirizzo.className = "clienti-indirizzo-via";
        aggiungiIndirizzoEvidenziato(indirizzo, cliente.indirizzo);
        testo.appendChild(indirizzo);
        const dettagli = document.createElement("span");
        dettagli.className = "clienti-indirizzo-dettagli";
        dettagli.textContent = `${formattaTelefonoCliente(cliente.telefono)} · ${window.prodottiUI.etichettaOrdiniCliente(cliente.ordiniTotali)}`;
        testo.appendChild(dettagli);
        risultato.appendChild(testo);

        const chevron = document.createElement("span");
        chevron.className = "clienti-indirizzo-chevron";
        chevron.appendChild(creaIconaCliente("chevron"));
        risultato.appendChild(chevron);
        risultato.addEventListener("pointerdown", evento => evento.preventDefault());
        risultato.addEventListener("click", () => selezionaClienteDaIndirizzo(cliente));
        clientiIndirizzoLista.appendChild(risultato);
    }
    clientiIndirizzoRisultati.hidden = clientiIndirizzoLista.childElementCount === 0;
}

function selezionaClienteDaIndirizzo(cliente) {
    chiudiRisultatiClientiIndirizzo();
    if (tipoOrdine.value !== "consegna") return;

    const telefono = String(cliente.telefono || "");
    if (!telefono) return;
    const clienteTrovato = { ...cliente, trovato: true };
    window.clearTimeout(timerRicercaCliente);
    tokenRicercaCliente++;
    cacheClienti.set(telefono, Promise.resolve(clienteTrovato));
    window.prodottiUI.applicaClienteIndirizzo(
        clienteTrovato,
        { telefono: inputTelefonoConsegna, indirizzo: inputIndirizzoConsegna },
        dati => mostraClienteAbituale(
            document.getElementById("cliente-abituale-consegna"),
            dati,
            "consegna",
            telefono,
            true
        )
    );
}

async function cercaClientiPerIndirizzo(indirizzo, token) {
    let richiesta = cacheRicercaClientiIndirizzo.get(indirizzo);
    if (!richiesta) {
        richiesta = fetch(`/api/clienti?indirizzo=${encodeURIComponent(indirizzo)}`)
            .then(async risposta => {
                const dati = await risposta.json();
                if (!risposta.ok) throw new Error(dati.errore || "Ricerca cliente non riuscita.");
                return Array.isArray(dati.risultati) ? dati.risultati : [];
            })
            .catch(errore => {
                cacheRicercaClientiIndirizzo.delete(indirizzo);
                throw errore;
            });
        cacheRicercaClientiIndirizzo.set(indirizzo, richiesta);
    }
    try {
        const clienti = await richiesta;
        if (token !== tokenRicercaClientiIndirizzo
                || tipoOrdine.value !== "consegna"
                || window.prodottiUI.normalizza(inputIndirizzoConsegna.value) !== indirizzo) return;
        mostraRisultatiClientiIndirizzo(clienti);
    } catch {
        // La ricerca dell'indirizzo non deve interrompere l'inserimento dell'ordine.
    }
}

function aggiornaRicercaClientiIndirizzo() {
    chiudiRisultatiClientiIndirizzo();
    if (tipoOrdine.value !== "consegna") return;
    const indirizzo = window.prodottiUI.normalizza(inputIndirizzoConsegna.value);
    if (indirizzo.length < 3) return;
    const token = tokenRicercaClientiIndirizzo;
    timerRicercaClientiIndirizzo = window.setTimeout(
        () => cercaClientiPerIndirizzo(indirizzo, token),
        300
    );
}

async function cercaClienteAbituale(tipo, numero, token) {
    if (!clientiAbituali.visibile(numero, true)) return;
    let richiesta = cacheClienti.get(numero);
    if (!richiesta) {
        richiesta = fetch(`/api/clienti?telefono=${encodeURIComponent(numero)}`)
            .then(async risposta => {
                const dati = await risposta.json();
                if (!risposta.ok) throw new Error(dati.errore || "Ricerca cliente non riuscita.");
                return dati;
            })
            .catch(errore => {
                cacheClienti.delete(numero);
                throw errore;
            });
        cacheClienti.set(numero, richiesta);
    }
    try {
        const cliente = await richiesta;
        const input = document.getElementById(tipo === "consegna" ? "telefono-consegna" : "telefono-ritiro");
        if (token !== tokenRicercaCliente
                || tipoOrdine.value !== tipo
                || normalizzaTelefonoCliente(input.value) !== numero) return;
        mostraClienteAbituale(
            document.getElementById(tipo === "consegna" ? "cliente-abituale-consegna" : "cliente-abituale-ritiro"),
            cliente,
            tipo,
            numero
        );
    } catch {
        // La ricerca del cliente non deve interrompere l'inserimento dell'ordine.
    }
}

async function aggiornaCacheClienteDopoInvio(ordine, rispostaOrdine) {
    const tipo = ordine.tipo;
    const telefono = normalizzaTelefonoCliente(
        tipo === "consegna" ? ordine.telefonoConsegna : ordine.telefonoRitiro
    );
    if (!telefono || !cacheClienti.has(telefono)) return;
    try {
        const precedente = await cacheClienti.get(telefono);
        const raggruppate = new Map();
        for (const riga of ordine.righe) {
            const extra = nomiExtra(riga.extra);
            const senza = Array.isArray(riga.senza) ? riga.senza : [];
            const note = Array.isArray(riga.note) ? riga.note : [];
            const chiave = JSON.stringify([
                riga.prodotto,
                [...extra].sort((a, b) => a.localeCompare(b, "it-IT")),
                [...senza].sort((a, b) => a.localeCompare(b, "it-IT")),
                [...note].sort((a, b) => a.localeCompare(b, "it-IT"))
            ]);
            const corrente = raggruppate.get(chiave);
            if (corrente) corrente.quantita++;
            else if (raggruppate.size < 30) {
                raggruppate.set(chiave, { prodotto: riga.prodotto, quantita: 1, extra, senza, note });
            }
        }
        cacheClienti.set(telefono, Promise.resolve({
            trovato: true,
            indirizzo: tipo === "consegna" ? ordine.indirizzoConsegna : precedente.indirizzo || "",
            nome: tipo === "ritiro" ? ordine.tavoloOCliente : precedente.nome || "",
            ultimoOrdine: {
                data: rispostaOrdine.dataOra,
                tipo,
                righe: [...raggruppate.values()]
            },
            ordiniTotali: precedente.trovato
                ? (Number.isSafeInteger(precedente.ordiniTotali) ? precedente.ordiniTotali : 0) + 1
                : 1
        }));
    } catch {
        cacheClienti.delete(telefono);
    }
}

function aggiornaRicercaClienteAbituale() {
    window.clearTimeout(timerRicercaCliente);
    for (const id of ["cliente-abituale-consegna", "cliente-abituale-ritiro"]) {
        const container = document.getElementById(id);
        container.hidden = true;
        container.replaceChildren();
    }
    tokenRicercaCliente++;
    const tipo = tipoOrdine.value;
    if (numeroModifica) return;
    if (!["consegna", "ritiro"].includes(tipo)) return;
    const input = document.getElementById(tipo === "consegna" ? "telefono-consegna" : "telefono-ritiro");
    const numero = normalizzaTelefonoCliente(input.value);
    if (!numero || !clientiAbituali.visibile(numero, true)) return;
    const token = tokenRicercaCliente;
    timerRicercaCliente = window.setTimeout(() => cercaClienteAbituale(tipo, numero, token), 400);
}

function ripetiUltimoOrdine(ultimoOrdine) {
    const risultato = preparaRipetizione(
        ultimoOrdine,
        stato.menu,
        stato.extra,
        Math.max(0, 100 - stato.righe.length)
    );
    for (const voce of risultato.righe) {
        const aggiunta = aggiungiProdotti(stato.righe, stato.rigaAttiva, voce.prodotto);
        stato.righe = aggiunta.righe;
        stato.rigaAttiva = aggiunta.rigaAttiva;
        stato.righe[stato.righe.length - 1].extra = voce.extra;
        stato.righe[stato.righe.length - 1].senza = voce.senza;
        stato.righe[stato.righe.length - 1].note = voce.note;
    }
    renderRiepilogo();
    const pizzaAggiunta = risultato.righe.find(voce => {
        const carico = calcolaCaricoForno({
            menu: stato.menu,
            tipo: tipoOrdine.value,
            orario: orario.value,
            righeCorrenti: [{
                prodotto: voce.prodotto.nome,
                categoria: voce.prodotto.categoria,
                categoriaNome: voce.prodotto.categoriaNome
            }],
            dataServizio: dataOdiernaRoma()
        });
        return carico.pizzeComanda > 0;
    });
    if (pizzaAggiunta) notificaPizzaAggiunta(pizzaAggiunta.prodotto);
    const messaggi = [];
    if (risultato.nonDisponibili.length) {
        messaggi.push(`Non disponibili: ${risultato.nonDisponibili.join(", ")}`);
    }
    if (risultato.limiteRaggiunto) messaggi.push("Limite di 100 prodotti raggiunto.");
    if (messaggi.length) mostraMessaggio(messaggi.join(" · "), "errore");
    else if (risultato.righe.length) mostraMessaggio("Ultimo ordine aggiunto al riepilogo.", "successo");
}