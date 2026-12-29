# Kamers, objecten en taakvoorstellen

Ontwerpcatalogus v1 bij [Ons huis in 2.5D](huis-2-5d.md). De productiebron blijft [taken.nl.json](../data/taken.nl.json). Bij inbouw wordt de gevalideerde JSON ingebed zoals [ruimtes.json](../data/ruimtes.json); onderstaande lijst is het ontwerp voor die omzetting. Object-ID's in deze tabel zijn **soorten**, een objectinstantie gaat over één specifieke kamer of voorziening. Alle labels zijn Nederlands. Varianten en synoniemen mogen aan dezelfde soort worden toegevoegd; vervanging van een ID vereist een alias of expliciete revisie van de catalogus.

## Kamertypes en soortcatalogus

| Kamertype | Voorgestelde objectsoorten (ID → zichtbare naam en woordvarianten) |
|---|---|
| `keuken` | `vaatwasser` Vaatwasser (afwasmachine, vaatwasser); `vaat` Vaat (afwas, borden, bestek); `gootsteen` Gootsteen (spoelbak, afvoerputje, zeefje); `aanrecht` Aanrecht (werkblad, keukenblad); `eettafel` Eettafel (etenstafel, tafel dekken); `keukenpapier` Keukenpapier (keukenrol); `fornuis` Fornuis (kookplaat, gaspit, inductie); `oven` Oven (bakoven, ovenrooster); `koelkast` Koelkast (ijskast, vriezer); `keukenapparaat` Keukenapparatuur (magnetron, mixer); `waterkoker` Waterkoker (waterketel); `koffiehoek` Koffiehoek (koffiemachine, filterapparaat); `keukentextiel` Keukentextiel (theedoek, vaatdoek, pannenlap); `keukenvoorraad` Voorraadkast (voorraadplank, voorraadpot); `kruidenrek` Kruidenrek (kruidenplantjes, basilicum); `afvalbak` Afvalbak (vuilnisbak, prullenbak, pedaalemmer). |
| `woonkamer` | `zitbank` Bank (sofa, zitbank); `bankkussens` Bankkussens (sierkussens, plaid); `salontafel` Salontafel (bijzettafel, salontafeltje); `boekenkast` Boekenkast (boekenplank); `tv-meubel` Tv-meubel (televisie, tv-kast); `kleed` Vloerkleed (tapijt, karpet); `stofzuiger` Stofzuiger (stofzuigermond); `robotstofzuiger` Robotstofzuiger (robotzuiger, robotdock); `planten` Kamerplanten (potplant, kamerplant); `venster` Raam en gordijn (vensterbank, raamkozijn, gordijnen); `kattenmand` Kattenmand (dierenmand, kattenbed). |
| `badkamer` / `toilet` | `douche` Douche (douchewand, douchekop); `bad` Bad (ligbad, badrand); `wastafel` Wastafel (wasbak); `spiegel` Spiegel (badkamerspiegel); `wc` Toilet (wc, closet); `handdoeken` Handdoeken (handdoekenrek, badlaken); `badkast` Badkamerkast (toiletartikelen, verzorgingsproducten); `badkamervloer` Badkamervloer (badmat, badkamertegels); `ventilatie` Ventilatie (ventilatierooster, afzuiger). |
| `slaapkamer` / `kinderkamer` | `bed` Bed (dekbed, beddengoed, lakens, matras); `nachtkast` Nachtkastje (nachtkast); `linnenkast` Kleding- en linnenkast (kledingkast, garderobekast, linnengoed); `wasmand`, `planten`, `venster`. |
| `hal` | `schoenenrek` Schoenenrek (schoenenkast, schoenenplank); `kapstok` Kapstok (jas, jassenrek); `deurmat` Deurmat (mat bij de deur); `postplek` Postplek (postbak, brievenbus); `sleutelplek` Sleutelplek (sleutelkast, sleutelhaak). |
| `werkplek` / `zolder` | `bureau` Bureau (werktafel, schrijftafel); `laptop` Laptop (computer, toetsenbord); `administratie` Administratieplek (papierwerk, documentenmap); `kabels` Kabelbak (stekkerdoos, snoeren); `boekenkast`, `afvalbak`, `wasrek`. |
| `wasruimte` / `bijkeuken` | `wasmachine` Wasmachine (wasautomaat, trommel); `droger` Droger (wasdroger, droogtrommel); `wasmand` Wasmand (wasgoedmand, wasbak als mand na bevestiging); `wasrek` Wasrek (droogrek, waslijn); `strijkplek` Strijkplek (strijkplank, strijkijzer). |
| `balkon` / `tuin` / `terras` | `buitenruimte` Buitenruimte (buitenhoek); `buitenplanten` Buitenplanten (border, bloembak, perk); `gazon` Gazon (grasveld, gras); `blad` Bladplek (losse bladeren); `onkruid` Border en paden (onkruid, wiedplek); `gieter` Waterplek (gieter, tuinslang); `tuinmeubels` Tuinmeubels (tuinstoel, tuinbank); `container` Container (kliko, afvalcontainer); `bestrating` Bestrating (terrastegels, tuinpad); `buitenglas` Glas buiten (glasbak, glasinzameling). |
| `garage` / `berging` / `schuur` / `kelder` | `fiets` Fietsplek (fiets, fietshaak); `gereedschap` Gereedschapsrek (gereedschap, werkbank); `bergkast` Bergkast (opbergrek, voorraadstelling); `container`. |
| Een geconfigureerde kamer met dierenplek | `kattenbak` Kattenbak (poepbak, kattenwc); `voerplek` Voer- en drinkplek (voerbak, drinkfontein, waterbak); `kattenvoorraad` Kattenvoorraad (kattenvoer, kattengrit); `borstelplek` Verzorgingsplek (kattenborstel, vachtverzorging); `kattenmand`; `kattenspeelgoed` Speelplek (speelhengel, kattenspeelgoed); `kattenzorg` Kattenzorg (gezondheidsnotities). |
| Algemeen / vrij te kiezen | `vloer` Vloer en deuropening (vloer, drempel); `algemeen-afval` Afvalpunt (afvalscheiding); `onderhoud` Onderhoud (onderhoudsmap); `huishoudvoorraad` Huishoudvoorraad (voorraad, schoonmaakmiddelen); `organisatie` Huishoudplanning (agenda, financiën, weekplanning). Gebruik onder Niet toegewezen als het huishouden geen concrete plek heeft. |

## Mapping van de 52 ingebouwde sjablonen

Een primair voorstel is een **startkeuze**. De aanwezige expliciete kamerkeuze, legacy toegang, aanwezige objecten en bewonerseigenschappen winnen bij migratie. Nieuwe hernoemingen veranderen een bevestigde mapping niet. *Keuze* betekent dat een sjabloon of beurt vrij bereikbaar blijft tot de gebruiker één concrete plek koppelt. Bij planning/administratie blijft de mentale taak volledig zichtbaar en zelfstandig, met een werkplek uitsluitend als optionele betekenisvolle plek. Bij T47 blijft de huidige gedeelde template-link tijdens overgang leesbaar als dezelfde beurt.

| ID | Huidige titel | Soort planning | Nieuwe primaire kamer en object |
|---|---|---|---|
| T01 | Vaatwasser uitruimen | `daily` | Keuken / vaatwasser |
| T02 | Afvoerputje gootsteen legen | `manual` | Keuken / gootsteen |
| T03 | Producten opruimen | `daily` | Keuken / aanrecht |
| T04 | Keukenpapier vervangen | `manual` | Keuken / keukenpapier |
| T05 | Kattenbak uitscheppen | `daily` | Keuze dierenplek / kattenbak |
| T06 | Afval wegbrengen | `manual` | Keuze / algemeen-afval of container |
| T07 | Aanrecht en tafel afnemen | `daily` | Keuken / aanrecht; eettafel als alternatief |
| T08 | Lege potjes weggooien | `manual` | Keuze / buitenglas |
| T09 | Was draaien | `after_step` | Wasruimte / wasmachine |
| T10 | Boodschappenlijst bijhouden | `manual` | Keuken / keukenvoorraad; verwijzing naar Boodschappen |
| T11 | Planten verzorgen | `weekly` | Keuze / planten of buitenplanten |
| T12 | Fornuis schoonmaken | `manual` | Keuken / fornuis |
| T13 | Wasmachine en droger onderhouden | `monthly` | Wasruimte / wasmachine; droger als alternatief |
| T14 | Waterkoker reinigen | `monthly` | Keuken / waterkoker |
| T15 | Plekken buiten bereik van Mopey stofzuigen | `weekly` | Keuze / stofzuiger |
| T16 | Handdoeken verschonen | `after_done` | Badkamer / handdoeken |
| T17 | Tafel dekken | `daily` | Keuken / eettafel |
| T18 | Ontstoffen | `weekly` | Woonkamer / kamer zonder vast object |
| T19 | WC schoonmaken | `weekly` | Badkamer of toilet / wc |
| T20 | Reparatie en onderhoud opvolgen | `manual` | Keuze / onderhoud |
| T21 | Vaatwasser inruimen | `daily` | Keuken / vaatwasser |
| T22 | Maaltijden plannen | `weekly` | Keuken / kamer zonder vast object |
| T23 | Boodschappen doen | `weekly` | Keuken / keukenvoorraad; verwijzing naar Boodschappen |
| T24 | Eten bereiden | `daily` | Keuken / fornuis; oven als alternatief |
| T25 | Koelkast en vriezer bijhouden | `weekly` | Keuken / koelkast |
| T26 | Keukenapparatuur reinigen | `monthly` | Keuken / keukenapparaat |
| T27 | Keukentextiel en middelen bijhouden | `daily` | Keuken / keukentextiel |
| T28 | Badkamer schoonmaken | `weekly` | Badkamer / kamer zonder vast object |
| T29 | Vloeren schoonmaken | `weekly` | Keuze / vloer |
| T30 | Robotstofzuiger onderhouden | `weekly` | Keuze / robotstofzuiger |
| T31 | Algemene ruimtes opruimen | `daily` | Woonkamer / kamer zonder vast object |
| T32 | Ramen en deuren reinigen | `monthly` | Keuze / venster |
| T33 | Meubels en textiel reinigen | `after_done` | Woonkamer / zitbank; kleed als alternatief |
| T34 | Prullenbakken onderhouden | `weekly` | Keuze / afvalbak |
| T35 | Was voorbereiden | `manual` | Wasruimte / wasmand |
| T36 | Was verwerken | `after_step` | Wasruimte / wasrek; droger of strijkplek als alternatief |
| T37 | Beddengoed verschonen | `after_done` | Slaapkamer / bed |
| T38 | Kleding en linnengoed beheren | `monthly` | Slaapkamer / linnenkast |
| T39 | Katten voeren en water geven | `daily` | Keuze dierenplek / voerplek |
| T40 | Kattenbenodigdheden beheren | `weekly` | Keuze dierenplek / kattenvoorraad |
| T41 | Gezondheid katten bijhouden | `daily` | Keuze dierenplek / kattenzorg |
| T42 | Overige kattenverzorging | `daily` | Keuze dierenplek / borstelplek |
| T43 | Huishoudvoorraad beheren | `weekly` | Keuze / huishoudvoorraad |
| T44 | Verzorgingsproducten aanvullen | `weekly` | Badkamer / badkast |
| T45 | Woning ventileren | `daily` | Keuze / ventilatie |
| T46 | Periodiek woningonderhoud plannen | `monthly` | Keuze / onderhoud |
| T47 | Buitenruimte onderhouden | `after_done` | Balkon, tuin of terras / buitenruimte; bevestig één primaire plek |
| T48 | Administratie verwerken | `weekly` | Werkplek of vrij / administratie |
| T49 | Gezamenlijke financiën bespreken | `monthly` | Werkplek of vrij / organisatie |
| T50 | Gezamenlijke planning bijhouden | `weekly` | Werkplek of vrij / organisatie |
| T51 | Huishouden coördineren | `weekly` | Werkplek of vrij / organisatie |
| T52 | Onvoorziene zaken oplossen | `manual` | Keuze / kamer zonder vast object |

## Suggesties voor eigen taken

Gebruik exact de al bevestigde kamer-/objectkoppeling als die bestaat. Voor de eerste keuze normaliseert de browser Unicode en Nederlandse diacritica, kleine letters, witruimte en koppeltekens en splitst op woorden. Begrens analyse op 160 tekens, één geselecteerde kamer en de kleine lokale catalogus. Houd de originele invoer intact voor opslag. Verwerk vaste frases vóór losse woorden (langste match) en maak kandidaten op basis van exact object, bevestigde kamer en werkwoordgroep. Voor de werkwoordgroep zijn de vaste families o.a. reinigen/poetsen/afnemen, opruimen/inruimen/uitruimen, vullen/aanvullen, legen/afvoeren, verzorgen/water geven, wassen/drogen/vouwen, plannen/bijhouden, herstellen/vervangen. Werkwoorden ondersteunen rangorde en actiesuggestie, nooit een zelfstandig object. Verkregen matchresultaat of confidence zet geen actie aan.

| Invoerpatroon na normalisatie | Voorstel en lokale grens |
|---|---|
| `(^| )(vaatwasser|afwasmachine)( |$)` + `(uitruimen|inruimen|reinigen)` | Vaatwasser in de gekozen keuken. Bij twee geschikte keukens eerst een kamer kiezen. |
| `(^| )(kattenbak|kattenwc)( |$)` + `(scheppen|uitscheppen|verschonen|legen)` | Kattenbak als objectsoort, dierenplek alleen uit expliciete of bekende instelling. Gewone `bak` is niet genoeg. |
| `(^| )(douchewand|douchekop|douche)( |$)` + `(reinigen|poetsen|ontkalken)` | Douche in een specifieke badkamer. Twee badkamers betekent gerangschikte opties. |
| `(^| )(beddengoed|dekbedovertrek|lakens)( |$)` + `(verschonen|wisselen|wassen)` | Beddengoed aan bed bij verschonen; wassen laat ook wasmand voorstellen. Keuze blijft actief. |
| `(^| )(bank|tafel|wasbak|planten)( |$)` | Meerdere objectsoorten of kamers mogelijk (zitbank, tuinbank; gootsteen, wastafel). Gebruik kamercontext en toon keuzes; geen automatisch opslaan. |
| “Keukentafel en aanrecht afnemen” | Twee sterke lokale kandidaten, één uit te voeren taak. Laat bewoner één primaire plek kiezen. |
| “Nieuw filter bestellen” | Geen eenduidig object. Behoud vrije taaknaam, bied Niet toegewezen en eigen object met gekozen kamer. |

Implementeer de patronen als begrensde, beheerde synoniemen/frases, desgewenst vertaald naar eenvoudige RE2-compatibele regex. Gebruik geen dynamische regex uit vrije tekst of zwaar fuzzy model. Rangschik exact unieke match boven contextmatch, boven alternatieven bij meerdere objecten; gelijke score blijft ambigu. Bewoner bevestigt ook een sterk voorstel. Annuleren bewaart alleen geautoriseerde gegevens. Geen titelgestuurde migratie of serverafhankelijkheid bij typen. Server valideert bestaan, actieve kamerstatus, dat object bij die kamer hoort en de bestaande revisies. CI valideert de 52 unieke IDs tegen productie, bekende soorten, genormaliseerde synoniemen, expliciete ambiguïteiten, en dat elk pad uiteindelijk een bestaande kamer, vrije keuze of Niet toegewezen kan opleveren.
