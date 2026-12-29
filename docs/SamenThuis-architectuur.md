# SamenThuis • bouwplan voor twee personen

**Versie 3 · 22 december 2026**
Android en iPhone · Nederlandstalig · één bestaande mini-pc · één huishouden

## Leeswijzer

Dit document beschrijft de beoogde app, de keuzes voor de eerste versie en de proeven die al zijn uitgevoerd. Het bijgevoegde ontwerppakket bevat de catalogus, het databaseschema, een schema voor wijzigingsverzoeken, een voorbeeldconfiguratie en een uitvoerbare modelproef. De GitHub-basis bevat de Go-proefserver met een statuspagina, Dockerfile, vier workflows en beheerhulpmiddelen. Accounts, de huishoudapp en de datamigratie-CLI zijn vervolgwerk. De eerste publicatie is pas bevestigd na een geslaagde GitHub-run.

| Je wilt… | Ga naar |
|---|---|
| De technische keuze beoordelen | 1 en 2 |
| Weten wat er op je telefoon komt | 3 en 4 |
| De planning en eerlijke verdeling controleren | 5 en 6 |
| De server, database en synchronisatie implementeren | 7 t/m 10 |
| De mini-pc inrichten, bijwerken of herstellen | 11 en 12 |
| Werk in GitHub plannen en testen | 13 en 14 |
| Alle 52 taken nalopen | Bijlage A |

## 1. Besluit en afbakening

Bouw één Nederlandstalige, installeerbare webapp. Gebruik React, TypeScript en Vite voor het scherm, Go voor de server en SQLite op een lokale schijf. Lever de gebouwde webapp mee in het Go-programma. Zo draait één applicatiecontainer onder Docker Compose. GitHub Private bewaart de broncode. GitHub Actions bouwt en controleert het image. De mini-pc haalt goedgekeurde releases op uit de private GitHub Container Registry (GHCR). Een tijdelijke storing bij GitHub heeft geen invloed op een al draaiende app.

De belangrijkste ontwerpkeuze is een aparte identiteit voor **elke beurt**. De vaste verantwoordelijke, de persoon die vandaag aan de beurt is en degene die het werk uitvoert kunnen drie verschillende rollen vervullen. Houd ze ook bij twee gebruikers uit elkaar.

**Eerste bruikbare resultaat.** Beide personen openen Vandaag. Eén persoon vinkt de vaatwasser af. De ander ziet wie dat deed en wanneer. Als beide telefoons hetzelfde doen, wordt de taak één keer geboekt. Laat dit eerst van telefoon tot database werken voordat de andere schermen worden gebouwd.

De uitgangspunten zijn een Linux-host die doorgaans aanstaat, een lokale SSD, twee eigen accounts en één gezamenlijke tijdzone. Eén privéadres werkt thuis en buitenshuis via Tailscale. Voor normaal gebruik zijn na installatie alleen de snelkoppeling en de verbinding met het privénetwerk nodig. De app kan zonder betaald softwareabonnement draaien. Stroom, beheer en een tweede back-uplocatie blijven voor eigen rekening.

### Van telefoon naar opslag

```mermaid
flowchart TD
    A["iPhone met lokale wachtrij"] --> C["Tailscale Serve via HTTPS"]
    B["Android met lokale wachtrij"] --> C
    subgraph PC["Mini-pc"]
        C --> D["Go-server en ingebouwde webapp"]
        D --> E["Acties en planning"]
        E --> F[("Lokale SQLite-database")]
        E --> G["Revisiesignaal na commit"]
        G --> D
    end
    F --> H["Versleutelde back-up op tweede apparaat"]
```

### Technische keuzes

| Onderdeel | Keuze en praktische reden |
|---|---|
| Mobiele interface | React 19, TypeScript strict en Vite. Browsercode deelt schermen, invoercontrole en offline logica tussen iOS en Android. |
| Vormgeving | Tailwind CSS 4 en alleen de gebruikte shadcn/ui-componenten voor dialoog, tabbladen en keuzelijsten. Lucide-iconen altijd met een toegankelijk label. |
| Browseropslag | IndexedDB via idb voor de bevestigde gegevens en openstaande acties. Een service worker met een door Vite gegenereerde lijst van statische bestanden opent de app zonder netwerk. |
| Clientstatus | Eén kleine React-store via useSyncExternalStore. Toon bevestigde gegevens met daarover de lokale acties. Zo is er één plek die een conflict kan herstellen. |
| Server | Go 1.27 met actuele patch, net/http, embed en time/tzdata. Hetzelfde programma levert de interface, API, planner en beheercommando’s. Node 24 LTS is alleen nodig om te bouwen. |
| Opslag | SQLite op dezelfde host, WAL, modernc.org/sqlite, database/sql en sqlc voor getypeerde queries. Genereer queries in CI en controleer verschillen. |
| Migraties | Genummerde, ingebedde SQL-bestanden. Pas ze op volgorde eenmalig toe en controleer user_version. Een tweede migratietool voegt hier weinig toe. |
| Identiteit | Twee lokale accounts. Server-side sessies via een onderhouden sessiebibliotheek zoals SCS v2 met SQLite-opslag. Eenmalige accountaanmaak via de lokale beheer-CLI. |
| Synchronisatie | HTTPS-verzoeken, volledige compacte momentopname en SSE als wijzigingssignaal. Elke mutatie heeft een eigen actie-ID. |
| Tests | Go test met echte tijdelijke SQLite, Vitest voor de client, Playwright voor twee geïsoleerde browsersessies. Bevestig installatie, push en slaapstand op echte telefoons. |
| Uitrol | Eén Docker Compose-service, lokaal volume, Tailscale Serve op de host. GitHub-hosted Linux-runners verzorgen de builds. De mini-pc heeft geen runner, broncode of compiler nodig. |

**Afweging.** Deze combinatie vraagt twee programmeertalen tijdens ontwikkeling. De beloning is één uitvoerbaar programma in productie en een mobiele interface die zelfstandig offline acties kan bijhouden. Gebruik één snapshot voor het actieve huishouden. Voeg pas een mutatielogboek voor gedeeltelijke downloads toe als de overdracht aantoonbaar te groot wordt. De bestaande activity-tabel dient in eerste instantie voor historie.

## 2. Wat we van bestaande projecten gebruiken

De links verwijzen naar de onderzochte Git-revisies. De bevindingen komen uit broncode, testbestanden en projectdocumentatie. De drie apps zijn niet lokaal geïnstalleerd of onderling gebenchmarkt.

### Donetick • herhaling en rotatie

- De [planning](https://github.com/donetick/donetick/blob/e46645960b2c704457eefa0a89a71055e35dcddd/internal/chore/scheduler.go#L105-L159) rekent in de tijdzone van de taak en onderscheidt de geplande datum van het moment van afronden. De [tests rond de zomertijd](https://github.com/donetick/donetick/blob/e46645960b2c704457eefa0a89a71055e35dcddd/internal/chore/scheduler_test.go#L667-L755) laten zien waarom dat nodig is.
- De [roulatie](https://github.com/donetick/donetick/blob/e46645960b2c704457eefa0a89a71055e35dcddd/internal/chore/repo/rotation.go#L63-L134) kan per kalenderperiode, gepland moment of afronding verlopen. Een overgeslagen taak telt bij roulatie op afronding niet mee. De [transactietest](https://github.com/donetick/donetick/blob/e46645960b2c704457eefa0a89a71055e35dcddd/internal/chore/repo/rotation_test.go#L53-L74) controleert dat een mislukte wijziging de beurt niet laat verspringen.
- De [synchronisatiecode](https://github.com/donetick/frontend/blob/80e69748856ac882dcdbed8851cd04309a43a96a/src/utils/SyncEngine.js#L161-L197) behandelt conflicten anders dan tijdelijk verbindingsverlies. De [Bridge-integratie](https://github.com/donetick/donetick/blob/e46645960b2c704457eefa0a89a71055e35dcddd/internal/notifier/service/bridgenotifier/bridgenotifier.go#L1-L55) is een van de routes voor mobiele meldingen. Voor onze webapp volstaat standaard Web Push.

### OpenChore • registratie en geschiedenis

- Bij een andere uitvoerder of nieuwe herhalingsregel kan het bestaande schema worden afgesloten. Het [oude rooster](https://github.com/liftedkilt/openchore/blob/3ff7310b5f483b3996810305e26e707336a6d7b1/internal/api/schedules.go#L14-L22) bewaart zo de betekenis van eerdere registraties.
- [Afronden en punten toekennen](https://github.com/liftedkilt/openchore/blob/3ff7310b5f483b3996810305e26e707336a6d7b1/internal/store/store.go#L657-L689) gebeuren in één database-transactie. De [API](https://github.com/liftedkilt/openchore/blob/3ff7310b5f483b3996810305e26e707336a6d7b1/internal/api/chores.go#L458-L475) kent een conflictuitkomst wanneer iemand anders de gedeelde taak al heeft gedaan. De [unieke sleutel voor puntentransacties](https://github.com/liftedkilt/openchore/blob/3ff7310b5f483b3996810305e26e707336a6d7b1/migrations/010_point_transactions_idempotency.up.sql#L1-L12) is een apart mechanisme. Die sleutel alleen bewijst geen unieke taakafronding.
- [Ongedaan maken](https://github.com/liftedkilt/openchore/blob/3ff7310b5f483b3996810305e26e707336a6d7b1/migrations/012_uncomplete_soft_delete.up.sql#L1-L15) kan de eerdere registratie bewaren. Het systeem heeft ook [uitgaande webhooks](https://github.com/liftedkilt/openchore/blob/3ff7310b5f483b3996810305e26e707336a6d7b1/internal/webhook/dispatcher.go#L58-L94). Voor twee volwassenen laat ik punten, bewijsfoto’s en goedkeuringsstappen weg.

### OpenTodoFamily • twee telefoons in de praktijk

- De [afvinkactie](https://github.com/OpenTodoApp/OpenTodoFamily/blob/0831bba75b40c902e0654e5acf0317eae91d22d5/internal/household/chores.go#L90-L139) benoemt de dag die iemand zag. De app controleert de status als de server mogelijk wel heeft opgeslagen maar het antwoord verloren ging. [Eenmalig overnemen](https://github.com/OpenTodoApp/OpenTodoFamily/blob/0831bba75b40c902e0654e5acf0317eae91d22d5/internal/household/chores.go#L25-L76) en [de vaste beurt en afwezigheid](https://github.com/OpenTodoApp/OpenTodoFamily/blob/0831bba75b40c902e0654e5acf0317eae91d22d5/internal/household/turns.go#L108-L134) zijn gescheiden.
- De [wachtrij](https://github.com/OpenTodoApp/OpenTodoFamily/blob/0831bba75b40c902e0654e5acf0317eae91d22d5/web/src/live/store.ts#L44-L84) accepteert een beperkte groep acties zonder bereik. De [tests](https://github.com/OpenTodoApp/OpenTodoFamily/blob/0831bba75b40c902e0654e5acf0317eae91d22d5/web/src/live/store.test.ts#L217-L256) behandelen sluiten en heropenen. De [boodschappenlijst](https://github.com/OpenTodoApp/OpenTodoFamily/blob/0831bba75b40c902e0654e5acf0317eae91d22d5/internal/household/shopping.go#L103-L122) krijgt de gewenste toestand doorgegeven. Twee keer ‘gekocht’ blijft gekocht.
- Bij een open scherm gebruikt het project [Server-Sent Events en herstel na slaapstand](https://github.com/OpenTodoApp/OpenTodoFamily/blob/0831bba75b40c902e0654e5acf0317eae91d22d5/web/src/live/store.ts#L305-L331). Een [herinnering per apparaat](https://github.com/OpenTodoApp/OpenTodoFamily/blob/0831bba75b40c902e0654e5acf0317eae91d22d5/internal/server/notify.go#L276-L316) volgt de lokale tijd en wordt alleen voor open werk verzonden. De [tekst op het vergrendelscherm](https://github.com/OpenTodoApp/OpenTodoFamily/blob/0831bba75b40c902e0654e5acf0317eae91d22d5/internal/server/notify.go#L30-L61) noemt geen personen of taken.
- De [installatie](https://github.com/OpenTodoApp/OpenTodoFamily/tree/0831bba75b40c902e0654e5acf0317eae91d22d5) omvat ook OpenTodo. Voor onze eigen app past de interactie goed, maar een tweede taaksysteem zou onnodig beheer toevoegen.

### Vertaling naar eigen code

| Referentie | Patroon in SamenThuis | Concrete grens |
|---|---|---|
| Donetick | Een pure functie berekent de volgende datum. Een tweede functie bepaalt wie aan de beurt is. | Eerst vast schema, interval na afronding, op aanvraag en vervolgstap. Geen complexe seizoensregels. |
| OpenChore | Status, tijd, roulatie, ontvangstbewijs en historie worden samen opgeslagen. | Voor twee personen vervallen punten, rollen voor kinderen en goedkeuringswachtrijen. |
| OpenTodoFamily | Beurt-ID, korte persoonlijke lijst, offline acties, SSE en vervanging tijdens afwezigheid. | Eigen API en database. Geen OpenTodo-installatie of externe synchronisatie nodig. |
| Eigen ontwerp | Verantwoordelijkheid, toegewezen werk en uitgevoerde minuten blijven apart. | Geen totaalscore waarin mentale belasting willekeurig naar tijd wordt omgerekend. |

Implementeer deze ideeën zelfstandig. Bij letterlijk hergebruik van code, afbeeldingen of andere bestanden controleer je eerst de betreffende licentie en voorwaarden.

## 3. Wat jullie op de telefoon zien

**Eerste keer.** Maak twee accounts lokaal aan. Bij de eerste aanmelding kiezen jullie samen de proefselectie. Geef elk geactiveerd sjabloon een eigenaar, een startdatum en zo nodig de eerste uitvoerder. Bevestig voermomenten, de wasketen en de geplande weekbelasting apart. Toon een voorbeeldweek vóór opslaan. Eén gebruiker rondt de inrichting af, de andere ziet diezelfde configuratie na aanmelden.

| Scherm | Hoofdactie | Uitwerking |
|---|---|---|
| Vandaag | Afvinken met één tik | Eerst zorgmomenten, dan mijn taken en vrij werk. Toon tijd, uitvoerder, laatste bevestiging en synchronisatiestatus. Voltooide taken blijven ingeklapt bereikbaar. |
| Planning | Week bekijken en verplaatsen | Toon de volgende zeven dagen, met vaste beurten en voorlopige voorspellingen duidelijk onderscheiden. Open een taak voor uitstellen, overslaan of overnemen. |
| Boodschappen | Product toevoegen of afvinken | Eén invoerveld met hoeveelheid, groeperen per categorie als die bekend is. Gekocht staat apart en is direct ongedaan te maken. |
| Balans | Een week samen terugkijken | Toon uitvoertijd, open verantwoordelijkheden, overgenomen werk en taken met hoge mentale belasting per persoon. Tik door naar de onderliggende beurten. |
| Beheer | Sjabloon wijzigen | Categorie, eigenaar, regel, checklist, tijd, belasting, startdatum, pauze en archiveren. Persoonlijke instellingen voor afwezigheid en meldingen. |

**Mobiel gedrag.** Begin bij 360 px breedte. Houd knoppen minstens 44 × 44 CSS-pixels, respecteer veilige schermranden, ondersteun tekstvergroting en toon status ook als tekst. Het afvinkvak is een aparte knop. Een tik op de titel opent details. Na afronden verschijnt kort ‘Ongedaan maken’. Een blijvende verwijzing naar de historie voorkomt tijdsdruk. Laat ‘2 wijzigingen wachten’ staan tot de server bevestigt. Gebruik geen verplichte timers of dagreeksen.

## 4. Functies per release

| Prioriteit | Functie | Implementatie en acceptatie |
|---|---|---|
| P0 • eerste proef | Accounts en privacy | Beide gebruikers zien hetzelfde huishouden. Zonder geldige sessie zijn alle privégegevens afgeschermd. |
| P0 | Vandaag en gezamenlijke historie | Een actieve afronding per beurt. De andere telefoon ververst na bevestiging. |
| P0 | Vaste en roulerende taken | Kies vaste uitvoerder, om de beurt of iedereen. De vaste eigenaar blijft onafhankelijk staan. |
| P0 | Offline zorg en boodschappen | Eerder opgehaalde beurten afvinken en producten toevoegen of kopen. Na een herstart blijven wachtende acties zichtbaar zolang de browseropslag behouden is. |
| P1 • eerste volledige versie | 52 sjablonen, aanpassen en checklist | Importeer eenmaal met stabiele codes. Wijzigingen gelden vanaf de gekozen datum. Eerdere versies blijven leesbaar. |
| P1 | Was en extra werkzaamheden | Eén lading-ID koppelt drie beurten. Een extra kattenbakronde krijgt een eigen ID. |
| P1 | Balans en correcties | Toon de uitvoerder en de geplande persoon. Ondersteun gedeelde minuten en herstellen vanuit historie. |
| P1 | Afwezigheid en melding | Per persoon een periode kiezen, beschikbare vervanging voorstellen en dagelijks hoogstens één samenvatting per apparaat. |
| P2 • na de proefweek | Tijd en energie | Filter open werk op beschikbare minuten en een apart veld voor fysieke inspanning. Laat zorgmomenten zichtbaar. |
| P2 | Koppelingen | Een NFC-link opent hoogstens een beurt ter bevestiging. Een Home Assistant-signaal kan een voorstel maken met een uniek extern gebeurtenisnummer. |

P0 en P1 horen bij het beoogde eindresultaat. P2 is optioneel. De route naar een complete app staat in hoofdstuk 13.

## 5. Hoe de planning werkt

Een sjabloon beschrijft het werk, een rooster bepaalt wanneer het terugkomt en een beurt is één uitvoerbaar moment. De server is verantwoordelijk voor deze berekening. Telefoons mogen vooruit laten zien wat waarschijnlijk volgt. Alleen door de server uitgegeven beurten kunnen ze offline afronden.

| Regel | Berekening | Voorbeeld |
|---|---|---|
| daily | Lokale datum plus een vast benoemd tijdvak | Katten voeren heeft ‘ochtend’ en ‘avond’. Kies de tijden zelf. |
| weekly | Volgende geselecteerde ISO-weekdag, maandag is 1 | Badkamer blijft op zaterdag, ook als je maandag inhaalt. |
| monthly | Startmaand plus N maanden op de gekozen dag | Bij dag 31 valt februari op de laatste dag. In maart geldt weer 31. |
| after_done | Lokale uitvoerdatum plus N kalenderdagen | Maandag bed verschoond wordt volgende maandag. Tel vanaf de uitvoering, ook als de telefoon dinsdag synchroniseert. |
| manual | Alleen maken op verzoek met een uniek volgnummer | Lege keukenrol vervangen of een reparatie starten. |
| after_step | Voorgaande stap afgerond, zelfde keten-ID | Na T35 volgt T09, na T09 volgt T36. De gebruiker bevestigt zelf wanneer de machine klaar is. |

**Planner.** Draai bij opstarten, bij iedere lokale dagwissel, na een relevante mutatie en elke minuut als herstelcontrole. Controleer bij opstarten ook de laatste verwerkte kalenderdag. Gebruik één lokale tijdzone Europe/Amsterdam. Bewaar origineel geplande datum en tijdvak los van het actuele tijdstip. Gebruik lokale kalenderberekening en zet het resultaat om naar UTC. Een niet-bestaande tijd tijdens de voorjaarswissel schuift naar de eerstvolgende geldige minuut. Bij een dubbele tijd in de herfst geldt de eerste. Test deze regels expliciet.

**Inhalen.** Bij carry_one blijft hooguit één achterstallige beurt per rooster open. Schuif haar oorspronkelijke datum niet op en toon ‘sinds dinsdag’. Na afronding zoek je de eerste toekomstige roosterpositie. Gemiste tussenposities leveren geen extra minuten of wisselingen op. Bij review blijven zorgmomenten afzonderlijk zichtbaar. Markeer een gemist tijdvak als ‘controle nodig’. Een oude offline bevestiging met verouderde versie moet dan worden nagekeken. Een melding dat de telefoon nog niet gesynchroniseerd is zegt niets over de feitelijke verzorging.

**Vooruitkijken.** Geef de komende zeven dagen als berekende voorbeelden terug. Houd open zorgmomenten afzonderlijk bij, ook na uitval. Maak geen definitieve toekomstige roulatie op basis van nog niet verrichte taken. Als de mini-pc uitstaat tijdens de overgang naar een nieuwe dag, kan de telefoon alleen reeds ontvangen beurten afvinken. Toon ‘Planning bijwerken zodra de server bereikbaar is’. Bij zorg expliciet de laatste bevestigde tijd en persoon vermelden.

**Bewerken.** Sluit het oude rooster af op de eerste dag waarop het nieuwe geldt. Controleer dat periodes niet overlappen. Sluit een nog open beurt alleen na een expliciete keuze. Anders gaat de nieuwe regel in na afhandeling. Bewaar een kopie van titel, minuten, belasting en checklist bij de beurt. Zo verandert het vorige weekoverzicht niet als iemand een sjabloon bewerkt.

### Status en roulatie

| Handeling | Status en volgende beurt |
|---|---|
| Overnemen | Verander alleen assigned. Bewaar planned en owner_at_plan. Alleen online en met actuele versie. |
| Uitstellen | Dezelfde ID, nieuwe due_at en hogere versie. De beurtvolgorde blijft gelijk. |
| Overslaan | Sluit met skipped en 0 minuten. Dezelfde persoon blijft aan de beurt. Bij after_done bereken je de volgende poging vanaf de overgeslagen vervaldag tot deze in de toekomst ligt. |
| Afronden | Sla de werkelijke uitvoerder op. Bij om de beurt volgt de andere persoon. Bij een gezamenlijke uitvoering bepaalt de gekozen hoofduitvoerder de volgende beurt. |
| Een van beiden weg | Bewaar de gewone beurtvolgorde en plan de beschikbare persoon als vervanger. Een tijdelijke vervanging verandert de bewaarde volgorde niet. |
| Beiden weg | Pauzeer regulier werk. Sluit zorg nooit stilzwijgend af. Vraag wie de externe verzorging regelt. |
| Ongedaan maken | Zolang een lokale actie nog nooit verstuurd is, mag de telefoon deze intrekken. Na verzending eerst het resultaat achterhalen. Trek daarna de specifieke afronding online in en herstel de vorige beurtvolgorde. Bij een reeds gebruikte vervolgtaak is handmatige correctie nodig. |

Bij de was activeer je T35, T09 en T36 samen. Na ‘was gestart’ krijgt de volgende stap een wachtstatus in de interface tot de gebruiker aangeeft dat de was klaar is. Een nieuwe lading heeft een nieuwe keten-ID. De drie actieve tijden tellen op, machinetijd telt niet. De keten zelf levert geen extra minuten.

## 6. Balans zonder dubbeltellingen

- Week loopt van maandag 00.00 tot de volgende maandag 00.00 in Amsterdam. Groepeer op done_at, filter ingetrokken afrondingen weg en toon latere correcties in de oorspronkelijke week.
- Sommeer de persoonsminuten uit effort. Zet ‘geschat’ bij standaardwaarden. Is er nog geen activiteit, toon dan ‘nog geen gegevens’. Een percentage zonder noemer is onbruikbaar.
- Toon eigenaarschap apart als aantal actieve sjablonen per niveau op dit moment. Voor historisch overzicht geldt de eigenaar die bij de beurt is bewaard. Een overdracht verandert het verleden niet.
- Een checklist is standaard een geheugensteun. Alleen zelfstandige taken krijgen eigen tijd. Als de glasronde bij afval is geboekt, tel dezelfde minuten niet opnieuw bij lege potjes. Laat bij een combinatie één tijdpost toe en markeer de rest als inbegrepen, met nul extra minuten.
- Aanpassen van echte minuten is optioneel. ‘Samen gedaan’ opent twee velden. Bij 10 minuten samen kun je 5 en 5 invoeren voor verdeeld werk of 10 en 10 als beiden tien minuten actief waren.

**Rekenvoorbeeld.** Margot plant de maaltijden in 25 minuten. Michal doet 50 minuten boodschappen. Ze koken samen met respectievelijk 15 en 20 actieve minuten. De balans toont Margot 40 minuten en Michal 70 minuten, dus ongeveer 36% en 64%. Het verantwoordelijke werk wordt apart getoond. De app doet geen uitspraak over wie harder heeft gewerkt.

## 7. Repository en datamodel

Houd één private repository aan. De browser kent geen SQL en de planner kent geen HTTP. Elke wijziging doorloopt dezelfde serverfunctie, ook als een beheeractie of integratie later de bron is.

| Locatie in de beoogde repository | Verantwoordelijkheid |
|---|---|
| cmd/samenthuis | Entrypoint voor serve, migrate, user, seed, health, backup en herstel |
| internal/httpapi | Routes, sessiecontrole, invoervalidatie, foutcodes en SSE |
| internal/planning | Kalender, herhaling, tijdzones, afwezigheid en wissels met injecteerbare klok |
| internal/household | Beurtacties, boodschappen, minuten, idempotentie en transactiegrenzen |
| internal/storage | SQLite-verbinding, sqlc-uitvoer, migraties en back-up |
| internal/notify | Dagoverzicht en opschonen van verlopen pushabonnementen |
| web/src | Schermen, componenten, toegankelijkheid, browseropslag en wachtrij |
| web/dist | Tijdelijke builduitvoer. Kopieer in de Go-build naar het embed-pad in hetzelfde Go-pakket als het embed-directief. |
| db, data, api, tests, ops | Startbestanden uit het ontwerppakket. Houd testgegevens gescheiden van echte data. |

### Contract van de database

Het pakket bevat de uitvoerbare basis in `db/001_core.sql`. Een database hoort bij één huishouden. De twee unieke posities 1 en 2 begrenzen het aantal accounts. Alle normale acties leiden de gebruiker af uit de sessie. Een verzoek mag nooit zelf bepalen namens wie het is aangemeld.

| Tabel | Functie en controles |
|---|---|
| home, member | Tijdzone, generatiecode epoch, oplopende revisie en twee vaste gebruikers. Wijzig bij herstel de epoch. |
| task, schedule | Stabiele T-code, huidige eigenaar en roosterhistorie met exclusieve einddatum. De server valideert JSON-regels en overlap. |
| occurrence | Uniek per rooster, oorspronkelijke dag en tijdvak. Voor manual is het tijdvak een unieke actie-ID. Voor een vervolgstap is het de ID van de vorige beurt. |
| completion, effort | Hoogstens één actieve afronding per beurt. Een tot twee tijdregels, maximaal één per persoon. De server schrijft deze in dezelfde transactie. |
| receipt | Per ingelogde gebruiker en actie-ID een vaste samenvatting van het verzoek en het oorspronkelijke resultaat. Bewaar in versie 1 gedurende de levensduur van het huishouden. |
| activity | Eén regel per geaccepteerde wijziging, inclusief wie, wanneer en welke velden. Houd gevoelige vrije tekst buiten logging. |
| grocery | Product-ID per aankoop, versie en toestand. Een gedeeltelijke unieke index voorkomt twee open regels voor dezelfde genormaliseerde aanduiding. |
| absence, reminder | Afwezigheid per persoon en maximum van één melding per apparaat, dag en soort. |

**Nog toevoegen tijdens bouw.** Migratie 002 voegt de sessietabel van de gekozen bibliotheek toe, plus een tabel voor plannercontrolepunten. Migratie 003 voegt apparaatabonnementen, opt-in, gekozen uur en verzendpogingen toe. Maak een aparte tabel voor blijvende voortgang per checklistregel als beide personen die tegelijk moeten kunnen wijzigen. Het initiële schema bewaart de checklist als tekststructuur.

Configureer WAL op een lokale schijf. Stel per verbinding foreign_keys=ON, busy_timeout=5000 en synchronous=FULL in. Houd transacties kort en gebruik één schrijfverbinding met BEGIN IMMEDIATE. Stel maximaal enkele leesverbindingen in. Gebruik een recente onderhouden SQLite-versie en log de werkelijke bibliotheekversie bij opstarten. Commit vóór enige netwerkactie. Laat drukke of falende opslag nooit als succes aan de telefoon zien.

## 8. API van de eerste versie

Dezelfde origin levert interface en API. Gebruik HTTPS buiten de lokale proef. Kloktijden zijn Amsterdamse HH:MM, kalenderdagen YYYY-MM-DD en tijdstempels gehele Unix-milliseconden.

| Methode en pad | Contract |
|---|---|
| GET /healthz en /readyz | Procescontrole en gereedheid van schema en planner. |
| POST /api/v1/session | JSON met Name en Password. De server zet een sessiecookie. |
| GET /api/v1/session | Actor, Name, Epoch, Rev en CSRF voor de actieve sessie. |
| POST /api/v1/logout | Sessie intrekken. Handel de lokale wachtrij eerst af. Intrekken van push is apart. |
| GET /api/v1/snapshot | Eén leestransactie met sessie, sjablonen, kalender, roosterverwachting, beurten inclusief historie, boodschappen en weektotalen. |
| GET /api/v1/events | SSE met revisienummer. Lees bij een signaal de snapshot opnieuw. |
| POST /api/v1/actions | Eén JSON-object volgens [het ingebedde schema](../api/action.schema.json). Maximaal 16 KiB. |
| POST /api/v1/push | Enabled en Subscription voor dit apparaat. |

Stuur bij POST de ingestelde Origin en behalve bij aanmelden de sessiewaarde in X-CSRF. Gebruik de exacte hoofdletters uit [het uitvoerbare voorbeeld](../api/voorbeeld.json). Vervang Epoch, Target en Version door actuele waarden en geef elke nieuwe actie een eigen ID. Bij herhaling blijven ID en inhoud identiek. Dezelfde persoon ontvangt opnieuw de oorspronkelijke bevestiging met ID en Rev. Oude ontvangstbewijzen van vóór deze wijziging kunnen nog een leeg object teruggeven.

| Kind | Betekenis |
|---|---|
| done, buy, add | Offline toegestaan. At is het optionele uitvoertijdstip. Zonder Minutes gebruikt done de bewaarde schatting. Other is de tijd van de tweede persoon. Voor add is Target de productnaam en Version nul. |
| take, later, skip, undo | Overnemen, tot morgen uitstellen, overslaan of terugdraaien met de actuele beurtversie. |
| correct | Vervang Minutes en Other van een afgeronde wasstap met vervolg. De keten blijft bestaan. |
| edit, schedule, extra | Sjabloon aanpassen, rooster wijzigen vanaf From of een extra beurt maken. Tijden en weekdagen staan oplopend. De nieuwe periode begint vanaf morgen en uiterlijk over één jaar. |
| absence, editAbsence, cancelAbsence | Eigen afwezigheid. Target is bij aanmaak de eigen Actor, daarna de periode-ID. Na wijziging krijgt de periode een nieuwe ID. |

400 betekent ongeldige inhoud, 401 een verlopen sessie, 403 onvoldoende bevoegdheid of mislukte herkomstcontrole, 409 een conflict en 503 een tijdelijke fout. Lees na een conflict de laatste stand. Pas een oude actie nooit automatisch op een andere beurt toe.

## 9. Synchronisatie van telefoon tot telefoon

**Kernregel.** De mini-pc bewaart de gedeelde werkelijkheid. De telefoon toont de laatste bevestigde momentopname plus nog te verzenden acties. Alleen een antwoord van de server kan een actie definitief bevestigen. De app onderscheidt ‘op dit toestel bewaard’, ‘gedeeld’ en ‘controle nodig’.

### 9.1 Verbinding en lokale opslag

1. Na online aanmelden haalt de app een snapshot op. De service worker bewaart alleen de versiegebonden appbestanden, lettertypen en iconen. Sla nooit een sessieantwoord, /api-pad of persoonlijke HTML op in de algemene HTTP-cache. Gebruik voor persoonlijke antwoorden Cache-Control: no-store.
2. Geef IndexedDB aparte opslag per origin, epoch en lid. Bewaar een bevestigde snapshot, een oplopend lokaal volgnummer, een wachtrij van verzoeken en afgewezen acties. Bewaar geen wachtwoord of sessie-ID in IndexedDB.
3. Bij een tik schrijft de app eerst de volledige actie en het volgnummer in één lokale transactie. Pas na succesvolle opslag toont hij het voorlopige vinkje. Bij volle of geweigerde opslag is offline wijzigen uitgeschakeld. Meld de fout en bied online opnieuw proberen aan.
4. Wanneer de verbinding terugkomt, vraag eerst de sessie en epoch op. Verzend alleen voor hetzelfde account en dezelfde generatie. Een verlopen sessie pauzeert de rij. Na aanmelden als de andere persoon blijft de vorige rij afgeschermd.
5. Verwerk per telefoon één verzoek tegelijk. Een tweede tabblad gebruikt waar beschikbaar een Web Lock. Ook zonder lock moet de server dubbele verzending herkennen. Een herstart mag een onbevestigde actie opnieuw versturen met exact dezelfde ID en inhoud.
6. Verwerk het antwoord in IndexedDB. Houd een bevestigde wijziging zichtbaar tot de nieuwe snapshot ten minste de geretourneerde revisie heeft. Een oudere GET mag een recentere snapshot nooit vervangen. Pas de overgebleven lokale acties opnieuw toe op de nieuwe toestand.
7. Toon het laatste succesvolle synchronisatiemoment. Vraag waar beschikbaar blijvende browseropslag aan. Een browser of gebruiker kan lokale gegevens verwijderen. Een nog niet gedeelde actie kan daardoor verloren gaan. Meld dit vóór uitloggen, cache wissen of een ingrijpende update.

### 9.2 Schrijven op de mini-pc

Volg deze volgorde voor elke mutatie. De controle op een eerdere ontvangst komt vóór de versiecontrole. Daardoor krijgt een telefoon na een verloren antwoord dezelfde bevestiging.

```text
controleer sessie, origin, CSRF, formaat en epoch
start korte schrijftransactie
zoek ontvangstbewijs op persoon en actie-ID
  zelfde inhoud  → retourneer eerder antwoord
  andere inhoud  → weiger hergebruik
lees doel en controleer bevoegdheid en huidige status
  doel al bereikt → bevestig bestaande status zonder extra tijd
  versie achterhaald → geef conflict met actuele status
pas wijziging toe met verwachte versie en status als voorwaarde
schrijf afronding, tijdregels, beurtwisseling en vervolgwerk samen
verhoog revisie en schrijf historie bij een echte verandering
bewaar ontvangstbewijs met resultaat
commit
meld de revisie aan geopende schermen en stuur het antwoord
```

Definieer de inhoudscontrole op de gevalideerde, canoniek gemaakte velden inclusief doel, versienummer en tijd. Dezelfde sleutel met andere gegevens geeft 409. Bewaar ook het resultaat van een geldige, reeds uitgevoerde actie. Een conflict dat de gebruiker oplost krijgt een nieuwe actie-ID. Een storing vóór commit mag geen succesvol ontvangstbewijs achterlaten.

### 9.3 Verversen en herstel

Houd één EventSource per geopend scherm met een cookie op dezelfde origin. Stuur bij het verbinden de huidige epoch en revisie, na elke wijziging een klein signaal en elke 20 seconden een commentaarregel om de verbinding actief te houden. Controleer bij langdurige verbindingen ook of de sessie nog geldig is. Sluit de stream bij uitloggen.

Een hoger revisienummer start een nieuwe snapshot. Bundel meerdere signalen binnen 250 ms tot één aanvraag. Vernieuw zodra het scherm terugkeert op de voorgrond, na het online-event en bij de lokale dagwissel. Als SSE wegvalt, controleer tijdens zichtbaar gebruik om de 30 seconden de revisie met een conditionele GET. Neem ook de lokale dag mee in de ETag. Bij een nieuwe sessie of epoch altijd volledig ophalen. Stop periodieke aanvragen wanneer het scherm verborgen is.

De wachtrij loopt bij het opstarten, na nieuwe invoer, na herstel van bereik en bij terugkeer uit slaapstand. Achtergrondsynchronisatie mag helpen waar beschikbaar. iPhone en Android hoeven geen code te blijven uitvoeren als het scherm dicht is. Web Push stuurt een melding en is geen bewijs dat een mutatie is verwerkt.

### 9.4 Conflicten en gebruikersmeldingen

| Situatie | Server | Wat de gebruiker merkt |
|---|---|---|
| Verzoek opgeslagen, antwoord kwijt | Zelfde actie-ID geeft hetzelfde resultaat | Geen extra tijd of wissel |
| Twee personen vinken dezelfde beurt af | Eerste commit wint. Tweede krijgt already_done met uitvoerder | ‘Al gedaan door Margot om 08.12’ en optie om samenwerk te corrigeren |
| Oude offline beurt is uitgesteld of overgedragen | 409 bij afwijkende versie. Nooit op een nieuwe beurt toepassen | ‘Planning is gewijzigd. Controleer deze beurt.’ |
| Twee keer ‘melk’ toevoegen | Vergelijk getrimde naam, hoofdletters en witruimte. Zelfde hoeveelheid geeft bestaande ID terug | Eén open regel. Koppel eventuele latere lokale vinkjes aan de teruggegeven ID als de bedoeling gelijk blijft |
| Hoeveelheden verschillen | Geen automatische optelling. 409 met beide waarden | Kies behoud, vervang of voeg apart product met herkenbare variant toe |
| Melk al opnieuw gekocht | Een nieuwe aankoop krijgt eigen ID. Een actie op de oude regel blijft daar | De nieuwe melk blijft open |
| Product verwijderd of regel ingetrokken | 404 of 410 op het oude doel. Maak niets opnieuw aan | Toon de geweigerde wijziging bij ‘controle nodig’ |
| Netwerkfout, 408, 429 of 5xx | Opnieuw proberen na circa 1, 2, 4, 8, 16 en maximaal 60 seconden met lichte spreiding. Respecteer Retry-After | Na herhaald falen pauzeren tot de volgende verbinding of handmatige poging |
| 401 of 403 | Vraag opnieuw aanmelding of vernieuw CSRF eenmaal. Blokkeer bij blijvende weigering | Gegevens blijven lokaal bij hetzelfde account |
| 422 of onbekend formaat | Afzonderen voor correctie, behoud foutreden | Andere onafhankelijke acties kunnen verder |
| Herstelde back-up heeft andere epoch | Weiger oude opdrachten voor automatische verwerking | Lees nieuwe stand. Laat oude acties één voor één controleren |

**Volgorde bij conflicten.** Blokkeer alle afhankelijke acties op hetzelfde doel tot de eerste is opgelost. Onafhankelijke boodschappen mogen verder. Als een gebruiker een ongezonden nieuw product meteen afvinkt, mag de client beide acties combineren zolang er nog geen verzoek is begonnen. Na een onduidelijk antwoord moet eerst het oorspronkelijke resultaat worden achterhaald.

### 9.5 Praktijkproef in de supermarkt

```mermaid
sequenceDiagram
    participant A as iPhone
    participant S as Mini-pc
    participant B as Android
    Note over A: Offline op revisie 41
    A->>A: Bewaar Melk gekocht
    B->>S: Voeg Brood toe
    S-->>B: Revisie 42
    Note over A: Weer verbonden
    A->>S: Stuur bewaarde actie voor Melk
    S-->>A: Opgeslagen op revisie 43
    S-->>B: Revisie 43 beschikbaar
    B->>S: Haal nieuwe stand op
    S-->>B: Brood open en Melk gekocht
    A->>S: Haal nieuwe stand op
    S-->>A: Brood open en Melk gekocht
```

1. Beide telefoons hebben revisie 41. Margot heeft geen bereik, tikt Melk aan en ziet ‘1 wijziging wacht’.
2. Michal voegt thuis Brood toe. De server komt op revisie 42. De versie van Melk blijft ongewijzigd.
3. Margot opent de app met bereik. De server vergelijkt de versie van Melk. Brood veroorzaakt geen conflict omdat het een andere regel is.
4. De server bevestigt Melk op revisie 43. Beide schermen tonen Brood open en Melk gekocht. Ook als het antwoord verdwijnt mag opnieuw versturen de lijst niet nogmaals wijzigen.

## 10. Accounts, privacy en meldingen

- Geef beide personen dezelfde gebruiksrechten in de app. Alleen de lokale beheerder kan accounts herstellen of aanmaken. Geen openbaar registratieformulier. De server controleert of het verzoek bij het actieve huishouden en de ingelogde persoon hoort.
- Gebruik een onderhouden Argon2id-implementatie met automatische salts, actuele OWASP-instellingen en aanmeldvertraging. Sla alleen de wachtwoordhash op. Gebruik een sessiecookie met __Host-voorvoegsel, Secure, HttpOnly, SameSite=Lax, Path=/ en zonder Domain. Vernieuw het sessienummer bij aanmelden. Richtwaarde 14 dagen inactiviteit en 30 dagen maximale duur.
- Controleer Origin en een CSRF-token voor schrijfacties, ook bij online beheer. Schakel publieke CORS-toegang uit. Vertrouw alleen de ingestelde origin en de lokale proxy. Log actie-ID, status en duur. Houd wachtwoorden, cookies, boodschappen en pushadressen uit de logs.
- Offline lezen veronderstelt een privételefoon met schermvergrendeling. De app kan offline geen ingetrokken sessie controleren. Bied een instelling om lokale opslag van persoonlijke data uit te zetten. Verwijder gegevens bij bewust uitloggen na afhandeling van de wachtrij.
- Push staat eerst uit. Vraag toestemming via een expliciete knop per apparaat. Gebruik een onderhouden Web Push-bibliotheek, bewaar VAPID-sleutels buiten Git en neem ze versleuteld mee in herstel. Valideer bestemmingen van abonnementen tegen bekende pushdiensten. Stop bij verlopen abonnementen en verwijder ze na 404 of 410.
- Eén neutraal dagbericht op het gekozen uur bij open werk. Claim eerst de unieke meldingsregel in SQLite, verstuur daarna buiten de transactie. Na een onzekere uitkomst geen automatische dubbele verzending. Laat oude samenvattingen na hun venster vervallen. Een bericht toont geen taakdetails op het vergrendelscherm.
- De pushdienst van de browser is extern. Openen van de melding vereist toegang tot de mini-pc om te verversen. Het rooster en de lijst werken ook met meldingen uit.

## 11. Installatie op de mini-pc

**Aanname voor dit draaiboek.** Ubuntu Server 24.04 LTS of een vergelijkbare Linux-VM met lokale SSD. Bij Proxmox kan de app in een kleine Linux-VM draaien. Start als proef met 1 à 2 vCPU, 2 GB RAM en 10 GB disk voor de runtime. De containerbuild draait bij GitHub. Meet dit op de eigen machine. De bestaande host hoeft niet opnieuw geïnstalleerd te worden.

### 11.1 Wat vandaag al kan

1. Controleer architectuur, vrije schijfruimte, tijdsynchronisatie en welke poorten al in gebruik zijn. Kies een naam voor de mini-pc zonder persoonlijke details.
2. Installeer Docker Engine met de Compose-plug-in via de distributiespecifieke instructies in de bronnenlijst. Controleer met onderstaande commando’s. Gebruik een account dat al Docker mag beheren.
3. Installeer Tailscale op de host en beide telefoons. Geef ieder een eigen identiteit. Zorg dat het privénetwerk via toegangsregels alleen de bedoelde gebruikers toegang geeft tot de HTTPS-poort. Controleer bestaande brede regels die toegang alsnog kunnen toestaan.
4. Houd SSH en Docker buiten de toegang voor gewone appgebruikers. Gebruik een eigen hostnaam of poort voor SamenThuis. Controleer bestaande Serve-configuratie voordat je een route instelt.

```bash
uname -m
df -h
timedatectl status
docker version
docker compose version
tailscale status
tailscale serve status
```

Als Tailscale nog niet aangemeld is, voer op de host `sudo tailscale up` uit en volg de aanmelding. Controleer in de beheeromgeving of MagicDNS en HTTPS-certificaten beschikbaar zijn. Maak geen publieke routerpoort of Funnel aan. Een eigen domein is voor deze opzet overbodig.

### 11.2 Ontwikkelomgeving en build

De repository heet bij voorkeur [michaldewit/samenthuis](https://github.com/michaldewit/samenthuis). Het meegeleverde script maakt deze privé aan vanuit een lege start of opent een pull request bij een repository met alleen README.md. Zie de README voor de concrete stappen. Er is geen permanente verbinding van GitHub naar het thuisnetwerk.

De huidige Dockerfile bouwt de Go-statusserver rechtstreeks voor het gekozen platform. Bij het toevoegen van de mobiele app zijn de volgende wijzigingen nodig.

1. Gebruik het bestaande go.mod en werk de module-URL bij als de repository verhuist. Gebruik de Vite-template react-ts voor de map web. Leg afhankelijkheden vast in go.sum en package-lock.json. Maak een versiebeheerbestand voor de Go-, Node- en sqlc-toolversies.
2. Gebruik bij lokale ontwikkeling een Vite-proxy voor /api naar de Go-server. Gebruik op echte telefoons één HTTPS-origin. Houd de productiecache uitgeschakeld tijdens gewone lokale ontwikkeling.
3. Breid de bestaande meerfasen-Dockerfile uit met een Node-buildstap. Bouw eerst met npm ci, typecontrole en npm run build. Kopieer de webuitvoer in de Go-build en embed ook migraties en sjablonen. Maak één Linux-binary voor de architectuur van de mini-pc.
4. Het uiteindelijke image bevat `/samenthuis` als entrypoint, vertrouwde CA-certificaten en de ingesloten bestanden. Draai als 10001:10001. Gebruik de gezondheidscontrole uit het voorbeeld. Laat serve weigeren te starten bij een onbekende databaseversie.
5. Werk .dockerignore en .gitignore bij voor echte databestanden, lokale configuratie, exports, tokens, node_modules en testuitvoer. Houd de openbare sjablooncatalogus in de broncode. Runtimegegevens staan in een aparte map.

### 11.3 Eerste uitrol vanaf GHCR

De proefserver heeft alleen de routes /, /healthz en /readyz. De controles bevestigen voor deze proef alleen dat het proces antwoordt. Alle andere paden krijgen 404. Bij ST-02 moet readyz ook de database, migratiestatus en later de planner controleren. Er is in deze fase geen inlogscherm en de container gebruikt nog geen persoonsgegevens.

1. Zet de GitHub-instellingen uit hoofdstuk 13 klaar. Publiceer na de eerste succesvolle tests een tag, bijvoorbeeld v0.1.0. Controleer in GitHub dat de package en repository privé zijn. Download image.txt van de gekozen release. Controleer de releasegegevens en neem de eigen publieke Cosign-sleutel via een vertrouwd kanaal mee.
2. Installeer op de mini-pc Docker Compose met ondersteuning voor --wait, curl, flock, Tailscale en Cosign 3. Gebruik één beheeraccount voor Docker-login en updates. Maak onderstaande mappen aan op een vrije locatie. Bij rootless Docker moet je de UID-koppeling controleren.
3. Kopieer ops/compose.example.yaml als compose.yaml, ops/env.example als .env, ops/update.sh als update.sh en de publieke sleutel als cosign.pub naar die map. Vul ST_ORIGIN in met de daadwerkelijke HTTPS-origin van Tailscale zonder afsluitende slash. De nulwaarde van ST_IMAGE wordt door de update vervangen. Laat de sleutel en het script alleen door de beheerder wijzigen.

```bash
sudo install -d -m 0750 -o "$(id -u)" -g "$(id -g)" /opt/samenthuis
cd /opt/samenthuis
sudo install -d -m 0700 -o 10001 -g 10001 data exports
```

Meld aan met een GitHub classic PAT met uitsluitend read:packages voor een account met leestoegang tot het package. Vul dit in bij de interactieve wachtwoordvraag van Docker. Gebruik een Docker-credentialhelper op de host. Bewaar dit token buiten de repository en de appcontainer. De tokenrechten gelden voor de packages waar de identiteit bij mag. Voor strikte isolatie kan een afzonderlijk leesaccount worden gebruikt.

```bash
cd /opt/samenthuis
chmod 600 .env
docker login ghcr.io -u michaldewit
docker compose config --quiet
bash update.sh "$(cat image.txt)"
docker compose ps
curl --fail http://127.0.0.1:8787/readyz
```

Controleer vóór de Serve-opdracht dat de bestaande HTTPS-route vrij is. Gebruik bij een bezette route een eigen vrije HTTPS-poort en pas de origin en toegangsregels daarop aan.

```bash
sudo tailscale serve --bg http://127.0.0.1:8787
tailscale serve status
```

**Updates van de proefserver.** Gebruik per gekozen release opnieuw het bijbehorende image.txt. Het script accepteert uitsluitend een referentie naar het verwachte GHCR-package met SHA-256-digest, controleert de handtekening en haalt exact dat image op. Het bewaart de vorige configuratie en test de nieuwe container. Bij mislukte gezondheidscontrole start het de vorige lokaal aanwezige versie terug als die al draaide. De stap is handmatig gestart om te voorkomen dat ongeteste updates thuis worden geïnstalleerd.

**Overgang naar echte huishoudgegevens.** De labelwaarde st01 moet bij introductie van databasegebruik veranderen. Het huidige script weigert andere fasen. Voeg eerst het back-up- en herstelpad uit hoofdstuk 12 toe. De volgende beheercommando’s zijn voor de toekomstige app en zitten nog niet in de proefserver.

```bash
docker compose run --rm app migrate
docker compose run --rm app user add --seat 1 --name PersoonA
docker compose run --rm app user add --seat 2 --name PersoonB
docker compose run --rm app seed --catalog nl --inactive
```

### 11.4 Telefoons koppelen

Open voor ST-01 op beide telefoons de HTTPS-URL. De volgende installatieprocedure geldt vanaf ST-06, zodra de PWA en accounts beschikbaar zijn.

- **iPhone.** Open de werkelijke URL in Safari, deel de pagina, kies ‘Zet op beginscherm’ en open als webapp. Meld aan vanuit het nieuwe icoon. Activeer meldingen pas na een geslaagde synchronisatie.
- **Android.** Open hetzelfde adres in Chrome. Kies via het menu installeren of toevoegen aan startscherm. Meld aan met het tweede account.
- **Controle.** Zet wifi uit en controleer met mobiele data en Tailscale of beide accounts werken. Zet daarna op één telefoon de verbinding helemaal uit. Controleer het tijdstip van de laatste bevestiging en voer de supermarktproef uit. Test ook een apparaat zonder toegangsrechten.

## 12. Beheer, back-up en herstel

**Doel voor versie 1.** Maximaal één dag verlies van reeds gedeelde gegevens bij volledige schijfuitval. Dat doel geldt alleen bij een geslaagde dagelijkse kopie buiten de mini-pc. Handelingen die uitsluitend nog op een telefoon staan, vallen hierbuiten.

| Moment | Werkwijze | Controle |
|---|---|---|
| Dagelijks 03.30 lokale tijd | Hosttimer roept de backup-opdracht aan. Maak via de SQLite-back-upfunctie een consistent bestand in /exports. Kopieer versleuteld naar een tweede apparaat. | Controleer integriteit, datum en kopieerresultaat. Waarschuw als er na 26 uur geen geslaagde externe kopie is. |
| Wekelijks | Controleer vrije ruimte, recente fouten, laatste back-up en beschikbare patches. | Bewaar bijvoorbeeld 7 dagkopieën en 4 weekkopieën. Verwijder pas na een bewezen nieuwe kopie. |
| Voor elke upgrade | Noteer imageversie, maak back-up, bouw of haal geteste nieuwe tag op en stop de oude app voor schemawijzigingen. | Draai migratie en start de nieuwe tag. Controleer readyz, beide accounts en één proefmutatie. |
| Elk kwartaal | Herstel naar geïsoleerde map met meldingen uit. Controleer integriteit, verwijzingen en aantallen. | Test aanmelding en oude historie. Verwijder de proefkopie pas na controle. |

**Herstelprocedure bij een mislukte upgrade**

1. Stop de app. Bewaar de volledige defecte datamap inclusief eventuele WAL- en SHM-bestanden apart. Kopieer nooit alleen een actieve home.db als back-up.
2. Maak een lege vervangende datamap met juiste rechten. Herstel een gecontroleerde kopie en selecteer de bijbehorende oude imagetag. Herstel benodigde configuratie en eventuele VAPID-sleutels.
3. Laat de herstelopdracht integrity_check en foreign_key_check uitvoeren. Vervang de epoch, trek sessies in, blokkeer oude meldingen en start met push uit.
4. Laat beide personen opnieuw aanmelden. Toon bij een andere epoch de oude lokale wachtrij in een apart overzicht. Verwerk oude handelingen alleen na handmatige bevestiging tegen de nieuwe toestand.
5. Controleer de laatste voeding, open boodschappen, weektotalen en dagplanning. Schakel daarna nieuwe meldingen en back-ups weer in.

## 13. GitHub, Codex en bouwvolgorde

Gebruik per regel een afzonderlijk issue met de genoemde acceptatieproef. Gebruik pull requests en controleer de resultaten vóór de merge. Voor private repositories vereist afgedwongen branchbescherming een passend betaald GitHub-plan. Het gratis traject gebruikt handmatige review voor gewone wijzigingen, automatische controles voor beveiligingsupdates en een aparte releasecontrole. Bewaar de architectuur in docs en leg in AGENTS.md vast hoe te starten, testen en migreren. Laat een agent altijd met een wegwerpdatabase en fictieve accounts werken.

| Issue | Op te leveren | Gereed wanneer |
|---|---|---|
| ST-01 | Repository, build, foutlogging en gezondheidscontrole | Een schone checkout bouwt zonder handmatige wijzigingen. |
| ST-02 | Eerste migraties, twee accounts en sessies | Derde account geweigerd. Privé-API werkt alleen na aanmelden. |
| ST-03 | Eén taak van scherm tot SQLite en SSE | Beide schermen tonen dezelfde afronding binnen twee seconden op een stabiel lokaal netwerk. |
| ST-04 | Ontvangstbewijzen, transacties en historie | Gelijktijdig afvinken, verloren antwoord en fout vóór commit leveren geen dubbele tijd op. |
| ST-05 | Planner, zomer-/wintertijd en afwezigheid | Herstart herhaalt geen beurt. Een vaste zaterdag en een interval na uitvoering gedragen zich aantoonbaar verschillend. |
| ST-06 | PWA, opslag en herstel wachtrij | Sluiten en opnieuw openen zonder internet behoudt een actie. Een wisseling van gebruiker lekt geen gegevens. |
| ST-07 | Boodschappen en conflicten | Supermarktproef slaagt inclusief oude aankoop en twee verschillende hoeveelheden. |
| ST-08 | Volledige catalogus en beheer | Twee imports geven 52 sjablonen. Twee wasladingen genereren ieder precies hun eigen stappen. |
| ST-09 | Correcties, gedeelde tijd en balans | Voorbeeld uit hoofdstuk 6 geeft 40 en 70 minuten. Een oude week blijft gelijk na wijziging van de schatting. |
| ST-10 | Web Push en privacy | Beide echte telefoons krijgen na opt-in maximaal één dagoverzicht. Weigeren of intrekken laat de app bruikbaar. |
| ST-11 | Uitrol en herstel | Een lege installatie kan een back-up herstellen. Oude wachtrijen worden tegengehouden. |
| ST-12 | Proefweek | Bespreek te veel meldingen, ontbrekende taken, verkeerde tijden en verdeling. Activeer daarna de gewenste rest. |

### CI/CD en verantwoordelijkheden

| Workflow | Wanneer | Doel en grens |
|---|---|---|
| pr.yml | Elke pull request | De controle ‘Tests en beveiliging’ vereist zes geslaagde resultaten, inclusief beide browserprojecten en twee OS-proeven. |
| mobile.yml | Via pr.yml | Twee afzonderlijke projecten met Chromium (Pixel 7) en WebKit (iPhone 15, Safari-achtig). Zie README voor de emulatiegrenzen. |
| device.yml | Via pr.yml | Android Emulator en iOS Simulator testen procesherstel. Zie docs/emulatie.md. |
| ci.yml | Via pr.yml, main, handmatig en vóór publicatie | Python-modelproef met SQLite en back-up, Go vet, racecontrole, Compose-validatie, container starten en readiness controleren en de Renovate-configuratie valideren. Alleen leesrechten. |
| security.yml | Via pr.yml, dagelijks 05.39 UTC, handmatig en vóór publicatie | Trivy scant bestanden en een lokaal gebouwd image. HIGH en CRITICAL blokkeren de betreffende job. |
| renovate.yml | Eigen bot om 05.17, 11.17, 17.17 en 23.17 UTC en handmatig op main | Een push met gewijzigde Renovate-configuratie controleert alleen de inrichting. De geplande runs werken met een tijdelijk token. |
| release.yml | main, handmatig of vX.Y.Z op de main-tip | Na activering volledige PR-controle, beide platforms, SPDX, ondertekende index en manifest. Zie [uitrol](uitrol.md). |

De database- en herstelproef zit in CI. Voeg na de bouw van de webapp TypeScript-controle, Vitest en Playwright voor Chromium en WebKit toe. De huidige workflows bewijzen nog geen mobiele werking. De workflows refereren aan de gebruikte externe Actions via volledige commit-SHA’s. Hercontroleer voorstellen om die versies te wijzigen.

### Eenmalige GitHub-inrichting

- Houd de repository privé en beperk schrijftoegang. Gebruik GitHub-hosted Linux-runners. Start met alleen-lezen als standaard voor GITHUB_TOKEN en bekijk het Actions-verbruik per account. Zonder betaalmethode kunnen runs stoppen zodra het inbegrepen budget is verbruikt.
- Controleer vóór de eerste push naar GHCR of een package met dezelfde naam al bestaat en privé is. Nieuwe packages zijn standaard privé. Controleer na publicatie apart de zichtbaarheid en Actions-toegang. Houd de releasevariabele uit bij twijfel. Het image mag nooit echte data bevatten.
- Maak buiten de repository een afzonderlijk Cosign-sleutelpaar via cosign generate-key-pair. Bewaar het versleutelde sleutelbestand en wachtwoord veilig. Zet de inhoud van cosign.key in het Actions-geheim COSIGN_PRIVATE_KEY en het wachtwoord in COSIGN_PASSWORD. Zet de inhoud van cosign.pub in de Actions-variabele COSIGN_PUBLIC_KEY. Plaats de oorspronkelijke publieke sleutel rechtstreeks op de mini-pc. Deel nooit de privésleutel met de mini-pc.
- Deze private opzet gebruikt eigen sleutelverificatie zonder publicatie in een openbaar transparantielog. De host controleert de handtekening met de lokale vertrouwde sleutel. Een extern log levert hier dus geen extra bewijs. Houd schrijfrechten voor workflows beperkt en roteer sleutels bij verlies.
- Zet RELEASE_ENABLED pas na bovenstaande controles op true. De releasejob gebruikt alleen tijdens publicatie schrijfbevoegdheid voor packages en repository-inhoud. Zonder deze variabele kan een tag tests starten zonder image. Controleer altijd de publicatiejob en image.txt. Maak een volgende versie met een nieuwe tag, hergebruik geen tag.

### Automatische beveiligingsupdates

1. Zet in [GitHub Code security](https://github.com/michaldewit/samenthuis/settings/security_analysis) Dependency graph en Dependabot alerts aan. Laat Dependabot security updates uit om dubbele voorstellen te voorkomen. Renovate gebruikt ook OSV voor ondersteunde directe afhankelijkheden.
2. Kies één bot. Installeer voor de eenvoudigste route de [gehoste Renovate-app](https://github.com/apps/renovate) met **Only select repositories** en uitsluitend **michaldewit/samenthuis**. De externe dienst krijgt toegang tot de privécode en bepaalt de uitvoertijden. Laat RENOVATE_CLIENT_ID in deze variant leeg. De melding over een uitgeschakelde eigen bot is dan normaal.
3. Als je Renovate zelf via Actions wilt draaien, gebruik dan in plaats daarvan een eigen GitHub App voor alleen deze repository. Geef Contents, Pull requests en Workflows schrijftoegang en Checks, Commit statuses en Dependabot alerts leestoegang. Sla de privésleutel op als [Actions-geheim](https://github.com/michaldewit/samenthuis/settings/secrets/actions) RENOVATE_PRIVATE_KEY en de client-ID als [Actions-variabele](https://github.com/michaldewit/samenthuis/settings/variables/actions) RENOVATE_CLIENT_ID. Start daarna [Renovate](https://github.com/michaldewit/samenthuis/actions/workflows/renovate.yml) handmatig op main. Controleer de log op meldingen over rechten en het ophalen van alerts.
4. Controleer bij de eerste beveiligings-PR of beide jobs en ‘Tests en beveiliging’ groen zijn. Als branchbescherming beschikbaar is, stel deze laatste controle ook als verplicht in op main. De configuratie op zichzelf dwingt geen beperkingen af voor andere schrijvers.

Gewone updates worden op maandag (UTC) voorgesteld en blijven handmatig. Een herkende kwetsbaarheid met een beschikbare oplossing krijgt voorrang, een eigen PR met [SECURITY] en de laagste passende herstelde versie. Ook een noodzakelijke grote versieovergang kan zo worden samengevoegd. Renovate controleert zelf de teststatus bij een volgende run. Bij een achterstand op main moet de branch eerst worden bijgewerkt en opnieuw getest. Zonder geslaagde controles of bij conflicten blijft de PR open.

Trivy blokkeert bij HIGH en CRITICAL. Bevindingen die alleen Trivy ziet, een kwetsbare compiler of een ontbrekende gepatchte versie kunnen handmatig werk vereisen. Controleer de scanlog bij een rode run. Als meerdere blokkades elkaar tegenhouden, beoordeel en test de oplossingen samen. Een merge op main maakt geen tag en verandert niets op de mini-pc.

### Versiebeheer en toekomstige automatisering

Volg voor automatische versies en optionele expliciete tags de [uitrolprocedure](uitrol.md). Bewaar de vorige digest en bijbehorende back-up.

## 14. Verificatie en open punten

Een losse proef in Python met SQLite 3.55.0 gebruikte twee gelijktijdige databaseverbindingen, een unieke index voor actieve afrondingen, een verzoekregister en een transactie per actie. Alle 100 paren leverden elk één actieve afronding en één beurtwisseling op. De 200 opnieuw ingestuurde verzoeken veranderden het totaal niet. Bij 10 minuten per beurt bleef de uitkomst 1.000 minuten. Ook een afgebroken transactie, hergebruik van een actie-ID voor een andere beurt en aparte ochtend- en avondmomenten zijn gecontroleerd.

Een aparte kalenderproef voor Amsterdam hield 08.00 uur vast op 28 maart en 31 oktober 2027. Tussen opeenvolgende lokale ochtenden zat respectievelijk 23 en 25 uur. Dit zijn afzonderlijke technische proeven. De Go-server, de telefoons en de mini-pc zijn nog niet getest.

**Nieuwe, reproduceerbare controle.** Voer na uitpakken vanuit de map met README.md `python3 tests/controle.py` uit met Python 3.11 of hoger, SQLite 3.37 of hoger met JSON-functies en de tijdzonegegevens voor Amsterdam. De proef maakt in een tijdelijke map een lege database, laadt de 52 sjablonen en werkt zonder netwerk. Er zijn geen echte inloggegevens nodig.

Bij de nieuwe proef hadden 100 gelijktijdige paren en 200 herhalingen samen 100 mutaties en 700 minuten, nu met 7 minuten per testbeurt. Dit is een afzonderlijke proef van de eerdere 10-minutentest. Ook zijn een afgebroken transactie, aparte ochtend- en avondbeurten, een oude aankoop, unieke actieve afrondingen en leesbaarheid van een SQLite-back-up gecontroleerd. De proef test geen gekoppelde mobiele apparaten, Go-implementatie of volledige planning.

**Controle van de GitHub-versie.** De scripts voor import en lokale uitrol zijn met tijdelijke Git-repositories en vervangende testprogramma’s gecontroleerd. De YAML-bestanden zijn gelezen en de Bash-fragmenten op syntaxis gecontroleerd. De echte GitHub Actions-run, Go-build, Cosign-handtekening, GHCR-publicatie en installatie moeten nog worden bevestigd.

**Nog te bevestigen bij installatie.** Hostbesturingssysteem, CPU-architectuur, beschikbare poorten, GitHub-toegang en Tailscale-inrichting, de tweede opslaglocatie en de werkelijke terugkeerfrequenties. Alle voorgestelde taakminuten, weekdagen en taakverdelingen zijn wijzigbare aannames. De toepassing is nog niet op de mini-pc geïnstalleerd.

## Bijlage A • De 52 startsjablonen

De nummers volgen de eerdere tabel. Een ster in de kolom Proef markeert een van de 12 voorgestelde proeftaken. Ze staan bij import allemaal uit tot jullie de selectie bevestigen. De eigenaar wordt bij activering gekozen. Bij ‘vrij’ kan ieder het werk doen. Bij ‘vast’ start de eigenaar als uitvoerder. De tijd is per beurt. Voor meerdere keren per dag moet je dus naar het totaal kijken. Controleer vooral de concentratie op zaterdag en verdeel de dagen naar wens.

| Code | Taak | Startregel | Minuten | Roulatie | Belasting | Proef |
|---|---|---|---:|---|---|:---:|
| T01 | Vaatwasser uitruimen | Dagelijks | 8 | Om de beurt | laag | ★ |
| T02 | Afvoerputje gootsteen legen | Op aanvraag | 2 | Vrij | laag |  |
| T03 | Producten opruimen | Dagelijks | 4 | Vrij | laag |  |
| T04 | Keukenpapier vervangen | Op aanvraag | 2 | Vrij | gemiddeld |  |
| T05 | Kattenbak uitscheppen | Dagelijks | 8 | Om de beurt | gemiddeld | ★ |
| T06 | Afval wegbrengen | Op aanvraag | 10 | Vrij | gemiddeld |  |
| T07 | Aanrecht en tafel afnemen | Dagelijks | 7 | Vrij | laag | ★ |
| T08 | Lege potjes weggooien | Op aanvraag | 2 | Vrij | laag |  |
| T09 | Was draaien | Na T35 | 5 | Vrij | gemiddeld | ★ |
| T10 | Boodschappenlijst bijhouden | Op aanvraag | 3 | Vrij | gemiddeld | ★ |
| T11 | Planten verzorgen | za | 8 | Vrij | gemiddeld |  |
| T12 | Fornuis schoonmaken | Op aanvraag | 7 | Vrij | laag |  |
| T13 | Wasmachine en droger onderhouden | Kwartaal dag 8 | 25 | Vrij | gemiddeld |  |
| T14 | Waterkoker reinigen | Maand dag 5 | 7 | Vrij | laag |  |
| T15 | Plekken buiten bereik van Mopey stofzuigen | za | 15 | Vrij | laag |  |
| T16 | Handdoeken verschonen | 3 dagen na afloop | 4 | Vrij | laag |  |
| T17 | Tafel dekken | Dagelijks | 4 | Om de beurt | laag |  |
| T18 | Ontstoffen | za | 20 | Vrij | laag |  |
| T19 | WC schoonmaken | wo + za | 12 | Om de beurt | laag | ★ |
| T20 | Reparatie en onderhoud opvolgen | Op aanvraag | 20 | Vast | hoog |  |
| T21 | Vaatwasser inruimen | Dagelijks | 12 | Om de beurt | gemiddeld | ★ |
| T22 | Maaltijden plannen | vr | 25 | Vrij | hoog |  |
| T23 | Boodschappen doen | za | 50 | Vrij | hoog |  |
| T24 | Eten bereiden | Dagelijks | 45 | Vrij | hoog |  |
| T25 | Koelkast en vriezer bijhouden | vr | 15 | Vrij | gemiddeld |  |
| T26 | Keukenapparatuur reinigen | Maand dag 12 | 30 | Vrij | gemiddeld |  |
| T27 | Keukentextiel en middelen bijhouden | Dagelijks | 3 | Vrij | gemiddeld |  |
| T28 | Badkamer schoonmaken | za | 35 | Om de beurt | laag | ★ |
| T29 | Vloeren schoonmaken | zo | 30 | Om de beurt | laag |  |
| T30 | Robotstofzuiger onderhouden | wo + zo | 8 | Vrij | gemiddeld |  |
| T31 | Algemene ruimtes opruimen | Dagelijks | 12 | Vrij | gemiddeld |  |
| T32 | Ramen en deuren reinigen | Maand dag 19 | 45 | Vrij | laag |  |
| T33 | Meubels en textiel reinigen | 14 dagen na afloop | 25 | Vrij | laag |  |
| T34 | Prullenbakken onderhouden | zo | 8 | Vrij | gemiddeld |  |
| T35 | Was voorbereiden | Op aanvraag | 7 | Vrij | gemiddeld | ★ |
| T36 | Was verwerken | Na T09 | 20 | Vrij | gemiddeld | ★ |
| T37 | Beddengoed verschonen | 7 dagen na afloop | 20 | Om de beurt | laag | ★ |
| T38 | Kleding en linnengoed beheren | Kwartaal dag 15 | 40 | Vrij | gemiddeld |  |
| T39 | Katten voeren en water geven | Ochtend en avond | 7 | Vrij | gemiddeld | ★ |
| T40 | Kattenbenodigdheden beheren | vr | 10 | Vrij | gemiddeld |  |
| T41 | Gezondheid katten bijhouden | Dagelijks | 5 | Vast | hoog |  |
| T42 | Overige kattenverzorging | Dagelijks | 15 | Vrij | gemiddeld |  |
| T43 | Huishoudvoorraad beheren | vr | 10 | Vrij | gemiddeld |  |
| T44 | Verzorgingsproducten aanvullen | vr | 5 | Vrij | gemiddeld |  |
| T45 | Woning ventileren | Dagelijks | 4 | Vrij | gemiddeld |  |
| T46 | Periodiek woningonderhoud plannen | Kwartaal dag 22 | 30 | Vast | hoog |  |
| T47 | Buitenruimte onderhouden | 14 dagen na afloop | 30 | Vrij | gemiddeld |  |
| T48 | Administratie verwerken | zo | 20 | Vast | gemiddeld |  |
| T49 | Gezamenlijke financiën bespreken | Maand dag 26 | 30 | Vast | hoog |  |
| T50 | Gezamenlijke planning bijhouden | zo | 20 | Vast | hoog |  |
| T51 | Huishouden coördineren | zo | 10 | Vast | hoog |  |
| T52 | Onvoorziene zaken oplossen | Op aanvraag | 30 | Vast | hoog |  |

## Bijlage B • Technische bronnen

De projectlinks in hoofdstuk 2 wijzen naar de geraadpleegde versies van de broncode. Deze documentatie helpt bij het uitvoeren en bijwerken van het plan.

- [Docker Engine op Ubuntu](https://docs.docker.com/engine/install/ubuntu/)
- [Compose-services](https://docs.docker.com/reference/compose-file/services/)
- [GitHub CLI en private repositories](https://cli.github.com/manual/gh_repo_create)
- [GHCR en leesrechten](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry)
- [GitHub Actions-beveiliging](https://docs.github.com/en/actions/reference/security/secure-use)
- [GitHub Actions-verbruik](https://docs.github.com/en/billing/concepts/product-billing/github-actions)
- [Branchbescherming](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)
- [Renovate als GitHub Action](https://github.com/renovatebot/github-action)
- [Cosign met eigen sleutels](https://docs.sigstore.dev/cosign/key_management/signing_with_self-managed_keys/)
- [Tailscale Serve CLI](https://tailscale.com/docs/reference/tailscale-cli/serve)
- [Tailscale-toegangsregels](https://tailscale.com/docs/features/access-control/grants)
- [Tailscale op Linux](https://tailscale.com/kb/1031/install-linux)
- [Go-releases](https://go.dev/doc/devel/release)
- [Node.js LTS](https://nodejs.org/en/about/previous-releases)
- [Vite-templates](https://vite.dev/guide/)
- [SQLite WAL](https://sqlite.org/wal.html)
- [SQLite-back-up](https://www.sqlite.org/backup.html)
- [SQLite-driver voor Go](https://pkg.go.dev/modernc.org/sqlite)
- [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API)
- [Browseropslag en verwijdering](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)
- [Server-Sent Events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events)
- [Beperkingen Background Sync](https://developer.mozilla.org/en-US/docs/Web/API/Background_Synchronization_API)
- [Installeren op iPhone](https://support.apple.com/nl-nl/guide/iphone/iphea86e5236/ios)
- [Installeren op Android](https://support.google.com/chrome/answer/9658361?hl=nl&co=GENIE.Platform%3DAndroid)
- [Web Push op iPhone](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)
- [Sessies](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
- [CSRF](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)
- [Wachtwoordopslag](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- [Playwright-browsers](https://playwright.dev/docs/browsers)

## Kern, afgeleide voortgang en kamers

- De planning en bevestigde taakuitvoering zijn huishoudgegevens. Een taakactie,
  ontvangstbewijs en directe groeibron houden dezelfde transactiesleutel en
  revisie. Afgeleide week- en collectiebeloningen zijn opnieuw berekenbaar.
  Als hun projectie tijdelijk faalt, probeert de planner die op een volgende
  doorgang opnieuw. Boodschappen veranderen geen groeibronnen.
- Een kernsnapshot blijft bruikbaar wanneer optionele groeigegevens ontbreken.
  Groei verbergen is een bewonerskeuze. Die keuze verandert huishoudelijke
  feiten, de bijdrage aan de gezamenlijke plant en toekenningen van de andere
  bewoner niet. Een fout in de directe groei vereist nog een herstelbaar
  transactiemodel voordat deze koppeling kan worden losgemaakt.
- Een kamer groepeert taken via stabiele sjabloonsleutels. Een plek is een
  afzonderlijke sleutel voor inrichting. De plek gebruikt eigen toegang en
  ontgrendeling. Taken blijven via hun huishoudelijke route vindbaar,
  onafhankelijk van decoratieve hoofdstukken.
- Bij plaatsing controleren we de bron op bezit en de bestemming op toegang.
  De bezette bestemming mag bij een gewone ruil worden verschoven naar de
  vorige plek of opslag, met behoud van eigendom. Onbevoegd rechtstreeks
  verplaatsen blijft geweigerd. De versie en het ontvangstbewijs beschermen
  de gedeelde wijziging. Bestaande plekken kennen geen aanvullende
  compatibiliteitsbeperking per voorwerptype. De geometrische ankers staan
  bij de renderer en bepalen geen rechten.
