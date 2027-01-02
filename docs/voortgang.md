# Besluiten en acceptatie

Gebruik de [documentatiekaart](documentatie.md) en GCC voor eerdere mijlpalen. De checkpoints in dit document bewaren unieke tests en bevindingen. Hun beschreven vervolgstappen horen bij het betreffende checkpoint.

## Actueel vervolg

- Beoordeel de hele woonlagen van de twee proefcasco’s en de hogere kamercamera op 360/400 px en breder. Het [beeldcontract en de meetpunten](diorama-atelier.md#hele-woonlaag-en-tweede-camera) blijven leidend voordat andere casco’s en kamertypes dezelfde behandeling krijgen.
- Controleer winkel, inrichting, bezit en optionele hoofdstukken op gelijkwaardigheid voordat de oude 3D-wereld kan verdwijnen. Houd de koude taakroute en de toegankelijke terugval in de proef.
- De [fysieke proefweek](#nog-handmatig-controleren) en afzonderlijk goedgekeurde vrijgave blijven open.

## Acceptatie
Eén Go-proces beheert SQLite in WAL en levert de ingebedde Nederlandstalige webapp aan twee personen. De driver is ncruces/go-sqlite3 omdat de modernc-download niet beschikbaar was. Gebruik README voor de bouwvolgorde en docs/beheer.md voor herstel.

| Stap | Geautomatiseerd bewijs |
|---|---|
| ST-01–04 | tests/server.sh gebruikt twee sessies, het ingebedde API-schema, herhaalde ontvangstbewijzen, SSE en de CLI. Go-tests controleren CSRF, cookies, rollback en gelijktijdige afronding. |
| ST-05 | TestDatedCare, TestSlotClock en TestCalendarChanges controleren zomertijd, herstart, open zorg, inclusieve datums en tijdelijke vervanging. Eén toekomstige roosterwijziging per sjabloon, maximaal vier tijden en zeven dagen indicatieve vooruitblik. |
| ST-06–07 | tests/offline.mjs heropent twee offline acties, synchroniseert, koopt opnieuw en wisselt van account. tests/acceptance.mjs controleert twee tabbladen, afwijkende hoeveelheden, geweigerde opslag en expliciet online opnieuw proberen. |
| ST-08–09 | Go-tests voor 52 sjablonen, twee wasketens en 40/70 minuten. tests/acceptance.mjs bewerkt het rooster, trekt afwezigheid in en corrigeert een eerdere wasstap met behoud van het vervolg. |
| ST-10–11 | Gesimuleerde Push, herstel in een lege map, verouderde epoch, gesimuleerde uitrol en de uitkomsten van de PR-controle. Geen live Renovate-schrijfactie of installatie. |
| 3D-woning | tests/miniature.mjs controleert bevestigde kamertaken, offline verplaatsing, wisselen, synchronisatie en terugdraaien via het echte huis. |
| Betrouwbaarheid na 3D | [Appcontrole](controle-app.md) met de bevindingen, reparaties en resterende controles. |

De [telefoonproeven](emulatie.md) omvatten twee virtuele telefoons en een zelfstandige installatie in Chromium. De browserprojecten in web/mobile testen Android Chromium en iPhone WebKit via emulatie. tests/gate.py weigert elke combinatie met een mislukte, afgebroken of overgeslagen controle.

## Nog handmatig controleren
- Gebruik uitsluitend proefgegevens. Open de private HTTPS-origin op beide telefoons en installeer via de browser op het beginscherm. Start opnieuw via het pictogram en controleer de ingelogde persoon.
- Zet één toestel offline, vink een beurt af en voeg boodschappen toe. Sluit de app volledig, activeer batterijbesparing en heropen zonder verbinding. Controleer de twee wachtende acties en na herstel van de verbinding één boeking op beide toestellen. Test lokale opslag verwijderen alleen met wegwerpgegevens. Controleer dat de app opnieuw synchroniseert en geen verloren wachtrij als bevestigd presenteert.
- Weiger, verleen en trek de OS-meldingsrechten per telefoon in. Controleer na opt-in maximaal één generieke melding per apparaat in de ochtend. Controleer zonder toestemming dat de app bruikbaar blijft.
- Controleer met een geautoriseerde GitHub App bij de eerstvolgende echte beveiligingsupdate dat Renovate wacht op alle verplichte controles. Een gewone update vereist handmatige beoordeling. Gebruik geen testgeheimen in de repository.
- ST-12 vraagt een proefweek door beide bewoners. Bespreek ontbrekende taken, meldingen, tijden en verdeling. Houd RELEASE_ENABLED uit tot afzonderlijke goedkeuring.

[Schermontwerp](ontwerp.md) · tests/acceptance.mjs controleert navigatie, toetsenbordfocus, aanraakdoelen en breedte op 360, 400 en 900 px.
De mobiele proef controleert ook dialoogfocus en herstel na bevestiging. De OS-proef gebruikt de afvinkcirkel en controleert het account via de profielknop.

### Voorbereiding proefweek

- Vandaag filtert op minuten per beurt en fysieke inspanning. Schema 4 bewaart oude momentopnamen. Een ontbrekende waarde blijft onbekend. Zie de Go-tests en tests/acceptance.mjs.
- [Offline en procesherstel](emulatie.md) vereisen een voltooide lokale transactie, tonen opslagfouten en testen twee tabbladen en geforceerd stoppen. Geen garantie bij vroegtijdige stop of opslagverlies.
- [Proefinstallatie](proefinstallatie.md) gebruikt tests/pilot.sh met een lokale image. De privé-VM, echte telefoons, sleutelcontrole en vrijgave blijven afzonderlijke stappen.

Zie [uitrol](uitrol.md) voor main-releases, lokaal goedgekeurde digests en VM-installatie. tests/deployment.py, tests/signing.sh, tests/proxmox.sh en tests/stateful.sh dekken handtekeningen, weigering, installatiepad en rollback. De hypervisor en registry worden niet benaderd in deze proeven.

[Afhankelijkheden en onderhoud](afhankelijkheden.md) · tests/dependencies.py controleert de bouw, Go-imports en vaste referenties. De twee browserprojecten gebruiken dezelfde Playwright-installatie.

De bediening van planten en kamers en de lokale mobiele controles staan in [Samen Groeien](samen-groeien.md#bediening-vanuit-de-kamer--d9e9fe6).

De productiebuild en de Chromium-proeven voor kamers en vensterbank zijn lokaal uitgevoerd op 360, 400, 900 en 1280 px. Groei, archief en het Android-profiel met twee sessies zijn tijdens de aanpassing gecontroleerd. De laatste visuele wijziging aan de plantenbak is afzonderlijk met de scène- en kamerproeven gecontroleerd. Geen fysieke telefoons of WebKit getest. Zie [beeldproef](samen-groeien.md#één-plantenbak-en-herkenbare-groeiplanten).

De schermcontrole van de virtuele wolken staat in [Samen Groeien](samen-groeien.md#vier-luchten-op-vandaag).

## Lokale verbetering: eerste gebruik en groeilus

De eerste browserinstelling maakt in één keer twee bewonersaccounts aan en is alleen beschikbaar voor een lege database wanneer `ST_SETUP=on` en de aanvraag van loopback komt. De lokale beheerder kan een wachtwoord opnieuw instellen via een verborgen terminalprompt; bestaande sessies van die bewoner worden ingetrokken. De CLI blijft beschikbaar voor bestaande en headless installaties. Accountschermen en de groeibediening staan onder `web/features`; zadenwinkel, plantenboek, bedankjes en weekoverzicht worden pas geladen wanneer ze nodig zijn. De startbundle ging lokaal van 109,85 naar 104,87 kB gzip; de 3D-scène blijft apart en wordt alleen bij openen geladen.

De vensterbank toont nu voortgang naar het gedeelde daglicht: een bijdrage per bewoner geeft 20 zon. Er is geen reeks of inhaalwerk. De focus keert na sluiten van de vensterbank expliciet terug naar de opener, ook bij een aanraaktik in WebKit.

Gecontroleerd met synthetische data: `go test ./...`, `go vet ./...`, `tests/controle.py`, `tests/dependencies.py`, `tests/server.sh setup`, `growth`, `acceptance`, `android` en `iphone`. `TestResetPasswordChangesCredentialAndRevokesSessions` controleert dat het oude wachtwoord niet meer werkt, sessies worden ingetrokken en het nieuwe wachtwoord wel werkt. De eerste accountinstelling slaagde ook onder iPhone-WebKit-emulatie. Dit is browseremulatie op Windows, geen test op echte telefoons; installatie, OS-meldingen, batterijbesparing, geforceerd stoppen en herstel op fysieke toestellen blijven handmatig open.

Bij Samen Groeien controleert `bash tests/server.sh room-tasks` na de webbuild kamertaken, dezelfde taakafhandeling, offline wachten, SSE op het tweede scherm, één geboekte groeibron en ongedaan maken.

Interieurcollecties · `tests/server.sh facade` controleert beide bewoners, offline opslaan, een verouderd ontwerp en herstel. `tests/server.sh growth` combineert een gekochte pot met Retro en controleert de plaatsing, inventaris en het terugdraaien.

## Featurekaart en architectuurcontrole

De [featurekaart](feature-map.md) verbindt de taakroute, groei en inrichting. De [skillselectie](skill-selectie.md) is verwerkt in zes korte lokale werkwijzen. De voortgang volgt §9 van de kaart.

| Werk | Bewijs en volgende stap |
|---|---|
| Docker ([PR #28](https://github.com/michaldewit/samenthuis/pull/28)) | De Docker-context bevat de featurebestanden. De officiële build, readiness, Compose-herstel en login-/offlineregressie horen bij de PR. De [eerdere diagnose](https://github.com/michaldewit/samenthuis/blob/6c7eb9420084c0c7a20ee2c6a32919832c91cb81/docs/voortgang.md#featurekaart-en-architectuurcontrole) bewaart de oorspronkelijke foutmeldingen en testcommits. |
| Daglimiet ([PR #27](https://github.com/michaldewit/samenthuis/pull/27)) | De Go-regressie behandelt de Amsterdamse daggrens bij offline replay, bestaande credits, zaden, herhaalde zorg en opnieuw afronden. Zie [appcontrole](controle-app.md#daglimiet-voor-extra-beurten) voor de spelregel. |
| A02/A03, A05/A06 en A04 (PR 30) | Boodschappen blijven werken bij een kapotte weekbeloning. Vandaag krijgt bij een mislukte groeiprojectie een kernsnapshot via dezelfde sessie, revisie en readtransactie. De nieuwe kamercatalogus bevat de bestaande taakgroepen en plaatsen. De bestaande toegang en toestemming voor verschuiving bij ruil blijven gelden. De terugkeer vanuit taakdetails heeft een expliciete herkomst, en de woning op Vandaag heeft directe toetsenbordbediening. De foutinjectie toont dat een taak, ontvangstbewijs en directe groei blijven bestaan wanneer weekmijlpalen falen. De planner haalt het uitgestelde weekstekje na herstel precies één keer op. |
| A09 en vervolg | Meetproef met 600 openstaande beurten en Samen Groeien aan: 102–152 ms en 5,74–6,13 MB allocaties per snapshot in lokale Go-runs van acht iteraties. Met verborgen groei was de gemeten tijd 5,9 ms en de allocatie 0,96 MB. Meet daarnaast bij gelijktijdige bewoners. Resterend zijn uitvalherstel van de directe groeibron en overige afgeleide effecten bij taakafronding, een persistente kamerkeuze voor eigen sjablonen, een expliciete beslissing over nieuwe item/plek-compatibiliteit en verbreding van de pure taakdetailroute. Daarna economie, toegankelijkheid en de complete nieuwe CI-bewijslast. De 2.5D-fase blijft gepauzeerd. |

### Snapshotmeting bij 600 openstaande beurten

De server haalt weergegevens in één query op. Voorvertoning en afronding gebruiken dezelfde beslisfunctie, inclusief eerder bewaarde toekenningen. De lokale Go-meting in acht iteraties ging bij zichtbare groei van 68,3 naar 25,6 ms per aanvraag en van 6,97 naar 5,60 MB allocaties. De meting bij verborgen groei bleef circa 6 ms. Dit is synthetisch bewijs op één machine; de gemeten allocaties zijn geen gegevensvolume over het netwerk.


PR 28, 29, 27 en 30 zijn in die volgorde samengevoegd, telkens na alle zeven controles op de geteste tree. Bij PR 27 slaagden iOS en de gecombineerde controle op de tweede poging na een ontbrekende bevestiging bij Safari-herstart. De [eerste gecombineerde run voor PR 31](https://github.com/michaldewit/samenthuis/actions/runs/52457215069) slaagde voor Docker/Compose, beveiliging, Chromium, WebKit en de Android-emulator. De iOS-job kreeg een koude start van ruim zes minuten en werd na `queued` door het jobbudget afgebroken. Alleen het iOS-jobbudget gaat van 10 naar 12 minuten. De herstelasserties, de 60 seconden wachtlimiet per fase en de verplichte gecombineerde controle blijven gelden.

### Effecten per actie

De server kiest per actietype welke afgeleide gegevens veranderen. Werk aan de kamer, boodschappen of een plantnaam loopt buiten de berekening van weekmijlpalen en archiefconditie. Een echte taakafronding bewaart de groeibron en het ontvangstbewijs nog in dezelfde transactie. Taakcorrecties, afwezigheid, overname, uitstel en archiefinstellingen behouden hun bestaande reconciliatie. Tijdgebonden mijlpalen worden ook door de planner gecontroleerd. De foutproef reproduceert een 503 bij het hernoemen van een plant wanneer de waarschuwingstabel ontbreekt en verifieert daarna de nieuwe naam, versie en veilige replay.

### Herstel van directe groeiboeking

Een fouttrigger op `growth_credit` liet de normale afvinkactie met HTTP 503 terugrollen. Schema 17 bewaart voortaan de te herberekenen Amsterdamse dagen samen met afronding, inzet, vaste beloningsbron en ontvangstbewijs. De herberekening gebruikt een savepoint en kent pas stekjes toe nadat alle betreffende dagen consistent zijn. De planner probeert opnieuw en publiceert na herstel een nieuwe revisie. Tijdens herstel blijft de kernsnapshot bruikbaar en wacht besteden van zaden op een actuele balans.

De foutproef controleert replay, ongedaan maken, opnieuw afronden, een reservekopie met wachtende dagen en tweemaal herstel na terugzetten. Een fout bij het vastleggen van de **bron** blijft de hele transactie terugrollen. Die bron bepaalt de vaste daglimiet, bonus en attributie; die waarden mogen achteraf niet worden geschat. Volgende stap na review is slotcompatibiliteit met behoud van bestaande plaatsingen.
### Volgende stap: compatibiliteit bij plaatsing

- Inventariseer de stabiele IDs van de vaste plekken in `data/ruimtes.json` en de hoofdstukplekken in `data/wereld.json`. Gebruik `Fit` in `data/planten-en-decor.json` als aanknopingspunt voor de review; het veld levert nu presentatietekst.
- Leg compatibiliteit vast voor nieuwe plaatsingen in de catalogus en valideer op de server in `changeHouse`. Gebruik dezelfde regels voor de keuzes in 3D en de toegankelijke terugval. Behoud de bestaande eigenaarstoets en beide ontgrendelingsroutes.
- Laat bestaande posities, ook afwijkende combinaties en eerder gekochte decoraties, zichtbaar en ongemoeid. Sta opslag en verplaatsen naar een passende plek toe. Behandel projectdecoraties expliciet, ook zonder winkelitem.
- Valideer beide bestemmingen vóór een ruil. Leg bestaand partnergedrag expliciet vast en bescherm elke exacte undo door de bestaande revisietoets. Een geweigerde actie muteert geen positie, bezit of saldo.
- Test lege en bezette plekken, opslag, oude posities, directe plaatsing uit het plantenboek, stale/offline replay, twee bewoners, undo en herstel uit een back-up. Verifieer beide renderers met dezelfde serveruitkomst.

De eerste deelregel staat in de catalogus: een tuinbankje en zomerstoel gebruiken een plek met vloerruimte. Planten, potten, overige decoraties en projectdecoraties behouden hun huidige bestemmingen. De server valideert bij een gewone verplaatsing ook de bestemming van het verdrongen voorwerp. Een exacte undo gebruikt het oorspronkelijke verplaatsingsrecord en kan een oude combinatie herstellen. De weergave en opslag van bestaande posities blijven intact, zonder datamigratie. Eén gedeelde keuzefunctie filtert de aanraakpunten in 3D en de bestemmingslijsten in beide weergaven.

De gerichte Go-proef gaf eerst 200 bij een ruil die een tuinbankje op een vensterbank zou zetten. Nu verwacht de proef 409 bij de ruil en bij directe plaatsing, ongewijzigde posities bij weigering en geslaagde verplaatsing, undo naar een oudere positie en redo. Laat verdere beperkingen per decoratietype afhangen van de daadwerkelijk beschikbare plekken. De volgende architectuurstap blijft het verkleinen van de Vandaag-snapshot, met behoud van de bestaande herstelroute.

### Taakgeschiedenis op aanvraag

De webapp vraagt bij synchronisatie een compacte projectie. Alle open en te beoordelen beurten, de laatste dertig kalenderdagen in Amsterdam en oude beurten die vandaag zijn bevestigd blijven in het beginscherm beschikbaar. Historie haalt oudere beurten op in pagina's van maximaal 50, in dalende volgorde van oorspronkelijke dag en ID. Een nieuwere huishoudrevisie vervangt een verouderde cursor. Een reeds geladen pagina blijft offline per bewoner en database-epoch beschikbaar. Bestaande volledige offline-caches behouden hun al gedownloade historie. De gewone volledige API-projectie blijft beschikbaar voor bestaande clients. Er is geen datamigratie of verwijdering van beurten.

De gecontroleerde fixture met 730 synthetische beurten gaf 358.819 naar 91.887 onbewerkte JSON-bytes (74% minder), en gemiddeld 45,0 naar 29,0 ms serverwerk in twaalf lokale iteraties per stand. Dit is servertijd zonder netwerk. De regressies controleren behoud van de balans en open zorg, doorlopen alle pagina's, testen dezelfde dag op beide kanten van een paginagrens, gelijktijdig afvinken en een verouderde cursor, correcties, toetsenbordfocus, offline herladen en accountwisseling. Voor de precieze CI-uitkomst zie de PR.

Volgende stap: meet gameprojecties afzonderlijk op hetzelfde huishouden en bepaal of een lichtere Vandaag-projectie nog aantoonbare winst levert. Bewaar dezelfde offline- en revisieafspraken voordat de beeldfase hervat.

### Herhaalmeting en kamers voor nieuwe taakbeurten

Op main `acc78b4f` is de 730-beurtenfixture zonder tegelijk draaiende tests opnieuw gemeten. Per stand zijn dertig rondes gemeten na twee opwarmrondes. Volledig en compact waren respectievelijk 358.819 en 91.887 onbewerkte JSON-bytes. Met één lezer was volledig p50/p95 45,8/83,8 ms en compact 25,0/31,1 ms. Met twee gelijktijdige lezers was dit 57,7/101,1 ms en 40,8/67,7 ms. De losse groeiprojectie was 11.611 bytes en p50/p95 6,0/8,1 ms bij één lezer en 15,3/19,8 ms bij twee. Balans en rooster bleven bij één lezer rond één milliseconde p95. Er is op basis hiervan geen extra serverprojectie opgesplitst.

Schema 18 voegt een optionele kamerkeuze aan het bestaande sjabloon toe. Standaard gebruikt de vaste catalogus, Algemeen toont de beurt via de gewone takenlijst en een kamerkeuze gebruikt een stabiel ruimte-ID. Zowel de planner als Extra beurt bewaart de keuze bij het aanmaken. Een wijziging herschrijft geen bestaande beurt, eigenaar, inspanning of beloning. Kamerkeuzes staan los van decoratieve mijlpalen. De migratie en back-upvalidatie accepteren schema 17. De reactieweergave van taken gebruikt dezelfde room-ID-projectie voor Vandaag, Historie, 2D en 3D.

Volgende stap: verifieer één verbeterde route voor taakdetails en expliciet terugkeren naar Vandaag, 2D of 3D, inclusief uitgestelde voltooiing en het terugzetten van de focus. De toekomstige fysieke kamerkeuze tijdens huishoudinstelling blijft een afzonderlijke stap.

### Gedeelde route voor taakdetails

Vandaag, 2D en 3D openen dezelfde detailroute met een expliciete beurt-ID en herkomst. Terug, Escape en het afronden gebruiken die herkomst. Als de andere bewoner een geopende taak afvinkt, sluit de verouderde detailweergave automatisch en keert het scherm terug naar de oorspronkelijke lijst of kamer. In 3D blijft na terugkeer de kamertakenlijst open en krijgt de samenvatting focus. 'Sluiten' blijft het hele detailvenster sluiten.

De Chromium-proeven doorlopen openen, afgerond door de andere bewoner, terugkeren naar dezelfde kamer, undo, offline afronden en bevestiging op twee schermen. De 3D-proef controleert expliciet de toetsenbordfocus na Terug. De volgende afzonderlijke stap is vastleggen van fysieke kamers bij huishoudinstelling zodat hun bereikbaarheid los van speeltegoed kan worden getest, gevolgd door de resterende auditpunten in de featurekaart.

### Kamertaken vanaf Vandaag

De browserproef op main miste een ingang naar kamertaken zodra Ada Samen Groeien verborg. **Vandaag → Kamertaken** is nu onderdeel van de gewone taakapp. Het blad toont dezelfde zes canonieke ruimtes en gebruikt dezelfde taaklijst, detailroute en wachtrij als 2D en 3D. Terug bewaart de ruimte; sluiten herstelt de focus op de ingang. De kamerkeuze bij een sjabloon blijft bepalend voor nieuwe beurten. Hoofdstukken en inrichting behouden hun eigen zichtbaarheid, mijlpalen en plaatsingsregels.

De regressie gebruikt twee proefbewoners bij wie de spelzichtbaarheid verschilt. De gewone kamerroute toont dezelfde nieuw toegewezen taak, houdt offline afronding zichtbaar als wachtend, werkt op het tweede scherm bij via SSE en laat ongedaan maken. Geconfigureerde kamers of verdiepingen, nieuwe objectgroepen en beeldwerk vallen onder later werk.

### Resterende auditpunten vóór beeldwerk

| Onderdeel | Afgetoetst | Open |
|---|---|---|
| A01, A04–A06, A09 en A12 | Officiële Docker-build, gedeelde taakroute, kamers los van groei, versievaste ruil/undo, gepagineerde historie, p50/p95 en de featurekaart. | Hermeet bij aantoonbare groei van payload of wachttijd. Fysieke toestellen zijn apart. |
| A02–A03 en A08 | Nieuwe foutproeven bevestigden herstel van credit/mijlpalen, behoud van de kernsnapshot, revisiegebonden toestemming en herstel na late synchronisatie. | Een defecte projecttoekenning of archiefreconciliatie kan nog een taaktransactie raken. Verifieer dit eerst met een foutinjectie. De stabiele groeibron blijft transactioneel vereist. |
| A07 | De 365-dagenproeven, discretionaire cap en Amsterdamse offline daggrens slaagden opnieuw. Regulier gebruik bereikte de daktuin op dag 324, het inhaalritme het balkon op dag 360. Bij geregistreerde afwezigheid bleef vitaliteit 100. | De simulatie van kalenderbonussen is geen complete zaadportemonnee. Meet daarna werkelijke reserveringen, beloningskosten en pacing voor rustige en drukke huishoudens via de productieregels. |
| A10–A11 | Huidig versie-/receipt-contract en de koude taakapp blijven leidend. | Begrens contractwijzigingen per domein. Test optionele assets apart vóór een rendereruitbreiding. |

Volgende auditproef na de hosted controle: injecteer een fout in de optionele projecttoekenning bij taakafronding en controleer ontvangstbewijs, dubbele replay en herstel. Daarna volgt de economieproef. Pas na deze audit volgt de apart gevraagde uitbreiding van huis en beeld.

### Herstel van optionele project- en archiefprojecties

Twee foutproeven gaven HTTP 503 bij gewone taakafronding: een geweigerde decoratie-insert en een geweigerde archiefreconciliatie. Schema 19 bewaart alleen mislukte optionele toekenningen buiten een savepoint. De bevestiging, inspanning, vaste groeibron en hetzelfde ontvangstbewijs worden samen vastgelegd. De planner probeert de afgeleide toekenning opnieuw vanuit bevestigde gegevens. Een projectdecoratie wordt één keer toegekend als de bevestigde voorwaarden nog gelden. Eerder toegekend bezit blijft behouden. Bij een wachtende archiefreconciliatie zijn waarschuwing en toestemming geblokkeerd tot herstel. De bestaande toestemming en veiligheidschecks blijven gelden.

De regressie houdt de fout actief bij afronden en opnieuw aanbieden van hetzelfde verzoek. Daarna wordt een back-up teruggezet met de wachtende toekenning. Twee plannerbeurten herstellen exact één decoratie of één archiefstatus. Go, vet en de schema-/uitrolsimulatie zijn lokaal geslaagd. De volgende auditstap is een volledige productieregelproef voor de zaadportemonnee met verschillende huishoudritmes door het jaar.

### Zaadeconomie over een jaar

De proef zet de 52 bestaande sjablonen aan en gebruikt de planner, echte acties, de bonusbeslissing, de portemonnee en de inschrijvingsledger. Handmatige sjablonen worden niet kunstmatig dagelijks aangemaakt. Ada is veertien dagen afwezig en beide bewoners nemen zeven dagen gezamenlijk vrij. De simulatie meet vóór de afsluitende inwisseling en wascorrectie.

| Ritme | Beurten | Dagen met daglicht | Weekstekjes | Zaden Ada / Bo / samen |
|---|---:|---:|---:|---:|
| Rustig, twee dagen per week | 204 | 73 | 1 | 53 / 50 / 151 |
| Gewoon, maximaal twee per dag | 716 | 251 | 4 | 168 / 156 / 522 |
| Druk, maximaal vier per dag | 1.432 | 333 | 10 | 330 / 298 / 716 |

De eerste wekelijkse meetdag waarop **beide** bewoners Film kiezen konden betalen was respectievelijk dag 97, 27 en 13. Samen uit eten kostte 50 en was haalbaar vanaf meetdag 125, 41 en 27. Weekendje weg kostte 500 en was in het rustige jaar buiten bereik, gewoon op meetdag 356 en druk op meetdag 265. De rustige proef laat zien dat gewone bevestigingen en daglicht erkenning blijven geven met één weekstekje. De proef controleert reservering en akkoord door de ander, replay, undo/redo en een gewone wascorrectie die alleen de minuten aanpast.

Een gecontroleerde vergelijking van 63 dagen gaf voor de dagelijkse T01 op tijd 63 beurten en 16 zaden, tegenover 4 en 1 bij wachten. Voor wekelijkse T18 was dit 9 en 4 tegenover 4 en 2. De vertraagde beurten kregen soms de inhaalbonus, maar wachttijd leverde minder op. Dit bewijs geldt voor de geteste catalogusritmes en de bestaande begrensde herhaalregel. Het voorspelt geen echt huishouden. Er is geen aanleiding gevonden om prijzen of eigendom nu te wijzigen.

Volgende auditcheck: bevestig de samengestelde poort op dezelfde kandidaat. De open productpunten zijn toetsing met een echt huishouden en nieuwe optionele assets vooraf afzonderlijk testen. Verruim het actiecontract alleen bij een concreet probleem. Nieuwe beeld- en woningconfiguratie valt buiten deze wijziging.

### Auditafsluiting en start woningontwerp

Baseline `242391f7e296288cbb9cebc73fad287ad981cc2c`. #39 en #40 zijn samengevoegd na zeven geslaagde controles per PR. [Main-controle](https://github.com/michaldewit/samenthuis/actions/runs/52620285220) slaagde en de private release is overgeslagen.

- **A10/A11 — koude taakroute.** Nieuwe Chromium-context op 360 px met synthetische accounts en HTTP 503 voor elke `/assets/miniature-*`-aanvraag. Bevestigd dat aanmelden en installatie van de appschil nul aanvragen naar die optionele renderer deden. Na een online herlaadbeurt voor de service-workercontroller werkte offline heropenen. Bij openen via de toetsenbordknop gaf het huis de 2D-terugval. Terug op Vandaag werd de echte vaatwasserbeurt met HTTP 200 bevestigd. CLI-back-up en herstel slaagden. De productiebuild gaf 107,36 kB gzip hoofd-JS en 148,23 kB gzip voor de luie 3D-JS. Dit bewijst isolatie van de bestaande rendererbundel. Voor nieuwe kunst en manifesten is dezelfde foutproef een pilotpoort. De bestaande brede envelop van de acties blijft; nieuwe woningacties krijgen nauw afgebakende varianten zodra die nodig zijn.
- **A08 — Week in bloei.** De recap leest bevestigde bijdragen, druppels, zon, bloemen en ketens afzonderlijk van het weekstekje. Het weekstekje heeft een eigen voorwaarde voor afgesproken beurten en sluit geregistreerde gezamenlijke afwezigheid en goedgekeurde skips uit. Op een dag met één afwezige kan de aanwezige bewoner daglicht verdienen. De echte jaarproef gaf in het rustige ritme 204 bevestigingen, 73 daglichtdagen, één weekstekje en 151 gedeelde zaden. Gewone erkenning loopt dus door bij gedeeltelijke deelname en geregistreerde afwezigheid. De bestaande instellingen voor zichtbaarheid, sarcasme, optionele vitaliteit en revisiegebonden archieftoestemming blijven aparte keuzes.
- **Fysieke proefweek.** Bewijs buiten CI blijft nodig voor gebruik door twee bewoners, plaatselijke wifi/HTTPS, installeren en heropenen via het beginscherm, feitelijke Web Push-rechten en -levering, processluiting en batterijbesparing, opslagverlies en of de taakverdeling in de praktijk werkt. De fysieke proef toetst de pilot voor gebruik.

[Woningontwerp](huis-2-5d.md), [bouw- en kunstmatrix](huis-scènes.md) en [objectcatalogus](huis-objectcatalogus.md) zijn de ontwerpcheckpoint. Eerstvolgende implementatie is een afzonderlijke keuken-/woonkamerpilot met twee echte kamerinstanties en één taak→druppels→groei→plaatsing-reis, corrupt-asset-terugval en de migratieregressie voor twee slaapkamers. Productie van de bredere kunstmatrix volgt pas na bruikbare pilot.

### Pilotcheckpoint — eigen identiteit voor kamers

Schema 20 is de eerste pilotstap. Het bewaart woonlagen en kamerinstanties, inclusief een aparte alias voor bestaande kamertaken. Kamertaken is nog steeds dezelfde ingang en gebruikt de actieve instantie-ID voor selectie en terugkeer. De oorspronkelijke semantische koppeling blijft bij de oude instantie volgens de alias. Een tweede kamer met hetzelfde type erft die taken niet. Het terugzetten van schema 19 legt de layout additief aan naast bestaande geschiedenis, opdrachten, planten en bezit.

Volgende stap in deze pilot is een bevestigde objectkoppeling en één eerste keuken-/woonkamerrenderer langs dezelfde taakdetails. De configurator, plaatsingsaliassen voor nieuwe fysieke slots, online bewerken/archiveren via de app, volledige offline archiveringsproef en de complete taak→druppels→groei→plaatsing-reis zijn nog open. De huidige wereld en de #38-taakroute blijven beschikbaar.

### Pilotcheckpoint — bevestigde taak-voorwerpkoppeling

Schema 21 bewaart per taaksjabloon een expliciet gekozen fysieke kamer en optioneel een stabiel voorwerp-ID. De versie van het sjabloon en het bestaande ontvangstbewijs beschermen gelijktijdig opslaan en herhalen. Taaksjablonen toont lokale Nederlandse woordvoorstellen uit `data/taakobjecten.json` voor de eerste pilotscope. Een voorstel wordt pas bewaard na expliciete ruimte-/voorwerpkeuze en opslaan. Een eigen voorwerp kan, evenals een keuze voor alleen de ruimte. De query van gewone beurten bewaart de bevestigde link op het planmoment. Oude snapshots behouden hun eerdere betekenis. T47 blijft één beurt en één beloningsbron, met één fysieke locatie voor nieuw geproduceerde beurten wanneer een primaire link is bevestigd.

Volgende stap: bouw de minimale keuken- en woonkamerscène met dezelfde fysieke kamer- en voorwerp-ID's als Kamertaken. Toon gekoppelde open beurten in een toegankelijk contextpaneel, bevestig via bestaand taakdetail en volg serverbevestiging tot echte plantplaatsing. Voeg daarna herconfiguratie, expliciet herkoppelen van open beurten en de volledige offline archiveringstest toe. De contractproef gebruikt synthetische kamers en de eerste objectsoorten, dus de volledige runtimecatalogus en art-atlas volgen na de geïntegreerde pilot.

### Pilotcheckpoint — woning indelen en ruimtes archiveren

Via **Beheer → Woning indelen** staan woningtype, aantal woonlagen en ruime-aantallen in één bevestigde, versiegebonden wijziging (schema 22). Dit verandert geen taakplanning of beloning. Om een bestaande fysieke kamer te archiveren moet de bewoner de kamers expliciet bevestigen. Open beurten zonder andere actieve koppeling staan in **Kamertaken → Niet toegewezen**. Herstellen maakt hetzelfde ID weer actief. De 360/400px-proef controleert echte offline afronding nadat de andere bewoner de keuken heeft gearchiveerd, één afronding en groeibron, undo en herstel van dezelfde ruimte. De objectsuggestieproef controleert expliciete bewaring en een ongewijzigde oude taakmomentopname.

De oorspronkelijke objectcheckpoint miste een expliciete bronkopie in de Docker-browserlaag en had een te strenge locator bij het voorwerpveld. De buildcontext en locator zijn gecorrigeerd. Volgende stap is de kleine geïllustreerde kamer en directe plantplaatsing.

### Pilotcheckpoint — taakroute en plantplaatsing in de kamer

**Vandaag → Kamertaken** opent keuken en woonkamer met optionele, lokale WebP-illustraties. Gekoppelde voorwerpen hebben eigen hotspots én dezelfde bediening in de toegankelijke lijst. Het taakdetail gebruikt de bestaande wachtrij, ontvangstbewijzen en groeiboeking. Daarom verandert de afgeleide toestand pas na bevestiging. **Beheer → Woning indelen → Bekijk je woning** toont de actieve kamers per woonlaag. Ongebruikte gevelvakken zijn decoratief en hebben geen focus of klikactie.

In beide kamers is een betrouwbare plantplek gekoppeld aan de fysieke kamer-ID. Plaatsen, wisselen, bewaren en undo lopen via de huisrevisie en bestaande eigendomsregels. Bij archivering wordt een plaatsing als opgeslagen getoond, terwijl de relatie met de oorspronkelijke fysieke kamer bewaard blijft. Herstellen toont weer dezelfde plant op dezelfde plek. De huidige 3D-route en de taakroute blijven toegankelijk.

De lokale Chromium-proef op 360/400 px toont een offline taak via de vaatwasser, één groeibron bij synchronisatie, de plant direct in de woonkamer bij beide bewoners en verplaatsing ongedaan maken. Een koude browser haalt geen scènebeelden op bij starten en offline heropenen. Bij HTTP 503 op de scène blijft de volledige takenroute beschikbaar. De twee 800px-afbeeldingen zijn elk minder dan 94 kB. De appschil laadt de kamerchunk en illustraties op aanvraag. Artwork voor de overige ruimtes, volledige stijlen/weer/kat, een bredere objectcatalogus en vergelijking met de bestaande renderer volgen als aparte incrementen. Verwijderen van oude 3D-code blijft geblokkeerd tot bewezen parity.

### Uitbreiding na de pilot — kamers, inrichting en voorwerpen

De geïntegreerde pilot is gemerged met zeven geslaagde PR-controles. Deze uitbreiding gebruikt de bestaande versiegebonden woningroute voor 18 echte kamertypes. Namen, woonlaag en volgorde wijzigen de fysieke ID of de eerdere taakmomentopnamen niet. Meer kamertypes staan achter een aparte keuze zodat het snelle formulier compact blijft.

De runtimecatalogus v2 beschrijft 77 objectsoorten en heeft een getoetste suggestie of expliciete neutrale uitkomst voor elk van de 52 huidige sjablonen. Het lokale voorstellen sorteert woordgroepen op specificiteit en laat gelijke kandidaten naast elkaar staan. Opslaan blijft expliciet. De optionele catalogus zit in een apart chunk buiten de koude taakapp. Badkamer, slaapkamer, hal en werkplek krijgen originele schilderachtige lagen met dezelfde fysieke bediening en plantacties. De kinderkamer en zolder kunnen hun verwante kamerbeeld hergebruiken. De bredere gevelreeks en seizoens-/weerslagen volgen als volgende afzonderlijke uitbreiding.

### Samengestelde gevels en contextlagen

Schema 23 bewaart gevelstijl per woningvorm. Veranderen van woningvorm hergebruikt de eerdere keuze voor die vorm; een incompatibele nieuwe combinatie wordt geweigerd. Geen stap aan taken, voorwerpen of bezit is gekoppeld aan een gevelstijl. De versiecatalogus maakt de compatibele combinaties van tien woningvormen en zes stijlen expliciet. Het echte aantal woonlagen en de actieve kamerinstanties bepalen de gevelvakken in Bekijk je woning. Neutrale reservevakken zijn uitgesloten van toetsenbord en schermlezer. Achterliggende kamers blijven bereikbaar bij Overige ruimtes.

Originele, lokaal opgeslagen materiaallagen voor baksteen, kalkpleister, hout, pannendak en lei worden op dezelfde gevelmodules samengesteld. Bestaande virtuele weerstatus en daglicht kleuren het beeld zonder extra taaklogica. De nieuwe woonkamer heeft een afzonderlijke, stille cyperse kat. Gevel en ruimten blijven lui geladen en de andere renderer blijft beschikbaar. De volgende acceptatie blijft de overstap van de oude straatafbeelding en vensterbank naar dezelfde nieuwe canonieke gevel en plaatsingslagen, gevolgd door visuele en functionele parity.

### Woning verkennen

**Vandaag → Verken je huis** opent de geconfigureerde woning schermvullend. Een actief raam opent zijn fysieke kamer. Ook ruimtes zonder zichtbaar raam zijn direct via de kamerlijst bereikbaar. De kamer toont de grote illustratie, voorwerpen en beurten. Taakdetail, offline wachtrij, groeiboeking en plantplaatsing gebruiken de bestaande acties. Terug uit taakdetail bewaart het geselecteerde voorwerp en de focus. Ontbrekende illustraties laten de bediening beschikbaar. **Kamertaken** en de bestaande wereld blijven afzonderlijk bereikbaar.

Het straatdecor is lokaal, in 440 en 840 px, en wordt pas bij het verkennen aangevraagd. De gevel, echte woonlagen, raambediening en reserveramen blijven samengesteld uit de bestaande woningcatalogus. Bij beperkte beweging staan de korte overgangen uit.

Vervolg: teken en valideer afzonderlijke objecttoestanden op serverbevestiging. Deel daarna de fysieke gevel en vensteranker tussen de straat, kamer en vensterbank. Toets bestaande weer-, kat-, eigendoms- en plaatsingsfuncties langs beide routes vóór een renderer wordt vervangen.

### Bevestigde voorwerpstaat

Het voorwerp zelf licht kort op na een bevestigde afronding. De ring blijft bedienbaar als er nog andere beurten voor hetzelfde voorwerp openstaan. Het warme kamerlicht verschijnt alleen als de ruimte geen open beurten heeft. Bevestiging, afloop en ongedaan maken zijn afgeleid van de normale taakgegevens. Het beeld betekent alleen dat een beurt is geregistreerd. Er ontstaat geen nieuwe taak, beoordeling of beloning.

### Klimaat, cyperse kat en fysieke vensters

De verkenner, kamer en vensterbank gebruiken dezelfde virtuele weersstatus. Zon, stapelwolk, sluierwolk, regen en storm krijgen een statische laag. In de kamer blijft de laag op het geschilderde glas. Voor nacht en schemer blijft de bestaande Amsterdamse klok verantwoordelijk. De straat, vensterbank, oude kamerweergave en nieuwe woonkamer delen één cyperse kat met de zeven bestaande houdingen. De geschilderde woonkamer gebruikt hoogstens één fysieke kamerinstantie. De straatkat wordt weggelaten wanneer de straat van achter het raam zichtbaar is.

Een bevestigd geplaatst voorwerp verschijnt in hetzelfde fysieke raam op de samengestelde gevel en in de kamer. De raamminiatuur gebruikt dezelfde soort, groeifase en conditie. De knop houdt zijn kamernaam en kondigt het voorwerp afzonderlijk aan. De proef controleert plaatsing via de kamer, verschijnen aan de gevel van de tweede bewoner en verdwijnen na undo. Het oude vensterbankoverzicht behoudt zijn eigen bestaande slots. Er is geen gegevensmigratie.

Open voor visuele gelijkwaardigheid: de bestaande Vandaag-banner en het oude vensterbankoverzicht gebruiken nog de eerdere straatcompositie. Ontwerp de gedeelde miniatuurprojectie op basis van dezelfde woningvorm, woonlagen en ramen, behoud de bestaande wereldingangen en meet de koude route. Breid daarna de losse meubels/plaatsingsankers en representatieve woningvarianten uit.

### Eén gevelprojectie van Vandaag tot de kamer

De woningminiatuur op Vandaag en achter de vensterbank gebruikt na het opslaan van de woningkeuze dezelfde gevelprojectie als de interactieve woning. Woningvorm, stijl, aantal woonlagen, zichtbare ramen en neutrale reservevakken komen uit één projectie. De miniatuur tekent een kleine lokale SVG met echte raamplaatsing. De kamers openen langs de bestaande toegankelijke ingangen. Tot een woningkeuze is opgeslagen blijft de bestaande banner beschikbaar. De taakroute doet ook na een wijziging geen aanvraag voor scènebeelden.

De lokale browserproef configureert en toont alle tien woningtypen, zes stijlen over de voorbeelden, één tot drie woonlagen, het interactieve gevelbeeld en de miniaturen. De proef beveiligt de oude ingang en controleert de koude route en herstel van een backup. De afbeeldingen blijven in de aparte previewbranch.

### Vier geschilderde ruimtes erbij

Balkon, tuin, wasruimte en toilet hebben originele lokale diorama's, met aparte 400/800px-bestanden. Terras en bijkeuken hergebruiken hun verwante scène. Een fysieke ruimte zonder plantplek toont wel het beeld en de bevestigde taakvoorwerpen. De voorraad en plantbediening volgen de bestaande toegestane plekken. De lokale proeven openen de nieuwe ruimtes op 360/400 px, configureren wasruimte en toilet en bewijzen dat T47 via het balkon één echte beurt en één groeibron heeft. In de tuin verschijnt dezelfde beurt niet opnieuw. Ook offline afronding, correctie, plantplaatsing, archiefherstel en CLI backup/restore zijn gecontroleerd.

Volgende stap naar gelijkwaardigheid: voeg benoemde fysieke plaatsen naast het raam toe, met behoud van de oude sleutels en beide kanten van een ruil. Behoud daarna de bestaande wereld en winkel als afzonderlijke ingangen tot de geschilderde route ook de opslag-, meubel- en decoratiereizen volledig dekt.

### Fysieke plaatsingsankers

De geschilderde woonkamer heeft een kamerplank en een vloerplek, de keuken een rek en de buitenruimtes een vrijstaande plek. Elk anker behoort aan één kamerinstantie. De bestaande sleutel van de vensterbank blijft werken. Een vloermeubel past alleen op de vloer. Bij een wissel controleert dezelfde serveractie beide bestemmingen. Een item uit een gearchiveerde kamer kan naar een lege plek. Een wissel die een ander item ongemerkt naar een gearchiveerde plek zou sturen wordt geweigerd. Opslag en undo blijven onderdeel van de bestaande huisrevisie.

De inrichting toont de bevestigde positie en meldt afzonderlijk een offline verplaatsing. Herstel bewaart de nieuwe sleutels. De SQLite-tabellen en het schema blijven gelijk. Oudere clients kennen de nieuwe ankers niet en zien die voorwerpen pas weer op hun eigen plattegrond nadat ze naar een bekende plek zijn verplaatst.

### Scènecatalogus voor alle fysieke kamertypes

Garage, berging, schuur en kelder hebben nu elk een eigen lokaal beeld. De versiecatalogus dekt alle achttien fysieke kamertypes met veertien originele scènes en vier expliciete beeldaliassen. Artankers zijn afzonderlijk van de bewaarde kamer-, beurt- en plaatsings-ID. De build controleert de resoluties, objectsoorten, kamerdekking en plaatsingsankers. De kamerkeuze en gewone taakroute blijven werken bij uitval van de illustratie.

Het gedeelde mobiele Chromium/WebKit-scenario opent de echte schermvullende keuken via Vandaag, controleert de illustratie, terug en focusherstel. De lokale brede catalogusproef configureert en opent de vier nieuwe werkruimtes op 360, 400, 900 en 1280 px. De vervolgstap is de bestaande interieurkeuzes en winkelvoorvertoning in dezelfde geschilderde kamers toe te passen. De klassieke 3D-ingang blijft beschikbaar zolang die meer decoratieve wereldacties biedt.

### Geïntegreerd proefcasco, interieur en winkel

Stel in **Beheer → Woning indelen** een compact rijtjeshuis met twee woonlagen en gevelstijl **Jaren dertig** in. **Vandaag → Verken je huis → Bekijk binnen** opent de geschilderde doorsnede van datzelfde gebouw. De kamerlijst blijft beschikbaar. Actieve woonruimtes gebruiken de bestaande fysieke IDs, taakdetails, inventaris en focusroute. Andere woningvormen gebruiken de bestaande werkende gevelweergave. De woonkamer heeft een leeg casco met afzonderlijke donkere visgraatvloer, wand-, latten-, tv- en beslaglagen voor **Modern 2020**. De originele afwerking gebruikt dezelfde woning en raamposities. Binnen en buiten gebruiken lokaal opgeslagen beelden met een korte overstap. De gewone Vandaag-route vraagt deze beelden niet op.

**Tuincentrum** toont een lokale kamerpreview bij een ondersteunde decoratie. De voorvertoning verandert bezit, zaden of de huisrevisie niet. De geschilderde kamers houden de bestaande inrichting en winkelacties. Zie [het beeldcontract en de assetlijst](diorama-atelier.md) voor schaal, laagvolgorde en nieuwe cascoregels.

Vervolg vóór verbreding: beoordeel eerst dit exacte cascovergelijk op mobiel. Daarna volgen andere woningvormen, bevestigde materiaaltoestanden per taakvoorwerp en volledige gelijkwaardigheid van decoratieve hoofdstukken en fysieke inrichting. De bestaande 3D-wereld blijft beschikbaar.

### Eerste bevestigde materiaaltoestand

De vaatwasser heeft een eigen rustig afgewerkt paneel als alle gekoppelde open beurten voor dat voorwerp zijn afgehandeld en er op de Amsterdamse dag een afronding is bevestigd. Een losse recente afronding bij andere open beurten gebruikt het bestaande korte signaal. Het materiaal blijft gelijk zolang de bevestiging offline wacht. Ongedaan maken haalt de afwerking weer weg. Dezelfde status verschijnt via SSE bij de huisgenoot. Het beeld rapporteert de geregistreerde beurt. Het meet geen daadwerkelijke netheid en heeft geen eigen beloningsregel.

### Een tweede casco met drie echte woonlagen

Een gezinsrijtjeshuis met drie lagen en de moderne gevelkeuze heeft een eigen geschilderde gevel en doorsnede. Eén gecontroleerde lijst koppelt woningvormen en gevelkeuzes aan de bijbehorende beeldplaat en vaste camera-ankers. Per laag toont de doorsnede maximaal twee kamers. Binnen- en buitenkamers buiten de uitsnede staan wel in de volledige kamerlijst. De bestaande namen, slaapkamer-ID's, vloerkeuze en taakgeschiedenis blijven behouden.

Amsterdamse avond en nacht hebben warme ramen op de echte ankers. Spelweer blijft afzonderlijk. De 2020-laag gebruikt het donkere PVC voor kamers met een daarvoor passend vloertype. Een natte ruimte behoudt haar vloer. De overige woningvormen blijven bereikbaar via de bestaande gevelprojectie.

### De geschilderde gevel op Vandaag en de vensterbank

De twee geschilderde casco's hebben een kleine, transparante miniatuur van hetzelfde beeld. Vandaag en de vensterbank lezen de miniatuur alleen uit geheugen of de lokale cache. De afbeelding wordt pas aangevraagd nadat iemand de bijbehorende geschilderde woning opent en het buitenbeeld is geladen. Bij lege of geweigerde opslag en bij een defect beeld vangt de bestaande miniatuur de overgang op. De echte geplaatste plant blijft gekoppeld aan het betreffende fysieke raam.

De woning op Vandaag opent voor een passend casco rechtstreeks de verkenner. De eerdere 3D-wereld blijft bereikbaar vanuit Onze vensterbank. Teruggaan zet de toetsfocus op de gebruikte ingang.

### Gelijkvloerse doorsnede

Een bungalow met landelijke gevel heeft een geschilderd buitenbeeld en een open woonlaag op dezelfde bouwvoet. Met drie ruimtelijke ankers en de volledige kamerlijst blijven ook kamers buiten de uitsnede bereikbaar. Bij de overstap van drie woonlagen naar de bungalow behouden kamers hun ID en naam. Het geopende casco deelt hetzelfde materiaalmodel en dezelfde bestaande miniatuurcache.

Vervolg: maak verplaatsen vanuit een geselecteerde plant of decoratie mogelijk in het geschilderde vertrek en verifieer de oude acties voordat de 3D-ingang wordt vervangen. Controleer daarna de ontbrekende geschilderde gevelcombinaties en materiaaltoestanden.

### Eén zichtlijn voor gevel, doorsnede en kamers

Voor het compacte jaren-dertig-rijtjeshuis gebruikt de doorsnede nu een werkelijk ingerichte beeldplaat met doorlopende balken, zichtbare rechterzijde en trap. Woonkamer en keuken zijn uitsneden van precies datzelfde beeld. Bank, tafel en keukenblok delen dus het grondvlak en het licht in overzicht en kamer. De originele vloer en moderne afwerking gebruiken dezelfde geometrie. Aanraakdoelen, bevestigde taakmaterialen en huidige inventaris zijn afzonderlijke lagen op broncoördinaten. Geplaatste inventaris verschijnt alleen op een bekend fysiek anker. De keuken toont haar taken direct in de verkenner.

De proef geldt voor de passende begane grond met woonkamer en keuken. Andere fysieke kamers blijven bereikbaar in de lijst. Beoordeel deze kaart in combinatie met de referentieomschrijving voordat andere casco's dezelfde aanpak krijgen. De resterende prioriteiten zijn verplaatsing vanuit de geselecteerde plant of decoratie, gelijkwaardigheid met bestaande wereldacties, geanimeerde weerslagen en bredere materiaal- en geveldekking.

### Verplaatsen vanaf de huidige plek

Selecteer een eigen of samen beheerde plaatsing in de kamer en kies **Verplaatsen**. De aanraakbare plekken in die kamer en de lijst gebruiken dezelfde compatibiliteitsregels. De lijst noemt ook de kamer van de bestemming. Bij een bezette plek zie je wat mee wisselt voordat je bevestigt. Een wijziging door de huisgenoot maakt het gekozen voorstel zichtbaar verouderd. De bestaande wachtrij, opslag en actie om een verplaatsing ongedaan te maken blijven beschikbaar. Geen nieuw plaatsings- of eigendomsregister.

### Winkelbeeld op dezelfde kameraankers

Een winkelvoorvertoning gebruikt het gekalibreerde kamerbeeld als dat voor die echte ruimte beschikbaar is. Bij meerdere geschikte ruimtes kan de bewoner wisselen. De winkel tekent het voorwerp op het bijbehorende fysieke anker en gebruikt het gekozen interieur. Voorvertonen laat huis, bezit en zaden ongemoeid. Andere geschikte ruimtes houden hun bestaande illustratie.

Geschikte kleine raamdecoratie kan ook echt op het fysieke raamanker worden gezet. Een pot, gieter en keramiekvoorbeeld hebben eigen transparante illustraties voor de gedeelde camera. De donkere plaatsingskaart en keuzevelden blijven leesbaar. Een aanschaf gebeurt alleen via de bestaande aparte bevestiging.

### Korte beweging in spelweer

Bij openen van de verkenner en vensterbank komt het virtuele licht zacht binnen, schuiven wolken kort voorbij en beweegt regen maximaal twee keer. Onweer blijft herkenbaar aan een stil bliksemsilhouet. Binnen tekent de app het effect alleen in zichtbare raamvlakken, buiten ook boven het vertrek. Gereduceerde beweging houdt het stille beeld. Vandaag en de bestaande serverregels voor druppels veranderen niet.

### Camerakaders boven en vrije aanraakdoelen

De reeds geschilderde slaapkamer en een daadwerkelijk als bovenruimte ingestelde hal hebben dezelfde beelduitsnede in doorsnede en kamer. Een stille overloop zonder echte kamer heeft geen aanraakdoel. De kamer houdt de illustratieve én tekstuele route. Geregistreerde taakvoorwerpen en plaatsingen gebruiken beschikbare aanraakruimte. Als twee doelen elkaar zouden afdekken, blijft het voorwerp beschikbaar in de volledige lijst en in de gewone taken. Visuele materiaalstatus gebruikt het voorwerp zelf, onafhankelijk van de beschikbare aanraakruimte.

### Bevestigde materiaalafwerking van werkblad en textiel

De keuken toont een subtiele houtafwerking op het getekende werkblad, de woonkamer een zachtere textieltoon op de bank. Het bestaande bevestigde taakresultaat bepaalt het materiaal. Dezelfde vorm verschijnt in het kamerkader en de doorsnede. Voorlopige acties houden de vorige stand en ongedaan maken haalt het bevestigde materiaal weer weg. De eigen bevestiging staat één keer op het scherm. Een werkblad blijft bereikbaar in de takenlijst als de ankers naast elkaar te weinig aanraakruimte hebben.

De eerste route blijft op deze kandidaat circa 113 kB gzip JavaScript gebruiken. De bestaande 3D-module blijft apart beschikbaar. De koude browserproef verwacht geen verzoek naar de optionele kamerillustraties. Het volgende visuele ijkpunt is dezelfde gedeelde camera toepassen op het drievloers moderne casco en daarna op een volgende representatieve woningvorm. Vóór verwijderen van de oude wereld moeten ook optionele hoofdstukken, inventaris en bestaande wereldacties in de nieuwe route aantoonbaar beschikbaar zijn. De fysieke telefoontest blijft afzonderlijk.

### Scherpe kameruitsneden uit één geschilderde begane grond

Woonkamer en keuken delen een nieuw geschilderde bronplaat van 2022 × 778 px. De doorsnede gebruikt een lichte verkleining van diezelfde laag. De uitvergrote woonkamer gebruikt 1082 × 707 bronpixels en de keuken 790 × 707. Dat waren circa 352 × 250 en 275 × 238. De gekozen vloerafwerking volgt het grondvlak, de kat heeft één voetanker en plaatsingen staan op hun oppervlak. De taak- en plaatsings-ID's, bevestigde afwerking en winkelvoorvertoning blijven dezelfde.

De scherpe afbeelding wordt per kamer aangevraagd. Bij een mislukte aanvraag kan dezelfde scène op 880 of 480 px worden weergegeven. Tijdelijke of permanente uitval van de illustratie blokkeert de taakroute niet. De twee hoogste speelkamerbestanden zijn ongeveer 191 en 98 kB. De 480px-varianten zijn ongeveer 36 en 31 kB en het open overzicht is circa 16 tot 25 kB kleiner. De koude route vraagt geen kamerbeelden aan. De hoofdstartbundel blijft circa 113 kB gzip.

Vervolg: gebruik de gedeelde beeldplaat, het grondvlak en bevestigde materiaalankers ook voor een tweede casco. Houd de eerdere wereld beschikbaar tot winkel, inrichting, bezit en hoofdstukacties aantoonbaar gelijkwaardig zijn. Een fysieke telefoontest blijft apart.

### Warme pilot met gemeten ¾-projectie

De jaren-dertigproef gebruikt een geschilderde gesloten woning en doorsnede op dezelfde orthografische hoofdvorm. Woonkamer en keuken delen vloerassen, meubelprojectie, plant- en kataanraakpunten en één warm geschilderde bronplaat. De optionele bestaande afwerkingen werken met diezelfde kamercontour. Beginnen en afronden kan vanuit Vandaag of de echte kamer. De bovenruimtes blijven beschikbaar via hun bestaande beelden en kamerlijst.

De brongeometrie, export, handgemeten referentiepunten en testoverlay staan bij het beeldcontract. De taakinterface gebruikt bij het Tuincentrum één terugactie. In de proef gaat Escape eveneens terug naar de vensterbank.

Vervolg na goedkeuring van de vloer, meubelvorm en galerij: bekijk de fysieke aansluiting van de bovenwoonlaag en pas de bewezen camera toe op een tweede casco. Voor bredere uitrol staan fysieke telefoons, andere casco's en volledige gelijkwaardigheid van de oude wereld nog open.

### Bovenlaag van de warme proefwoning

Een daadwerkelijk ingestelde slaapkamer op de bovenlaag krijgt een geschilderd bed en kastje. Een hal op die woonlaag krijgt de overloop met de bestaande toegangsroute naar taken. De betreffende plek blijft neutraal als zo'n kamer ontbreekt. De binnenkaarten meten dezelfde vaste camera. Er worden geen nieuwe taken, voorraaditems of woonlagen aangemaakt door de tekening.

De regressie loopt via de woninginstellingen, een aanvankelijk ontbrekende hal, het toevoegen en omhoog verplaatsen van die echte ruimte, en het openen van de bijbehorende kameruitsnede. Andere woningvormen, de virtuele wereld en bestaande groei blijven bereikbaar. De volgende stap is dezelfde camera met werkelijk geconfigureerde kamers toepassen op een tweede casco.

### Tweede casco op de vaste projectie

De nieuwe passende gezinswoning heeft drie woonlagen, een geschilderd plat dak en een open aanzicht op dezelfde assen als de jaren-dertigproef. Woonkamer en keuken komen uit diezelfde moderne doorsnede. Een echte slaapkamer of hal gebruikt een geprojecteerde bovenlaag zonder nieuw kamertype of inventarisregister. De oude route blijft beschikbaar voor andere fysieke indelingen.

De lokale gezinsproef begint bij fysieke woninginstellingen en controleert beide kameruitsneden, keuze van een echte logeerkamer, koud laden van de miniatuur en nachtlicht. Werken naar volgende combinaties vereist beoordeling van de echte schermbeelden. De overige gevelvarianten, volledige nieuwe-winkel/wereldpariteit en fysieke telefoons blijven open.

### Volledige woonkamer en keuken vanuit hetzelfde huis

De jaren-dertigproef heeft twee afzonderlijk geschilderde kamerschillen op hetzelfde geometrische raster. In de doorsnede zitten de bouwkundige afdekkingen vóór die schillen. In de kamer wordt de volledige achterwand, zijwand, lamp en vloerrand zichtbaar zonder hertekening van de meubels. De gewone taakroute, plantplaatsingen en winkel gebruiken dezelfde gegevens.

De bovenlaag en de overige casco's krijgen pas eenzelfde behandeling nadat deze twee kamers in de echte app zijn gecontroleerd. Dit is geen verwijdering van de eerdere 3D-wereld.

### Compacte woning vanaf aangeleverde schilderlagen

De compacte bronproef toont de gesloten #164, ook op Vandaag, en de woonlaag- en kameruitsneden vanuit één hoogresolutie-master #5258. Zie [registratie en ontbrekende beeldgebieden](diorama-atelier.md#referentieproef-voor-de-compacte-woning). De complete ongeoccludeerde platen en onafhankelijke beeldacceptatie blijven open.

### Getekende doorsneden van twee bestaande woningtypen

De gezinswoning en woonboerderij gebruiken bij een passende indeling hun eigen aangeleverde doorsnede. De bestaande gevelroute blijft beschikbaar. De [broninventaris](diorama-atelier.md#aangeleverde-gezinswoning-en-woonboerderij) beschrijft passende indelingen, gereserveerde beelden en benodigde gesloten platen. Het concept vereist onafhankelijke visuele beoordeling.

### Eigen taak automatisch aan een voorwerp koppelen

Via Vandaag → Taak → Eigen taak kiest de bewoner een fysieke kamer. De server vergelijkt volledige woorden en woordgroepen uit de bestaande voorwerpcatalogus en kiest alleen een unieke, meest specifieke overeenkomst. Bij twijfel blijft de taak op kamerniveau. De bewoner kan direct een ander voorwerp, een eigen voorwerp of alleen de kamer kiezen. Het bevestigde voorwerp wordt samen met de eenmalige beurt opgeslagen. Bestaande sjablonen en beurten worden hier niet opnieuw gekoppeld. Zonder gekalibreerde beeldpositie verschijnt de groep in de kamer bij de toegankelijke voorwerpknoppen.

### Inrichting vanuit de kamer

De plaatsingslijst toont passende catalogusdecoratie, de eigen zaden en bezit of plaatsing. Vrijspelen gebruikt de bestaande persoonlijke portemonnee en aankoopactie uit het Tuincentrum. Plaatsing blijft een aparte, versiegebonden actie met opslag en ongedaan maken. De vloerlamp kost zeven bestaande zaden en gebruikt de bestaande vloercategorie.

De compacte getekende woonkamer gebruikt de aangeleverde vloerlamp uit bron 109 (handoff `f390cef54f492cedad0a57354911086e23179a65`, `vloerlamp.webp`, 15.658 bytes). Daar deelt de proefplaatsing het anker `boekenkasthoek` met de geplaatste lamp. Buiten dat geregistreerde aanzicht blijft het cataloguspictogram beschikbaar. Boeken en kattenmand wachten op een passend en vrij anker. Beide monstera's wachten op registratie tegen de bestaande soort-, groeifase- en vitaliteitslagen.

### Beeldregistratie voor inrichting

`web/room-props.json` registreert de vloerlamp en de stapel boeken op de bestaande vloer- en plankankers van de compacte bronwoonkamer. Aankoop en plaatsing blijven in de bestaande catalogus en portemonnee. De build controleert de gecomprimeerde bronbytes en dubbele registraties. De boeken openen geen nieuw type kamer of taak. De kattenmand en monstera's staan alleen als herkomstmetadata in het manifest. De mand heeft hier geen vrij gekalibreerd anker; beide monstera's vragen aansluiting op de bestaande groei- en vitaliteitslagen.

De boeken voegen 40.994 gecomprimeerde bytes toe; één volledig gedecodeerde RGBA-laag van 400 × 395 is circa 617 KiB. De kamer vraagt de afbeelding aan bij proefplaatsing of wanneer die geregistreerde plek het voorwerp bevat.

### Twee gevels voor het gezinsrijtjeshuis

Het bestaande Gezinsrijtjeshuis biedt Jaren dertig en Naoorlogs bij twee of drie woonlagen. Beide neutrale platen komen uit de aangeleverde bronregistratie in `web/facade-references.json`. Vandaag gebruikt een korte 240px-variant van 8–10 kB en de woningroute kiest tussen 240 en 640 px. De volledige varianten zijn 54–60 kB. Er zijn geen bronarchieven in de app.

De voorgevel is een illustratie zonder kamerankers. Bekijk binnen opent de bestaande schematische woonlagen en kamerlijst. Kamer-ID's, taakvoorwerpen en plaatsingen veranderen niet bij het kiezen van een stijl. Als de afbeelding ontbreekt blijft het gewone woningoverzicht beschikbaar. Sneeuw-, regen- en avondbronnen zijn gereserveerd tot er aantoonbaar overeenkomstige dagplaten en geometrie zijn.

### Begrensde illustratiecache

De build meet de verpakte omvang per illustratie. De 152 bestanden beslaan samen 8.152.444 bytes; de grootste 96 beslaan 7.158.946 bytes. Opgevraagde platen krijgen een afzonderlijke cache met maximaal 96 bestanden en 16 MiB bronbytes. De oudste invoer maakt plaats voor nieuwe beelden. De marge boven de huidige 8 MB houdt ruimte voor toekomstige platen; de bestandslimiet is al zinvol voor deze catalogus.

De offline app-shell en optionele codechunks behouden hun bestaande opslag. Alleen eigen, versiegebonden shell- en illustratiecaches worden bij activatie opgeruimd. Een volle cache of een onverwachte afbeeldingslengte verhindert de netwerkrespons niet. De cachebudgetten tellen alleen bestandsbytes, zonder browseropslagoverhead of gedecodeerd beeldgeheugen.

Chromium hield na 99 opvragingen 96 platen en 4.962.594 bronbytes over. De aparte oude browserproef `tests/server.sh browser` liep op zowel basis `180fb01` als deze wijziging vast bij de legacy 2D-keuzelijst na offline openen. Die proef is ongemoeid gelaten; de nieuwe cacheproef controleert ook het bewaren en versturen van een gewone offline taak.
