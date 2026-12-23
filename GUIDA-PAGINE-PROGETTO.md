# Creare la pagina di un progetto personale

Le regole ricavate dalle pagine di Paddly e Telemetria, comprese le correzioni fatte strada facendo. Valgono per ogni nuovo progetto.

## Che cosa si consegna

| Pezzo | Dove |
| --- | --- |
| Pagina inglese e italiana | `public/<nome>/index.html`, `public/it/<nome>/index.html` |
| Stile, script, caratteri, immagini | `public/<nome>/page.css`, `page.js`, `fonts/`, `media/` |
| Anteprima per i social, 1200×630 | `public/<nome>/share.jpg` |
| Icona del cerchio nella home | `public/stories/<nome>-icon.svg` |
| Storia, scheda e voce nel CV | `sideProjects.items` in `cv-it.json` e `cv-en.json` (campi spiegati in `GUIDA-CONTENUTI.md`) |

Le due lingue escono dallo stesso modello, con le stesse chiavi: se ne manca una, la costruzione si ferma.

## 1. Prima i fatti

- Si parte dal codice e dai documenti del progetto. Ogni numero nella pagina deve avere un'origine lì.
- Non si inventano utenti, voti, citazioni o risultati. Se un fatto manca, si chiede a Valerio.
- Il motivo per cui il progetto esiste lo racconta Valerio in prima persona, con parole sue.
- I limiti si dicono: beta privata, accesso su invito, dati simulati.
- Il codice è privato: niente link al repository. Dal CV si va solo alla pagina del progetto.

## 2. Un'idea che appartiene al progetto

- Ogni pagina ha un'idea sua, presa dall'argomento. Paddly è rossa, obliqua e parla di punti; Telemetria è carta tecnica con due tracciati di frenata.
- Colori, caratteri e logo sono quelli dell'app vera. Le pagine devono sembrare prodotti diversi dello stesso autore.
- Uno o due momenti forti per pagina. Il resto sta fermo e si legge.
- Da evitare: pagina quasi nera con un solo accento, schede tutte uguali, testo a sinistra e immagine a destra ripetuto, etichette in maiuscolo, una parola colorata nel titolo, sfumature decorative.

## 3. Si presenta l'app

- La pagina mostra che cosa fa l'app. Niente giochi o prove di abilità per chi visita.
- La prima schermata dice che cos'è, per chi e come funziona, anche a chi non conosce l'argomento.
- Un grafico si capisce senza aiuto: prima la frase che spiega, poi il disegno. Un cambio improvviso va spiegato sul punto in cui avviene.
- I conti degli esempi si calcolano con le regole vere dell'app, durante la costruzione della pagina.
- I dati di prova si dichiarano una volta, vicino alle schermate.

## 4. Schermate

- Sono schermate vere, fatte su una copia locale dell'app con persone e dati inventati. Mai dati reali, mai la produzione.
- Si mostrano intere, con le loro proporzioni: niente tagli, niente schermate una sopra l'altra, niente dissolvenze tra due schermate.
- Formato WebP, larghezza doppia rispetto a quella mostrata, testo alternativo che dice che cosa si vede.

## 5. Movimento

- CSS nativo, legato allo scorrimento dove serve (`animation-timeline`), dentro `@supports`. Senza supporto si vede lo stato finale.
- Si animano solo posizione, scala, opacità, ritaglio e tratto. Ogni movimento spiega qualcosa.
- Al massimo una scena bloccata sullo schermo, sotto i 2,5 schermi di scorrimento. Sul telefono la scena resta, ridisegnata in verticale: non diventa una lista.
- Con "riduci movimento" tutto è fermo e completo. Le animazioni infinite oltre 5 secondi hanno un pulsante di pausa, oppure non ci sono.
- JavaScript solo per interazioni vere. Senza JavaScript i contenuti si leggono tutti.

## 6. Telefono

La pagina si progetta anche a 390 px di larghezza, non si adatta alla fine. Chi la apre da un link quasi sempre ha il telefono in mano.

- **Corta.** Intorno alle 10 schermate in tutto. Nessuna sezione oltre 1,6 schermate, tranne la scena bloccata, che resta sotto le 2,2.
- **Niente colonne di cose ripetute.** Schermate, passi e schede si sfogliano di lato con il dito (`scroll-snap`), e il bordo della successiva si vede sempre. Le liste di dettagli diventano righe compatte o si aprono con un tocco (`<details>`).
- **Le animazioni ci sono anche qui.** Il momento forte del computer si ripensa in verticale. In FantaRun la fila di moltiplicatori diventa un contatore che gira mentre si scorre.
- **Prima schermata:** che cos'è, il pulsante principale e un pezzo vero dell'app che spunta in basso.
- **In alto** restano logo intero, CV e lingua. Il pulsante principale sta già nella pagina.
- **Misure:** testo da 16 px, etichette nei grafici da 13 px, zone da toccare da 44 px, altezze in `svh`, mai scorrimento laterale della pagina.
- **Senza supporto alle animazioni** (iPhone meno recenti) la scena diventa una striscia da sfogliare, mai un vuoto o una colonna infinita.
- Lo stile del telefono sta in `@media` propri: il computer non deve cambiare di un pixel.

## 7. Testi

- Frasi brevi, verbi concreti, numeri con l'unità. L'italiano si scrive in italiano, non si traduce dall'inglese.
- Niente trattini lunghi, niente "non è X, è Y", niente terzine di aggettivi, niente parole gonfie.
- Pulsanti: un verbo e che cosa succede.
- I marchi degli altri si citano in una riga nel piè di pagina.

## 8. Struttura fissa

- In alto: logo, "CV di Valerio", cambio lingua, un pulsante principale.
- In fondo: CV, email, GitHub, LinkedIn, altra lingua, riga dei marchi, anno.
- Titolo, descrizione, `hreflang`, indirizzo canonico, immagine per i social, link "Vai al contenuto".
- Niente librerie: HTML, CSS e poco JavaScript.

## 9. Controlli prima di dire "finito"

- Larghezze 1440, 1024, 768, 430, 390 e 320, scorrendo tutta la pagina: nessun testo tagliato, sovrapposto o fuori margine, anche a metà animazione.
- Sul telefono si conta anche la lunghezza in schermate, sezione per sezione, e si prova nel motore di Safari oltre che in Chrome.
- Le stesse prove con movimento ridotto e senza `animation-timeline`.
- Contrasto AA, tastiera, focus visibile, pulsanti di almeno 44 px sul telefono.
- `pnpm build` e tutti i test. CV sempre di tre pagine in entrambe le lingue.
- Si guarda la pagina, a occhio, come farebbe chi la giudica. Poi si mostra a Valerio in locale. Si pubblica solo quando lo dice.
