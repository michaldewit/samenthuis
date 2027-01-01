# SamenThuis — architectuurkritiek en featuremap

**Status:** ontwerpvoorstel, 29 december 2026. **Onderzocht:** main [e2b8e2d](https://github.com/michaldewit/samenthuis/commit/e2b8e2d0297d5e24dd86622ad4b7ff6dc56a8469), schema 1–16, de bestaande ontwerpdocumenten, API, planner, groei, economie, wereld, UI en tests. Dit is een statische code- en documentreview; geen nieuwe runtime- of emulatieresultaten. PR #27 is nog geen onderdeel van deze baseline.

## 1. Kernconclusie

Het oorspronkelijke basisontwerp was goed: één huishouden, twee accounts, een transactionele SQLite-database, offline PWA, vier vaste navigatiebestemmingen, expliciete taken/beurten/afrondingen en gescheiden balansmaatstaven. Er zijn dus **wel** architectuur, een datamodel en een implementatieroadmap. Zie [bouwplan](SamenThuis-architectuur.md), [schermontwerp](ontwerp.md), [groeiarchitectuur](samen-groeien-architectuur.md) en [appcontrole](controle-app.md).

Wat niet meegegroeid is: een overkoepelend, actueel **functioneel model** waarin staat welke gebruikersdoelen bestaan, welke feature eigenaar van welke gegevens is, welke andere features ervan afhangen, welke statussen en uitzonderingen gelden en hoe één gebruikershandeling meerdere delen van het product consistent verandert. De roadmap groepeert vooral releases en de groeiarchitectuur alleen de beloningsketen (schema 5–10). Er is geen geïntegreerde kaart voor de inmiddels 16 migraties, de volledige lifecycle en beide huisrenderers. Daardoor is de implementatie gegroeid rond opeenvolgende features in plaats van rond stabiele domeingrenzen.

**Ontwerpprincipe:** SamenThuis is eerst een huishoudenstool. Samen Groeien is een optionele, afgeleide ervaring van echte bijdragen. De wereld is een interface op dezelfde taak- en inventarisgegevens, geen tweede huishoudsysteem. Een fout in een decoratie, kat, webshop of kunstwerk mag geen taak, boodschap of planning onbruikbaar maken.

## 2. Bestaande featuremap (as-is)

Pijlen betekenen afhankelijkheden of directe koppeling; de tekening abstraheert SQL-tabellen en codebestanden. Rood = grens die momenteel te veel combineert, grijs = gedeelde infrastructuur. Dit is geen diagram van afzonderlijke servers.

```mermaid
flowchart TB
  U["Vier tabs • profiel • groeischermen • wereld"]
  APP["App / web/src.tsx<br/>1.939 regels"]
  Q["Offline queue • SSE • cache"]
  API["GET snapshot<br/>één samengestelde projectie"]
  ACT["POST actions / applySession<br/>generieke dispatcher + transactie"]
  TASK["Sjablonen, rooster, afwezigheid<br/>beurten, wasketens, correcties"]
  SHOPPING["Boodschappen"]
  BAL["Balans • historie"]
  GAME["windowsill / Garden<br/>klimaat, archief, groei, boek,<br/>shop, huis en buiten"]
  GROW["Groei + weerbonus + vitaliteit<br/>week • samenwerking • kat"]
  BOOK["Collectie • stekjes • planten"]
  SEED["Zaden • inwisselen • decoraties"]
  HOUSE["Kamers • slots • hoofdstukken<br/>projecten • herinneringen"]
  DB[("SQLite en revisie")]
  U --> APP
  APP --> Q
  Q --> API
  Q --> ACT
  API --> TASK & SHOPPING & BAL & GAME
  ACT --> TASK & SHOPPING & GROW
  ACT -->|"bij elke succesvolle actie"| GROW
  GAME --> GROW & BOOK & SEED & HOUSE
  TASK --> GROW
  GROW --> BOOK & SEED & HOUSE
  BOOK --> HOUSE
  SEED --> HOUSE
  TASK & SHOPPING & GROW & BOOK & SEED & HOUSE --> DB
  classDef coupled fill:#f9deda,stroke:#b55348,color:#3a2321
  classDef infra fill:#e8ecf1,stroke:#67788a,color:#263648
  class APP,API,ACT,GAME coupled
  class Q,DB infra
```

Onderbouwing: [web/src.tsx L134-L298](https://github.com/michaldewit/samenthuis/blob/e2b8e2d0297d5e24dd86622ad4b7ff6dc56a8469/web/src.tsx#L134-L298), [internal/home/api.go L223-L284](https://github.com/michaldewit/samenthuis/blob/e2b8e2d0297d5e24dd86622ad4b7ff6dc56a8469/internal/home/api.go#L223-L284), [internal/home/actions.go L31-L102](https://github.com/michaldewit/samenthuis/blob/e2b8e2d0297d5e24dd86622ad4b7ff6dc56a8469/internal/home/actions.go#L31-L102), [internal/home/growth.go L185-L259](https://github.com/michaldewit/samenthuis/blob/e2b8e2d0297d5e24dd86622ad4b7ff6dc56a8469/internal/home/growth.go#L185-L259).

## 3. Kritiekregister

Geclassificeerd als **bevestigd** (rechtstreeks zichtbaar in code/log), **ontwerprisico** (aannemelijk gevolg dat gemeten/gereproduceerd moet worden) of **beslispunt** (productsemantiek expliciet maken). P0 = eerst stabiliseren, P1 = fundamenteel vóór nieuwe art/features, P2 = gerichte verbetering.

| ID / prioriteit | Bevinding en bewijs | Gevolg / aanbevolen acceptatie |
|---|---|---|
| A01 · P0 · bevestigd | De officiële containerbuild faalt sinds de opsplitsing naar web/features. De .dockerignore begint met `**` maar laat de submap niet toe. [CI 25 dec](https://github.com/michaldewit/samenthuis/actions/runs/51799487541/job/160139113099); [Security 28 dec](https://github.com/michaldewit/samenthuis/actions/runs/52233762636/job/161527281019). | Lokale browserbuild ≠ leverbaar product. Fix minimaal; test echte Docker context, smoke, scan en exact SHA. |
| A02 · P1 · bevestigd | [internal/home/actions.go L63-L99](https://github.com/michaldewit/samenthuis/blob/e2b8e2d0297d5e24dd86622ad4b7ff6dc56a8469/internal/home/actions.go#L63-L99): iedere geslaagde actie roept naast domeinwijziging ook weekbeloning, unlocks en archiefreconciliatie aan. Zelfs een boodschap of winkelactie kan daardoor in een onverwacht spelpad terechtkomen. [internal/home/planner.go L126-L141](https://github.com/michaldewit/samenthuis/blob/e2b8e2d0297d5e24dd86622ad4b7ff6dc56a8469/internal/home/planner.go#L126-L141) verwerkt week/collectie in de planningslus. | Spelfout kan een echte huishoudmutatie/planning terugrollen. Maak expliciete actie→effect-matrix en beperk aanroepen tot relevante events. Houd atomaire beloningsbron en receipt intact; voer niet-kritieke projecties apart en herstelbaar uit. Test een fout in groei bij boodschappen en taakafronding. |
| A03 · P1 · bevestigd | [internal/home/api.go L223-L284](https://github.com/michaldewit/samenthuis/blob/e2b8e2d0297d5e24dd86622ad4b7ff6dc56a8469/internal/home/api.go#L223-L284) haalt alle beurten, afwezigheid, sjablonen, boodschappen, balans en de volledige garden op. Bij fout in windowsill retourneert de hele snapshot 503. [internal/home/growth.go L185-L259](https://github.com/michaldewit/samenthuis/blob/e2b8e2d0297d5e24dd86622ad4b7ff6dc56a8469/internal/home/growth.go#L185-L259) haalt klimaat/archief ook vóór de zichtbaarheidstoets op en daarna boek, shop, huis en buiten. | Eén complexe optionele feature kan Vandaag blokkeren. Scheid kernprojectie van optionele groeiprojecties; laat laatst bevestigde kerngegevens beschikbaar. Behoud transacties, epoch, revisie en consistentietest. |
| A04 · P1 · bevestigd | [web/src.tsx L196-L298](https://github.com/michaldewit/samenthuis/blob/e2b8e2d0297d5e24dd86622ad4b7ff6dc56a8469/web/src.tsx#L196-L298) bevat één hoofdfunctie waar sessie, navigatie, filters, wachtrij, taakbladen en meerdere terugkeerflags samenkomen; totale bestandsgrootte 1.939 regels/75 kB bron. Lazy-load van het spel en accountopsplitsing zijn al nuttige stappen. | Spaghetti van schermovergangen en foutafhandeling, geen gedeelde featuregrens. Ontwerp één navigatiestate en gedeelde TaskDetail/Command-resultaten; stapsgewijze feature-extractie, geen grote rewrite. Test terug/close/focus in elk pad. |
| A05 · P1 · bevestigd | [web/roomTasks.tsx L1-L31](https://github.com/michaldewit/samenthuis/blob/e2b8e2d0297d5e24dd86622ad4b7ff6dc56a8469/web/roomTasks.tsx#L1-L31) koppelt kamers aan vaste T-ID-lijsten; Balkon en Tuin delen Buiten. [internal/home/house.go L15-L24](https://github.com/michaldewit/samenthuis/blob/e2b8e2d0297d5e24dd86622ad4b7ff6dc56a8469/internal/home/house.go#L15-L24), [data/wereld.json](https://github.com/michaldewit/samenthuis/blob/e2b8e2d0297d5e24dd86622ad4b7ff6dc56a8469/data/wereld.json) en [web/miniatureLayout.ts](https://github.com/michaldewit/samenthuis/blob/e2b8e2d0297d5e24dd86622ad4b7ff6dc56a8469/web/miniatureLayout.ts), [web/world.tsx](https://github.com/michaldewit/samenthuis/blob/e2b8e2d0297d5e24dd86622ad4b7ff6dc56a8469/web/world.tsx) definiëren kamers/slots/geometrie op verschillende plekken. | Kamers zijn nog niet universeel ingangspunt op hetzelfde huishoudmodel. Voeg semantische room-id aan taaksjabloon/occurrence snapshot toe, standaardmapping voor bestaande data, ongedeeld→Algemeen. Eén versiecatalogus voor ruimte/slot/gate/compatibiliteit, renderer-specifieke ankers mogen apart. Nooit taakweergave blokkeren door spelunlock. |
| A06 · P1 · beslispunt/ontwerprisico | [internal/home/world.go L66-L93](https://github.com/michaldewit/samenthuis/blob/e2b8e2d0297d5e24dd86622ad4b7ff6dc56a8469/internal/home/world.go#L66-L93) bepaalt hoofdstukken uit historische unieke bevestigingen en aantal rijpe planten; [internal/home/house.go L109-L169](https://github.com/michaldewit/samenthuis/blob/e2b8e2d0297d5e24dd86622ad4b7ff6dc56a8469/internal/home/house.go#L109-L169) valideert bestaande slots via rijpe-planten-gates of hoofdstukgates. Dit zijn twee toegangssystemen. Verplaatsing valideert bron-eigendom en slottoegang, maar geen expliciete item/slot-Fit-combinatie in dit pad. | Maak onderscheid tussen kamer met echte taken (altijd toegankelijk) en decoratieve uitbreiding (permanent ontgrendeld). Leg compatibiliteit en autorisatie bij ruil/verdringen vast, inclusief partnerbezit, en test 2D/2.5D dezelfde regels. Niet zomaar bestaande plaatsingen afwijzen. |
| A07 · P1 · bevestigd | [internal/home/growth.go L27-L74](https://github.com/michaldewit/samenthuis/blob/e2b8e2d0297d5e24dd86622ad4b7ff6dc56a8469/internal/home/growth.go#L27-L74) configureert druppels rechtstreeks uit geplande minuten; [internal/home/shop.go L53-L67](https://github.com/michaldewit/samenthuis/blob/e2b8e2d0297d5e24dd86622ad4b7ff6dc56a8469/internal/home/shop.go#L53-L67) projecteert zaden uit credits/long-open/week en redemption-state. App toont druppels maar minuten blijven grondslag, door correcties kan wallet.Correction oplopen. [internal/home/growth.go L125-L171](https://github.com/michaldewit/samenthuis/blob/e2b8e2d0297d5e24dd86622ad4b7ff6dc56a8469/internal/home/growth.go#L125-L171) heeft op main een minimum van twee per extra herhaling; draft #27 behandelt limiet. | Eén duidelijke beloningscontract: geschatte inspanning → basisdruppels, cap, gelogde variant/bonus, bevestigde bron, herstel. Geen beloning voor kunstmatig wachten/herhalen; leg correctie/bezit/reservering/refund en opt-out vast en simuleer met bestaande catalogus. Geen verandering van Balans door spelregels. |
| A08 · P1 · beslispunt | [internal/home/growth.go L185-L259](https://github.com/michaldewit/samenthuis/blob/e2b8e2d0297d5e24dd86622ad4b7ff6dc56a8469/internal/home/growth.go#L185-L259) gebruikt `Visible` voor weergave; `grow` blijft aan writes gekoppeld. [internal/home/active_archive.go](https://github.com/michaldewit/samenthuis/blob/e2b8e2d0297d5e24dd86622ad4b7ff6dc56a8469/internal/home/active_archive.go) heeft sync-observaties en toestemmingsgrenzen. | Verbergen, stoppen met verdienen, negatieve gevolgen en sarcasme zijn verschillende keuzes. Documenteer default en effect op geschiedenissen, gezamenlijke plant en reeds verkregen bezit. Geen onomkeerbare schade bij afwezigheid/offline/geen gezamenlijke toestemming; handhaaf veiligheidsprotocol. |
| A09 · P1 · ontwerprisico | De snapshot bouwt uitgebreide JSON met historie en meerdere per-rij-query's (o.a. [internal/home/growth.go L27-L74](https://github.com/michaldewit/samenthuis/blob/e2b8e2d0297d5e24dd86622ad4b7ff6dc56a8469/internal/home/growth.go#L27-L74)); iedere SSE-revisie kan nieuw werk veroorzaken. | Meet met 365 dagen en representatieve 2-jaars synthetische historie: p50/p95 snapshot, bytegrootte, query-count, cold start, mobiel. Stel budgets eerst aan de hand van baseline vast. Compacte Vandaag-projectie en gepagineerde historie, niet blind optimaliseren. |
| A10 · P2 · bevestigd/ontwerprisico | `Action` heeft brede generieke velden Title/Quantity/Minutes/Enabled die ook voor potten, kosten, plaatsing e.d. worden gebruikt, ook al valideert het schema. [internal/home/actions.go L12-L25](https://github.com/michaldewit/samenthuis/blob/e2b8e2d0297d5e24dd86622ad4b7ff6dc56a8469/internal/home/actions.go#L12-L25), [api/action.schema.json](https://github.com/michaldewit/samenthuis/blob/e2b8e2d0297d5e24dd86622ad4b7ff6dc56a8469/api/action.schema.json). | Contract per domein en duidelijk DTO per command. Huidige endpoint, idempotency en backward compatibility behouden; geen aparte service per feature. |
| A11 · P2 · bevestigd | [web/build.mjs](https://github.com/michaldewit/samenthuis/blob/e2b8e2d0297d5e24dd86622ad4b7ff6dc56a8469/web/build.mjs) sluit alleen `miniature-*` van verplichte appschil uit; nieuwe 2.5D assets kunnen onbedoeld weer installatie blokkeren. [Appcontrole](controle-app.md) loste dit eerder deels op. | Offline-taakapp moet ook starten wanneer optionele illustraties ontbreken. Maak expliciete appschil/optionele assetcategorieën incl. 2D fallback, koude installatiefouttest per nieuwe renderer. |
| A12 · P1 · bevestigd als documentgat | [Bouwplan](SamenThuis-architectuur.md), [groeiarchitectuur](samen-groeien-architectuur.md), [roadmap](samen-groeien.md), [AGENTS.md](../AGENTS.md) helpen per deel, maar leggen geen actuele cross-feature matrix, eigenaarschap en regressiecontract vast. | Deze map wordt gezamenlijke ontwerpbasis; per wijziging feature-ID, geraakt contract, test en effect op andere capabilities verplicht. Voorkom opnieuw feature-voor-feature uitbreiden zonder integratie. |

Deze kritiek is opzet- en onderhoudsgericht: niet alle risico's zijn al bewust in een live scenario gereproduceerd. De huidige transactionele garanties, offline-first werking, domeintests, gedeelde IDs en SQLite-keuze mogen niet verloren gaan.

## 4. Verbeterde featuremap (to-be)

**Blauw:** primaire huishoudfuncties. **Groen:** afgeleide progressie. **Bruin:** spelinhoud en presentatie. **Grijs:** randvoorwaarden. Dichte pijlen = verrijkt/projecteert, gestippelde pijl = uitsluitend een read- of UI-verbinding. Geen aparte diensten; dit zijn logische modules van dezelfde Go/React-app.

```mermaid
flowchart TB
  subgraph L1["1 · BASIS — verplicht en zelfstandig bruikbaar"]
    direction LR
    H["H01 Huishouden<br/>leden, rollen, voorkeuren"]
    P["H02 Planning<br/>sjablonen, herhaling, afwezigheid"]
    T["H03 Uitvoering<br/>beurt, wasketen, overnemen,<br/>afvinken, herstel"]
    R["H04 Ruimtes<br/>semantische kamer-ID"]
    B["H05 Balans en historie<br/>werkelijke inspanning"]
    S["H06 Boodschappen"]
    H --> P --> T --> B
    R -.-> P
    H --> S
  end
  E["C01 Bevestigde bijdragen<br/>één bron, stabiel ID, tijdzone, undo/correctie"]
  T --> E
  subgraph L2["2 · SAMEN GROEIEN — optioneel, afgeleid"]
    direction LR
    G["G01 Beloningsregels<br/>druppels, weer, begrenzing"]
    C["G02 Samenwerking<br/>daglicht, wasketen, week, projecten"]
    V["G03 Vitaliteit<br/>opt-in, respijt, herstel"]
    A["G04 Waardering<br/>bloemen en berichten"]
    K["G05 Kat<br/>context en toon"]
    L["G06 Progressie<br/>actieve plant, stekjes, zaden"]
    G --> L
    C --> L
    V -.-> K
    C -.-> K
  end
  E --> G & C & V
  H -.-> V & A & K
  subgraph L3["3 · INHOUD — blijvend bezit en inrichting"]
    direction LR
    I["W01 Plantenboek en inventaris<br/>soorten, bezit, herbarium"]
    M["W02 Tuincentrum<br/>catalogus, besteding, goedkeuring"]
    N["W03 Wereldstatus<br/>hoofdstukken, facade, slots, plaatsing"]
    Y["W04 Seizoen en herinneringen<br/>weekoverzicht, jaar"]
    I --> N
    M --> I
    N -.-> Y
  end
  L --> I & M & N
  C --> Y
  A --> Y
  V --> I
  R -.-> N
  subgraph L4["4 · INTERFACE — één taakworkflow, meerdere ingangen"]
    direction LR
    TODAY["Vandaag<br/>snel afvinken + compacte groei"]
    PLAN["Planning<br/>roosters, afwezigheid"]
    LIST["Boodschappen"]
    BAL["Balans"]
    HOME["Ons huis<br/>straat → cutaway → kamer<br/>taken + planten direct in kamer"]
    DETAILS["Eén TaskDetail<br/>één bevestiging, één undo"]
    SETTINGS["Profiel / beheer<br/>zichtbaarheid, gezondheid, kat"]
    TODAY -.-> DETAILS
    HOME -.-> DETAILS
  end
  P -.-> PLAN
  S -.-> LIST
  B -.-> BAL
  T -.-> TODAY
  DETAILS -.-> T
  N -.-> HOME
  L -.-> TODAY
  R -.-> HOME
  H -.-> SETTINGS
  SYS["C02 Platform: sessie, offline queue, receipts, epoch/rev, SSE<br/>SQLite transacties, migraties, backup/restore, CI/CD"]
  SYS -.-> L1
  SYS -.-> L2
  SYS -.-> L3
  classDef core fill:#e2eefc,stroke:#3872b7,color:#183a64
  classDef growth fill:#e4f2e5,stroke:#428557,color:#235332
  classDef world fill:#f4e8d9,stroke:#a47342,color:#523a24
  classDef base fill:#e7ebf0,stroke:#67788a,color:#293745
  class H,P,T,R,B,S,TODAY,PLAN,LIST,BAL,DETAILS,SETTINGS core
  class G,C,V,A,K,L growth
  class I,M,N,Y,HOME world
  class E,SYS base
```

## 5. Eigenaarschap en interfacecontracten

| ID | Capability / eigenaar van gegevens | Leest / levert | Gebruikersingang / invariant |
|---|---|---|---|
| H01 | Identiteit, sessie, instellingen, afwezigheid als kalendergegeven | Persoon-ID, huishoud-ID, scope, lokale dag | Profiel; beide bewoners dynamisch, geen hardcoded namen. |
| H02 | Taaksjabloon, rooster, geplande beurt, verantwoordelijke, vervanging, regels | H01 en room-ID → echte of indicatieve beurt | Planning/Beheer; toekomstige forecast is geen afvinkbare beurt. |
| H03 | Occurrence, completion, effort, chain, correcties | H02 → bevestigd event en receipt | Vandaag, historie of kamer; altijd dezelfde command. Eén actieve completion per beurt, geplande/werkelijke uitvoerder gescheiden. |
| H04 | Functionele ruimtes/gebieden en taakcategorisering, niet virtuele decoratie | Stabiele IDs voor templates, occurrences en renderer | Elke taak bereikbaar via Vandaag/Planning onafhankelijk van huisunlock. Een algemene taak heeft expliciet geen kamer. |
| H05 | Balansprojecties uit planning/effort | H02/H03 uitsluitend | Balans; geen zaden, druppels of multiplier veranderen echte minuten, mentale verantwoordelijkheid of toewijzing. |
| H06 | Boodschappen, hoeveelheden, gekocht-status | Identiteit/queue/revisie | Boodschappen; geen afhankelijkheid van spel, geen dubbele producten. |
| C01 | Bevestigd feit (occurrence, completion, performer(s), oorspronkelijke schatting, local day, version), correctie en undo | H03/H02 → afgeleide effecten | Server; stabiele bronsleutel, idempotent, replaybaar, geen historische windfall, versiebeleid. |
| G01 | Regelversie, basisdruppel, weersbonus/inhaalbonus en cap | C01 + kalender/afwezigheid; ledger credit | Vandaag compacte badge; server bepaalt, geen clientvaluta of beloning voor zelfgemaakte vertraging. |
| G02 | Eenmalige dag/keten/project/week-uitkomst | C01 + H02 + H01 → progressie en recap | Samen Groeien; geen dubbel tellen, echte samenwerking/afwezigheid. |
| G03 | Vitaliteit, waarschuwing, herstel, archief-toestemming | C01 + H02/H01 + sync safety, apart van groei | Opt-in; geen straf bij legitieme afwezigheid, waarschuwing, expliciete toestemming en herstel. |
| G04/G05 | Bloemen/waardering; katreactie uit gebeurtenis en toon | Optionele waardering, context read-only | Geen oneindige valuta; kat verandert nooit taakstatus of geld. |
| G06 | Actieve groei, cycles, stekjes, verdiend seeds | G01/G02 → progressie en beloond feit | Geen dubbele stekjes; correctie wijzigbaar, bezit blijft. |
| W01 | Catalogus, permanent specimen, verworven decor/variant, herbarium | G06/G03 + goedgekeurde aankoop | Plantenboek / kamer; onderscheid ontgrendeld, verworven, geplaatst, opgeslagen en gearchiveerd. |
| W02 | RewardDefinition, seedtransacties, reserve/goedkeuring/refund | G06 + identiteit → inventory/fulfilment | Tuincentrum. Eén valuta, persoonlijke/gedeelde wallets, geen echt geld of externe actie. |
| W03 | Wereldunlock/facade/roomslots/placement | Catalogus en bezit; H04-context; gereviseerde move | Huis, kamer; één object per slot, één slot per object; verplaatsen/ruilen/undo via hetzelfde contract. Renderers lezen, beslissen niet. |
| W04 | Seizoenscatalogus, recap, herinnering, projectmijlpaal | Bevestigde gebeurtenissen en bezit | Week in bloei, tuin/herinneringen; jaarlijks terugkerend, geen extra huishoudklus. |
| C02 | Auth, versie, queue, server receipt, SSE, storage, backup, migraties | Beheert geen eigen game- of taaksemantiek | Alle features, geen productiescope. |

### Semantische grens: taakruimte versus virtuele wereld

Een keuken is in H04 vanaf dag 1 beschikbaar. W03 mag pas later een nieuwe vensterbank of extra plaatsingsslots in de virtuele keuken vrijgeven. Geen enkele spelvoorwaarde mag de echte keukentaken verbergen. Hetzelfde geldt voor badkamer, balkon, tuin en niet-kamergebonden taken. Meerdere huizen/facades zijn louter weergave van dezelfde room-id, slot-id en gegevens. Weer is een deterministische spelregel en optioneel visueel effect, geen tweede taakplanning.

## 6. End-to-end gedragscontract (verbeterde lus)

```mermaid
sequenceDiagram
  participant U as Bewoner
  participant UI as Vandaag of kamer
  participant Q as Offline wachtrij
  participant S as Go command service
  participant DB as SQLite
  participant G as Growth-projectie
  participant P as Tweede telefoon
  U->>UI: Vink dezelfde taak af
  UI->>Q: Stabiel ActionID + versie + epoch
  Note over UI,Q: Offline: zichtbaar wachtend, geen permanente reward
  Q->>S: Done (eventueel replay)
  S->>DB: Valideer sessie/versie
  S->>DB: Atomair completion + effort + bron + receipt + rev
  DB-->>S: Bevestigd
  S-->>Q: Receipt + rev
  S->>G: Reconcile relevante bron/dag/keten idempotent
  G->>DB: Afgeleide credit / unlock / wallet update
  S->>DB: Lees kern- en beschikbare spelprojectie
  DB-->>S: Versiegebonden data
  S-->>UI: Kernprojectie + bevestigde spelprojectie
  S-->>P: SSE-revisie, herlaad dezelfde projecties via API
  U->>UI: Undo of correctie
  UI->>S: Zelfde commandcontract
  S->>DB: Nieuwe correctie/receipt; behoud permanent bezit
  S->>G: Reconcile geraakt feit, geen dubbel verdienen
```

**Implementatienoot:** het diagram geeft de functionele grens aan, niet verplicht een nieuwe message broker/outbox of asynchrone worker. Begin met expliciete transactionele event/effect-dispatch binnen de bestaande service en SQLite. Als optionele projecties losgemaakt worden, schrijf een duurzame idempotente bron in dezelfde transactie en bewijs herstel na crash voordat een claim als bevestigd verschijnt. Eén revision-stream blijft voldoende; laat gebruikers niet gissen welke projectie bevestigd is. Boodschappen gaan niet door G. Geldige bestaand-reward- en correctiegaranties behouden.

### Actie-impactmatrix (minimum vóór implementatiewijzigingen)

| Handeling | Kern | Mogelijk groei-effect | Mag nooit gebeuren |
|---|---|---|---|
| Done | occurrence/completion, effort, rotation/chain | één credit, dag/chain/project/weekly, unlock | twee keer reward door replay; minuten wijzigen door weer |
| Undo / correct | herstel of nieuwe correctie, behoud historie | herbereken relevante bron en bonus; beschikbaar tegoed corrigeren | reeds verdiend bezit verwijderen; opnieuw verdienen door redo |
| Take / reschedule / skip / absence | planning, verantwoordelijkheid, legitieme dag | uitsluitend herbereken relevante eligibility/vitaliteit | afwezigheid straffen; extra beloning door verzetten |
| Extra | eigen beurt | bounded discretionair, reguliere dierzorg intact | eindeloos farmen |
| Add/buy boodschappen | boodschappen | geen | mislukken doordat spelprojectie defect is |
| Flower | waardering | hoogstens betekenisvolle milestone/recap | oneindige seed/droplet-farm |
| Redeem / approve / cancel / fulfil | geen werkelijke taak | wallet reserve/debit/refund/inventory | dubbel uitgeven, echt geld uitgeven, balans aanpassen |
| Move / swap / undo / appearance | geen werkelijke taak | placement & uiterlijk; object blijft owned | duplicated object, verkeerd slot, onzichtbare taak, verlies partnerbezit |
| Opt-out / logout / restore | instelling/sessie-epoch/cache | zichtbaarheid en reconciliatie volgens expliciet contract | persoonsgegevens van eerdere sessie; verloren bevestigde groei |

## 7. Schermmap en UX

```mermaid
flowchart TD
  H["Vandaag • Planning • Boodschappen • Balans"]
  H --> K["Kamertaken zonder spel"]
  K --> TD
  H --> TD["Taakdetail / checklist / overnemen / uitstellen / undo"]
  H --> PR["Profiel / beheer"]
  H -->|"compacte optionele kaart"| E["Buitenhuis / weer / groei"]
  E -->|"tik op huis"| X["Doorsnede met kamers en rustige werkindicator"]
  X -->|"tik op kamer"| R["Kamer: taken + inventaris in de scène"]
  R --> TD
  R -->|"tik plant of slot"| O["Objectdetail → plaats / ruil / opslag / undo"]
  R --> C["Plantenboek / tuincentrum alleen als nodig"]
  E --> W["Waardering / Week in bloei"]
  PR --> P["Instellingen: zichtbaarheid, vitaliteit, kat, seizoenen"]
```

Dagelijkse acties blijven één tik/hetzelfde taakblad, focus terug naar de opener. Geen tweede dashboard, geen nieuwe primaire tab. Weerbadge, droplet preview en bevestigde voortgang moeten dezelfde status tonen ongeacht ingang. Kamerindicator weerspiegelt echt open werk (niet vervuilende onzekere/prognosewaarden). Illustraties hebben geen gezag over werkstatus, economie of eigendom; DOM-hotspots en ankers zijn toegankelijk en testbaar, op 360/400 px, toetsenbord en reduced motion.

## 8. Ontwerpproces dat voortaan vóór uitbreiding moet gebeuren

1. **Capability en productgrenzen:** welk gebruikersdoel, welke feature-ID, kern/optie, wat expliciet niet wordt toegevoegd?
2. **Domeinmodel & eigenaarschap:** data en regels met ID, cardinaliteit, statusmachine, eigenaar, tijdzone, autorisatie, levensduur, herstel. Inventaris/plaatsing en template/beurt/completion apart houden.
3. **Interacties:** action-impactmatrix, positieve en negatieve scenario's, gebeurtenis/receipt-contract, review van alle afhankelijke features. Geen nieuwe tabel of toestand als afleiding volstaat.
4. **UX-flow:** bestaand schermpad, fout/leeg/offline/pending, opt-out, toetsenbord, herstel/undo, consistentie met overige ingangen.
5. **Architecture decision record (ADR):** voorstel, alternatieven, keuze, trade-offs, impact op privacy/backup/CI/performance. Alleen voor betekenisvolle besluiten, geen bureaucratie voor iedere tekstwijziging.
6. **Testbaar acceptatiecontract:** verifieer primary loop, kruisingen, concurrency, offline, correcties, tijdzones, migratie en payload; eerst regressietest dan wijziging; echt beeldbewijs bij UI. Voor elke feature één stabiele testverwijzing.
7. **Kleine implementatie + release:** valideer echte buildcontext, dependency manifest, exact merge-SHA en bestaande gates. Update deze kaart en roadmap als contract wijzigt. Geen extra runtime services of dependencies zonder afzonderlijke ADR.

Voorgestelde minimale repository-structuur (geleidelijk; geen big bang): `docs/feature-map.md` als kaart; bestaande `docs/SamenThuis-architectuur.md` voor platform en datamodel; `docs/samen-groeien.md` voor voortgang; `docs/adr/` voor alleen belangrijke beslissingen; actie-impactmatrix en tests bij bestaande code. Houd feature-IDs stabiel in tests en PR checklist, niet in gebruikersinterface. `AGENTS.md` verwijst naar de kaart zodat Codex eerst het contract leest. Gebruik geen nieuwe micromodules/services enkel voor folderstructuur.

## 9. Geprioriteerd herstelplan (voor review)

| Volgorde | Werk / exit gate |
|---|---|
| 0 | Fix huidige containerbuild, controleer exact main en #27 (offline dag, repeatcap, correcties, legitieme zorg). Geen productie. |
| 1 | Review deze kaart, inventariseer ontbrekende featurekruisingen; leg kern versus optioneel, persoonlijke/gedeelde settings, taakruimte versus decoratieve unlock, valuta/ledger, correcties en placement ownership als ADR's vast. |
| 2 | Breng A02/A03 onder controle: scoped effects en kern/optionele projecties met tests voor defecte gameprojectie, opt-out, offline replay en crash/restore. Meet A09 eerst. |
| 3 | Maak één logisch ruimte- en slotcontract; additive migratie en backwards-compatible mapping, alle tasks bereikbaar. Valideer echte plaatsing, partner/swap, undo, legacy slots en beide renderers. |
| 4 | Vereenvoudig web/App-navigatiestate en hergebruik één taakdetail en setup/sync-afhandeling. Test volledige flows, inclusief disabled gamification, 360/400/900/1280, iPhone WebKit en Android/Chromium. |
| 5 | Kalibreer economie en progressie met production rules 365 dagen en rustige/drukke huishoudens; meet progressie zonder grind, geen disproportionele extra's. |
| 6 | Pas dán 2.5D art toe op de stabiele scene-contracten, in één verticale slice van straat→keuken→taak→plant→bevestiging. Geen Three.js removal vóór feature parity. Test optionele asset failure, performance, reduced motion en volledige gewone app-regressie. |
| 7 | Volledige hosted quality gates op werkelijk nieuw SHA, complete documentatie en screenshots. Geen deploy vóór expliciete goedkeuring. |

**Definitie van gereed:** niet alleen een werkend scherm, maar een bewezen gebruikersjourney die dezelfde gegevens en rechten gebruikt wanneer hij langs een andere feature binnenkomt. Documenteer welke tests lokaal/emulatie/hosted zijn gedraaid; geen fysieke verificatie suggereren.

## 10. Onderhouden

Gebruik de [documentatiekaart en GCC-werkwijze](documentatie.md) om historische context en actuele contracten terug te vinden. De onderstaande auditbevindingen behouden hun eigen bewijs.

Gebruik deze kaart naast de oorspronkelijke 52-taakcatalogus, [bestaande architectuur](SamenThuis-architectuur.md), [groeispecificatie](samen-groeien-specificatie.md), [2.0-specificatie](samen-groeien-2.0.md), [acceptatie](voortgang.md) en [appcontrole](controle-app.md). Geen concurrerende roadmap; deze kaart is het verbindende ontwerp. Zodra na review een wijziging in een contract wordt besloten, actualiseer dat contract, de bijbehorende test en de bestaande voortgangsdocumenten in dezelfde wijziging.

Voor A02/A03 bewaart schema 17 de dagen waarvoor de groeiprojectie nog moet worden bijgewerkt. De autoritatieve groeibron blijft deel van de taaktransactie. De planner herbouwt wachtende dagen uit die bronnen voor toekenning van stekjes en vrijgave van de zaadbalans. Zie [de herstelproef](voortgang.md#herstel-van-directe-groeiboeking).

A02/A03 gebruiken vanaf schema 19 ook duurzame herstelmarkeringen voor projectdecoratie en automatisch archiefherstel. De taaktransactie behoudt ontvangstbewijs, inspanning en vaste groeibron. Bij een wachtend archiefherstel blijft toestemming geblokkeerd. Zie [de foutproeven](voortgang.md#herstel-van-optionele-project--en-archiefprojecties).

A07 is doorgemeten met de [365-dagenproef](voortgang.md#zaadeconomie-over-een-jaar) over de echte taakcatalogus en portemonnee. De huidige prijzen ondersteunen kleine beloningen bij gedeeltelijke deelname. De grotere voorbeelden vragen meer tijd. De tijdig-uitgesteldvergelijking toetst het werkelijke resultaat van de dagelijkse en wekelijkse regels. A08 blijft het aparte, revisiegebonden archief- en opt-outcontract volgen. Fysieke proefweek en optionele assetvalidatie blijven afzonderlijke verificatie.

Op baseline `242391f` sluit [de auditafsluiting](voortgang.md#auditafsluiting-en-start-woningontwerp) A08 en de bestaande A10/A11-preflight af. De uitgerolde taakapp-shell slaagt met afwezige optionele renderer. De recap is onafhankelijk van het weekstekje en de rustige economieproef meet gewone erkenning. De [woningarchitectuur](huis-2-5d.md) geeft de volgende grenzen tussen fysieke kamer, sjabloon, object en illustratie. De 2.5D-pilot behoudt de toegankelijke kamertakenroute en krijgt dezelfde koude uitvalproef op nieuwe optionele assets.

### Rendererstatus

De fysieke kamer-ID en de plaatsingssleutel blijven de bronnen, ook als de woonkamer zichtbaar is als gevelvak, doorsnede of afzonderlijke kamer. Het [diorama-atelier](diorama-atelier.md) beschrijft de beperkte cascoproef en de laagvolgorde. De achttien kamertypes hebben al een kamerbeeld. Het [actuele vervolg](voortgang.md#actueel-vervolg) benoemt de dekking en de resterende controles. De koude taakroute, afwijzing van art en de oude wereld blijven onderdeel van de regressiepoort.
